/*
 * Slice 8, a userland cost limit. Each chain declares CPU and GPU; a tenant's plan caps what
 * its chains hold at once, and the cluster's capacity caps everyone's. Written for one mode, with
 * the application's driver and tables; queuert only gates and admits.
 *
 * Tables, the application's own, created by its own migrations:
 * - cost_cluster (one row: cpu, gpu): the capacity, and the lock every hook takes first
 * - cost_plan (tenant_id PRIMARY KEY, cpu, gpu): a tenant's cap, locked second
 * - cost_usage (chain_id PRIMARY KEY, tenant_id, cpu, gpu, admitted, priority, due_since): a row
 *   per chain, so a release frees exactly what the chain took, and the waiting ones in claim order
 */

import type { AnyChain } from "../3-gates/api.ts";
import {
  type HookContext,
  createChainMiddleware,
  defineChainMiddleware,
} from "../4-chain-middlewares/middleware.ts";
import { type PgTxContext, type StateAdapter, typed } from "../core.ts";

type Query = PgTxContext["poolClient"]["query"];

/** The definition, imported by job types. */
export const cost = defineChainMiddleware({
  name: "cost",
  options: typed<{ tenantId: string; cpu: number; gpu: number }>(),
  result: typed<{ costAdmitted: boolean }>(),
});

/** The implementation, imported by the module that creates the client. Async only. */
export const createCostMiddleware = (options: {
  stateAdapter: StateAdapter<PgTxContext, "async">;
}) => {
  const admitWaiting = async (
    query: Query,
    chains: { admitChains: (o: { ids: string[] }) => Promise<{ id: string }[]> },
  ) => {
    const admitted = await chains.admitChains({ ids: await waitingThatFit(query) });
    // A chain deleted meanwhile is not returned, so only the admitted ones take room.
    await query(`UPDATE cost_usage SET admitted = true WHERE chain_id = ANY($1)`, [
      admitted.map((c) => c.id),
    ]);
  };

  return createChainMiddleware(cost, {
    stateAdapter: options.stateAdapter,

    // `client.middlewares.cost.admit`, after a tenant's plan or the cluster's capacity was
    // raised: nothing else runs then.
    methods: {
      admit: async (
        { txCtx: { poolClient }, chains }: HookContext<StateAdapter<PgTxContext, "async">>,
        _options: {},
      ) => {
        await poolClient.query(`SELECT 1 FROM cost_cluster FOR UPDATE`);
        await admitWaiting(poolClient.query, chains);
      },
    },

    wrapCreateChains: async ({ items, txCtx: { poolClient }, next }) => {
      await poolClient.query(`SELECT 1 FROM cost_cluster FOR UPDATE`);
      const results: { chain: AnyChain; created: boolean; result: { costAdmitted: boolean } }[] =
        [];
      for (const item of items) {
        const { tenantId, cpu, gpu } = item.options;
        await poolClient.query(`SELECT 1 FROM cost_plan WHERE tenant_id = $1 FOR UPDATE`, [
          tenantId,
        ]);
        // Over the plan or the capacity: the throw rolls the create back. Strict order: nothing
        // jumps a waiting chain of the tenant.
        const fits = await fitsNow(poolClient.query, tenantId, cpu, gpu);
        const [{ chain, created }] = (await next([{ ...item, gated: !fits }])) as [
          { chain: AnyChain; created: boolean },
        ];
        // An inner middleware returned an existing chain: it holds its room already.
        if (!created) {
          results.push({ chain, created, result: { costAdmitted: true } });
          continue;
        }
        await poolClient.query(
          `INSERT INTO cost_usage (chain_id, tenant_id, cpu, gpu, admitted, priority, due_since) VALUES ($1, $2, $3, $4, $5, $6, $7)`,
          [chain.id, tenantId, cpu, gpu, fits, chain.priority, chain.dueSince],
        );
        results.push({ chain, created, result: { costAdmitted: fits } });
      }
      return results;
    },

    wrapDeleteChains: async ({ txCtx: { poolClient }, chains, next }) => {
      await poolClient.query(`SELECT 1 FROM cost_cluster FOR UPDATE`);
      const deleted = await next();
      await poolClient.query(`DELETE FROM cost_usage WHERE chain_id = ANY($1)`, [
        deleted.map((c) => c.id),
      ]);
      await admitWaiting(poolClient.query, chains);
      return deleted;
    },

    // A waiting chain's new priority reorders the admission queue, and one that moved to the
    // front may fit now. The cluster row is locked before core locks the heads.
    wrapSetChainPriorities: async ({ txCtx: { poolClient }, chains, next }) => {
      await poolClient.query(`SELECT 1 FROM cost_cluster FOR UPDATE`);
      const updated = await next();
      await reorder(poolClient.query, updated);
      await admitWaiting(poolClient.query, chains);
      return updated;
    },

    // A completion frees the chain's room; a reschedule of a waiting head reorders the queue. In
    // an attempt handler the head is fenced before the cluster row: completions take turns on it.
    wrapApplyJobOutcomes: async ({ txCtx: { poolClient }, chains, next }) => {
      await poolClient.query(`SELECT 1 FROM cost_cluster FOR UPDATE`);
      const after = await next();
      await poolClient.query(`DELETE FROM cost_usage WHERE chain_id = ANY($1)`, [
        after.filter((c) => c.status === "completed").map((c) => c.id),
      ]);
      await reorder(
        poolClient.query,
        after.filter((c) => c.status === "pending"),
      );
      await admitWaiting(poolClient.query, chains);
      return after;
    },
  });
};

declare const fitsNow: (
  query: Query,
  tenantId: string,
  cpu: number,
  gpu: number,
) => Promise<boolean>;
const reorder = async (query: Query, chains: AnyChain[]) => {
  for (const chain of chains) {
    await query(`UPDATE cost_usage SET priority = $2, due_since = $3 WHERE chain_id = $1`, [
      chain.id,
      chain.priority,
      chain.dueSince,
    ]);
  }
};
/** The waiting chains that fit, in claim order: priority, then due time. */
declare const waitingThatFit: (query: Query) => Promise<string[]>;

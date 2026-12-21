/*
 * Slice 7, a userland cost limit. Each chain declares CPU and GPU; a tenant's plan caps what
 * its chains hold at once, and the cluster's capacity caps everyone's. Written for one mode, with
 * the application's driver and tables; queuert only gates and admits.
 *
 * Tables, the application's own, created by its own migrations:
 * - cost_cluster (one row: cpu, gpu): the capacity, and the lock every hook takes first
 * - cost_plan (tenant_id PRIMARY KEY, cpu, gpu): a tenant's cap, locked second, in ID order
 * - cost_usage (chain_id PRIMARY KEY, tenant_id, cpu, gpu, admitted): a row per chain, so a
 *   release frees exactly what the chain took
 */

import type { AnyChain } from "../2-gates/api.ts";
import {
  type Client,
  type JobTypeDefinitions,
  defineJobTypes,
} from "../3-chain-middlewares/client.ts";
import type { ClientWith } from "../3-chain-middlewares/internal.ts";
import {
  type ChainOps,
  type HookContext,
  createChainMiddleware,
  defineChainMiddleware,
} from "../3-chain-middlewares/middleware.ts";
import { type AnyStateAdapter, type PgTxContext, type StateAdapter, typed } from "../core.ts";

type Query = PgTxContext["poolClient"]["query"];
type Ctx = HookContext<StateAdapter<PgTxContext, "async">>;
type Release = { chainIds: string[] };

/** The definition, imported by job types. */
export const cost = defineChainMiddleware({
  name: "cost",
  options: typed<{ tenantId: string; cpu: number; gpu: number }>(),
  result: typed<{ costAdmitted: boolean }>(),
});

/** The release a completion schedules, mounted beside the application's job types. */
export const costJobTypes = defineJobTypes({
  "cost/release": { entry: true, input: typed<Release>() },
});

/** Runs `client.middlewares.cost.release` with the job's input, for a worker. */
export declare function createCostProcessors<
  TClient extends Client<JobTypeDefinitions, AnyStateAdapter, any>,
>(options: { client: ClientWith<TClient, "cost/release"> }): { readonly processors: unknown };

/** The implementation, imported by the module that creates the client. Async only. */
export const createCostMiddleware = (options: {
  stateAdapter: StateAdapter<PgTxContext, "async">;
}) => {
  const lockCluster = async (query: Query) => query(`SELECT 1 FROM cost_cluster FOR UPDATE`);

  // The waiting chains in claim order, read from core: priority, then due time.
  const admitWaiting = async (query: Query, chains: ChainOps<"async">) => {
    const { rows } = await query<{ chain_id: string }>(
      `SELECT chain_id FROM cost_usage WHERE NOT admitted`,
    );
    const waiting = (await chains.getChains({ ids: rows.map((row) => row.chain_id) })).filter(
      (chain): chain is AnyChain => chain?.status === "pending",
    );
    waiting.sort((a, b) => b.priority - a.priority || +a.dueSince - +b.dueSince);
    const admitted = await chains.admitChains({ ids: await fitting(query, waiting) });
    // A chain deleted meanwhile is not returned, so only the admitted ones take room.
    await query(`UPDATE cost_usage SET admitted = true WHERE chain_id = ANY($1)`, [
      admitted.map((c) => c.id),
    ]);
  };

  return createChainMiddleware(cost, {
    stateAdapter: options.stateAdapter,

    methods: {
      // After a tenant's plan or the cluster's capacity was raised: nothing else runs then.
      admit: async ({ txCtx: { poolClient }, chains }: Ctx, _options: {}) => {
        await lockCluster(poolClient.query);
        await admitWaiting(poolClient.query, chains);
      },
      // What a completion schedules. Its room stays taken until this runs.
      release: async ({ txCtx: { poolClient }, chains }: Ctx, { chainIds }: Release) => {
        await lockCluster(poolClient.query);
        await poolClient.query(`DELETE FROM cost_usage WHERE chain_id = ANY($1)`, [chainIds]);
        await admitWaiting(poolClient.query, chains);
      },
    },

    // Every row first, then one `next`: an inner middleware may lock heads in it.
    wrapCreateChains: async ({ items, txCtx: { poolClient }, next }) => {
      await lockCluster(poolClient.query);
      const tenantIds = [...new Set(items.map((item) => item.options.tenantId))].sort();
      await poolClient.query(
        `SELECT 1 FROM cost_plan WHERE tenant_id = ANY($1) ORDER BY tenant_id FOR UPDATE`,
        [tenantIds],
      );
      // Strict order: nothing jumps a waiting chain of the tenant, nor an earlier item.
      const fits = await fitsInOrder(
        poolClient.query,
        items.map((item) => item.options),
      );
      const handed = await next(items.map((item, index) => ({ ...item, gated: !fits[index] })));
      // An inner middleware returned an existing chain: it holds its room already.
      const created = handed.flatMap(({ chain, created }, index) =>
        created ? [{ chain, ...items[index].options, admitted: fits[index] }] : [],
      );
      await poolClient.query(
        `INSERT INTO cost_usage (chain_id, tenant_id, cpu, gpu, admitted) SELECT * FROM unnest($1::text[], $2::text[], $3::int[], $4::int[], $5::boolean[])`,
        [
          created.map((row) => row.chain.id),
          created.map((row) => row.tenantId),
          created.map((row) => row.cpu),
          created.map((row) => row.gpu),
          created.map((row) => row.admitted),
        ],
      );
      return handed.map((handedOn, index) => ({
        ...handedOn,
        result: { costAdmitted: !handedOn.created || fits[index] },
      }));
    },

    wrapDeleteChains: async ({ txCtx: { poolClient }, chains, next }) => {
      await lockCluster(poolClient.query);
      const deleted = await next();
      await poolClient.query(`DELETE FROM cost_usage WHERE chain_id = ANY($1)`, [
        deleted.map((c) => c.id),
      ]);
      await admitWaiting(poolClient.query, chains);
      return deleted;
    },

    // The handler may hold the heads already, so the release runs in its own transaction.
    wrapApplyJobOutcomes: async ({ chains, next }) => {
      const after = await next();
      const completed = after.filter((c) => c.status === "completed");
      if (completed.length > 0) {
        const release: Release = { chainIds: completed.map((c) => c.id) };
        await chains.createChains({
          items: [
            {
              typeName: "cost/release",
              input: release,
            },
          ],
        });
      }
      return after;
    },
  });
};

/** Per item, in order, whether it fits beside what is held and the items before it. */
declare const fitsInOrder: (
  query: Query,
  items: { tenantId: string; cpu: number; gpu: number }[],
) => Promise<boolean[]>;
/** The chains that fit, taken in the given order. */
declare const fitting: (query: Query, ordered: AnyChain[]) => Promise<string[]>;

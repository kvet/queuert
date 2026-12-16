/*
 * A cost budget an application builds with `createChainMiddleware`. A chain states its CPU and
 * memory; a tenant's plan in the application's table sets the most its chains may hold at once,
 * and the cluster has a capacity. Tables:
 *
 * - `tenant_plan (tenant_id PRIMARY KEY, cpu, memory_mb)` and `cluster (id PRIMARY KEY, cpu,
 *   memory_mb)`: the limits, read when the middleware runs, so a lowered plan applies to chains
 *   already waiting.
 * - `cost_usage (chain_id PRIMARY KEY, tenant_id, cpu, memory_mb, admitted)`: a row per chain
 *   that holds its tenant's share; `admitted` when it holds the cluster's too. A release deletes
 *   the chain's row, so it frees exactly what the chain took.
 *
 * Every create and release locks the cluster row, then the tenant's plan row: the cluster's writes
 * take turns. Gated chains leave in strict order, so a big chain is not starved by small ones.
 */

import { type Empty, createChainMiddleware, typed } from "../5-admission/api.ts";

type Sql = <T>(strings: TemplateStringsArray, ...values: unknown[]) => Promise<T[]>;
export type CostTxContext = { sql: Sql };

export type Cost = { tenantId: string; cpu: number; memoryMb: number };

type Usage = { cpu: number; memory_mb: number };

const fits = (used: Usage, cost: Cost, limit: Usage) =>
  used.cpu + cost.cpu <= limit.cpu && used.memory_mb + cost.memoryMb <= limit.memory_mb;

const add = (used: Usage, cost: Cost): Usage => ({
  cpu: used.cpu + cost.cpu,
  memory_mb: used.memory_mb + cost.memoryMb,
});

const lockLimits = async (sql: Sql, tenantId: string) => {
  const [cluster] = await sql<Usage>`SELECT cpu, memory_mb FROM cluster WHERE id = 1 FOR UPDATE`;
  const [plan] = await sql<Usage>`
    SELECT cpu, memory_mb FROM tenant_plan WHERE tenant_id = ${tenantId} FOR UPDATE`;
  if (!cluster || !plan) throw new Error(`no plan for tenant ${tenantId}`);
  const [tenantUsed] = await sql<Usage>`
    SELECT coalesce(sum(cpu), 0) AS cpu, coalesce(sum(memory_mb), 0) AS memory_mb
    FROM cost_usage WHERE tenant_id = ${tenantId}`;
  const [clusterUsed] = await sql<Usage>`
    SELECT coalesce(sum(cpu), 0) AS cpu, coalesce(sum(memory_mb), 0) AS memory_mb
    FROM cost_usage WHERE admitted`;
  return { cluster, plan, tenantUsed, clusterUsed };
};

export const cost = createChainMiddleware({
  name: "cost",
  options: typed<Cost>(),
  result: typed<Empty>(),
  txContext: typed<CostTxContext>(),
  wrapCreate: async ({ options, client, txCtx, next }) => {
    const { cluster, plan, tenantUsed, clusterUsed } = await lockLimits(
      txCtx.sql,
      options.tenantId,
    );
    if (
      !fits({ cpu: 0, memory_mb: 0 }, options, plan) ||
      !fits({ cpu: 0, memory_mb: 0 }, options, cluster)
    ) {
      throw new Error(`a chain of ${options.cpu} CPU and ${options.memoryMb} MB never fits`);
    }
    const [tenantWaiting, clusterWaiting] = await client.countChains({
      ...txCtx,
      filters: [{ gate: `cost:${options.tenantId}` }, { gate: "cost" }],
    });
    if (tenantWaiting.count > 0 || !fits(tenantUsed, options, plan)) {
      return next({ gate: `cost:${options.tenantId}` });
    }
    const admitted = clusterWaiting.count === 0 && fits(clusterUsed, options, cluster);
    const chain = await next(admitted ? undefined : { gate: "cost" });
    await txCtx.sql`
      INSERT INTO cost_usage (chain_id, tenant_id, cpu, memory_mb, admitted)
      VALUES (${chain.id}, ${options.tenantId}, ${options.cpu}, ${options.memoryMb}, ${admitted})`;
    return chain;
  },
  onRelease: async ({ chain, options, client, txCtx }) => {
    const limits = await lockLimits(txCtx.sql, options.tenantId);
    await txCtx.sql`DELETE FROM cost_usage WHERE chain_id = ${chain.id}`;
    const freed = chain.gate === `cost:${options.tenantId}` ? null : options;
    let tenantUsed = freed
      ? {
          cpu: limits.tenantUsed.cpu - freed.cpu,
          memory_mb: limits.tenantUsed.memory_mb - freed.memoryMb,
        }
      : limits.tenantUsed;

    // The tenant's waiting chains that fit its plan move to wait for the cluster, in order.
    const tenantQueue = await client.listChains({
      ...txCtx,
      gate: `cost:${options.tenantId}`,
      limit: 100,
    });
    const moved: string[] = [];
    for (const waiting of tenantQueue.items) {
      if (!fits(tenantUsed, waiting.cost, limits.plan)) break;
      tenantUsed = add(tenantUsed, waiting.cost);
      moved.push(waiting.id);
      await txCtx.sql`
        INSERT INTO cost_usage (chain_id, tenant_id, cpu, memory_mb, admitted)
        VALUES (${waiting.id}, ${options.tenantId}, ${waiting.cost.cpu}, ${waiting.cost.memoryMb}, false)`;
    }
    if (moved.length > 0) await client.admit({ ...txCtx, ids: moved, gate: "cost" });

    // The cluster's waiting chains that fit its capacity are admitted, in order.
    let clusterUsed =
      freed && chain.gate === null
        ? {
            cpu: limits.clusterUsed.cpu - freed.cpu,
            memory_mb: limits.clusterUsed.memory_mb - freed.memoryMb,
          }
        : limits.clusterUsed;
    const clusterQueue = await client.listChains({
      ...txCtx,
      gate: "cost",
      limit: 100,
    });
    const admitted: string[] = [];
    for (const waiting of clusterQueue.items) {
      if (!fits(clusterUsed, waiting.cost, limits.cluster)) break;
      clusterUsed = add(clusterUsed, waiting.cost);
      admitted.push(waiting.id);
    }
    if (admitted.length > 0) {
      await txCtx.sql`UPDATE cost_usage SET admitted = true WHERE chain_id = ANY(${admitted})`;
      await client.admit({ ...txCtx, ids: admitted });
    }
  },
});

/*
 * How an application limits chains with middlewares that gate and release, after slice 5. Every
 * invalid call is marked `@ts-expect-error`.
 */

import { createDeduplicationMiddleware } from "../2-chain-middlewares/middlewares.ts";
import {
  type Empty,
  type StateAdapter,
  createChainMiddleware,
  createClient,
  defineJobTypes,
  typed,
} from "./api.ts";
import { createConcurrencyMiddleware } from "./concurrency.ts";

type Sql = <T>(strings: TemplateStringsArray, ...values: unknown[]) => Promise<T[]>;
type TxContext = { sql: Sql };

declare const stateAdapter: StateAdapter<TxContext>;
declare const env: { EXPORTS_TOTAL?: string };

// ---------------------------------------------------------------------------------------------
// 1. Queuert's concurrency: 100 in all, 10 per tenant, deduplicated per order outside it
// ---------------------------------------------------------------------------------------------

const exportOnce = createDeduplicationMiddleware({
  name: "exportOnce",
  identityKey: typed<`export:${string}`>(),
});
const exportsLimit = createConcurrencyMiddleware({
  name: "exports",
  key: typed<string>(),
  // A per-environment limit is read from the environment at the definition.
  total: Number(env.EXPORTS_TOTAL ?? 100),
  perKey: 10,
});

// ---------------------------------------------------------------------------------------------
// 2. The application's own: one admitted chain per key, and an order kept in its own table
// ---------------------------------------------------------------------------------------------

/**
 * `serial_slot (key PRIMARY KEY, chain_id)` holds the admitted chain of each key. Creates and
 * releases under a key lock its row first, so they take turns and the slot is exact.
 */
const serial = createChainMiddleware({
  name: "serial",
  options: typed<{ key: string }>(),
  result: typed<Empty>(),
  txContext: typed<TxContext>(),
  wrapCreate: async ({ options, txCtx, next }) => {
    await txCtx.sql`
      INSERT INTO serial_slot (key) VALUES (${options.key}) ON CONFLICT (key) DO NOTHING`;
    const [slot] = await txCtx.sql<{ chain_id: string | null }>`
      SELECT chain_id FROM serial_slot WHERE key = ${options.key} FOR UPDATE`;
    if (slot?.chain_id) return next({ gate: `serial:${options.key}` });
    const chain = await next();
    await txCtx.sql`UPDATE serial_slot SET chain_id = ${chain.id} WHERE key = ${options.key}`;
    return chain;
  },
  onRelease: async ({ chain, options, client, txCtx }) => {
    // A chain deleted while it waited never held the slot.
    if (chain.gate !== null) return;
    await txCtx.sql`SELECT chain_id FROM serial_slot WHERE key = ${options.key} FOR UPDATE`;
    const page = await client.listChains({ ...txCtx, gate: `serial:${options.key}`, limit: 1 });
    // A chain deleted while it was admitted is not returned, so the slot never holds it.
    const [next] = await client.admit({ ...txCtx, ids: page.items.map((waiting) => waiting.id) });
    await txCtx.sql`UPDATE serial_slot SET chain_id = ${next?.id ?? null} WHERE key = ${options.key}`;
  },
});

/**
 * Priority as a head start, so a low priority chain is not starved: at most 4 renders run, and the
 * waiting one with the earliest rank goes next, its rank being its due time moved 10 minutes
 * earlier per priority step. `render_slot (chain_id PRIMARY KEY)` holds the admitted chains,
 * `render_queue (chain_id PRIMARY KEY, rank)` the waiting ones by rank, and `render_lock` one row
 * that creates and releases lock first.
 */
const rankOf = (chain: { priority: number; dueSince: Date }) =>
  new Date(chain.dueSince.getTime() - chain.priority * 10 * 60_000);

const renders = createChainMiddleware({
  name: "renders",
  options: typed<Empty>(),
  result: typed<Empty>(),
  txContext: typed<TxContext>(),
  wrapCreate: async ({ txCtx, next }) => {
    await txCtx.sql`SELECT id FROM render_lock WHERE id = 1 FOR UPDATE`;
    const [held] = await txCtx.sql<{ n: number }>`SELECT count(*) AS n FROM render_slot`;
    if (held.n >= 4) {
      const chain = await next({ gate: "renders" });
      await txCtx.sql`
        INSERT INTO render_queue (chain_id, rank) VALUES (${chain.id}, ${rankOf(chain)})`;
      return chain;
    }
    const chain = await next();
    await txCtx.sql`INSERT INTO render_slot (chain_id) VALUES (${chain.id})`;
    return chain;
  },
  // A reschedule or a priority change moves a waiting chain's rank; an admitted one has none.
  onUpdate: async ({ chain, txCtx }) => {
    await txCtx.sql`UPDATE render_queue SET rank = ${rankOf(chain)} WHERE chain_id = ${chain.id}`;
  },
  onRelease: async ({ chain, client, txCtx }) => {
    await txCtx.sql`SELECT id FROM render_lock WHERE id = 1 FOR UPDATE`;
    if (chain.gate !== null) {
      await txCtx.sql`DELETE FROM render_queue WHERE chain_id = ${chain.id}`;
      return;
    }
    await txCtx.sql`DELETE FROM render_slot WHERE chain_id = ${chain.id}`;
    const [next] = await txCtx.sql<{ chain_id: string }>`
      DELETE FROM render_queue
      WHERE chain_id = (SELECT chain_id FROM render_queue ORDER BY rank LIMIT 1)
      RETURNING chain_id`;
    if (!next) return;
    await txCtx.sql`INSERT INTO render_slot (chain_id) VALUES (${next.chain_id})`;
    await client.admit({ ...txCtx, ids: [next.chain_id] });
  },
});

const jobTypes = defineJobTypes({
  "export-tenant": {
    entry: true,
    input: typed<{ tenantId: string; exportId: string }>(),
    middlewares: [exportOnce, exportsLimit],
  },
  "sync-account": {
    entry: true,
    input: typed<{ accountId: string }>(),
    middlewares: [serial],
  },
  "render-report": {
    entry: true,
    input: typed<{ reportId: string }>(),
    middlewares: [renders],
  },
});

const client = createClient({ stateAdapter, jobTypes });

// ---------------------------------------------------------------------------------------------
// 3. Creates: a deduplicated create takes no room, a full tenant waits at its gate
// ---------------------------------------------------------------------------------------------

export const requestExport = async (tenantId: string, exportId: string) =>
  stateAdapter.withTransaction(async (txCtx) => {
    const chain = await client.createChain({
      ...txCtx,
      typeName: "export-tenant",
      input: { tenantId, exportId },
      identityKey: `export:${exportId}`,
      exports: { key: tenantId },
    });
    chain.deduplicated satisfies boolean;
    // `exports:t1` while its tenant is full, `exports` while the total is, `null` once admitted.
    chain.gate satisfies string | null;
    chain.exports satisfies { key: string };
    return chain;
  });

export const syncAccount = async (accountId: string) =>
  stateAdapter.withTransaction(async (txCtx) =>
    client.createChain({
      ...txCtx,
      typeName: "sync-account",
      input: { accountId },
      serial: { key: accountId },
    }),
  );

// A waiting render bumped: `onUpdate` moves its rank in this transaction.
export const rushReport = async (chainId: string) =>
  stateAdapter.withTransaction(async (txCtx) =>
    client.setChainPriority({ ...txCtx, id: chainId, typeName: "render-report", priority: 5 }),
  );

// What waits under a tenant, in the order it will be admitted.
export const tenantQueue = async (tenantId: string) =>
  client.listChains({ gate: `exports:${tenantId}`, limit: 20 });

// ---------------------------------------------------------------------------------------------
// 4. What does not compile
// ---------------------------------------------------------------------------------------------

export const invalid = async (txCtx: TxContext) => {
  // A limit per key takes the key's type.
  // @ts-expect-error
  createConcurrencyMiddleware({ name: "imports", total: 10, perKey: 2 });

  // A create passes the middleware's key.
  // @ts-expect-error
  await client.createChain({
    ...txCtx,
    typeName: "export-tenant",
    input: { tenantId: "t1", exportId: "e1" },
    identityKey: "export:e1",
  });

  // A middleware gates only at its own gates.
  createChainMiddleware({
    name: "mine",
    options: typed<Empty>(),
    result: typed<Empty>(),
    // @ts-expect-error
    wrapCreate: async ({ next }) => next({ gate: "exports:t1" }),
  });

  // And admits only to them.
  createChainMiddleware({
    name: "mine",
    options: typed<Empty>(),
    result: typed<Empty>(),
    wrapCreate: async ({ next }) => next(),
    onRelease: async ({ client: middlewareClient, txCtx: tx }) => {
      // @ts-expect-error
      await middlewareClient.admit({ ...tx, ids: ["c1"], gate: "exports" });
    },
  });
};

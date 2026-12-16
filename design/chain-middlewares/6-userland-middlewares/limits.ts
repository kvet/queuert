/*
 * A tenant cap beside an external account cap, one middleware an application builds with
 * `createChainMiddleware`. A tenant runs `perTenant` chains over every chain type that lists it,
 * and the OpenAI account runs `openai` chains over the chain types whose chains call it, from every
 * tenant. Tables:
 *
 * - `limits_lock (key PRIMARY KEY)`: a row per tenant and one for the account, locked in one order,
 *   tenant then account, by every create and release, so the middleware's writes cannot deadlock.
 * - `limits_slot (chain_id, key)`: a row per place a chain holds. A release deletes the chain's
 *   rows, so it frees exactly what the chain took.
 *
 * A chain waits at `limits:tenant:<id>` until its tenant has room, then at `limits:openai` until
 * the account has room, holding its tenant's place meanwhile.
 */

import { type Empty, createChainMiddleware, typed } from "../5-admission/api.ts";

type Sql = <T>(strings: TemplateStringsArray, ...values: unknown[]) => Promise<T[]>;
export type LimitsTxContext = { sql: Sql };

const lock = async (sql: Sql, key: string) => {
  await sql`INSERT INTO limits_lock (key) VALUES (${key}) ON CONFLICT (key) DO NOTHING`;
  await sql`SELECT key FROM limits_lock WHERE key = ${key} FOR UPDATE`;
};

const held = async (sql: Sql, key: string) =>
  (await sql<{ n: number }>`SELECT count(*) AS n FROM limits_slot WHERE key = ${key}`)[0].n;

const take = async (sql: Sql, chainIds: string[], key: string) =>
  sql`INSERT INTO limits_slot (chain_id, key) SELECT unnest(${chainIds}::text[]), ${key}`;

export const createLimitsMiddleware = (config: { perTenant: number; openai: number }) =>
  createChainMiddleware({
    name: "limits",
    options: typed<{ tenantId: string; openai: boolean }>(),
    result: typed<Empty>(),
    txContext: typed<LimitsTxContext>(),
    wrapCreate: async ({ options, client, txCtx, next }) => {
      const tenantKey = `tenant:${options.tenantId}`;
      await lock(txCtx.sql, tenantKey);
      await lock(txCtx.sql, "openai");
      const [tenantWaiting, openaiWaiting] = await client.countChains({
        ...txCtx,
        filters: [{ gate: `limits:${tenantKey}` }, { gate: "limits:openai" }],
      });
      if (tenantWaiting.count > 0 || (await held(txCtx.sql, tenantKey)) >= config.perTenant) {
        return next({ gate: `limits:${tenantKey}` });
      }
      const waitsForOpenai =
        options.openai &&
        (openaiWaiting.count > 0 || (await held(txCtx.sql, "openai")) >= config.openai);
      const chain = await next(waitsForOpenai ? { gate: "limits:openai" } : undefined);
      await take(txCtx.sql, [chain.id], tenantKey);
      if (options.openai && !waitsForOpenai) await take(txCtx.sql, [chain.id], "openai");
      return chain;
    },
    onRelease: async ({ chain, options, client, txCtx }) => {
      const tenantKey = `tenant:${options.tenantId}`;
      await lock(txCtx.sql, tenantKey);
      await lock(txCtx.sql, "openai");
      await txCtx.sql`DELETE FROM limits_slot WHERE chain_id = ${chain.id}`;

      // The tenant's waiting chains that fit move on: to the account's gate, or admitted.
      const tenantRoom = config.perTenant - (await held(txCtx.sql, tenantKey));
      if (tenantRoom > 0) {
        const page = await client.listChains({
          ...txCtx,
          gate: `limits:${tenantKey}`,
          limit: Math.min(tenantRoom, 100),
        });
        const toOpenai = page.items.filter((waiting) => waiting.limits.openai);
        const admitted = page.items.filter((waiting) => !waiting.limits.openai);
        await take(
          txCtx.sql,
          page.items.map((waiting) => waiting.id),
          tenantKey,
        );
        if (toOpenai.length > 0) {
          await client.admit({
            ...txCtx,
            ids: toOpenai.map((waiting) => waiting.id),
            gate: "limits:openai",
          });
        }
        if (admitted.length > 0) {
          await client.admit({ ...txCtx, ids: admitted.map((waiting) => waiting.id) });
        }
      }

      // The account's waiting chains that fit are admitted, from every tenant, in the claim's order.
      const openaiRoom = config.openai - (await held(txCtx.sql, "openai"));
      if (openaiRoom > 0) {
        const page = await client.listChains({
          ...txCtx,
          gate: "limits:openai",
          limit: Math.min(openaiRoom, 100),
        });
        const ids = page.items.map((waiting) => waiting.id);
        if (ids.length > 0) {
          await take(txCtx.sql, ids, "openai");
          await client.admit({ ...txCtx, ids });
        }
      }
    },
  });

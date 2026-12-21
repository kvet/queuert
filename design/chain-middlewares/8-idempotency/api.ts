/*
 * Slice 8, a userland idempotency recipe: a create under a key the application has seen returns
 * the chain it created then, completed or not, for as long as the key is kept.
 *
 * Table, the application's own: idempotency_key (key PRIMARY KEY, chain_id, created_at). The
 * application deletes keys past its retention.
 */

import { createChainMiddleware, defineChainMiddleware } from "../3-chain-middlewares/api.ts";
import { type PgTxContext, type StateAdapter, typed } from "../core.ts";

export const idempotency = defineChainMiddleware({
  name: "idempotency",
  options: typed<{ key: string } | undefined>(),
  result: typed<{ replayed: boolean }>(),
});

export const createIdempotencyMiddleware = (options: {
  stateAdapter: StateAdapter<PgTxContext, "async">;
}) =>
  createChainMiddleware(idempotency, {
    stateAdapter: options.stateAdapter,
    wrapCreateChains: async ({ items, txCtx: { poolClient }, chains, next }) => {
      const results = [];
      for (const item of items) {
        if (item.options === undefined) {
          const [handed] = await next([item]);
          results.push({ ...handed, result: { replayed: false } });
          continue;
        }
        // The upsert locks the key; its RETURNING reads the row after any wait.
        const {
          rows: [row],
        } = await poolClient.query<{ chain_id: string | null }>(
          `INSERT INTO idempotency_key (key) VALUES ($1)
           ON CONFLICT (key) DO UPDATE SET key = EXCLUDED.key RETURNING chain_id`,
          [item.options.key],
        );
        const [seen] = row?.chain_id ? await chains.getChains({ ids: [row.chain_id] }) : [];
        if (seen !== undefined) {
          results.push({ chain: seen, created: false, result: { replayed: true } });
          continue;
        }
        // A key whose chain was deleted creates anew.
        const [handed] = await next([item]);
        await poolClient.query(`UPDATE idempotency_key SET chain_id = $2 WHERE key = $1`, [
          item.options.key,
          handed.chain.id,
        ]);
        results.push({ ...handed, result: { replayed: false } });
      }
      return results;
    },
  });

/*
 * Admission in a job: a limit whose shared row stays out of the application's transactions. A
 * create always waits at the gate, and a create or a release only creates an `admit-uploads`
 * chain, through the application's client. That chain type lists the middleware too, so its
 * completion runs `onRelease` in the worker's own short transaction, where the middleware locks
 * its row, counts what is held and admits the gate's next chains that fit. Tables:
 *
 * - `upload_lock (id PRIMARY KEY)`: one row, locked only in the admit chain's completion.
 * - `upload_slot (chain_id PRIMARY KEY)`: a row per admitted chain, written with the admission
 *   and deleted by the chain's own release, which locks nothing shared.
 */

import { type Empty, createChainMiddleware, typed } from "../5-admission/api.ts";

type Sql = <T>(strings: TemplateStringsArray, ...values: unknown[]) => Promise<T[]>;
export type UploadsTxContext = { sql: Sql };

const admitTypeName = "admit-uploads";

export const createUploadsMiddleware = (config: {
  limit: number;
  /** Creates an `admit-uploads` chain with the application's client. */
  enqueue: (txCtx: UploadsTxContext) => Promise<unknown>;
}) =>
  createChainMiddleware({
    name: "uploads",
    options: typed<Empty>(),
    result: typed<Empty>(),
    txContext: typed<UploadsTxContext>(),
    wrapCreate: async ({ typeName, txCtx, next }) => {
      if (typeName === admitTypeName) return next();
      const chain = await next({ gate: "uploads" });
      await config.enqueue(txCtx);
      return chain;
    },
    onRelease: async ({ chain, client, txCtx }) => {
      if (chain.typeName !== admitTypeName) {
        // A chain deleted while it waited held no slot.
        if (chain.gate !== null) return;
        await txCtx.sql`DELETE FROM upload_slot WHERE chain_id = ${chain.id}`;
        await config.enqueue(txCtx);
        return;
      }
      await txCtx.sql`SELECT id FROM upload_lock WHERE id = 1 FOR UPDATE`;
      const [held] = await txCtx.sql<{ n: number }>`SELECT count(*) AS n FROM upload_slot`;
      const room = config.limit - held.n;
      if (room <= 0) return;
      const page = await client.listChains({
        ...txCtx,
        gate: "uploads",
        limit: Math.min(room, 100),
      });
      // A chain deleted while it was admitted is not returned, so it takes no slot.
      const admitted = await client.admit({
        ...txCtx,
        ids: page.items.map((waiting) => waiting.id),
      });
      await txCtx.sql`
        INSERT INTO upload_slot (chain_id) SELECT unnest(${admitted.map((c) => c.id)}::text[])`;
    },
  });

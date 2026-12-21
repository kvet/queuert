import type { PgReadLock, ReadLocks, SqliteReadLock } from "../1-read-locks/api.ts";
import { createClient, defineJobTypes } from "../4-chain-middlewares/api.ts";
import { type PgTxContext, type StateAdapter, typed } from "../core.ts";
import {
  type DebounceStateAdapter,
  createDebounceMiddleware,
  defineDebounceMiddleware,
} from "./api.ts";

declare const stateAdapter: StateAdapter<PgTxContext, "async"> &
  DebounceStateAdapter<PgTxContext, "async"> &
  ReadLocks<PgReadLock>;

declare const sqliteStateAdapter: StateAdapter<{ database: unknown }, "sync"> &
  DebounceStateAdapter<{ database: unknown }, "sync"> &
  ReadLocks<SqliteReadLock>;

const debounce = defineDebounceMiddleware({ name: "debounce" });

const client = createClient({
  stateAdapter,
  jobTypes: defineJobTypes({
    "reindex-search": { entry: true, input: typed<{ indexId: string }>(), middlewares: [debounce] },
  }),
  chainMiddlewares: [createDebounceMiddleware(debounce, { stateAdapter })],
});

export const useCases = async (txCtx: PgTxContext) => {
  const reindex = await client.createChain({
    ...txCtx,
    typeName: "reindex-search",
    input: { indexId: "products" },
    debounce: { key: "reindex:products", delayMs: 5_000 },
  });
  reindex.debounced satisfies boolean;

  // @ts-expect-error debounce's options are required
  await client.createChain({ ...txCtx, typeName: "reindex-search", input: { indexId: "p" } });

  // Over an adapter without "skip" too.
  createDebounceMiddleware(debounce, { stateAdapter: sqliteStateAdapter });
};

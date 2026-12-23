import { createClient, defineJobTypes } from "../3-chain-middlewares/api.ts";
import { type PgTxContext, type StateAdapter, typed } from "../core.ts";
import {
  type DebounceStateAdapter,
  defineDebounceJobTypes,
  createDebounceMiddleware,
  createDebounceProcessors,
  defineDebounceMiddleware,
} from "./api.ts";

declare const stateAdapter: StateAdapter<PgTxContext, "async"> &
  DebounceStateAdapter<PgTxContext, "async">;

declare const sqliteStateAdapter: StateAdapter<{ database: unknown }, "sync"> &
  DebounceStateAdapter<{ database: unknown }, "sync">;

const debounce = defineDebounceMiddleware({ name: "debounce" });

const jobTypes = defineJobTypes({
  "reindex-search": { entry: true, input: typed<{ indexId: string }>(), middlewares: [debounce] },
});

// A completion schedules its release as a `queuert/debounce/release` chain.
const client = createClient({
  stateAdapter,
  jobTypes: [jobTypes, defineDebounceJobTypes(debounce)],
  chainMiddlewares: [createDebounceMiddleware(debounce, { stateAdapter })],
});
export const debounceProcessors = createDebounceProcessors({ definition: debounce, client });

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

  // A stalled key, after the processors were mounted late: the release is a method.
  await client.middlewares.debounce.release({ ...txCtx, chainIds: [reindex.id] });

  createDebounceProcessors({
    definition: debounce,
    // @ts-expect-error the processors need the release's job type on the client
    client: createClient({ stateAdapter, jobTypes }),
  });

  // Over a single-writer adapter too.
  createDebounceMiddleware(debounce, { stateAdapter: sqliteStateAdapter });
};

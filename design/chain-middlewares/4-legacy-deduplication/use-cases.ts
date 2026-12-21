import { createClient, defineJobTypes } from "../3-chain-middlewares/api.ts";
import { type PgTxContext, type StateAdapter, typed } from "../core.ts";
import {
  type LegacyDeduplicationStateAdapter,
  createLegacyDeduplicationMiddleware,
  legacyDeduplication,
} from "./api.ts";

declare const stateAdapter: StateAdapter<PgTxContext, "async"> &
  LegacyDeduplicationStateAdapter<PgTxContext, "async">;
declare const customStateAdapter: StateAdapter<PgTxContext, "async">;

const client = createClient({
  stateAdapter,
  jobTypes: defineJobTypes({
    "sync-order": {
      entry: true,
      input: typed<{ orderId: string }>(),
      middlewares: [legacyDeduplication],
    },
  }),
  chainMiddlewares: [createLegacyDeduplicationMiddleware({ stateAdapter })],
});

export const useCases = async (txCtx: PgTxContext) => {
  // dev's call, unchanged once the type lists the middleware.
  const order = await client.createChain({
    ...txCtx,
    typeName: "sync-order",
    input: { orderId: "42" },
    deduplication: { key: "order:42", scope: "incomplete" },
  });
  order.deduplicated satisfies boolean;

  // @ts-expect-error a state adapter without the store
  createLegacyDeduplicationMiddleware({ stateAdapter: customStateAdapter });
};

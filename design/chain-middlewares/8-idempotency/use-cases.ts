import { createClient, defineJobTypes } from "../3-chain-middlewares/api.ts";
import { type PgTxContext, type StateAdapter, typed } from "../core.ts";
import { createIdempotencyMiddleware, idempotency } from "./api.ts";

declare const stateAdapter: StateAdapter<PgTxContext, "async">;

const client = createClient({
  stateAdapter,
  jobTypes: defineJobTypes({
    charge: { entry: true, input: typed<{ orderId: string }>(), middlewares: [idempotency] },
  }),
  chainMiddlewares: [createIdempotencyMiddleware({ stateAdapter })],
});

export const useCases = async (txCtx: PgTxContext, requestId: string) => {
  const charge = await client.createChain({
    ...txCtx,
    typeName: "charge",
    input: { orderId: "42" },
    idempotency: { key: `charge:${requestId}` },
  });
  charge.replayed satisfies boolean;
};

import type { PgReadLock, ReadLocks } from "../1-read-locks/api.ts";
import { createClient, defineJobTypes } from "../4-chain-middlewares/api.ts";
import {
  type DebounceStateAdapter,
  createDebounceMiddleware,
  defineDebounceMiddleware,
} from "../7-debounce/api.ts";
import { type PgTxContext, type StateAdapter, typed } from "../core.ts";
import { cost, createCostMiddleware } from "./api.ts";

declare const stateAdapter: StateAdapter<PgTxContext, "async"> &
  DebounceStateAdapter<PgTxContext, "async"> &
  ReadLocks<PgReadLock>;

const debounce = defineDebounceMiddleware({ name: "debounce" });

const client = createClient({
  stateAdapter,
  jobTypes: defineJobTypes({
    render: { entry: true, input: typed<{ sceneId: string }>(), middlewares: [cost] },
    // Both gate: the head runs once neither holds it.
    "render-preview": {
      entry: true,
      input: typed<{ sceneId: string }>(),
      middlewares: [debounce, cost],
    },
  }),
  chainMiddlewares: [
    createDebounceMiddleware(debounce, { stateAdapter }),
    createCostMiddleware({ stateAdapter }),
  ],
});

export const useCases = async (txCtx: PgTxContext) => {
  const render = await client.createChain({
    ...txCtx,
    typeName: "render",
    input: { sceneId: "s1" },
    cost: { tenantId: "t1", cpu: 4, gpu: 1 },
  });
  render.costAdmitted satisfies boolean;

  const preview = await client.createChain({
    ...txCtx,
    typeName: "render-preview",
    input: { sceneId: "s1" },
    debounce: { key: "preview:s1", delayMs: 1_000 },
    cost: { tenantId: "t1", cpu: 1, gpu: 0 },
  });
  // Inside debounce, which may return its pending chain without running cost.
  preview.costAdmitted satisfies boolean | undefined;

  // After a plan or the capacity was raised.
  await client.middlewares.cost.admit({ ...txCtx });
};

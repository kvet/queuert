import { createClient, defineJobTypes } from "../3-chain-middlewares/api.ts";
import {
  type DebounceStateAdapter,
  createDebounceJobTypes,
  createDebounceMiddleware,
  createDebounceProcessors,
  defineDebounceMiddleware,
} from "../6-debounce/api.ts";
import { type PgTxContext, type StateAdapter, typed } from "../core.ts";
import { cost, costJobTypes, createCostMiddleware, createCostProcessors } from "./api.ts";

declare const stateAdapter: StateAdapter<PgTxContext, "async"> &
  DebounceStateAdapter<PgTxContext, "async">;

const debounce = defineDebounceMiddleware({ name: "debounce" });

const client = createClient({
  stateAdapter,
  jobTypes: [
    defineJobTypes({
      render: { entry: true, input: typed<{ sceneId: string }>(), middlewares: [cost] },
      // Both gate: the head runs once neither holds it. Debounce locks heads before `next`, so
      // it goes last.
      "render-preview": {
        entry: true,
        input: typed<{ sceneId: string }>(),
        middlewares: [cost, debounce],
      },
    }),
    costJobTypes,
    createDebounceJobTypes(debounce),
  ],
  chainMiddlewares: [
    createCostMiddleware({ stateAdapter }),
    createDebounceMiddleware(debounce, { stateAdapter }),
  ],
});

export const processors = [
  createCostProcessors({ client }),
  createDebounceProcessors({ definition: debounce, client }),
];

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
  // Outside debounce: a create debounce merges into its pending chain holds that chain's room.
  preview.costAdmitted satisfies boolean;
  preview.debounced satisfies boolean | undefined;

  // After a plan or the capacity was raised.
  await client.middlewares.cost.admit({ ...txCtx });
};

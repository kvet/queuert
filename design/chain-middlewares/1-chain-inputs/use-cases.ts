import type { StateAdapter } from "../core.ts";
import type { Client } from "./api.ts";

type TxContext = { sql: unknown };
declare const client: Client<
  { reindex: { input: { indexId: string }; output: null } },
  StateAdapter<TxContext, "async">
>;

export const useCases = async (txCtx: TxContext) => {
  await client.setChainInputs({
    ...txCtx,
    items: [{ id: "c1", typeName: "reindex", input: { indexId: "products" } }],
  });

  await client.setChainInputs({
    ...txCtx,
    // @ts-expect-error the input of another type
    items: [{ id: "c1", typeName: "reindex", input: { sceneId: "s1" } }],
  });
};

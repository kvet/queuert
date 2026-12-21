import type { StateAdapter } from "../core.ts";
import type { Client, JobStatus } from "./api.ts";

type TxContext = { sql: unknown };
declare const client: Client<
  { render: { input: null; output: null } },
  StateAdapter<TxContext, "async">
>;

export const useCases = async (txCtx: TxContext) => {
  const [chain] = await client.getChains({ ...txCtx, ids: ["c1"] });
  if (chain?.status === "pending") chain.gates satisfies string[];

  // @ts-expect-error only a pending chain has gates
  if (chain?.status === "running") chain.gates;

  "gated" satisfies JobStatus;
};

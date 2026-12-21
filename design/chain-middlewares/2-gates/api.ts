/* Slice 2: gates on a pending chain and the `gated` job status. */

import type * as Slice1 from "../1-chain-inputs/api.ts";
import type * as Core from "../core.ts";

/** A head is `gated` while its chain has gates; the claim never takes it. */
export type JobStatus = Core.JobStatus | "gated";

/** The names of the middlewares holding a pending chain back; empty when none does. */
export type PendingGates = { gates: string[] };

export type Chain<
  TTypeName extends string = string,
  TInput = unknown,
  TOutput = unknown,
> = Core.Chain<TTypeName, TInput, TOutput, PendingGates>;
export type AnyChain = Chain;

export type Client<
  TTypes extends Core.EntryTypes,
  TStateAdapter extends Core.AnyStateAdapter,
> = Slice1.Client<TTypes, TStateAdapter, PendingGates>;

/** Internal, on the state adapter: what slice 3 builds `next({ gated })` and `admitChains` on. */
export type GatesStateAdapter<TTxContext, TMode extends Core.Mode> = {
  /** Creates heads with gates: their status is `gated`. */
  createJobs: (options: {
    txCtx: TTxContext;
    jobs: { id: string; typeName: string; input: unknown; gates: string[] }[];
  }) => Core.ModeResult<TMode, Chain[]>;
  /**
   * Removes `gate` from the chains, locking their heads in ID order. A head left without gates
   * turns `pending`. Returns the chains it removed the gate from.
   */
  removeChainGates: (options: {
    txCtx: TTxContext;
    gate: string;
    chainIds: string[];
  }) => Core.ModeResult<TMode, Chain[]>;
};

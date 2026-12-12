import type { BaseJobTypeDefinitions } from "../job-types/job-type.ts";
import type { JobTypeEntryNames } from "../job-types/job-types.resolvers.ts";
import type { ChainPriority } from "./priority.ts";

/**
 * Possible statuses of a chain: `pending` until it starts, `blocked` while its current job waits on
 * blockers, `running` once started, and `completed` once its last job completed.
 */
export type ChainStatus = "pending" | "blocked" | "running" | "completed";

/**
 * A chain. Discriminated union on {@link Chain.status | status}.
 *
 * A chain is identified by the ID of its head job, which also carries the chain's status.
 *
 * @typeParam TJobId - The job ID type
 * @typeParam TChainTypeName - The chain type name literal (matches the entry job type name)
 * @typeParam TInput - The chain's input payload type (from the entry job)
 * @typeParam TOutput - The chain's output type (from the final job when completed)
 */
export type Chain<TJobId, TChainTypeName, TInput, TOutput> = ChainFields<
  TJobId,
  TChainTypeName,
  TInput
> &
  (PendingChainFields | BlockedChainFields | RunningChainFields | CompletedChainFields<TOutput>);

/** Fields shared by every {@link Chain} status variant. */
export type ChainFields<TJobId, TChainTypeName, TInput> = {
  /** Chain ID (same as the head job's ID). */
  id: TJobId;
  /** Chain type name (matches the entry job type name). */
  typeName: TChainTypeName;
  /** Input payload provided when the chain was started. */
  input: TInput;
  /** Chain priority, an integer from -5 to 5; due jobs with a higher one are claimed first. */
  priority: ChainPriority;
  /**
   * When the chain is due: the head's `scheduledAt` at creation, moved to the new `scheduledAt` by
   * a `continueWith` with a `schedule` or a reschedule outcome. A failed or reclaimed attempt's
   * backoff, a `continueWith` without a `schedule` and blockers leave it unchanged. Health
   * definitions measure `chainOverdueMs` from it.
   */
  dueSince: Date;
  createdAt: Date;
};

/** Status fields of a `pending` {@link Chain}. @inline */
export type PendingChainFields = { status: "pending" };

/** Status fields of a `blocked` {@link Chain}. @inline */
export type BlockedChainFields = { status: "blocked" };

/** Status fields of a `running` {@link Chain}. @inline */
export type RunningChainFields = { status: "running" };

/** Status fields of a `completed` {@link Chain}. */
export type CompletedChainFields<TOutput> = {
  status: "completed";
  output: TOutput;
  completedAt: Date;
};

export type AnyChain = Chain<any, any, any, any>;

/** A chain narrowed to `"completed"` status. */
export type CompletedChain<TChain extends AnyChain> = Extract<
  TChain,
  {
    status: "completed";
  }
>;

/**
 * A reference to a chain that `awaitChain` and `awaitChains` wait on or a job declares as a
 * blocker: `{ id, typeName? }`, or a chain read or created earlier. A passed `typeName` must match
 * the stored one.
 */
export type ChainRef<TJobId, TChainTypeName extends string> = {
  id: TJobId;
  typeName?: TChainTypeName;
};

/**
 * The chains `listChains` and `countChains` match. `from` and `to` bound the `orderBy` timestamp,
 * which defaults to `completedAt` when `status` is `"completed"` and to `createdAt` otherwise.
 * `orderBy: "dueSince"` takes no `status` and matches every chain that has not completed.
 * `blocking` matches the chains a job references as a blocker.
 */
export type ChainFilter<
  TJobTypeDefinitions extends BaseJobTypeDefinitions,
  TChainTypeName extends JobTypeEntryNames<TJobTypeDefinitions> =
    JobTypeEntryNames<TJobTypeDefinitions>,
> = {
  typeName: TChainTypeName;
  blocking?: boolean;
  from?: Date;
  to?: Date;
} & (
  | { status?: "pending" | "blocked" | "running"; orderBy?: "createdAt" }
  | { status?: undefined; orderBy: "dueSince" }
  | { status: "completed"; orderBy?: "completedAt" }
);

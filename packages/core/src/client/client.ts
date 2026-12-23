import { raceWithSleep, setLongTimeout } from "@queuert/helpers/sleep";
import type { IsUnion } from "@queuert/helpers/typescript";
import { type Mode, type ModeResult, step, syncAsync } from "@queuert/sync-async";

import type { ModeOf } from "../adapter-mode.ts";
import type {
  AnyJobOutcomeFields,
  JobOutcomeResult,
  JobOutcome,
  JobRescheduleOutcome,
} from "../attempt/attempt-handler.types.ts";
import {
  type ChainFilter,
  assertChainsTypeName,
  mapStateChainToChain,
  toStateChainFilter,
} from "../entities/chain.ts";
import type { AnyChain, ChainRef } from "../entities/chain.types.ts";
import {
  type JobFilter,
  assertJobsTypeName,
  mapStateJobToJob,
  toStateJobFilter,
} from "../entities/job.ts";
import type { JobRef } from "../entities/job.types.ts";
import type { OrderDirection, Page } from "../entities/pagination.ts";
import { type ChainPriority, assertChainPriority } from "../entities/priority.ts";
import { type Worker, type WorkerFilter, mapStateWorkerToWorker } from "../entities/worker.ts";
import {
  ChainsNotFoundError,
  JobsAlreadyCompletedError,
  JobsStatusMismatchError,
  JobsNotFoundError,
  WaitChainsTimeoutError,
  toSingleChainError,
  toSingleJobError,
} from "../errors.ts";
import type { BaseJobTypeDefinitions } from "../job-types/job-type.ts";
import type {
  BlockerChains,
  JobTypeBlockedNames,
  JobTypeEntryNames,
  JobTypeNames,
  JobTypeReachingEntry,
  NewChain,
  ResolvedChain,
  ResolvedChainJobs,
  ResolvedJob,
} from "../job-types/job-types.resolvers.ts";
import type { JobTypeDescription, JobTypes } from "../job-types/job-types.ts";
import {
  type JobTypesDefinitions,
  type ValidatedSlices,
  mergeJobTypes,
} from "../job-types/merge-job-types.ts";
import type { NotifyAdapter } from "../notify-adapter/notify-adapter.ts";
import type { Log } from "../observability-adapter/log.ts";
import type { ObservabilityAdapter } from "../observability-adapter/observability-adapter.ts";
import { completedAttemptSpanResult } from "../observability-adapter/observability-helper.ts";
import type {
  GetStateAdapterJobId,
  GetStateAdapterTxContext,
  GetStateAdapterWorkerId,
  StateAdapter,
  StateChain,
} from "../state-adapter/state-adapter.ts";
import { normalizeTxCtx, requireTxCtx } from "../state-adapter/tx-context.ts";
import {
  createTxEffects,
  notifyAfterTransaction,
  registerTxEffects,
  registerTxEffectsAfterError,
} from "../tx-effects/tx-effects.ts";
import { type Helpers, createHelpers, registerHelpers } from "./helpers.ts";
import {
  jobOutcomeKeys,
  parseJobOutcome,
  runApplyJobOutcomes,
  runCreateChains,
  runDeleteChains,
} from "./implementation.ts";

type LockableReadTxContext<TStateAdapter extends StateAdapter<any, any, any, Mode>> =
  | ({ lock?: undefined } & Partial<GetStateAdapterTxContext<TStateAdapter>>)
  | ({ lock: "exclusive" } & GetStateAdapterTxContext<TStateAdapter>);

type ClientJobOutcome<
  TStateAdapter extends StateAdapter<any, any, any, Mode>,
  TJobTypeDefinitions extends BaseJobTypeDefinitions,
  TJobTypeName extends string,
> =
  true extends IsUnion<TJobTypeName>
    ? JobRescheduleOutcome
    : JobOutcome<TStateAdapter, TJobTypeDefinitions, TJobTypeName>;

type ApplyJobOutcomeResult<
  TStateAdapter extends StateAdapter<any, any, any, Mode>,
  TJobTypeDefinitions extends BaseJobTypeDefinitions,
  TJobTypeName extends string,
  TOutcome,
> = TOutcome extends { reschedule: any }
  ? Exclude<
      ResolvedJob<
        GetStateAdapterJobId<TStateAdapter>,
        GetStateAdapterWorkerId<TStateAdapter>,
        TJobTypeDefinitions,
        TJobTypeName
      >,
      { status: "running" | "completed" }
    >
  : JobOutcomeResult<
      TStateAdapter,
      TJobTypeDefinitions,
      TJobTypeName,
      JobTypeReachingEntry<TJobTypeDefinitions, TJobTypeName>,
      TOutcome
    >;

type ApplyJobOutcomesSliceItem<
  TStateAdapter extends StateAdapter<any, any, any, Mode>,
  TJobTypeDefinitions extends BaseJobTypeDefinitions,
  TSliceJobTypeDefinitions extends BaseJobTypeDefinitions,
> = TSliceJobTypeDefinitions extends any
  ? {
      [TJobTypeName in keyof TSliceJobTypeDefinitions & string]: {
        job: JobRef<GetStateAdapterJobId<TStateAdapter>, TJobTypeName>;
      } & JobOutcome<TStateAdapter, TJobTypeDefinitions, TJobTypeName>;
    }[keyof TSliceJobTypeDefinitions & string]
  : never;

type ApplyJobOutcomesItem<
  TStateAdapter extends StateAdapter<any, any, any, Mode>,
  TJobTypeDefinitions extends BaseJobTypeDefinitions,
> =
  | ApplyJobOutcomesSliceItem<TStateAdapter, TJobTypeDefinitions, TJobTypeDefinitions>
  | ({
      job: JobRef<GetStateAdapterJobId<TStateAdapter>, JobTypeNames<TJobTypeDefinitions>>;
    } & JobRescheduleOutcome);

type ApplyJobOutcomesItemFor<
  TStateAdapter extends StateAdapter<any, any, any, Mode>,
  TJobTypeDefinitions extends BaseJobTypeDefinitions,
  TItem,
> = TItem extends {
  job: { typeName: infer TJobTypeName extends JobTypeNames<TJobTypeDefinitions> };
}
  ? {
      job: JobRef<GetStateAdapterJobId<TStateAdapter>, TJobTypeName>;
    } & AcceptReadonlyArrays<ClientJobOutcome<TStateAdapter, TJobTypeDefinitions, TJobTypeName>>
  : {
      job: JobRef<GetStateAdapterJobId<TStateAdapter>, JobTypeNames<TJobTypeDefinitions>>;
    } & JobRescheduleOutcome;

type AcceptReadonlyArrays<T> = T extends readonly unknown[]
  ? { readonly [K in keyof T]: AcceptReadonlyArrays<T[K]> }
  : T extends Date
    ? T
    : T extends object
      ? { [K in keyof T]: AcceptReadonlyArrays<T[K]> }
      : T;

type ApplyJobOutcomesResult<
  TStateAdapter extends StateAdapter<any, any, any, Mode>,
  TJobTypeDefinitions extends BaseJobTypeDefinitions,
  TItems extends readonly unknown[],
> = {
  -readonly [K in keyof TItems]: ApplyJobOutcomeResult<
    TStateAdapter,
    TJobTypeDefinitions,
    TItems[K] extends { job: { typeName?: infer TJobTypeName extends string } }
      ? TJobTypeName
      : JobTypeNames<TJobTypeDefinitions>,
    TItems[K]
  >;
};

type CreateChainsResult<
  TJobId,
  TJobTypeDefinitions extends BaseJobTypeDefinitions,
  TChains extends readonly unknown[],
> = {
  -readonly [K in keyof TChains]: TChains[K] extends {
    typeName: infer TN extends string;
  }
    ? ResolvedChain<TJobId, TJobTypeDefinitions, TN> & { deduplicated: boolean }
    : never;
};

/**
 * The public API for managing chains. Created via {@link createClient}.
 *
 * Methods are split into four categories:
 * - **Mutating** — `createChain`, `createChains`, `applyJobOutcome`, `applyJobOutcomes`, `deleteChain`, `deleteChains`, `setChainPriority`, `setChainPriorities`. Require a transaction context; they throw `Error` if called without a transaction context, or with one the state adapter's `getTransaction` reports as outside an open transaction. With an adapter that fences writes (PostgreSQL, SQLite), they throw {@link SchemaFencedError} once a breaking migration fenced this code version, and change nothing.
 * - **Read-only** — `getChain`, `getChains`, `getJob`, `getJobs`, `getChainTypeNames`, `getJobTypeNames`, `countChains`, `countJobs`, `listChains`, `listJobs`, `listChainJobs`, `getChainTailJob`, `getChainTailJobs`, `getJobBlockers`, `listBlockedJobs`, `getWorker`, `getWorkers`, `countWorkers`, `countWorkerJobs`, `listWorkers`, `listWorkerJobs`. Accept an optional transaction context; `getChain`, `getChains`, `getJob`, `getJobs`, `getChainTailJob`, `getChainTailJobs`, `getWorker` and `getWorkers` require one with `lock: "exclusive"`.
 * - **Registry** — `describeJobTypes`. Reads the client's job types, not the state, and takes no transaction context.
 * - **Waiting** — `awaitChain`, `awaitChains`. Take no transaction context: they poll outside any transaction and listen for notify adapter events.
 */
export type Client<
  TJobTypeDefinitions extends BaseJobTypeDefinitions,
  TStateAdapter extends StateAdapter<any, any, any, Mode>,
  TJobId = GetStateAdapterJobId<TStateAdapter>,
  TWorkerId = GetStateAdapterWorkerId<TStateAdapter>,
  TMode extends Mode = ModeOf<TStateAdapter>,
> = {
  // `awaitChain` leads on purpose: TypeScript compares members in declaration order
  // when it measures `Client`'s variance (once per program, on the first inference
  // or assignment between two `Client` instantiations), and this member settles the
  // comparison cheaply. Leading with `createChain` costs ~4k extra instantiations.

  /**
   * Wait for a chain to complete. Combines polling with notify adapter events.
   *
   * @throws {@link WaitChainTimeoutError} on timeout or abort.
   * @throws {@link ChainNotFoundError} if the chain disappears or never existed.
   * @throws {@link ChainTypeMismatchError} if `typeName` is provided and does not match.
   */
  awaitChain: <
    TChainTypeName extends JobTypeEntryNames<TJobTypeDefinitions> =
      JobTypeEntryNames<TJobTypeDefinitions>,
  >(options: {
    chain: ChainRef<TJobId, TChainTypeName>;
    timeoutMs: number;
    pollIntervalMs?: number;
    signal?: AbortSignal;
  }) => Promise<
    ResolvedChain<TJobId, TJobTypeDefinitions, TChainTypeName> & {
      status: "completed";
    }
  >;

  /**
   * Wait for every chain to complete, with one notify adapter listener for all the chains and one
   * read of the incomplete chains per poll. Returns the completed chains in input order; empty
   * `chains` returns `[]`.
   *
   * @throws {@link WaitChainsTimeoutError} on timeout or abort, listing the chains that have not
   * completed.
   * @throws {@link ChainsNotFoundError} if any chain disappears or never existed.
   * @throws {@link ChainsTypeMismatchError} if any chain's `typeName` is provided and does not match.
   */
  awaitChains: <
    TChainTypeName extends JobTypeEntryNames<TJobTypeDefinitions> =
      JobTypeEntryNames<TJobTypeDefinitions>,
  >(options: {
    chains: readonly ChainRef<TJobId, TChainTypeName>[];
    timeoutMs: number;
    pollIntervalMs?: number;
    signal?: AbortSignal;
  }) => Promise<
    (ResolvedChain<TJobId, TJobTypeDefinitions, TChainTypeName> & {
      status: "completed";
    })[]
  >;

  /**
   * Create a new chain. Returns the created chain with a `deduplicated` flag.
   * Pass `id` to assign a caller-supplied ID for the root job; if the chain is
   * deduplicated, the returned chain carries the existing row's ID, not the
   * caller's.
   *
   * @throws {@link InvalidJobIdError} if `id` fails the state adapter's `validateJobId` check.
   * @throws {@link JobBlockerLimitExceededError} if the root job declares more blockers than the per-job limit.
   * @throws {@link ChainNotFoundError} if a blocker chain does not exist.
   * @throws {@link ChainTypeMismatchError} if a blocker's `typeName` differs from the stored chain's.
   * @throws {@link JobTypeValidationError} if the job type rejects the entry, input, or blockers.
   * @throws {@link UnknownJobTypeError} if a merged registry owns no slice for the job type.
   * @throws TypeError if `deduplication.scope` is missing or not `"incomplete"` / `"any"`.
   * @throws RangeError if `priority` is not an integer from -5 to 5.
   * @throws The state adapter's own error (e.g. a unique-constraint violation) if a caller-supplied `id` is already taken.
   */
  createChain: <TChainTypeName extends JobTypeEntryNames<TJobTypeDefinitions>>(
    options: NewChain<TJobId, TJobTypeDefinitions, TChainTypeName> &
      GetStateAdapterTxContext<TStateAdapter>,
  ) => ModeResult<
    TMode,
    ResolvedChain<TJobId, TJobTypeDefinitions, TChainTypeName> & {
      deduplicated: boolean;
    }
  >;

  /**
   * Create multiple chains in a single batch operation. Returns created chains
   * with `deduplicated` flags, in the same order as input. Each item may carry
   * an optional `id`; dedup wins over a caller-supplied id when applicable.
   *
   * @throws {@link InvalidJobIdsError} (listing every offending item) if any `id` fails the state adapter's `validateJobId` check.
   * @throws {@link JobsBlockerLimitExceededError} (listing every offending item) if any root job declares more blockers than the per-job limit.
   * @throws {@link ChainsNotFoundError} (listing every missing id) if any blocker chain does not exist.
   * @throws {@link ChainsTypeMismatchError} (listing every offending id) if any blocker's `typeName` differs from the stored chain's.
   * @throws {@link JobsTypeValidationError} (listing every offending item) if a job type rejects an item's entry, input, or blockers.
   * @throws {@link UnknownJobTypesError} (listing every offending item) if a merged registry owns no slice for an item's type.
   * @throws TypeError if `deduplication.scope` is missing or not `"incomplete"` / `"any"`.
   * @throws RangeError if `priority` is not an integer from -5 to 5.
   * @throws The state adapter's own error (e.g. a unique-constraint violation) if a caller-supplied `id` is already taken.
   */
  createChains: <const TChains extends readonly NewChain<TJobId, TJobTypeDefinitions>[]>(
    options: {
      items: TChains;
    } & GetStateAdapterTxContext<TStateAdapter>,
  ) => ModeResult<TMode, CreateChainsResult<TJobId, TJobTypeDefinitions, TChains>>;

  /**
   * Delete a single chain by ID. Returns the deleted chain, or `undefined` if no chain with that ID
   * exists. The `applyJobOutcome` of a running job's attempt handler throws
   * {@link JobNotFoundError}, and its attempt is notified as lost, so with a notify adapter its
   * `job.signal` aborts. Locks the chain's head job and current tail first, as `getChainTailJob` with
   * `lock: "exclusive"` does.
   *
   * @throws {@link BlockerReferenceError} if a job references the chain as a blocker.
   */
  deleteChain: <
    TEntryName extends JobTypeEntryNames<TJobTypeDefinitions> =
      JobTypeEntryNames<TJobTypeDefinitions>,
  >(
    options: {
      id: TJobId;
    } & GetStateAdapterTxContext<TStateAdapter>,
  ) => ModeResult<TMode, ResolvedChain<TJobId, TJobTypeDefinitions, TEntryName> | undefined>;

  /**
   * Delete chains by ID. Missing IDs are silently skipped. Locks each chain's head job first, a
   * blocker before the chains in the call that wait on it, then their current tails. Pass a chain
   * together with its blockers to delete them in one call. The `applyJobOutcome` of a running job's
   * attempt handler throws {@link JobNotFoundError}, and its attempt is notified as lost, so with a
   * notify adapter its `job.signal` aborts.
   *
   * @throws {@link BlockerReferenceError} (listing every offending chain in `chainIds`) if a job
   * outside the deleted chains references any of them as a blocker.
   */
  deleteChains: <
    TEntryName extends JobTypeEntryNames<TJobTypeDefinitions> =
      JobTypeEntryNames<TJobTypeDefinitions>,
  >(
    options: {
      ids: TJobId[];
    } & GetStateAdapterTxContext<TStateAdapter>,
  ) => ModeResult<TMode, ResolvedChain<TJobId, TJobTypeDefinitions, TEntryName>[]>;

  /**
   * Set a chain's priority, an integer from -5 to 5, on every job of the chain. Its pending jobs
   * are claimed in their new order from the next claim on. Locks the chain's head and tail jobs
   * first, as `getChainTailJob` with `lock: "exclusive"` does, so a continuation created at the
   * same time gets the new priority too.
   *
   * @throws {@link ChainNotFoundError} if the chain does not exist.
   * @throws {@link ChainTypeMismatchError} if `typeName` is provided and does not match.
   * @throws RangeError if `priority` is not an integer from -5 to 5.
   */
  setChainPriority: <
    TChainTypeName extends JobTypeEntryNames<TJobTypeDefinitions> =
      JobTypeEntryNames<TJobTypeDefinitions>,
  >(
    options: {
      id: TJobId;
      typeName?: TChainTypeName;
      priority: ChainPriority;
    } & GetStateAdapterTxContext<TStateAdapter>,
  ) => ModeResult<TMode, ResolvedChain<TJobId, TJobTypeDefinitions, TChainTypeName>>;

  /**
   * Set the priority of several chains, each an integer from -5 to 5, on every job of each chain,
   * and return the chains in input order. Their pending jobs are claimed in their new order from
   * the next claim on. Locks the chains' head and tail jobs first, as `getChainTailJobs` with
   * `lock: "exclusive"` does, so a continuation created at the same time gets the new priority too.
   *
   * @throws {@link ChainsNotFoundError} (listing every missing id) if any chain does not exist.
   * @throws {@link ChainsTypeMismatchError} (listing every offending id) if any item's `typeName` is provided and does not match.
   * @throws RangeError if any `priority` is not an integer from -5 to 5.
   * @throws TypeError if two items name the same chain.
   */
  setChainPriorities: <
    TChainTypeName extends JobTypeEntryNames<TJobTypeDefinitions> =
      JobTypeEntryNames<TJobTypeDefinitions>,
  >(
    options: {
      items: { id: TJobId; typeName?: TChainTypeName; priority: ChainPriority }[];
    } & GetStateAdapterTxContext<TStateAdapter>,
  ) => ModeResult<TMode, ResolvedChain<TJobId, TJobTypeDefinitions, TChainTypeName>[]>;

  /**
   * Apply one outcome to a job, the same outcomes an attempt handler's `applyJobOutcome` takes:
   * `output` completes the job and its chain, `continueWith` completes the job and continues the
   * chain, and `reschedule` brings the job back later. `job` is `{ id, typeName? }` or a job read
   * earlier; with `output` or `continueWith` its `typeName` must name a single job type.
   *
   * The job is locked and validated as stored, after the head jobs of the blocker chains a
   * `continueWith` outcome names; a passed `status` must match the stored one, so a job read earlier
   * without a lock that changed since throws instead of being overwritten. `output` and
   * `continueWith` complete a blocked, pending or running job. `reschedule` sets `scheduledAt` on a
   * pending job, moves it on a blocked one, which stays blocked and, once its blockers complete,
   * runs no earlier than the new `scheduledAt`, and returns a running one to pending; `reason` is
   * stored as `lastRescheduleReason`. A running job's attempt is lost either way: its handler's
   * `applyJobOutcome` throws {@link JobAlreadyCompletedError} after `output` or `continueWith`, and
   * {@link JobTakenByAnotherWorkerError} after `reschedule`. To leave running jobs alone, read with
   * `lock: "exclusive"` and check `status` first.
   *
   * @throws {@link JobNotFoundError} if the job does not exist.
   * @throws {@link JobAlreadyCompletedError} if the job is already completed.
   * @throws {@link JobStatusMismatchError} if `job.status` differs from the stored job's.
   * @throws {@link JobTypeMismatchError} if `job.typeName` differs from the stored job's.
   * @throws {@link JobBlockerLimitExceededError} if a `continueWith` outcome declares more blockers than the per-job limit.
   * @throws {@link ChainNotFoundError} if a `continueWith` blocker chain does not exist.
   * @throws {@link ChainTypeMismatchError} if a `continueWith` blocker's `typeName` differs from the stored chain's.
   * @throws {@link JobTypeValidationError} if the job type rejects the `output`, or the continuation job type rejects the `continueWith` target, input or blockers.
   * @throws {@link UnknownJobTypeError} if a merged registry owns no slice for the job type.
   * @throws {@link InvalidJobIdError} if a `continueWith` `id` fails the state adapter's `validateJobId` check.
   */
  applyJobOutcome: <
    TJobTypeName extends JobTypeNames<TJobTypeDefinitions> = JobTypeNames<TJobTypeDefinitions>,
    const TOutcome extends ClientJobOutcome<TStateAdapter, TJobTypeDefinitions, TJobTypeName> =
      ClientJobOutcome<TStateAdapter, TJobTypeDefinitions, TJobTypeName>,
  >(
    options: { job: JobRef<TJobId, TJobTypeName> } & TOutcome &
      GetStateAdapterTxContext<TStateAdapter>,
  ) => ModeResult<
    TMode,
    ApplyJobOutcomeResult<TStateAdapter, TJobTypeDefinitions, TJobTypeName, TOutcome>
  >;

  /**
   * Apply an outcome to each of several jobs in one call, each item a `job` with one outcome as in
   * {@link Client.applyJobOutcome | applyJobOutcome}, checked against that item's own `job.typeName`. All or
   * nothing: every job is locked and validated before the first write. Returns the jobs in input order; an
   * array literal of items returns a tuple.
   * Empty `items` returns `[]`.
   *
   * @throws {@link JobsNotFoundError} (listing every offending id) if any job does not exist.
   * @throws {@link JobsAlreadyCompletedError} (listing every offending id) if any job is already completed.
   * @throws {@link JobsStatusMismatchError} (listing every offending id) if any `job.status` differs from the stored job's.
   * @throws {@link JobsTypeMismatchError} (listing every offending id) if any `job.typeName` differs from the stored job's.
   * @throws {@link JobsBlockerLimitExceededError} (listing every offending item) if any `continueWith` outcome declares more blockers than the per-job limit.
   * @throws {@link ChainsNotFoundError} (listing every missing id) if any `continueWith` blocker chain does not exist.
   * @throws {@link ChainsTypeMismatchError} (listing every offending id) if any `continueWith` blocker's `typeName` differs from the stored chain's.
   * @throws {@link JobsTypeValidationError} (listing every offending item) if a job type rejects an `output`, or a continuation job type rejects a `continueWith` target, input or blockers.
   * @throws {@link UnknownJobTypesError} (listing every offending item) if a merged registry owns no slice for an item's type.
   * @throws {@link InvalidJobIdsError} (listing every offending item) if any `continueWith` `id` fails the state adapter's `validateJobId` check.
   * @throws Error if `items` names the same job more than once.
   */
  applyJobOutcomes: <
    const TItems extends readonly { job: JobRef<TJobId, JobTypeNames<TJobTypeDefinitions>> }[] & {
      [K in keyof TItems]: ApplyJobOutcomesItemFor<TStateAdapter, TJobTypeDefinitions, TItems[K]>;
    },
  >(
    options: { items: TItems } & GetStateAdapterTxContext<TStateAdapter>,
  ) => ModeResult<TMode, ApplyJobOutcomesResult<TStateAdapter, TJobTypeDefinitions, TItems>>;

  /**
   * Get a single chain by ID. Pass `typeName` for type narrowing. Pass `lock: "exclusive"` (transaction
   * context required) to lock the chain's head job until the transaction ends.
   *
   * @throws {@link ChainTypeMismatchError} if `typeName` is provided and does not match.
   */
  getChain: <
    TChainTypeName extends JobTypeEntryNames<TJobTypeDefinitions> =
      JobTypeEntryNames<TJobTypeDefinitions>,
  >(
    options: {
      typeName?: TChainTypeName;
      id: TJobId;
    } & LockableReadTxContext<TStateAdapter>,
  ) => ModeResult<TMode, ResolvedChain<TJobId, TJobTypeDefinitions, TChainTypeName> | undefined>;

  /**
   * Get multiple chains by ID. Returns a positional array aligned with the
   * input `ids` — `undefined` for any ID that does not exist. Pass `typeName`
   * to narrow the return type; all found chains must match or
   * {@link ChainsTypeMismatchError} is thrown. Pass `lock: "exclusive"` (transaction context required) to
   * lock each found chain's head job until the transaction ends.
   *
   * @throws {@link ChainsTypeMismatchError} (listing every offending id) if `typeName` is provided and any found chain does not match.
   */
  getChains: <
    TChainTypeName extends JobTypeEntryNames<TJobTypeDefinitions> =
      JobTypeEntryNames<TJobTypeDefinitions>,
  >(
    options: {
      typeName?: TChainTypeName;
      ids: TJobId[];
    } & LockableReadTxContext<TStateAdapter>,
  ) => ModeResult<
    TMode,
    (ResolvedChain<TJobId, TJobTypeDefinitions, TChainTypeName> | undefined)[]
  >;

  /**
   * Get a single job by ID. Pass `typeName` for type narrowing. Pass `lock: "exclusive"` (transaction
   * context required) to lock its chain's head job and then the job until the transaction ends.
   *
   * @throws {@link JobTypeMismatchError} if `typeName` is provided and does not match.
   */
  getJob: <
    TJobTypeName extends JobTypeNames<TJobTypeDefinitions> = JobTypeNames<TJobTypeDefinitions>,
  >(
    options: {
      typeName?: TJobTypeName;
      id: TJobId;
    } & LockableReadTxContext<TStateAdapter>,
  ) => ModeResult<
    TMode,
    ResolvedJob<TJobId, TWorkerId, TJobTypeDefinitions, TJobTypeName> | undefined
  >;

  /**
   * Get multiple jobs by ID. Returns a positional array aligned with the
   * input `ids` — `undefined` for any ID that does not exist. Pass `typeName`
   * to narrow the return type; all found jobs must match or
   * {@link JobsTypeMismatchError} is thrown. Pass `lock: "exclusive"` (transaction context required) to lock
   * each found job's chain head job and then the job until the transaction ends.
   *
   * @throws {@link JobsTypeMismatchError} (listing every offending id) if `typeName` is provided and any found job does not match.
   */
  getJobs: <
    TJobTypeName extends JobTypeNames<TJobTypeDefinitions> = JobTypeNames<TJobTypeDefinitions>,
  >(
    options: {
      typeName?: TJobTypeName;
      ids: TJobId[];
    } & LockableReadTxContext<TStateAdapter>,
  ) => ModeResult<
    TMode,
    (ResolvedJob<TJobId, TWorkerId, TJobTypeDefinitions, TJobTypeName> | undefined)[]
  >;

  /**
   * Get the tail job of a chain: its latest job in chain order, which is the head job while the
   * chain has not continued. Pass `chainTypeName` for type narrowing. Pass `lock: "exclusive"`
   * (transaction context required) to lock the chain's head job and its tail job until the
   * transaction ends, so the tail cannot change before it does. A read that waits on a transaction
   * that continues the chain returns the continuation.
   *
   * @throws {@link ChainTypeMismatchError} if `chainTypeName` is provided and does not match.
   */
  getChainTailJob: <
    TChainTypeName extends JobTypeEntryNames<TJobTypeDefinitions> =
      JobTypeEntryNames<TJobTypeDefinitions>,
  >(
    options: {
      chainId: TJobId;
      chainTypeName?: TChainTypeName;
    } & LockableReadTxContext<TStateAdapter>,
  ) => ModeResult<
    TMode,
    ResolvedChainJobs<TJobId, TWorkerId, TJobTypeDefinitions, TChainTypeName> | undefined
  >;

  /**
   * Get the tail jobs of multiple chains in one state adapter read. Returns a positional array
   * aligned with the input `chainIds` — `undefined` for any chain that does not exist. Pass
   * `chainTypeName` to narrow the return type; all found chains must match or
   * {@link ChainsTypeMismatchError} is thrown. Pass `lock: "exclusive"` (transaction context required) to
   * lock each found chain's head job and tail job until the transaction ends; a read that waits on
   * a transaction that continues a chain returns the continuation.
   *
   * @throws {@link ChainsTypeMismatchError} (listing every offending id) if `chainTypeName` is provided and any found chain does not match.
   */
  getChainTailJobs: <
    TChainTypeName extends JobTypeEntryNames<TJobTypeDefinitions> =
      JobTypeEntryNames<TJobTypeDefinitions>,
  >(
    options: {
      chainIds: TJobId[];
      chainTypeName?: TChainTypeName;
    } & LockableReadTxContext<TStateAdapter>,
  ) => ModeResult<
    TMode,
    (ResolvedChainJobs<TJobId, TWorkerId, TJobTypeDefinitions, TChainTypeName> | undefined)[]
  >;

  /**
   * Get a worker by ID, `undefined` when it has no row: it stopped or its lease was reclaimed. Pass
   * `lock: "exclusive"` (transaction context required) to lock its row until the transaction ends.
   */
  getWorker: <
    TJobTypeName extends JobTypeNames<TJobTypeDefinitions> = JobTypeNames<TJobTypeDefinitions>,
  >(
    options: { id: TWorkerId } & LockableReadTxContext<TStateAdapter>,
  ) => ModeResult<TMode, Worker<TWorkerId, TJobTypeName> | undefined>;

  /**
   * Get multiple workers by ID. Returns a positional array aligned with the input `ids` —
   * `undefined` for any ID with no row. Pass `lock: "exclusive"` (transaction context required) to
   * lock each found worker's row until the transaction ends.
   */
  getWorkers: <
    TJobTypeName extends JobTypeNames<TJobTypeDefinitions> = JobTypeNames<TJobTypeDefinitions>,
  >(
    options: { ids: TWorkerId[] } & LockableReadTxContext<TStateAdapter>,
  ) => ModeResult<TMode, (Worker<TWorkerId, TJobTypeName> | undefined)[]>;

  /**
   * Returns distinct chain type names present in the data, sorted alphabetically.
   */
  getChainTypeNames: <
    TChainTypeName extends JobTypeEntryNames<TJobTypeDefinitions> =
      JobTypeEntryNames<TJobTypeDefinitions>,
  >(
    options?: Partial<GetStateAdapterTxContext<TStateAdapter>>,
  ) => ModeResult<TMode, TChainTypeName[]>;

  /**
   * Returns distinct job type names present in the data, sorted alphabetically.
   */
  getJobTypeNames: <
    TJobTypeName extends JobTypeNames<TJobTypeDefinitions> = JobTypeNames<TJobTypeDefinitions>,
  >(
    options?: Partial<GetStateAdapterTxContext<TStateAdapter>>,
  ) => ModeResult<TMode, TJobTypeName[]>;

  /**
   * Describe the client's job types from its registry, without reading the state: one
   * {@link JobTypeDescription} per job type, with the fields its slice can tell. A job type whose
   * description throws is described by its name only, and logged in one
   * `job_type_description_error` warning, once per job type.
   */
  describeJobTypes: <
    TJobTypeName extends JobTypeNames<TJobTypeDefinitions> = JobTypeNames<TJobTypeDefinitions>,
    TChainTypeName extends JobTypeEntryNames<TJobTypeDefinitions> =
      JobTypeEntryNames<TJobTypeDefinitions>,
  >() => JobTypeDescription<TJobTypeName, TChainTypeName>[];

  /**
   * Count the chains each filter matches, in input order. A count stops at the state adapter's
   * `countCap` and then reports `hasMore`.
   */
  countChains: (
    options: {
      filters: ChainFilter<TJobTypeDefinitions>[];
    } & Partial<GetStateAdapterTxContext<TStateAdapter>>,
  ) => ModeResult<TMode, { count: number; hasMore: boolean }[]>;

  /**
   * Count the jobs each filter matches, in input order. A count stops at the state adapter's
   * `countCap` and then reports `hasMore`.
   *
   * @throws Error if `minConsecutiveFailures` is not a positive integer.
   */
  countJobs: (
    options: {
      filters: JobFilter<TJobTypeDefinitions>[];
    } & Partial<GetStateAdapterTxContext<TStateAdapter>>,
  ) => ModeResult<TMode, { count: number; hasMore: boolean }[]>;

  /**
   * Count the workers each filter matches, in input order. Without `expired`, includes workers
   * whose lease is no longer live and that were not reclaimed yet. A count stops at the state adapter's `countCap`
   * and then reports `hasMore`.
   */
  countWorkers: (
    options: {
      filters: WorkerFilter<TJobTypeDefinitions>[];
    } & Partial<GetStateAdapterTxContext<TStateAdapter>>,
  ) => ModeResult<TMode, { count: number; hasMore: boolean }[]>;

  /**
   * Count the jobs running under each filter's worker, in input order, whether or not the worker
   * still has a row. A count stops at the state adapter's `countCap` and then reports `hasMore`.
   */
  countWorkerJobs: (
    options: {
      filters: { workerId: TWorkerId }[];
    } & Partial<GetStateAdapterTxContext<TStateAdapter>>,
  ) => ModeResult<TMode, { count: number; hasMore: boolean }[]>;

  /**
   * List the chains the filter matches, with cursor-based pagination. Defaults to
   * `orderDirection: "desc"` and `limit: 50`.
   */
  listChains: <
    TChainTypeName extends JobTypeEntryNames<TJobTypeDefinitions> =
      JobTypeEntryNames<TJobTypeDefinitions>,
  >(
    options: ChainFilter<TJobTypeDefinitions, TChainTypeName> & {
      orderDirection?: OrderDirection;
      cursor?: string;
      limit?: number;
    } & Partial<GetStateAdapterTxContext<TStateAdapter>>,
  ) => ModeResult<TMode, Page<ResolvedChain<TJobId, TJobTypeDefinitions, TChainTypeName>>>;

  /**
   * List the jobs the filter matches, with cursor-based pagination. Defaults to
   * `orderDirection: "desc"` and `limit: 50`.
   *
   * @throws Error if `minConsecutiveFailures` is not a positive integer.
   */
  listJobs: <
    TJobTypeName extends JobTypeNames<TJobTypeDefinitions> = JobTypeNames<TJobTypeDefinitions>,
  >(
    options: JobFilter<TJobTypeDefinitions, TJobTypeName> & {
      orderDirection?: OrderDirection;
      cursor?: string;
      limit?: number;
    } & Partial<GetStateAdapterTxContext<TStateAdapter>>,
  ) => ModeResult<TMode, Page<ResolvedJob<TJobId, TWorkerId, TJobTypeDefinitions, TJobTypeName>>>;

  /**
   * List jobs within a specific chain, in chain order. Defaults to ascending
   * order. Pass `chainTypeName` for type narrowing.
   *
   * @throws {@link ChainTypeMismatchError} if `chainTypeName` is provided and does not match.
   */
  listChainJobs: <
    TChainTypeName extends JobTypeEntryNames<TJobTypeDefinitions> =
      JobTypeEntryNames<TJobTypeDefinitions>,
  >(
    options: {
      chainId: TJobId;
      chainTypeName?: TChainTypeName;
      orderDirection?: OrderDirection;
      cursor?: string;
      limit?: number;
    } & Partial<GetStateAdapterTxContext<TStateAdapter>>,
  ) => ModeResult<
    TMode,
    Page<ResolvedChainJobs<TJobId, TWorkerId, TJobTypeDefinitions, TChainTypeName>>
  >;

  /**
   * Get the blocker chains for a specific job. Not paginated — blockers are
   * bounded by design. Pass `typeName` for type narrowing.
   *
   * @throws {@link JobTypeMismatchError} if `typeName` is provided and does not match.
   */
  getJobBlockers: <
    TJobTypeName extends JobTypeNames<TJobTypeDefinitions> = JobTypeNames<TJobTypeDefinitions>,
    // oxlint-disable-next-line typescript/no-unnecessary-type-parameters -- a defaulted result type the caller may narrow; the sync variant uses it once
    TBlockers extends readonly unknown[] = BlockerChains<TJobId, TJobTypeDefinitions, TJobTypeName>,
  >(
    options: {
      jobId: TJobId;
      typeName?: TJobTypeName;
    } & Partial<GetStateAdapterTxContext<TStateAdapter>>,
  ) => ModeResult<TMode, TBlockers>;

  /**
   * List jobs from other chains that are blocked by a given chain. Useful for
   * understanding downstream impact before deletion. Pass `chainTypeName` for type
   * narrowing.
   *
   * @throws {@link ChainTypeMismatchError} if `chainTypeName` is provided and does not match.
   */
  listBlockedJobs: <
    TChainTypeName extends JobTypeEntryNames<TJobTypeDefinitions> =
      JobTypeEntryNames<TJobTypeDefinitions>,
    TBlockedJob = ResolvedJob<
      TJobId,
      TWorkerId,
      TJobTypeDefinitions,
      JobTypeBlockedNames<TJobTypeDefinitions, TChainTypeName> & JobTypeNames<TJobTypeDefinitions>
    >,
  >(
    options: {
      chainId: TJobId;
      chainTypeName?: TChainTypeName;
      orderDirection?: OrderDirection;
      cursor?: string;
      limit?: number;
    } & Partial<GetStateAdapterTxContext<TStateAdapter>>,
  ) => ModeResult<TMode, Page<TBlockedJob>>;

  /**
   * List the workers the filter matches with cursor-based pagination, ordered by `startedAt`, then
   * id. Defaults to `orderDirection: "desc"` and `limit: 50`. Without `expired`, includes workers
   * whose lease is no longer live and that were not reclaimed yet.
   */
  listWorkers: <
    TJobTypeName extends JobTypeNames<TJobTypeDefinitions> = JobTypeNames<TJobTypeDefinitions>,
  >(
    options?: WorkerFilter<TJobTypeDefinitions> & {
      orderDirection?: OrderDirection;
      cursor?: string;
      limit?: number;
    } & Partial<GetStateAdapterTxContext<TStateAdapter>>,
  ) => ModeResult<TMode, Page<Worker<TWorkerId, TJobTypeName>>>;

  /**
   * List the jobs running under a worker with cursor-based pagination, ordered by `attemptAt`,
   * then id, whether or not the worker still has a row. Defaults to `orderDirection: "asc"` and
   * `limit: 50`.
   */
  listWorkerJobs: <
    TJobTypeName extends JobTypeNames<TJobTypeDefinitions> = JobTypeNames<TJobTypeDefinitions>,
  >(
    options: {
      workerId: TWorkerId;
      orderDirection?: OrderDirection;
      cursor?: string;
      limit?: number;
    } & Partial<GetStateAdapterTxContext<TStateAdapter>>,
  ) => ModeResult<TMode, Page<ResolvedJob<TJobId, TWorkerId, TJobTypeDefinitions, TJobTypeName>>>;
};

/**
 * Create a new Queuert client.
 *
 * The client follows its state adapter's mode. Over an async {@link StateAdapter} its
 * state-touching methods return promises. Over a `"sync"` one (better-sqlite3, node:sqlite,
 * bun:sqlite) they return their results directly and throw synchronously, so Queuert's writes join
 * the driver's own transaction, such as `db.transaction(() => …)()`, and a failure rolls it back.
 * `awaitChain` and `awaitChains` return a promise in both modes: they wait on notifications and poll.
 *
 * @param options - Client configuration.
 */
export const createClient = <
  const TJobTypes extends JobTypes<any> | readonly [JobTypes<any>, ...JobTypes<any>[]],
  TStateAdapter extends StateAdapter<any, any, any, Mode>,
>({
  stateAdapter: stateAdapterOption,
  notifyAdapter: notifyAdapterOption,
  observabilityAdapter: observabilityAdapterOption,
  jobTypes: jobTypesOption,
  log,
}: {
  /** Database adapter for job persistence. Its mode sets the client's mode. */
  stateAdapter: TStateAdapter;
  /**
   * Pub/sub adapter that wakes workers and `awaitChain` callers when jobs are scheduled or chains
   * complete. Over an async state adapter it may be of either mode; over a sync state adapter it
   * must be sync too. Defaults to an in-process adapter that reaches only the worker runners
   * created from this client; pass one shared across processes for workers in other processes,
   * which otherwise poll: PostgreSQL, Redis, or IPC for processes on one host.
   *
   * @throws Error if the state adapter is sync and the notify adapter is not.
   */
  notifyAdapter?: ModeOf<TStateAdapter> extends "sync"
    ? NotifyAdapter<"sync">
    : NotifyAdapter<Mode>;
  /** Optional adapter for metrics and tracing. */
  observabilityAdapter?: ObservabilityAdapter;
  /**
   * A single JobTypes slice, or an array of slices to merge. Slices are built
   * with {@link defineJobTypes} or {@link defineCustomJobTypes}.
   */
  jobTypes: TJobTypes extends readonly JobTypes<any>[]
    ? ValidatedSlices<TJobTypes> & TJobTypes
    : TJobTypes;
  /** Optional structured log function. */
  log?: Log;
}): Client<JobTypesDefinitions<TJobTypes>, TStateAdapter> => {
  type TJobTypeDefinitions = JobTypesDefinitions<TJobTypes>;
  type TJobId = GetStateAdapterJobId<TStateAdapter>;
  type TWorkerId = GetStateAdapterWorkerId<TStateAdapter>;
  type TMode = ModeOf<TStateAdapter>;

  const jobTypes = Array.isArray(jobTypesOption)
    ? jobTypesOption.length === 1
      ? (jobTypesOption[0] as JobTypes<any>)
      : // ValidatedSlices duplicate-check is enforced at the createClient signature;
        // internal cast bypasses it since the input is already validated.
        mergeJobTypes(jobTypesOption as never)
    : (jobTypesOption as JobTypes<any>);

  const helpers = createHelpers({
    stateAdapter: stateAdapterOption,
    notifyAdapter: notifyAdapterOption,
    observabilityAdapter: observabilityAdapterOption,
    jobTypes,
    log,
  }) as Helpers<TMode>;
  const reportedDescriptionFailures = new Set<string>();

  const client: Client<TJobTypeDefinitions, TStateAdapter> = {
    createChain: <TChainTypeName extends JobTypeEntryNames<TJobTypeDefinitions>>(
      options: NewChain<TJobId, TJobTypeDefinitions, TChainTypeName> &
        GetStateAdapterTxContext<TStateAdapter>,
    ) =>
      helpers.runInMode(
        syncAsync(function* () {
          const { input, id, typeName, deduplication, priority, schedule, blockers, ...rest } =
            options;
          const txCtx = requireTxCtx(helpers.stateAdapter, rest, "createChain");
          try {
            const [result] = yield* runCreateChains.steps(helpers, {
              chains: [{ typeName, id, input, deduplication, priority, schedule, blockers }],
              txCtx,
            });
            return result as ResolvedChain<TJobId, TJobTypeDefinitions, TChainTypeName> & {
              deduplicated: boolean;
            };
          } catch (error) {
            throw toSingleChainError(toSingleJobError(error));
          }
        }),
      ),

    createChains: <const TChains extends readonly NewChain<TJobId, TJobTypeDefinitions>[]>(
      options: {
        items: TChains;
      } & GetStateAdapterTxContext<TStateAdapter>,
    ) =>
      helpers.runInMode(
        syncAsync(function* () {
          const { items, ...rest } = options;
          const txCtx = requireTxCtx(helpers.stateAdapter, rest, "createChains");
          const created = yield* runCreateChains.steps(helpers, {
            chains: items,
            txCtx,
          });
          return created as unknown as CreateChainsResult<TJobId, TJobTypeDefinitions, TChains>;
        }),
      ),

    deleteChain: <
      TEntryName extends JobTypeEntryNames<TJobTypeDefinitions> =
        JobTypeEntryNames<TJobTypeDefinitions>,
    >(
      options: {
        id: TJobId;
      } & GetStateAdapterTxContext<TStateAdapter>,
    ) =>
      helpers.runInMode(
        syncAsync(function* () {
          const { id, ...rest } = options;
          const deleted = yield* step(
            client.deleteChains<TEntryName>({
              ids: [id],
              ...(rest as GetStateAdapterTxContext<TStateAdapter>),
            }),
          );
          return deleted.find((chain) => chain.id === id);
        }),
      ),

    deleteChains: <
      TEntryName extends JobTypeEntryNames<TJobTypeDefinitions> =
        JobTypeEntryNames<TJobTypeDefinitions>,
    >(
      options: {
        ids: TJobId[];
      } & GetStateAdapterTxContext<TStateAdapter>,
    ) =>
      helpers.runInMode(
        syncAsync(function* () {
          const { ids, ...rest } = options;
          const txCtx = requireTxCtx(helpers.stateAdapter, rest, "deleteChains");
          const deleted = yield* runDeleteChains.steps(helpers, { chainIds: ids, txCtx });
          const deletedChains = deleted.map(
            (stateChain) =>
              mapStateChainToChain(stateChain, helpers.jobTypes) as ResolvedChain<
                TJobId,
                TJobTypeDefinitions,
                TEntryName
              >,
          );
          return deletedChains;
        }),
      ),

    setChainPriority: <
      TChainTypeName extends JobTypeEntryNames<TJobTypeDefinitions> =
        JobTypeEntryNames<TJobTypeDefinitions>,
    >(
      options: {
        id: TJobId;
        typeName?: TChainTypeName;
        priority: ChainPriority;
      } & GetStateAdapterTxContext<TStateAdapter>,
    ) =>
      helpers.runInMode(
        syncAsync(function* () {
          const { id, typeName, priority, ...rest } = options;
          try {
            const [chain] = yield* step(
              client.setChainPriorities<TChainTypeName>({
                ...(rest as GetStateAdapterTxContext<TStateAdapter>),
                items: [{ id, typeName, priority }],
              }),
            );
            return chain;
          } catch (error) {
            throw toSingleChainError(error);
          }
        }),
      ),

    setChainPriorities: <
      TChainTypeName extends JobTypeEntryNames<TJobTypeDefinitions> =
        JobTypeEntryNames<TJobTypeDefinitions>,
    >(
      options: {
        items: { id: TJobId; typeName?: TChainTypeName; priority: ChainPriority }[];
      } & GetStateAdapterTxContext<TStateAdapter>,
    ) =>
      helpers.runInMode(
        syncAsync(function* () {
          const {
            items,
            ...rest
          }: { items: { id: TJobId; typeName?: string; priority: ChainPriority }[] } = options;
          for (const { priority } of items) assertChainPriority(priority);
          const chainIds = items.map(({ id }) => id);
          const repeated = chainIds.filter((id, index) => chainIds.indexOf(id) !== index);
          if (repeated.length > 0) {
            throw new TypeError(
              `Chains named more than once: ${[...new Set(repeated)].join(", ")}`,
            );
          }
          const txCtx = requireTxCtx(helpers.stateAdapter, rest, "setChainPriorities");
          if (items.length === 0) {
            return [] as ResolvedChain<TJobId, TJobTypeDefinitions, TChainTypeName>[];
          }
          const locked = (yield* step(
            helpers.stateAdapter.getChainTails({ txCtx, chainIds, lock: "exclusive" }),
          )).map((tail) => tail?.chain);
          const missing = chainIds.filter((_, index) => locked[index] === undefined);
          if (missing.length > 0) {
            throw new ChainsNotFoundError(`Chains not found: ${missing.join(", ")}`, {
              chainIds: missing,
            });
          }
          assertChainsTypeName(locked, {
            chainIds,
            typeNames: items.map(({ typeName }) => typeName),
          });
          const updated = yield* step(
            helpers.stateAdapter.setChainPriorities({
              txCtx,
              chains: items.map(({ id, priority }) => ({ chainId: id, priority })),
            }),
          );
          return updated.map(
            (stateChain) =>
              mapStateChainToChain(stateChain!, helpers.jobTypes) as ResolvedChain<
                TJobId,
                TJobTypeDefinitions,
                TChainTypeName
              >,
          );
        }),
      ),

    applyJobOutcome: <
      TJobTypeName extends JobTypeNames<TJobTypeDefinitions> = JobTypeNames<TJobTypeDefinitions>,
    >(
      options: { job: JobRef<TJobId, TJobTypeName> } & ClientJobOutcome<
        TStateAdapter,
        TJobTypeDefinitions,
        TJobTypeName
      > &
        GetStateAdapterTxContext<TStateAdapter>,
    ) =>
      helpers.runInMode(
        syncAsync(function* () {
          const { job, output, continueWith, reschedule, reason, fail, ...txCtxFields } =
            options as { job: JobRef<TJobId, TJobTypeName> } & AnyJobOutcomeFields;
          const outcome = parseJobOutcome(options, {
            method: "applyJobOutcome",
            outcomeKeys: jobOutcomeKeys,
          });
          const txCtx = requireTxCtx(helpers.stateAdapter, txCtxFields, "applyJobOutcome");
          try {
            const [applied] = yield* step(
              client.applyJobOutcomes({
                ...(txCtx as GetStateAdapterTxContext<TStateAdapter>),
                items: [
                  { job, ...outcome } as ApplyJobOutcomesItem<TStateAdapter, TJobTypeDefinitions>,
                ],
              }),
            );
            return applied;
          } catch (error) {
            throw toSingleChainError(toSingleJobError(error));
          }
        }),
      ),

    applyJobOutcomes: <
      const TItems extends readonly { job: JobRef<TJobId, JobTypeNames<TJobTypeDefinitions>> }[] & {
        [K in keyof TItems]: ApplyJobOutcomesItemFor<TStateAdapter, TJobTypeDefinitions, TItems[K]>;
      },
    >(
      options: { items: TItems } & GetStateAdapterTxContext<TStateAdapter>,
    ) =>
      helpers.runInMode(
        syncAsync(function* () {
          const { items, ...rest } = options;
          const txCtx = requireTxCtx(helpers.stateAdapter, rest, "applyJobOutcomes");
          if (items.length === 0) {
            return [] as unknown as ApplyJobOutcomesResult<
              TStateAdapter,
              TJobTypeDefinitions,
              TItems
            >;
          }

          const typedItems = items as readonly ({
            job: JobRef<TJobId, string>;
          } & AnyJobOutcomeFields)[];
          const parsedItems = typedItems.map((item) => ({
            job: item.job,
            outcome: parseJobOutcome(item, {
              method: "applyJobOutcomes",
              outcomeKeys: jobOutcomeKeys,
            }),
          }));
          const jobIds = parsedItems.map(({ job }) => job.id);
          if (new Set(jobIds).size !== jobIds.length) {
            throw new Error("applyJobOutcomes requires each job at most once");
          }

          const blockerChainIds = parsedItems.flatMap(({ outcome }) =>
            "continueWith" in outcome
              ? (outcome.continueWith.blockers ?? []).map((blocker) => blocker.id)
              : [],
          );
          const lockedBlockerChains =
            blockerChainIds.length > 0
              ? yield* step(
                  helpers.stateAdapter.getChains({
                    txCtx,
                    chainIds: blockerChainIds,
                    lock: "exclusive",
                  }),
                )
              : [];
          const stateJobs = yield* step(
            helpers.stateAdapter.getJobs({ txCtx, jobIds, lock: "exclusive" }),
          );
          const effects = createTxEffects();
          try {
            effects.notify({
              lockedPendingJobs: [
                ...lockedBlockerChains.flatMap((chain) =>
                  chain?.head.status === "pending" ? [chain.head] : [],
                ),
                ...stateJobs.flatMap((job) => (job?.status === "pending" ? [job] : [])),
              ],
            });
            const assertApplicable = (): void => {
              const notFound = jobIds.filter((_, index) => stateJobs[index] === undefined);
              if (notFound.length > 0) {
                throw new JobsNotFoundError(`Jobs not found: ${notFound.join(", ")}`, {
                  jobIds: notFound,
                });
              }
              const alreadyCompleted = jobIds.filter(
                (_, index) => stateJobs[index]!.status === "completed",
              );
              if (alreadyCompleted.length > 0) {
                throw new JobsAlreadyCompletedError(
                  `Cannot apply outcomes to jobs that are already completed: ${alreadyCompleted.join(", ")}`,
                  { jobIds: alreadyCompleted },
                );
              }
              const changed = parsedItems.flatMap(({ job: { id, status } }, index) =>
                status !== undefined && stateJobs[index]!.status !== status
                  ? [{ id, expectedStatus: status, actualStatus: stateJobs[index]!.status }]
                  : [],
              );
              if (changed.length > 0) {
                throw new JobsStatusMismatchError(
                  `Jobs changed status since they were read: ${changed.map(({ id }) => id).join(", ")}`,
                  {
                    jobIds: changed.map(({ id }) => id),
                    expectedStatuses: changed.map(({ expectedStatus }) => expectedStatus),
                    actualStatuses: changed.map(({ actualStatus }) => actualStatus),
                  },
                );
              }
              assertJobsTypeName(stateJobs, {
                jobIds,
                typeNames: parsedItems.map(({ job }) => job.typeName),
              });
            };

            assertApplicable();
            const applied = yield* runApplyJobOutcomes.steps(helpers, {
              txCtx,
              effects,
              items: parsedItems.map(({ outcome }, index) => ({ job: stateJobs[index]!, outcome })),
            });
            effects.notify({
              settledJobIds: jobIds,
              jobAttemptsLost: applied.flatMap((written, index) =>
                written !== undefined && stateJobs[index]!.status === "running" ? [written.id] : [],
              ),
            });

            const appliedJobs = applied.map((written, index) => {
              if (written === undefined) {
                throw new Error(`Job ${jobIds[index]} changed under its lock`);
              }
              effects.onCommit(() => {
                helpers.observabilityHelper
                  .startAttemptSpan(written, { workerId: null, workerSlot: null })
                  ?.end(completedAttemptSpanResult(written));
              });
              return mapStateJobToJob(written, helpers.jobTypes);
            });
            registerTxEffects(helpers, txCtx, effects);
            return appliedJobs as unknown as ApplyJobOutcomesResult<
              TStateAdapter,
              TJobTypeDefinitions,
              TItems
            >;
          } catch (error) {
            registerTxEffectsAfterError(helpers, txCtx, effects);
            throw error;
          }
        }),
      ),

    awaitChain: async <
      TChainTypeName extends JobTypeEntryNames<TJobTypeDefinitions> =
        JobTypeEntryNames<TJobTypeDefinitions>,
    >(options: {
      chain: ChainRef<TJobId, TChainTypeName>;
      timeoutMs: number;
      pollIntervalMs?: number;
      signal?: AbortSignal;
    }): Promise<
      ResolvedChain<TJobId, TJobTypeDefinitions, TChainTypeName> & { status: "completed" }
    > => {
      const { chain, ...waitOptions } = options;
      try {
        const [completedChain] = await client.awaitChains<TChainTypeName>({
          chains: [chain],
          ...waitOptions,
        });
        return completedChain;
      } catch (error) {
        throw toSingleChainError(error);
      }
    },

    awaitChains: async <
      TChainTypeName extends JobTypeEntryNames<TJobTypeDefinitions> =
        JobTypeEntryNames<TJobTypeDefinitions>,
    >(options: {
      chains: readonly ChainRef<TJobId, TChainTypeName>[];
      timeoutMs: number;
      pollIntervalMs?: number;
      signal?: AbortSignal;
    }): Promise<
      (ResolvedChain<TJobId, TJobTypeDefinitions, TChainTypeName> & { status: "completed" })[]
    > => {
      const { chains, timeoutMs, pollIntervalMs = 15_000, signal } = options;
      if (chains.length === 0) return [];
      const chainIds = chains.map(({ id }) => id);
      const typeNames = chains.map(({ typeName }) => typeName);

      const uniqueChainIds = [...new Set(chainIds)];
      const completedChains = new Map<string, AnyChain>();

      const readChains = async (ids: TJobId[]) => {
        const stateChains = await helpers.stateAdapter.getChains({ chainIds: ids });
        const missingChainIds = [
          ...new Set(ids.filter((_, index) => stateChains[index] === undefined)),
        ];
        if (missingChainIds.length > 0) {
          throw new ChainsNotFoundError(`Chains not found: ${missingChainIds.join(", ")}`, {
            chainIds: missingChainIds,
          });
        }
        return stateChains.filter((stateChain) => stateChain !== undefined);
      };
      const recordCompleted = (stateChains: StateChain[]): void => {
        for (const stateChain of stateChains) {
          if (stateChain.status === "completed") {
            completedChains.set(stateChain.id, mapStateChainToChain(stateChain, helpers.jobTypes));
          }
        }
      };
      const runningChainIds = () => uniqueChainIds.filter((id) => !completedChains.has(id));

      const timeoutController = new AbortController();
      const clearTimeoutTimer = setLongTimeout(() => {
        timeoutController.abort();
      }, timeoutMs);
      const timeoutSignal = timeoutController.signal;
      const combinedSignal = signal ? AbortSignal.any([signal, timeoutSignal]) : timeoutSignal;

      let resolveNotification: (() => void) | null = null;
      let notificationPromise!: Promise<void>;
      const resetNotificationPromise = (): void => {
        const { promise, resolve } = Promise.withResolvers<void>();
        notificationPromise = promise;
        resolveNotification = resolve;
      };
      resetNotificationPromise();

      try {
        const dispose = await helpers.notifyHelper.listenChainsCompleted(uniqueChainIds, () => {
          resolveNotification?.();
        });
        try {
          const firstChains = await readChains(chainIds);
          assertChainsTypeName(firstChains, { chainIds, typeNames });
          recordCompleted(firstChains);
          while (runningChainIds().length > 0 && !combinedSignal.aborted) {
            await raceWithSleep(notificationPromise, pollIntervalMs, { signal: combinedSignal });
            resetNotificationPromise();
            recordCompleted(await readChains(runningChainIds()));
          }

          const stillRunningChainIds = runningChainIds();
          if (stillRunningChainIds.length === 0) {
            return chainIds.map((id) => completedChains.get(id)) as (ResolvedChain<
              TJobId,
              TJobTypeDefinitions,
              TChainTypeName
            > & { status: "completed" })[];
          }
          throw new WaitChainsTimeoutError(
            signal?.aborted
              ? `Wait for chains ${stillRunningChainIds.join(", ")} was aborted`
              : `Timeout waiting for chains ${stillRunningChainIds.join(", ")} to complete after ${timeoutMs}ms`,
            { chainIds: stillRunningChainIds, timeoutMs, cause: signal?.reason },
          );
        } finally {
          await dispose();
        }
      } finally {
        clearTimeoutTimer();
      }
    },

    getChain: <
      TChainTypeName extends JobTypeEntryNames<TJobTypeDefinitions> =
        JobTypeEntryNames<TJobTypeDefinitions>,
    >(
      options: {
        typeName?: TChainTypeName;
        id: TJobId;
        lock?: "exclusive";
      } & Partial<GetStateAdapterTxContext<TStateAdapter>>,
    ) =>
      helpers.runInMode(
        syncAsync(function* () {
          const { id, typeName, ...rest } = options;
          try {
            const [chain] = yield* step(
              client.getChains<TChainTypeName>({
                typeName,
                ids: [id],
                ...(rest as LockableReadTxContext<TStateAdapter>),
              }),
            );
            return chain;
          } catch (error) {
            throw toSingleChainError(error);
          }
        }),
      ),

    getChains: <
      TChainTypeName extends JobTypeEntryNames<TJobTypeDefinitions> =
        JobTypeEntryNames<TJobTypeDefinitions>,
    >(
      options: {
        typeName?: TChainTypeName;
        ids: TJobId[];
        lock?: "exclusive";
      } & Partial<GetStateAdapterTxContext<TStateAdapter>>,
    ) =>
      helpers.runInMode(
        syncAsync(function* () {
          const { ids, typeName, lock, ...rest } = options;

          if (ids.length === 0) {
            return [] as (ResolvedChain<TJobId, TJobTypeDefinitions, TChainTypeName> | undefined)[];
          }

          const lockedTxCtx =
            lock === "exclusive"
              ? requireTxCtx(helpers.stateAdapter, rest, "getChains")
              : undefined;
          const stateChains = yield* step(
            lockedTxCtx !== undefined
              ? helpers.stateAdapter.getChains({
                  txCtx: lockedTxCtx,
                  chainIds: ids,
                  lock: "exclusive",
                })
              : helpers.stateAdapter.getChains({ txCtx: normalizeTxCtx(rest), chainIds: ids }),
          );
          if (lockedTxCtx !== undefined) {
            notifyAfterTransaction(helpers, lockedTxCtx, {
              lockedPendingJobs: stateChains.flatMap((stateChain) =>
                stateChain?.head.status === "pending" ? [stateChain.head] : [],
              ),
            });
          }
          if (typeName !== undefined) {
            assertChainsTypeName(stateChains, {
              chainIds: ids,
              typeNames: ids.map(() => typeName),
            });
          }

          return stateChains.map((stateChain) => {
            if (!stateChain) return undefined;

            return mapStateChainToChain(stateChain, helpers.jobTypes) as ResolvedChain<
              TJobId,
              TJobTypeDefinitions,
              TChainTypeName
            >;
          });
        }),
      ),

    getJob: <
      TJobTypeName extends JobTypeNames<TJobTypeDefinitions> = JobTypeNames<TJobTypeDefinitions>,
    >(
      options: {
        typeName?: TJobTypeName;
        id: TJobId;
        lock?: "exclusive";
      } & Partial<GetStateAdapterTxContext<TStateAdapter>>,
    ) =>
      helpers.runInMode(
        syncAsync(function* () {
          const { id, typeName, ...rest } = options;
          try {
            const [job] = yield* step(
              client.getJobs<TJobTypeName>({
                typeName,
                ids: [id],
                ...(rest as LockableReadTxContext<TStateAdapter>),
              }),
            );
            return job;
          } catch (error) {
            throw toSingleJobError(error);
          }
        }),
      ),

    getJobs: <
      TJobTypeName extends JobTypeNames<TJobTypeDefinitions> = JobTypeNames<TJobTypeDefinitions>,
    >(
      options: {
        typeName?: TJobTypeName;
        ids: TJobId[];
        lock?: "exclusive";
      } & Partial<GetStateAdapterTxContext<TStateAdapter>>,
    ) =>
      helpers.runInMode(
        syncAsync(function* () {
          const { ids, typeName, lock, ...rest } = options;

          if (ids.length === 0) {
            return [] as (
              | ResolvedJob<TJobId, TWorkerId, TJobTypeDefinitions, TJobTypeName>
              | undefined
            )[];
          }

          const lockedTxCtx =
            lock === "exclusive" ? requireTxCtx(helpers.stateAdapter, rest, "getJobs") : undefined;
          const stateJobs = yield* step(
            lockedTxCtx !== undefined
              ? helpers.stateAdapter.getJobs({
                  txCtx: lockedTxCtx,
                  jobIds: ids,
                  lock: "exclusive",
                })
              : helpers.stateAdapter.getJobs({ txCtx: normalizeTxCtx(rest), jobIds: ids }),
          );
          if (lockedTxCtx !== undefined) {
            notifyAfterTransaction(helpers, lockedTxCtx, {
              lockedPendingJobs: stateJobs.flatMap((stateJob) =>
                stateJob?.status === "pending" ? [stateJob] : [],
              ),
            });
          }
          assertJobsTypeName(stateJobs, { jobIds: ids, typeNames: ids.map(() => typeName) });

          return stateJobs.map((stateJob) => {
            if (!stateJob) return undefined;

            return mapStateJobToJob(stateJob, helpers.jobTypes) as ResolvedJob<
              TJobId,
              TWorkerId,
              TJobTypeDefinitions,
              TJobTypeName
            >;
          });
        }),
      ),

    getChainTailJob: <
      TChainTypeName extends JobTypeEntryNames<TJobTypeDefinitions> =
        JobTypeEntryNames<TJobTypeDefinitions>,
    >(
      options: {
        chainId: TJobId;
        chainTypeName?: TChainTypeName;
        lock?: "exclusive";
      } & Partial<GetStateAdapterTxContext<TStateAdapter>>,
    ) =>
      helpers.runInMode(
        syncAsync(function* () {
          const { chainId, chainTypeName, ...rest } = options;
          try {
            const [tailJob] = yield* step(
              client.getChainTailJobs<TChainTypeName>({
                chainIds: [chainId],
                chainTypeName,
                ...(rest as LockableReadTxContext<TStateAdapter>),
              }),
            );
            return tailJob;
          } catch (error) {
            throw toSingleChainError(error);
          }
        }),
      ),

    getChainTailJobs: <
      TChainTypeName extends JobTypeEntryNames<TJobTypeDefinitions> =
        JobTypeEntryNames<TJobTypeDefinitions>,
    >(
      options: {
        chainIds: TJobId[];
        chainTypeName?: TChainTypeName;
        lock?: "exclusive";
      } & Partial<GetStateAdapterTxContext<TStateAdapter>>,
    ) =>
      helpers.runInMode(
        syncAsync(function* () {
          const { chainIds, chainTypeName, lock, ...rest } = options;

          if (chainIds.length === 0) {
            return [] as (
              | ResolvedChainJobs<TJobId, TWorkerId, TJobTypeDefinitions, TChainTypeName>
              | undefined
            )[];
          }

          const lockedTxCtx =
            lock === "exclusive"
              ? requireTxCtx(helpers.stateAdapter, rest, "getChainTailJobs")
              : undefined;
          const tailJobs = yield* step(
            lockedTxCtx !== undefined
              ? helpers.stateAdapter.getChainTails({
                  txCtx: lockedTxCtx,
                  chainIds,
                  lock: "exclusive",
                })
              : helpers.stateAdapter.getChainTails({ txCtx: normalizeTxCtx(rest), chainIds }),
          );
          if (lockedTxCtx !== undefined) {
            notifyAfterTransaction(helpers, lockedTxCtx, {
              lockedPendingJobs: tailJobs.flatMap((tailJob) =>
                tailJob?.status === "pending" ? [tailJob] : [],
              ),
            });
          }
          if (chainTypeName !== undefined) {
            assertChainsTypeName(
              tailJobs.map((tailJob) => tailJob?.chain),
              { chainIds, typeNames: chainIds.map(() => chainTypeName) },
            );
          }

          return tailJobs.map((tailJob) => {
            if (!tailJob) return undefined;

            return mapStateJobToJob(tailJob, helpers.jobTypes) as ResolvedChainJobs<
              TJobId,
              TWorkerId,
              TJobTypeDefinitions,
              TChainTypeName
            >;
          });
        }),
      ),

    getWorker: <
      TJobTypeName extends JobTypeNames<TJobTypeDefinitions> = JobTypeNames<TJobTypeDefinitions>,
    >({
      id,
      ...rest
    }: { id: TWorkerId; lock?: "exclusive" } & Partial<GetStateAdapterTxContext<TStateAdapter>>) =>
      helpers.runInMode(
        syncAsync(function* () {
          const [worker] = yield* step(
            client.getWorkers<TJobTypeName>({
              ids: [id],
              ...(rest as LockableReadTxContext<TStateAdapter>),
            }),
          );
          return worker;
        }),
      ),

    getWorkers: <
      TJobTypeName extends JobTypeNames<TJobTypeDefinitions> = JobTypeNames<TJobTypeDefinitions>,
    >({
      ids,
      lock,
      ...rest
    }: { ids: TWorkerId[]; lock?: "exclusive" } & Partial<
      GetStateAdapterTxContext<TStateAdapter>
    >) =>
      helpers.runInMode(
        syncAsync(function* () {
          if (ids.length === 0) {
            return [] as (Worker<TWorkerId, TJobTypeName> | undefined)[];
          }
          const stateWorkers = yield* step(
            lock === "exclusive"
              ? helpers.stateAdapter.getWorkers({
                  txCtx: requireTxCtx(helpers.stateAdapter, rest, "getWorkers"),
                  workerIds: ids,
                  lock: "exclusive",
                })
              : helpers.stateAdapter.getWorkers({
                  txCtx: normalizeTxCtx(rest),
                  workerIds: ids,
                }),
          );
          return stateWorkers.map((stateWorker) =>
            stateWorker
              ? (mapStateWorkerToWorker(stateWorker) as Worker<TWorkerId, TJobTypeName>)
              : undefined,
          );
        }),
      ),

    getChainTypeNames: <
      TChainTypeName extends JobTypeEntryNames<TJobTypeDefinitions> =
        JobTypeEntryNames<TJobTypeDefinitions>,
    >(
      options?: Partial<GetStateAdapterTxContext<TStateAdapter>>,
    ) =>
      helpers.runInMode(
        syncAsync(function* () {
          const txCtx = options ? normalizeTxCtx(options as Record<string, unknown>) : undefined;
          const names = yield* step(helpers.stateAdapter.getChainTypeNames({ txCtx }));
          return names.sort() as TChainTypeName[];
        }),
      ),

    getJobTypeNames: <
      TJobTypeName extends JobTypeNames<TJobTypeDefinitions> = JobTypeNames<TJobTypeDefinitions>,
    >(
      options?: Partial<GetStateAdapterTxContext<TStateAdapter>>,
    ) =>
      helpers.runInMode(
        syncAsync(function* () {
          const txCtx = options ? normalizeTxCtx(options as Record<string, unknown>) : undefined;
          const names = yield* step(helpers.stateAdapter.getJobTypeNames({ txCtx }));
          return names.sort() as TJobTypeName[];
        }),
      ),

    describeJobTypes: <TJobTypeName extends string, TChainTypeName extends string>() => {
      const failures: { typeName: string; error: unknown }[] = [];
      const described = helpers.jobTypes.getTypeNames().map((typeName) => {
        try {
          return helpers.jobTypes.describeJobType(typeName) ?? { typeName };
        } catch (error) {
          if (!reportedDescriptionFailures.has(typeName)) {
            reportedDescriptionFailures.add(typeName);
            failures.push({ typeName, error });
          }
          return { typeName };
        }
      });
      if (failures.length > 0) helpers.observabilityHelper.jobTypeDescriptionError(failures);
      return described as JobTypeDescription<TJobTypeName, TChainTypeName>[];
    },

    countChains: ({ filters, ...rest }) =>
      helpers.runInMode(
        syncAsync(function* () {
          const stateFilters = filters.map(toStateChainFilter);
          if (stateFilters.length === 0) return [];
          return yield* step(
            helpers.stateAdapter.countChains({
              txCtx: normalizeTxCtx(rest as Record<string, unknown>),
              filters: stateFilters,
            }),
          );
        }),
      ),

    countJobs: ({ filters, ...rest }) =>
      helpers.runInMode(
        syncAsync(function* () {
          const stateFilters = filters.map(toStateJobFilter);
          if (stateFilters.length === 0) return [];
          return yield* step(
            helpers.stateAdapter.countJobs({
              txCtx: normalizeTxCtx(rest as Record<string, unknown>),
              filters: stateFilters,
            }),
          );
        }),
      ),

    countWorkers: ({ filters, ...rest }) =>
      helpers.runInMode(
        syncAsync(function* () {
          if (filters.length === 0) return [];
          return yield* step(
            helpers.stateAdapter.countWorkers({ txCtx: normalizeTxCtx(rest), filters }),
          );
        }),
      ),

    countWorkerJobs: ({ filters, ...rest }) =>
      helpers.runInMode(
        syncAsync(function* () {
          if (filters.length === 0) return [];
          return yield* step(
            helpers.stateAdapter.countWorkerJobs({ txCtx: normalizeTxCtx(rest), filters }),
          );
        }),
      ),

    listChains: <
      TChainTypeName extends JobTypeEntryNames<TJobTypeDefinitions> =
        JobTypeEntryNames<TJobTypeDefinitions>,
    >(
      options: ChainFilter<TJobTypeDefinitions, TChainTypeName> & {
        orderDirection?: OrderDirection;
        cursor?: string;
        limit?: number;
      } & Partial<GetStateAdapterTxContext<TStateAdapter>>,
    ) =>
      helpers.runInMode(
        syncAsync(function* () {
          const {
            typeName,
            blocking,
            from,
            to,
            status,
            orderBy,
            orderDirection = "desc",
            cursor,
            limit = 50,
            ...rest
          } = options;
          const result = yield* step(
            helpers.stateAdapter.listChains({
              txCtx: normalizeTxCtx(rest),
              ...toStateChainFilter({
                typeName,
                blocking,
                from,
                to,
                status,
                orderBy,
              }),
              orderDirection,
              page: { cursor, limit },
            }),
          );
          return {
            items: result.items.map(
              (stateChain) =>
                mapStateChainToChain(stateChain, helpers.jobTypes) as ResolvedChain<
                  TJobId,
                  TJobTypeDefinitions,
                  TChainTypeName
                >,
            ),
            nextCursor: result.nextCursor,
          };
        }),
      ),

    listJobs: <
      TJobTypeName extends JobTypeNames<TJobTypeDefinitions> = JobTypeNames<TJobTypeDefinitions>,
    >(
      options: JobFilter<TJobTypeDefinitions, TJobTypeName> & {
        orderDirection?: OrderDirection;
        cursor?: string;
        limit?: number;
      } & Partial<GetStateAdapterTxContext<TStateAdapter>>,
    ) =>
      helpers.runInMode(
        syncAsync(function* () {
          const {
            typeName,
            minConsecutiveFailures,
            from,
            to,
            status,
            orderBy,
            orderDirection = "desc",
            cursor,
            limit = 50,
            ...rest
          } = options;
          const result = yield* step(
            helpers.stateAdapter.listJobs({
              txCtx: normalizeTxCtx(rest),
              ...toStateJobFilter({ typeName, minConsecutiveFailures, from, to, status, orderBy }),
              orderDirection,
              page: { cursor, limit },
            }),
          );
          return {
            items: result.items.map(
              (stateJob) =>
                mapStateJobToJob(stateJob, helpers.jobTypes) as ResolvedJob<
                  TJobId,
                  TWorkerId,
                  TJobTypeDefinitions,
                  TJobTypeName
                >,
            ),
            nextCursor: result.nextCursor,
          };
        }),
      ),

    listChainJobs: <
      TChainTypeName extends JobTypeEntryNames<TJobTypeDefinitions> =
        JobTypeEntryNames<TJobTypeDefinitions>,
    >(
      options: {
        chainId: TJobId;
        chainTypeName?: TChainTypeName;
        orderDirection?: OrderDirection;
        cursor?: string;
        limit?: number;
      } & Partial<GetStateAdapterTxContext<TStateAdapter>>,
    ) =>
      helpers.runInMode(
        syncAsync(function* () {
          const {
            chainId,
            chainTypeName,
            orderDirection = "asc",
            cursor,
            limit = 50,
            ...rest
          } = options;
          const txCtx = normalizeTxCtx(rest);

          if (chainTypeName) {
            const [stateChain] = yield* step(
              helpers.stateAdapter.getChains({
                txCtx,
                chainIds: [chainId],
              }),
            );
            try {
              assertChainsTypeName([stateChain], {
                chainIds: [chainId],
                typeNames: [chainTypeName],
              });
            } catch (error) {
              throw toSingleChainError(error);
            }
          }
          const result = yield* step(
            helpers.stateAdapter.listChainJobs({
              txCtx,
              chainId,
              orderDirection,
              page: { cursor, limit },
            }),
          );
          return {
            items: result.items.map(
              (stateJob) =>
                mapStateJobToJob(stateJob, helpers.jobTypes) as ResolvedChainJobs<
                  TJobId,
                  TWorkerId,
                  TJobTypeDefinitions,
                  TChainTypeName
                >,
            ),
            nextCursor: result.nextCursor,
          };
        }),
      ),

    getJobBlockers: <
      TJobTypeName extends JobTypeNames<TJobTypeDefinitions> = JobTypeNames<TJobTypeDefinitions>,
      TBlockers extends readonly unknown[] = BlockerChains<
        TJobId,
        TJobTypeDefinitions,
        TJobTypeName
      >,
    >(
      options: {
        jobId: TJobId;
        typeName?: TJobTypeName;
      } & Partial<GetStateAdapterTxContext<TStateAdapter>>,
    ) =>
      helpers.runInMode(
        syncAsync(function* () {
          const { jobId, typeName, ...rest } = options;
          const txCtx = normalizeTxCtx(rest);

          if (typeName) {
            const [stateJob] = yield* step(
              helpers.stateAdapter.getJobs({
                txCtx,
                jobIds: [jobId],
              }),
            );
            try {
              assertJobsTypeName([stateJob], { jobIds: [jobId], typeNames: [typeName] });
            } catch (error) {
              throw toSingleJobError(error);
            }
          }
          const [blockers] = yield* step(
            helpers.stateAdapter.getJobsBlockers({
              txCtx,
              jobIds: [jobId],
            }),
          );
          return blockers.map((stateChain) =>
            mapStateChainToChain(stateChain, helpers.jobTypes),
          ) as unknown as TBlockers;
        }),
      ),

    listBlockedJobs: <
      TChainTypeName extends JobTypeEntryNames<TJobTypeDefinitions> =
        JobTypeEntryNames<TJobTypeDefinitions>,
      // oxlint-disable-next-line typescript/no-unnecessary-type-parameters -- see the `Client` declaration
      TBlockedJob = ResolvedJob<
        TJobId,
        TWorkerId,
        TJobTypeDefinitions,
        JobTypeBlockedNames<TJobTypeDefinitions, TChainTypeName> & JobTypeNames<TJobTypeDefinitions>
      >,
    >(
      options: {
        chainId: TJobId;
        chainTypeName?: TChainTypeName;
        orderDirection?: OrderDirection;
        cursor?: string;
        limit?: number;
      } & Partial<GetStateAdapterTxContext<TStateAdapter>>,
    ) =>
      helpers.runInMode(
        syncAsync(function* () {
          const {
            chainId,
            chainTypeName,
            orderDirection = "desc",
            cursor,
            limit = 50,
            ...rest
          } = options;
          const txCtx = normalizeTxCtx(rest);

          if (chainTypeName) {
            const [stateChain] = yield* step(
              helpers.stateAdapter.getChains({
                txCtx,
                chainIds: [chainId],
              }),
            );
            try {
              assertChainsTypeName([stateChain], {
                chainIds: [chainId],
                typeNames: [chainTypeName],
              });
            } catch (error) {
              throw toSingleChainError(error);
            }
          }
          const stateJobPage = yield* step(
            helpers.stateAdapter.listBlockedJobs({
              txCtx,
              chainId,
              orderDirection,
              page: { cursor, limit },
            }),
          );
          return {
            items: stateJobPage.items.map(
              (stateJob) => mapStateJobToJob(stateJob, helpers.jobTypes) as TBlockedJob,
            ),
            nextCursor: stateJobPage.nextCursor,
          };
        }),
      ),

    listWorkers: <
      TJobTypeName extends JobTypeNames<TJobTypeDefinitions> = JobTypeNames<TJobTypeDefinitions>,
    >(
      options?: WorkerFilter<TJobTypeDefinitions> & {
        orderDirection?: OrderDirection;
        cursor?: string;
        limit?: number;
      } & Partial<GetStateAdapterTxContext<TStateAdapter>>,
    ) =>
      helpers.runInMode(
        syncAsync(function* () {
          const {
            typeName,
            expired,
            orderDirection = "desc",
            cursor,
            limit = 50,
            ...rest
          } = options ?? {};
          const stateWorkerPage = yield* step(
            helpers.stateAdapter.listWorkers({
              txCtx: normalizeTxCtx(rest),
              typeName,
              expired,
              orderDirection,
              page: { cursor, limit },
            }),
          );
          return {
            items: stateWorkerPage.items.map(
              (stateWorker) =>
                mapStateWorkerToWorker(stateWorker) as Worker<TWorkerId, TJobTypeName>,
            ),
            nextCursor: stateWorkerPage.nextCursor,
          };
        }),
      ),

    listWorkerJobs: <
      TJobTypeName extends JobTypeNames<TJobTypeDefinitions> = JobTypeNames<TJobTypeDefinitions>,
    >(
      options: {
        workerId: TWorkerId;
        orderDirection?: OrderDirection;
        cursor?: string;
        limit?: number;
      } & Partial<GetStateAdapterTxContext<TStateAdapter>>,
    ) =>
      helpers.runInMode(
        syncAsync(function* () {
          const { workerId, orderDirection = "asc", cursor, limit = 50, ...rest } = options;
          const stateJobPage = yield* step(
            helpers.stateAdapter.listWorkerJobs({
              txCtx: normalizeTxCtx(rest),
              workerId,
              orderDirection,
              page: { cursor, limit },
            }),
          );
          return {
            items: stateJobPage.items.map(
              (stateJob) =>
                mapStateJobToJob(stateJob, helpers.jobTypes) as ResolvedJob<
                  TJobId,
                  TWorkerId,
                  TJobTypeDefinitions,
                  TJobTypeName
                >,
            ),
            nextCursor: stateJobPage.nextCursor,
          };
        }),
      ),
  };
  registerHelpers(client, helpers);
  return client;
};

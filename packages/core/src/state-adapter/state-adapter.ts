import type { Mode, ModeResult } from "@queuert/sync-async";

import type { AdapterLifecycle } from "../adapter-mode.ts";
import type { DeduplicationOptions } from "../entities/deduplication.ts";
import type { OrderDirection, Page, PageParams } from "../entities/pagination.ts";
import type { ChainPriority } from "../entities/priority.ts";
import type { ScheduleOptions } from "../entities/schedule.ts";

/** A job's status as a state adapter stores it. */
export type StateJobStatus = "blocked" | "pending" | "running" | "completed";

/** A chain's status as a state adapter stores it. */
export type StateChainStatus = "pending" | "running" | "completed";

/**
 * The jobs `listJobs` and `countJobs` match: of `typeName`, optionally of `status`, with the
 * `orderBy` timestamp within `from` and `to`, and, with `minConsecutiveFailures` (a positive
 * integer), whose `consecutiveFailures` are at or above it, ordered by `createdAt`.
 */
export type StateJobFilter = {
  typeName: string;
  from?: Date;
  to?: Date;
} & (
  | { status?: StateJobStatus; orderBy: "createdAt"; minConsecutiveFailures?: number }
  | { status: "blocked" | "pending"; orderBy: "scheduledAt"; minConsecutiveFailures?: undefined }
  | { status: "running"; orderBy: "attemptAt"; minConsecutiveFailures?: undefined }
  | { status: "completed"; orderBy: "completedAt"; minConsecutiveFailures?: undefined }
);

/**
 * The chains `listChains` and `countChains` match: of `typeName`, optionally of `status` and
 * `blocking`, with the `orderBy` timestamp within `from` and `to`. `orderBy: "dueSince"` takes no
 * `status` and matches every chain that has not completed. `blocking` matches the chains a job
 * references as a blocker.
 */
export type StateChainFilter = {
  typeName: string;
  blocking?: boolean;
  from?: Date;
  to?: Date;
} & (
  | { status?: "pending" | "running"; orderBy: "createdAt" }
  | { status?: undefined; orderBy: "dueSince" }
  | { status: "completed"; orderBy: "completedAt" }
);

/**
 * The workers `listWorkers` and `countWorkers` match: optionally those that process `typeName`, and
 * with `expired`, those whose lease had or had not ended in database time.
 */
export type StateWorkerFilter = { typeName?: string; expired?: boolean };

/** A job row as a state adapter returns it, without its chain. */
export type StateJobInfo = {
  /** Job ID. */
  id: string;
  /** Job type name. */
  typeName: string;
  /** ID of the chain the job belongs to, equal to the ID of the chain's head job. */
  chainId: string;
  /** Position in the chain, starting at 0 for the head. */
  chainIndex: number;
  /** Priority of the job's chain, an integer from -5 to 5. */
  priority: ChainPriority;
  /** Current status. */
  status: StateJobStatus;
  /** When the job was created. */
  createdAt: Date;
  /** Stored input. */
  input: unknown;
  /** When the job becomes eligible for processing. */
  scheduledAt: Date;
  /** When the job completed, or `null` before. */
  completedAt: Date | null;
  /** Worker that completed the job, or `null` when the client completed it or before. */
  completedBy: string | null;
  /** ID of the job it continued to, or `null` for a terminal or not yet completed job. */
  continuedToId: string | null;
  /** Stored output of a terminally completed job, otherwise `null`. */
  output: unknown;
  /** Number of processing attempts so far. */
  attempt: number;
  /**
   * Number of attempts in a row that failed or were reclaimed; any other attempt outcome or a client
   * reschedule resets it to 0.
   */
  consecutiveFailures: number;
  /** When the last attempt that returned the job to pending ended, or `null` before one. */
  lastAttemptAt: Date | null;
  /** Serialized error of the last attempt when it failed or was reclaimed, otherwise `null`. */
  lastAttemptError: string | null;
  /** The reason a handler or client gave for the last reschedule, or `null` when none was given. */
  lastRescheduleReason: string | null;
  /** When the current attempt started, or `null` when the job is not running. */
  attemptAt: Date | null;
  /** Worker that owns the current attempt, or `null` when the job is not running. */
  attemptBy: string | null;
  /** Token of the current attempt, which attempt-scoped writes must present. */
  attemptToken: string | null;
  /** Serialized trace context of the job, for observability adapters. */
  traceContext: string | null;
};

/** A chain row as a state adapter returns it, without its jobs. */
export type StateChainInfo = {
  /** Chain ID, equal to the ID of its head job. */
  id: string;
  /** Chain type name, the type name of its head job. */
  typeName: string;
  /**
   * Current status: `pending` until the chain starts, which a claim of its head, a create that
   * blocks its head or a continuation does; `running` once started and until it completes;
   * `completed` once its last job completed. A tail that waits on blockers shows the wait in its
   * job status only once it is `blocked`; until then it is `pending`, as a `pending` chain's
   * waiting head always is.
   */
  status: StateChainStatus;
  /** Deduplication key the chain was created with, or `null`. */
  identityKey: string | null;
  /** When the chain was created. */
  createdAt: Date;
  /**
   * When the chain is due: the head's `scheduledAt` at creation, and the `scheduledAt` a
   * `continueJobs` with a `schedule` or a `rescheduleJobs` that is not a failure writes. A failed or
   * reclaimed attempt's backoff, a `continueJobs` without a `schedule` and blockers leave it
   * unchanged.
   */
  dueSince: Date;
  /** When the chain completed, or `null` until then. */
  completedAt: Date | null;
  /** Serialized trace context of the chain, for observability adapters. */
  traceContext: string | null;
};

/** One blocker of a job: the chain the job waits for, in the order its blockers were added. */
export type StateJobBlockerInfo = {
  /** ID of the blocked job. */
  jobId: string;
  /** ID of the chain the job waits for. */
  blockedByChainId: string;
  /** Position of the blocker among the job's blockers. */
  index: number;
  /** Serialized trace context of the blocker link, for observability adapters. */
  traceContext: string | null;
};

/** A worker row as a state adapter returns it. */
export type StateWorkerInfo = {
  /** Worker ID. */
  id: string;
  /** Job type names the worker processes. */
  typeNames: string[];
  /** Maximum number of attempts the worker runs at once. */
  concurrency: number;
  /** When the worker registered. */
  startedAt: Date;
  /** When the worker's lease ends unless renewed. */
  leaseUntil: Date;
  /** Token of the worker's current registration. */
  token: string;
  /** Whether the lease has ended, in database time. */
  expired: boolean;
};

/**
 * A chain with its head job and its tail: the latest job continued from the head, whether or not
 * the chain completed, or `undefined` while the head is its only job.
 */
export type StateChain = StateChainInfo & { head: StateJobInfo; tail: StateJobInfo | undefined };
/** A job with its chain. */
export type StateJob = StateJobInfo & { chain: StateChainInfo };
/** A blocker with the job it blocks. */
export type StateBlockedJob = StateJobBlockerInfo & { job: StateJobInfo };
/**
 * A blocker with the job that waits on it and that job's chain. `unblocked` is set when the call
 * that returned it moved the job from `blocked` to `pending`.
 */
export type StateDependentJob = StateJobBlockerInfo & { job: StateJob; unblocked: boolean };

/** A count that stops at the adapter's `countCap`; `hasMore` is set when it stopped. */
export type StateCount = { count: number; hasMore: boolean };

/**
 * A state adapter's resolved configuration, with defaults applied.
 *
 * @typeParam TJobId - The job ID type
 * @typeParam TWorkerId - The worker ID type
 */
export type StateAdapterConfig<TJobId extends string, TWorkerId extends string> = {
  /** Generates a job ID. */
  generateJobId: () => TJobId;
  /** Checks a job ID. */
  validateJobId: (id: TJobId) => boolean;
  /** Generates a new worker ID on every call. */
  generateWorkerId: () => TWorkerId;
  /** Checks a worker ID. */
  validateWorkerId: (id: TWorkerId) => boolean;
  /** Maximum number of blocker chains per job. */
  maxBlockersPerJob: number;
  /**
   * Count at which `countChains`, `countJobs`, `countWorkers` and `countWorkerJobs` stop counting a
   * filter and report `hasMore`.
   */
  countCap: number;
};

/** Base type for state adapter contexts. */
export type BaseTxContext = Record<string, unknown>;

type AutocommitTxContextParam<TTxContext extends BaseTxContext> = { txCtx?: TTxContext };
type TransactionTxContextParam<TTxContext extends BaseTxContext> = { txCtx: TTxContext };

/**
 * Abstracts database operations for job persistence.
 *
 * In the `"async"` mode its methods return promises. In the `"sync"` mode, for drivers
 * that run statements synchronously (better-sqlite3, node:sqlite, bun:sqlite), it sets
 * `sync: true`, every method returns its result directly, and a failure throws instead of
 * rejecting, so the client and an attempt handler's `applyJobOutcome`, `applyJobOutcomes`,
 * `fenceJob` and `fenceJobs` over it run inside the driver's own synchronous transaction.
 * `StateAdapter<any, any, any, "async" | "sync">` is an adapter of either mode.
 *
 * An adapter never throws Queuert's domain errors: an absent or already completed row is
 * reported as `undefined` in the result position it belongs to, and the caller decides which
 * error the user sees. Adapters still throw for driver errors and connection loss.
 *
 * A chain's head row is its lock, and it carries the chain's status and tail. An adapter whose
 * methods wait on row locks takes them in one order, so that two calls that lock the same chains
 * wait on each other instead of deadlocking:
 *
 * - Within a chain, its head before any other job of the chain. A job is written only under its
 *   chain head's lock, or by `startJobAttempts`, which locks only what it can take without waiting.
 * - Across chains, every statement that locks several heads locks them by blocker level, then by
 *   ascending ID. A chain's level is 0 when none of its jobs has a blocker, and otherwise one more
 *   than the highest level of the chains its jobs are blocked by, through the whole blocker graph,
 *   so a blocker's head comes before the heads of the chains that wait on it. `blockJobs`,
 *   `unblockJobs`, `addJobsBlockers`, `deleteChains`, the outcome writes (`continueJobs`,
 *   `completeJobs`, `rescheduleJobs`) and the locked reads (`getChains`, `getChainTails` and
 *   `getJobs` with `lock`) all follow it.
 *
 * The levels are read before the heads are locked, so a blocker edge added between that read and
 * the lock can still deadlock, as can a transaction that holds heads from one call and locks heads
 * at a lower level in a later one. The database then aborts one of the two transactions, which the
 * adapter retries when it runs that transaction itself.
 *
 * Identity keys come before any head: a create locks its identity keys with
 * `lockIdentityKeys` before it locks or writes a chain, and `deleteChains` locks the identity keys
 * of the chains it deletes before their heads.
 *
 * @typeParam TTxContext - The transaction context type
 * @typeParam TJobId - The job ID type
 * @typeParam TWorkerId - The worker ID type
 * @typeParam TMode - Whether the methods return promises or plain values
 */
export type StateAdapter<
  TTxContext extends BaseTxContext,
  TJobId extends string,
  TWorkerId extends string,
  TMode extends Mode,
> = {
  /** How the adapter was configured, with defaults applied. */
  config: Readonly<StateAdapterConfig<TJobId, TWorkerId>>;

  /**
   * Runs `fn` in a transaction: commits on success, rolls back on error. In the `"sync"` mode, a
   * `fn` that returns a promise rolls the transaction back and throws.
   *
   * May call `fn` more than once: an adapter may roll back and run `fn` again after it conflicted
   * with a concurrent transaction. Each try gets its own `txCtx`, and commit callbacks
   * registered in a try that rolled back never run. Queuert keeps every `fn` it passes free of
   * effects outside the database, and runs its notifications and observability after commit.
   */
  withTransaction: <T>(fn: (txCtx: TTxContext) => ModeResult<TMode, T>) => ModeResult<TMode, T>;

  /**
   * The object that identifies the open transaction `txCtx` belongs to, or `undefined` when `txCtx`
   * is not inside an open transaction, answered without a query. Every context inside one
   * transaction gives the same object, its savepoints and `retryBoundary` tries included, and every
   * other transaction a different one. It is `undefined` once the transaction has ended, in
   * the transaction's own commit and rollback callbacks too; a savepoint or `retryBoundary` rollback
   * leaves it open. Queuert keys its per-transaction state by it.
   */
  getTransaction: (txCtx: TTxContext) => object | undefined;

  /** Runs `callback` after `txCtx`'s transaction commits, before the call that opened it settles. */
  onTransactionCommit: (txCtx: TTxContext, callback: () => void | ModeResult<TMode, void>) => void;

  /**
   * Runs `callback` when `txCtx`'s transaction, or the savepoint `txCtx` belongs to, rolls back,
   * before the call that opened the transaction settles. Commit callbacks registered there never
   * run.
   */
  onTransactionRollback: (
    txCtx: TTxContext,
    callback: () => void | ModeResult<TMode, void>,
  ) => void;

  /** Gets chains by ID in input order; `lock` locks each head row. */
  getChains: (
    params: { chainIds: TJobId[] } & (
      | ({ lock?: "exclusive" } & TransactionTxContextParam<TTxContext>)
      | ({ lock?: undefined } & AutocommitTxContextParam<TTxContext>)
    ),
  ) => ModeResult<TMode, (StateChain | undefined)[]>;

  /**
   * Gets each chain's tail job with its chain, by chain ID in input order: the latest job in chain
   * order, which is the head while the chain has not continued. `lock: "exclusive"` locks each
   * chain's head row and then the tail it names.
   */
  getChainTails: (
    params: { chainIds: TJobId[] } & (
      | ({ lock?: "exclusive" } & TransactionTxContextParam<TTxContext>)
      | ({ lock?: undefined } & AutocommitTxContextParam<TTxContext>)
    ),
  ) => ModeResult<TMode, (StateJob | undefined)[]>;

  /**
   * Gets jobs with their chains by ID in input order; `lock: "exclusive"` locks each job's chain
   * head and then each job.
   */
  getJobs: (
    params: { jobIds: TJobId[] } & (
      | ({ lock?: "exclusive" } & TransactionTxContextParam<TTxContext>)
      | ({ lock?: undefined } & AutocommitTxContextParam<TTxContext>)
    ),
  ) => ModeResult<TMode, (StateJob | undefined)[]>;

  /** Gets workers by ID in input order; `lock` blocks claims under them until commit. */
  getWorkers: (
    params: { workerIds: TWorkerId[] } & (
      | ({ lock?: "exclusive" } & TransactionTxContextParam<TTxContext>)
      | ({ lock?: undefined } & AutocommitTxContextParam<TTxContext>)
    ),
  ) => ModeResult<TMode, (StateWorkerInfo | undefined)[]>;

  /**
   * Locks identity keys until the transaction ends, as a write, so a create under a key waits for
   * another transaction's lock on it, and under `REPEATABLE READ` or `SERIALIZABLE` a transaction
   * whose snapshot predates the other's commit fails with a serialization error instead of reading
   * past it. An adapter may lock more broadly than the keys: PostgreSQL upserts one row per key,
   * while SQLite takes its database-wide write lock. Returns the database's time for the
   * transaction. Core passes distinct keys, never an empty list, and locks them before any chain
   * head; an adapter that locks each key takes them in ascending order. Fenced like every write.
   */
  lockIdentityKeys: (
    params: { identityKeys: string[] } & TransactionTxContextParam<TTxContext>,
  ) => ModeResult<TMode, { now: Date }>;

  /**
   * Creates chain heads, `pending`, each its own tail; `addJobsBlockers` in the same transaction
   * blocks a head that is due. A deduplicated match returns the existing chain, with its latest
   * continuation as `tail` as `getChains` does, and `deduplicated: true`.
   */
  createJobs: (params: {
    txCtx: TTxContext;
    jobs: {
      typeName: string;
      id: TJobId;
      input: unknown;
      schedule?: ScheduleOptions;
      deduplication?: DeduplicationOptions;
      priority: ChainPriority;
      traceContext?: string | null;
      chainTraceContext?: string | null;
    }[];
  }) => ModeResult<TMode, (StateChain & { deduplicated: boolean })[]>;

  /**
   * Completes each `continueFromId` and inserts its successor with the predecessor's `priority`,
   * recording `workerId` as `completedBy`; `undefined` on a miss, a taken id or chain position
   * throws, and so does a call that names the same `continueFromId` twice. The successor becomes its
   * chain's tail and the chain `running`; `addJobsBlockers` in the same transaction blocks a
   * successor that is due. A successor given a `schedule` sets its chain's `dueSince` to its
   * `scheduledAt`.
   */
  continueJobs: (params: {
    txCtx: TTxContext;
    jobs: {
      typeName: string;
      id: TJobId;
      input: unknown;
      schedule?: ScheduleOptions;
      traceContext?: string | null;
      continueFromId: TJobId;
      attemptToken?: string;
      workerId?: TWorkerId;
    }[];
  }) => ModeResult<TMode, ((StateJob & { continuation: StateJobInfo }) | undefined)[]>;

  /**
   * Completes each job with its output, ending its chain as `completed` and recording `workerId` as
   * `completedBy`; `undefined` on a miss. Each job comes with `blocking`, set when a job may still
   * wait on its chain, read under the completion's lock on the head: core calls `unblockJobs` for
   * the chain when it is set.
   */
  completeJobs: (
    params: {
      jobs: {
        jobId: TJobId;
        output: unknown;
        attemptToken?: string;
        workerId?: TWorkerId;
      }[];
    } & TransactionTxContextParam<TTxContext>,
  ) => ModeResult<TMode, ((StateJob & { blocking: boolean }) | undefined)[]>;

  /**
   * Returns jobs to pending, clearing any running attempt, or moves a blocked job's `scheduledAt`,
   * later or to now, leaving it `blocked`; `undefined` on a miss. A running job given an `error`
   * counts a failure: `consecutiveFailures` goes up by 1, `lastAttemptError` holds the error and
   * `lastRescheduleReason` is cleared. Every other reschedule sets `consecutiveFailures` to 0,
   * `lastRescheduleReason` to `reason` or `null` and the chain's `dueSince` to the job's new
   * `scheduledAt`. Ending a running attempt sets `lastAttemptAt`, and `lastAttemptError` to `null`
   * when no `error` is given; rescheduling a job that is not running leaves both untouched.
   */
  rescheduleJobs: (
    params: {
      jobs: ({
        jobId: TJobId;
        schedule?: ScheduleOptions;
        attemptToken?: string;
      } & ({ error?: string; reason?: never } | { error?: never; reason?: string }))[];
    } & AutocommitTxContextParam<TTxContext>,
  ) => ModeResult<TMode, (StateJob | undefined)[]>;

  /**
   * Sets each chain's priority on every job of the chain and returns the chains in input order,
   * `undefined` for an id that names no chain head. The caller holds the locks on the chains' head
   * and tail jobs, so no continuation is created while it runs.
   */
  setChainPriorities: (
    params: {
      chains: { chainId: TJobId; priority: ChainPriority }[];
    } & TransactionTxContextParam<TTxContext>,
  ) => ModeResult<TMode, (StateChain | undefined)[]>;

  /**
   * Locks the identity keys of the chains as `lockIdentityKeys` does, then the chains' heads by
   * blocker level and then ID, then each chain's tail, and deletes them with all their jobs and
   * those jobs' blocker rows, and any row the adapter keeps for each of those identity keys that no
   * remaining chain head carries. Returns the locked chains in input order, `undefined` for an id that names no
   * chain head, each `referenced` when a job outside `chainIds` waits on it. When any chain is
   * `referenced`, nothing is deleted.
   */
  deleteChains: (
    params: { chainIds: TJobId[] } & TransactionTxContextParam<TTxContext>,
  ) => ModeResult<TMode, ((StateChain & { referenced: boolean }) | undefined)[]>;

  /**
   * Claims due jobs of the types in `batchLimits` in up to `limit` batches, each job with a new
   * `attemptToken`, while the worker row holds `workerToken` with a live lease, skipping locked rows
   * so no two callers get the same job. A type's due jobs are ordered by priority, highest first,
   * then oldest first, and split in that order into batches of its batch limit, all full but the
   * last; the claim takes the batches whose first job comes first in that order across types. Each
   * priority level is read on its own up to now, so jobs scheduled in the future are not read. It
   * locks only the jobs it claims, so it may return fewer batches than are due when a concurrent
   * claim holds some of them. With a batch limit of 1, a batch is a job. A claimed head of a
   * `pending` chain makes the chain `running`. The claim does not check blockers: a claimed job
   * whose blockers have not all completed goes to `blockJobs` before its attempt runs.
   */
  startJobAttempts: (
    params: {
      /** The job types to claim, each with the most jobs in one of its batches. */
      batchLimits: Record<string, number>;
      workerId: TWorkerId;
      workerToken: string;
      limit: number;
    } & AutocommitTxContextParam<TTxContext>,
  ) => ModeResult<TMode, (StateJob & { hasBlockers: boolean })[]>;

  /** Ms until a pending job of these types is due at any priority: 0 if now, `null` if none. */
  getStartAttemptDelayMs: (
    params: { typeNames: string[] } & AutocommitTxContextParam<TTxContext>,
  ) => ModeResult<TMode, number | null>;

  /**
   * Adds blockers to jobs. A blocker id that does not name a chain head is reported as
   * `undefined` among the job's blockers, and the caller then rolls back. Locks the blocker chains'
   * heads and then the jobs' chain heads, and returns the blocker chains. A `pending` job that is
   * due and waits on a chain that has not completed becomes `blocked`, and a blocked head moves its
   * `pending` chain to `running`; a `pending` job scheduled later stays `pending` until a worker
   * claims it and `blockJobs` blocks it.
   */
  addJobsBlockers: (params: {
    txCtx: TTxContext;
    jobBlockers: {
      jobId: TJobId;
      blockedByChainIds: TJobId[];
      blockerTraceContexts?: (string | null)[];
    }[];
  }) => ModeResult<TMode, (StateJob & { blockers: (StateChainInfo | undefined)[] })[]>;

  /**
   * Gets each job's blocker chains, one per blocker row in index order, in the order of `jobIds`;
   * an unknown job has none.
   */
  getJobsBlockers: (
    params: { jobIds: TJobId[] } & AutocommitTxContextParam<TTxContext>,
  ) => ModeResult<TMode, StateChain[][]>;

  /**
   * Blocks claimed jobs whose blockers have not all completed, in input order. Locks the heads of
   * the jobs' chains in one statement, by blocker level and then ID, then the jobs. A job still
   * `running` under `attemptToken` and `workerId` that waits on a chain that has not completed
   * becomes `blocked`, its `attempt` counted back by 1 and its `attemptToken`, `attemptBy` and
   * `attemptAt` cleared; one whose blockers all completed is returned `running`. A job no longer
   * held under `attemptToken` and `workerId` is `undefined`. Chain status is left unchanged.
   */
  blockJobs: (
    params: {
      jobs: { jobId: TJobId; attemptToken: string; workerId: TWorkerId }[];
    } & TransactionTxContextParam<TTxContext>,
  ) => ModeResult<TMode, (StateJob | undefined)[]>;

  /**
   * Counts down the blockers of every dependent of the completed chains that has not completed,
   * and moves a `blocked` dependent to `pending` once all its blockers completed, leaving chain
   * status unchanged; one entry per blocker row that references one of `blockedByChainIds`,
   * ordered by job ID and blocker index, each `unblocked` when this call moved the job from
   * `blocked` to `pending`. Locks the heads of all the dependents' chains by blocker level and then
   * ID in one statement, then the dependents, and leaves out a dependent deleted while it waited for
   * its lock; the caller holds the completed chains' heads. Core calls it once per `completeJobs`
   * call, with the chains `completeJobs` returned `blocking: true` for.
   */
  unblockJobs: (
    params: { blockedByChainIds: TJobId[] } & TransactionTxContextParam<TTxContext>,
  ) => ModeResult<TMode, StateDependentJob[]>;

  /**
   * Inserts a worker with a new `token` and a lease `leaseMs` from the database's current time; a
   * duplicate id throws.
   */
  startWorker: (
    params: {
      workerId: TWorkerId;
      typeNames: string[];
      concurrency: number;
      leaseMs: number;
    } & AutocommitTxContextParam<TTxContext>,
  ) => ModeResult<TMode, StateWorkerInfo>;

  /**
   * Extends a live lease holding `workerToken` to `leaseMs` from the database's current time;
   * `undefined` otherwise.
   */
  extendWorkerLease: (
    params: {
      workerId: TWorkerId;
      workerToken: string;
      leaseMs: number;
    } & AutocommitTxContextParam<TTxContext>,
  ) => ModeResult<TMode, StateWorkerInfo | undefined>;

  /** Deletes the worker row holding `workerToken`; `undefined` otherwise. */
  stopWorker: (
    params: {
      workerId: TWorkerId;
      workerToken: string;
    } & AutocommitTxContextParam<TTxContext>,
  ) => ModeResult<TMode, StateWorkerInfo | undefined>;

  /** Distinct chain type names in the data. */
  getChainTypeNames: (params: AutocommitTxContextParam<TTxContext>) => ModeResult<TMode, string[]>;

  /** Distinct job type names in the data. */
  getJobTypeNames: (params: AutocommitTxContextParam<TTxContext>) => ModeResult<TMode, string[]>;

  /** Capped count of the chains each filter matches, in input order. */
  countChains: (
    params: AutocommitTxContextParam<TTxContext> & { filters: StateChainFilter[] },
  ) => ModeResult<TMode, StateCount[]>;

  /** Capped count of the jobs each filter matches, in input order. */
  countJobs: (
    params: AutocommitTxContextParam<TTxContext> & { filters: StateJobFilter[] },
  ) => ModeResult<TMode, StateCount[]>;

  /** Capped count of the workers each filter matches, in input order. */
  countWorkers: (
    params: AutocommitTxContextParam<TTxContext> & { filters: StateWorkerFilter[] },
  ) => ModeResult<TMode, StateCount[]>;

  /** Capped count of the jobs running under each filter's worker, in input order. */
  countWorkerJobs: (
    params: AutocommitTxContextParam<TTxContext> & { filters: { workerId: TWorkerId }[] },
  ) => ModeResult<TMode, StateCount[]>;

  /** Lists the chains the filter matches, paginated, ordered by `orderBy`. */
  listChains: (
    params: AutocommitTxContextParam<TTxContext> &
      StateChainFilter & { orderDirection: OrderDirection; page: PageParams },
  ) => ModeResult<TMode, Page<StateChain>>;

  /** Lists the jobs the filter matches, paginated, ordered by `orderBy`. */
  listJobs: (
    params: AutocommitTxContextParam<TTxContext> &
      StateJobFilter & { orderDirection: OrderDirection; page: PageParams },
  ) => ModeResult<TMode, Page<StateJob>>;

  /** Lists a chain's jobs by chain position, paginated. */
  listChainJobs: (
    params: {
      chainId: TJobId;
      orderDirection: OrderDirection;
      page: PageParams;
    } & AutocommitTxContextParam<TTxContext>,
  ) => ModeResult<TMode, Page<StateJob>>;

  /** Lists jobs blocked by a chain, paginated. */
  listBlockedJobs: (
    params: {
      chainId: TJobId;
      orderDirection: OrderDirection;
      page: PageParams;
    } & AutocommitTxContextParam<TTxContext>,
  ) => ModeResult<TMode, Page<StateJob>>;

  /** Lists the workers the filter matches by `startedAt`, paginated. */
  listWorkers: (
    params: AutocommitTxContextParam<TTxContext> &
      StateWorkerFilter & { orderDirection: OrderDirection; page: PageParams },
  ) => ModeResult<TMode, Page<StateWorkerInfo>>;

  /** Lists jobs running under a worker by `attemptAt`, paginated. */
  listWorkerJobs: (
    params: {
      workerId: TWorkerId;
      orderDirection: OrderDirection;
      page: PageParams;
    } & AutocommitTxContextParam<TTxContext>,
  ) => ModeResult<TMode, Page<StateJob>>;
} & AdapterLifecycle<TMode>;

export type GetStateAdapterTxContext<TStateAdapter> = 0 extends 1 & TStateAdapter
  ? any
  : TStateAdapter extends { getTransaction: (txCtx: infer TTxContext) => object | undefined }
    ? TTxContext
    : never;

export type GetStateAdapterJobId<TStateAdapter> = 0 extends 1 & TStateAdapter
  ? any
  : TStateAdapter extends { config: Readonly<StateAdapterConfig<infer TJobId, any>> }
    ? TJobId
    : never;

export type GetStateAdapterWorkerId<TStateAdapter> = 0 extends 1 & TStateAdapter
  ? any
  : TStateAdapter extends { config: Readonly<StateAdapterConfig<any, infer TWorkerId>> }
    ? TWorkerId
    : never;

import type { Mode } from "@queuert/sync-async";

import type { JobStatus } from "../entities/job.ts";
import type { NotifyAdapter } from "../notify-adapter/notify-adapter.ts";
import type { StateAdapter } from "../state-adapter/state-adapter.ts";

type LogLevel = "info" | "warn" | "error";
type LogEntry<
  TType extends string,
  TLevel extends LogLevel,
  TMessage extends string,
  TData extends Record<string, unknown>,
  // oxlint-disable-next-line no-unnecessary-type-constraint -- spells out that any error value is accepted next to the `never` default
  TError extends unknown = never,
> = {
  type: TType;
  level: TLevel;
  message: TMessage;
  data: TData;
} & ([TError] extends [never] ? unknown : { error: TError });

export type WorkerBasicData = { workerId: string };
export type WorkerSlotData = WorkerBasicData & {
  /** The worker runner concurrency slot running the attempt, from `0` to `concurrency - 1`. */
  workerSlot: number;
};
type WorkerStartedLogEntry = LogEntry<
  "worker_started",
  "info",
  "Started worker",
  { jobTypeNames: string[] } & WorkerBasicData
>;
type WorkerErrorLogEntry = LogEntry<
  "worker_error",
  "error",
  "Worker error",
  WorkerBasicData,
  unknown
>;
type WorkerLeaseLostLogEntry = LogEntry<
  "worker_lease_lost",
  "warn",
  "Worker lost its lease",
  WorkerBasicData
>;
type WorkerStoppedLogEntry = LogEntry<
  "worker_stopped",
  "info",
  "Worker has been stopped",
  WorkerBasicData
>;

export type ChainBasicData = {
  id: string;
  typeName: string;
};
type ChainCreatedLogEntry = LogEntry<
  "chain_created",
  "info",
  "Chain created",
  ChainBasicData & { input: unknown }
>;
type ChainCompletedLogEntry = LogEntry<
  "chain_completed",
  "info",
  "Chain completed",
  ChainBasicData & { output: unknown }
>;
type ChainDeletedLogEntry = LogEntry<"chain_deleted", "info", "Chain deleted", ChainBasicData>;

export type JobBasicData = {
  id: string;
  typeName: string;
  chainId: string;
  chainTypeName: string;
};
export type JobProcessingData = JobBasicData & { status: JobStatus; attempt: number };
export type JobAttemptData = JobProcessingData & {
  attemptAt: Date;
  attemptBy: string;
};
export type JobCompletionData = JobProcessingData & {
  output?: unknown;
  continuedWith?: JobBasicData;
};
type JobCreatedLogEntry = LogEntry<
  "job_created",
  "info",
  "Job created",
  {
    input: unknown;
    blockers: ChainBasicData[];
    scheduledAt: Date;
  } & JobBasicData
>;
type JobAttemptCompletedLogEntry = LogEntry<
  "job_attempt_completed",
  "info",
  "Job attempt completed",
  JobCompletionData & WorkerSlotData
>;
type JobCompletedLogEntry = LogEntry<"job_completed", "info", "Job completed", JobCompletionData>;
export type JobRescheduleData = JobBasicData & {
  scheduledAt: Date;
  /** Attempts in a row that failed or were reclaimed; above 0 when this reschedule followed one. */
  consecutiveFailures: number;
  /** The reason a handler or client gave. */
  reason?: string;
};
type JobRescheduledLogEntry = LogEntry<
  "job_rescheduled",
  "info",
  "Job rescheduled",
  JobRescheduleData
>;
type JobBlockedLogEntry = LogEntry<
  "job_blocked",
  "info",
  "Job blocked by incomplete chains",
  { blockedByChains: ChainBasicData[] } & JobBasicData
>;
type JobUnblockedLogEntry = LogEntry<
  "job_unblocked",
  "info",
  "Job unblocked",
  { unblockedByChain: ChainBasicData } & JobBasicData
>;

type JobAttemptStartedLogEntry = LogEntry<
  "job_attempt_started",
  "info",
  "Job attempt started",
  JobProcessingData & WorkerSlotData
>;
type JobAttemptLostLogEntry = LogEntry<
  "job_attempt_lost",
  "warn",
  "Job attempt lost",
  JobAttemptData & WorkerSlotData
>;
export type JobReclaimData = { reclaimedFrom: string };
type JobAttemptReclaimedLogEntry = LogEntry<
  "job_attempt_reclaimed",
  "info",
  "Reclaimed job attempt",
  JobAttemptData & WorkerBasicData & JobReclaimData
>;
type JobAttemptFailedLogEntry = LogEntry<
  "job_attempt_failed",
  "error",
  "Job attempt failed",
  JobProcessingData & WorkerSlotData,
  unknown
>;

type NotifyAdapterErrorLogEntry = LogEntry<
  "notify_adapter_error",
  "warn",
  "Notify adapter error",
  { operation: keyof NotifyAdapter<Mode> },
  unknown
>;

type StateAdapterErrorLogEntry = LogEntry<
  "state_adapter_error",
  "warn",
  "State adapter error",
  { operation: keyof StateAdapter<any, any, any, Mode> },
  unknown
>;

type JobTypeValidationErrorLogEntry = LogEntry<
  "job_type_validation_error",
  "error",
  string,
  { code: string; typeName: string } & Record<string, unknown>,
  unknown
>;

type JobTypeDescriptionErrorLogEntry = LogEntry<
  "job_type_description_error",
  "warn",
  "Job type descriptions failed",
  { typeNames: string[] },
  AggregateError
>;

type TypedLogEntry =
  // worker
  | WorkerStartedLogEntry
  | WorkerErrorLogEntry
  | WorkerLeaseLostLogEntry
  | WorkerStoppedLogEntry
  // chain
  | ChainCreatedLogEntry
  | ChainCompletedLogEntry
  | ChainDeletedLogEntry
  // job
  | JobCreatedLogEntry
  | JobCompletedLogEntry
  | JobRescheduledLogEntry
  | JobBlockedLogEntry
  | JobUnblockedLogEntry
  // job attempt
  | JobAttemptStartedLogEntry
  | JobAttemptLostLogEntry
  | JobAttemptReclaimedLogEntry
  | JobAttemptFailedLogEntry
  | JobAttemptCompletedLogEntry
  // notify adapter
  | NotifyAdapterErrorLogEntry
  // state adapter
  | StateAdapterErrorLogEntry
  // job type validation
  | JobTypeValidationErrorLogEntry
  | JobTypeDescriptionErrorLogEntry;

/** Structured log function. Accepts typed log entries with level, type, message, and data. */
export type Log = (options: TypedLogEntry) => void;

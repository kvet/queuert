import type {
  StateChainInfo,
  StateJobBlockerInfo,
  StateJobInfo,
  StateWorkerInfo,
} from "./state-adapter.ts";

export type StateDumpWorker = Omit<StateWorkerInfo, "expired">;

export type StateDump = {
  capturedAt: Date;
  chains: StateChainInfo[];
  jobs: StateJobInfo[];
  blockers: StateJobBlockerInfo[];
  workers: StateDumpWorker[];
};

const shiftDate = (date: Date, offsetMs: number): Date => new Date(date.getTime() + offsetMs);

const shiftNullableDate = (date: Date | null, offsetMs: number): Date | null =>
  date === null ? null : shiftDate(date, offsetMs);

export const shiftStateJob = (job: StateJobInfo, offsetMs: number): StateJobInfo => ({
  ...job,
  createdAt: shiftDate(job.createdAt, offsetMs),
  scheduledAt: shiftDate(job.scheduledAt, offsetMs),
  completedAt: shiftNullableDate(job.completedAt, offsetMs),
  lastAttemptAt: shiftNullableDate(job.lastAttemptAt, offsetMs),
  attemptAt: shiftNullableDate(job.attemptAt, offsetMs),
});

export const shiftStateChain = (chain: StateChainInfo, offsetMs: number): StateChainInfo => ({
  ...chain,
  createdAt: shiftDate(chain.createdAt, offsetMs),
  dueSince: shiftDate(chain.dueSince, offsetMs),
  completedAt: shiftNullableDate(chain.completedAt, offsetMs),
});

export const shiftStateWorker = (worker: StateDumpWorker, offsetMs: number): StateDumpWorker => ({
  ...worker,
  startedAt: shiftDate(worker.startedAt, offsetMs),
  leaseUntil: shiftDate(worker.leaseUntil, offsetMs),
});

export const shiftStateDump = (dump: StateDump, offsetMs: number): StateDump => ({
  capturedAt: shiftDate(dump.capturedAt, offsetMs),
  chains: dump.chains.map((chain) => shiftStateChain(chain, offsetMs)),
  jobs: dump.jobs.map((job) => shiftStateJob(job, offsetMs)),
  blockers: dump.blockers,
  workers: dump.workers.map((worker) => shiftStateWorker(worker, offsetMs)),
});

export const createSqlDumpRowMapper = (
  dump: StateDump,
  offsetMs: number,
  encoding: { timestamp: (ms: number) => unknown; json: (value: unknown) => unknown },
): {
  job: (job: StateJobInfo) => Record<string, unknown>;
  blocker: (blocker: StateJobBlockerInfo) => Record<string, unknown>;
  worker: (worker: StateDumpWorker) => Record<string, unknown>;
} => {
  const chainsById = new Map(dump.chains.map((chain) => [chain.id, chain]));
  const blockingChainIds = new Set(dump.blockers.map((blocker) => blocker.blockedByChainId));
  const tailsByChainId = new Map<string, StateJobInfo>();
  for (const job of dump.jobs) {
    const tail = tailsByChainId.get(job.chainId);
    if (tail === undefined || job.chainIndex > tail.chainIndex)
      tailsByChainId.set(job.chainId, job);
  }
  const timestamp = (date: Date | null): unknown =>
    date === null ? null : encoding.timestamp(date.getTime() + offsetMs);
  const json = (value: unknown): unknown => (value === null ? null : encoding.json(value));
  return {
    job: (job) => {
      const chain = job.chainIndex === 0 ? chainsById.get(job.chainId) : undefined;
      return {
        id: job.id,
        type_name: job.typeName,
        chain_id: job.chainId,
        chain_index: job.chainIndex,
        continued_to_id: job.continuedToId,
        status: job.status,
        chain_status: chain?.status ?? null,
        chain_tail_id: chain === undefined ? null : tailsByChainId.get(job.chainId)!.id,
        chain_deduplication_key: chain?.deduplicationKey ?? null,
        chain_trace_context: chain?.traceContext ?? null,
        trace_context: job.traceContext,
        input: json(job.input),
        output: json(job.output),
        attempt: job.attempt,
        last_attempt_error: job.lastAttemptError,
        last_reschedule_reason: job.lastRescheduleReason,
        consecutive_failures: job.consecutiveFailures,
        priority: job.priority,
        attempt_by: job.attemptBy,
        attempt_token: job.attemptToken,
        completed_by: job.completedBy,
        created_at: timestamp(job.createdAt),
        scheduled_at: timestamp(job.scheduledAt),
        completed_at: timestamp(job.completedAt),
        last_attempt_at: timestamp(job.lastAttemptAt),
        attempt_at: timestamp(job.attemptAt),
        chain_completed_at: timestamp(chain?.completedAt ?? null),
        chain_due_since: timestamp(chain?.dueSince ?? null),
        blocking: chain !== undefined && blockingChainIds.has(job.chainId),
      };
    },
    blocker: (blocker) => ({
      job_id: blocker.jobId,
      blocked_by_chain_id: blocker.blockedByChainId,
      index: blocker.index,
      trace_context: blocker.traceContext,
    }),
    worker: (worker) => ({
      id: worker.id,
      type_names: json(worker.typeNames),
      concurrency: worker.concurrency,
      token: worker.token,
      started_at: timestamp(worker.startedAt),
      lease_until: timestamp(worker.leaseUntil),
    }),
  };
};

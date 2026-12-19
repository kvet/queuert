import {
  type ChainPriority,
  type OrderDirection,
  type Page,
  type ScheduleOptions,
  type StateAdapterConfig,
  type StateChain,
  type StateChainFilter,
  type StateChainInfo,
  type StateCount,
  type StateJob,
  type StateJobBlockerInfo,
  type StateJobFilter,
  type StateJobInfo,
  type StateAdapter,
  type StateWorkerInfo,
  type TxHooks,
  withTxHooks,
} from "queuert";

type MemoryWorker = Omit<StateWorkerInfo, "expired">;

type MemoryState = {
  chains: Map<string, StateChainInfo>;
  jobs: Map<string, StateJobInfo>;
  blockers: StateJobBlockerInfo[];
  workers: Map<string, MemoryWorker>;
};

export type MemoryTxContext = {
  transaction: { state: MemoryState | undefined } | undefined;
  txHooks: TxHooks;
};

export type MemoryStateAdapter = StateAdapter<MemoryTxContext, string, string, "async">;

const emptyState = (): MemoryState => ({
  chains: new Map(),
  jobs: new Map(),
  blockers: [],
  workers: new Map(),
});

const resolveScheduledAt = (schedule: ScheduleOptions | undefined, now: Date): Date => {
  const requested = schedule?.at ?? new Date(now.getTime() + (schedule?.afterMs ?? 0));
  return requested > now ? requested : now;
};

const newJob = (
  job: {
    id: string;
    typeName: string;
    chainId: string;
    chainIndex: number;
    input: unknown;
    priority: ChainPriority;
    schedule?: ScheduleOptions;
    traceContext?: string | null;
  },
  now: Date,
): StateJobInfo => ({
  id: job.id,
  typeName: job.typeName,
  chainId: job.chainId,
  chainIndex: job.chainIndex,
  priority: job.priority,
  status: "pending",
  createdAt: now,
  input: job.input ?? null,
  scheduledAt: resolveScheduledAt(job.schedule, now),
  completedAt: null,
  completedBy: null,
  continuedToId: null,
  output: null,
  attempt: 0,
  consecutiveFailures: 0,
  lastAttemptAt: null,
  lastAttemptError: null,
  lastRescheduleReason: null,
  attemptAt: null,
  attemptBy: null,
  attemptToken: null,
  traceContext: job.traceContext ?? null,
});

const clearAttempt = (job: StateJobInfo): void => {
  job.attemptAt = null;
  job.attemptBy = null;
  job.attemptToken = null;
};

const holdsAttempt = (job: StateJobInfo, attemptToken: string | undefined): boolean =>
  job.status !== "completed" &&
  (attemptToken === undefined || (job.status === "running" && job.attemptToken === attemptToken));

const isLive = (worker: MemoryWorker, now: Date): boolean => worker.leaseUntil > now;

const toWorker = (worker: MemoryWorker, now: Date): StateWorkerInfo => ({
  ...worker,
  expired: !isLive(worker, now),
});

const toJob = (state: MemoryState, job: StateJobInfo): StateJob => ({
  ...job,
  chain: state.chains.get(job.chainId)!,
});

const toChain = (state: MemoryState, chain: StateChainInfo): StateChain => {
  const continuations = [...state.jobs.values()]
    .filter((job) => job.chainId === chain.id && job.chainIndex > 0)
    .toSorted((a, b) => b.chainIndex - a.chainIndex);
  return { ...chain, head: state.jobs.get(chain.id)!, tail: continuations[0] };
};

const blockersOf = (state: MemoryState, jobId: string): StateJobBlockerInfo[] =>
  state.blockers.filter((blocker) => blocker.jobId === jobId).toSorted((a, b) => a.index - b.index);

const dependentsOf = (state: MemoryState, chainId: string): StateJobBlockerInfo[] =>
  state.blockers.filter((blocker) => blocker.blockedByChainId === chainId);

const findDeduplicatedChain = (
  state: MemoryState,
  typeName: string,
  { key, scope }: { key: string; scope: "incomplete" | "any" },
): StateChainInfo | undefined =>
  [...state.chains.values()]
    .filter(
      (chain) =>
        chain.typeName === typeName &&
        chain.identityKey === key &&
        (scope === "any" || chain.status !== "completed"),
    )
    .toSorted((a, b) => b.createdAt.getTime() - a.createdAt.getTime())[0];

const countUpTo = (count: number, countCap: number): StateCount => ({
  count: Math.min(count, countCap),
  hasMore: count > countCap,
});

const inRange = (value: Date | null, from?: Date, to?: Date): boolean =>
  value !== null && (!from || value >= from) && (!to || value <= to);

const chainMatches = (
  state: MemoryState,
  { typeName, status, blocking, orderBy, from, to }: StateChainFilter,
  chain: StateChainInfo,
): boolean =>
  chain.typeName === typeName &&
  (status !== undefined
    ? chain.status === status
    : orderBy !== "dueSince" || chain.status !== "completed") &&
  (blocking === undefined || dependentsOf(state, chain.id).length > 0 === blocking) &&
  inRange(chain[orderBy], from, to);

const jobMatches = (
  { typeName, status, minConsecutiveFailures, orderBy, from, to }: StateJobFilter,
  job: StateJobInfo,
): boolean =>
  job.typeName === typeName &&
  (status === undefined || job.status === status) &&
  (minConsecutiveFailures === undefined || job.consecutiveFailures >= minConsecutiveFailures) &&
  inRange(job[orderBy], from, to);

type SortKey = [number, string];

const compareSortKeys = (a: SortKey, b: SortKey, orderDirection: OrderDirection): number => {
  const order = a[0] - b[0] || (a[1] < b[1] ? -1 : a[1] > b[1] ? 1 : 0);
  return orderDirection === "asc" ? order : -order;
};

const encodeCursor = (key: SortKey): string =>
  Buffer.from(JSON.stringify(key)).toString("base64url");

const decodeCursor = (cursor: string): SortKey =>
  JSON.parse(Buffer.from(cursor, "base64url").toString()) as SortKey;

const paginate = <T extends { id: string }>(
  items: T[],
  sortValue: (item: T) => number,
  orderDirection: OrderDirection,
  page: { cursor?: string; limit: number },
): Page<T> => {
  const sortKey = (item: T): SortKey => [sortValue(item), item.id];
  const after = page.cursor === undefined ? undefined : decodeCursor(page.cursor);
  const remaining = items
    .filter((item) => !after || compareSortKeys(sortKey(item), after, orderDirection) > 0)
    .toSorted((a, b) => compareSortKeys(sortKey(a), sortKey(b), orderDirection));
  const pageItems = remaining.slice(0, page.limit);
  const last = pageItems.at(-1);
  return {
    items: pageItems,
    nextCursor: remaining.length > page.limit && last ? encodeCursor(sortKey(last)) : null,
  };
};

export const createMemoryStateAdapter = (
  options: Partial<StateAdapterConfig<string, string>> = {},
): MemoryStateAdapter => {
  const config: StateAdapterConfig<string, string> = {
    generateJobId: () => crypto.randomUUID(),
    validateJobId: () => true,
    generateWorkerId: () => crypto.randomUUID(),
    validateWorkerId: () => true,
    maxBlockersPerJob: 100,
    countCap: 10_000,
    ...options,
  };
  let committed = emptyState();

  let queue: Promise<unknown> = Promise.resolve();
  const serialized = async <T>(fn: () => Promise<T>): Promise<T> => {
    const turn = queue.then(fn);
    queue = turn.catch(() => undefined);
    return turn;
  };

  const withTransaction = async <T>(fn: (txCtx: MemoryTxContext) => Promise<T>): Promise<T> =>
    withTxHooks(async (txHooks) =>
      serialized(async () => {
        const transaction: { state: MemoryState | undefined } = { state: committed };
        try {
          const result = await fn({ transaction, txHooks });
          committed = transaction.state!;
          return result;
        } finally {
          transaction.state = undefined;
        }
      }),
    );

  const read = async <T>(
    txCtx: MemoryTxContext | undefined,
    query: (state: MemoryState) => T,
  ): Promise<T> => structuredClone(query(txCtx?.transaction?.state ?? committed));

  const write = async <T>(
    txCtx: MemoryTxContext | undefined,
    change: (state: MemoryState) => T,
  ): Promise<T> => {
    const transaction = txCtx?.transaction;
    if (!transaction?.state) return withTransaction(async (txCtx) => write(txCtx, change));
    const draft = structuredClone(transaction.state);
    const result = change(draft);
    transaction.state = draft;
    return structuredClone(result);
  };

  const close = async (): Promise<void> => {};

  return {
    config,

    withTransaction,

    getTransaction: (txCtx) => (txCtx.transaction?.state !== undefined ? txCtx.txHooks : undefined),

    onTransactionCommit: (txCtx, callback) => {
      txCtx.txHooks.onCommit(callback);
    },

    onTransactionRollback: (txCtx, callback) => {
      txCtx.txHooks.onRollback(callback);
    },

    getChains: async ({ txCtx, chainIds }) =>
      read(txCtx, (state) =>
        chainIds.map((chainId) => {
          const chain = state.chains.get(chainId);
          return chain && toChain(state, chain);
        }),
      ),

    getChainTails: async ({ txCtx, chainIds }) =>
      read(txCtx, (state) =>
        chainIds.map((chainId) => {
          const chain = state.chains.get(chainId);
          if (!chain) return undefined;
          const { head, tail, ...info } = toChain(state, chain);
          return { ...(tail ?? head), chain: info };
        }),
      ),

    getJobs: async ({ txCtx, jobIds }) =>
      read(txCtx, (state) =>
        jobIds.map((jobId) => {
          const job = state.jobs.get(jobId);
          return job && toJob(state, job);
        }),
      ),

    getWorkers: async ({ txCtx, workerIds }) =>
      read(txCtx, (state) =>
        workerIds.map((workerId) => {
          const worker = state.workers.get(workerId);
          return worker && toWorker(worker, new Date());
        }),
      ),

    createJobs: async ({ txCtx, jobs }) =>
      write(txCtx, (state) => {
        const now = new Date();
        return jobs.map((job) => {
          const existing = job.deduplication
            ? findDeduplicatedChain(state, job.typeName, job.deduplication)
            : undefined;
          if (existing) return { ...toChain(state, existing), deduplicated: true };

          if (state.jobs.has(job.id)) throw new Error(`Job ${job.id} already exists`);
          const head = newJob({ ...job, chainId: job.id, chainIndex: 0 }, now);
          const chain: StateChainInfo = {
            id: job.id,
            typeName: job.typeName,
            status: "pending",
            identityKey: job.deduplication?.key ?? null,
            createdAt: now,
            dueSince: head.scheduledAt,
            completedAt: null,
            traceContext: job.chainTraceContext ?? null,
          };
          state.chains.set(chain.id, chain);
          state.jobs.set(job.id, head);
          return { ...toChain(state, chain), deduplicated: false };
        });
      }),

    lockIdentityKeys: async () => ({ now: new Date() }),

    continueJobs: async ({ txCtx, jobs }) =>
      write(txCtx, (state) => {
        const now = new Date();
        const parents = jobs.map((job) => {
          const parent = state.jobs.get(job.continueFromId);
          return parent && holdsAttempt(parent, job.attemptToken) ? parent : undefined;
        });
        return jobs.map((job, index) => {
          const parent = parents[index];
          if (!parent) return undefined;

          const chainIndex = parent.chainIndex + 1;
          const taken = [...state.jobs.values()].some(
            (other) => other.chainId === parent.chainId && other.chainIndex === chainIndex,
          );
          if (taken) throw new Error(`Chain ${parent.chainId} already has a job at ${chainIndex}`);
          if (state.jobs.has(job.id)) throw new Error(`Job ${job.id} already exists`);

          const continuation = newJob(
            { ...job, chainId: parent.chainId, chainIndex, priority: parent.priority },
            now,
          );
          state.jobs.set(continuation.id, continuation);
          const chain = state.chains.get(parent.chainId)!;
          chain.status = "running";
          if (job.schedule !== undefined) chain.dueSince = continuation.scheduledAt;

          parent.status = "completed";
          parent.completedAt = now;
          parent.completedBy = job.workerId ?? null;
          parent.continuedToId = continuation.id;
          parent.output = null;
          parent.consecutiveFailures = 0;
          parent.lastAttemptError = null;
          parent.lastRescheduleReason = null;
          clearAttempt(parent);
          return { ...toJob(state, parent), continuation };
        });
      }),

    completeJobs: async ({ txCtx, jobs }) =>
      write(txCtx, (state) => {
        const now = new Date();
        return jobs.map(({ jobId, output, attemptToken, workerId }) => {
          const job = state.jobs.get(jobId);
          if (!job || !holdsAttempt(job, attemptToken)) return undefined;

          job.status = "completed";
          job.completedAt = now;
          job.completedBy = workerId ?? null;
          job.output = output ?? null;
          job.consecutiveFailures = 0;
          job.lastAttemptError = null;
          job.lastRescheduleReason = null;
          clearAttempt(job);

          const chain = state.chains.get(job.chainId)!;
          chain.status = "completed";
          chain.completedAt ??= now;
          return { ...toJob(state, job), blocking: dependentsOf(state, chain.id).length > 0 };
        });
      }),

    rescheduleJobs: async ({ txCtx, jobs }) =>
      write(txCtx, (state) => {
        const now = new Date();
        return jobs.map(({ jobId, schedule, error, reason, attemptToken }) => {
          const job = state.jobs.get(jobId);
          if (!job || !holdsAttempt(job, attemptToken)) return undefined;

          const failed = job.status === "running" && error !== undefined;
          job.consecutiveFailures = failed ? job.consecutiveFailures + 1 : 0;
          job.lastRescheduleReason = failed ? null : (reason ?? null);
          if (job.status === "running") {
            job.status = "pending";
            job.lastAttemptAt = now;
            job.lastAttemptError = error ?? null;
          }
          job.scheduledAt = resolveScheduledAt(schedule, now);
          if (!failed) state.chains.get(job.chainId)!.dueSince = job.scheduledAt;
          clearAttempt(job);
          return toJob(state, job);
        });
      }),

    setChainPriorities: async ({ txCtx, chains }) =>
      write(txCtx, (state) =>
        chains.map(({ chainId, priority }) => {
          const chain = state.chains.get(chainId);
          if (!chain) return undefined;
          for (const job of state.jobs.values()) {
            if (job.chainId === chainId) job.priority = priority;
          }
          return toChain(state, chain);
        }),
      ),

    deleteChains: async ({ txCtx, chainIds }) =>
      write(txCtx, (state) => {
        const chains = chainIds.map((chainId) => {
          const chain = state.chains.get(chainId);
          return (
            chain && {
              ...toChain(state, chain),
              referenced: dependentsOf(state, chainId).some(
                (blocker) => !chainIds.includes(state.jobs.get(blocker.jobId)!.chainId),
              ),
            }
          );
        });
        if (chains.some((chain) => chain?.referenced)) return chains;
        for (const job of state.jobs.values()) {
          if (chainIds.includes(job.chainId)) {
            state.jobs.delete(job.id);
          }
        }
        for (const chainId of chainIds) state.chains.delete(chainId);
        state.blockers = state.blockers.filter((blocker) => state.jobs.has(blocker.jobId));
        return chains;
      }),

    startJobAttempts: async ({ txCtx, batchLimits, workerId, workerToken, limit }) =>
      write(txCtx, (state) => {
        const now = new Date();
        const worker = state.workers.get(workerId);
        if (!worker || worker.token !== workerToken || !isLive(worker, now)) return [];

        const due = Object.entries(batchLimits)
          .flatMap(([typeName, batchLimit]) => {
            const typeJobs = [...state.jobs.values()]
              .filter(
                (job) =>
                  job.status === "pending" && job.typeName === typeName && job.scheduledAt <= now,
              )
              .toSorted(
                (a, b) =>
                  b.priority - a.priority || a.scheduledAt.getTime() - b.scheduledAt.getTime(),
              );
            return Array.from({ length: Math.ceil(typeJobs.length / batchLimit) }, (_, index) =>
              typeJobs.slice(index * batchLimit, (index + 1) * batchLimit),
            );
          })
          .toSorted(
            (a, b) =>
              b[0].priority - a[0].priority ||
              a[0].scheduledAt.getTime() - b[0].scheduledAt.getTime(),
          )
          .slice(0, limit)
          .flat();
        return due.map((job) => {
          job.status = "running";
          job.attempt += 1;
          job.attemptAt = now;
          job.attemptBy = workerId;
          job.attemptToken = crypto.randomUUID();
          const chain = state.chains.get(job.chainId)!;
          if (job.chainIndex === 0 && chain.status === "pending") chain.status = "running";
          return { ...toJob(state, job), hasBlockers: blockersOf(state, job.id).length > 0 };
        });
      }),

    getStartAttemptDelayMs: async ({ txCtx, typeNames }) =>
      read(txCtx, (state) => {
        const scheduledAts = [...state.jobs.values()]
          .filter((job) => job.status === "pending" && typeNames.includes(job.typeName))
          .map((job) => job.scheduledAt.getTime());
        if (scheduledAts.length === 0) return null;
        return Math.max(0, Math.min(...scheduledAts) - Date.now());
      }),

    addJobsBlockers: async ({ txCtx, jobBlockers }) =>
      write(txCtx, (state) =>
        jobBlockers.map(({ jobId, blockedByChainIds, blockerTraceContexts }) => {
          const job = state.jobs.get(jobId);
          if (!job) throw new Error(`Job ${jobId} not found`);

          const blockers = blockedByChainIds.map((blockedByChainId, index) => {
            const chain = state.chains.get(blockedByChainId);
            if (chain) {
              const traceContext = blockerTraceContexts?.[index] ?? null;
              state.blockers.push({ jobId, blockedByChainId, index, traceContext });
            }
            return chain;
          });
          if (
            job.status === "pending" &&
            job.scheduledAt <= new Date() &&
            blockers.some((chain) => chain !== undefined && chain.status !== "completed")
          ) {
            job.status = "blocked";
            const chain = state.chains.get(job.chainId)!;
            if (job.chainIndex === 0 && chain.status === "pending") chain.status = "running";
          }
          return { ...toJob(state, job), blockers };
        }),
      ),

    getJobsBlockers: async ({ txCtx, jobIds }) =>
      read(txCtx, (state) =>
        jobIds.map((jobId) =>
          blockersOf(state, jobId).map((blocker) =>
            toChain(state, state.chains.get(blocker.blockedByChainId)!),
          ),
        ),
      ),

    blockJobs: async ({ txCtx, jobs }) =>
      write(txCtx, (state) =>
        jobs.map(({ jobId, attemptToken, workerId }) => {
          const job = state.jobs.get(jobId);
          if (
            !job ||
            job.status !== "running" ||
            job.attemptToken !== attemptToken ||
            job.attemptBy !== workerId
          ) {
            return undefined;
          }
          if (
            blockersOf(state, jobId).some(
              (blocker) => state.chains.get(blocker.blockedByChainId)?.status !== "completed",
            )
          ) {
            job.status = "blocked";
            job.attempt -= 1;
            clearAttempt(job);
          }
          return toJob(state, job);
        }),
      ),

    unblockJobs: async ({ txCtx, blockedByChainIds }) =>
      write(txCtx, (state) => {
        const now = new Date();
        const dependents = blockedByChainIds
          .flatMap((blockedByChainId) => dependentsOf(state, blockedByChainId))
          .toSorted((a, b) => (a.jobId < b.jobId ? -1 : a.jobId > b.jobId ? 1 : a.index - b.index));
        const unblockedJobIds = new Set(
          dependents
            .filter(
              ({ jobId }) =>
                state.jobs.get(jobId)!.status === "blocked" &&
                blockersOf(state, jobId).every(
                  (blocker) => state.chains.get(blocker.blockedByChainId)?.status === "completed",
                ),
            )
            .map(({ jobId }) => jobId),
        );
        for (const jobId of unblockedJobIds) {
          const job = state.jobs.get(jobId)!;
          job.status = "pending";
          job.scheduledAt = job.scheduledAt > now ? job.scheduledAt : now;
        }
        return dependents.map((blocker) => ({
          ...blocker,
          job: toJob(state, state.jobs.get(blocker.jobId)!),
          unblocked: unblockedJobIds.has(blocker.jobId),
        }));
      }),

    startWorker: async ({ txCtx, workerId, typeNames, concurrency, leaseMs }) =>
      write(txCtx, (state) => {
        if (state.workers.has(workerId)) throw new Error(`Worker ${workerId} already exists`);
        const now = new Date();
        const worker: MemoryWorker = {
          id: workerId,
          typeNames,
          concurrency,
          startedAt: now,
          leaseUntil: new Date(now.getTime() + leaseMs),
          token: crypto.randomUUID(),
        };
        state.workers.set(workerId, worker);
        return toWorker(worker, now);
      }),

    extendWorkerLease: async ({ txCtx, workerId, workerToken, leaseMs }) =>
      write(txCtx, (state) => {
        const now = new Date();
        const worker = state.workers.get(workerId);
        if (!worker || worker.token !== workerToken || !isLive(worker, now)) return undefined;
        worker.leaseUntil = new Date(now.getTime() + leaseMs);
        return toWorker(worker, now);
      }),

    stopWorker: async ({ txCtx, workerId, workerToken }) =>
      write(txCtx, (state) => {
        const worker = state.workers.get(workerId);
        if (!worker || worker.token !== workerToken) return undefined;
        state.workers.delete(workerId);
        return toWorker(worker, new Date());
      }),

    getChainTypeNames: async ({ txCtx }) =>
      read(txCtx, (state) =>
        [...new Set([...state.chains.values()].map((chain) => chain.typeName))].toSorted(),
      ),

    getJobTypeNames: async ({ txCtx }) =>
      read(txCtx, (state) =>
        [...new Set([...state.jobs.values()].map((job) => job.typeName))].toSorted(),
      ),

    countChains: async ({ txCtx, filters }) =>
      read(txCtx, (state) =>
        filters.map((filter) =>
          countUpTo(
            [...state.chains.values()].filter((chain) => chainMatches(state, filter, chain)).length,
            config.countCap,
          ),
        ),
      ),

    countJobs: async ({ txCtx, filters }) =>
      read(txCtx, (state) =>
        filters.map((filter) =>
          countUpTo(
            [...state.jobs.values()].filter((job) => jobMatches(filter, job)).length,
            config.countCap,
          ),
        ),
      ),

    countWorkers: async ({ txCtx, filters }) =>
      read(txCtx, (state) => {
        const now = new Date();
        return filters.map(({ typeName, expired }) =>
          countUpTo(
            [...state.workers.values()].filter(
              (worker) =>
                (typeName === undefined || worker.typeNames.includes(typeName)) &&
                (expired === undefined || isLive(worker, now) !== expired),
            ).length,
            config.countCap,
          ),
        );
      }),

    countWorkerJobs: async ({ txCtx, filters }) =>
      read(txCtx, (state) =>
        filters.map(({ workerId }) =>
          countUpTo(
            [...state.jobs.values()].filter(
              (job) => job.status === "running" && job.attemptBy === workerId,
            ).length,
            config.countCap,
          ),
        ),
      ),

    listChains: async ({ txCtx, orderDirection, page, ...filter }) =>
      read(txCtx, (state) => {
        const chains = [...state.chains.values()]
          .filter((chain) => chainMatches(state, filter, chain))
          .map((chain) => toChain(state, chain));
        return paginate(chains, (chain) => chain[filter.orderBy]!.getTime(), orderDirection, page);
      }),

    listJobs: async ({ txCtx, orderDirection, page, ...filter }) =>
      read(txCtx, (state) => {
        const jobs = [...state.jobs.values()]
          .filter((job) => jobMatches(filter, job))
          .map((job) => toJob(state, job));
        return paginate(jobs, (job) => job[filter.orderBy]!.getTime(), orderDirection, page);
      }),

    listChainJobs: async ({ txCtx, chainId, orderDirection, page }) =>
      read(txCtx, (state) => {
        const jobs = [...state.jobs.values()]
          .filter((job) => job.chainId === chainId)
          .map((job) => toJob(state, job));
        return paginate(jobs, (job) => job.chainIndex, orderDirection, page);
      }),

    listBlockedJobs: async ({ txCtx, chainId, orderDirection, page }) =>
      read(txCtx, (state) => {
        const blockedJobIds = new Set(dependentsOf(state, chainId).map((blocker) => blocker.jobId));
        const jobs = [...blockedJobIds].map((jobId) => toJob(state, state.jobs.get(jobId)!));
        return paginate(jobs, (job) => job.createdAt.getTime(), orderDirection, page);
      }),

    listWorkers: async ({ txCtx, typeName, expired, orderDirection, page }) =>
      read(txCtx, (state) => {
        const now = new Date();
        const workers = [...state.workers.values()]
          .filter(
            (worker) =>
              (typeName === undefined || worker.typeNames.includes(typeName)) &&
              (expired === undefined || isLive(worker, now) !== expired),
          )
          .map((worker) => toWorker(worker, now));
        return paginate(workers, (worker) => worker.startedAt.getTime(), orderDirection, page);
      }),

    listWorkerJobs: async ({ txCtx, workerId, orderDirection, page }) =>
      read(txCtx, (state) => {
        const jobs = [...state.jobs.values()]
          .filter((job) => job.status === "running" && job.attemptBy === workerId)
          .map((job) => toJob(state, job));
        return paginate(jobs, (job) => job.attemptAt!.getTime(), orderDirection, page);
      }),

    close,

    [Symbol.asyncDispose]: close,
  };
};

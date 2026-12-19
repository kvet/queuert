import { type MaybePromise, type Mode, step, syncAsync } from "@queuert/sync-async";

import { runInModeOf } from "../conformance/adapters.ts";
import type { StateAdapter } from "../state-adapter/state-adapter.ts";
import type { SeedSentinels } from "./generate-state-dump.ts";

export type IndexCoverageCaseKey =
  | "getChainTypeNames/default"
  | "getJobTypeNames/default"
  // counts
  | "countChains/default"
  | "countChains/overdue"
  | "countChains/batch100"
  | "countChains/overdueBatch100"
  | "countJobs/default"
  | "countJobs/failing"
  | "countJobs/due"
  | "countJobs/batch100"
  | "countJobs/failingBatch100"
  | "countWorkers/default"
  | "countWorkers/typeName"
  | "countWorkers/batch100"
  | "countWorkerJobs/default"
  | "countWorkerJobs/batch100"
  // listJobs > no status
  | "listJobs/noStatus/default"
  | "listJobs/noStatus/fromTo"
  | "listJobs/noStatus/cursor"
  // listJobs > pending
  | "listJobs/pending/default"
  | "listJobs/pending/fromTo"
  | "listJobs/pending/orderByCreatedAt"
  | "listJobs/pending/cursor"
  // listJobs > blocked
  | "listJobs/blocked/default"
  | "listJobs/blocked/fromTo"
  | "listJobs/blocked/orderByCreatedAt"
  | "listJobs/blocked/cursor"
  // listJobs > running
  | "listJobs/running/default"
  | "listJobs/running/orderByCreatedAt"
  | "listJobs/running/cursor"
  // listJobs > completed
  | "listJobs/completed/default"
  | "listJobs/completed/orderByCreatedAt"
  | "listJobs/completed/cursor"
  // listJobs > failing
  | "listJobs/failing/default"
  | "listJobs/failing/sparse"
  | "listJobs/failing/pending"
  | "listJobs/failing/running"
  // listChains > no status
  | "listChains/noStatus/default"
  | "listChains/noStatus/nonBlocking"
  | "listChains/noStatus/blocking"
  | "listChains/noStatus/fromTo"
  | "listChains/noStatus/cursor"
  | "listChains/noStatus/overdue"
  | "listChains/noStatus/overdueBlocking"
  // listChains > pending
  | "listChains/pending/default"
  | "listChains/pending/nonBlocking"
  | "listChains/pending/blocking"
  | "listChains/pending/cursor"
  // listChains > running
  | "listChains/running/default"
  | "listChains/running/nonBlocking"
  | "listChains/running/blocking"
  | "listChains/running/cursor"
  // listChains > completed
  | "listChains/completed/default"
  | "listChains/completed/nonBlocking"
  | "listChains/completed/blocking"
  | "listChains/completed/cursor"
  // single-group methods
  | "listChainJobs/default"
  | "listChainJobs/cursor"
  | "listBlockedJobs/default"
  | "listBlockedJobs/cursor"
  | "listWorkers/default"
  | "listWorkers/typeName"
  | "listWorkers/expired"
  | "listWorkers/cursor"
  | "listWorkerJobs/default"
  | "listWorkerJobs/cursor"
  // operational
  | "getChains/default"
  | "getChains/lock"
  | "getChains/batch100"
  | "getChains/lockBatch100"
  | "getChainTails/default"
  | "getChainTails/lock"
  | "getChainTails/batch100"
  | "getChainTails/lockBatch100"
  | "getJobs/default"
  | "getJobs/lock"
  | "getJobs/batch100"
  | "getJobs/lockBatch100"
  | "getWorkers/default"
  | "getWorkers/lock"
  | "getWorkers/batch100"
  | "getWorkers/lockBatch100"
  | "createJobs/default"
  | "createJobs/deduplication"
  | "createJobs/batch100"
  | "createJobs/deduplicationBatch100"
  | "lockIdentityKeys/default"
  | "lockIdentityKeys/batch100"
  | "continueJobs/default"
  | "continueJobs/batch100"
  | "addJobsBlockers/default"
  | "addJobsBlockers/batch100"
  | "getJobsBlockers/default"
  | "getJobsBlockers/manyBlockers"
  | "getJobsBlockers/batch100"
  | "blockJobs/default"
  | "blockJobs/batch100"
  | "unblockJobs/default"
  | "unblockJobs/batch100"
  | "startWorker/default"
  | "startWorker/batch100"
  | "extendWorkerLease/default"
  | "stopWorker/default"
  | "startJobAttempts/default"
  | "startJobAttempts/limit100"
  | "startJobAttempts/batchLimit10"
  | "startJobAttempts/batch100"
  | "startJobAttempts/priorities"
  | "startJobAttempts/prioritiesLimit100"
  | "startJobAttempts/prioritiesBatchLimit10"
  | "startJobAttempts/prioritiesBatch100"
  | "completeJobs/default"
  | "completeJobs/batch100"
  | "getStartAttemptDelayMs/default"
  | "getStartAttemptDelayMs/batch100"
  | "rescheduleJobs/default"
  | "rescheduleJobs/batch100"
  | "setChainPriorities/default"
  | "setChainPriorities/batch100"
  | "deleteChains/default"
  | "deleteChains/multiJob"
  | "deleteChains/identityKey"
  | "deleteChains/batch100";

const seedMinConsecutiveFailures = {
  "seed:retried": 1,
  ...Object.fromEntries(Array.from({ length: 20 }, (_, index) => [`seed:bg:${index}`, 2])),
};

type Act = (
  stateAdapter: StateAdapter<any, any, any, Mode>,
  sentinels: SeedSentinels,
) => MaybePromise<void>;

export type IndexCoverageCase = {
  key: IndexCoverageCaseKey;
  label: string;
  run: (
    stateAdapter: StateAdapter<any, any, any, Mode>,
    sentinels: SeedSentinels,
  ) => MaybePromise<Act>;
};

export type IndexCoverageGroup = {
  name: string;
  cases: IndexCoverageCase[];
};

const BATCH_SIZE = 100;

const rollback = new Error("roll the transaction back");

const seedBatchTypeNames = [
  ...Object.keys(seedMinConsecutiveFailures),
  ...Array.from(
    { length: BATCH_SIZE - Object.keys(seedMinConsecutiveFailures).length },
    (_, index) => `idx:type:${index}`,
  ),
];

export const observabilityCoverageGroups: IndexCoverageGroup[] = [
  {
    name: "getChainTypeNames",
    cases: [
      {
        key: "getChainTypeNames/default",
        label: "default",
        run: () => (stateAdapter) =>
          runInModeOf(
            stateAdapter,
            syncAsync(function* () {
              yield* step(stateAdapter.getChainTypeNames({}));
            }),
          ),
      },
    ],
  },
  {
    name: "getJobTypeNames",
    cases: [
      {
        key: "getJobTypeNames/default",
        label: "default",
        run: () => (stateAdapter) =>
          runInModeOf(
            stateAdapter,
            syncAsync(function* () {
              yield* step(stateAdapter.getJobTypeNames({}));
            }),
          ),
      },
    ],
  },

  {
    name: "countChains",
    cases: [
      {
        key: "countChains/default",
        label: "default",
        run: () => (stateAdapter, sentinels) =>
          runInModeOf(
            stateAdapter,
            syncAsync(function* () {
              yield* step(
                stateAdapter.countChains({
                  filters: [...sentinels.pending.typeNames, "seed:blocked:fanin:1"].flatMap(
                    (typeName) => [
                      { typeName, status: "running" as const, orderBy: "createdAt" as const },
                      { typeName, status: "completed" as const, orderBy: "completedAt" as const },
                    ],
                  ),
                }),
              );
            }),
          ),
      },
      {
        key: "countChains/overdue",
        label: "+ overdue",
        run: () => (stateAdapter, sentinels) =>
          runInModeOf(
            stateAdapter,
            syncAsync(function* () {
              const to = new Date(Date.now() - 24 * 60 * 60 * 1000);
              yield* step(
                stateAdapter.countChains({
                  filters: [...sentinels.pending.typeNames, "seed:bg:0"].map((typeName) => ({
                    typeName,
                    orderBy: "dueSince" as const,
                    to,
                  })),
                }),
              );
            }),
          ),
      },
      {
        key: "countChains/batch100",
        label: "100 type names",
        run: () => (stateAdapter, sentinels) =>
          runInModeOf(
            stateAdapter,
            syncAsync(function* () {
              yield* step(
                stateAdapter.countChains({
                  filters: [
                    sentinels.throwaway.pendingTypeName,
                    ...Array.from({ length: BATCH_SIZE - 1 }, (_, index) => `idx:type:${index}`),
                  ].map((typeName) => ({
                    typeName,
                    status: "running" as const,
                    orderBy: "createdAt" as const,
                  })),
                }),
              );
            }),
          ),
      },
      {
        key: "countChains/overdueBatch100",
        label: "100 type names, overdue",
        run: () => (stateAdapter) =>
          runInModeOf(
            stateAdapter,
            syncAsync(function* () {
              const to = new Date(Date.now() - 24 * 60 * 60 * 1000);
              yield* step(
                stateAdapter.countChains({
                  filters: seedBatchTypeNames.map((typeName) => ({
                    typeName,
                    orderBy: "dueSince" as const,
                    to,
                  })),
                }),
              );
            }),
          ),
      },
    ],
  },
  {
    name: "countJobs",
    cases: [
      {
        key: "countJobs/default",
        label: "default",
        run: () => (stateAdapter, sentinels) =>
          runInModeOf(
            stateAdapter,
            syncAsync(function* () {
              yield* step(
                stateAdapter.countJobs({
                  filters: [...sentinels.pending.typeNames, "seed:blocked:fanin:1"].flatMap(
                    (typeName) => [
                      { typeName, status: "blocked", orderBy: "createdAt" } as const,
                      { typeName, status: "pending", orderBy: "createdAt" } as const,
                      { typeName, status: "running", orderBy: "createdAt" } as const,
                      { typeName, status: "completed", orderBy: "createdAt" } as const,
                    ],
                  ),
                }),
              );
            }),
          ),
      },
      {
        key: "countJobs/failing",
        label: "+ failing",
        run: () => (stateAdapter, sentinels) =>
          runInModeOf(
            stateAdapter,
            syncAsync(function* () {
              yield* step(
                stateAdapter.countJobs({
                  filters: [...sentinels.pending.typeNames, "seed:retried"].map((typeName) => ({
                    typeName,
                    orderBy: "createdAt" as const,
                    minConsecutiveFailures: 1,
                  })),
                }),
              );
            }),
          ),
      },
      {
        key: "countJobs/due",
        label: "+ due",
        run: () => (stateAdapter, sentinels) =>
          runInModeOf(
            stateAdapter,
            syncAsync(function* () {
              const to = new Date();
              yield* step(
                stateAdapter.countJobs({
                  filters: sentinels.pending.typeNames.map((typeName) => ({
                    typeName,
                    status: "pending" as const,
                    orderBy: "scheduledAt" as const,
                    to,
                  })),
                }),
              );
            }),
          ),
      },
      {
        key: "countJobs/batch100",
        label: "100 type names",
        run: () => (stateAdapter, sentinels) =>
          runInModeOf(
            stateAdapter,
            syncAsync(function* () {
              yield* step(
                stateAdapter.countJobs({
                  filters: [
                    sentinels.throwaway.pendingTypeName,
                    ...Array.from({ length: BATCH_SIZE - 1 }, (_, index) => `idx:type:${index}`),
                  ].map((typeName) => ({
                    typeName,
                    status: "pending" as const,
                    orderBy: "createdAt" as const,
                  })),
                }),
              );
            }),
          ),
      },
      {
        key: "countJobs/failingBatch100",
        label: "100 type names, failing",
        run: () => (stateAdapter) =>
          runInModeOf(
            stateAdapter,
            syncAsync(function* () {
              yield* step(
                stateAdapter.countJobs({
                  filters: seedBatchTypeNames.map((typeName) => ({
                    typeName,
                    orderBy: "createdAt" as const,
                    minConsecutiveFailures:
                      seedMinConsecutiveFailures[
                        typeName as keyof typeof seedMinConsecutiveFailures
                      ] ?? 1,
                  })),
                }),
              );
            }),
          ),
      },
    ],
  },
  {
    name: "countWorkers",
    cases: [
      {
        key: "countWorkers/default",
        label: "default",
        run: () => (stateAdapter) =>
          runInModeOf(
            stateAdapter,
            syncAsync(function* () {
              yield* step(
                stateAdapter.countWorkers({
                  filters: [{ expired: false }, { expired: true }],
                }),
              );
            }),
          ),
      },
      {
        key: "countWorkers/typeName",
        label: "+ typeName",
        run: () => (stateAdapter, sentinels) =>
          runInModeOf(
            stateAdapter,
            syncAsync(function* () {
              yield* step(
                stateAdapter.countWorkers({
                  filters: sentinels.pending.typeNames.flatMap((typeName) =>
                    [false, true].map((expired) => ({ typeName, expired })),
                  ),
                }),
              );
            }),
          ),
      },
      {
        key: "countWorkers/batch100",
        label: "100 type names",
        run: () => (stateAdapter, sentinels) =>
          runInModeOf(
            stateAdapter,
            syncAsync(function* () {
              yield* step(
                stateAdapter.countWorkers({
                  filters: [
                    sentinels.throwaway.pendingTypeName,
                    ...Array.from({ length: BATCH_SIZE - 1 }, (_, index) => `idx:type:${index}`),
                  ].map((typeName) => ({ typeName, expired: false })),
                }),
              );
            }),
          ),
      },
    ],
  },
  {
    name: "countWorkerJobs",
    cases: [
      {
        key: "countWorkerJobs/default",
        label: "default",
        run: () => (stateAdapter, sentinels) =>
          runInModeOf(
            stateAdapter,
            syncAsync(function* () {
              yield* step(
                stateAdapter.countWorkerJobs({
                  filters: [sentinels.workers.busyWorkerId, ...sentinels.workers.idleWorkerIds].map(
                    (workerId) => ({ workerId }),
                  ),
                }),
              );
            }),
          ),
      },
      {
        key: "countWorkerJobs/batch100",
        label: "100 worker ids",
        run: () => (stateAdapter, sentinels) =>
          runInModeOf(
            stateAdapter,
            syncAsync(function* () {
              yield* step(
                stateAdapter.countWorkerJobs({
                  filters: [
                    sentinels.workers.busyWorkerId,
                    ...sentinels.workers.idleWorkerIds,
                    ...Array.from(
                      { length: BATCH_SIZE - 1 - sentinels.workers.idleWorkerIds.length },
                      () => stateAdapter.config.generateWorkerId(),
                    ),
                  ].map((workerId) => ({ workerId })),
                }),
              );
            }),
          ),
      },
    ],
  },
  {
    name: "listJobs > no status",
    cases: [
      {
        key: "listJobs/noStatus/default",
        label: "default",
        run: () => (stateAdapter) =>
          runInModeOf(
            stateAdapter,
            syncAsync(function* () {
              yield* step(
                stateAdapter.listJobs({
                  orderBy: "createdAt",
                  orderDirection: "desc",
                  typeName: "seed:pending:order",
                  page: { limit: 20 },
                }),
              );
            }),
          ),
      },
      {
        key: "listJobs/noStatus/fromTo",
        label: "+ from/to",
        run: () => (stateAdapter) =>
          runInModeOf(
            stateAdapter,
            syncAsync(function* () {
              const now = new Date();
              const from = new Date(now.getTime() - 3600_000);
              yield* step(
                stateAdapter.listJobs({
                  orderBy: "createdAt",
                  orderDirection: "desc",
                  typeName: "seed:pending:order",
                  from,
                  to: now,
                  page: { limit: 20 },
                }),
              );
            }),
          ),
      },
      {
        key: "listJobs/noStatus/cursor",
        label: "cursor",
        run: () => (stateAdapter) =>
          runInModeOf(
            stateAdapter,
            syncAsync(function* () {
              const page1 = yield* step(
                stateAdapter.listJobs({
                  orderBy: "createdAt",
                  orderDirection: "desc",
                  typeName: "seed:pending:order",
                  page: { limit: 2 },
                }),
              );
              yield* step(
                stateAdapter.listJobs({
                  orderBy: "createdAt",
                  orderDirection: "desc",
                  typeName: "seed:pending:order",
                  page: { limit: 20, cursor: page1.nextCursor! },
                }),
              );
            }),
          ),
      },
    ],
  },

  {
    name: "listJobs > pending",
    cases: [
      {
        key: "listJobs/pending/default",
        label: "default",
        run: () => (stateAdapter) =>
          runInModeOf(
            stateAdapter,
            syncAsync(function* () {
              yield* step(
                stateAdapter.listJobs({
                  orderBy: "scheduledAt",
                  orderDirection: "desc",
                  status: "pending",
                  typeName: "seed:pending:order",
                  page: { limit: 20 },
                }),
              );
            }),
          ),
      },
      {
        key: "listJobs/pending/fromTo",
        label: "+ from/to",
        run: () => (stateAdapter) =>
          runInModeOf(
            stateAdapter,
            syncAsync(function* () {
              const now = new Date();
              const from = new Date(now.getTime() - 3600_000);
              yield* step(
                stateAdapter.listJobs({
                  orderBy: "scheduledAt",
                  orderDirection: "desc",
                  status: "pending",
                  typeName: "seed:pending:order",
                  from,
                  to: now,
                  page: { limit: 20 },
                }),
              );
            }),
          ),
      },
      {
        key: "listJobs/pending/orderByCreatedAt",
        label: "+ orderBy:createdAt",
        run: () => (stateAdapter) =>
          runInModeOf(
            stateAdapter,
            syncAsync(function* () {
              yield* step(
                stateAdapter.listJobs({
                  orderDirection: "desc",
                  status: "pending",
                  typeName: "seed:pending:order",
                  orderBy: "createdAt",
                  page: { limit: 20 },
                }),
              );
            }),
          ),
      },
      {
        key: "listJobs/pending/cursor",
        label: "cursor",
        run: () => (stateAdapter) =>
          runInModeOf(
            stateAdapter,
            syncAsync(function* () {
              const page1 = yield* step(
                stateAdapter.listJobs({
                  orderBy: "scheduledAt",
                  orderDirection: "desc",
                  status: "pending",
                  typeName: "seed:pending:order",
                  page: { limit: 2 },
                }),
              );
              yield* step(
                stateAdapter.listJobs({
                  orderBy: "scheduledAt",
                  orderDirection: "desc",
                  status: "pending",
                  typeName: "seed:pending:order",
                  page: { limit: 20, cursor: page1.nextCursor! },
                }),
              );
            }),
          ),
      },
    ],
  },

  {
    name: "listJobs > blocked",
    cases: [
      {
        key: "listJobs/blocked/default",
        label: "default",
        run: () => (stateAdapter) =>
          runInModeOf(
            stateAdapter,
            syncAsync(function* () {
              yield* step(
                stateAdapter.listJobs({
                  orderBy: "scheduledAt",
                  orderDirection: "desc",
                  status: "blocked",
                  typeName: "seed:blocked:fanin:1",
                  page: { limit: 20 },
                }),
              );
            }),
          ),
      },
      {
        key: "listJobs/blocked/fromTo",
        label: "+ from/to",
        run: () => (stateAdapter) =>
          runInModeOf(
            stateAdapter,
            syncAsync(function* () {
              const now = new Date();
              const from = new Date(now.getTime() - 3600_000);
              yield* step(
                stateAdapter.listJobs({
                  orderBy: "scheduledAt",
                  orderDirection: "desc",
                  status: "blocked",
                  typeName: "seed:blocked:fanin:1",
                  from,
                  to: now,
                  page: { limit: 20 },
                }),
              );
            }),
          ),
      },
      {
        key: "listJobs/blocked/orderByCreatedAt",
        label: "+ orderBy:createdAt",
        run: () => (stateAdapter) =>
          runInModeOf(
            stateAdapter,
            syncAsync(function* () {
              yield* step(
                stateAdapter.listJobs({
                  orderDirection: "desc",
                  status: "blocked",
                  typeName: "seed:blocked:fanin:1",
                  orderBy: "createdAt",
                  page: { limit: 20 },
                }),
              );
            }),
          ),
      },
      {
        key: "listJobs/blocked/cursor",
        label: "cursor",
        run: () => (stateAdapter) =>
          runInModeOf(
            stateAdapter,
            syncAsync(function* () {
              const page1 = yield* step(
                stateAdapter.listJobs({
                  orderBy: "scheduledAt",
                  orderDirection: "desc",
                  status: "blocked",
                  typeName: "seed:blocked:fanin:1",
                  page: { limit: 2 },
                }),
              );
              yield* step(
                stateAdapter.listJobs({
                  orderBy: "scheduledAt",
                  orderDirection: "desc",
                  status: "blocked",
                  typeName: "seed:blocked:fanin:1",
                  page: { limit: 20, cursor: page1.nextCursor! },
                }),
              );
            }),
          ),
      },
    ],
  },

  {
    name: "listJobs > running",
    cases: [
      {
        key: "listJobs/running/default",
        label: "default",
        run: () => (stateAdapter) =>
          runInModeOf(
            stateAdapter,
            syncAsync(function* () {
              yield* step(
                stateAdapter.listJobs({
                  orderBy: "attemptAt",
                  orderDirection: "desc",
                  status: "running",
                  typeName: "seed:running:order",
                  page: { limit: 20 },
                }),
              );
            }),
          ),
      },
      {
        key: "listJobs/running/orderByCreatedAt",
        label: "+ orderBy:createdAt",
        run: () => (stateAdapter) =>
          runInModeOf(
            stateAdapter,
            syncAsync(function* () {
              yield* step(
                stateAdapter.listJobs({
                  orderDirection: "desc",
                  status: "running",
                  typeName: "seed:running:order",
                  orderBy: "createdAt",
                  page: { limit: 20 },
                }),
              );
            }),
          ),
      },
      {
        key: "listJobs/running/cursor",
        label: "cursor",
        run: () => (stateAdapter) =>
          runInModeOf(
            stateAdapter,
            syncAsync(function* () {
              const page1 = yield* step(
                stateAdapter.listJobs({
                  orderBy: "attemptAt",
                  orderDirection: "desc",
                  status: "running",
                  typeName: "seed:running:order",
                  page: { limit: 2 },
                }),
              );
              yield* step(
                stateAdapter.listJobs({
                  orderBy: "attemptAt",
                  orderDirection: "desc",
                  status: "running",
                  typeName: "seed:running:order",
                  page: { limit: 20, cursor: page1.nextCursor! },
                }),
              );
            }),
          ),
      },
    ],
  },

  {
    name: "listJobs > completed",
    cases: [
      {
        key: "listJobs/completed/default",
        label: "default",
        run: () => (stateAdapter) =>
          runInModeOf(
            stateAdapter,
            syncAsync(function* () {
              yield* step(
                stateAdapter.listJobs({
                  orderBy: "completedAt",
                  orderDirection: "desc",
                  status: "completed",
                  typeName: "seed:completed:order",
                  page: { limit: 20 },
                }),
              );
            }),
          ),
      },
      {
        key: "listJobs/completed/orderByCreatedAt",
        label: "+ orderBy:createdAt",
        run: () => (stateAdapter) =>
          runInModeOf(
            stateAdapter,
            syncAsync(function* () {
              yield* step(
                stateAdapter.listJobs({
                  orderDirection: "desc",
                  status: "completed",
                  typeName: "seed:completed:order",
                  orderBy: "createdAt",
                  page: { limit: 20 },
                }),
              );
            }),
          ),
      },
      {
        key: "listJobs/completed/cursor",
        label: "cursor",
        run: () => (stateAdapter) =>
          runInModeOf(
            stateAdapter,
            syncAsync(function* () {
              const page1 = yield* step(
                stateAdapter.listJobs({
                  orderBy: "completedAt",
                  orderDirection: "desc",
                  status: "completed",
                  typeName: "seed:completed:order",
                  page: { limit: 2 },
                }),
              );
              yield* step(
                stateAdapter.listJobs({
                  orderBy: "completedAt",
                  orderDirection: "desc",
                  status: "completed",
                  typeName: "seed:completed:order",
                  page: { limit: 20, cursor: page1.nextCursor! },
                }),
              );
            }),
          ),
      },
    ],
  },

  {
    name: "listJobs > failing",
    cases: [
      {
        key: "listJobs/failing/default",
        label: "default",
        run: () => (stateAdapter) =>
          runInModeOf(
            stateAdapter,
            syncAsync(function* () {
              yield* step(
                stateAdapter.listJobs({
                  orderBy: "createdAt",
                  orderDirection: "desc",
                  typeName: "seed:retried",
                  minConsecutiveFailures: 1,
                  page: { limit: 20 },
                }),
              );
            }),
          ),
      },
      {
        key: "listJobs/failing/sparse",
        label: "sparse",
        run: () => (stateAdapter) =>
          runInModeOf(
            stateAdapter,
            syncAsync(function* () {
              yield* step(
                stateAdapter.listJobs({
                  orderBy: "createdAt",
                  orderDirection: "desc",
                  typeName: "seed:bg:0",
                  minConsecutiveFailures: 2,
                  page: { limit: 20 },
                }),
              );
            }),
          ),
      },
      {
        key: "listJobs/failing/pending",
        label: "+ status:pending",
        run: () => (stateAdapter) =>
          runInModeOf(
            stateAdapter,
            syncAsync(function* () {
              yield* step(
                stateAdapter.listJobs({
                  orderBy: "createdAt",
                  orderDirection: "desc",
                  status: "pending",
                  typeName: "seed:retried",
                  minConsecutiveFailures: 1,
                  page: { limit: 20 },
                }),
              );
            }),
          ),
      },
      {
        key: "listJobs/failing/running",
        label: "+ status:running",
        run: () => (stateAdapter) =>
          runInModeOf(
            stateAdapter,
            syncAsync(function* () {
              yield* step(
                stateAdapter.listJobs({
                  orderBy: "createdAt",
                  orderDirection: "desc",
                  status: "running",
                  typeName: "seed:bg:0",
                  minConsecutiveFailures: 1,
                  page: { limit: 20 },
                }),
              );
            }),
          ),
      },
    ],
  },

  {
    name: "listChains > no status",
    cases: [
      {
        key: "listChains/noStatus/default",
        label: "default",
        run: () => (stateAdapter) =>
          runInModeOf(
            stateAdapter,
            syncAsync(function* () {
              yield* step(
                stateAdapter.listChains({
                  orderBy: "createdAt",
                  orderDirection: "desc",
                  typeName: "seed:pending:order",
                  page: { limit: 20 },
                }),
              );
            }),
          ),
      },
      {
        key: "listChains/noStatus/nonBlocking",
        label: "+ non-blocking",
        run: () => (stateAdapter) =>
          runInModeOf(
            stateAdapter,
            syncAsync(function* () {
              yield* step(
                stateAdapter.listChains({
                  orderBy: "createdAt",
                  orderDirection: "desc",
                  typeName: "seed:pending:order",
                  blocking: false,
                  page: { limit: 20 },
                }),
              );
            }),
          ),
      },
      {
        key: "listChains/noStatus/blocking",
        label: "+ blocking",
        run: () => (stateAdapter) =>
          runInModeOf(
            stateAdapter,
            syncAsync(function* () {
              yield* step(
                stateAdapter.listChains({
                  orderBy: "createdAt",
                  orderDirection: "desc",
                  typeName: "seed:pending:order",
                  blocking: true,
                  page: { limit: 20 },
                }),
              );
            }),
          ),
      },
      {
        key: "listChains/noStatus/fromTo",
        label: "+ from/to",
        run: () => (stateAdapter) =>
          runInModeOf(
            stateAdapter,
            syncAsync(function* () {
              const now = new Date();
              const from = new Date(now.getTime() - 3600_000);
              yield* step(
                stateAdapter.listChains({
                  orderBy: "createdAt",
                  orderDirection: "desc",
                  typeName: "seed:pending:order",
                  from,
                  to: now,
                  page: { limit: 20 },
                }),
              );
            }),
          ),
      },
      {
        key: "listChains/noStatus/cursor",
        label: "cursor",
        run: () => (stateAdapter) =>
          runInModeOf(
            stateAdapter,
            syncAsync(function* () {
              const page1 = yield* step(
                stateAdapter.listChains({
                  orderBy: "createdAt",
                  orderDirection: "desc",
                  typeName: "seed:pending:order",
                  page: { limit: 2 },
                }),
              );
              yield* step(
                stateAdapter.listChains({
                  orderBy: "createdAt",
                  orderDirection: "desc",
                  typeName: "seed:pending:order",
                  page: { limit: 20, cursor: page1.nextCursor! },
                }),
              );
            }),
          ),
      },
    ],
  },

  {
    name: "listChains > pending",
    cases: [
      {
        key: "listChains/pending/default",
        label: "default",
        run: () => (stateAdapter) =>
          runInModeOf(
            stateAdapter,
            syncAsync(function* () {
              yield* step(
                stateAdapter.listChains({
                  orderBy: "createdAt",
                  orderDirection: "desc",
                  status: "pending",
                  typeName: "seed:pending:order",
                  page: { limit: 20 },
                }),
              );
            }),
          ),
      },
      {
        key: "listChains/pending/nonBlocking",
        label: "+ non-blocking",
        run: () => (stateAdapter) =>
          runInModeOf(
            stateAdapter,
            syncAsync(function* () {
              yield* step(
                stateAdapter.listChains({
                  orderBy: "createdAt",
                  orderDirection: "desc",
                  status: "pending",
                  typeName: "seed:pending:order",
                  blocking: false,
                  page: { limit: 20 },
                }),
              );
            }),
          ),
      },
      {
        key: "listChains/pending/blocking",
        label: "+ blocking",
        run: () => (stateAdapter) =>
          runInModeOf(
            stateAdapter,
            syncAsync(function* () {
              yield* step(
                stateAdapter.listChains({
                  orderBy: "createdAt",
                  orderDirection: "desc",
                  status: "pending",
                  typeName: "seed:pending:order",
                  blocking: true,
                  page: { limit: 20 },
                }),
              );
            }),
          ),
      },
      {
        key: "listChains/pending/cursor",
        label: "cursor",
        run: () => (stateAdapter) =>
          runInModeOf(
            stateAdapter,
            syncAsync(function* () {
              const page1 = yield* step(
                stateAdapter.listChains({
                  orderBy: "createdAt",
                  orderDirection: "desc",
                  status: "pending",
                  typeName: "seed:pending:order",
                  page: { limit: 2 },
                }),
              );
              yield* step(
                stateAdapter.listChains({
                  orderBy: "createdAt",
                  orderDirection: "desc",
                  status: "pending",
                  typeName: "seed:pending:order",
                  page: { limit: 20, cursor: page1.nextCursor! },
                }),
              );
            }),
          ),
      },
    ],
  },

  {
    name: "listChains > running",
    cases: [
      {
        key: "listChains/running/default",
        label: "default",
        run: () => (stateAdapter) =>
          runInModeOf(
            stateAdapter,
            syncAsync(function* () {
              yield* step(
                stateAdapter.listChains({
                  orderBy: "createdAt",
                  orderDirection: "desc",
                  status: "running",
                  typeName: "seed:running:order",
                  page: { limit: 20 },
                }),
              );
            }),
          ),
      },
      {
        key: "listChains/running/nonBlocking",
        label: "+ non-blocking",
        run: () => (stateAdapter) =>
          runInModeOf(
            stateAdapter,
            syncAsync(function* () {
              yield* step(
                stateAdapter.listChains({
                  orderBy: "createdAt",
                  orderDirection: "desc",
                  status: "running",
                  typeName: "seed:running:order",
                  blocking: false,
                  page: { limit: 20 },
                }),
              );
            }),
          ),
      },
      {
        key: "listChains/running/blocking",
        label: "+ blocking",
        run: () => (stateAdapter) =>
          runInModeOf(
            stateAdapter,
            syncAsync(function* () {
              yield* step(
                stateAdapter.listChains({
                  orderBy: "createdAt",
                  orderDirection: "desc",
                  status: "running",
                  typeName: "seed:running:order",
                  blocking: true,
                  page: { limit: 20 },
                }),
              );
            }),
          ),
      },
      {
        key: "listChains/running/cursor",
        label: "cursor",
        run: () => (stateAdapter) =>
          runInModeOf(
            stateAdapter,
            syncAsync(function* () {
              const page1 = yield* step(
                stateAdapter.listChains({
                  orderBy: "createdAt",
                  orderDirection: "desc",
                  status: "running",
                  typeName: "seed:running:order",
                  page: { limit: 2 },
                }),
              );
              yield* step(
                stateAdapter.listChains({
                  orderBy: "createdAt",
                  orderDirection: "desc",
                  status: "running",
                  typeName: "seed:running:order",
                  page: { limit: 20, cursor: page1.nextCursor! },
                }),
              );
            }),
          ),
      },
      {
        key: "listChains/noStatus/overdue",
        label: "+ overdue",
        run: () => (stateAdapter) =>
          runInModeOf(
            stateAdapter,
            syncAsync(function* () {
              yield* step(
                stateAdapter.listChains({
                  orderBy: "dueSince",
                  orderDirection: "desc",
                  typeName: "seed:bg:0",
                  to: new Date(Date.now() - 24 * 60 * 60 * 1000),
                  page: { limit: 20 },
                }),
              );
            }),
          ),
      },
      {
        key: "listChains/noStatus/overdueBlocking",
        label: "+ overdue, blocking",
        run: () => (stateAdapter) =>
          runInModeOf(
            stateAdapter,
            syncAsync(function* () {
              yield* step(
                stateAdapter.listChains({
                  orderBy: "dueSince",
                  orderDirection: "desc",
                  typeName: "seed:bg:0",
                  blocking: true,
                  to: new Date(Date.now() - 24 * 60 * 60 * 1000),
                  page: { limit: 20 },
                }),
              );
            }),
          ),
      },
    ],
  },

  {
    name: "listChains > completed",
    cases: [
      {
        key: "listChains/completed/default",
        label: "default",
        run: () => (stateAdapter) =>
          runInModeOf(
            stateAdapter,
            syncAsync(function* () {
              yield* step(
                stateAdapter.listChains({
                  orderBy: "completedAt",
                  orderDirection: "desc",
                  status: "completed",
                  typeName: "seed:completed:order",
                  page: { limit: 20 },
                }),
              );
            }),
          ),
      },
      {
        key: "listChains/completed/nonBlocking",
        label: "+ non-blocking",
        run: () => (stateAdapter) =>
          runInModeOf(
            stateAdapter,
            syncAsync(function* () {
              yield* step(
                stateAdapter.listChains({
                  orderBy: "completedAt",
                  orderDirection: "desc",
                  status: "completed",
                  typeName: "seed:completed:order",
                  blocking: false,
                  page: { limit: 20 },
                }),
              );
            }),
          ),
      },
      {
        key: "listChains/completed/blocking",
        label: "+ blocking",
        run: () => (stateAdapter) =>
          runInModeOf(
            stateAdapter,
            syncAsync(function* () {
              yield* step(
                stateAdapter.listChains({
                  orderBy: "completedAt",
                  orderDirection: "desc",
                  status: "completed",
                  typeName: "seed:completed:order",
                  blocking: true,
                  page: { limit: 20 },
                }),
              );
            }),
          ),
      },
      {
        key: "listChains/completed/cursor",
        label: "cursor",
        run: () => (stateAdapter) =>
          runInModeOf(
            stateAdapter,
            syncAsync(function* () {
              const page1 = yield* step(
                stateAdapter.listChains({
                  orderBy: "completedAt",
                  orderDirection: "desc",
                  status: "completed",
                  typeName: "seed:completed:order",
                  page: { limit: 2 },
                }),
              );
              yield* step(
                stateAdapter.listChains({
                  orderBy: "completedAt",
                  orderDirection: "desc",
                  status: "completed",
                  typeName: "seed:completed:order",
                  page: { limit: 20, cursor: page1.nextCursor! },
                }),
              );
            }),
          ),
      },
    ],
  },

  {
    name: "listChainJobs",
    cases: [
      {
        key: "listChainJobs/default",
        label: "default",
        run: () => (stateAdapter, sentinels) =>
          runInModeOf(
            stateAdapter,
            syncAsync(function* () {
              yield* step(
                stateAdapter.listChainJobs({
                  orderDirection: "asc",
                  chainId: sentinels.longChain.chainId,
                  page: { limit: 20 },
                }),
              );
            }),
          ),
      },
      {
        key: "listChainJobs/cursor",
        label: "cursor",
        run: () => (stateAdapter, sentinels) =>
          runInModeOf(
            stateAdapter,
            syncAsync(function* () {
              const page1 = yield* step(
                stateAdapter.listChainJobs({
                  orderDirection: "asc",
                  chainId: sentinels.longChain.chainId,
                  page: { limit: 2 },
                }),
              );
              yield* step(
                stateAdapter.listChainJobs({
                  orderDirection: "asc",
                  chainId: sentinels.longChain.chainId,
                  page: { limit: 20, cursor: page1.nextCursor! },
                }),
              );
            }),
          ),
      },
    ],
  },

  {
    name: "listBlockedJobs",
    cases: [
      {
        key: "listBlockedJobs/default",
        label: "default",
        run: () => (stateAdapter, sentinels) =>
          runInModeOf(
            stateAdapter,
            syncAsync(function* () {
              yield* step(
                stateAdapter.listBlockedJobs({
                  orderDirection: "desc",
                  chainId: sentinels.fanIn.blockerChainIds[0],
                  page: { limit: 20 },
                }),
              );
            }),
          ),
      },
      {
        key: "listBlockedJobs/cursor",
        label: "cursor",
        run: () => (stateAdapter, sentinels) =>
          runInModeOf(
            stateAdapter,
            syncAsync(function* () {
              const page1 = yield* step(
                stateAdapter.listBlockedJobs({
                  orderDirection: "desc",
                  chainId: sentinels.fanIn.blockerChainIds[0],
                  page: { limit: 2 },
                }),
              );
              yield* step(
                stateAdapter.listBlockedJobs({
                  orderDirection: "desc",
                  chainId: sentinels.fanIn.blockerChainIds[0],
                  page: { limit: 20, cursor: page1.nextCursor! },
                }),
              );
            }),
          ),
      },
    ],
  },

  {
    name: "listWorkers",
    cases: [
      {
        key: "listWorkers/default",
        label: "default",
        run: () => (stateAdapter) =>
          runInModeOf(
            stateAdapter,
            syncAsync(function* () {
              yield* step(stateAdapter.listWorkers({ orderDirection: "asc", page: { limit: 20 } }));
            }),
          ),
      },
      {
        key: "listWorkers/typeName",
        label: "+ typeName",
        run: () => (stateAdapter, sentinels) =>
          runInModeOf(
            stateAdapter,
            syncAsync(function* () {
              yield* step(
                stateAdapter.listWorkers({
                  typeName: sentinels.pending.typeNames[0],
                  orderDirection: "asc",
                  page: { limit: 20 },
                }),
              );
            }),
          ),
      },
      {
        key: "listWorkers/expired",
        label: "+ expired",
        run: () => (stateAdapter) =>
          runInModeOf(
            stateAdapter,
            syncAsync(function* () {
              yield* step(
                stateAdapter.listWorkers({
                  expired: true,
                  orderDirection: "asc",
                  page: { limit: 20 },
                }),
              );
            }),
          ),
      },
      {
        key: "listWorkers/cursor",
        label: "cursor",
        run: () => (stateAdapter) =>
          runInModeOf(
            stateAdapter,
            syncAsync(function* () {
              const page1 = yield* step(
                stateAdapter.listWorkers({
                  orderDirection: "asc",
                  page: { limit: 2 },
                }),
              );
              yield* step(
                stateAdapter.listWorkers({
                  orderDirection: "asc",
                  page: { limit: 20, cursor: page1.nextCursor! },
                }),
              );
            }),
          ),
      },
    ],
  },

  {
    name: "listWorkerJobs",
    cases: [
      {
        key: "listWorkerJobs/default",
        label: "default",
        run: () => (stateAdapter, sentinels) =>
          runInModeOf(
            stateAdapter,
            syncAsync(function* () {
              yield* step(
                stateAdapter.listWorkerJobs({
                  workerId: sentinels.workers.busyWorkerId,
                  orderDirection: "asc",
                  page: { limit: 20 },
                }),
              );
            }),
          ),
      },
      {
        key: "listWorkerJobs/cursor",
        label: "cursor",
        run: () => (stateAdapter, sentinels) =>
          runInModeOf(
            stateAdapter,
            syncAsync(function* () {
              const page1 = yield* step(
                stateAdapter.listWorkerJobs({
                  workerId: sentinels.workers.busyWorkerId,
                  orderDirection: "asc",
                  page: { limit: 2 },
                }),
              );
              yield* step(
                stateAdapter.listWorkerJobs({
                  workerId: sentinels.workers.busyWorkerId,
                  orderDirection: "asc",
                  page: { limit: 20, cursor: page1.nextCursor! },
                }),
              );
            }),
          ),
      },
    ],
  },
];

export const operationalCoverageGroups: IndexCoverageGroup[] = [
  {
    name: "getChains",
    cases: [
      {
        key: "getChains/default",
        label: "default",
        run: () => (stateAdapter, sentinels) =>
          runInModeOf(
            stateAdapter,
            syncAsync(function* () {
              yield* step(stateAdapter.getChains({ chainIds: [sentinels.longChain.chainId] }));
            }),
          ),
      },
      {
        key: "getChains/lock",
        label: "+ lock",
        run: () => (stateAdapter, sentinels) =>
          runInModeOf(
            stateAdapter,
            syncAsync(function* () {
              yield* step(
                stateAdapter.withTransaction((txCtx) =>
                  stateAdapter.getChains({
                    txCtx,
                    chainIds: [sentinels.longChain.chainId],
                    lock: "exclusive",
                  }),
                ),
              );
            }),
          ),
      },
      {
        key: "getChains/batch100",
        label: "batch of 100",
        run: () => (stateAdapter, sentinels) =>
          runInModeOf(
            stateAdapter,
            syncAsync(function* () {
              yield* step(
                stateAdapter.getChains({
                  chainIds: sentinels.fanIn.blockerChainIds.slice(0, BATCH_SIZE),
                }),
              );
            }),
          ),
      },
      {
        key: "getChains/lockBatch100",
        label: "+ lock, batch of 100",
        run: () => (stateAdapter, sentinels) =>
          runInModeOf(
            stateAdapter,
            syncAsync(function* () {
              yield* step(
                stateAdapter.withTransaction((txCtx) =>
                  stateAdapter.getChains({
                    txCtx,
                    chainIds: sentinels.fanIn.blockerChainIds.slice(0, BATCH_SIZE),
                    lock: "exclusive",
                  }),
                ),
              );
            }),
          ),
      },
    ],
  },

  {
    name: "getChainTails",
    cases: [
      {
        key: "getChainTails/default",
        label: "default",
        run: () => (stateAdapter, sentinels) =>
          runInModeOf(
            stateAdapter,
            syncAsync(function* () {
              yield* step(stateAdapter.getChainTails({ chainIds: [sentinels.longChain.chainId] }));
            }),
          ),
      },
      {
        key: "getChainTails/lock",
        label: "+ lock",
        run: () => (stateAdapter, sentinels) =>
          runInModeOf(
            stateAdapter,
            syncAsync(function* () {
              yield* step(
                stateAdapter.withTransaction((txCtx) =>
                  stateAdapter.getChainTails({
                    txCtx,
                    chainIds: [sentinels.longChain.chainId],
                    lock: "exclusive",
                  }),
                ),
              );
            }),
          ),
      },
      {
        key: "getChainTails/batch100",
        label: "batch of 100",
        run: () => (stateAdapter, sentinels) =>
          runInModeOf(
            stateAdapter,
            syncAsync(function* () {
              yield* step(
                stateAdapter.getChainTails({
                  chainIds: sentinels.fanIn.blockerChainIds.slice(0, BATCH_SIZE),
                }),
              );
            }),
          ),
      },
      {
        key: "getChainTails/lockBatch100",
        label: "+ lock, batch of 100",
        run: () => (stateAdapter, sentinels) =>
          runInModeOf(
            stateAdapter,
            syncAsync(function* () {
              yield* step(
                stateAdapter.withTransaction((txCtx) =>
                  stateAdapter.getChainTails({
                    txCtx,
                    chainIds: sentinels.fanIn.blockerChainIds.slice(0, BATCH_SIZE),
                    lock: "exclusive",
                  }),
                ),
              );
            }),
          ),
      },
    ],
  },

  {
    name: "getJobs",
    cases: [
      {
        key: "getJobs/default",
        label: "default",
        run: () => (stateAdapter, sentinels) =>
          runInModeOf(
            stateAdapter,
            syncAsync(function* () {
              yield* step(stateAdapter.getJobs({ jobIds: [sentinels.pending.jobId] }));
            }),
          ),
      },
      {
        key: "getJobs/lock",
        label: "+ lock",
        run: () => (stateAdapter, sentinels) =>
          runInModeOf(
            stateAdapter,
            syncAsync(function* () {
              yield* step(
                stateAdapter.withTransaction((txCtx) =>
                  stateAdapter.getJobs({
                    txCtx,
                    jobIds: [sentinels.pending.jobId],
                    lock: "exclusive",
                  }),
                ),
              );
            }),
          ),
      },
      {
        key: "getJobs/batch100",
        label: "batch of 100",
        run: () => (stateAdapter, sentinels) =>
          runInModeOf(
            stateAdapter,
            syncAsync(function* () {
              yield* step(
                stateAdapter.getJobs({
                  jobIds: sentinels.fanIn.blockerChainIds.slice(0, BATCH_SIZE),
                }),
              );
            }),
          ),
      },
      {
        key: "getJobs/lockBatch100",
        label: "+ lock, batch of 100",
        run: () => (stateAdapter, sentinels) =>
          runInModeOf(
            stateAdapter,
            syncAsync(function* () {
              yield* step(
                stateAdapter.withTransaction((txCtx) =>
                  stateAdapter.getJobs({
                    txCtx,
                    jobIds: sentinels.fanIn.blockerChainIds.slice(0, BATCH_SIZE),
                    lock: "exclusive",
                  }),
                ),
              );
            }),
          ),
      },
    ],
  },

  {
    name: "getWorkers",
    cases: [
      {
        key: "getWorkers/default",
        label: "default",
        run: () => (stateAdapter, sentinels) =>
          runInModeOf(
            stateAdapter,
            syncAsync(function* () {
              yield* step(stateAdapter.getWorkers({ workerIds: sentinels.workers.idleWorkerIds }));
            }),
          ),
      },
      {
        key: "getWorkers/lock",
        label: "+ lock",
        run: () => (stateAdapter, sentinels) =>
          runInModeOf(
            stateAdapter,
            syncAsync(function* () {
              yield* step(
                stateAdapter.withTransaction((txCtx) =>
                  stateAdapter.getWorkers({
                    txCtx,
                    workerIds: sentinels.workers.idleWorkerIds,
                    lock: "exclusive",
                  }),
                ),
              );
            }),
          ),
      },
      {
        key: "getWorkers/batch100",
        label: "batch of 100",
        run: () => (stateAdapter, sentinels) =>
          runInModeOf(
            stateAdapter,
            syncAsync(function* () {
              yield* step(
                stateAdapter.getWorkers({
                  workerIds: [
                    sentinels.workers.busyWorkerId,
                    ...sentinels.workers.idleWorkerIds,
                    ...Array.from(
                      { length: BATCH_SIZE - 1 - sentinels.workers.idleWorkerIds.length },
                      () => stateAdapter.config.generateWorkerId(),
                    ),
                  ],
                }),
              );
            }),
          ),
      },
      {
        key: "getWorkers/lockBatch100",
        label: "+ lock, batch of 100",
        run: () => (stateAdapter, sentinels) =>
          runInModeOf(
            stateAdapter,
            syncAsync(function* () {
              yield* step(
                stateAdapter.withTransaction((txCtx) =>
                  stateAdapter.getWorkers({
                    txCtx,
                    workerIds: [
                      sentinels.workers.busyWorkerId,
                      ...sentinels.workers.idleWorkerIds,
                      ...Array.from(
                        { length: BATCH_SIZE - 1 - sentinels.workers.idleWorkerIds.length },
                        () => stateAdapter.config.generateWorkerId(),
                      ),
                    ],
                    lock: "exclusive",
                  }),
                ),
              );
            }),
          ),
      },
    ],
  },

  {
    name: "createJobs",
    cases: [
      {
        key: "createJobs/default",
        label: "default",
        run: () => (stateAdapter) =>
          runInModeOf(
            stateAdapter,
            syncAsync(function* () {
              yield* step(
                stateAdapter.withTransaction((txCtx) =>
                  stateAdapter.createJobs({
                    txCtx,
                    jobs: [
                      {
                        id: stateAdapter.config.generateJobId(),
                        typeName: "idx:test",
                        input: {},
                        priority: 0,
                      },
                    ],
                  }),
                ),
              );
            }),
          ),
      },
      {
        key: "createJobs/deduplication",
        label: "+ deduplication",
        run: () => (stateAdapter) =>
          runInModeOf(
            stateAdapter,
            syncAsync(function* () {
              yield* step(
                stateAdapter.withTransaction((txCtx) =>
                  stateAdapter.createJobs({
                    txCtx,
                    jobs: [
                      {
                        id: stateAdapter.config.generateJobId(),
                        typeName: "idx:dedup",
                        input: {},
                        deduplication: { key: "idx-dedup-key", scope: "incomplete" },
                        priority: 0,
                      },
                    ],
                  }),
                ),
              );
            }),
          ),
      },
      {
        key: "createJobs/batch100",
        label: "batch of 100",
        run: () => (stateAdapter) =>
          runInModeOf(
            stateAdapter,
            syncAsync(function* () {
              yield* step(
                stateAdapter.withTransaction((txCtx) =>
                  stateAdapter.createJobs({
                    txCtx,
                    jobs: Array.from({ length: BATCH_SIZE }, () => ({
                      id: stateAdapter.config.generateJobId(),
                      typeName: "idx:test",
                      input: {},
                      priority: 0,
                    })),
                  }),
                ),
              );
            }),
          ),
      },
      {
        key: "createJobs/deduplicationBatch100",
        label: "+ deduplication, batch of 100",
        run: () => (stateAdapter) =>
          runInModeOf(
            stateAdapter,
            syncAsync(function* () {
              yield* step(
                stateAdapter.withTransaction((txCtx) =>
                  stateAdapter.createJobs({
                    txCtx,
                    jobs: Array.from({ length: BATCH_SIZE }, (_, index) => ({
                      id: stateAdapter.config.generateJobId(),
                      typeName: "idx:dedup",
                      input: {},
                      deduplication: {
                        key: `idx-dedup-key-${index}`,
                        scope: "incomplete" as const,
                      },
                      priority: 0,
                    })),
                  }),
                ),
              );
            }),
          ),
      },
    ],
  },

  {
    name: "lockIdentityKeys",
    cases: [
      {
        key: "lockIdentityKeys/default",
        label: "default",
        run: () => (stateAdapter) =>
          runInModeOf(
            stateAdapter,
            syncAsync(function* () {
              yield* step(
                stateAdapter.withTransaction((txCtx) =>
                  stateAdapter.lockIdentityKeys({ txCtx, identityKeys: ["idx-lock-key"] }),
                ),
              );
            }),
          ),
      },
      {
        key: "lockIdentityKeys/batch100",
        label: "batch of 100",
        run: () => (stateAdapter) =>
          runInModeOf(
            stateAdapter,
            syncAsync(function* () {
              yield* step(
                stateAdapter.withTransaction((txCtx) =>
                  stateAdapter.lockIdentityKeys({
                    txCtx,
                    identityKeys: Array.from(
                      { length: BATCH_SIZE },
                      (_, index) => `idx-lock-key-${String(index).padStart(3, "0")}`,
                    ),
                  }),
                ),
              );
            }),
          ),
      },
    ],
  },

  {
    name: "continueJobs",
    cases: [
      {
        key: "continueJobs/default",
        label: "default",
        run: (stateAdapter) =>
          runInModeOf(
            stateAdapter,
            syncAsync(function* () {
              const worker = yield* step(
                stateAdapter.startWorker({
                  workerId: stateAdapter.config.generateWorkerId(),
                  typeNames: ["seed:throwaway:pending"],
                  concurrency: 1,
                  leaseMs: 60_000,
                }),
              );
              const [acquired] = yield* step(
                stateAdapter.startJobAttempts({
                  batchLimits: { "seed:throwaway:pending": 1 },
                  workerId: worker.id,
                  workerToken: worker.token,
                  limit: 1,
                }),
              );
              if (!acquired) return () => {};
              return (stateAdapter: StateAdapter<any, any, any, Mode>) =>
                runInModeOf(
                  stateAdapter,
                  syncAsync(function* () {
                    yield* step(
                      stateAdapter.withTransaction((txCtx) =>
                        stateAdapter.continueJobs({
                          txCtx,
                          jobs: [
                            {
                              id: stateAdapter.config.generateJobId(),
                              typeName: "idx:cont",
                              input: {},
                              continueFromId: acquired.id,
                              attemptToken: acquired.attemptToken!,
                              workerId: acquired.attemptBy!,
                            },
                          ],
                        }),
                      ),
                    );
                  }),
                );
            }),
          ),
      },
      {
        key: "continueJobs/batch100",
        label: "batch of 100",
        run: (stateAdapter) =>
          runInModeOf(
            stateAdapter,
            syncAsync(function* () {
              yield* step(
                stateAdapter.withTransaction((txCtx) =>
                  stateAdapter.createJobs({
                    txCtx,
                    jobs: Array.from({ length: BATCH_SIZE }, () => ({
                      id: stateAdapter.config.generateJobId(),
                      typeName: "idx:batch:continue",
                      input: {},
                      priority: 0,
                    })),
                  }),
                ),
              );
              const worker = yield* step(
                stateAdapter.startWorker({
                  workerId: stateAdapter.config.generateWorkerId(),
                  typeNames: ["idx:batch:continue"],
                  concurrency: BATCH_SIZE,
                  leaseMs: 60_000,
                }),
              );
              const acquired = yield* step(
                stateAdapter.withTransaction((txCtx) =>
                  stateAdapter.startJobAttempts({
                    txCtx,
                    batchLimits: { "idx:batch:continue": 1 },
                    workerId: worker.id,
                    workerToken: worker.token,
                    limit: BATCH_SIZE,
                  }),
                ),
              );
              return (stateAdapter: StateAdapter<any, any, any, Mode>) =>
                runInModeOf(
                  stateAdapter,
                  syncAsync(function* () {
                    yield* step(
                      stateAdapter.withTransaction((txCtx) =>
                        stateAdapter.continueJobs({
                          txCtx,
                          jobs: acquired.map((job) => ({
                            id: stateAdapter.config.generateJobId(),
                            typeName: "idx:cont",
                            input: {},
                            continueFromId: job.id,
                            attemptToken: job.attemptToken!,
                            workerId: job.attemptBy!,
                          })),
                        }),
                      ),
                    );
                  }),
                );
            }),
          ),
      },
    ],
  },

  {
    name: "addJobsBlockers",
    cases: [
      {
        key: "addJobsBlockers/default",
        label: "default",
        run: (stateAdapter, sentinels) =>
          runInModeOf(
            stateAdapter,
            syncAsync(function* () {
              const [stateChain] = yield* step(
                stateAdapter.withTransaction((txCtx) =>
                  stateAdapter.createJobs({
                    txCtx,
                    jobs: [
                      {
                        id: stateAdapter.config.generateJobId(),
                        typeName: "idx:blocker-target",
                        input: {},
                        priority: 0,
                      },
                    ],
                  }),
                ),
              );
              return (stateAdapter: StateAdapter<any, any, any, Mode>) =>
                runInModeOf(
                  stateAdapter,
                  syncAsync(function* () {
                    yield* step(
                      stateAdapter.withTransaction((txCtx) =>
                        stateAdapter.addJobsBlockers({
                          txCtx,
                          jobBlockers: [
                            {
                              jobId: stateChain.head.id,
                              blockedByChainIds: [sentinels.longChain.chainId],
                            },
                          ],
                        }),
                      ),
                    );
                  }),
                );
            }),
          ),
      },
      {
        key: "addJobsBlockers/batch100",
        label: "batch of 100",
        run: (stateAdapter, sentinels) =>
          runInModeOf(
            stateAdapter,
            syncAsync(function* () {
              const stateChains = yield* step(
                stateAdapter.withTransaction((txCtx) =>
                  stateAdapter.createJobs({
                    txCtx,
                    jobs: Array.from({ length: BATCH_SIZE }, () => ({
                      id: stateAdapter.config.generateJobId(),
                      typeName: "idx:blocker-target",
                      input: {},
                      priority: 0,
                    })),
                  }),
                ),
              );
              return (stateAdapter: StateAdapter<any, any, any, Mode>) =>
                runInModeOf(
                  stateAdapter,
                  syncAsync(function* () {
                    yield* step(
                      stateAdapter.withTransaction((txCtx) =>
                        stateAdapter.addJobsBlockers({
                          txCtx,
                          jobBlockers: stateChains.map((stateChain) => ({
                            jobId: stateChain.head.id,
                            blockedByChainIds: [sentinels.longChain.chainId],
                          })),
                        }),
                      ),
                    );
                  }),
                );
            }),
          ),
      },
    ],
  },

  {
    name: "getJobsBlockers",
    cases: [
      {
        key: "getJobsBlockers/default",
        label: "default",
        run: () => (stateAdapter, sentinels) =>
          runInModeOf(
            stateAdapter,
            syncAsync(function* () {
              yield* step(stateAdapter.getJobsBlockers({ jobIds: [sentinels.fanIn.blockedJobId] }));
            }),
          ),
      },
      {
        key: "getJobsBlockers/manyBlockers",
        label: "100 blockers",
        run: () => (stateAdapter, sentinels) =>
          runInModeOf(
            stateAdapter,
            syncAsync(function* () {
              yield* step(
                stateAdapter.getJobsBlockers({ jobIds: [sentinels.fanIn.manyBlockersJobId] }),
              );
            }),
          ),
      },
      {
        key: "getJobsBlockers/batch100",
        label: "batch of 100",
        run: () => (stateAdapter, sentinels) =>
          runInModeOf(
            stateAdapter,
            syncAsync(function* () {
              yield* step(
                stateAdapter.getJobsBlockers({
                  jobIds: sentinels.fanIn.blockedJobIds.slice(0, BATCH_SIZE),
                }),
              );
            }),
          ),
      },
    ],
  },

  {
    name: "blockJobs",
    cases: [
      {
        key: "blockJobs/default",
        label: "default",
        run: (stateAdapter) =>
          runInModeOf(
            stateAdapter,
            syncAsync(function* () {
              const worker = yield* step(
                stateAdapter.startWorker({
                  workerId: stateAdapter.config.generateWorkerId(),
                  typeNames: ["idx:block-target"],
                  concurrency: 1,
                  leaseMs: 60_000,
                }),
              );
              const dependentIds = yield* step(
                stateAdapter.withTransaction((txCtx) =>
                  runInModeOf(
                    stateAdapter,
                    syncAsync(function* () {
                      const [blocker] = yield* step(
                        stateAdapter.createJobs({
                          txCtx,
                          jobs: [
                            {
                              id: stateAdapter.config.generateJobId(),
                              typeName: "idx:blocker",
                              input: {},
                              priority: 0,
                            },
                          ],
                        }),
                      );
                      const dependents = yield* step(
                        stateAdapter.createJobs({
                          txCtx,
                          jobs: Array.from({ length: 1 }, () => ({
                            id: stateAdapter.config.generateJobId(),
                            typeName: "idx:block-target",
                            input: {},
                            priority: 0 as const,
                            schedule: { at: new Date(Date.now() + 60_000) },
                          })),
                        }),
                      );
                      yield* step(
                        stateAdapter.addJobsBlockers({
                          txCtx,
                          jobBlockers: dependents.map((dependent) => ({
                            jobId: dependent.head.id,
                            blockedByChainIds: [blocker.id],
                          })),
                        }),
                      );
                      return dependents.map((dependent) => dependent.head.id);
                    }),
                  ),
                ),
              );
              yield* step(
                stateAdapter.rescheduleJobs({
                  jobs: dependentIds.map((jobId) => ({ jobId, schedule: { afterMs: 0 } })),
                }),
              );
              const claimedJobs = yield* step(
                stateAdapter.startJobAttempts({
                  batchLimits: { "idx:block-target": 1 },
                  workerId: worker.id,
                  workerToken: worker.token,
                  limit: 1,
                }),
              );
              return (stateAdapter: StateAdapter<any, any, any, Mode>) =>
                runInModeOf(
                  stateAdapter,
                  syncAsync(function* () {
                    yield* step(
                      stateAdapter.withTransaction((txCtx) =>
                        stateAdapter.blockJobs({
                          txCtx,
                          jobs: claimedJobs.map((job) => ({
                            jobId: job.id,
                            attemptToken: job.attemptToken!,
                            workerId: worker.id,
                          })),
                        }),
                      ),
                    );
                  }),
                );
            }),
          ),
      },
      {
        key: "blockJobs/batch100",
        label: "100 claimed jobs",
        run: (stateAdapter) =>
          runInModeOf(
            stateAdapter,
            syncAsync(function* () {
              const worker = yield* step(
                stateAdapter.startWorker({
                  workerId: stateAdapter.config.generateWorkerId(),
                  typeNames: ["idx:block-batch-target"],
                  concurrency: BATCH_SIZE,
                  leaseMs: 60_000,
                }),
              );
              const dependentIds = yield* step(
                stateAdapter.withTransaction((txCtx) =>
                  runInModeOf(
                    stateAdapter,
                    syncAsync(function* () {
                      const [blocker] = yield* step(
                        stateAdapter.createJobs({
                          txCtx,
                          jobs: [
                            {
                              id: stateAdapter.config.generateJobId(),
                              typeName: "idx:blocker",
                              input: {},
                              priority: 0,
                            },
                          ],
                        }),
                      );
                      const dependents = yield* step(
                        stateAdapter.createJobs({
                          txCtx,
                          jobs: Array.from({ length: BATCH_SIZE }, () => ({
                            id: stateAdapter.config.generateJobId(),
                            typeName: "idx:block-batch-target",
                            input: {},
                            priority: 0 as const,
                            schedule: { at: new Date(Date.now() + 60_000) },
                          })),
                        }),
                      );
                      yield* step(
                        stateAdapter.addJobsBlockers({
                          txCtx,
                          jobBlockers: dependents.map((dependent) => ({
                            jobId: dependent.head.id,
                            blockedByChainIds: [blocker.id],
                          })),
                        }),
                      );
                      return dependents.map((dependent) => dependent.head.id);
                    }),
                  ),
                ),
              );
              yield* step(
                stateAdapter.rescheduleJobs({
                  jobs: dependentIds.map((jobId) => ({ jobId, schedule: { afterMs: 0 } })),
                }),
              );
              const claimedJobs = yield* step(
                stateAdapter.startJobAttempts({
                  batchLimits: { "idx:block-batch-target": BATCH_SIZE },
                  workerId: worker.id,
                  workerToken: worker.token,
                  limit: BATCH_SIZE,
                }),
              );
              return (stateAdapter: StateAdapter<any, any, any, Mode>) =>
                runInModeOf(
                  stateAdapter,
                  syncAsync(function* () {
                    yield* step(
                      stateAdapter.withTransaction((txCtx) =>
                        stateAdapter.blockJobs({
                          txCtx,
                          jobs: claimedJobs.map((job) => ({
                            jobId: job.id,
                            attemptToken: job.attemptToken!,
                            workerId: worker.id,
                          })),
                        }),
                      ),
                    );
                  }),
                );
            }),
          ),
      },
    ],
  },

  {
    name: "unblockJobs",
    cases: [
      {
        key: "unblockJobs/default",
        label: "default",
        run: (_stateAdapter, sentinels) => {
          const chainId = sentinels.throwaway.unblockerChainIds.shift();
          if (!chainId) return () => {};
          return (stateAdapter: StateAdapter<any, any, any, Mode>) =>
            runInModeOf(
              stateAdapter,
              syncAsync(function* () {
                yield* step(
                  stateAdapter.withTransaction((txCtx) =>
                    stateAdapter.unblockJobs({ txCtx, blockedByChainIds: [chainId] }),
                  ),
                );
              }),
            );
        },
      },
      {
        key: "unblockJobs/batch100",
        label: "100 dependents",
        run: (stateAdapter) =>
          runInModeOf(
            stateAdapter,
            syncAsync(function* () {
              const blockerChainId = yield* step(
                stateAdapter.withTransaction((txCtx) =>
                  runInModeOf(
                    stateAdapter,
                    syncAsync(function* () {
                      const [blocker] = yield* step(
                        stateAdapter.createJobs({
                          txCtx,
                          jobs: [
                            {
                              id: stateAdapter.config.generateJobId(),
                              typeName: "idx:unblocker",
                              input: {},
                              priority: 0,
                            },
                          ],
                        }),
                      );
                      const dependents = yield* step(
                        stateAdapter.createJobs({
                          txCtx,
                          jobs: Array.from({ length: BATCH_SIZE }, () => ({
                            id: stateAdapter.config.generateJobId(),
                            typeName: "idx:unblock-target",
                            input: {},
                            priority: 0,
                          })),
                        }),
                      );
                      yield* step(
                        stateAdapter.addJobsBlockers({
                          txCtx,
                          jobBlockers: dependents.map((dependent) => ({
                            jobId: dependent.head.id,
                            blockedByChainIds: [blocker.id],
                          })),
                        }),
                      );
                      yield* step(
                        stateAdapter.completeJobs({
                          txCtx,
                          jobs: [{ jobId: blocker.head.id, output: null }],
                        }),
                      );
                      return blocker.id;
                    }),
                  ),
                ),
              );
              return (stateAdapter: StateAdapter<any, any, any, Mode>) =>
                runInModeOf(
                  stateAdapter,
                  syncAsync(function* () {
                    yield* step(
                      stateAdapter.withTransaction((txCtx) =>
                        stateAdapter.unblockJobs({ txCtx, blockedByChainIds: [blockerChainId] }),
                      ),
                    );
                  }),
                );
            }),
          ),
      },
    ],
  },

  {
    name: "startWorker",
    cases: [
      {
        key: "startWorker/default",
        label: "default",
        run: () => (stateAdapter) =>
          runInModeOf(
            stateAdapter,
            syncAsync(function* () {
              yield* step(
                stateAdapter.startWorker({
                  workerId: stateAdapter.config.generateWorkerId(),
                  typeNames: [],
                  concurrency: 1,
                  leaseMs: 60_000,
                }),
              );
            }),
          ),
      },
      {
        key: "startWorker/batch100",
        label: "100 type names",
        run: () => (stateAdapter, sentinels) =>
          runInModeOf(
            stateAdapter,
            syncAsync(function* () {
              yield* step(
                stateAdapter.startWorker({
                  workerId: stateAdapter.config.generateWorkerId(),
                  typeNames: [
                    sentinels.throwaway.pendingTypeName,
                    ...Array.from({ length: BATCH_SIZE - 1 }, (_, index) => `idx:type:${index}`),
                  ],
                  concurrency: 1,
                  leaseMs: 60_000,
                }),
              );
            }),
          ),
      },
    ],
  },

  {
    name: "extendWorkerLease",
    cases: [
      {
        key: "extendWorkerLease/default",
        label: "default",
        run: (stateAdapter) =>
          runInModeOf(
            stateAdapter,
            syncAsync(function* () {
              const worker = yield* step(
                stateAdapter.startWorker({
                  workerId: stateAdapter.config.generateWorkerId(),
                  typeNames: [],
                  concurrency: 1,
                  leaseMs: 60_000,
                }),
              );
              return (stateAdapter: StateAdapter<any, any, any, Mode>) =>
                runInModeOf(
                  stateAdapter,
                  syncAsync(function* () {
                    yield* step(
                      stateAdapter.extendWorkerLease({
                        workerId: worker.id,
                        workerToken: worker.token,
                        leaseMs: 3_600_000,
                      }),
                    );
                  }),
                );
            }),
          ),
      },
    ],
  },

  {
    name: "stopWorker",
    cases: [
      {
        key: "stopWorker/default",
        label: "default",
        run: (stateAdapter) =>
          runInModeOf(
            stateAdapter,
            syncAsync(function* () {
              const worker = yield* step(
                stateAdapter.startWorker({
                  workerId: stateAdapter.config.generateWorkerId(),
                  typeNames: [],
                  concurrency: 1,
                  leaseMs: 60_000,
                }),
              );
              return (stateAdapter: StateAdapter<any, any, any, Mode>) =>
                runInModeOf(
                  stateAdapter,
                  syncAsync(function* () {
                    yield* step(
                      stateAdapter.stopWorker({
                        workerId: worker.id,
                        workerToken: worker.token,
                      }),
                    );
                  }),
                );
            }),
          ),
      },
    ],
  },

  {
    name: "startJobAttempts",
    cases: [
      {
        key: "startJobAttempts/default",
        label: "default",
        run: (stateAdapter) =>
          runInModeOf(
            stateAdapter,
            syncAsync(function* () {
              const worker = yield* step(
                stateAdapter.startWorker({
                  workerId: stateAdapter.config.generateWorkerId(),
                  typeNames: ["seed:throwaway:pending"],
                  concurrency: 1,
                  leaseMs: 60_000,
                }),
              );
              return (stateAdapter: StateAdapter<any, any, any, Mode>) =>
                runInModeOf(
                  stateAdapter,
                  syncAsync(function* () {
                    yield* step(
                      stateAdapter.startJobAttempts({
                        batchLimits: { "seed:throwaway:pending": 1 },
                        workerId: worker.id,
                        workerToken: worker.token,
                        limit: 1,
                      }),
                    );
                  }),
                );
            }),
          ),
      },
      {
        key: "startJobAttempts/limit100",
        label: "limit 100",
        run: (stateAdapter) =>
          runInModeOf(
            stateAdapter,
            syncAsync(function* () {
              yield* step(
                stateAdapter.withTransaction((txCtx) =>
                  stateAdapter.createJobs({
                    txCtx,
                    jobs: Array.from({ length: BATCH_SIZE }, () => ({
                      id: stateAdapter.config.generateJobId(),
                      typeName: "idx:batch:start",
                      input: {},
                      priority: 0,
                    })),
                  }),
                ),
              );
              const worker = yield* step(
                stateAdapter.startWorker({
                  workerId: stateAdapter.config.generateWorkerId(),
                  typeNames: ["idx:batch:start"],
                  concurrency: BATCH_SIZE,
                  leaseMs: 60_000,
                }),
              );
              return (stateAdapter: StateAdapter<any, any, any, Mode>) =>
                runInModeOf(
                  stateAdapter,
                  syncAsync(function* () {
                    yield* step(
                      stateAdapter.startJobAttempts({
                        batchLimits: { "idx:batch:start": 1 },
                        workerId: worker.id,
                        workerToken: worker.token,
                        limit: BATCH_SIZE,
                      }),
                    );
                  }),
                );
            }),
          ),
      },
      {
        key: "startJobAttempts/batchLimit10",
        label: "10 batches of 10",
        run: (stateAdapter) =>
          runInModeOf(
            stateAdapter,
            syncAsync(function* () {
              yield* step(
                stateAdapter.withTransaction((txCtx) =>
                  stateAdapter.createJobs({
                    txCtx,
                    jobs: Array.from({ length: BATCH_SIZE }, () => ({
                      id: stateAdapter.config.generateJobId(),
                      typeName: "idx:batch:start-batches",
                      input: {},
                      priority: 0,
                    })),
                  }),
                ),
              );
              const worker = yield* step(
                stateAdapter.startWorker({
                  workerId: stateAdapter.config.generateWorkerId(),
                  typeNames: ["idx:batch:start-batches"],
                  concurrency: 10,
                  leaseMs: 60_000,
                }),
              );
              return (stateAdapter: StateAdapter<any, any, any, Mode>) =>
                runInModeOf(
                  stateAdapter,
                  syncAsync(function* () {
                    yield* step(
                      stateAdapter.startJobAttempts({
                        batchLimits: { "idx:batch:start-batches": 10 },
                        workerId: worker.id,
                        workerToken: worker.token,
                        limit: 10,
                      }),
                    );
                  }),
                );
            }),
          ),
      },
      {
        key: "startJobAttempts/batch100",
        label: "100 type names",
        run: (stateAdapter, sentinels) =>
          runInModeOf(
            stateAdapter,
            syncAsync(function* () {
              const typeNames = [
                sentinels.throwaway.pendingTypeName,
                "seed:pending:order",
                "seed:pending:payment",
                "seed:pending:notify",
                ...Array.from({ length: BATCH_SIZE - 4 }, (_, index) => `idx:type:${index}`),
              ];
              const worker = yield* step(
                stateAdapter.startWorker({
                  workerId: stateAdapter.config.generateWorkerId(),
                  typeNames,
                  concurrency: 10,
                  leaseMs: 60_000,
                }),
              );
              return (stateAdapter: StateAdapter<any, any, any, Mode>) =>
                runInModeOf(
                  stateAdapter,
                  syncAsync(function* () {
                    try {
                      yield* step(
                        stateAdapter.withTransaction((txCtx) =>
                          runInModeOf(
                            stateAdapter,
                            syncAsync(function* () {
                              yield* step(
                                stateAdapter.startJobAttempts({
                                  txCtx,
                                  batchLimits: Object.fromEntries(
                                    typeNames.map((typeName) => [typeName, 1]),
                                  ),
                                  workerId: worker.id,
                                  workerToken: worker.token,
                                  limit: 10,
                                }),
                              );
                              throw rollback;
                            }),
                          ),
                        ),
                      );
                    } catch (error) {
                      if (error !== rollback) throw error;
                    }
                  }),
                );
            }),
          ),
      },
      {
        key: "startJobAttempts/priorities",
        label: "priorities",
        run: (stateAdapter) =>
          runInModeOf(
            stateAdapter,
            syncAsync(function* () {
              const typeNames = ["seed:pending:priority"];
              const worker = yield* step(
                stateAdapter.startWorker({
                  workerId: stateAdapter.config.generateWorkerId(),
                  typeNames,
                  concurrency: 1,
                  leaseMs: 60_000,
                }),
              );
              return (stateAdapter: StateAdapter<any, any, any, Mode>) =>
                runInModeOf(
                  stateAdapter,
                  syncAsync(function* () {
                    try {
                      yield* step(
                        stateAdapter.withTransaction((txCtx) =>
                          runInModeOf(
                            stateAdapter,
                            syncAsync(function* () {
                              yield* step(
                                stateAdapter.startJobAttempts({
                                  txCtx,
                                  batchLimits: Object.fromEntries(
                                    typeNames.map((typeName) => [typeName, 1]),
                                  ),
                                  workerId: worker.id,
                                  workerToken: worker.token,
                                  limit: 1,
                                }),
                              );
                              throw rollback;
                            }),
                          ),
                        ),
                      );
                    } catch (error) {
                      if (error !== rollback) throw error;
                    }
                  }),
                );
            }),
          ),
      },
      {
        key: "startJobAttempts/prioritiesLimit100",
        label: "priorities, limit 100",
        run: (stateAdapter) =>
          runInModeOf(
            stateAdapter,
            syncAsync(function* () {
              const typeNames = ["seed:pending:priority"];
              const worker = yield* step(
                stateAdapter.startWorker({
                  workerId: stateAdapter.config.generateWorkerId(),
                  typeNames,
                  concurrency: BATCH_SIZE,
                  leaseMs: 60_000,
                }),
              );
              return (stateAdapter: StateAdapter<any, any, any, Mode>) =>
                runInModeOf(
                  stateAdapter,
                  syncAsync(function* () {
                    try {
                      yield* step(
                        stateAdapter.withTransaction((txCtx) =>
                          runInModeOf(
                            stateAdapter,
                            syncAsync(function* () {
                              yield* step(
                                stateAdapter.startJobAttempts({
                                  txCtx,
                                  batchLimits: Object.fromEntries(
                                    typeNames.map((typeName) => [typeName, 1]),
                                  ),
                                  workerId: worker.id,
                                  workerToken: worker.token,
                                  limit: BATCH_SIZE,
                                }),
                              );
                              throw rollback;
                            }),
                          ),
                        ),
                      );
                    } catch (error) {
                      if (error !== rollback) throw error;
                    }
                  }),
                );
            }),
          ),
      },
      {
        key: "startJobAttempts/prioritiesBatchLimit10",
        label: "priorities, 10 batches of 10",
        run: (stateAdapter) =>
          runInModeOf(
            stateAdapter,
            syncAsync(function* () {
              const typeNames = ["seed:pending:priority"];
              const worker = yield* step(
                stateAdapter.startWorker({
                  workerId: stateAdapter.config.generateWorkerId(),
                  typeNames,
                  concurrency: 10,
                  leaseMs: 60_000,
                }),
              );
              return (stateAdapter: StateAdapter<any, any, any, Mode>) =>
                runInModeOf(
                  stateAdapter,
                  syncAsync(function* () {
                    try {
                      yield* step(
                        stateAdapter.withTransaction((txCtx) =>
                          runInModeOf(
                            stateAdapter,
                            syncAsync(function* () {
                              yield* step(
                                stateAdapter.startJobAttempts({
                                  txCtx,
                                  batchLimits: Object.fromEntries(
                                    typeNames.map((typeName) => [typeName, 10]),
                                  ),
                                  workerId: worker.id,
                                  workerToken: worker.token,
                                  limit: 10,
                                }),
                              );
                              throw rollback;
                            }),
                          ),
                        ),
                      );
                    } catch (error) {
                      if (error !== rollback) throw error;
                    }
                  }),
                );
            }),
          ),
      },
      {
        key: "startJobAttempts/prioritiesBatch100",
        label: "priorities, 100 type names",
        run: (stateAdapter) =>
          runInModeOf(
            stateAdapter,
            syncAsync(function* () {
              const typeNames = [
                "seed:pending:priority",
                "seed:pending:order",
                "seed:pending:payment",
                "seed:pending:notify",
                ...Array.from({ length: BATCH_SIZE - 4 }, (_, index) => `idx:type:${index}`),
              ];
              const worker = yield* step(
                stateAdapter.startWorker({
                  workerId: stateAdapter.config.generateWorkerId(),
                  typeNames,
                  concurrency: 10,
                  leaseMs: 60_000,
                }),
              );
              return (stateAdapter: StateAdapter<any, any, any, Mode>) =>
                runInModeOf(
                  stateAdapter,
                  syncAsync(function* () {
                    try {
                      yield* step(
                        stateAdapter.withTransaction((txCtx) =>
                          runInModeOf(
                            stateAdapter,
                            syncAsync(function* () {
                              yield* step(
                                stateAdapter.startJobAttempts({
                                  txCtx,
                                  batchLimits: Object.fromEntries(
                                    typeNames.map((typeName) => [typeName, 1]),
                                  ),
                                  workerId: worker.id,
                                  workerToken: worker.token,
                                  limit: 10,
                                }),
                              );
                              throw rollback;
                            }),
                          ),
                        ),
                      );
                    } catch (error) {
                      if (error !== rollback) throw error;
                    }
                  }),
                );
            }),
          ),
      },
    ],
  },

  {
    name: "completeJobs",
    cases: [
      {
        key: "completeJobs/default",
        label: "default",
        run: (stateAdapter) =>
          runInModeOf(
            stateAdapter,
            syncAsync(function* () {
              const worker = yield* step(
                stateAdapter.startWorker({
                  workerId: stateAdapter.config.generateWorkerId(),
                  typeNames: ["seed:throwaway:pending"],
                  concurrency: 1,
                  leaseMs: 60_000,
                }),
              );
              const [acquired] = yield* step(
                stateAdapter.startJobAttempts({
                  batchLimits: { "seed:throwaway:pending": 1 },
                  workerId: worker.id,
                  workerToken: worker.token,
                  limit: 1,
                }),
              );
              if (!acquired) return () => {};
              return (stateAdapter: StateAdapter<any, any, any, Mode>) =>
                runInModeOf(
                  stateAdapter,
                  syncAsync(function* () {
                    yield* step(
                      stateAdapter.withTransaction((txCtx) =>
                        stateAdapter.completeJobs({
                          txCtx,
                          jobs: [
                            {
                              jobId: acquired.id,
                              output: { ok: true },
                              attemptToken: acquired.attemptToken!,
                              workerId: acquired.attemptBy!,
                            },
                          ],
                        }),
                      ),
                    );
                  }),
                );
            }),
          ),
      },
      {
        key: "completeJobs/batch100",
        label: "batch of 100",
        run: (stateAdapter) =>
          runInModeOf(
            stateAdapter,
            syncAsync(function* () {
              yield* step(
                stateAdapter.withTransaction((txCtx) =>
                  stateAdapter.createJobs({
                    txCtx,
                    jobs: Array.from({ length: BATCH_SIZE }, () => ({
                      id: stateAdapter.config.generateJobId(),
                      typeName: "idx:batch:complete",
                      input: {},
                      priority: 0,
                    })),
                  }),
                ),
              );
              const worker = yield* step(
                stateAdapter.startWorker({
                  workerId: stateAdapter.config.generateWorkerId(),
                  typeNames: ["idx:batch:complete"],
                  concurrency: BATCH_SIZE,
                  leaseMs: 60_000,
                }),
              );
              const acquired = yield* step(
                stateAdapter.withTransaction((txCtx) =>
                  stateAdapter.startJobAttempts({
                    txCtx,
                    batchLimits: { "idx:batch:complete": 1 },
                    workerId: worker.id,
                    workerToken: worker.token,
                    limit: BATCH_SIZE,
                  }),
                ),
              );
              return (stateAdapter: StateAdapter<any, any, any, Mode>) =>
                runInModeOf(
                  stateAdapter,
                  syncAsync(function* () {
                    yield* step(
                      stateAdapter.withTransaction((txCtx) =>
                        stateAdapter.completeJobs({
                          txCtx,
                          jobs: acquired.map((job) => ({
                            jobId: job.id,
                            output: { ok: true },
                            attemptToken: job.attemptToken!,
                            workerId: job.attemptBy!,
                          })),
                        }),
                      ),
                    );
                  }),
                );
            }),
          ),
      },
    ],
  },

  {
    name: "getStartAttemptDelayMs",
    cases: [
      {
        key: "getStartAttemptDelayMs/default",
        label: "default",
        run: () => (stateAdapter) =>
          runInModeOf(
            stateAdapter,
            syncAsync(function* () {
              yield* step(
                stateAdapter.withTransaction((txCtx) =>
                  stateAdapter.getStartAttemptDelayMs({
                    txCtx,
                    typeNames: ["seed:throwaway:pending"],
                  }),
                ),
              );
            }),
          ),
      },
      {
        key: "getStartAttemptDelayMs/batch100",
        label: "100 type names",
        run: () => (stateAdapter, sentinels) =>
          runInModeOf(
            stateAdapter,
            syncAsync(function* () {
              yield* step(
                stateAdapter.withTransaction((txCtx) =>
                  stateAdapter.getStartAttemptDelayMs({
                    txCtx,
                    typeNames: [
                      sentinels.throwaway.pendingTypeName,
                      ...Array.from({ length: BATCH_SIZE - 1 }, (_, index) => `idx:type:${index}`),
                    ],
                  }),
                ),
              );
            }),
          ),
      },
    ],
  },

  {
    name: "rescheduleJobs",
    cases: [
      {
        key: "rescheduleJobs/default",
        label: "default",
        run: () => (stateAdapter, sentinels) =>
          runInModeOf(
            stateAdapter,
            syncAsync(function* () {
              yield* step(
                stateAdapter.rescheduleJobs({
                  jobs: [{ jobId: sentinels.pending.jobId, schedule: { afterMs: 1000 } }],
                }),
              );
            }),
          ),
      },
      {
        key: "rescheduleJobs/batch100",
        label: "batch of 100",
        run: (stateAdapter) =>
          runInModeOf(
            stateAdapter,
            syncAsync(function* () {
              yield* step(
                stateAdapter.withTransaction((txCtx) =>
                  stateAdapter.createJobs({
                    txCtx,
                    jobs: Array.from({ length: BATCH_SIZE }, () => ({
                      id: stateAdapter.config.generateJobId(),
                      typeName: "idx:batch:reschedule",
                      input: {},
                      priority: 0,
                    })),
                  }),
                ),
              );
              const worker = yield* step(
                stateAdapter.startWorker({
                  workerId: stateAdapter.config.generateWorkerId(),
                  typeNames: ["idx:batch:reschedule"],
                  concurrency: BATCH_SIZE,
                  leaseMs: 60_000,
                }),
              );
              const acquired = yield* step(
                stateAdapter.withTransaction((txCtx) =>
                  stateAdapter.startJobAttempts({
                    txCtx,
                    batchLimits: { "idx:batch:reschedule": 1 },
                    workerId: worker.id,
                    workerToken: worker.token,
                    limit: BATCH_SIZE,
                  }),
                ),
              );
              return (stateAdapter: StateAdapter<any, any, any, Mode>) =>
                runInModeOf(
                  stateAdapter,
                  syncAsync(function* () {
                    yield* step(
                      stateAdapter.withTransaction((txCtx) =>
                        stateAdapter.rescheduleJobs({
                          txCtx,
                          jobs: acquired.map((job) => ({
                            jobId: job.id,
                            schedule: { afterMs: 1000 },
                            attemptToken: job.attemptToken!,
                          })),
                        }),
                      ),
                    );
                  }),
                );
            }),
          ),
      },
    ],
  },

  {
    name: "setChainPriorities",
    cases: [
      {
        key: "setChainPriorities/default",
        label: "default",
        run: () => (stateAdapter, sentinels) =>
          runInModeOf(
            stateAdapter,
            syncAsync(function* () {
              try {
                yield* step(
                  stateAdapter.withTransaction((txCtx) =>
                    runInModeOf(
                      stateAdapter,
                      syncAsync(function* () {
                        yield* step(
                          stateAdapter.setChainPriorities({
                            txCtx,
                            chains: [{ chainId: sentinels.pending.jobId, priority: 3 }],
                          }),
                        );
                        throw rollback;
                      }),
                    ),
                  ),
                );
              } catch (error) {
                if (error !== rollback) throw error;
              }
            }),
          ),
      },
      {
        key: "setChainPriorities/batch100",
        label: "batch of 100",
        run: (stateAdapter) =>
          runInModeOf(
            stateAdapter,
            syncAsync(function* () {
              const chains = yield* step(
                stateAdapter.withTransaction((txCtx) =>
                  stateAdapter.createJobs({
                    txCtx,
                    jobs: Array.from({ length: BATCH_SIZE }, () => ({
                      id: stateAdapter.config.generateJobId(),
                      typeName: "idx:batch:set-priority",
                      input: {},
                      priority: 0,
                    })),
                  }),
                ),
              );
              return (stateAdapter: StateAdapter<any, any, any, Mode>) =>
                runInModeOf(
                  stateAdapter,
                  syncAsync(function* () {
                    try {
                      yield* step(
                        stateAdapter.withTransaction((txCtx) =>
                          runInModeOf(
                            stateAdapter,
                            syncAsync(function* () {
                              yield* step(
                                stateAdapter.setChainPriorities({
                                  txCtx,
                                  chains: chains.map((chain) => ({
                                    chainId: chain.id,
                                    priority: 3,
                                  })),
                                }),
                              );
                              throw rollback;
                            }),
                          ),
                        ),
                      );
                    } catch (error) {
                      if (error !== rollback) throw error;
                    }
                  }),
                );
            }),
          ),
      },
    ],
  },

  {
    name: "deleteChains",
    cases: [
      {
        key: "deleteChains/default",
        label: "default",
        run: (_stateAdapter, sentinels) => {
          const chainId = sentinels.throwaway.chainIds.shift();
          if (!chainId) return () => {};
          return (stateAdapter: StateAdapter<any, any, any, Mode>) =>
            runInModeOf(
              stateAdapter,
              syncAsync(function* () {
                yield* step(
                  stateAdapter.withTransaction((txCtx) =>
                    stateAdapter.deleteChains({ txCtx, chainIds: [chainId] }),
                  ),
                );
              }),
            );
        },
      },
      {
        key: "deleteChains/multiJob",
        label: "multi-job chain",
        run: (stateAdapter) =>
          runInModeOf(
            stateAdapter,
            syncAsync(function* () {
              const chainId = yield* step(
                stateAdapter.withTransaction((txCtx) =>
                  runInModeOf(
                    stateAdapter,
                    syncAsync(function* () {
                      const [chain] = yield* step(
                        stateAdapter.createJobs({
                          txCtx,
                          jobs: [
                            {
                              id: stateAdapter.config.generateJobId(),
                              typeName: "idx:delete-multi",
                              input: {},
                              priority: 0,
                            },
                          ],
                        }),
                      );
                      yield* step(
                        stateAdapter.continueJobs({
                          txCtx,
                          jobs: [
                            {
                              id: stateAdapter.config.generateJobId(),
                              typeName: "idx:delete-multi:step",
                              input: {},
                              continueFromId: chain.id,
                            },
                          ],
                        }),
                      );
                      return chain.id;
                    }),
                  ),
                ),
              );
              return (stateAdapter: StateAdapter<any, any, any, Mode>) =>
                runInModeOf(
                  stateAdapter,
                  syncAsync(function* () {
                    yield* step(
                      stateAdapter.withTransaction((txCtx) =>
                        stateAdapter.deleteChains({ txCtx, chainIds: [chainId] }),
                      ),
                    );
                  }),
                );
            }),
          ),
      },
      {
        key: "deleteChains/identityKey",
        label: "+ identity key",
        run: (stateAdapter) =>
          runInModeOf(
            stateAdapter,
            syncAsync(function* () {
              const [chain] = yield* step(
                stateAdapter.withTransaction((txCtx) =>
                  stateAdapter.createJobs({
                    txCtx,
                    jobs: [
                      {
                        id: stateAdapter.config.generateJobId(),
                        typeName: "idx:delete-identity",
                        input: {},
                        deduplication: { key: "idx-delete-dedup-key", scope: "incomplete" },
                        priority: 0,
                      },
                    ],
                  }),
                ),
              );
              return (stateAdapter: StateAdapter<any, any, any, Mode>) =>
                runInModeOf(
                  stateAdapter,
                  syncAsync(function* () {
                    yield* step(
                      stateAdapter.withTransaction((txCtx) =>
                        stateAdapter.deleteChains({ txCtx, chainIds: [chain.id] }),
                      ),
                    );
                  }),
                );
            }),
          ),
      },
      {
        key: "deleteChains/batch100",
        label: "batch of 100",
        run: (stateAdapter) =>
          runInModeOf(
            stateAdapter,
            syncAsync(function* () {
              const chains = yield* step(
                stateAdapter.withTransaction((txCtx) =>
                  stateAdapter.createJobs({
                    txCtx,
                    jobs: Array.from({ length: BATCH_SIZE }, () => ({
                      id: stateAdapter.config.generateJobId(),
                      typeName: "idx:batch:delete",
                      input: {},
                      priority: 0,
                    })),
                  }),
                ),
              );
              const chainIds = chains.map((chain) => chain.id);
              return (stateAdapter: StateAdapter<any, any, any, Mode>) =>
                runInModeOf(
                  stateAdapter,
                  syncAsync(function* () {
                    yield* step(
                      stateAdapter.withTransaction((txCtx) =>
                        stateAdapter.deleteChains({ txCtx, chainIds }),
                      ),
                    );
                  }),
                );
            }),
          ),
      },
    ],
  },
];

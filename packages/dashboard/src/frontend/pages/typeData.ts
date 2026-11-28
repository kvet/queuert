import { type AnyStatus, CHAIN_STATUSES, JOB_STATUSES } from "@queuert/ui/lib";

import { serverFns } from "../api.ts";
import type { CappedCount } from "../domain/counts.ts";
import { type TypeWorkers, isStrandedType } from "../domain/workers.ts";

const COUNT_CHUNK = 50;

export type TypeHealth = "failing" | "overdue";

export type TypeEntry<TStatus extends string> = {
  typeName: string;
  counts: { status: TStatus; count: CappedCount }[];
  health: { health: TypeHealth; count: CappedCount }[];
  due?: { count: CappedCount; oldestAgeMs: number | null };
  workers?: TypeWorkers;
};

const chunked = async <T>(
  names: string[],
  count: (chunk: string[]) => Promise<T[]>,
): Promise<T[]> => {
  const results: T[] = [];
  for (let start = 0; start < names.length; start += COUNT_CHUNK) {
    results.push(...(await count(names.slice(start, start + COUNT_CHUNK))));
  }
  return results;
};

export const toStatusCounts = <TStatus extends string>(
  statuses: TStatus[],
  entry: Record<TStatus, CappedCount>,
): { status: TStatus; count: CappedCount }[] =>
  statuses.map((status) => ({ status, count: entry[status] }));

export const loadChainTypes = async (signal: AbortSignal): Promise<TypeEntry<AnyStatus>[]> => {
  const names = await serverFns.getChainTypeNames({ signal });
  const counts = await chunked(names, async (chunk) =>
    serverFns.countChains({ data: { typeNames: chunk }, signal }),
  );
  return counts.map((entry) => ({
    typeName: entry.typeName,
    counts: toStatusCounts(CHAIN_STATUSES, entry),
    health: entry.overdue === null ? [] : [{ health: "overdue" as const, count: entry.overdue }],
  }));
};

export const loadJobTypes = async (signal: AbortSignal): Promise<TypeEntry<AnyStatus>[]> => {
  const names = await serverFns.getJobTypeNames({ signal });
  const counts = await chunked(names, async (chunk) =>
    serverFns.countJobs({ data: { typeNames: chunk }, signal }),
  );
  return counts.map((entry) => ({
    typeName: entry.typeName,
    counts: toStatusCounts(JOB_STATUSES, entry),
    health: entry.failing === null ? [] : [{ health: "failing" as const, count: entry.failing }],
    due: { count: entry.due, oldestAgeMs: entry.oldestDueAgeMs },
    workers: {
      ...entry.workers,
      stranded: isStrandedType({ due: entry.due, liveWorkerCount: entry.workers.live }),
    },
  }));
};

export const countOf = <TStatus extends string>(
  entry: TypeEntry<TStatus>,
  statuses: readonly TStatus[],
): number =>
  entry.counts
    .filter((statusCount) => statuses.includes(statusCount.status))
    .reduce((sum, statusCount) => sum + statusCount.count.count, 0);

export const needsAttention = <TStatus extends string>(entry: TypeEntry<TStatus>): boolean =>
  entry.workers?.stranded === true ||
  entry.health.some((healthCount) => healthCount.count.count > 0);

export const narrowToStatuses = <TStatus extends string>(
  entries: TypeEntry<TStatus>[],
  statuses: readonly TStatus[],
): TypeEntry<TStatus>[] =>
  entries
    .map((entry) => ({
      ...entry,
      counts: entry.counts.filter((statusCount) => statuses.includes(statusCount.status)),
    }))
    .filter((entry) => entry.counts.some((statusCount) => statusCount.count.count > 0));

export const narrowToHealth = <TStatus extends string>(
  entries: TypeEntry<TStatus>[],
  health: TypeHealth | "no-live-workers",
): TypeEntry<TStatus>[] =>
  entries.filter((entry) =>
    health === "no-live-workers"
      ? entry.workers?.stranded === true
      : entry.health.some(
          (healthCount) => healthCount.health === health && healthCount.count.count > 0,
        ),
  );

export const typeListHref = (
  base: "/chains" | "/jobs",
  typeName: string,
  filter?: { status?: string; health?: TypeHealth },
): string =>
  `${base}?typeName=${encodeURIComponent(typeName)}${filter?.status ? `&status=${filter.status}` : ""}${filter?.health ? `&health=${filter.health}` : ""}`;

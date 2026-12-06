import { type AnyStatus, CHAIN_STATUSES, JOB_STATUSES } from "@queuert/ui/lib";
import type { JobTypeDescription, JobTypesDescription } from "queuert";

import { serverFns } from "../api.ts";
import { type CappedCount, sumCounts } from "../domain/counts.ts";
import { isNotInRegistry } from "../domain/registryGraph.ts";
import { type TypeWorkers, isStrandedType } from "../domain/workers.ts";

const COUNT_CHUNK = 50;

export type TypeHealth = "failing" | "overdue";

export type TypeEntry<TStatus extends string> = {
  typeName: string;
  notInRegistry?: boolean;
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

const ZERO: CappedCount = { count: 0, hasMore: false };

export const registryNames = (
  registry: JobTypesDescription | undefined,
  stored: readonly string[],
  only: (description: JobTypeDescription) => boolean,
  includeUndescribed: boolean,
) => {
  if (registry === undefined) return { idle: [], notInRegistry: () => false };
  const registered = new Set([
    ...registry.jobTypes.map((description) => description.typeName),
    ...registry.undescribedTypeNames,
  ]);
  const storedSet = new Set(stored);
  return {
    idle: [
      ...registry.jobTypes.filter(only).map((description) => description.typeName),
      ...(includeUndescribed ? registry.undescribedTypeNames : []),
    ].filter((typeName) => !storedSet.has(typeName)),
    notInRegistry: (typeName: string) =>
      isNotInRegistry(
        { registered, hasTypeScriptOnlySlices: registry.hasTypeScriptOnlySlices },
        typeName,
      ),
  };
};

export const loadChainTypes = async (
  signal: AbortSignal,
  registry: JobTypesDescription | undefined,
): Promise<TypeEntry<AnyStatus>[]> => {
  const names = await serverFns.getChainTypeNames({ signal });
  const counts = await chunked(names, async (chunk) =>
    serverFns.countChains({ data: { typeNames: chunk }, signal }),
  );
  const { idle, notInRegistry } = registryNames(
    registry,
    names,
    (description) => description.entry,
    false,
  );
  return [
    ...counts.map((entry) => ({
      typeName: entry.typeName,
      notInRegistry: notInRegistry(entry.typeName),
      counts: toStatusCounts(CHAIN_STATUSES, entry),
      health: entry.overdue === null ? [] : [{ health: "overdue" as const, count: entry.overdue }],
    })),
    ...idle.map((typeName) => ({
      typeName,
      notInRegistry: false,
      counts: CHAIN_STATUSES.map((status) => ({ status, count: ZERO })),
      health: [],
    })),
  ];
};

export const loadJobTypes = async (
  signal: AbortSignal,
  registry: JobTypesDescription | undefined,
): Promise<TypeEntry<AnyStatus>[]> => {
  const names = await serverFns.getJobTypeNames({ signal });
  const { idle, notInRegistry } = registryNames(registry, names, () => true, true);
  const counts = await chunked([...names, ...idle], async (chunk) =>
    serverFns.countJobs({ data: { typeNames: chunk }, signal }),
  );
  return counts.map((entry) => ({
    typeName: entry.typeName,
    notInRegistry: notInRegistry(entry.typeName),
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

export type TypesSummary<TStatus extends string> = {
  typeCount: number;
  total: CappedCount;
  byStatus: { status: TStatus; count: CappedCount; types: number }[];
  health: Record<TypeHealth, { present: boolean; types: number; count: CappedCount }>;
  strandedTypes: number;
  due: CappedCount;
  oldestDueAgeMs: number;
};

export const summarizeTypes = <TStatus extends string>(
  entries: TypeEntry<TStatus>[],
  statuses: readonly TStatus[],
): TypesSummary<TStatus> => {
  const byStatus = statuses.map((status) => {
    const counts = entries.flatMap((entry) =>
      entry.counts.filter((statusCount) => statusCount.status === status),
    );
    return {
      status,
      count: sumCounts(counts.map((statusCount) => statusCount.count)),
      types: counts.filter((statusCount) => statusCount.count.count > 0).length,
    };
  });
  const healthOf = (health: TypeHealth) => {
    const counts = entries.flatMap((entry) =>
      entry.health.filter((healthCount) => healthCount.health === health),
    );
    const affected = counts.filter((healthCount) => healthCount.count.count > 0);
    return {
      present: counts.length > 0,
      types: affected.length,
      count: sumCounts(affected.map((healthCount) => healthCount.count)),
    };
  };
  return {
    typeCount: entries.length,
    total: sumCounts(byStatus.map((statusTotal) => statusTotal.count)),
    byStatus,
    health: { failing: healthOf("failing"), overdue: healthOf("overdue") },
    strandedTypes: entries.filter((entry) => entry.workers?.stranded === true).length,
    due: sumCounts(entries.flatMap((entry) => (entry.due ? [entry.due.count] : []))),
    oldestDueAgeMs: Math.max(0, ...entries.map((entry) => entry.due?.oldestAgeMs ?? 0)),
  };
};

import { Box, Chip, ClockIcon, StatusDot, WarningIcon } from "@queuert/ui/components";
import { type AnyStatus, CHAIN_STATUSES, JOB_STATUSES, statusClasses } from "@queuert/ui/lib";
import type { JSX } from "@solidjs/web";
import { useQuery } from "@tanstack/solid-query";
import { For, Show, createMemo } from "solid-js";

import { appHref } from "../base.ts";
import { type CappedCount, formatSum, sumCounts } from "../domain/counts.ts";
import { formatDuration } from "../domain/duration.ts";
import { TypeRow } from "../rows/TypeRow.tsx";
import { chainTypesQuery, jobTypesQuery, workerCountsQuery } from "../state/queries.ts";
import { EmptyState, QueryBoundary, SkeletonCard, linkClass } from "../ui/kit.tsx";
import {
  type TypeEntry,
  type TypeHealth,
  countOf,
  needsAttention,
  typeListHref,
} from "./typeData.ts";
import { type TypeKind, chainKind, jobKind } from "./Types.tsx";

const TOP = 5;

const statusSum = (entries: TypeEntry<AnyStatus>[], status: AnyStatus): CappedCount =>
  sumCounts(
    entries.flatMap((entry) =>
      entry.counts
        .filter((statusCount) => statusCount.status === status)
        .map((statusCount) => statusCount.count),
    ),
  );

const StatusBreakdown = (props: {
  label: string;
  href: string;
  statuses: AnyStatus[];
  entries: TypeEntry<AnyStatus>[];
  signals?: JSX.Element;
}) => {
  const totals = () =>
    props.statuses.map((status) => ({ status, count: statusSum(props.entries, status) }));
  const total = () => sumCounts(totals().map((statusTotal) => statusTotal.count));

  return (
    <div class="grid grid-cols-1 gap-x-6 gap-y-2 px-4 py-3 sm:grid-cols-[8rem_minmax(0,1fr)] sm:items-center">
      <a href={appHref(props.href)} class="flex items-baseline gap-2 hover:underline">
        <span class="font-mono text-xs font-semibold tracking-wider text-fg-muted uppercase">
          {props.label}
        </span>
        <span class="font-semibold tabular-nums">{formatSum(total())}</span>
      </a>
      <div class="flex min-w-0 flex-col gap-2">
        <div class="flex h-2 gap-px overflow-hidden bg-surface-2" aria-hidden="true">
          <For each={totals()}>
            {(statusTotal) => (
              <Show when={statusTotal.count.count > 0}>
                <span
                  class={["min-w-0.5", statusClasses[statusTotal.status].dot]}
                  style={{ "flex-grow": statusTotal.count.count, "flex-basis": "0" }}
                />
              </Show>
            )}
          </For>
        </div>
        <ul class="flex flex-wrap gap-x-5 gap-y-1 text-xs text-fg-muted">
          <For each={totals()}>
            {(statusTotal) => (
              <li class="inline-flex items-center gap-1.5">
                <StatusDot status={statusTotal.status} />
                {statusTotal.status}
                <span class="font-semibold text-fg tabular-nums">
                  {formatSum(statusTotal.count)}
                </span>
              </li>
            )}
          </For>
        </ul>
        <Show when={props.signals}>
          <div class="flex flex-wrap gap-1.5 empty:hidden">{props.signals}</div>
        </Show>
      </div>
    </div>
  );
};

const typesLabel = (count: number) => (count === 1 ? "1 type" : `${count} types`);

const HealthSignal = (props: {
  health: TypeHealth;
  href: string;
  entries: TypeEntry<AnyStatus>[];
}) => {
  const affected = () =>
    props.entries.flatMap((entry) =>
      entry.health.filter(
        (healthCount) => healthCount.health === props.health && healthCount.count.count > 0,
      ),
    );
  return (
    <Show when={affected().length > 0}>
      <Chip
        href={appHref(props.href)}
        tone={props.health === "failing" ? "danger" : "caution"}
        class="tabular-nums"
      >
        {props.health === "failing" ? (
          <WarningIcon size={12} class="shrink-0 text-error-dot" />
        ) : (
          <ClockIcon size={12} class="shrink-0 text-status-pending-dot" />
        )}
        <span class="font-medium">
          {formatSum(sumCounts(affected().map((healthCount) => healthCount.count)))}
        </span>
        {props.health} · {typesLabel(affected().length)}
      </Chip>
    </Show>
  );
};

const JobSignals = (props: { entries: TypeEntry<AnyStatus>[] }) => {
  const due = () =>
    sumCounts(props.entries.flatMap((entry) => (entry.due ? [entry.due.count] : [])));
  const oldestAgeMs = () =>
    Math.max(0, ...props.entries.map((entry) => entry.due?.oldestAgeMs ?? 0));
  const strandedCount = () => props.entries.filter((entry) => entry.workers?.stranded).length;
  return (
    <>
      <Show when={due().count > 0}>
        <Chip href={appHref("/jobs/types?status=pending")} class="tabular-nums hover:text-fg">
          <ClockIcon size={12} class="shrink-0" />
          <span class="font-medium text-fg">{formatSum(due())}</span>
          due
          <Show when={oldestAgeMs() > 0}>
            <span>· oldest {formatDuration(oldestAgeMs())}</span>
          </Show>
        </Chip>
      </Show>
      <HealthSignal health="failing" href="/jobs/types?health=failing" entries={props.entries} />
      <Show when={strandedCount() > 0}>
        <Chip
          href={appHref("/jobs/types?health=no-live-workers")}
          tone="danger"
          class="tabular-nums"
        >
          <WarningIcon size={12} class="shrink-0 text-error-dot" />
          no live workers · {typesLabel(strandedCount())}
        </Chip>
      </Show>
    </>
  );
};

const orList = new Intl.ListFormat("en", { type: "disjunction" });

const TopTypes = (props: {
  kind: TypeKind;
  statuses: AnyStatus[];
  entries: TypeEntry<AnyStatus>[];
}) => {
  const busiest = createMemo(() => {
    const statuses = props.statuses;
    return props.entries
      .filter((entry) => countOf(entry, statuses) > 0)
      .sort(
        (a, b) =>
          Number(needsAttention(b)) - Number(needsAttention(a)) ||
          countOf(b, statuses) - countOf(a, statuses) ||
          a.typeName.localeCompare(b.typeName),
      );
  });

  return (
    <Box
      title={props.kind.title}
      bodyClass=""
      actions={
        <Show when={props.entries.length > 0}>
          <a href={appHref(`${props.kind.base}/types`)} class={linkClass}>
            All {props.entries.length} →
          </a>
        </Show>
      }
    >
      <Show
        when={busiest().length > 0}
        fallback={
          <p class="px-4 py-6 text-sm text-fg-muted">
            No {orList.format(props.statuses)} {props.kind.noun}s
          </p>
        }
      >
        <ul class="divide-y divide-border">
          <For each={busiest().slice(0, TOP)}>
            {(entry) => (
              <TypeRow
                typeName={entry.typeName}
                counts={entry.counts}
                health={entry.health}
                due={entry.due}
                href={(filter) => typeListHref(props.kind.base, entry.typeName, filter)}
                workers={entry.workers}
              />
            )}
          </For>
        </ul>
      </Show>
    </Box>
  );
};

const WorkerBreakdown = (props: {
  counts: { live: number; expired: number; capacity: number; runningJobs: number };
}) => (
  <div class="grid grid-cols-1 gap-x-6 gap-y-2 px-4 py-3 sm:grid-cols-[8rem_minmax(0,1fr)] sm:items-center">
    <a href={appHref("/workers")} class="flex items-baseline gap-2 hover:underline">
      <span class="font-mono text-xs font-semibold tracking-wider text-fg-muted uppercase">
        Workers
      </span>
      <span class="font-semibold tabular-nums">
        {(props.counts.live + props.counts.expired).toLocaleString()}
      </span>
    </a>
    <div class="flex min-w-0 flex-col gap-2">
      <Show when={props.counts.capacity > 0}>
        <div class="flex h-2 overflow-hidden bg-surface-2" aria-hidden="true">
          <span
            class={statusClasses.running.dot}
            style={{
              width: `${Math.min(100, (props.counts.runningJobs / props.counts.capacity) * 100)}%`,
            }}
          />
        </div>
      </Show>
      <ul class="flex flex-wrap gap-x-5 gap-y-1 text-xs text-fg-muted">
        <li class="inline-flex items-center gap-1.5">
          live
          <span class="font-semibold text-fg tabular-nums">
            {props.counts.live.toLocaleString()}
          </span>
        </li>
        <li class="inline-flex items-center gap-1.5">
          expired
          <span class="font-semibold text-fg tabular-nums">
            {props.counts.expired.toLocaleString()}
          </span>
        </li>
        <Show when={props.counts.capacity > 0}>
          <li class="inline-flex items-center gap-1.5">
            busy
            <span class="font-semibold text-fg tabular-nums">
              {props.counts.runningJobs.toLocaleString()} / {props.counts.capacity.toLocaleString()}
            </span>
            ({Math.round((props.counts.runningJobs / props.counts.capacity) * 100)}%)
          </li>
        </Show>
      </ul>
      <Show when={props.counts.expired > 0}>
        <div class="flex flex-wrap gap-1.5">
          <Chip href={appHref("/workers")} tone="danger" class="tabular-nums">
            <WarningIcon size={12} class="shrink-0 text-error-dot" />
            {props.counts.expired === 1
              ? "1 worker lost its lease"
              : `${props.counts.expired.toLocaleString()} workers lost their lease`}
          </Chip>
        </div>
      </Show>
    </div>
  </div>
);

export const Overview = () => {
  const chains = useQuery(() => chainTypesQuery());
  const jobs = useQuery(() => jobTypesQuery());
  const workerCounts = useQuery(() => workerCountsQuery());

  return (
    <div>
      <QueryBoundary thing="the dashboard" fallback={<SkeletonCard />}>
        <Show
          when={
            chains.data.length > 0 ||
            jobs.data.length > 0 ||
            workerCounts.data.live > 0 ||
            workerCounts.data.expired > 0
          }
          fallback={
            <EmptyState title="Nothing here yet. Chains appear once your app creates them.">
              <a
                href="https://kvet.github.io/queuert/"
                target="_blank"
                rel="noopener"
                class={linkClass}
              >
                Read the docs
              </a>
            </EmptyState>
          }
        >
          <Box title="Status" class="mb-6" bodyClass="divide-y divide-border">
            <StatusBreakdown
              label="Chains"
              href="/chains/types"
              statuses={CHAIN_STATUSES}
              entries={chains.data}
              signals={
                <HealthSignal
                  health="overdue"
                  href="/chains/types?health=overdue"
                  entries={chains.data}
                />
              }
            />
            <StatusBreakdown
              label="Jobs"
              href="/jobs/types"
              statuses={JOB_STATUSES}
              entries={jobs.data}
              signals={<JobSignals entries={jobs.data} />}
            />
            <WorkerBreakdown counts={workerCounts.data} />
          </Box>
          <div class="grid gap-6 lg:grid-cols-2">
            <TopTypes kind={chainKind} statuses={["running"]} entries={chains.data} />
            <TopTypes
              kind={jobKind}
              statuses={["blocked", "pending", "running"]}
              entries={jobs.data}
            />
          </div>
        </Show>
      </QueryBoundary>
    </div>
  );
};

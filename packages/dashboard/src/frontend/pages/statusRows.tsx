import { Box, Chip, ClockIcon, StatusDot, WarningIcon } from "@queuert/ui/components";
import { type AnyStatus, statusClasses } from "@queuert/ui/lib";
import type { JSX } from "@solidjs/web";
import { For, Show } from "solid-js";

import { appHref } from "../base.ts";
import { formatSum } from "../domain/counts.ts";
import { formatDuration } from "../domain/duration.ts";
import type { TypeHealth, TypesSummary } from "./typeData.ts";

const ROW_CLASS = "flex flex-col gap-2 px-4 py-3";
const LABELLED_ROW_CLASS =
  "grid grid-cols-1 gap-x-6 gap-y-2 px-4 py-3 sm:grid-cols-[8rem_minmax(0,1fr)] sm:items-center";

const RowLabel = (props: { label: string; href: string; total: string }) => (
  <a href={appHref(props.href)} class="flex items-baseline gap-2 hover:underline">
    <span class="font-mono text-xs font-semibold tracking-wider text-fg-muted uppercase">
      {props.label}
    </span>
    <span class="font-semibold tabular-nums">{props.total}</span>
  </a>
);

type RowProps = { unlabelled?: boolean };

const StatusBreakdown = (
  props: RowProps & {
    label: string;
    href: string;
    summary: TypesSummary<AnyStatus>;
    signals?: JSX.Element;
  },
) => {
  const totals = () => props.summary.byStatus;
  const total = () => props.summary.total;

  return (
    <div class={props.unlabelled ? ROW_CLASS : LABELLED_ROW_CLASS}>
      <Show when={!props.unlabelled}>
        <RowLabel label={props.label} href={props.href} total={formatSum(total())} />
      </Show>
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
        <div class="flex flex-wrap items-center gap-x-5 gap-y-1.5">
          <ul class="flex flex-wrap gap-x-5 gap-y-1 text-xs text-fg-muted">
            <Show when={props.unlabelled}>
              <li class="inline-flex items-center gap-1.5">
                total
                <span class="font-semibold text-fg tabular-nums">{formatSum(total())}</span>
              </li>
            </Show>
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
    </div>
  );
};

const typesLabel = (count: number) => (count === 1 ? "1 type" : `${count} types`);

const HealthSignal = (props: {
  health: TypeHealth;
  href: string;
  summary: TypesSummary<AnyStatus>;
}) => {
  const affected = () => props.summary.health[props.health];
  return (
    <Show when={affected().types > 0}>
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
        <span class="font-medium">{formatSum(affected().count)}</span>
        {props.health} · {typesLabel(affected().types)}
      </Chip>
    </Show>
  );
};

const JobSignals = (props: { summary: TypesSummary<AnyStatus> }) => {
  const due = () => props.summary.due;
  const oldestAgeMs = () => props.summary.oldestDueAgeMs;
  const strandedCount = () => props.summary.strandedTypes;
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
      <HealthSignal health="failing" href="/jobs/types?health=failing" summary={props.summary} />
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

export const WorkerStatusRow = (
  props: RowProps & {
    counts: { live: number; expired: number; capacity: number; runningJobs: number };
  },
) => (
  <div class={props.unlabelled ? ROW_CLASS : LABELLED_ROW_CLASS}>
    <Show when={!props.unlabelled}>
      <RowLabel
        label="Workers"
        href="/workers"
        total={(props.counts.live + props.counts.expired).toLocaleString()}
      />
    </Show>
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
      <div class="flex flex-wrap items-center gap-x-5 gap-y-1.5">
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
                {props.counts.runningJobs.toLocaleString()} /{" "}
                {props.counts.capacity.toLocaleString()}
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
  </div>
);

export const ChainStatusRow = (props: RowProps & { summary: TypesSummary<AnyStatus> }) => (
  <StatusBreakdown
    unlabelled={props.unlabelled}
    label="Chains"
    href="/chains/types"
    summary={props.summary}
    signals={
      <HealthSignal health="overdue" href="/chains/types?health=overdue" summary={props.summary} />
    }
  />
);

export const JobStatusRow = (props: RowProps & { summary: TypesSummary<AnyStatus> }) => (
  <StatusBreakdown
    unlabelled={props.unlabelled}
    label="Jobs"
    href="/jobs/types"
    summary={props.summary}
    signals={<JobSignals summary={props.summary} />}
  />
);

export const StatusPanel = (props: { class?: string; children: JSX.Element }) => (
  <Box title="Status" class={props.class} bodyClass="divide-y divide-border">
    {props.children}
  </Box>
);

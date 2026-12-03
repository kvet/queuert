import { Chip, ClockIcon, RowLink, WarningIcon } from "@queuert/ui/components";
import type { AnyStatus } from "@queuert/ui/lib";
import { For, Match, Show, Switch } from "solid-js";

import { appHref } from "../base.ts";
import { type CappedCount, formatCount } from "../domain/counts.ts";
import { formatDuration } from "../domain/duration.ts";
import type { TypeWorkers } from "../domain/workers.ts";
import type { TypeHealth } from "../pages/typeData.ts";

const WorkersChip = (props: { typeName: string; workers: TypeWorkers }) => (
  <Switch>
    <Match when={props.workers.stranded}>
      <Chip
        href={appHref(`/workers?typeName=${encodeURIComponent(props.typeName)}`)}
        tone="danger"
        class="shrink-0"
      >
        <WarningIcon size={12} class="shrink-0 text-error-dot" />
        no live workers
      </Chip>
    </Match>
    <Match when={props.workers.live > 0}>
      <Chip
        href={appHref(`/workers?typeName=${encodeURIComponent(props.typeName)}`)}
        class="shrink-0 tabular-nums hover:text-fg"
      >
        <span class="font-medium text-fg">{props.workers.live}</span>
        {props.workers.live === 1 ? "worker" : "workers"}
        <Show when={props.workers.expired > 0}>
          <span>· {props.workers.expired} expired</span>
        </Show>
      </Chip>
    </Match>
    <Match when={props.workers.expired > 0}>
      <Chip
        href={appHref(`/workers?typeName=${encodeURIComponent(props.typeName)}`)}
        class="shrink-0 tabular-nums hover:text-fg"
      >
        <span class="font-medium text-fg">{props.workers.expired}</span>
        {props.workers.expired === 1 ? "expired worker" : "expired workers"}
      </Chip>
    </Match>
  </Switch>
);

export const TypeRow = (props: {
  typeName: string;
  counts: { status: AnyStatus; count: CappedCount }[];
  health: { health: TypeHealth; count: CappedCount }[];
  due?: { count: CappedCount; oldestAgeMs: number | null };
  href: (filter?: { status?: AnyStatus; health?: TypeHealth }) => string;
  workers?: TypeWorkers;
  notInRegistry?: boolean;
}) => (
  <li class="relative px-4 py-3 hover:bg-surface-2/50">
    <RowLink href={appHref(props.href())} label={`Open ${props.typeName}`} />
    <div class="flex flex-wrap items-center gap-x-3 gap-y-1.5">
      <div class="flex min-w-0 flex-1 basis-48 items-center gap-2">
        <span class="min-w-0 truncate font-mono font-medium" title={props.typeName}>
          {props.typeName}
        </span>
        <Show when={props.notInRegistry}>
          <Chip
            class="shrink-0"
            title="The client's job types do not declare this name; its rows remain from a renamed or removed type"
          >
            not in registry
          </Chip>
        </Show>
        <Show when={props.workers}>
          {(workers) => <WorkersChip typeName={props.typeName} workers={workers()} />}
        </Show>
      </div>
      <div class="flex flex-wrap items-center gap-1.5">
        <For each={props.counts}>
          {(statusCount) => (
            <Show when={statusCount.count.count > 0}>
              <Chip
                href={appHref(props.href({ status: statusCount.status }))}
                status={statusCount.status}
                class="tabular-nums hover:text-fg"
              >
                <span class="font-medium text-fg">{formatCount(statusCount.count)}</span>
                {statusCount.status}
              </Chip>
            </Show>
          )}
        </For>
        <Show when={props.due?.count.count ? props.due : undefined}>
          {(due) => (
            <Chip
              href={appHref(`${props.href({ status: "pending" })}&orderDirection=asc`)}
              class="tabular-nums hover:text-fg"
            >
              <ClockIcon size={12} class="shrink-0" />
              <span class="font-medium text-fg">{formatCount(due().count)}</span>
              due
              <Show when={due().oldestAgeMs}>
                {(oldestAgeMs) => <span>· oldest {formatDuration(oldestAgeMs())}</span>}
              </Show>
            </Chip>
          )}
        </Show>
        <For each={props.health}>
          {(healthCount) => (
            <Show when={healthCount.count.count > 0}>
              <Chip
                href={appHref(props.href({ health: healthCount.health }))}
                tone={healthCount.health === "failing" ? "danger" : "caution"}
                class="tabular-nums"
              >
                {healthCount.health === "failing" ? (
                  <WarningIcon size={12} class="shrink-0 text-error-dot" />
                ) : (
                  <ClockIcon size={12} class="shrink-0 text-status-pending-dot" />
                )}
                <span class="font-medium">{formatCount(healthCount.count)}</span>
                {healthCount.health}
              </Chip>
            </Show>
          )}
        </For>
      </div>
    </div>
  </li>
);

import {
  ArrowDownIcon,
  ArrowUpIcon,
  ClockIcon,
  StatusDot,
  WarningIcon,
} from "@queuert/ui/components";
import type { AnyStatus } from "@queuert/ui/lib";
import { useLocation, useSearchParams } from "@solidjs/router";
import type { JSX } from "@solidjs/web";
import { For, Show } from "solid-js";

import { appHref } from "../base.ts";
import { type CappedCount, formatCount, formatSum, sumCounts } from "../domain/counts.ts";
import { buttonClass } from "../ui/kit.tsx";
import { Select } from "../ui/Select.tsx";

const segmentGroupClass = "flex max-w-full min-w-0 flex-wrap rounded-xs bg-surface-2 p-0.5";
const segmentClass =
  "group inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xs px-2.5 py-1 text-sm text-fg-muted hover:text-fg aria-[current=true]:bg-fg aria-[current=true]:font-medium aria-[current=true]:text-bg";

export const FilterBar = (props: { children: JSX.Element }) => (
  <div class="mb-3 flex flex-wrap items-center gap-x-5 gap-y-2 rounded-xs border border-border py-1.5 pr-1.5 pl-3">
    {props.children}
  </div>
);

const FilterGroup = (props: { label: string; children: JSX.Element }) => (
  <div class="flex max-w-full min-w-0 flex-col items-start gap-1 sm:flex-row sm:items-center sm:gap-2">
    <span class="shrink-0 text-sm text-fg-muted" aria-hidden="true">
      {props.label}
    </span>
    {props.children}
  </div>
);

const segmentCountClass =
  "text-fg-subtle tabular-nums group-aria-[current=true]:text-bg group-aria-[current=true]:opacity-75";

export const StatusFilter = (props: {
  path: string;
  statuses: AnyStatus[];
  selected: string;
  counts: { status: AnyStatus; count: CappedCount }[] | undefined;
  allCount?: CappedCount;
  clears?: string[];
}) => {
  const location = useLocation();
  const href = (status: string) => {
    const params = new URLSearchParams(location.search);
    if (status) {
      params.set("status", status);
      for (const name of props.clears ?? []) params.delete(name);
    } else params.delete("status");
    params.delete("orderBy");
    return appHref(`${props.path}?${params}`);
  };
  const countOf = (status: AnyStatus) =>
    props.counts?.find((statusCount) => statusCount.status === status)?.count;
  const allCount = () =>
    props.allCount ??
    (props.counts ? sumCounts(props.counts.map((statusCount) => statusCount.count)) : undefined);

  return (
    <FilterGroup label="Status">
      <nav class={segmentGroupClass} aria-label="Status">
        <a
          href={href("")}
          aria-current={props.selected === "" ? "true" : undefined}
          class={segmentClass}
        >
          All
          <Show when={allCount()}>
            {(count) => <span class={segmentCountClass}>({formatSum(count())})</span>}
          </Show>
        </a>
        <For each={props.statuses}>
          {(status) => (
            <a
              href={href(status)}
              aria-current={props.selected === status ? "true" : undefined}
              class={segmentClass}
            >
              <StatusDot status={status} />
              <span class="capitalize">{status}</span>
              <Show when={countOf(status)}>
                {(count) => <span class={segmentCountClass}>({formatCount(count())})</span>}
              </Show>
            </a>
          )}
        </For>
      </nav>
    </FilterGroup>
  );
};

export const HealthFilter = (props: {
  path: string;
  options: { health: string; count?: CappedCount }[];
  selected: string;
  allCount?: CappedCount;
  clears?: string[];
}) => {
  const location = useLocation();
  const href = (health: string) => {
    const params = new URLSearchParams(location.search);
    if (health) {
      params.set("health", health);
      for (const name of props.clears ?? []) params.delete(name);
    } else params.delete("health");
    return appHref(`${props.path}?${params}`);
  };

  return (
    <Show when={props.options.length > 0}>
      <FilterGroup label="Health">
        <nav class={segmentGroupClass} aria-label="Health">
          <a
            href={href("")}
            aria-current={props.selected === "" ? "true" : undefined}
            class={segmentClass}
          >
            All
            <Show when={props.allCount}>
              {(count) => <span class={segmentCountClass}>({formatCount(count())})</span>}
            </Show>
          </a>
          <For each={props.options}>
            {(option) => (
              <a
                href={href(option.health)}
                aria-current={props.selected === option.health ? "true" : undefined}
                class={segmentClass}
              >
                {option.health === "overdue" ? (
                  <ClockIcon size={12} class="shrink-0 text-status-pending-dot" />
                ) : (
                  <WarningIcon size={12} class="shrink-0 text-error-dot" />
                )}
                <span class="capitalize">
                  {option.health === "no-live-workers" ? "no live workers" : option.health}
                </span>
                <Show when={option.count}>
                  {(count) => <span class={segmentCountClass}>({formatCount(count())})</span>}
                </Show>
              </a>
            )}
          </For>
        </nav>
      </FilterGroup>
    </Show>
  );
};

export const SortControls = (props: {
  options: readonly { value: string; label: string }[];
  orderBy: string;
  orderDirection: string;
}) => {
  const [, setSearchParams] = useSearchParams();
  const ascending = () => props.orderDirection === "asc";
  return (
    <div class="ml-auto flex shrink-0 items-center gap-2">
      <span class="text-sm text-fg-muted" aria-hidden="true">
        Sort
      </span>
      <Select
        label="Sort by"
        value={props.orderBy}
        options={props.options}
        onChange={(orderBy) => {
          setSearchParams({ orderBy });
        }}
      />
      <button
        type="button"
        class={[buttonClass.secondary, "h-8 px-2"]}
        title={ascending() ? "Ascending" : "Descending"}
        aria-label={`Sort direction: ${ascending() ? "ascending" : "descending"}`}
        onClick={() => {
          setSearchParams({ orderDirection: ascending() ? "desc" : "asc" });
        }}
      >
        <Show when={ascending()} fallback={<ArrowDownIcon size={14} />}>
          <ArrowUpIcon size={14} />
        </Show>
      </button>
    </div>
  );
};

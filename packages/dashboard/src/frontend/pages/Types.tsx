import { type AnyStatus, CHAIN_STATUSES, JOB_STATUSES } from "@queuert/ui/lib";
import { useSearchParams } from "@solidjs/router";
import { useQuery } from "@tanstack/solid-query";
import { For, Match, Show, Switch, createMemo } from "solid-js";

import { TypeRow } from "../rows/TypeRow.tsx";
import { chainTypesQuery, jobTypesQuery, registryQuery } from "../state/queries.ts";
import { EmptyState, QueryBoundary, SkeletonCard, buttonClass } from "../ui/kit.tsx";
import { FilterBar, HealthFilter, StatusFilter } from "./filters.tsx";
import {
  type TypeEntry,
  type TypeHealth,
  narrowToHealth,
  narrowToStatuses,
  typeListHref,
} from "./typeData.ts";

export type TypeKind = {
  noun: "chain" | "job";
  title: string;
  base: "/chains" | "/jobs";
  query: typeof chainTypesQuery;
  statuses: AnyStatus[];
  healths: (TypeHealth | "no-live-workers")[];
};

export const chainKind: TypeKind = {
  noun: "chain",
  title: "Chain types",
  base: "/chains",
  query: chainTypesQuery,
  statuses: CHAIN_STATUSES,
  healths: ["overdue"],
};

export const jobKind: TypeKind = {
  noun: "job",
  title: "Job types",
  base: "/jobs",
  query: jobTypesQuery,
  statuses: JOB_STATUSES,
  healths: ["failing", "no-live-workers"],
};

const TypeList = (props: {
  kind: TypeKind;
  entries: TypeEntry<AnyStatus>[];
  status?: AnyStatus;
  health?: TypeHealth | "no-live-workers";
  onShowAll?: () => void;
}) => {
  return (
    <QueryBoundary thing={`${props.kind.noun} types`} fallback={<SkeletonCard />}>
      <Switch>
        <Match when={props.entries.length === 0 && (props.status ?? props.health)}>
          <EmptyState
            title={
              props.health === "no-live-workers"
                ? `No ${props.kind.noun} types with due ${props.kind.noun}s and no live worker`
                : `No ${[props.status, props.health].filter(Boolean).join(" ")} ${props.kind.noun}s`
            }
          >
            <button type="button" class={buttonClass.secondary} onClick={() => props.onShowAll?.()}>
              Show all
            </button>
          </EmptyState>
        </Match>
        <Match when={props.entries.length === 0}>
          <EmptyState title={`No ${props.kind.noun} types found`} />
        </Match>
        <Match when={true}>
          <ul class="divide-y divide-border overflow-hidden rounded-xs border border-border">
            <For each={props.entries}>
              {(entry) => (
                <TypeRow
                  typeName={entry.typeName}
                  counts={entry.counts}
                  workers={entry.workers}
                  health={entry.health}
                  due={entry.due}
                  notInRegistry={entry.notInRegistry}
                  href={(filter) => typeListHref(props.kind.base, entry.typeName, filter)}
                />
              )}
            </For>
          </ul>
        </Match>
      </Switch>
    </QueryBoundary>
  );
};

export const TypePicker = (props: { kind: TypeKind }) => {
  const types = useQuery(() => props.kind.query());
  return <TypeList kind={props.kind} entries={types.data} />;
};

const TypesPage = (props: { kind: TypeKind }) => {
  const [searchParams, setSearchParams] = useSearchParams();
  const status = () => props.kind.statuses.find((option) => option === searchParams.status);
  const health = () => props.kind.healths.find((option) => option === searchParams.health);

  const types = useQuery(() => props.kind.query());
  const registry = useQuery(() => registryQuery());

  const healthCounts = createMemo(() => {
    if (!types.isSuccess) return props.kind.healths.map((option) => ({ health: option }));
    const all = types.data;
    return props.kind.healths
      .filter(
        (option) =>
          option === "no-live-workers" ||
          all.some((entry) => entry.health.some((healthCount) => healthCount.health === option)),
      )
      .map((option) => ({
        health: option,
        count: { count: narrowToHealth(all, option).length, hasMore: false },
      }));
  });

  const typeCounts = createMemo(() => {
    if (!types.isSuccess) return undefined;
    const all = types.data;
    return {
      all: { count: all.length, hasMore: false },
      byStatus: props.kind.statuses.map((option) => ({
        status: option,
        count: { count: narrowToStatuses(all, [option]).length, hasMore: false },
      })),
    };
  });

  const visible = createMemo(() => {
    const selectedStatus = status();
    const selectedHealth = health();
    const byStatus = selectedStatus
      ? narrowToStatuses(types.data, [selectedStatus])
      : types.data.slice();
    return (selectedHealth ? narrowToHealth(byStatus, selectedHealth) : byStatus).sort((a, b) =>
      a.typeName.localeCompare(b.typeName),
    );
  });

  return (
    <div>
      <div class="mb-5">
        <h1 class="text-base font-semibold">
          {props.kind.title}{" "}
          <span class="text-sm font-normal text-fg-muted tabular-nums">
            {types.isSuccess ? visible().length : ""}
          </span>
        </h1>
      </div>
      <Show when={registry.isSuccess && registry.data.hasTypeScriptOnlySlices}>
        <p class="mb-4 text-sm text-fg-muted">
          Some job types are declared only in TypeScript, so a type shows here once it has rows.
        </p>
      </Show>
      <FilterBar>
        <StatusFilter
          path={`${props.kind.base}/types`}
          statuses={props.kind.statuses}
          selected={status() ?? ""}
          counts={typeCounts()?.byStatus}
          allCount={typeCounts()?.all}
        />
        <HealthFilter
          path={`${props.kind.base}/types`}
          options={healthCounts()}
          selected={health() ?? ""}
          allCount={typeCounts()?.all}
        />
      </FilterBar>
      <TypeList
        kind={props.kind}
        entries={visible()}
        status={status()}
        health={health()}
        onShowAll={() => {
          setSearchParams({ status: undefined, health: undefined });
        }}
      />
    </div>
  );
};

export const ChainTypes = () => <TypesPage kind={chainKind} />;

export const JobTypes = () => <TypesPage kind={jobKind} />;

import { Box, Chip } from "@queuert/ui/components";
import { shortId } from "@queuert/ui/lib";
import { useParams } from "@solidjs/router";
import { useInfiniteQuery, useQuery } from "@tanstack/solid-query";
import { For, Show, createMemo, createSignal } from "solid-js";

import { appHref } from "../base.ts";
import { summarizeTypeNames } from "../domain/typeNames.ts";
import { decodeWorkerId } from "../domain/workers.ts";
import { JobRow } from "../rows/JobRow.tsx";
import { PageHeader } from "../shell/PageHeader.tsx";
import { workerJobsQuery, workerQuery } from "../state/queries.ts";
import { IdChip } from "../ui/IdChip.tsx";
import {
  EmptyState,
  Fact,
  NotFoundState,
  QueryBoundary,
  SkeletonCard,
  buttonClass,
} from "../ui/kit.tsx";
import { Time } from "../ui/Time.tsx";
import { VirtualList } from "./listParts.tsx";

const COLLAPSED_TYPE_LIMIT = 24;
const TYPE_FILTER_THRESHOLD = 12;

const JobTypeList = (props: { typeNames: string[] }) => {
  const [query, setQuery] = createSignal("");
  const [expanded, setExpanded] = createSignal(false);
  const filtering = () => query().trim() !== "";
  const summary = createMemo(() =>
    summarizeTypeNames(props.typeNames, {
      query: query(),
      limit: expanded() || filtering() ? Infinity : COLLAPSED_TYPE_LIMIT,
    }),
  );

  return (
    <Box
      title={`Job types · ${props.typeNames.length.toLocaleString()}`}
      class="mt-6"
      actions={
        <Show when={props.typeNames.length > TYPE_FILTER_THRESHOLD}>
          <input
            type="search"
            autocomplete="off"
            class="h-6 w-44 rounded-xs border border-border bg-surface px-2 font-mono text-xs placeholder:text-fg-subtle"
            placeholder="Filter job types"
            aria-label="Filter job types"
            value={query()}
            onInput={(event) => setQuery(event.currentTarget.value)}
          />
        </Show>
      }
    >
      <Show
        when={summary().matched > 0}
        fallback={<p class="text-sm text-fg-muted">No job types match “{query().trim()}”</p>}
      >
        <ul class="flex flex-wrap gap-1.5">
          <For each={summary().shown}>
            {(typeName) => (
              <li class="max-w-full">
                <Chip
                  mono
                  href={appHref(`/jobs?typeName=${encodeURIComponent(typeName)}&status=running`)}
                  title={`${typeName}: running jobs`}
                >
                  <span class="truncate">{typeName}</span>
                </Chip>
              </li>
            )}
          </For>
          <Show when={summary().hidden > 0}>
            <li>
              <button
                type="button"
                class={buttonClass.toggle}
                aria-expanded="false"
                onClick={() => setExpanded(true)}
              >
                +{summary().hidden.toLocaleString()} more
              </button>
            </li>
          </Show>
          <Show when={expanded() && !filtering()}>
            <li>
              <button
                type="button"
                class={buttonClass.toggle}
                aria-expanded="true"
                onClick={() => setExpanded(false)}
              >
                Show fewer
              </button>
            </li>
          </Show>
        </ul>
      </Show>
    </Box>
  );
};

export const WorkerDetail = () => {
  const params = useParams<{ id: string }>();
  const workerId = () => decodeWorkerId(params.id);
  const detail = useQuery(() => workerQuery(workerId()));
  const runningJobs = useInfiniteQuery(() => workerJobsQuery({ workerId: workerId() }));

  const crumbs = () => [
    { label: "Workers", href: "/workers" },
    { label: shortId(workerId()), title: workerId() },
  ];

  return (
    <div>
      <PageHeader fallback="/workers" crumbs={crumbs()} />
      <QueryBoundary
        thing="this worker"
        fallback={
          <div class="mb-6 flex flex-col gap-3" aria-busy="true">
            <div class="h-7 w-72 animate-pulse rounded-xs bg-surface-2" />
            <div class="h-4 w-48 animate-pulse rounded-xs bg-surface-2" />
          </div>
        }
        notFound={
          <>
            <h1 class="mb-4 text-base font-semibold">
              <IdChip id={workerId()} full />
            </h1>
            <NotFoundState kind="Worker" href="/workers">
              A worker is removed when it stops or when its lease is reclaimed, and no history is
              kept.
            </NotFoundState>
          </>
        }
      >
        <div class="mb-6">
          <h1 class="flex flex-wrap items-center gap-3 text-base font-semibold">
            <IdChip id={detail.data.id} full />
          </h1>
          <Show when={detail.data.expired}>
            <p
              class="mt-3 rounded-xs border border-error-border bg-error-bg px-3 py-2 text-sm text-error-fg"
              role="alert"
            >
              This worker lost its lease.
            </p>
          </Show>
          <dl class="mt-4 grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-4">
            <Fact label="Running" hint="Running jobs out of the worker's concurrency">
              <span class="tabular-nums">
                {detail.data.runningJobCount} / {detail.data.concurrency}
              </span>
            </Fact>
            <Fact label="Lease until">
              <Time date={detail.data.leaseUntil} />
            </Fact>
            <Fact label="Started">
              <Time date={detail.data.startedAt} />
            </Fact>
            <Fact label="Job types">
              <span class="tabular-nums">{detail.data.typeNames.length.toLocaleString()}</span>
            </Fact>
          </dl>
        </div>
      </QueryBoundary>

      <QueryBoundary thing="running jobs" fallback={<SkeletonCard count={2} />}>
        <Show
          when={runningJobs.data.pages[0].items.length > 0}
          fallback={<EmptyState title="No running jobs" />}
        >
          <Box title="Running jobs" bodyClass="">
            <VirtualList query={runningJobs}>
              {(job) => <JobRow job={job} sortKey="attemptAt" showType showWorker={false} />}
            </VirtualList>
          </Box>
        </Show>
      </QueryBoundary>

      <QueryBoundary thing="this worker's job types" fallback={null} notFound={null}>
        <JobTypeList typeNames={detail.data.typeNames} />
      </QueryBoundary>
    </div>
  );
};

import { Box, Chip, Pips, StatusPill, WarningIcon } from "@queuert/ui/components";
import { shortId } from "@queuert/ui/lib";
import { useParams } from "@solidjs/router";
import { useQuery } from "@tanstack/solid-query";
import { For, Match, Show, Switch } from "solid-js";

import { appHref } from "../base.ts";
import { elapsedMs, formatDuration } from "../domain/duration.ts";
import { jobPhase } from "../domain/jobPhase.ts";
import { schemaShape } from "../domain/jsonSchema.ts";
import { formatRelative } from "../domain/time.ts";
import { jobLease } from "../domain/workers.ts";
import { BlockerChainRow } from "../rows/BlockerChainRow.tsx";
import { blockerProgress } from "../rows/BlockerChips.tsx";
import { ErrorText, RescheduleButton } from "../rows/JobItem.tsx";
import { PageHeader } from "../shell/PageHeader.tsx";
import { now } from "../state/clock.ts";
import { jobDetailQuery, optionalWorkerQuery, registryQuery } from "../state/queries.ts";
import { CopyButton, IdChip } from "../ui/IdChip.tsx";
import { JsonViewer } from "../ui/JsonViewer.tsx";
import { Fact, NotFoundState, QueryBoundary, SkeletonCard, linkClass } from "../ui/kit.tsx";
import { Time } from "../ui/Time.tsx";

export const JobDetail = () => {
  const params = useParams<{ id: string }>();
  const detail = useQuery(() => jobDetailQuery(params.id));
  const registry = useQuery(() => registryQuery());
  const attemptWorkerId = () => {
    if (!detail.isSuccess) return undefined;
    const job = detail.data.job;
    return job.status === "running" ? job.attemptBy : undefined;
  };
  const attemptWorker = useQuery(() => {
    const workerId = attemptWorkerId();
    return { ...optionalWorkerQuery(workerId ?? ""), enabled: workerId !== undefined };
  });
  const lease = () => (attemptWorker.isSuccess ? jobLease(attemptWorker.data) : undefined);
  const leaseUntil = () => {
    const current = lease();
    return current?.state === "live" ? current.leaseUntil : undefined;
  };

  const fallbackCrumbs = () => [
    { label: "Jobs", href: "/jobs/types" },
    { label: shortId(params.id) },
  ];

  const data = () => detail.data;
  const job = () => data().job;
  const phase = () => jobPhase(job(), now());
  const lastFailure = () => job().lastAttemptError ?? undefined;
  const requestedReason = () => job().lastRescheduleReason ?? undefined;
  const running = () => {
    const value = job();
    return value.status === "running" ? value : undefined;
  };
  const completed = () => {
    const value = job();
    return value.status === "completed" ? value : undefined;
  };
  const listHref = () => `/jobs?typeName=${encodeURIComponent(job().typeName)}`;
  const runHref = () => appHref(`/chains/${job().chainId}?job=${encodeURIComponent(job().id)}`);
  const chainLink = () => (
    <a href={runHref()} class={linkClass}>
      {job().chainTypeName} · <span class="font-mono">{shortId(job().chainId)}</span>
    </a>
  );

  return (
    <div>
      <Show when={detail.isError}>
        <PageHeader fallback="/jobs/types" crumbs={fallbackCrumbs()} />
      </Show>
      <QueryBoundary
        thing="this job"
        fallback={
          <>
            <div class="mb-6 flex flex-col gap-3" aria-busy="true">
              <div class="h-4 w-48 animate-pulse rounded-xs bg-surface-2" />
              <div class="h-7 w-72 animate-pulse rounded-xs bg-surface-2" />
            </div>
            <SkeletonCard count={4} />
          </>
        }
        notFound={<NotFoundState kind="Job" href="/jobs/types" />}
      >
        <PageHeader
          fallback={listHref()}
          crumbs={[
            { label: "Jobs", href: "/jobs/types" },
            { label: job().typeName, href: listHref() },
            { label: shortId(job().id), title: job().id },
          ]}
        />
        <div class="mb-6 flex flex-wrap items-start gap-4">
          <div class="min-w-0 flex-1">
            <h1 class="flex flex-wrap items-center gap-3 text-base font-semibold">
              <span class="min-w-0 truncate" title={job().typeName}>
                {job().typeName}
              </span>
              <StatusPill status={job().status} />
              <Show when={job().failing}>
                <Chip
                  tone="danger"
                  title={`${job().consecutiveFailures} attempts in a row failed`}
                  class="shrink-0 font-normal tracking-normal"
                >
                  <WarningIcon size={12} class="shrink-0 text-error-dot" />
                  failing
                </Chip>
              </Show>
              <Show when={phase().phase === "rescheduledAfterError"}>
                <span class="rounded-xs border border-error-border bg-error-bg px-2 py-0.5 text-xs font-medium text-error-fg">
                  Rescheduled after error
                </span>
              </Show>
              <Show when={phase().phase === "scheduled"}>
                <span class="rounded-xs border border-border px-2 py-0.5 text-xs font-medium text-fg-muted">
                  Scheduled
                </span>
              </Show>
            </h1>
            <div class="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-fg-muted">
              <IdChip id={job().id} full />
              <span>
                Job <strong class="font-semibold text-fg">#{job().chainIndex + 1}</strong> of chain{" "}
                {chainLink()}
              </span>
              <span>
                Priority{" "}
                <strong class="font-semibold text-fg tabular-nums">{job().chainPriority}</strong>
              </span>
              <a href={runHref()} class={linkClass}>
                Open full run ›
              </a>
            </div>
            <dl class="mt-4 grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-3 lg:grid-cols-5">
              <Fact label="Attempts">
                <Show
                  when={!(job().attempt === 0 && completed())}
                  fallback={<span>0 · completed without a worker</span>}
                >
                  <span class="inline-flex items-center gap-2">
                    {job().attempt} <Pips count={job().attempt} />
                    <Show when={job().consecutiveFailures > 0}>
                      <span class="text-xs text-fg-muted">
                        · {job().consecutiveFailures} failed in a row
                      </span>
                    </Show>
                  </span>
                </Show>
              </Fact>
              <Fact label="Created">
                <Time date={job().createdAt} />
              </Fact>
              <Fact label="Scheduled">
                <Time date={job().scheduledAt} />
              </Fact>
              <Show when={job().lastAttemptAt}>
                {(at) => (
                  <Fact
                    label="Last reschedule"
                    hint="When a running attempt was last rescheduled, after an error or by its handler."
                  >
                    <Time date={at()} />
                  </Fact>
                )}
              </Show>
              <Show when={requestedReason()}>
                {(reason) => (
                  <Fact
                    label="Reschedule reason"
                    hint="The reason a handler or client gave when it last rescheduled the job."
                    wide
                  >
                    <span class="wrap-break-word">{reason()}</span>
                  </Fact>
                )}
              </Show>
              <Show when={running()}>
                {(current) => (
                  <>
                    <Fact label="Worker" wide>
                      <a
                        href={appHref(`/workers/${encodeURIComponent(current().attemptBy)}`)}
                        class={[linkClass, "font-mono text-xs break-all"]}
                      >
                        {current().attemptBy}
                      </a>
                    </Fact>
                    <Fact label="Started">
                      <Time date={current().attemptAt} />
                    </Fact>
                    <Fact
                      label="Deadline"
                      hint="A running job is held while its worker keeps its lease."
                    >
                      <Switch fallback={<span class="text-fg-muted">—</span>}>
                        <Match when={leaseUntil()}>{(until) => <Time date={until()} />}</Match>
                        <Match when={lease()?.state === "expired"}>
                          <span class="font-medium text-status-pending-fg">
                            passed · may be reclaimed
                          </span>
                        </Match>
                        <Match when={lease()?.state === "gone"}>
                          <span class="font-medium text-status-pending-fg">
                            worker no longer registered
                          </span>
                        </Match>
                      </Switch>
                    </Fact>
                  </>
                )}
              </Show>
              <Show when={completed()}>
                {(done) => (
                  <>
                    <Fact label="Completed">
                      <Time date={done().completedAt} />
                    </Fact>
                    <Fact
                      label="Elapsed"
                      hint="Includes time spent blocked, queued and between attempts."
                    >
                      {formatDuration(elapsedMs(done().createdAt, done().completedAt))}
                    </Fact>
                    <Show when={done().completedBy}>
                      {(by) => (
                        <Fact label="Completed by" wide>
                          <code class="font-mono text-xs break-all">{by()}</code>
                        </Fact>
                      )}
                    </Show>
                  </>
                )}
              </Show>
            </dl>
          </div>
          <RescheduleButton job={job()} label="Run now" />
        </div>

        <div class="flex min-w-0 flex-col gap-6">
          <Show when={lastFailure()}>
            {(error) => (
              <Box
                title={
                  <>
                    Last error
                    <Show when={job().lastAttemptAt}>
                      {(at) => (
                        <span class="font-normal normal-case">
                          {" "}
                          · <Time date={at()} />
                        </span>
                      )}
                    </Show>
                  </>
                }
                tone="danger"
                actions={<CopyButton text={error()} label="Copy error" />}
              >
                <ErrorText text={error()} lines={12} />
                <Show
                  when={
                    phase().phase === "rescheduledAfterError" && job().scheduledAt.getTime() > now()
                  }
                >
                  <p class="mt-2 text-xs text-fg-muted">
                    next attempt {formatRelative(job().scheduledAt, now())}
                  </p>
                </Show>
              </Box>
            )}
          </Show>

          <JsonViewer
            data={job().input}
            title="Input"
            label="input"
            schema={(() => {
              const described = registry.data?.jobTypes.find(
                (description) => description.typeName === job().typeName,
              );
              return described === undefined ? undefined : schemaShape(described.input);
            })()}
          />

          <Switch
            fallback={
              <Box title="Output">
                <p class="text-sm text-fg-subtle">no output yet</p>
              </Box>
            }
          >
            <Match when={completed()?.continuedToId}>
              {(nextId) => (
                <Box title="Continued to">
                  <Show
                    when={data().continuation}
                    fallback={<IdChip id={nextId()} href={appHref(`/jobs/${nextId()}`)} />}
                  >
                    {(next) => (
                      <div class="flex flex-wrap items-center gap-2 text-sm">
                        <a href={appHref(`/jobs/${next().id}`)} class="font-medium hover:underline">
                          {next().typeName}
                        </a>
                        <StatusPill status={next().status} />
                        <IdChip id={next().id} href={appHref(`/jobs/${next().id}`)} />
                        <span class="text-fg-muted">job #{job().chainIndex + 2}</span>
                      </div>
                    )}
                  </Show>
                </Box>
              )}
            </Match>
            <Match when={completed()}>
              {(final) => (
                <JsonViewer
                  data={final().output}
                  title="Output"
                  label="output"
                  schema={(() => {
                    const output = registry.data?.jobTypes.find(
                      (description) => description.typeName === job().typeName,
                    )?.output;
                    return output === undefined || output === null
                      ? undefined
                      : schemaShape(output);
                  })()}
                />
              )}
            </Match>
          </Switch>

          <Show when={data().blockers.length > 0}>
            <Box
              title="Blockers"
              actions={
                <span class="text-fg-muted tabular-nums">{blockerProgress(data().blockers)}</span>
              }
              bodyClass=""
            >
              <ul class="divide-y divide-border">
                <For each={data().blockers}>{(blocker) => <BlockerChainRow chain={blocker} />}</For>
              </ul>
            </Box>
          </Show>
        </div>
      </QueryBoundary>
    </div>
  );
};

import { Box } from "@queuert/ui/components";
import { statusClasses } from "@queuert/ui/lib";
import { useNavigate } from "@solidjs/router";
import type { JSX } from "@solidjs/web";
import { useQueries } from "@tanstack/solid-query";
import { For, Show, createEffect, createMemo, createSignal, onSettled } from "solid-js";

import type { UnknownChain, UnknownJob } from "../../shared/types.ts";
import { appHref } from "../base.ts";
import {
  type TimelineNote,
  type TimelinePhaseKind,
  type TimelineRow,
  type TimelineSpan,
  TICK_GAP,
  buildChainTimeline,
  timeScale,
  timelineRows,
} from "../domain/chainTimeline.ts";
import { formatDuration } from "../domain/duration.ts";
import { formatAbsolute } from "../domain/time.ts";
import { now } from "../state/clock.ts";
import { chainDetailQuery } from "../state/queries.ts";

const AXIS_HEIGHT = 26;

const rowHeights: Record<TimelineRow["kind"], number> = {
  job: 32,
  blockers: 22,
  blocker: 28,
  blockerJob: 24,
  blockerJobsLoading: 24,
  blockerJobsMore: 24,
  moreBlockers: 24,
  gap: 32,
};

const phaseLabels: Record<TimelinePhaseKind, string> = {
  blocked: "blocked",
  earlier: "earlier attempts, timing not recorded",
  waiting: "waiting for its schedule",
  queued: "queued",
  ran: "queued and ran",
  running: "running",
  pending: "pending",
  scheduled: "scheduled",
  workerless: "completed without a worker",
  loop: "repeating",
};

const noteTones: Record<TimelineNote["tone"], string> = {
  error: "text-error-fg",
  blocked: "text-status-blocked-fg",
  pending: "text-status-pending-fg",
  muted: "text-fg-muted",
};

const hatch = (color: string, line: number, gap: number) =>
  `repeating-linear-gradient(135deg, ${color} 0 ${line}px, transparent ${line}px ${line + gap}px)`;

const shortName = (typeName: string, chainTypeName: string): string =>
  typeName.startsWith(`${chainTypeName}.`) ? typeName.slice(chainTypeName.length + 1) : typeName;

const clockFormat = new Intl.DateTimeFormat(undefined, {
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
});

const preciseClockFormat = new Intl.DateTimeFormat(undefined, {
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  fractionalSecondDigits: 3,
});

const spanTitle = (span: TimelineSpan) => {
  const parts = span.phases.map(
    (phase) => `${phaseLabels[phase.kind]} ${formatDuration(phase.end - phase.start)}`,
  );
  if (span.attemptEnd) {
    parts.push(
      `${span.earlierAttempts} earlier ${span.earlierAttempts === 1 ? "attempt" : "attempts"}, the last ended ${span.attemptEnd.error ? "with an error" : "without an error"}`,
    );
  }
  if (span.scheduledFor !== null) {
    parts.push(`scheduled for ${formatAbsolute(new Date(span.scheduledFor))}`);
  }
  return `${span.typeName}${span.jobs.length > 1 ? ` ×${span.jobs.length}` : ""}\n${parts.join("\n")}`;
};

const StatusSquare = (props: { status: UnknownJob["status"] | UnknownChain["status"] }) => (
  <span
    class={["size-[9px] shrink-0 rounded-[1.5px]", statusClasses[props.status].dot]}
    title={props.status}
  />
);

const SpanBars = (props: {
  span: TimelineSpan;
  x: (at: number) => number;
  width: number;
  barHeight: number;
}) => {
  const left = (at: number) => `${props.x(at)}px`;
  const width = (start: number, end: number) => `${Math.max(2, props.x(end) - props.x(start))}px`;
  const bar = "absolute top-1/2 -translate-y-1/2 rounded-[2px]";
  return (
    <>
      <For each={props.span.phases}>
        {(phase) => (
          <>
            <Show when={phase.kind === "loop"}>
              <div
                class="absolute top-1/2 h-0.5 -translate-y-1/2 bg-status-completed-dot/45"
                style={{ left: left(phase.start), width: width(phase.start, phase.end) }}
              />
              <For each={props.span.loopTicks}>
                {(tick, index) => (
                  <Show
                    when={
                      index() === 0 ||
                      props.x(tick) - props.x(props.span.loopTicks[index() - 1]) >= 4
                    }
                  >
                    <div
                      class="absolute top-1/2 w-[3px] -translate-x-1/2 -translate-y-1/2 rounded-[1px] bg-status-completed-dot"
                      style={{ left: left(tick), height: `${props.barHeight}px` }}
                    />
                  </Show>
                )}
              </For>
            </Show>
            <Show when={phase.kind === "queued"}>
              <div
                class="absolute top-1/2 h-0.5 -translate-y-1/2 bg-status-completed-dot/60"
                style={{ left: left(phase.start), width: width(phase.start, phase.end) }}
              />
            </Show>
            <Show when={phase.kind !== "loop" && phase.kind !== "queued"}>
              <div
                class={[
                  bar,
                  phase.kind === "ran" && "bg-status-completed-dot/75",
                  phase.kind === "running" && "bg-status-running-dot",
                  phase.kind === "blocked" && "bg-status-blocked-dot",
                  phase.kind === "earlier" && "opacity-70",
                  (phase.kind === "waiting" || phase.kind === "scheduled") &&
                    "border-[1.5px] border-dashed border-status-pending-dot",
                  phase.kind === "pending" && "border-[1.5px] border-status-pending-dot",
                  phase.kind === "workerless" && "border-[1.5px] border-status-completed-dot",
                ]}
                style={{
                  left: left(phase.start),
                  width: width(phase.start, phase.end),
                  height: `${props.barHeight}px`,
                  background:
                    phase.kind === "earlier"
                      ? hatch("var(--color-status-completed-dot)", 3, 3)
                      : undefined,
                }}
              >
                <Show
                  when={
                    props.barHeight >= 14 &&
                    props.x(phase.end) - props.x(phase.start) >= 96 &&
                    (phase.kind === "blocked" ||
                      (phase.kind === "waiting" && props.span.attemptEnd !== null))
                  }
                >
                  <span
                    class={[
                      "absolute top-1/2 left-[5px] -translate-y-1/2 font-mono text-[10.5px] whitespace-nowrap",
                      phase.kind === "blocked" ? "text-white" : "text-status-pending-fg",
                    ]}
                  >
                    {phase.kind === "blocked" ? "blocked" : "backoff"}{" "}
                    {formatDuration(phase.end - phase.start)}
                  </span>
                </Show>
              </div>
            </Show>
          </>
        )}
      </For>
      <Show when={props.span.attemptEnd}>
        {(attemptEnd) => (
          <div
            class={[
              "absolute top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-[1px]",
              attemptEnd().error ? "w-[2.5px] bg-error-dot" : "w-0.5 bg-fg-subtle",
            ]}
            style={{ left: left(attemptEnd().at), height: `${props.barHeight + 6}px` }}
          />
        )}
      </Show>
      <Show when={props.x(props.span.end) - props.x(props.span.start) < 40}>
        <span
          class="absolute top-1/2 -translate-y-1/2 font-mono text-[11px] whitespace-nowrap text-fg-muted"
          style={
            props.x(props.span.end) + 62 > props.width
              ? { right: `${props.width - props.x(props.span.start) + 6}px` }
              : { left: `${props.x(props.span.end) + 6}px` }
          }
        >
          {formatDuration(props.span.end - props.span.start)}
        </span>
      </Show>
    </>
  );
};

const TimelineRowShell = (props: {
  row: TimelineRow;
  gutter: JSX.Element;
  track?: JSX.Element;
  trackTitle?: string;
  href?: string;
  detailsLabel?: string;
  highlighted?: boolean;
  class?: string;
}) => {
  const navigate = useNavigate();
  return (
    <div
      data-row={props.row.key}
      aria-current={props.highlighted ? "true" : undefined}
      class={[
        "group relative flex items-center border-b border-border",
        props.href !== undefined && "cursor-pointer hover:bg-surface-2/70",
        props.highlighted && "bg-surface-2",
        props.class,
      ]}
      style={{ height: `${rowHeights[props.row.kind]}px` }}
      onClick={(event) => {
        if (props.href === undefined) return;
        if (event.target.closest("a, button") !== null) return;
        navigate(props.href);
      }}
    >
      <Show when={props.highlighted}>
        <span class="absolute inset-y-0 left-0 z-10 w-0.5 bg-fg" aria-hidden="true" />
      </Show>
      <div class="flex min-w-0 shrink-0 items-center gap-2 pr-3" style={{ width: "var(--gutter)" }}>
        {props.gutter}
      </div>
      <div class="relative h-full flex-1" title={props.trackTitle}>
        {props.track}
      </div>
      <Show when={props.href}>
        {(href) => (
          <a
            href={href()}
            class="absolute right-1.5 z-6 rounded-[3px] border border-border bg-surface px-[7px] py-px text-xs text-accent-fg opacity-0 group-hover:opacity-100 focus-visible:opacity-100"
          >
            {props.detailsLabel ?? "details"} ›
          </a>
        )}
      </Show>
    </div>
  );
};

export const RunTimeline = (props: {
  chainTypeName: string;
  jobs: UnknownJob[];
  jobBlockers: Record<string, UnknownChain[]>;
  tail: UnknownJob | null;
  moreAfter: { end: number } | null;
  focusJobId: string | undefined;
  declaredBlockers?: (jobTypeName: string) => ReadonlySet<string> | undefined;
  loadMore?: { pending: boolean; failed: boolean; load: () => void };
}) => {
  const [width, setWidth] = createSignal(0);
  const [openBlockers, setOpenBlockers] = createSignal<ReadonlySet<string>>(new Set());
  const [openGroups, setOpenGroups] = createSignal<ReadonlySet<string>>(new Set());
  let scroller!: HTMLDivElement;

  onSettled(() => {
    const observer = new ResizeObserver(() => {
      setWidth(scroller.clientWidth);
    });
    observer.observe(scroller);
    setWidth(scroller.clientWidth);
    return () => {
      observer.disconnect();
    };
  });

  const blockerQueries = useQueries(() => ({
    queries: [...openBlockers()].map((chainId) => chainDetailQuery(chainId)),
  }));

  const blockerChainJobs = createMemo(() => {
    const loaded: Record<
      string,
      { jobs: UnknownJob[]; jobBlockers: Record<string, UnknownChain[]>; more: boolean }
    > = {};
    for (const query of blockerQueries) {
      if (!query.isSuccess) continue;
      loaded[query.data.chain.id] = {
        jobs: query.data.jobs,
        jobBlockers: query.data.jobBlockers,
        more: query.data.nextCursor !== null,
      };
    }
    return loaded;
  });

  const gutter = () =>
    width() < 640 ? 176 : Math.round(Math.min(432, Math.max(240, width() * 0.34)));
  const trackWidth = () => Math.max(280, width() - gutter() - 8);

  const timeline = createMemo(() =>
    buildChainTimeline({
      jobs: props.jobs,
      jobBlockers: props.jobBlockers,
      tail: props.tail,
      moreAfter: props.moreAfter,
      blockerChainJobs: blockerChainJobs(),
      now: now(),
    }),
  );

  const scale = createMemo(() =>
    timeScale({
      start: timeline().start,
      end: timeline().end,
      events: timeline().events,
      notLoaded: timeline().gap,
      width: trackWidth(),
    }),
  );

  const rows = createMemo(() =>
    timelineRows(timeline(), {
      openBlockers: openBlockers(),
      openGroups: openGroups(),
      now: now(),
    }),
  );

  const rowTops = createMemo(() => {
    const tops = new Map<string, number>();
    let y = 0;
    for (const row of rows()) {
      tops.set(row.key, y);
      y += rowHeights[row.kind];
    }
    return tops;
  });

  const connectors = createMemo(() =>
    rows().flatMap((row) => {
      if (row.kind !== "blocker" || !row.lane.last || row.group.unblockAt === null) return [];
      const jobRow = rows().find(
        (candidate) =>
          candidate.kind === "job" &&
          candidate.span.jobs.length === 1 &&
          candidate.span.jobs[0].id === row.group.jobId,
      );
      if (jobRow === undefined) return [];
      const top = rowTops().get(jobRow.key)! + rowHeights.job / 2 + 8;
      const bottom = rowTops().get(row.key)! + rowHeights.blocker / 2 - 6;
      return [{ key: row.key, x: scale().x(row.group.unblockAt), top, height: bottom - top }];
    }),
  );

  const focusKey = () =>
    timeline().spans.find((span) => span.jobs.some((job) => job.id === props.focusJobId))?.key;

  let scrolledTo: string | undefined;
  createEffect(focusKey, (key) => {
    if (key === undefined || key === scrolledTo) return;
    const element = scroller.querySelector(`[data-row="${CSS.escape(key)}"]`);
    if (element === null) return;
    scrolledTo = key;
    element.scrollIntoView({ block: "center" });
  });

  const live = () => timeline().spans.some((span) => span.jobs.at(-1)!.status !== "completed");

  const toggle = (setter: typeof setOpenBlockers, id: string) => {
    setter((previous) => {
      const next = new Set(previous);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const undeclared = (jobTypeName: string, chainTypeName: string) => {
    const declared = props.declaredBlockers?.(jobTypeName);
    return declared !== undefined && !declared.has(chainTypeName);
  };

  const tickLabel = (tick: number) =>
    (scale().ticks[1] ?? Infinity) - (scale().ticks[0] ?? 0) < 1000
      ? preciseClockFormat.format(tick)
      : clockFormat.format(tick);

  return (
    <Box
      title="Run"
      actions={<span class="text-fg-subtle">times between breaks are drawn to scale</span>}
      bodyClass="p-4"
    >
      <div
        class="overflow-x-auto"
        ref={(element) => {
          scroller = element;
        }}
      >
        <div
          class="relative"
          style={{
            "--gutter": `${gutter()}px`,
            width: `${gutter() + scale().width + 8}px`,
            "min-width": "100%",
          }}
        >
          <div class="pointer-events-none absolute inset-0">
            <For each={scale().ticks}>
              {(tick) => (
                <div
                  class="absolute inset-y-0 w-px bg-border/60"
                  style={{ left: `calc(var(--gutter) + ${scale().x(tick)}px)` }}
                />
              )}
            </For>
            <For each={scale().breaks}>
              {(gap) => (
                <div
                  class="absolute inset-y-0 z-3 border-x border-border"
                  style={{
                    left: `calc(var(--gutter) + ${gap.x}px)`,
                    width: `${scale().x(gap.end) - gap.x}px`,
                    background:
                      "repeating-linear-gradient(135deg, var(--color-bg) 0 4px, var(--color-surface-2) 4px 6px)",
                  }}
                  title={
                    gap.notLoaded
                      ? `Jobs not loaded, ${formatDuration(gap.end - gap.start)}`
                      : `${formatDuration(gap.end - gap.start)} with nothing starting or ending`
                  }
                >
                  <span
                    class={[
                      "absolute top-[3px] rounded-[2px] border border-border bg-bg px-1 font-mono text-[10.5px] whitespace-nowrap text-fg-subtle",
                      scale().x(gap.end) > scale().width - 40
                        ? "right-0"
                        : "left-1/2 -translate-x-1/2",
                    ]}
                  >
                    {gap.notLoaded ? "not loaded" : formatDuration(gap.end - gap.start)}
                  </span>
                </div>
              )}
            </For>
            <Show when={live()}>
              <div
                class="absolute inset-y-0 z-4 w-0 border-l-[1.5px] border-fg"
                style={{ left: `calc(var(--gutter) + ${scale().x(now())}px)` }}
              >
                <span class="absolute top-[3px] left-1 bg-bg px-[3px] font-mono text-[11px] font-semibold text-fg">
                  now
                </span>
              </div>
            </Show>
          </div>

          <div
            class="relative border-b border-border"
            style={{ height: `${AXIS_HEIGHT}px`, "margin-left": "var(--gutter)" }}
          >
            <For each={scale().ticks.filter((tick) => scale().x(tick) <= scale().width - TICK_GAP)}>
              {(tick) => (
                <span
                  class="absolute bottom-1 pl-1 font-mono text-[11px] whitespace-nowrap text-fg-subtle"
                  style={{ left: `${scale().x(tick)}px` }}
                >
                  {tickLabel(tick)}
                </span>
              )}
            </For>
          </div>

          <div class="relative">
            <For each={rows()} keyed={(row) => row.key}>
              {(row) => (
                <>
                  <Show
                    when={
                      row().kind === "job"
                        ? (row() as Extract<TimelineRow, { kind: "job" }>)
                        : undefined
                    }
                  >
                    {(jobRow) => {
                      const current = () => jobRow().span.jobs.at(-1)!;
                      return (
                        <TimelineRowShell
                          row={jobRow()}
                          href={appHref(`/jobs/${current().id}`)}
                          highlighted={focusKey() === jobRow().key}
                          trackTitle={spanTitle(jobRow().span)}
                          gutter={
                            <>
                              <span class="min-w-[22px] shrink-0 rounded-[2px] bg-surface-2 px-1 text-center font-mono text-[11.5px] leading-5 text-fg-muted tabular-nums">
                                {jobRow().number}
                              </span>
                              <StatusSquare status={current().status} />
                              <span
                                class="min-w-0 truncate font-mono text-[13px] text-fg"
                                title={jobRow().span.typeName}
                              >
                                {shortName(jobRow().span.typeName, props.chainTypeName)}
                                <Show when={jobRow().span.jobs.length > 1}>
                                  <small class="text-xs text-fg-subtle">
                                    {" "}
                                    ×{jobRow().span.jobs.length.toLocaleString()}
                                  </small>
                                </Show>
                              </span>
                              <For each={jobRow().notes}>
                                {(note) => (
                                  <span
                                    class={[
                                      "text-[11.5px] whitespace-nowrap",
                                      noteTones[note.tone],
                                    ]}
                                  >
                                    {note.text}
                                  </span>
                                )}
                              </For>
                              <span class="ml-auto pl-2 font-mono text-xs whitespace-nowrap text-fg-muted">
                                {formatDuration(jobRow().span.end - jobRow().span.start)}
                              </span>
                            </>
                          }
                          track={
                            <SpanBars
                              span={jobRow().span}
                              x={scale().x}
                              width={scale().width}
                              barHeight={14}
                            />
                          }
                        />
                      );
                    }}
                  </Show>
                  <Show
                    when={
                      row().kind === "blockers"
                        ? (row() as Extract<TimelineRow, { kind: "blockers" }>)
                        : undefined
                    }
                  >
                    {(groupRow) => (
                      <div
                        class="flex items-center border-b border-border bg-status-blocked-bg/30 pl-10 font-mono text-[10.5px] font-semibold tracking-[0.06em] text-status-blocked-fg uppercase"
                        style={{ height: `${rowHeights.blockers}px` }}
                      >
                        ↳ {groupRow().group.unblockAt === null ? "waits on" : "waited on"}{" "}
                        {groupRow().group.lanes.length}{" "}
                        {groupRow().group.lanes.length === 1 ? "chain" : "chains"}
                      </div>
                    )}
                  </Show>
                  <Show
                    when={
                      row().kind === "blocker"
                        ? (row() as Extract<TimelineRow, { kind: "blocker" }>)
                        : undefined
                    }
                  >
                    {(blockerRow) => {
                      const lane = () => blockerRow().lane;
                      const chain = () => lane().chain;
                      const duration = () => {
                        const value = chain();
                        return (
                          (value.status === "completed" ? value.completedAt.getTime() : now()) -
                          value.createdAt.getTime()
                        );
                      };
                      const flagged = () =>
                        undeclared(blockerRow().group.typeName, chain().typeName);
                      const single = () => {
                        const { jobs, moreJobs } = blockerRow().lane;
                        return (
                          jobs !== null &&
                          jobs.length === 1 &&
                          jobs[0].jobs.length === 1 &&
                          !moreJobs
                        );
                      };
                      return (
                        <TimelineRowShell
                          row={blockerRow()}
                          href={appHref(`/chains/${chain().id}`)}
                          detailsLabel="chain"
                          class="bg-status-blocked-bg/30"
                          gutter={
                            <>
                              <button
                                type="button"
                                class={[
                                  "ml-[30px] w-3.5 shrink-0 text-center text-[11px] text-fg-subtle hover:text-fg",
                                  { invisible: single() },
                                ]}
                                aria-disabled={single() ? "true" : undefined}
                                aria-expanded={blockerRow().open ? "true" : "false"}
                                aria-label={`${blockerRow().open ? "Hide" : "Show"} the jobs of ${chain().typeName} ${chain().id}`}
                                onClick={() => {
                                  if (!single()) toggle(setOpenBlockers, chain().id);
                                }}
                              >
                                {blockerRow().open ? "▾" : "▸"}
                              </button>
                              <StatusSquare status={chain().status} />
                              <span
                                class={[
                                  "min-w-0 truncate font-mono text-[12.5px]",
                                  flagged() ? "text-error-fg" : "text-fg",
                                ]}
                                title={`${chain().typeName} · ${chain().id}${flagged() ? " · not declared in any position" : ""}${lane().startedEarlier ? " · started before this run" : ""}`}
                              >
                                {chain().typeName}
                                <small class="text-xs text-fg-subtle">
                                  {" "}
                                  {chain().id.slice(-4)}
                                  <Show when={lane().jobs}>
                                    {(jobs) =>
                                      ` · ${jobs().reduce((count, span) => count + span.jobs.length, 0)}${lane().moreJobs ? "+" : ""} ${jobs().reduce((count, span) => count + span.jobs.length, 0) === 1 && !lane().moreJobs ? "job" : "jobs"}`
                                    }
                                  </Show>
                                </small>
                              </span>
                              <Show when={lane().last}>
                                <span class="text-[11px] whitespace-nowrap text-status-blocked-fg">
                                  finished last
                                </span>
                              </Show>
                              <span class="ml-auto pl-2 font-mono text-xs whitespace-nowrap text-fg-muted">
                                {formatDuration(duration())}
                              </span>
                            </>
                          }
                          trackTitle={`${chain().typeName}: ${chain().status}${lane().startedEarlier ? ", started before this run" : ""}${lane().last ? ", finished last and unblocked the job" : ""}`}
                          track={
                            <>
                              <Show when={lane().startedEarlier}>
                                <span class="absolute top-1/2 left-0 -translate-y-1/2 text-[9px] text-fg-subtle">
                                  ◂
                                </span>
                              </Show>
                              <div
                                class={[
                                  "absolute top-1/2 -translate-y-1/2 rounded-[2px]",
                                  blockerRow().open ? "h-0.5 bg-status-completed-dot/45" : "h-2.5",
                                  blockerRow().open
                                    ? undefined
                                    : chain().status === "running"
                                      ? "bg-status-running-dot"
                                      : "bg-status-completed-dot/75",
                                ]}
                                style={{
                                  left: `${scale().x(lane().start)}px`,
                                  width: `${Math.max(2, scale().x(lane().end) - scale().x(lane().start))}px`,
                                }}
                              />
                            </>
                          }
                        />
                      );
                    }}
                  </Show>
                  <Show
                    when={
                      row().kind === "blockerJob"
                        ? (row() as Extract<TimelineRow, { kind: "blockerJob" }>)
                        : undefined
                    }
                  >
                    {(blockerJobRow) => {
                      const span = () => blockerJobRow().span;
                      return (
                        <TimelineRowShell
                          row={blockerJobRow()}
                          href={appHref(`/jobs/${span().jobs.at(-1)!.id}`)}
                          class="bg-status-blocked-bg/15"
                          trackTitle={spanTitle(span())}
                          gutter={
                            <>
                              <span
                                class="min-w-0 truncate pl-[58px] font-mono text-xs text-fg-muted"
                                title={span().typeName}
                              >
                                {shortName(span().typeName, blockerJobRow().lane.chain.typeName)}
                                <Show when={span().jobs.length > 1}>
                                  <small class="text-fg-subtle"> ×{span().jobs.length}</small>
                                </Show>
                              </span>
                              <span class="ml-auto pl-2 font-mono text-xs whitespace-nowrap text-fg-muted">
                                {formatDuration(span().end - span().start)}
                              </span>
                            </>
                          }
                          track={
                            <SpanBars
                              span={span()}
                              x={scale().x}
                              width={scale().width}
                              barHeight={10}
                            />
                          }
                        />
                      );
                    }}
                  </Show>
                  <Show
                    when={
                      row().kind === "blockerJobsLoading" || row().kind === "blockerJobsMore"
                        ? (row() as Extract<
                            TimelineRow,
                            { kind: "blockerJobsLoading" | "blockerJobsMore" }
                          >)
                        : undefined
                    }
                  >
                    {(statusRow) => (
                      <div
                        class="flex items-center border-b border-border bg-status-blocked-bg/15 pl-[58px] text-xs text-fg-subtle"
                        style={{ height: `${rowHeights[statusRow().kind]}px` }}
                      >
                        <Show
                          when={statusRow().kind === "blockerJobsMore"}
                          fallback={<span aria-live="polite">loading jobs…</span>}
                        >
                          <a
                            href={appHref(`/chains/${statusRow().lane.chain.id}`)}
                            class="text-accent-fg hover:underline"
                          >
                            more jobs in this chain ›
                          </a>
                        </Show>
                      </div>
                    )}
                  </Show>
                  <Show
                    when={
                      row().kind === "moreBlockers"
                        ? (row() as Extract<TimelineRow, { kind: "moreBlockers" }>)
                        : undefined
                    }
                  >
                    {(moreRow) => (
                      <div
                        class="flex items-center border-b border-border bg-status-blocked-bg/30 pl-[52px]"
                        style={{ height: `${rowHeights.moreBlockers}px` }}
                      >
                        <button
                          type="button"
                          class="text-xs text-accent-fg hover:underline"
                          onClick={() => {
                            toggle(setOpenGroups, moreRow().group.jobId);
                          }}
                        >
                          show {moreRow().hidden.toLocaleString()} more{" "}
                          {moreRow().hidden === 1 ? "chain" : "chains"}
                        </button>
                      </div>
                    )}
                  </Show>
                  <Show
                    when={
                      row().kind === "gap"
                        ? (row() as Extract<TimelineRow, { kind: "gap" }>)
                        : undefined
                    }
                  >
                    {(gapRow) => (
                      <div
                        class="flex items-center gap-2 border-b border-border text-xs text-fg-muted"
                        style={{ height: `${rowHeights.gap}px` }}
                      >
                        <span class="min-w-[22px] text-center font-mono text-fg-subtle">⋯</span>
                        <span>
                          {gapRow().gap.toIndex === null
                            ? `jobs from #${(gapRow().gap.fromIndex + 1).toLocaleString()} not loaded`
                            : `jobs #${(gapRow().gap.fromIndex + 1).toLocaleString()}–${(gapRow().gap.toIndex! + 1).toLocaleString()} not loaded`}
                        </span>
                        <Show when={props.loadMore}>
                          {(loadMore) => (
                            <button
                              type="button"
                              class="rounded-[3px] border border-border bg-surface px-2 py-px text-accent-fg hover:border-border-strong disabled:opacity-60"
                              disabled={loadMore().pending}
                              onClick={() => {
                                loadMore().load();
                              }}
                            >
                              {loadMore().pending
                                ? "loading…"
                                : loadMore().failed
                                  ? "couldn't load, retry"
                                  : "load more"}
                            </button>
                          )}
                        </Show>
                      </div>
                    )}
                  </Show>
                </>
              )}
            </For>
            <For each={connectors()}>
              {(connector) => (
                <div
                  class="pointer-events-none absolute z-2 w-0 border-l-[1.5px] border-status-blocked-dot"
                  style={{
                    left: `calc(var(--gutter) + ${connector.x}px)`,
                    top: `${connector.top}px`,
                    height: `${connector.height}px`,
                  }}
                >
                  <span
                    class="absolute -top-1 left-[-4.75px] border-x-4 border-b-[5px] border-x-transparent border-b-status-blocked-dot"
                    aria-hidden="true"
                  />
                </div>
              )}
            </For>
          </div>
        </div>
      </div>
      <p class="mt-3 flex flex-wrap gap-x-[18px] gap-y-1 text-xs text-fg-muted">
        <span class="inline-flex items-center gap-1.5">
          <span class="inline-block h-[9px] w-3.5 rounded-[1px] bg-status-completed-dot/75" />
          queued and ran
        </span>
        <span class="inline-flex items-center gap-1.5">
          <span
            class="inline-block h-[9px] w-3.5 rounded-[1px]"
            style={{ background: hatch("var(--color-status-completed-dot)", 3, 3) }}
          />
          earlier attempts
        </span>
        <span class="inline-flex items-center gap-1.5">
          <span class="inline-block h-[9px] w-3.5 rounded-[1px] border-[1.5px] border-dashed border-status-pending-dot" />
          waiting for its schedule
        </span>
        <span class="inline-flex items-center gap-1.5">
          <span class="inline-block h-[9px] w-3.5 rounded-[1px] border-[1.5px] border-status-pending-dot" />
          pending
        </span>
        <span class="inline-flex items-center gap-1.5">
          <span class="inline-block h-[9px] w-3.5 rounded-[1px] bg-status-blocked-dot" />
          blocked
        </span>
        <span class="inline-flex items-center gap-1.5">
          <span class="inline-block h-[9px] w-3.5 rounded-[1px] bg-status-running-dot" />
          running
        </span>
        <span class="inline-flex items-center gap-1.5">
          <span class="inline-block h-3 w-[3px] rounded-[1px] bg-error-dot" />
          attempt ended with an error
        </span>
        <span class="ml-auto">Click a row for the job</span>
      </p>
    </Box>
  );
};

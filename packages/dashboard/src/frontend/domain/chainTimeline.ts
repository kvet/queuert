import type { UnknownChain, UnknownJob } from "../../shared/types.ts";
import { formatDuration } from "./duration.ts";
import { foldJobs } from "./foldJobs.ts";

export type TimelinePhaseKind =
  | "blocked"
  | "earlier"
  | "waiting"
  | "queued"
  | "ran"
  | "running"
  | "pending"
  | "scheduled"
  | "workerless"
  | "loop";

export type TimelinePhase = { kind: TimelinePhaseKind; start: number; end: number };

export type TimelineSpan = {
  key: string;
  typeName: string;
  jobs: UnknownJob[];
  start: number;
  end: number;
  phases: TimelinePhase[];
  attemptEnd: { at: number; error: boolean } | null;
  earlierAttempts: number;
  scheduledFor: number | null;
  loopTicks: number[];
};

export type TimelineLane = {
  chain: UnknownChain;
  start: number;
  end: number;
  startedEarlier: boolean;
  last: boolean;
  jobs: TimelineSpan[] | null;
  moreJobs: boolean;
};

export type TimelineBlockerGroup = {
  jobId: string;
  typeName: string;
  unblockAt: number | null;
  lanes: TimelineLane[];
};

export type TimelineGap = {
  afterKey: string;
  fromIndex: number;
  toIndex: number | null;
  start: number;
  end: number;
};

export type ChainTimeline = {
  start: number;
  end: number;
  spans: TimelineSpan[];
  blockerGroups: TimelineBlockerGroup[];
  gap: TimelineGap | null;
  events: number[];
};

const completedAtOf = (chain: UnknownChain): number | null =>
  chain.status === "completed" ? chain.completedAt.getTime() : null;

const jobSpan = (
  job: UnknownJob,
  blockers: UnknownChain[],
  previousEnd: number | null,
  now: number,
): TimelineSpan => {
  const created = job.createdAt.getTime();
  const start = previousEnd !== null && previousEnd > created ? previousEnd : created;
  const end =
    job.status === "completed" ? Math.max(start, job.completedAt.getTime()) : Math.max(start, now);
  const clamp = (at: number) => Math.min(end, Math.max(start, at));
  const phases: TimelinePhase[] = [];
  const push = (kind: TimelinePhaseKind, from: number, to: number) => {
    const phaseStart = clamp(from);
    const phaseEnd = clamp(to);
    if (phaseEnd > phaseStart) phases.push({ kind, start: phaseStart, end: phaseEnd });
  };
  const span: TimelineSpan = {
    key: `job:${job.id}`,
    typeName: job.typeName,
    jobs: [job],
    start,
    end,
    phases,
    attemptEnd: null,
    earlierAttempts: 0,
    scheduledFor: null,
    loopTicks: [],
  };

  if (job.status === "completed" && job.completedBy === null) {
    push("workerless", start, end);
    return span;
  }
  const scheduled = job.scheduledAt.getTime();
  if (job.status === "blocked") {
    push("waiting", start, scheduled);
    push("blocked", Math.max(start, scheduled), end);
    return span;
  }

  let cursor = start;
  const blockerEnds = blockers.map(completedAtOf);
  if (blockerEnds.length > 0 && !blockerEnds.includes(null)) {
    const unblockAt = Math.max(...(blockerEnds as number[]));
    if (unblockAt > start) {
      push("blocked", start, unblockAt);
      cursor = clamp(unblockAt);
    }
  }

  const lastAttemptAt = job.lastAttemptAt?.getTime() ?? null;
  if (lastAttemptAt !== null) {
    span.attemptEnd = { at: clamp(lastAttemptAt), error: job.lastAttemptError !== null };
    span.earlierAttempts =
      job.status === "running" || job.status === "completed" ? job.attempt - 1 : job.attempt;
    if (lastAttemptAt > cursor) {
      push("earlier", cursor, lastAttemptAt);
      cursor = clamp(lastAttemptAt);
    }
  }

  switch (job.status) {
    case "pending":
      if (scheduled > now) {
        span.scheduledFor = scheduled;
        push("scheduled", cursor, end);
      } else {
        push("waiting", cursor, scheduled);
        push("pending", Math.max(cursor, scheduled), end);
      }
      break;
    case "running": {
      const attemptAt = job.attemptAt.getTime();
      push("waiting", cursor, scheduled);
      push("queued", Math.max(cursor, scheduled), attemptAt);
      push("running", Math.max(cursor, attemptAt), end);
      break;
    }
    case "completed":
      push("waiting", cursor, scheduled);
      push("ran", Math.max(cursor, scheduled), end);
      break;
  }
  return span;
};

export const buildChainTimeline = (input: {
  jobs: UnknownJob[];
  jobBlockers: Record<string, UnknownChain[]>;
  tail: UnknownJob | null;
  moreAfter: { end: number } | null;
  blockerChainJobs?: Record<
    string,
    { jobs: UnknownJob[]; jobBlockers: Record<string, UnknownChain[]>; more: boolean }
  >;
  now: number;
}): ChainTimeline => {
  const loaded = input.jobs;
  const last = loaded.at(-1);
  const tailMissing =
    input.tail !== null && last !== undefined && !loaded.some((job) => job.id === input.tail!.id);
  const sequence = tailMissing ? [...loaded, input.tail!] : loaded;
  const gapBefore =
    tailMissing && input.tail!.chainIndex > last.chainIndex + 1 ? input.tail!.id : null;

  const spans: TimelineSpan[] = [];
  const blockerGroups: TimelineBlockerGroup[] = [];
  let gap: TimelineGap | null = null;
  let previousEnd: number | null = null;

  const entries = foldJobs(sequence, input.jobBlockers);
  for (let index = 0; index < entries.length; index++) {
    const entry = entries[index];
    if (entry.kind === "fold") {
      const members = entry.jobs.map((job) => {
        const span = jobSpan(job, [], previousEnd, input.now);
        previousEnd = span.end;
        return span;
      });
      const start = members[0].start;
      const loopEnd = members.at(-1)!.end;
      const next = entries[index + 1];
      const current: TimelineSpan | null =
        next?.kind === "job" &&
        next.job.typeName === entry.typeName &&
        next.job.id !== gapBefore &&
        (input.jobBlockers[next.job.id]?.length ?? 0) === 0
          ? jobSpan(next.job, [], previousEnd, input.now)
          : null;
      if (current !== null) {
        index++;
        previousEnd = current.end;
      }
      spans.push({
        key: `fold:${entry.jobs[0].id}`,
        typeName: entry.typeName,
        jobs: current === null ? entry.jobs : [...entry.jobs, ...current.jobs],
        start,
        end: current?.end ?? loopEnd,
        phases: [{ kind: "loop", start, end: loopEnd }, ...(current?.phases ?? [])],
        attemptEnd: current?.attemptEnd ?? null,
        earlierAttempts: current?.earlierAttempts ?? 0,
        scheduledFor: current?.scheduledFor ?? null,
        loopTicks: members.map((member) => member.start),
      });
      continue;
    }

    const job = entry.job;
    if (job.id === gapBefore) {
      const previous = spans.at(-1)!;
      gap = {
        afterKey: previous.key,
        fromIndex: last!.chainIndex + 1,
        toIndex: job.chainIndex - 1,
        start: previous.end,
        end: Math.max(previous.end, job.createdAt.getTime()),
      };
      previousEnd = null;
    }
    const blockers = input.jobBlockers[job.id] ?? [];
    const span = jobSpan(job, blockers, previousEnd, input.now);
    spans.push(span);
    previousEnd = span.end;

    if (blockers.length > 0) {
      const ends = blockers.map(completedAtOf);
      const unblockAt = ends.includes(null) ? null : Math.max(...(ends as number[]));
      const lastChain =
        unblockAt === null
          ? undefined
          : blockers.find((chain) => completedAtOf(chain) === unblockAt);
      blockerGroups.push({
        jobId: job.id,
        typeName: job.typeName,
        unblockAt,
        lanes: blockers.map((chain) => {
          const loadedJobs = input.blockerChainJobs?.[chain.id];
          return {
            chain,
            start: chain.createdAt.getTime(),
            end: completedAtOf(chain) ?? input.now,
            startedEarlier: false,
            last: chain === lastChain,
            jobs:
              loadedJobs === undefined
                ? null
                : buildChainTimeline({
                    jobs: loadedJobs.jobs,
                    jobBlockers: loadedJobs.jobBlockers,
                    tail: null,
                    moreAfter: null,
                    now: input.now,
                  }).spans,
            moreJobs: loadedJobs?.more ?? false,
          };
        }),
      });
    }
  }

  if (gap === null && input.moreAfter !== null && spans.length > 0) {
    const previous = spans.at(-1)!;
    gap = {
      afterKey: previous.key,
      fromIndex: last!.chainIndex + 1,
      toIndex: null,
      start: previous.end,
      end: Math.max(previous.end, input.moreAfter.end),
    };
  }

  const start = spans.length > 0 ? spans[0].start : input.now;
  const end = Math.max(start, ...spans.map((span) => span.end), gap?.end ?? start);

  for (const group of blockerGroups) {
    for (const lane of group.lanes) {
      lane.startedEarlier = lane.start < start;
      lane.start = Math.max(lane.start, start);
      lane.end = Math.min(Math.max(lane.end, lane.start), end);
    }
  }

  const spanEvents = (span: TimelineSpan) => [
    span.start,
    span.end,
    ...span.phases.flatMap((phase) => [phase.start, phase.end]),
    ...span.loopTicks,
  ];
  const events = [
    ...new Set(
      [
        ...spans.flatMap(spanEvents),
        ...blockerGroups.flatMap((group) =>
          group.lanes.flatMap((lane) => [
            lane.start,
            lane.end,
            ...(lane.jobs ?? []).flatMap(spanEvents),
          ]),
        ),
      ].filter((at) => at >= start && at <= end),
    ),
  ].sort((a, b) => a - b);

  return { start, end, spans, blockerGroups, gap, events };
};

export type TimelineNote = { tone: "error" | "blocked" | "pending" | "muted"; text: string };

export type TimelineRow =
  | { kind: "job"; key: string; number: number; span: TimelineSpan; notes: TimelineNote[] }
  | { kind: "blockers"; key: string; group: TimelineBlockerGroup }
  | { kind: "blocker"; key: string; group: TimelineBlockerGroup; lane: TimelineLane; open: boolean }
  | { kind: "blockerJob"; key: string; lane: TimelineLane; span: TimelineSpan }
  | { kind: "blockerJobsLoading"; key: string; lane: TimelineLane }
  | { kind: "blockerJobsMore"; key: string; lane: TimelineLane }
  | { kind: "moreBlockers"; key: string; group: TimelineBlockerGroup; hidden: number }
  | { kind: "gap"; key: string; gap: TimelineGap };

const SHOWN_LANES = 5;

const spanNotes = (span: TimelineSpan, now: number): TimelineNote[] => {
  const job = span.jobs.at(-1)!;
  const notes: TimelineNote[] = [];
  const blocked = span.phases.find((phase) => phase.kind === "blocked");
  if (blocked !== undefined) {
    notes.push({
      tone: "blocked",
      text: `${job.status === "blocked" ? "blocked" : "waited"} ${formatDuration(blocked.end - blocked.start)}`,
    });
  }
  if (span.earlierAttempts > 0) {
    notes.push({
      tone: span.attemptEnd?.error ? "error" : "muted",
      text: `${job.attempt} ${job.attempt === 1 ? "attempt" : "attempts"}`,
    });
  }
  if (span.scheduledFor !== null) {
    notes.push({
      tone: "pending",
      text: `${span.phases[0]?.kind === "loop" ? "next poll" : "runs"} in ${formatDuration(span.scheduledFor - now)}`,
    });
  }
  if (span.phases.some((phase) => phase.kind === "workerless")) {
    notes.push({ tone: "muted", text: "completed without a worker" });
  }
  return notes;
};

export const timelineRows = (
  timeline: ChainTimeline,
  options: {
    openBlockers: ReadonlySet<string>;
    openGroups: ReadonlySet<string>;
    now: number;
  },
): TimelineRow[] => {
  const rows: TimelineRow[] = [];
  for (const span of timeline.spans) {
    rows.push({
      kind: "job",
      key: span.key,
      number: span.jobs[0].chainIndex + 1,
      span,
      notes: spanNotes(span, options.now),
    });
    const group = timeline.blockerGroups.find(
      (candidate) => span.jobs.length === 1 && candidate.jobId === span.jobs[0].id,
    );
    if (group !== undefined) {
      rows.push({ kind: "blockers", key: `blockers:${group.jobId}`, group });
      const lanes =
        options.openGroups.has(group.jobId) || group.lanes.length <= SHOWN_LANES + 1
          ? group.lanes
          : group.lanes.filter((lane, index) => index < SHOWN_LANES || lane.last);
      for (const lane of lanes) {
        const open =
          options.openBlockers.has(lane.chain.id) &&
          !(
            lane.jobs !== null &&
            lane.jobs.length === 1 &&
            lane.jobs[0].jobs.length === 1 &&
            !lane.moreJobs
          );
        const key = `blocker:${group.jobId}:${lane.chain.id}`;
        rows.push({ kind: "blocker", key, group, lane, open });
        if (!open) continue;
        if (lane.jobs === null) {
          rows.push({ kind: "blockerJobsLoading", key: `${key}:loading`, lane });
          continue;
        }
        for (const jobSpanOfLane of lane.jobs) {
          rows.push({
            kind: "blockerJob",
            key: `${key}:${jobSpanOfLane.key}`,
            lane,
            span: jobSpanOfLane,
          });
        }
        if (lane.moreJobs) rows.push({ kind: "blockerJobsMore", key: `${key}:more`, lane });
      }
      if (lanes.length < group.lanes.length) {
        rows.push({
          kind: "moreBlockers",
          key: `more-blockers:${group.jobId}`,
          group,
          hidden: group.lanes.length - lanes.length,
        });
      }
    }
    if (timeline.gap !== null && timeline.gap.afterKey === span.key) {
      rows.push({ kind: "gap", key: "gap", gap: timeline.gap });
    }
  }
  return rows;
};

export type TimeScale = {
  width: number;
  x: (at: number) => number;
  breaks: { x: number; start: number; end: number; notLoaded: boolean }[];
  ticks: number[];
};

const BREAK_WIDTH = 32;
export const TICK_GAP = 128;
const TICK_STEPS = [
  1, 2, 5, 10, 20, 50, 100, 200, 500, 1_000, 2_000, 5_000, 10_000, 30_000, 60_000, 120_000, 300_000,
  600_000, 1_800_000, 3_600_000, 7_200_000, 21_600_000, 43_200_000, 86_400_000,
];

export const timeScale = (input: {
  start: number;
  end: number;
  events: number[];
  notLoaded: { start: number; end: number } | null;
  width: number;
}): TimeScale => {
  const total = Math.max(1, input.end - input.start);
  const points = [
    ...new Set([
      input.start,
      input.end,
      ...input.events,
      ...(input.notLoaded ? [input.notLoaded.start, input.notLoaded.end] : []),
    ]),
  ]
    .filter((at) => at >= input.start && at <= input.end)
    .sort((a, b) => a - b);
  const intervals = points.slice(1).map((at, index) => ({ start: points[index], end: at }));
  const lengths = intervals
    .map((interval) => interval.end - interval.start)
    .filter((length) => length > 0)
    .sort((a, b) => a - b);
  const median = lengths.length > 0 ? lengths[Math.floor(lengths.length / 2)] : 0;

  const segments = intervals.map((interval) => {
    const length = interval.end - interval.start;
    const notLoaded =
      input.notLoaded !== null &&
      interval.start >= input.notLoaded.start &&
      interval.end <= input.notLoaded.end &&
      length > 0;
    const quiet = lengths.length >= 3 && length > total * 0.1 && length > median * 10;
    return { ...interval, compressed: notLoaded || quiet, notLoaded };
  });

  const compressedCount = segments.filter((segment) => segment.compressed).length;
  const linearTotal = segments
    .filter((segment) => !segment.compressed)
    .reduce((sum, segment) => sum + (segment.end - segment.start), 0);
  const linearWidth = Math.max(0, input.width - compressedCount * BREAK_WIDTH);
  const perMs = linearTotal > 0 ? linearWidth / linearTotal : 0;

  const placed: { start: number; end: number; x0: number; x1: number; compressed: boolean }[] = [];
  const breaks: TimeScale["breaks"] = [];
  let x = 0;
  for (const segment of segments) {
    const width = segment.compressed ? BREAK_WIDTH : (segment.end - segment.start) * perMs;
    placed.push({
      start: segment.start,
      end: segment.end,
      x0: x,
      x1: x + width,
      compressed: segment.compressed,
    });
    if (segment.compressed) {
      breaks.push({ x, start: segment.start, end: segment.end, notLoaded: segment.notLoaded });
    }
    x += width;
  }

  const xOf = (at: number): number => {
    if (at <= input.start || placed.length === 0) return 0;
    const segment = placed.find((candidate) => at <= candidate.end) ?? placed.at(-1)!;
    const length = segment.end - segment.start;
    if (length <= 0) return segment.x0;
    return (
      segment.x0 +
      ((Math.min(at, segment.end) - segment.start) / length) * (segment.x1 - segment.x0)
    );
  };
  const step = TICK_STEPS.find((candidate) => candidate * perMs >= TICK_GAP) ?? TICK_STEPS.at(-1)!;
  const ticks: number[] = [];
  for (const segment of placed) {
    if (segment.compressed) continue;
    for (let at = Math.ceil(segment.start / step) * step; at <= segment.end; at += step) {
      if (ticks.length === 0 || xOf(at) - xOf(ticks.at(-1)!) >= TICK_GAP) ticks.push(at);
    }
  }

  return { width: x, x: xOf, breaks, ticks };
};

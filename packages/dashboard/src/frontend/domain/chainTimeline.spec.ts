import { describe, expect, it } from "vitest";

import type { UnknownChain } from "../../shared/types.ts";
import { TICK_GAP, buildChainTimeline, timeScale, timelineRows } from "./chainTimeline.ts";
import {
  blockedJob,
  continuedJob,
  pendingJob,
  runningJob,
  tailJob,
} from "./fixtures.spec-helper.ts";

const completedChain = (id: string, createdAt: number, completedAt: number): UnknownChain => ({
  id,
  typeName: id,
  input: null,
  createdAt: new Date(createdAt),
  dueSince: new Date(createdAt),
  priority: 0,
  identityKey: null,
  overdueAt: null,
  status: "completed",
  output: null,
  completedAt: new Date(completedAt),
});

const runningChain = (id: string, createdAt: number): UnknownChain => ({
  id,
  typeName: id,
  input: null,
  createdAt: new Date(createdAt),
  dueSince: new Date(createdAt),
  priority: 0,
  identityKey: null,
  overdueAt: null,
  status: "running",
});

const phases = (timeline: ReturnType<typeof buildChainTimeline>, index = 0) =>
  timeline.spans[index].phases.map((phase) => [phase.kind, phase.start, phase.end]);

describe("buildChainTimeline", () => {
  it("splits a completed job into waiting for its schedule and queued and ran", () => {
    const timeline = buildChainTimeline({
      jobs: [
        tailJob("a", {
          createdAt: new Date(0),
          scheduledAt: new Date(1000),
          completedAt: new Date(3000),
        }),
      ],
      jobBlockers: {},
      tail: null,
      moreAfter: null,
      now: 10_000,
    });

    expect(phases(timeline)).toEqual([
      ["waiting", 0, 1000],
      ["ran", 1000, 3000],
    ]);
    expect(timeline.start).toBe(0);
    expect(timeline.end).toBe(3000);
  });

  it("ends the blocked phase when the last blocker chain completed and marks that lane", () => {
    const timeline = buildChainTimeline({
      jobs: [
        tailJob("a", {
          createdAt: new Date(0),
          scheduledAt: new Date(4000),
          completedAt: new Date(6000),
        }),
      ],
      jobBlockers: { a: [completedChain("x", 0, 2000), completedChain("y", 500, 4000)] },
      tail: null,
      moreAfter: null,
      now: 10_000,
    });

    expect(phases(timeline)).toEqual([
      ["blocked", 0, 4000],
      ["ran", 4000, 6000],
    ]);
    expect(timeline.blockerGroups[0].unblockAt).toBe(4000);
    expect(timeline.blockerGroups[0].lanes.map((lane) => lane.last)).toEqual([false, true]);
  });

  it("draws no blocked phase when every blocker completed before the job existed", () => {
    const timeline = buildChainTimeline({
      jobs: [
        tailJob("a", {
          createdAt: new Date(5000),
          scheduledAt: new Date(5000),
          completedAt: new Date(6000),
        }),
      ],
      jobBlockers: { a: [completedChain("x", 0, 1000)] },
      tail: null,
      moreAfter: null,
      now: 10_000,
    });

    expect(phases(timeline)).toEqual([["ran", 5000, 6000]]);
    expect(timeline.blockerGroups[0].lanes[0]).toMatchObject({
      startedEarlier: true,
      start: 5000,
      end: 5000,
    });
  });

  it("draws a currently blocked job scheduled later as waiting for its schedule and then blocked", () => {
    const timeline = buildChainTimeline({
      jobs: [blockedJob({ id: "a", createdAt: new Date(1000), scheduledAt: new Date(3000) })],
      jobBlockers: { a: [runningChain("x", 0)] },
      tail: null,
      moreAfter: null,
      now: 5000,
    });

    expect(phases(timeline)).toEqual([
      ["waiting", 1000, 3000],
      ["blocked", 3000, 5000],
    ]);
  });

  it("keeps the blocked phase of a job unblocked and then retried with backoff", () => {
    const timeline = buildChainTimeline({
      jobs: [
        tailJob("a", {
          createdAt: new Date(0),
          attempt: 2,
          lastAttemptAt: new Date(3000),
          scheduledAt: new Date(6000),
          completedAt: new Date(7000),
        }),
      ],
      jobBlockers: { a: [completedChain("x", 0, 2000)] },
      tail: null,
      moreAfter: null,
      now: 10_000,
    });

    expect(phases(timeline)).toEqual([
      ["blocked", 0, 2000],
      ["earlier", 2000, 3000],
      ["waiting", 3000, 6000],
      ["ran", 6000, 7000],
    ]);
  });

  it("draws a job blocked at its claim and then unblocked as blocked from its start to the unblock", () => {
    const timeline = buildChainTimeline({
      jobs: [
        pendingJob({
          id: "a",
          createdAt: new Date(0),
          scheduledAt: new Date(4000),
        }),
      ],
      jobBlockers: { a: [completedChain("x", 0, 4000)] },
      tail: null,
      moreAfter: null,
      now: 5000,
    });

    expect(phases(timeline)).toEqual([
      ["blocked", 0, 4000],
      ["pending", 4000, 5000],
    ]);
  });

  it("keeps a still-blocked job blocked until now", () => {
    const timeline = buildChainTimeline({
      jobs: [blockedJob({ id: "a", createdAt: new Date(1000) })],
      jobBlockers: { a: [runningChain("x", 0)] },
      tail: null,
      moreAfter: null,
      now: 5000,
    });

    expect(phases(timeline)).toEqual([["blocked", 1000, 5000]]);
    expect(timeline.blockerGroups[0].lanes[0]).toMatchObject({
      start: 1000,
      end: 5000,
      startedEarlier: true,
    });
  });

  it("draws earlier attempts up to the last attempt end, then the backoff, then the last attempt", () => {
    const timeline = buildChainTimeline({
      jobs: [
        tailJob("a", {
          createdAt: new Date(0),
          attempt: 3,
          lastAttemptAt: new Date(4000),
          scheduledAt: new Date(6000),
          completedAt: new Date(7000),
        }),
      ],
      jobBlockers: {},
      tail: null,
      moreAfter: null,
      now: 10_000,
    });

    expect(phases(timeline)).toEqual([
      ["earlier", 0, 4000],
      ["waiting", 4000, 6000],
      ["ran", 6000, 7000],
    ]);
    expect(timeline.spans[0].earlierAttempts).toBe(2);
    expect(timeline.spans[0].attemptEnd).toEqual({ at: 4000, error: false });
  });

  it("marks the last attempt end as an error only when the attempt stored one", () => {
    const failed = buildChainTimeline({
      jobs: [
        pendingJob({
          id: "a",
          attempt: 1,
          lastAttemptAt: new Date(1000),
          lastAttemptError: "boom",
          scheduledAt: new Date(2000),
        }),
      ],
      jobBlockers: {},
      tail: null,
      moreAfter: null,
      now: 3000,
    });

    expect(failed.spans[0].attemptEnd).toEqual({ at: 1000, error: true });
    expect(failed.spans[0].earlierAttempts).toBe(1);
    expect(phases(failed)).toEqual([
      ["earlier", 0, 1000],
      ["waiting", 1000, 2000],
      ["pending", 2000, 3000],
    ]);
  });

  it("draws a future schedule as scheduled up to now", () => {
    const timeline = buildChainTimeline({
      jobs: [pendingJob({ id: "a", scheduledAt: new Date(60_000) })],
      jobBlockers: {},
      tail: null,
      moreAfter: null,
      now: 5000,
    });

    expect(phases(timeline)).toEqual([["scheduled", 0, 5000]]);
    expect(timeline.spans[0].scheduledFor).toBe(60_000);
  });

  it("splits a running job into queued and running", () => {
    const timeline = buildChainTimeline({
      jobs: [runningJob({ id: "a", scheduledAt: new Date(0), attemptAt: new Date(2000) })],
      jobBlockers: {},
      tail: null,
      moreAfter: null,
      now: 5000,
    });

    expect(phases(timeline)).toEqual([
      ["queued", 0, 2000],
      ["running", 2000, 5000],
    ]);
  });

  it("draws a workerless completion as one phase whatever the job's schedule", () => {
    const timeline = buildChainTimeline({
      jobs: [
        tailJob("a", {
          createdAt: new Date(0),
          scheduledAt: new Date(60_000),
          completedAt: new Date(2000),
          completedBy: null,
        }),
      ],
      jobBlockers: { a: [runningChain("x", 0)] },
      tail: null,
      moreAfter: null,
      now: 5000,
    });

    expect(phases(timeline)).toEqual([["workerless", 0, 2000]]);
  });

  it("starts a continuation at its predecessor's end when its createdAt falls just before it", () => {
    const timeline = buildChainTimeline({
      jobs: [
        continuedJob("a", {
          createdAt: new Date(0),
          scheduledAt: new Date(0),
          completedAt: new Date(1000),
        }),
        tailJob("b", {
          chainIndex: 1,
          createdAt: new Date(998),
          scheduledAt: new Date(998),
          completedAt: new Date(2000),
        }),
      ],
      jobBlockers: {},
      tail: null,
      moreAfter: null,
      now: 5000,
    });

    expect(phases(timeline, 1)).toEqual([["ran", 1000, 2000]]);
  });

  it("folds a polling loop into one span with a tick per job", () => {
    const jobs = [0, 1, 2].map((index) =>
      continuedJob(`p${index}`, {
        chainIndex: index,
        createdAt: new Date(index * 1000),
        scheduledAt: new Date(index * 1000),
        completedAt: new Date(index * 1000 + 1000),
      }),
    );
    const timeline = buildChainTimeline({
      jobs: [
        ...jobs,
        tailJob("done", {
          chainIndex: 3,
          typeName: "notify",
          createdAt: new Date(3000),
          scheduledAt: new Date(3000),
          completedAt: new Date(3500),
        }),
      ],
      jobBlockers: {},
      tail: null,
      moreAfter: null,
      now: 5000,
    });

    expect(timeline.spans[0]).toMatchObject({
      key: "fold:p0",
      start: 0,
      end: 3000,
      loopTicks: [0, 1000, 2000],
    });
    expect(timeline.spans.map((span) => span.key)).toEqual(["fold:p0", "job:done"]);
  });

  it("folds the current job of a polling loop into the loop's span", () => {
    const polls = [0, 1, 2].map((index) =>
      continuedJob(`p${index}`, {
        chainIndex: index,
        createdAt: new Date(index * 1000),
        scheduledAt: new Date(index * 1000),
        completedAt: new Date(index * 1000 + 1000),
      }),
    );
    const timeline = buildChainTimeline({
      jobs: [
        ...polls,
        pendingJob({
          id: "p3",
          chainIndex: 3,
          createdAt: new Date(3000),
          scheduledAt: new Date(60_000),
        }),
      ],
      jobBlockers: {},
      tail: null,
      moreAfter: null,
      now: 5000,
    });

    expect(timeline.spans).toHaveLength(1);
    expect(timeline.spans[0]).toMatchObject({
      key: "fold:p0",
      start: 0,
      end: 5000,
      loopTicks: [0, 1000, 2000],
      scheduledFor: 60_000,
    });
    expect(phases(timeline)).toEqual([
      ["loop", 0, 3000],
      ["scheduled", 3000, 5000],
    ]);
    expect(timeline.spans[0].jobs.map((job) => job.id)).toEqual(["p0", "p1", "p2", "p3"]);
  });

  it("keeps a job of the loop's type that waited on blockers out of the fold", () => {
    const polls = [0, 1, 2].map((index) =>
      continuedJob(`p${index}`, {
        chainIndex: index,
        createdAt: new Date(index * 1000),
        scheduledAt: new Date(index * 1000),
        completedAt: new Date(index * 1000 + 1000),
      }),
    );
    const timeline = buildChainTimeline({
      jobs: [...polls, blockedJob({ id: "p3", chainIndex: 3, createdAt: new Date(3000) })],
      jobBlockers: { p3: [runningChain("x", 3000)] },
      tail: null,
      moreAfter: null,
      now: 5000,
    });

    expect(timeline.spans.map((span) => span.key)).toEqual(["fold:p0", "job:p3"]);
  });

  it("appends an unloaded tail after a labelled gap", () => {
    const timeline = buildChainTimeline({
      jobs: [
        continuedJob("a", {
          createdAt: new Date(0),
          scheduledAt: new Date(0),
          completedAt: new Date(1000),
        }),
      ],
      jobBlockers: {},
      tail: runningJob({
        id: "z",
        chainIndex: 9,
        createdAt: new Date(50_000),
        scheduledAt: new Date(50_000),
        attemptAt: new Date(50_000),
      }),
      moreAfter: null,
      now: 60_000,
    });

    expect(timeline.gap).toEqual({
      afterKey: "job:a",
      fromIndex: 1,
      toIndex: 8,
      start: 1000,
      end: 50_000,
    });
    expect(timeline.spans.map((span) => span.key)).toEqual(["job:a", "job:z"]);
    expect(timeline.end).toBe(60_000);
  });

  it("marks an open gap when a completed chain has more jobs than are loaded", () => {
    const timeline = buildChainTimeline({
      jobs: [
        continuedJob("a", {
          createdAt: new Date(0),
          scheduledAt: new Date(0),
          completedAt: new Date(1000),
        }),
      ],
      jobBlockers: {},
      tail: null,
      moreAfter: { end: 9000 },
      now: 60_000,
    });

    expect(timeline.gap).toEqual({
      afterKey: "job:a",
      fromIndex: 1,
      toIndex: null,
      start: 1000,
      end: 9000,
    });
    expect(timeline.end).toBe(9000);
  });
});

describe("timelineRows", () => {
  const options = { openBlockers: new Set<string>(), openGroups: new Set<string>(), now: 10_000 };

  it("numbers job rows by their place in the chain and notes waits and attempts", () => {
    const timeline = buildChainTimeline({
      jobs: [
        continuedJob("a", {
          createdAt: new Date(0),
          attempt: 2,
          lastAttemptAt: new Date(500),
          lastAttemptError: "boom",
          scheduledAt: new Date(1000),
          completedAt: new Date(2000),
        }),
        tailJob("b", {
          chainIndex: 1,
          createdAt: new Date(2000),
          scheduledAt: new Date(5000),
          completedAt: new Date(6000),
        }),
      ],
      jobBlockers: { b: [completedChain("x", 2000, 5000)] },
      tail: null,
      moreAfter: null,
      now: 10_000,
    });

    const rows = timelineRows(timeline, options);
    expect(rows.map((row) => row.kind)).toEqual(["job", "job", "blockers", "blocker"]);
    expect(rows[0]).toMatchObject({
      number: 1,
      notes: [{ tone: "error", text: "2 attempts" }],
    });
    expect(rows[1]).toMatchObject({ number: 2, notes: [{ tone: "blocked", text: "waited 3.0s" }] });
    expect(rows[3]).toMatchObject({ lane: { last: true, start: 2000, end: 5000 }, open: false });
  });

  it("marks an attempt that ended without an error in a neutral tone", () => {
    const timeline = buildChainTimeline({
      jobs: [
        tailJob("a", {
          attempt: 3,
          lastAttemptAt: new Date(500),
          scheduledAt: new Date(1000),
          completedAt: new Date(2000),
        }),
      ],
      jobBlockers: {},
      tail: null,
      moreAfter: null,
      now: 10_000,
    });

    expect(timelineRows(timeline, options)[0]).toMatchObject({
      notes: [{ tone: "muted", text: "3 attempts" }],
    });
  });

  it("says a still-blocked job is blocked and when a loop polls next", () => {
    const blocked = buildChainTimeline({
      jobs: [blockedJob({ id: "a", createdAt: new Date(1000) })],
      jobBlockers: { a: [runningChain("x", 0)] },
      tail: null,
      moreAfter: null,
      now: 5000,
    });
    expect(timelineRows(blocked, { ...options, now: 5000 })[0]).toMatchObject({
      notes: [{ tone: "blocked", text: "blocked 4.0s" }],
    });

    const polls = [0, 1, 2].map((index) =>
      continuedJob(`p${index}`, {
        chainIndex: index,
        createdAt: new Date(index * 1000),
        scheduledAt: new Date(index * 1000),
        completedAt: new Date(index * 1000 + 1000),
      }),
    );
    const loop = buildChainTimeline({
      jobs: [
        ...polls,
        pendingJob({
          id: "p3",
          chainIndex: 3,
          createdAt: new Date(3000),
          scheduledAt: new Date(365_000),
        }),
      ],
      jobBlockers: {},
      tail: null,
      moreAfter: null,
      now: 5000,
    });
    expect(timelineRows(loop, { ...options, now: 5000 })[0]).toMatchObject({
      number: 1,
      notes: [{ tone: "pending", text: "next poll in 6m" }],
    });
  });

  it("expands an open blocker chain into its jobs, or a loading row until they arrive", () => {
    const input = {
      jobs: [
        tailJob("a", {
          createdAt: new Date(0),
          scheduledAt: new Date(4000),
          completedAt: new Date(6000),
        }),
      ],
      jobBlockers: { a: [completedChain("x", 0, 2000), completedChain("y", 0, 4000)] },
      tail: null,
      moreAfter: null,
      now: 10_000,
    };
    const open = { ...options, openBlockers: new Set(["y"]) };

    expect(timelineRows(buildChainTimeline(input), open).map((row) => row.kind)).toEqual([
      "job",
      "blockers",
      "blocker",
      "blocker",
      "blockerJobsLoading",
    ]);

    const loaded = buildChainTimeline({
      ...input,
      blockerChainJobs: {
        y: {
          jobs: [
            continuedJob("y1", {
              chainId: "y",
              createdAt: new Date(0),
              scheduledAt: new Date(0),
              completedAt: new Date(1500),
            }),
            tailJob("y2", {
              chainId: "y",
              chainIndex: 1,
              createdAt: new Date(1500),
              scheduledAt: new Date(1500),
              completedAt: new Date(4000),
            }),
          ],
          jobBlockers: {},
          more: true,
        },
      },
    });
    const rows = timelineRows(loaded, open);
    expect(rows.map((row) => row.kind)).toEqual([
      "job",
      "blockers",
      "blocker",
      "blocker",
      "blockerJob",
      "blockerJob",
      "blockerJobsMore",
    ]);
    expect(rows[3]).toMatchObject({ open: true, lane: { last: true } });
    expect(loaded.events).toContain(1500);
  });

  it("shows the first blocker chains and the one that finished last, and folds the rest", () => {
    const chains = Array.from({ length: 9 }, (_, index) =>
      completedChain(`c${index}`, 0, index === 7 ? 4000 : 1000 + index),
    );
    const timeline = buildChainTimeline({
      jobs: [
        tailJob("a", {
          createdAt: new Date(0),
          scheduledAt: new Date(4000),
          completedAt: new Date(6000),
        }),
      ],
      jobBlockers: { a: chains },
      tail: null,
      moreAfter: null,
      now: 10_000,
    });

    const folded = timelineRows(timeline, options);
    expect(folded.flatMap((row) => (row.kind === "blocker" ? [row.lane.chain.id] : []))).toEqual([
      "c0",
      "c1",
      "c2",
      "c3",
      "c4",
      "c7",
    ]);
    expect(folded.at(-1)).toMatchObject({ kind: "moreBlockers", hidden: 3 });

    const all = timelineRows(timeline, { ...options, openGroups: new Set(["a"]) });
    expect(all.filter((row) => row.kind === "blocker")).toHaveLength(9);
    expect(all.some((row) => row.kind === "moreBlockers")).toBe(false);
  });

  it("places the gap row after the last loaded job", () => {
    const timeline = buildChainTimeline({
      jobs: [
        continuedJob("a", {
          createdAt: new Date(0),
          scheduledAt: new Date(0),
          completedAt: new Date(1000),
        }),
      ],
      jobBlockers: {},
      tail: runningJob({
        id: "z",
        chainIndex: 9,
        createdAt: new Date(50_000),
        scheduledAt: new Date(50_000),
        attemptAt: new Date(50_000),
      }),
      moreAfter: null,
      now: 60_000,
    });

    expect(
      timelineRows(timeline, { ...options, now: 60_000 }).map((row) =>
        row.kind === "job" ? row.number : row.kind,
      ),
    ).toEqual([1, "gap", 10]);
  });
});

describe("timeScale", () => {
  it("maps time linearly when nothing is quiet", () => {
    const scale = timeScale({
      start: 0,
      end: 1000,
      events: [250, 500],
      notLoaded: null,
      width: 400,
    });

    expect(scale.x(500)).toBe(200);
    expect(scale.breaks).toEqual([]);
  });

  it("compresses a long quiet stretch into a break and keeps the rest proportional", () => {
    const scale = timeScale({
      start: 0,
      end: 10_000_000,
      events: [1000, 2000, 3000, 9_999_000],
      notLoaded: null,
      width: 1032,
    });

    expect(scale.breaks).toEqual([{ x: 750, start: 3000, end: 9_999_000, notLoaded: false }]);
    expect(scale.x(2000)).toBeCloseTo(500);
    expect(scale.x(10_000_000)).toBeCloseTo(1032);
  });

  it("always compresses the not-loaded stretch", () => {
    const scale = timeScale({
      start: 0,
      end: 3000,
      events: [1000, 2000],
      notLoaded: { start: 1000, end: 2000 },
      width: 232,
    });

    expect(scale.breaks).toEqual([{ x: 100, start: 1000, end: 2000, notLoaded: true }]);
    expect(scale.x(3000)).toBe(232);
  });
  it("spaces ticks at least a label's width apart", () => {
    const scale = timeScale({
      start: 1_700_000_000_920,
      end: 1_700_000_001_090,
      events: [1_700_000_000_973, 1_700_000_001_075],
      notLoaded: null,
      width: 1280,
    });

    expect(scale.ticks.length).toBeGreaterThan(1);
    for (const [index, tick] of scale.ticks.slice(1).entries()) {
      expect(scale.x(tick) - scale.x(scale.ticks[index])).toBeGreaterThanOrEqual(TICK_GAP);
    }
  });
});

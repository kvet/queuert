import { describe, expect, it } from "vitest";

import {
  narrowToHealth,
  narrowToStatuses,
  needsAttention,
  registryNames,
  summarizeTypes,
} from "./typeData.ts";

const count = (value: number) => ({ count: value, hasMore: false });

describe("narrowToStatuses", () => {
  it("keeps only the given statuses and drops types with nothing in them", () => {
    const entries = [
      {
        typeName: "greet",
        counts: [
          { status: "running" as const, count: count(2) },
          { status: "completed" as const, count: count(1) },
        ],
        health: [],
      },
      {
        typeName: "count-step",
        counts: [
          { status: "running" as const, count: count(0) },
          { status: "completed" as const, count: count(4) },
        ],
        health: [],
      },
    ];

    expect(narrowToStatuses(entries, ["running"])).toEqual([
      { typeName: "greet", counts: [{ status: "running", count: count(2) }], health: [] },
    ]);
    expect(narrowToStatuses(entries, ["running", "completed"])).toEqual(entries);
  });

  it("keeps a type's workers", () => {
    const workers = { live: 0, expired: 1, stranded: true };

    expect(
      narrowToStatuses(
        [
          {
            typeName: "ship-order",
            counts: [{ status: "pending", count: count(3) }],
            health: [],
            workers,
          },
        ],
        ["pending"],
      ),
    ).toEqual([
      {
        typeName: "ship-order",
        counts: [{ status: "pending", count: count(3) }],
        health: [],
        workers,
      },
    ]);
  });
});

describe("narrowToHealth", () => {
  it("keeps the types with a nonzero count for the given health", () => {
    const failing = {
      typeName: "sync-to-crm",
      counts: [{ status: "running" as const, count: count(2) }],
      health: [
        { health: "failing" as const, count: count(1) },
        { health: "overdue" as const, count: count(0) },
      ],
    };
    const overdue = {
      typeName: "render-invoice-pdf",
      counts: [{ status: "running" as const, count: count(1) }],
      health: [
        { health: "failing" as const, count: count(0) },
        { health: "overdue" as const, count: count(1) },
      ],
    };
    const unconfigured = {
      typeName: "greet",
      counts: [{ status: "running" as const, count: count(3) }],
      health: [{ health: "failing" as const, count: count(0) }],
    };

    expect(narrowToHealth([failing, overdue, unconfigured], "failing")).toEqual([failing]);
    expect(narrowToHealth([failing, overdue, unconfigured], "overdue")).toEqual([overdue]);
  });

  it("keeps the job types with due jobs and no live worker for no-live-workers", () => {
    const stranded = {
      typeName: "ship-order",
      counts: [{ status: "pending" as const, count: count(3) }],
      health: [],
      workers: { live: 0, expired: 1, stranded: true },
    };
    const worked = {
      typeName: "greet",
      counts: [{ status: "pending" as const, count: count(3) }],
      health: [],
      workers: { live: 1, expired: 0, stranded: false },
    };

    expect(narrowToHealth([stranded, worked], "no-live-workers")).toEqual([stranded]);
  });
});

describe("needsAttention", () => {
  it("flags a type with a nonzero health count or no live worker for its due jobs", () => {
    const counts = [{ status: "pending" as const, count: count(3) }];

    expect(
      needsAttention({
        typeName: "sync-to-crm",
        counts,
        health: [{ health: "failing", count: count(1) }],
      }),
    ).toBe(true);
    expect(
      needsAttention({
        typeName: "ship-order",
        counts,
        health: [],
        workers: { live: 0, expired: 1, stranded: true },
      }),
    ).toBe(true);
    expect(
      needsAttention({
        typeName: "greet",
        counts,
        health: [{ health: "failing", count: count(0) }],
        workers: { live: 2, expired: 0, stranded: false },
      }),
    ).toBe(false);
  });
});

describe("registryNames", () => {
  const registry = [
    {
      typeName: "orders.process",
      entry: true,
      input: {},
      output: null,
      continueWith: [],
      blockers: [],
    },
    {
      typeName: "orders.ship",
      entry: false,
      input: {},
      output: {},
      continueWith: [],
      blockers: [],
    },
    { typeName: "reports.nightly" },
    { typeName: "reports.export", entry: true },
  ];

  it("lists the declared job types with no rows and tags stored names the registry does not declare", () => {
    const { idle, notInRegistry } = registryNames(
      registry,
      ["orders.process", "legacy.import"],
      "job",
    );

    expect(idle).toEqual(["orders.ship", "reports.nightly", "reports.export"]);
    expect(notInRegistry("legacy.import")).toBe(true);
    expect(notInRegistry("orders.process")).toBe(false);
  });

  it("lists the entry types with no rows as idle chain types, described or not", () => {
    expect(registryNames(registry, [], "chain").idle).toEqual(["orders.process", "reports.export"]);
  });

  it("lists only stored names, untagged, when the registry could not be read", () => {
    const { idle, notInRegistry } = registryNames(undefined, ["legacy.import"], "job");

    expect(idle).toEqual([]);
    expect(notInRegistry("legacy.import")).toBe(false);
  });
});

describe("summarizeTypes", () => {
  it("adds up statuses, health, due jobs and stranded types across all types", () => {
    const summary = summarizeTypes(
      [
        {
          typeName: "greet",
          counts: [
            { status: "pending" as const, count: count(2) },
            { status: "running" as const, count: count(1) },
          ],
          health: [{ health: "failing" as const, count: count(3) }],
          due: { count: count(2), oldestAgeMs: 4000 },
          workers: { live: 0, expired: 0, stranded: true },
        },
        {
          typeName: "count-step",
          counts: [
            { status: "pending" as const, count: { count: 10_000, hasMore: true } },
            { status: "running" as const, count: count(0) },
          ],
          health: [{ health: "failing" as const, count: count(0) }],
          due: { count: count(1), oldestAgeMs: 9000 },
        },
        { typeName: "idle", counts: [], health: [] },
      ],
      ["pending", "running"],
    );

    expect(summary).toEqual({
      typeCount: 3,
      total: { count: 10_003, hasMore: true },
      byStatus: [
        { status: "pending", count: { count: 10_002, hasMore: true }, types: 2 },
        { status: "running", count: count(1), types: 1 },
      ],
      health: {
        failing: { present: true, types: 1, count: count(3) },
        overdue: { present: false, types: 0, count: count(0) },
      },
      strandedTypes: 1,
      due: count(3),
      oldestDueAgeMs: 9000,
    });
  });
});

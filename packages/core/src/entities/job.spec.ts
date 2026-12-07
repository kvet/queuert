import { describe, expect, expectTypeOf, it, vi } from "vitest";

import { JobsTypeMismatchError } from "../errors.ts";
import { defineJobTypes } from "../job-types/define-job-types.ts";
import type { StateJobInfo } from "../state-adapter/state-adapter.ts";
import { type Job, assertJobsTypeName, mapStateJobToJob, toStateJobFilter } from "./job.ts";

const chainInfo = {
  id: "chain-1",
  typeName: "test",
  status: "running" as const,
  deduplicationKey: null,
  createdAt: new Date("2026-01-01T00:00:00Z"),
  dueSince: new Date("2026-01-01T00:00:00Z"),
  completedAt: null,
  traceContext: null,
  blocking: false,
};

const pendingJobInfo: StateJobInfo = {
  id: "job-1",
  chainId: "chain-1",
  typeName: "test",
  chainIndex: 0,
  priority: 0,
  input: { value: 1 },
  output: null,
  createdAt: new Date("2026-01-01T00:00:00Z"),
  scheduledAt: new Date("2026-01-01T00:00:00Z"),
  attempt: 0,
  consecutiveFailures: 0,
  lastAttemptAt: null,
  lastAttemptError: null,
  lastRescheduleReason: null,
  attemptAt: null,
  attemptBy: null,
  attemptToken: null,
  completedAt: null,
  completedBy: null,
  continuedToId: null,
  status: "pending",
  traceContext: null,
};

const pendingStateJob = { ...pendingJobInfo, chain: chainInfo };

const runningStateJob = {
  ...pendingStateJob,
  status: "running" as const,
  attempt: 1,
  attemptAt: new Date("2026-01-01T00:00:30Z"),
  attemptBy: "worker-1",
  attemptToken: "attempt-token-1",
};

const mapOne = (stateJob: Parameters<typeof mapStateJobToJob>[0]) =>
  mapStateJobToJob(stateJob, defineJobTypes({}));

describe("mapStateJobToJob", () => {
  it("maps the stored status through, blocked included", () => {
    expect(mapOne(pendingStateJob).status).toBe("pending");
    expect(mapOne({ ...pendingStateJob, status: "blocked" }).status).toBe("blocked");
    expect(
      mapOne({
        ...pendingStateJob,
        status: "completed",
        completedAt: new Date("2026-01-01T00:01:00Z"),
      }).status,
    ).toBe("completed");
  });

  it("carries the chain position through", () => {
    expect(mapOne(pendingStateJob).chainIndex).toBe(0);
    expect(mapOne({ ...pendingStateJob, chainIndex: 3 }).chainIndex).toBe(3);
  });

  it("decodes the input of a job and its continuation, and the output of a terminal job only", () => {
    const decodeInput = vi.fn((_typeName: string, input: unknown) => ({ decoded: input }));
    const decodeOutput = vi.fn((_typeName: string, output: unknown) => ({ decoded: output }));
    const continuedJob = {
      ...pendingStateJob,
      status: "completed" as const,
      completedAt: new Date("2026-01-01T00:01:00Z"),
      continuedToId: "job-2",
      output: "ignored",
    };
    const continuation: StateJobInfo = {
      ...pendingJobInfo,
      id: "job-2",
      chainIndex: 1,
      input: { value: 2 },
      status: "completed",
      completedAt: new Date("2026-01-01T00:02:00Z"),
      output: { result: 2 },
    };

    const job = mapStateJobToJob({ ...continuedJob, continuation }, { decodeInput, decodeOutput });

    expect(decodeInput.mock.calls).toEqual([
      ["test", { value: 1 }],
      ["test", { value: 2 }],
    ]);
    expect(decodeOutput.mock.calls).toEqual([["test", { result: 2 }]]);
    expect(job.input).toEqual({ decoded: { value: 1 } });
    expect("output" in job).toBe(false);
    expect(job.continuedTo).toMatchObject({
      input: { decoded: { value: 2 } },
      output: { decoded: { result: 2 } },
    });
  });

  it("carries the attempt fields through on a running job", () => {
    const job = mapOne(runningStateJob);

    expect(job.status).toBe("running");
    if (job.status !== "running") throw new Error("expected a running job");
    expect(job.attemptAt).toEqual(runningStateJob.attemptAt);
    expect(job.attemptBy).toBe("worker-1");
  });

  it("types the attempt fields as non-null", () => {
    const job = {} as Extract<
      Job<string, "worker-id", string, string, unknown, unknown, false>,
      { status: "running" }
    >;

    expectTypeOf(job.attemptAt).toEqualTypeOf<Date>();
    expectTypeOf(job.attemptBy).toEqualTypeOf<"worker-id">();
  });
});

describe("assertJobsTypeName", () => {
  it("passes without a type name, a stored job, or a mismatch", () => {
    expect(() => {
      assertJobsTypeName([{ ...pendingStateJob, typeName: "other" }, undefined, pendingStateJob], {
        jobIds: ["job-1", "job-2", "job-3"],
        typeNames: [undefined, "test", "test"],
      });
    }).not.toThrow();
  });

  it("throws JobsTypeMismatchError listing every job whose stored type differs", () => {
    expect(() => {
      assertJobsTypeName(
        [
          { ...pendingStateJob, id: "job-1", typeName: "other" },
          { ...pendingStateJob, id: "job-2" },
          { ...pendingStateJob, id: "job-3", typeName: "another" },
        ],
        { jobIds: ["job-1", "job-2", "job-3"], typeNames: ["test", "test", "test"] },
      );
    }).toThrow(
      expect.objectContaining({
        constructor: JobsTypeMismatchError,
        jobIds: ["job-1", "job-3"],
        expectedTypeNames: ["test", "test"],
        actualTypeNames: ["other", "another"],
      }),
    );
  });
});

describe("toStateJobFilter", () => {
  it("orders by the status's own timestamp, or createdAt without a status, unless orderBy is given", () => {
    expect(toStateJobFilter({ typeName: "sync-to-crm", status: "blocked" }).orderBy).toBe(
      "scheduledAt",
    );
    expect(toStateJobFilter({ typeName: "sync-to-crm", status: "pending" }).orderBy).toBe(
      "scheduledAt",
    );
    expect(toStateJobFilter({ typeName: "sync-to-crm", status: "running" }).orderBy).toBe(
      "attemptAt",
    );
    expect(toStateJobFilter({ typeName: "sync-to-crm", status: "completed" }).orderBy).toBe(
      "completedAt",
    );
    expect(toStateJobFilter({ typeName: "sync-to-crm" }).orderBy).toBe("createdAt");
    expect(
      toStateJobFilter({ typeName: "sync-to-crm", status: "pending", orderBy: "createdAt" })
        .orderBy,
    ).toBe("createdAt");
  });

  it("rejects a minConsecutiveFailures that is not a positive integer", () => {
    for (const value of [0, -1, 1.5, Number.NaN]) {
      expect(() =>
        toStateJobFilter({ typeName: "sync-to-crm", minConsecutiveFailures: value }),
      ).toThrow(`minConsecutiveFailures must be a positive integer (got ${String(value)})`);
    }
  });

  it("orders jobs filtered by minConsecutiveFailures by createdAt and rejects another orderBy", () => {
    expect(
      toStateJobFilter({ typeName: "sync-to-crm", status: "pending", minConsecutiveFailures: 2 })
        .orderBy,
    ).toBe("createdAt");
    expect(() =>
      toStateJobFilter({
        typeName: "sync-to-crm",
        status: "pending",
        minConsecutiveFailures: 2,
        orderBy: "scheduledAt",
      }),
    ).toThrow(
      'Jobs filtered by minConsecutiveFailures are ordered by createdAt (got orderBy "scheduledAt")',
    );
  });
});

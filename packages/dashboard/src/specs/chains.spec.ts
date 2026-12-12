import { describe, expect, it } from "vitest";

import {
  parseBody,
  createTestDashboard,
  createJob,
  createContinuation,
  startAttempt,
  startWorker,
  completeJob,
  addBlocker,
} from "./dashboard.spec-helper.ts";

describe("chain server functions", () => {
  describe("listChains", () => {
    it("returns an empty page for a type with no chains", async () => {
      const { call } = await createTestDashboard();
      const res = await call("listChains", { typeName: "test-type" });

      expect(res.status).toBe(200);
      expect(await parseBody(res)).toEqual({ items: [], nextCursor: null });
    });

    it("returns chains as serialized chain objects with Date fields", async () => {
      const { call, stateAdapter } = await createTestDashboard();
      const root = await createJob(stateAdapter, "test-type", { key: "value" });

      const body = await parseBody(await call("listChains", { typeName: "test-type" }));

      expect(body.items).toHaveLength(1);
      expect(body.items[0].id).toBe(root.id);
      expect(body.items[0].typeName).toBe("test-type");
      expect(body.items[0].createdAt).toBeInstanceOf(Date);
    });

    it("returns chain with continuation", async () => {
      const { call, stateAdapter } = await createTestDashboard();
      const root = await createJob(stateAdapter, "chain-type", { step: 1 });
      await createContinuation(stateAdapter, "chain-step2", root.id, { step: 2 });

      const body = await parseBody(await call("listChains", { typeName: "chain-type" }));

      expect(body.items).toHaveLength(1);
      expect(body.items[0].id).toBe(root.id);
      expect(body.items[0].status).toBe("running");
    });

    it("respects limit", async () => {
      const { call, stateAdapter } = await createTestDashboard();
      for (let i = 0; i < 5; i++) {
        await createJob(stateAdapter, "test-type", null);
      }

      const body = await parseBody(await call("listChains", { typeName: "test-type", limit: 2 }));

      expect(body.items).toHaveLength(2);
      expect(body.nextCursor).not.toBeNull();
    });

    it("filters by blocking=true, blocking=false, or neither", async () => {
      const { call, stateAdapter } = await createTestDashboard();
      const blockerChain = await createJob(stateAdapter, "test-type", null);
      const mainChain = await createJob(stateAdapter, "test-type", null);
      await addBlocker(stateAdapter, mainChain.id, blockerChain.chainId);

      const ids = async (blocking?: boolean) =>
        (await parseBody(await call("listChains", { typeName: "test-type", blocking }))).items
          .map((c: { id: string }) => c.id)
          .sort();

      expect(await ids()).toEqual([blockerChain.chainId, mainChain.chainId].sort());
      expect(await ids(true)).toEqual([blockerChain.chainId]);
      expect(await ids(false)).toEqual([mainChain.chainId]);
    });

    it("filters by chain status", async () => {
      const { call, stateAdapter } = await createTestDashboard();
      await startWorker(stateAdapter, "worker-1", ["task", "done-type"]);
      const running = await createJob(stateAdapter, "task", null);
      await startAttempt(stateAdapter, "task");
      const pending = await createJob(stateAdapter, "task", null);
      const blocked = await createJob(stateAdapter, "task", null);
      await addBlocker(stateAdapter, blocked.id, pending.chainId);
      const done = await createJob(stateAdapter, "done-type", null);
      await startAttempt(stateAdapter, "done-type");
      await completeJob(stateAdapter, done.id, { output: null });

      const idsOf = async (typeName: string, status: string) =>
        (await parseBody(await call("listChains", { typeName, status }))).items.map(
          (chain: { id: string }) => chain.id,
        );

      expect(await idsOf("task", "running")).toEqual([running.chainId]);
      expect(await idsOf("task", "pending")).toEqual([pending.chainId]);
      expect(await idsOf("task", "blocked")).toEqual([blocked.chainId]);
      expect(await idsOf("done-type", "completed")).toEqual([done.chainId]);
    });

    it("rejects an unknown status, or an orderBy the status does not sort by, with 400", async () => {
      const { call } = await createTestDashboard();

      const statusRes = await call("listChains", { typeName: "test-type", status: "bogus" });
      const orderByRes = await call("listChains", {
        typeName: "test-type",
        orderBy: "completedAt",
      });

      const completedCreatedAtRes = await call("listChains", {
        typeName: "test-type",
        status: "completed",
        orderBy: "createdAt",
      });

      expect(statusRes.status).toBe(400);
      expect(orderByRes.status).toBe(400);
      expect((await parseBody(orderByRes)).error).toContain("data.orderBy");
      expect(completedCreatedAtRes.status).toBe(400);
    });
  });

  describe("getChainDetail", () => {
    it("returns chain detail with jobs", async () => {
      const { call, stateAdapter } = await createTestDashboard();
      const root = await createJob(stateAdapter, "chain-type", { step: 1 });
      await createContinuation(stateAdapter, "chain-step2", root.id, { step: 2 });

      const body = await parseBody(await call("getChainDetail", { id: root.chainId }));

      expect(body.chain.id).toBe(root.id);
      expect(body.jobs).toHaveLength(2);
      expect(body.nextCursor).toBeNull();
      expect(body.currentJob.typeName).toBe("chain-step2");
    });

    it("returns the tail job as currentJob even when it is past the first page", async () => {
      const { call, stateAdapter } = await createTestDashboard();
      const root = await createJob(stateAdapter, "chain-type", { step: 1 });
      const step2 = await createContinuation(stateAdapter, "chain-step2", root.id, { step: 2 });

      const body = await parseBody(await call("getChainDetail", { id: root.chainId, limit: 1 }));

      expect(body.jobs).toHaveLength(1);
      expect(body.nextCursor).not.toBeNull();
      expect(body.currentJob.id).toBe(step2.id);
    });

    it("returns a null currentJob for a completed chain", async () => {
      const { call, stateAdapter } = await createTestDashboard();
      const root = await createJob(stateAdapter, "completed-type", null);
      await startWorker(stateAdapter, "worker-1", ["completed-type"]);
      await startAttempt(stateAdapter, "completed-type");
      await completeJob(stateAdapter, root.id, { output: null });

      const body = await parseBody(await call("getChainDetail", { id: root.chainId }));

      expect(body.chain.status).toBe("completed");
      expect(body.currentJob).toBeNull();
    });

    it("returns 404 for missing chain", async () => {
      const { call } = await createTestDashboard();
      const res = await call("getChainDetail", { id: "nonexistent" });

      expect(res.status).toBe(404);
      expect(await parseBody(res)).toEqual({ error: "Chain not found" });
    });
  });

  describe("listChainJobs", () => {
    it("paginates the chain job sequence with a cursor", async () => {
      const { call, stateAdapter } = await createTestDashboard();
      const root = await createJob(stateAdapter, "chain-type", { step: 1 });
      await createContinuation(stateAdapter, "chain-step2", root.id, { step: 2 });

      const first = await parseBody(
        await call("listChainJobs", { chainId: root.chainId, limit: 1 }),
      );
      expect(first.jobs).toHaveLength(1);
      expect(first.jobs[0].id).toBe(root.id);
      expect(first.nextCursor).not.toBeNull();

      const second = await parseBody(
        await call("listChainJobs", { chainId: root.chainId, limit: 1, cursor: first.nextCursor }),
      );
      expect(second.jobs).toHaveLength(1);
      expect(second.jobs[0].id).not.toBe(root.id);
      expect(second.nextCursor).toBeNull();
    });
  });

  describe("listBlockedJobs", () => {
    it("returns jobs blocked by chain", async () => {
      const { call, stateAdapter } = await createTestDashboard();
      const blockerChain = await createJob(stateAdapter, "blocker-type", null);
      const blockedJob = await createJob(stateAdapter, "blocked-type", null);
      await addBlocker(stateAdapter, blockedJob.id, blockerChain.chainId);

      const body = await parseBody(
        await call("listBlockedJobs", { chainId: blockerChain.chainId }),
      );

      expect(body.items).toHaveLength(1);
      expect(body.items[0].id).toBe(blockedJob.id);
      expect(body.nextCursor).toBeNull();
    });

    it("paginates blocked jobs with a cursor", async () => {
      const { call, stateAdapter } = await createTestDashboard();
      const blockerChain = await createJob(stateAdapter, "blocker-type", null);
      const blocked1 = await createJob(stateAdapter, "blocked-type", null);
      const blocked2 = await createJob(stateAdapter, "blocked-type", null);
      await addBlocker(stateAdapter, blocked1.id, blockerChain.chainId);
      await addBlocker(stateAdapter, blocked2.id, blockerChain.chainId);

      const first = await parseBody(
        await call("listBlockedJobs", { chainId: blockerChain.chainId, limit: 1 }),
      );
      expect(first.items).toHaveLength(1);
      expect(first.nextCursor).not.toBeNull();

      const second = await parseBody(
        await call("listBlockedJobs", {
          chainId: blockerChain.chainId,
          limit: 1,
          cursor: first.nextCursor,
        }),
      );
      expect(second.items).toHaveLength(1);
      expect(second.items[0].id).not.toBe(first.items[0].id);
    });
  });

  describe("deleteChain", () => {
    it("accepts the delete and resolves the streamed deleted promise once it commits", async () => {
      const { call, stateAdapter } = await createTestDashboard();
      const root = await createJob(stateAdapter, "test-type", null);

      const res = await call("deleteChain", { id: root.chainId });
      const body = await parseBody(res);

      expect(res.status).toBe(200);
      expect(body.deleted).toBeInstanceOf(Promise);
      expect(await body.deleted).toEqual({ outcome: "deleted", count: 1 });
      expect((await call("getChainDetail", { id: root.chainId })).status).toBe(404);
    });

    it("returns 404 for missing chain", async () => {
      const { call } = await createTestDashboard();
      const res = await call("deleteChain", { id: "nonexistent" });
      expect(res.status).toBe(404);
    });

    it("resolves to a blocked outcome when the chain is a blocker", async () => {
      const { call, stateAdapter } = await createTestDashboard();
      const blockerChain = await createJob(stateAdapter, "blocker-type", null);
      const blockedJob = await createJob(stateAdapter, "blocked-type", null);
      await addBlocker(stateAdapter, blockedJob.id, blockerChain.chainId);

      const body = await parseBody(await call("deleteChain", { id: blockerChain.chainId }));

      expect(await body.deleted).toEqual({ outcome: "blocked" });
      expect((await call("getChainDetail", { id: blockerChain.chainId })).status).toBe(200);
    });
  });

  describe("setChainPriority", () => {
    it("sets the priority on every job of the chain and returns the chain", async () => {
      const { call, stateAdapter } = await createTestDashboard();
      const root = await createJob(stateAdapter, "chain-type", null);
      await createContinuation(stateAdapter, "chain-step2", root.id, null);

      const res = await call("setChainPriority", { id: root.chainId, priority: 3 });
      const detail = await parseBody(await call("getChainDetail", { id: root.chainId }));

      expect(res.status).toBe(200);
      expect((await parseBody(res)).priority).toBe(3);
      expect(detail.chain.priority).toBe(3);
      expect(detail.jobs.map((job: { chainPriority: number }) => job.chainPriority)).toEqual([
        3, 3,
      ]);
    });

    it("returns 404 for missing chain", async () => {
      const { call } = await createTestDashboard();
      const res = await call("setChainPriority", { id: "nonexistent", priority: 1 });
      expect(res.status).toBe(404);
    });

    it("rejects a priority that is not an integer from -5 to 5", async () => {
      const { call, stateAdapter } = await createTestDashboard();
      const root = await createJob(stateAdapter, "chain-type", null);

      expect((await call("setChainPriority", { id: root.chainId, priority: 6 })).status).toBe(400);
      expect((await call("setChainPriority", { id: root.chainId, priority: 1.5 })).status).toBe(
        400,
      );
    });
  });

  describe("getChainTypeNames", () => {
    it("returns distinct chain type names sorted alphabetically", async () => {
      const { call, stateAdapter } = await createTestDashboard();
      await createJob(stateAdapter, "beta-type", null);
      await createJob(stateAdapter, "alpha-type", null);
      await createJob(stateAdapter, "beta-type", null);

      expect(await parseBody(await call("getChainTypeNames"))).toEqual(["alpha-type", "beta-type"]);
    });
  });

  describe("countChains", () => {
    it("returns an empty array for no type names", async () => {
      const { call } = await createTestDashboard();
      expect(await parseBody(await call("countChains", { typeNames: [] }))).toEqual([]);
    });

    it("returns per-status counts for each requested type name", async () => {
      const { call, stateAdapter } = await createTestDashboard();
      await createJob(stateAdapter, "type-a", null);
      const done = await createJob(stateAdapter, "type-b", null);
      await startWorker(stateAdapter, "worker-1", ["type-b"]);
      await startAttempt(stateAdapter, "type-b");
      await completeJob(stateAdapter, done.id, { output: null });

      const body = await parseBody(await call("countChains", { typeNames: ["type-a", "type-b"] }));

      expect(body).toHaveLength(2);
      expect(body[0].typeName).toBe("type-a");
      expect(body[0].pending.count).toBe(1);
      expect(body[0].running.count).toBe(0);
      expect(body[1].typeName).toBe("type-b");
      expect(body[1].completed.count).toBe(1);
    });
  });

  describe("health definitions", () => {
    it("lists and counts overdue chains by their dueSince and labels them by their definitions", async () => {
      const { call, stateAdapter } = await createTestDashboard(undefined, {
        flaky: { chainOverdueMs: 0 },
        steady: { chainOverdueMs: 60_000 },
      });
      const first = await createJob(stateAdapter, "flaky", null);
      const second = await createJob(stateAdapter, "flaky", null);
      await createJob(stateAdapter, "steady", null);
      const [deferred] = await stateAdapter.withTransaction(async (txCtx) =>
        stateAdapter.createJobs({
          txCtx,
          jobs: [
            {
              id: stateAdapter.config.generateJobId(),
              typeName: "flaky",
              input: null,
              schedule: { afterMs: 3_600_000 },
              priority: 0,
            },
          ],
        }),
      );

      const overduePage = await parseBody(
        await call("listChains", { typeName: "flaky", health: "overdue" }),
      );
      expect(overduePage.items.map((chain: { id: string }) => chain.id).toSorted()).toEqual(
        [first.id, second.id].toSorted(),
      );
      expect(overduePage.items[0].overdueAt).toEqual(overduePage.items[0].dueSince);
      const deferredChain = (
        await parseBody(await call("listChains", { typeName: "flaky" }))
      ).items.find((chain: { id: string }) => chain.id === deferred.id);
      expect(deferredChain.overdueAt).toEqual(deferred.head.scheduledAt);
      const steadyPage = await parseBody(await call("listChains", { typeName: "steady" }));
      expect(steadyPage.items[0].overdueAt.getTime()).toBe(
        steadyPage.items[0].createdAt.getTime() + 60_000,
      );
      expect(
        (await parseBody(await call("listChains", { typeName: "steady", health: "overdue" })))
          .items,
      ).toEqual([]);
      expect(
        (await call("listChains", { typeName: "flaky", health: "overdue", status: "pending" }))
          .status,
      ).toBe(400);

      const counts = await parseBody(
        await call("countChains", { typeNames: ["flaky", "steady", "other"] }),
      );
      expect(counts).toEqual([
        {
          typeName: "flaky",
          blocked: { count: 0, hasMore: false },
          pending: { count: 3, hasMore: false },
          running: { count: 0, hasMore: false },
          completed: { count: 0, hasMore: false },
          overdue: { count: 2, hasMore: false },
        },
        {
          typeName: "steady",
          blocked: { count: 0, hasMore: false },
          pending: { count: 1, hasMore: false },
          running: { count: 0, hasMore: false },
          completed: { count: 0, hasMore: false },
          overdue: { count: 0, hasMore: false },
        },
        {
          typeName: "other",
          blocked: { count: 0, hasMore: false },
          pending: { count: 0, hasMore: false },
          running: { count: 0, hasMore: false },
          completed: { count: 0, hasMore: false },
          overdue: null,
        },
      ]);
    });

    it("rejects a health filter the definitions do not cover", async () => {
      const { call } = await createTestDashboard(undefined, { steady: { chainOverdueMs: 1000 } });

      expect((await call("listChains", { typeName: "flaky", health: "overdue" })).status).toBe(400);
      expect((await call("listChains", { typeName: "steady", health: "failing" })).status).toBe(
        400,
      );
    });

    it("returns null overdue counts and no labels without definitions", async () => {
      const { call, stateAdapter } = await createTestDashboard();
      await createJob(stateAdapter, "plain", null);

      expect(await parseBody(await call("countChains", { typeNames: ["plain"] }))).toEqual([
        {
          typeName: "plain",
          blocked: { count: 0, hasMore: false },
          pending: { count: 1, hasMore: false },
          running: { count: 0, hasMore: false },
          completed: { count: 0, hasMore: false },
          overdue: null,
        },
      ]);
      expect(
        (await parseBody(await call("listChains", { typeName: "plain" }))).items[0].overdueAt,
      ).toBeNull();
      expect((await call("listChains", { typeName: "plain", health: "overdue" })).status).toBe(400);
    });
  });

  describe("getChains", () => {
    it("returns the chains matching the given ids and skips missing ones", async () => {
      const { call, stateAdapter } = await createTestDashboard();
      const a = await createJob(stateAdapter, "type-a", null);
      await createJob(stateAdapter, "type-b", null);
      const c = await createJob(stateAdapter, "type-c", null);

      const body = await parseBody(
        await call("getChains", { ids: [a.chainId, c.chainId, "nonexistent"] }),
      );

      expect(body.map((chain: { id: string }) => chain.id).sort()).toEqual(
        [a.chainId, c.chainId].sort(),
      );
      expect(await parseBody(await call("getChains", { ids: [] }))).toEqual([]);
    });
  });
});

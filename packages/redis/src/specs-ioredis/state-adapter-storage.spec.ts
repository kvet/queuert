// oxlint-disable no-empty-pattern -- vitest fixtures must destructure their context
import { acquireRedis } from "@queuert/testcontainers";
import { Redis } from "ioredis";
import { it as baseIt, describe, expect } from "vitest";

import { createRedisStateAdapter } from "../state-adapter/state-adapter.redis.ts";
import { createIoredisStateProvider } from "./state-provider.ioredis.ts";

const redis = await acquireRedis("redis:6");

const it = baseIt.extend("setup", async ({}, { onCleanup }) => {
  const client = new Redis(redis.connectionUrl);
  const keyPrefix = `{queuert-${crypto.randomUUID()}}:`;
  const stateAdapter = createRedisStateAdapter({
    stateProvider: createIoredisStateProvider({ client }),
    keyPrefix,
  });
  onCleanup(async () => {
    await stateAdapter.close();
    await client.quit();
  });
  await stateAdapter.migrateToLatest();
  const createChain = async (typeName: string, deduplicationKey?: string) => {
    const [chain] = await stateAdapter.withTransaction(async (txCtx) =>
      stateAdapter.createJobs({
        txCtx,
        jobs: [
          {
            id: stateAdapter.config.generateJobId(),
            typeName,
            input: null,
            priority: 0,
            ...(deduplicationKey === undefined
              ? {}
              : { deduplication: { key: deduplicationKey, scope: "running" as const } }),
          },
        ],
      }),
    );
    return chain;
  };
  return { client, keyPrefix, stateAdapter, createChain };
});

describe("Redis state adapter storage", () => {
  it("versions a blocker set with the commit's version and drops it once the set is empty", async ({
    setup,
  }) => {
    const { client, keyPrefix, stateAdapter, createChain } = setup;
    const blocker = await createChain("capture-payment");
    const dependent = await createChain("ship-order");
    const setKey = `${keyPrefix}blocked-by:${blocker.head.id}`;

    await stateAdapter.withTransaction(async (txCtx) =>
      stateAdapter.addJobsBlockers({
        txCtx,
        jobBlockers: [{ jobId: dependent.head.id, blockedByChainIds: [blocker.head.id] }],
      }),
    );
    const version = await client.hget(`${keyPrefix}set-versions`, setKey);
    expect(version).toBe(await client.get(`${keyPrefix}sequence`));

    await stateAdapter.withTransaction(async (txCtx) =>
      stateAdapter.deleteChains({ txCtx, chainIds: [dependent.head.id] }),
    );

    expect(await client.exists(setKey)).toBe(0);
    expect(await client.hexists(`${keyPrefix}set-versions`, setKey)).toBe(0);
  });

  it("leaves null fields out of a job record", async ({ setup }) => {
    const { client, keyPrefix, stateAdapter } = setup;
    const jobKey = (id: string) => `${keyPrefix}job:${id}`;
    const [chain] = await stateAdapter.withTransaction(async (txCtx) =>
      stateAdapter.createJobs({
        txCtx,
        jobs: [
          {
            id: stateAdapter.config.generateJobId(),
            typeName: "send-welcome-email",
            input: { to: "ada@example.com" },
            priority: 0,
          },
        ],
      }),
    );
    const jobId = chain.head.id;

    const created = await client.hgetall(jobKey(jobId));
    expect(created.d).not.toContain("null");
    expect(JSON.parse(created.u)).toEqual({ input: { to: "ada@example.com" }, blockers: [] });

    const worker = await stateAdapter.startWorker({
      workerId: "00000000-0000-4000-8000-0000000000a1",
      typeNames: ["send-welcome-email"],
      concurrency: 1,
      leaseMs: 60_000,
    });
    await stateAdapter.startJobAttempts({
      batchLimits: { "send-welcome-email": 1 },
      workerId: worker.id,
      workerToken: worker.token,
      limit: 1,
    });
    expect(await client.zrange(`${keyPrefix}running:${worker.id}`, "0", "-1")).toEqual([jobId]);
    expect(
      await client.zrange(`${keyPrefix}jobs:attemptAt:running:send-welcome-email`, "0", "-1"),
    ).toEqual([jobId]);
    expect(await client.zcard(`${keyPrefix}due:send-welcome-email:0`)).toBe(0);
    expect((await client.hget(jobKey(jobId), "d"))!).not.toContain("null");
  });

  it("moves a pending job's due member to the level setChainPriorities sets", async ({ setup }) => {
    const { client, keyPrefix, stateAdapter, createChain } = setup;
    const chain = await createChain("send-welcome-email");

    await stateAdapter.withTransaction(async (txCtx) =>
      stateAdapter.setChainPriorities({ txCtx, chains: [{ chainId: chain.head.id, priority: 3 }] }),
    );

    expect(await client.zcard(`${keyPrefix}due:send-welcome-email:0`)).toBe(0);
    expect(await client.zcard(`${keyPrefix}due:send-welcome-email:3`)).toBe(1);
  });

  it("keeps only running chains and the newest one in a deduplication record", async ({
    setup,
  }) => {
    const { client, keyPrefix, stateAdapter, createChain } = setup;
    const recordKey = `${keyPrefix}deduplication:${JSON.stringify(["daily-digest", "today"])}`;
    for (let index = 0; index < 3; index++) {
      const chain = await createChain("daily-digest", "today");
      await stateAdapter.withTransaction(async (txCtx) =>
        stateAdapter.completeJobs({ txCtx, jobs: [{ jobId: chain.head.id, output: null }] }),
      );
    }
    const running = await createChain("daily-digest", "today");
    await createChain("daily-digest", "today");

    expect(JSON.parse((await client.hget(recordKey, "d"))!)).toEqual([running.head.id]);
  });

  it("drops a deduplication record only once every chain of its key is deleted", async ({
    setup,
  }) => {
    const { client, keyPrefix, stateAdapter, createChain } = setup;
    const recordKeyOf = (key: string) =>
      `${keyPrefix}deduplication:${JSON.stringify(["daily-digest", key])}`;
    const createReplacedChains = async (key: string) => {
      const completed = await createChain("daily-digest", key);
      await stateAdapter.withTransaction(async (txCtx) =>
        stateAdapter.completeJobs({ txCtx, jobs: [{ jobId: completed.head.id, output: null }] }),
      );
      return { completed, running: await createChain("daily-digest", key) };
    };
    const kept = await createReplacedChains("kept");
    const dropped = await createReplacedChains("dropped");

    await stateAdapter.withTransaction(async (txCtx) =>
      stateAdapter.deleteChains({
        txCtx,
        chainIds: [kept.completed.id, dropped.completed.id, dropped.running.id],
      }),
    );

    expect(JSON.parse((await client.hget(recordKeyOf("kept"), "d"))!)).toEqual([
      kept.running.head.id,
    ]);
    expect(await client.hget(recordKeyOf("dropped"), "d")).toBeNull();
  });

  it("counts and lists the failing jobs a transaction wrote before it commits", async ({
    setup,
  }) => {
    const { stateAdapter, createChain } = setup;
    const committed = await createChain("charge-card");
    const uncommitted = await createChain("charge-card");
    const worker = await stateAdapter.startWorker({
      workerId: stateAdapter.config.generateWorkerId(),
      typeNames: ["charge-card"],
      concurrency: 2,
      leaseMs: 60_000,
    });
    const attempts = await stateAdapter.startJobAttempts({
      workerId: worker.id,
      workerToken: worker.token,
      batchLimits: { "charge-card": 1 },
      limit: 2,
    });
    await stateAdapter.withTransaction(async (txCtx) =>
      stateAdapter.rescheduleJobs({
        txCtx,
        jobs: [
          {
            jobId: committed.head.id,
            error: "boom",
            attemptToken: attempts.find((attempt) => attempt.id === committed.head.id)!
              .attemptToken!,
          },
        ],
      }),
    );
    const filter = {
      typeName: "charge-card",
      orderBy: "createdAt" as const,
      minConsecutiveFailures: 1,
    };

    const [counts, page] = await stateAdapter.withTransaction(async (txCtx) => {
      await stateAdapter.rescheduleJobs({
        txCtx,
        jobs: [
          {
            jobId: uncommitted.head.id,
            error: "boom",
            attemptToken: attempts.find((attempt) => attempt.id === uncommitted.head.id)!
              .attemptToken!,
          },
        ],
      });
      return [
        await stateAdapter.countJobs({ txCtx, filters: [filter] }),
        await stateAdapter.listJobs({
          txCtx,
          ...filter,
          orderDirection: "asc",
          page: { limit: 10 },
        }),
      ];
    });

    expect(counts).toEqual([{ count: 2, hasMore: false }]);
    expect(page.items.map((job) => job.id)).toEqual(
      [committed, uncommitted]
        .toSorted((a, b) => a.createdAt.getTime() - b.createdAt.getTime() || (a.id < b.id ? -1 : 1))
        .map((chain) => chain.id),
    );
    expect(await stateAdapter.countJobs({ filters: [filter] })).toEqual([
      { count: 2, hasMore: false },
    ]);
  });
});

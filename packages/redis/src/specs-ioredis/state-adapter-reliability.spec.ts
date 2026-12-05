import { sleep } from "@queuert/helpers/sleep";
// oxlint-disable no-empty-pattern -- vitest fixtures must destructure their context
import { acquireRedis } from "@queuert/testcontainers";
import { Redis } from "ioredis";
import { it as baseIt, describe, expect } from "vitest";

import { RedisTransactionConflictError } from "../errors.ts";
import { createRedisStateAdapter } from "../state-adapter/state-adapter.redis.ts";
import type { RedisStateProvider } from "../state-provider/state-provider.redis.ts";
import { createIoredisStateProvider } from "./state-provider.ioredis.ts";

const redis = await acquireRedis("redis:6");

const isCommitScript = (script: string): boolean => script.includes("local commitKey = take()");
const isClaimScript = (script: string): boolean => script.includes("local claimKey =");

const it = baseIt.extend("setup", async ({}, { onCleanup }) => {
  const client = new Redis(redis.connectionUrl);
  onCleanup(async () => {
    await client.quit();
  });
  const keyPrefix = `{queuert-${crypto.randomUUID()}}:`;
  const baseProvider = createIoredisStateProvider({ client });
  let intercept: RedisStateProvider["eval"] | undefined;
  const stateAdapter = createRedisStateAdapter({
    stateProvider: {
      eval: async (script, keys, args) =>
        intercept === undefined
          ? baseProvider.eval(script, keys, args)
          : intercept(script, keys, args),
    },
    keyPrefix,
    transactionRetry: { maxTries: 3, initialDelayMs: 2, multiplier: 2, maxDelayMs: 50 },
  });
  await stateAdapter.migrateToLatest();
  const createJob = async (typeName = "task") => {
    const [chain] = await stateAdapter.withTransaction(async (txCtx) =>
      stateAdapter.createJobs({
        txCtx,
        jobs: [
          { id: stateAdapter.config.generateJobId(), typeName, input: { typeName }, priority: 0 },
        ],
      }),
    );
    return chain.head.id;
  };
  const startWorker = async (typeName = "task") =>
    stateAdapter.startWorker({
      workerId: stateAdapter.config.generateWorkerId(),
      typeNames: [typeName],
      concurrency: 1,
      leaseMs: 60_000,
    });
  const setIntercept = (next: RedisStateProvider["eval"] | undefined) => {
    intercept = next;
  };
  return { client, keyPrefix, baseProvider, stateAdapter, createJob, startWorker, setIntercept };
});

describe("Redis state adapter reliability", () => {
  it("applies a commit once when the provider resends it", async ({ setup }) => {
    const { stateAdapter, baseProvider, setIntercept } = setup;
    setIntercept(async (script, keys, args) => {
      if (!isCommitScript(script)) return baseProvider.eval(script, keys, args);
      await baseProvider.eval(script, keys, args);
      return baseProvider.eval(script, keys, args);
    });
    let runs = 0;

    const [chain] = await stateAdapter.withTransaction(async (txCtx) => {
      runs++;
      return stateAdapter.createJobs({
        txCtx,
        jobs: [
          { id: stateAdapter.config.generateJobId(), typeName: "task", input: null, priority: 0 },
        ],
      });
    });
    setIntercept(undefined);

    expect(runs).toBe(1);
    expect((await stateAdapter.getJobs({ jobIds: [chain.head.id] }))[0]?.id).toBe(chain.head.id);
    expect(
      await stateAdapter.countJobs({
        filters: [{ typeName: "task", status: "pending", orderBy: "createdAt" }],
      }),
    ).toEqual([{ count: 1, hasMore: false }]);
  });

  it("returns the same claimed jobs when the provider resends a claim", async ({ setup }) => {
    const { stateAdapter, baseProvider, setIntercept, createJob, startWorker } = setup;
    const firstJobId = await createJob();
    await sleep(5);
    const secondJobId = await createJob();
    const worker = await startWorker();
    setIntercept(async (script, keys, args) => {
      if (!isClaimScript(script)) return baseProvider.eval(script, keys, args);
      await baseProvider.eval(script, keys, args);
      return baseProvider.eval(script, keys, args);
    });

    const claimed = await stateAdapter.startJobAttempts({
      workerId: worker.id,
      workerToken: worker.token,
      batchLimits: { task: 1 },
      limit: 1,
    });
    setIntercept(undefined);

    expect(claimed.map((job) => job.id)).toEqual([firstJobId]);
    expect(claimed[0].input).toEqual({ typeName: "task" });
    const [first, second] = await stateAdapter.getJobs({ jobIds: [firstJobId, secondJobId] });
    expect(first).toMatchObject({ status: "running", attemptToken: claimed[0].attemptToken });
    expect(second).toMatchObject({ status: "pending" });
  });

  it("releases job locks when the commit fails", async ({ setup }) => {
    const { client, keyPrefix, stateAdapter, baseProvider, setIntercept, createJob } = setup;
    const jobId = await createJob();
    setIntercept(async (script, keys, args) => {
      if (isCommitScript(script)) throw new Error("connection reset");
      return baseProvider.eval(script, keys, args);
    });

    await expect(
      stateAdapter.withTransaction(async (txCtx) => {
        await stateAdapter.getJobs({ txCtx, jobIds: [jobId], lock: "exclusive" });
        await stateAdapter.completeJobs({ txCtx, jobs: [{ jobId, output: null }] });
      }),
    ).rejects.toThrow("connection reset");
    setIntercept(undefined);

    expect(await client.exists(`${keyPrefix}job-lock:${jobId}`)).toBe(0);
  });

  it("claims and reports a due job behind more locked jobs than one claim page", async ({
    setup,
  }) => {
    const { stateAdapter, createJob, startWorker } = setup;
    const lockedJobIds: string[] = [];
    for (let index = 0; index < 40; index++) lockedJobIds.push(await createJob());
    const freeJobId = await createJob();
    const worker = await startWorker();

    const [delayMs, claimed] = await stateAdapter.withTransaction(async (txCtx) => {
      await stateAdapter.getJobs({ txCtx, jobIds: lockedJobIds, lock: "exclusive" });
      const delay = await stateAdapter.getStartAttemptDelayMs({ typeNames: ["task"] });
      const jobs = await stateAdapter.startJobAttempts({
        workerId: worker.id,
        workerToken: worker.token,
        batchLimits: { task: 1 },
        limit: 1,
      });
      return [delay, jobs] as const;
    });

    expect(delayMs).toBe(0);
    expect(claimed.map((job) => job.id)).toEqual([freeJobId]);
  });

  it("keeps the version checks of records a failed write read", async ({ setup }) => {
    const { stateAdapter, createJob } = setup;
    const jobId = await createJob();
    let runs = 0;

    await stateAdapter.withTransaction(async (txCtx) => {
      runs++;
      await stateAdapter
        .addJobsBlockers({
          txCtx,
          jobBlockers: [
            { jobId, blockedByChainIds: [] },
            { jobId: stateAdapter.config.generateJobId(), blockedByChainIds: [] },
          ],
        })
        .catch(() => undefined);
      if (runs === 1) {
        await stateAdapter.rescheduleJobs({ jobs: [{ jobId, schedule: { afterMs: 60_000 } }] });
      }
      await stateAdapter.createJobs({
        txCtx,
        jobs: [
          { id: stateAdapter.config.generateJobId(), typeName: "other", input: null, priority: 0 },
        ],
      });
    });

    expect(runs).toBe(2);
  });

  it("runs a transaction again when a job starts waiting on a chain whose tail it locked", async ({
    setup,
  }) => {
    const { stateAdapter, createJob } = setup;
    const blockerChainId = await createJob("capture-payment");
    const blockedJobId = await createJob("ship-order");
    const blockingByRun: boolean[] = [];

    await stateAdapter.withTransaction(async (txCtx) => {
      const [tail] = await stateAdapter.getChainTails({
        txCtx,
        chainIds: [blockerChainId],
        lock: "exclusive",
      });
      blockingByRun.push(tail!.chain.blocking);
      if (blockingByRun.length === 1) {
        await stateAdapter.withTransaction(async (otherTxCtx) =>
          stateAdapter.addJobsBlockers({
            txCtx: otherTxCtx,
            jobBlockers: [{ jobId: blockedJobId, blockedByChainIds: [blockerChainId] }],
          }),
        );
      }
      if (!tail!.chain.blocking) {
        await stateAdapter.deleteChains({ txCtx, chainIds: [blockerChainId] });
      }
    });

    expect(blockingByRun).toEqual([false, true]);
    const [chain] = await stateAdapter.getChains({ chainIds: [blockerChainId] });
    expect(chain?.blocking).toBe(true);
  });

  it("runs a transaction again when a chain whose tail it locked continues", async ({ setup }) => {
    const { stateAdapter, createJob } = setup;
    const chainId = await createJob("process-order");
    const continuationId = stateAdapter.config.generateJobId();
    const tailIdsByRun: string[] = [];

    const deleted = await stateAdapter.withTransaction(async (txCtx) => {
      const [tail] = await stateAdapter.getChainTails({
        txCtx,
        chainIds: [chainId],
        lock: "exclusive",
      });
      tailIdsByRun.push(tail!.id);
      if (tailIdsByRun.length === 1) {
        await stateAdapter.withTransaction(async (otherTxCtx) =>
          stateAdapter.continueJobs({
            txCtx: otherTxCtx,
            jobs: [
              { typeName: "ship-order", id: continuationId, input: null, continueFromId: chainId },
            ],
          }),
        );
      }
      return stateAdapter.deleteChains({ txCtx, chainIds: [chainId] });
    });

    expect(tailIdsByRun).toEqual([chainId, continuationId]);
    expect(deleted[0]?.tail?.id).toBe(continuationId);
    expect(await stateAdapter.getJobs({ jobIds: [continuationId] })).toEqual([undefined]);
  });

  it("throws RedisTransactionConflictError when the last try fails on stale reads", async ({
    setup,
  }) => {
    const { stateAdapter, createJob } = setup;
    const jobId = await createJob();
    const failure = new Error("handler failed");

    const error = await stateAdapter
      .withTransaction(async (txCtx) => {
        await stateAdapter.getJobs({ txCtx, jobIds: [jobId] });
        await stateAdapter.rescheduleJobs({ jobs: [{ jobId, schedule: { afterMs: 60_000 } }] });
        throw failure;
      })
      .catch((caught: unknown) => caught);

    expect(error).toBeInstanceOf(RedisTransactionConflictError);
    expect((error as RedisTransactionConflictError).tries).toBe(3);
    expect((error as Error).cause).toBe(failure);
  });

  it("claims a job whose error, trace contexts and blockers hold lone surrogates", async ({
    setup,
  }) => {
    const { stateAdapter, startWorker } = setup;
    const lone = "boom \ud83d";
    const [blocker] = await stateAdapter.withTransaction(async (txCtx) =>
      stateAdapter.createJobs({
        txCtx,
        jobs: [
          {
            id: stateAdapter.config.generateJobId(),
            typeName: "blocker",
            input: null,
            priority: 0,
          },
        ],
      }),
    );
    const [chain] = await stateAdapter.withTransaction(async (txCtx) =>
      stateAdapter.createJobs({
        txCtx,
        jobs: [
          {
            id: stateAdapter.config.generateJobId(),
            typeName: "task",
            input: lone,
            traceContext: lone,
            chainTraceContext: lone,
            deduplication: { key: lone, scope: "any" },
            priority: 0,
          },
        ],
      }),
    );
    await stateAdapter.withTransaction(async (txCtx) =>
      stateAdapter.addJobsBlockers({
        txCtx,
        jobBlockers: [
          {
            jobId: chain.head.id,
            blockedByChainIds: [blocker.head.id],
            blockerTraceContexts: [lone],
          },
        ],
      }),
    );
    await stateAdapter.withTransaction(async (txCtx) => {
      await stateAdapter.completeJobs({ txCtx, jobs: [{ jobId: blocker.head.id, output: null }] });
      await stateAdapter.unblockJobs({ txCtx, blockedByChainId: blocker.head.id });
    });
    const worker = await startWorker();
    const [first] = await stateAdapter.startJobAttempts({
      workerId: worker.id,
      workerToken: worker.token,
      batchLimits: { task: 1 },
      limit: 1,
    });
    await stateAdapter.withTransaction(async (txCtx) =>
      stateAdapter.rescheduleJobs({
        txCtx,
        jobs: [{ jobId: first.id, attemptToken: first.attemptToken!, error: lone }],
      }),
    );

    const [second] = await stateAdapter.startJobAttempts({
      workerId: worker.id,
      workerToken: worker.token,
      batchLimits: { task: 1 },
      limit: 1,
    });

    expect(second).toMatchObject({
      id: chain.head.id,
      lastAttemptError: lone,
      traceContext: lone,
      input: lone,
      hasBlockers: true,
      chain: { traceContext: lone, deduplicationKey: lone },
    });
  });

  it("rejects ids and type names with lone surrogates", async ({ setup }) => {
    const { stateAdapter } = setup;

    await expect(
      stateAdapter.withTransaction(async (txCtx) =>
        stateAdapter.createJobs({
          txCtx,
          jobs: [
            {
              id: stateAdapter.config.generateJobId(),
              typeName: "task\ud83d",
              input: null,
              priority: 0,
            },
          ],
        }),
      ),
    ).rejects.toThrow(/lone surrogate/);
    await expect(
      stateAdapter.startWorker({
        workerId: "worker\ud83d",
        typeNames: ["task"],
        concurrency: 1,
        leaseMs: 60_000,
      }),
    ).rejects.toThrow(/lone surrogate/);
  });
});

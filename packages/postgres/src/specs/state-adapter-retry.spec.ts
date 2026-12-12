import { sleep } from "@queuert/helpers/sleep";
import { acquirePostgres } from "@queuert/testcontainers";
import { Pool } from "pg";
import { it as baseIt, describe, expect } from "vitest";

import { createPgStateAdapter } from "../state-adapter/state-adapter.pg.ts";
import { createPgPoolProvider } from "../state-provider/state-provider.pg-pool.ts";

const pg = await acquirePostgres("postgres:14", import.meta.url);

// oxlint-disable-next-line no-empty-pattern -- vitest fixtures must destructure their context
const it = baseIt.extend("stateProvider", { scope: "file" }, async ({}, { onCleanup }) => {
  const pool = new Pool({ connectionString: pg.connectionString, idleTimeoutMillis: 0 });
  onCleanup(async () => pool.end());
  const stateProvider = createPgPoolProvider({ pool });
  await createPgStateAdapter({ stateProvider }).migrateToLatest();
  return stateProvider;
});

describe("transaction conflict retries", () => {
  it("withTransaction calls the callback again after a serialization failure", async ({
    stateProvider,
  }) => {
    const stateAdapter = createPgStateAdapter({ stateProvider });
    let tries = 0;

    const result = await stateAdapter.withTransaction(async () => {
      tries++;
      if (tries < 5) throw Object.assign(new Error("conflict"), { code: "40001" });
      return "committed";
    });

    expect(result).toBe("committed");
    expect(tries).toBe(5);
  });

  it("withTransaction throws the serialization failure of the fifth try", async ({
    stateProvider,
  }) => {
    const stateAdapter = createPgStateAdapter({ stateProvider });
    let tries = 0;

    await expect(
      stateAdapter.withTransaction(async () => {
        tries++;
        throw Object.assign(new Error("conflict"), { code: "40001" });
      }),
    ).rejects.toMatchObject({ code: "40001" });
    expect(tries).toBe(5);
  });

  it("withTransaction does not call the callback again after another error", async ({
    stateProvider,
  }) => {
    const stateAdapter = createPgStateAdapter({ stateProvider });
    let tries = 0;

    await expect(
      stateAdapter.withTransaction(async () => {
        tries++;
        throw Object.assign(new Error("duplicate key"), { code: "23505" });
      }),
    ).rejects.toMatchObject({ code: "23505" });
    expect(tries).toBe(1);
  });

  it("withTransaction calls the callback again after a deadlock", async ({ stateProvider }) => {
    const stateAdapter = createPgStateAdapter({ stateProvider });
    let tries = 0;

    const result = await stateAdapter.withTransaction(async () => {
      tries++;
      if (tries < 2) throw Object.assign(new Error("deadlock"), { code: "40P01" });
      return "committed";
    });

    expect(result).toBe("committed");
    expect(tries).toBe(2);
  });

  it("re-executes a statement run without a transaction after a serialization failure", async ({
    stateProvider,
  }) => {
    let executions = 0;
    const stateAdapter = createPgStateAdapter({
      stateProvider: {
        ...stateProvider,
        executeSql: async (options) => {
          executions++;
          if (executions < 5) throw Object.assign(new Error("conflict"), { code: "40001" });
          return stateProvider.executeSql(options);
        },
      },
    });

    expect(await stateAdapter.getStartAttemptDelayMs({ typeNames: ["retried"] })).toBeNull();
    expect(executions).toBe(5);
  });

  it("throws the serialization failure of the fifth execution of a statement", async ({
    stateProvider,
  }) => {
    let executions = 0;
    const stateAdapter = createPgStateAdapter({
      stateProvider: {
        ...stateProvider,
        executeSql: async () => {
          executions++;
          throw Object.assign(new Error("conflict"), { code: "40001" });
        },
      },
    });

    await expect(
      stateAdapter.getStartAttemptDelayMs({ typeNames: ["retried"] }),
    ).rejects.toMatchObject({ code: "40001" });
    expect(executions).toBe(5);
  });

  it("does not re-execute a statement run in the caller's transaction", async ({
    stateProvider,
  }) => {
    let executions = 0;
    const stateAdapter = createPgStateAdapter({
      stateProvider: {
        ...stateProvider,
        executeSql: async (options) => {
          if (options.txCtx === undefined) return stateProvider.executeSql(options);
          executions++;
          throw Object.assign(new Error("conflict"), { code: "40001" });
        },
      },
    });

    await expect(
      stateProvider.withTransaction(async (txCtx) =>
        stateAdapter.getStartAttemptDelayMs({ txCtx, typeNames: ["retried"] }),
      ),
    ).rejects.toMatchObject({ code: "40001" });
    expect(executions).toBe(1);
  });

  it("tries up to transactionRetry.maxTries times", async ({ stateProvider }) => {
    const stateAdapter = createPgStateAdapter({
      stateProvider,
      transactionRetry: { maxTries: 2, initialDelayMs: 0, maxDelayMs: 0 },
    });
    let tries = 0;

    await expect(
      stateAdapter.withTransaction(async () => {
        tries++;
        throw Object.assign(new Error("conflict"), { code: "40001" });
      }),
    ).rejects.toMatchObject({ code: "40001" });
    expect(tries).toBe(2);
  });

  it("unblocks dependents shared by two batches' blockers in crossing order without a deadlock", async ({
    stateProvider,
  }) => {
    const stateAdapter = createPgStateAdapter({
      stateProvider,
      transactionRetry: { maxTries: 1, initialDelayMs: 0, maxDelayMs: 0 },
    });
    const [firstId, secondId, blockerAId, blockerBId, blockerCId, blockerDId] = Array.from(
      { length: 6 },
      () => stateAdapter.config.generateJobId(),
    );
    await stateAdapter.withTransaction(async (txCtx) =>
      stateAdapter.createJobs({
        txCtx,
        jobs: [firstId, secondId, blockerAId, blockerBId, blockerCId, blockerDId].map((id) => ({
          id,
          typeName: "crossing",
          input: null,
          priority: 0,
        })),
      }),
    );
    await stateAdapter.withTransaction(async (txCtx) =>
      stateAdapter.addJobsBlockers({
        txCtx,
        jobBlockers: [
          { jobId: firstId, blockedByChainIds: [blockerAId, blockerDId] },
          { jobId: secondId, blockedByChainIds: [blockerBId, blockerCId] },
        ],
      }),
    );

    const bothCompleted = Promise.withResolvers<void>();
    let completedBatches = 0;
    const completeBatch = async (blockerIds: (typeof firstId)[]) =>
      stateAdapter.withTransaction(async (txCtx) => {
        await stateAdapter.completeJobs({
          txCtx,
          jobs: blockerIds.map((jobId) => ({ jobId, output: null })),
        });
        completedBatches++;
        if (completedBatches === 2) bothCompleted.resolve();
        await bothCompleted.promise;
        await stateAdapter.unblockJobs({ txCtx, blockedByChainIds: blockerIds });
      });

    await Promise.all([
      completeBatch([blockerAId, blockerBId]),
      completeBatch([blockerCId, blockerDId]),
    ]);

    expect(
      (await stateAdapter.getJobs({ jobIds: [firstId, secondId] })).map((job) => job!.status),
    ).toEqual(["pending", "pending"]);
  });

  it("completes a continued chain's tail after a priority writer that holds the head and then locks the tail, without a deadlock", async ({
    stateProvider,
  }) => {
    const stateAdapter = createPgStateAdapter({
      stateProvider,
      transactionRetry: { maxTries: 1, initialDelayMs: 0, maxDelayMs: 0 },
    });
    const [headId, continuationId] = Array.from({ length: 2 }, () =>
      stateAdapter.config.generateJobId(),
    );
    await stateAdapter.withTransaction(async (txCtx) =>
      stateAdapter.createJobs({
        txCtx,
        jobs: [{ id: headId, typeName: "outcome-vs-priority", input: null, priority: 0 }],
      }),
    );
    await stateAdapter.withTransaction(async (txCtx) =>
      stateAdapter.continueJobs({
        txCtx,
        jobs: [
          {
            id: continuationId,
            typeName: "outcome-vs-priority-step2",
            continueFromId: headId,
            input: null,
          },
        ],
      }),
    );

    const headLocked = Promise.withResolvers<void>();
    const writerGate = Promise.withResolvers<void>();
    const priorityWriter = stateAdapter.withTransaction(async (txCtx) => {
      await stateAdapter.getChains({ txCtx, chainIds: [headId], lock: "exclusive" });
      headLocked.resolve();
      await writerGate.promise;
      await stateAdapter.getChainTails({ txCtx, chainIds: [headId], lock: "exclusive" });
      return stateAdapter.setChainPriorities({
        txCtx,
        chains: [{ chainId: headId, priority: 5 }],
      });
    });
    await headLocked.promise;
    const outcome = stateAdapter.withTransaction(async (txCtx) =>
      stateAdapter.completeJobs({
        txCtx,
        jobs: [{ jobId: continuationId, output: null }],
      }),
    );
    await sleep(100);
    writerGate.resolve();

    const [[prioritized], [completed]] = await Promise.all([priorityWriter, outcome]);
    expect([prioritized!.head.priority, completed!.status]).toEqual([5, "completed"]);
  });

  it("locks and deletes chains whose blockers block each other while the outer blocker completes without a deadlock", async ({
    stateProvider,
  }) => {
    const stateAdapter = createPgStateAdapter({
      stateProvider,
      transactionRetry: { maxTries: 1, initialDelayMs: 0, maxDelayMs: 0 },
    });

    await Promise.all(
      Array.from({ length: 10 }, async () => {
        const [rootId, middleId, leafId, fanId] = Array.from({ length: 4 }, () =>
          stateAdapter.config.generateJobId(),
        );
        await stateAdapter.withTransaction(async (txCtx) =>
          stateAdapter.createJobs({
            txCtx,
            jobs: [
              { id: rootId, typeName: "root", input: null, priority: 0 },
              { id: middleId, typeName: "middle", input: null, priority: 0 },
              { id: leafId, typeName: "leaf", input: null, priority: 0 },
              { id: fanId, typeName: "fan", input: null, priority: 0 },
            ],
          }),
        );
        await stateAdapter.withTransaction(async (txCtx) =>
          stateAdapter.addJobsBlockers({
            txCtx,
            jobBlockers: [
              { jobId: middleId, blockedByChainIds: [rootId] },
              { jobId: leafId, blockedByChainIds: [middleId, rootId] },
              { jobId: fanId, blockedByChainIds: [rootId, middleId] },
            ],
          }),
        );

        await Promise.all([
          stateAdapter.withTransaction(async (txCtx) => {
            await stateAdapter.deleteChains({ txCtx, chainIds: [leafId] });
          }),
          stateAdapter.withTransaction(async (txCtx) => {
            await stateAdapter.deleteChains({ txCtx, chainIds: [fanId] });
          }),
          stateAdapter.withTransaction(async (txCtx) => {
            await stateAdapter.completeJobs({
              txCtx,
              jobs: [{ jobId: rootId, output: null }],
            });
            await stateAdapter.unblockJobs({ txCtx, blockedByChainIds: [rootId] });
          }),
        ]);
      }),
    );
  });
});

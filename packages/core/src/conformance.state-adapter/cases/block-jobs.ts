import assert from "node:assert/strict";

import { raceWithSleep, sleep } from "@queuert/helpers/sleep";
import { dynamicSyncAsync, resource, step, syncAsync } from "@queuert/sync-async";

import { runInModeOf } from "../../conformance/adapters.ts";
import type { ConformanceGroup } from "../../conformance/runner.ts";
import type { LockWaitConformanceContext, StateAdapterConformanceContext } from "../types.ts";

const LOCK_BLOCK_OBSERVATION_MS = 100;

export const blockJobsGroup: ConformanceGroup<StateAdapterConformanceContext> = {
  name: "blockJobs",
  cases: [
    {
      name: "blocks a claimed job whose blocker has not completed, restoring its attempt and leaving its chain running, and the worker claims it again once the blocker completes",
      run: dynamicSyncAsync(function* ({ createStateAdapter }) {
        const stateAdapter = yield* resource(createStateAdapter());
        const worker = yield* step(
          stateAdapter.startWorker({
            workerId: stateAdapter.config.generateWorkerId(),
            typeNames: ["block-one"],
            concurrency: 1,
            leaseMs: 60_000,
          }),
        );
        const [blockerChain, mainChain] = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.createJobs({
              txCtx,
              jobs: [
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "block-one-blocker",
                  input: null,
                  priority: 0,
                },
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "block-one",
                  input: null,
                  priority: 0,
                  schedule: { at: new Date(Date.now() + 60_000) },
                },
              ],
            }),
          ),
        );
        yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.addJobsBlockers({
              txCtx,
              jobBlockers: [{ jobId: mainChain.id, blockedByChainIds: [blockerChain.id] }],
            }),
          ),
        );
        yield* step(
          stateAdapter.rescheduleJobs({
            jobs: [{ jobId: mainChain.id, schedule: { afterMs: 0 } }],
          }),
        );
        const [claimedJob] = yield* step(
          stateAdapter.startJobAttempts({
            batchLimits: { "block-one": 1 },
            workerId: worker.id,
            workerToken: worker.token,
            limit: 1,
          }),
        );
        assert.equal(claimedJob.id, mainChain.id);
        assert.equal(claimedJob.status, "running");
        assert.equal(claimedJob.attempt, 1);

        const [blocked] = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.blockJobs({
              txCtx,
              jobs: [
                {
                  jobId: claimedJob.id,
                  attemptToken: claimedJob.attemptToken!,
                  workerId: worker.id,
                },
              ],
            }),
          ),
        );

        assert.equal(blocked!.id, claimedJob.id);
        assert.equal(blocked!.status, "blocked");
        assert.equal(blocked!.attempt, 0);
        assert.equal(blocked!.attemptToken, null);
        assert.equal(blocked!.attemptBy, null);
        assert.equal(blocked!.attemptAt, null);
        assert.equal(blocked!.consecutiveFailures, 0);
        assert.equal(blocked!.lastAttemptAt, null);
        assert.equal(blocked!.chain.status, "running");
        const [stored] = yield* step(stateAdapter.getJobs({ jobIds: [claimedJob.id] }));
        assert.equal(stored!.status, "blocked");
        assert.equal(stored!.attempt, 0);
        assert.equal(stored!.chain.status, "running");
        assert.equal(
          yield* step(stateAdapter.getStartAttemptDelayMs({ typeNames: ["block-one"] })),
          null,
        );

        const [entry] = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            runInModeOf(
              stateAdapter,
              syncAsync(function* () {
                yield* step(
                  stateAdapter.completeJobs({
                    txCtx,
                    jobs: [{ jobId: blockerChain.id, output: null }],
                  }),
                );
                return yield* step(
                  stateAdapter.unblockJobs({ txCtx, blockedByChainIds: [blockerChain.id] }),
                );
              }),
            ),
          ),
        );
        assert.equal(entry.jobId, claimedJob.id);
        assert.equal(entry.unblocked, true);
        assert.equal(entry.job.status, "pending");

        const [reclaimed] = yield* step(
          stateAdapter.startJobAttempts({
            batchLimits: { "block-one": 1 },
            workerId: worker.id,
            workerToken: worker.token,
            limit: 1,
          }),
        );
        assert.equal(reclaimed.id, claimedJob.id);
        assert.equal(reclaimed.status, "running");
        assert.equal(reclaimed.attempt, 1);
        assert.notEqual(reclaimed.attemptToken, claimedJob.attemptToken);
      }),
    },
    {
      name: "returns undefined for a wrong token, another worker, a reclaimed job and a completed job",
      run: dynamicSyncAsync(function* ({ createStateAdapter }) {
        const stateAdapter = yield* resource(createStateAdapter());
        const worker = yield* step(
          stateAdapter.startWorker({
            workerId: stateAdapter.config.generateWorkerId(),
            typeNames: ["block-lost"],
            concurrency: 4,
            leaseMs: 60_000,
          }),
        );
        const later = new Date(Date.now() + 60_000);
        const [blockerChain, ...mainChains] = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.createJobs({
              txCtx,
              jobs: [
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "block-lost-blocker",
                  input: null,
                  priority: 0,
                },
                ...Array.from({ length: 4 }, () => ({
                  id: stateAdapter.config.generateJobId(),
                  typeName: "block-lost",
                  input: null,
                  priority: 0 as const,
                  schedule: { at: later },
                })),
              ],
            }),
          ),
        );
        yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.addJobsBlockers({
              txCtx,
              jobBlockers: mainChains.map((mainChain) => ({
                jobId: mainChain.id,
                blockedByChainIds: [blockerChain.id],
              })),
            }),
          ),
        );
        yield* step(
          stateAdapter.rescheduleJobs({
            jobs: mainChains.map((mainChain) => ({
              jobId: mainChain.id,
              schedule: { afterMs: 0 },
            })),
          }),
        );
        const acquired = yield* step(
          stateAdapter.startJobAttempts({
            batchLimits: { "block-lost": 4 },
            workerId: worker.id,
            workerToken: worker.token,
            limit: 4,
          }),
        );
        const claimed = mainChains.map((mainChain) =>
          acquired.find((job) => job.id === mainChain.id)!,
        );
        const [wrongToken, otherWorker, reclaimed, completed] = claimed;
        yield* step(
          stateAdapter.rescheduleJobs({
            jobs: [
              {
                jobId: reclaimed.id,
                schedule: { at: new Date(Date.now() + 60_000) },
                attemptToken: reclaimed.attemptToken!,
                error: "reclaimed",
              },
            ],
          }),
        );
        yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.completeJobs({
              txCtx,
              jobs: [{ jobId: completed.id, output: null }],
            }),
          ),
        );

        const results = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.blockJobs({
              txCtx,
              jobs: [
                {
                  jobId: wrongToken.id,
                  attemptToken: otherWorker.attemptToken!,
                  workerId: worker.id,
                },
                {
                  jobId: otherWorker.id,
                  attemptToken: otherWorker.attemptToken!,
                  workerId: stateAdapter.config.generateWorkerId(),
                },
                {
                  jobId: reclaimed.id,
                  attemptToken: reclaimed.attemptToken!,
                  workerId: worker.id,
                },
                {
                  jobId: completed.id,
                  attemptToken: completed.attemptToken!,
                  workerId: worker.id,
                },
              ],
            }),
          ),
        );

        assert.deepEqual(results, [undefined, undefined, undefined, undefined]);
        const stored = yield* step(stateAdapter.getJobs({ jobIds: claimed.map((job) => job.id) }));
        assert.deepEqual(
          stored.map((job) => job!.status),
          ["running", "running", "pending", "completed"],
        );
      }),
    },
    {
      name: "blocks claimed jobs of several chains in one call, keeping input order and leaving running the job whose blocker completed after the claim",
      run: dynamicSyncAsync(function* ({ createStateAdapter }) {
        const stateAdapter = yield* resource(createStateAdapter());
        const worker = yield* step(
          stateAdapter.startWorker({
            workerId: stateAdapter.config.generateWorkerId(),
            typeNames: ["block-batch"],
            concurrency: 3,
            leaseMs: 60_000,
          }),
        );
        const later = new Date(Date.now() + 60_000);
        const created = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.createJobs({
              txCtx,
              jobs: Array.from({ length: 6 }, (_, index) => ({
                id: stateAdapter.config.generateJobId(),
                typeName: index < 3 ? "block-batch-blocker" : "block-batch",
                input: null,
                priority: 0 as const,
                ...(index < 3 ? {} : { schedule: { at: later } }),
              })),
            }),
          ),
        );
        const blockerChains = created.slice(0, 3);
        const mainChains = created.slice(3);
        yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.addJobsBlockers({
              txCtx,
              jobBlockers: mainChains.map((mainChain, index) => ({
                jobId: mainChain.id,
                blockedByChainIds: [blockerChains[index].id],
              })),
            }),
          ),
        );
        yield* step(
          stateAdapter.rescheduleJobs({
            jobs: mainChains.map((mainChain) => ({
              jobId: mainChain.id,
              schedule: { afterMs: 0 },
            })),
          }),
        );
        const acquired = yield* step(
          stateAdapter.startJobAttempts({
            batchLimits: { "block-batch": 3 },
            workerId: worker.id,
            workerToken: worker.token,
            limit: 3,
          }),
        );
        const claimed = mainChains.map((mainChain) =>
          acquired.find((job) => job.id === mainChain.id)!,
        );

        yield* step(
          stateAdapter.withTransaction((txCtx) =>
            runInModeOf(
              stateAdapter,
              syncAsync(function* () {
                yield* step(
                  stateAdapter.completeJobs({
                    txCtx,
                    jobs: [{ jobId: blockerChains[1].id, output: null }],
                  }),
                );
                return yield* step(
                  stateAdapter.unblockJobs({ txCtx, blockedByChainIds: [blockerChains[1].id] }),
                );
              }),
            ),
          ),
        );

        const inputs = claimed.toReversed();
        const results = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.blockJobs({
              txCtx,
              jobs: inputs.map((job) => ({
                jobId: job.id,
                attemptToken: job.attemptToken!,
                workerId: worker.id,
              })),
            }),
          ),
        );

        assert.deepEqual(
          results.map((job) => [job!.id, job!.status]),
          [
            [claimed[2].id, "blocked"],
            [claimed[1].id, "running"],
            [claimed[0].id, "blocked"],
          ],
        );
        assert.equal(results[1]!.attempt, 1);
        assert.equal(results[1]!.attemptToken, claimed[1].attemptToken);
        assert.equal(results[1]!.attemptBy, worker.id);
      }),
    },
  ],
};

export const blockJobsLockWaitGroup: ConformanceGroup<LockWaitConformanceContext> = {
  name: "blockJobs",
  cases: [
    {
      name: "leaves a claimed job running when blocking waits on the head an unblock of its last blocker holds",
      run: async ({ createHolderStateAdapter, createWaiterStateAdapter }) => {
        await using holder = await createHolderStateAdapter();
        await using waiter = await createWaiterStateAdapter();
        const worker = await holder.startWorker({
          workerId: holder.config.generateWorkerId(),
          typeNames: ["block-race-unblock"],
          concurrency: 1,
          leaseMs: 60_000,
        });
        const [blockerChain, mainChain] = await holder.withTransaction(async (txCtx) =>
          holder.createJobs({
            txCtx,
            jobs: [
              {
                id: holder.config.generateJobId(),
                typeName: "block-race-unblock-blocker",
                input: null,
                priority: 0,
              },
              {
                id: holder.config.generateJobId(),
                typeName: "block-race-unblock",
                input: null,
                priority: 0,
                schedule: { at: new Date(Date.now() + 60_000) },
              },
            ],
          }),
        );
        await holder.withTransaction(async (txCtx) =>
          holder.addJobsBlockers({
            txCtx,
            jobBlockers: [{ jobId: mainChain.id, blockedByChainIds: [blockerChain.id] }],
          }),
        );
        await holder.rescheduleJobs({
          jobs: [{ jobId: mainChain.id, schedule: { afterMs: 0 } }],
        });
        const [claimedJob] = await holder.startJobAttempts({
          batchLimits: { "block-race-unblock": 1 },
          workerId: worker.id,
          workerToken: worker.token,
          limit: 1,
        });

        const { promise: unblocked, resolve: signalUnblocked } = Promise.withResolvers<void>();
        const { promise: unblockGate, resolve: releaseUnblock } = Promise.withResolvers<void>();
        const unblockTx = holder.withTransaction(async (txCtx) => {
          await holder.completeJobs({
            txCtx,
            jobs: [{ jobId: blockerChain.id, output: null }],
          });
          const result = await holder.unblockJobs({
            txCtx,
            blockedByChainIds: [blockerChain.id],
          });
          signalUnblocked();
          await unblockGate;
          return result;
        });
        await unblocked;

        let blockSettled = false;
        const blockTx = Promise.resolve(
          waiter.withTransaction(async (txCtx) =>
            waiter.blockJobs({
              txCtx,
              jobs: [
                {
                  jobId: claimedJob.id,
                  attemptToken: claimedJob.attemptToken!,
                  workerId: worker.id,
                },
              ],
            }),
          ),
        ).finally(() => {
          blockSettled = true;
        });

        await sleep(LOCK_BLOCK_OBSERVATION_MS);
        assert.equal(blockSettled, false);

        releaseUnblock();
        const [entry] = await unblockTx;
        assert.equal(entry.unblocked, false);
        assert.equal(entry.job.status, "running");

        const [result] = await blockTx;
        assert.equal(result!.status, "running");
        assert.equal(result!.attemptToken, claimedJob.attemptToken);
      },
    },
    {
      name: "moves a blocked job to pending when an unblock of its last blocker waits on the head blocking holds",
      run: async ({ createHolderStateAdapter, createWaiterStateAdapter }) => {
        await using holder = await createHolderStateAdapter();
        await using waiter = await createWaiterStateAdapter();
        const worker = await holder.startWorker({
          workerId: holder.config.generateWorkerId(),
          typeNames: ["block-race-block"],
          concurrency: 1,
          leaseMs: 60_000,
        });
        const [blockerChain, mainChain] = await holder.withTransaction(async (txCtx) =>
          holder.createJobs({
            txCtx,
            jobs: [
              {
                id: holder.config.generateJobId(),
                typeName: "block-race-block-blocker",
                input: null,
                priority: 0,
              },
              {
                id: holder.config.generateJobId(),
                typeName: "block-race-block",
                input: null,
                priority: 0,
                schedule: { at: new Date(Date.now() + 60_000) },
              },
            ],
          }),
        );
        await holder.withTransaction(async (txCtx) =>
          holder.addJobsBlockers({
            txCtx,
            jobBlockers: [{ jobId: mainChain.id, blockedByChainIds: [blockerChain.id] }],
          }),
        );
        await holder.rescheduleJobs({
          jobs: [{ jobId: mainChain.id, schedule: { afterMs: 0 } }],
        });
        const [claimedJob] = await holder.startJobAttempts({
          batchLimits: { "block-race-block": 1 },
          workerId: worker.id,
          workerToken: worker.token,
          limit: 1,
        });

        const { promise: blocked, resolve: signalBlocked } = Promise.withResolvers<void>();
        const { promise: blockGate, resolve: releaseBlock } = Promise.withResolvers<void>();
        const blockTx = holder.withTransaction(async (txCtx) => {
          const result = await holder.blockJobs({
            txCtx,
            jobs: [
              {
                jobId: claimedJob.id,
                attemptToken: claimedJob.attemptToken!,
                workerId: worker.id,
              },
            ],
          });
          signalBlocked();
          await blockGate;
          return result;
        });
        await blocked;

        let unblockSettled = false;
        const unblockTx = Promise.resolve(
          waiter.withTransaction(async (txCtx) => {
            await waiter.completeJobs({
              txCtx,
              jobs: [{ jobId: blockerChain.id, output: null }],
            });
            return waiter.unblockJobs({
              txCtx,
              blockedByChainIds: [blockerChain.id],
            });
          }),
        ).finally(() => {
          unblockSettled = true;
        });

        await sleep(LOCK_BLOCK_OBSERVATION_MS);
        assert.equal(unblockSettled, false);

        releaseBlock();
        const [result] = await blockTx;
        assert.equal(result!.status, "blocked");

        const [entry] = await unblockTx;
        assert.equal(entry.unblocked, true);
        assert.equal(entry.job.status, "pending");
        const [stored] = await holder.getJobs({ jobIds: [claimedJob.id] });
        assert.equal(stored!.status, "pending");
        assert.equal(stored!.attempt, 0);
      },
    },
    {
      name: "blocks a batch holding a blocker's tail and its dependent without deadlocking against the completion of that blocker",
      run: async ({ createHolderStateAdapter, createWaiterStateAdapter }) => {
        await using holder = await createHolderStateAdapter();
        await using waiter = await createWaiterStateAdapter();
        const worker = await holder.startWorker({
          workerId: holder.config.generateWorkerId(),
          typeNames: ["block-order"],
          concurrency: 2,
          leaseMs: 60_000,
        });
        const [dependentId, blockerId] = [
          holder.config.generateJobId(),
          holder.config.generateJobId(),
        ].toSorted((a, b) => (a < b ? -1 : 1));
        const later = new Date(Date.now() + 60_000);
        const [gateChain] = await holder.withTransaction(async (txCtx) =>
          holder.createJobs({
            txCtx,
            jobs: [
              {
                id: holder.config.generateJobId(),
                typeName: "block-order-gate",
                input: null,
                priority: 0,
              },
              {
                id: blockerId,
                typeName: "block-order",
                input: null,
                priority: 0,
                schedule: { at: later },
              },
              {
                id: dependentId,
                typeName: "block-order",
                input: null,
                priority: 0,
                schedule: { at: later },
              },
            ],
          }),
        );
        await holder.withTransaction(async (txCtx) =>
          holder.addJobsBlockers({
            txCtx,
            jobBlockers: [
              { jobId: blockerId, blockedByChainIds: [gateChain.id] },
              { jobId: dependentId, blockedByChainIds: [blockerId] },
            ],
          }),
        );
        await holder.rescheduleJobs({
          jobs: [blockerId, dependentId].map((jobId) => ({ jobId, schedule: { afterMs: 0 } })),
        });
        const claimedJobs = await holder.startJobAttempts({
          batchLimits: { "block-order": 2 },
          workerId: worker.id,
          workerToken: worker.token,
          limit: 2,
        });
        assert.equal(claimedJobs.length, 2);

        const { promise: completed, resolve: signalCompleted } = Promise.withResolvers<void>();
        const { promise: completerGate, resolve: releaseCompleter } = Promise.withResolvers<void>();
        const completerTx = holder.withTransaction(async (txCtx) => {
          await holder.completeJobs({ txCtx, jobs: [{ jobId: blockerId, output: null }] });
          signalCompleted();
          await completerGate;
          return holder.unblockJobs({ txCtx, blockedByChainIds: [blockerId] });
        });
        await completed;

        let blockSettled = false;
        const blockTx = Promise.resolve(
          waiter.withTransaction(async (txCtx) =>
            waiter.blockJobs({
              txCtx,
              jobs: [blockerId, dependentId].map((jobId) => ({
                jobId,
                attemptToken: claimedJobs.find((job) => job.id === jobId)!.attemptToken!,
                workerId: worker.id,
              })),
            }),
          ),
        ).finally(() => {
          blockSettled = true;
        });

        await sleep(LOCK_BLOCK_OBSERVATION_MS);
        assert.equal(blockSettled, false);

        releaseCompleter();
        assert.notEqual(
          await raceWithSleep(
            Promise.all([completerTx, blockTx]).then(() => "settled"),
            5 * LOCK_BLOCK_OBSERVATION_MS,
          ),
          undefined,
        );
        const [entry] = await completerTx;
        assert.equal(entry.jobId, dependentId);
        assert.equal(entry.job.status, "running");
        const results = await blockTx;
        assert.deepEqual(
          results.map((job) => job?.status),
          [undefined, "running"],
        );
      },
    },
    {
      name: "blocks a batch whose dependent waits on another chain of the batch without deadlocking against the completion of their shared blocker",
      run: async ({ createHolderStateAdapter, createWaiterStateAdapter }) => {
        await using holder = await createHolderStateAdapter();
        await using waiter = await createWaiterStateAdapter();
        const worker = await holder.startWorker({
          workerId: holder.config.generateWorkerId(),
          typeNames: ["block-level"],
          concurrency: 2,
          leaseMs: 60_000,
        });
        const [lowerDependentId, upperDependentId] = [
          holder.config.generateJobId(),
          holder.config.generateJobId(),
        ].toSorted((a, b) => (a < b ? -1 : 1));
        const later = new Date(Date.now() + 60_000);
        const [gateChain] = await holder.withTransaction(async (txCtx) =>
          holder.createJobs({
            txCtx,
            jobs: [
              {
                id: holder.config.generateJobId(),
                typeName: "block-level-gate",
                input: null,
                priority: 0,
              },
              {
                id: lowerDependentId,
                typeName: "block-level",
                input: null,
                priority: 0,
                schedule: { at: later },
              },
              {
                id: upperDependentId,
                typeName: "block-level",
                input: null,
                priority: 0,
                schedule: { at: later },
              },
            ],
          }),
        );
        await holder.withTransaction(async (txCtx) =>
          holder.addJobsBlockers({
            txCtx,
            jobBlockers: [
              { jobId: upperDependentId, blockedByChainIds: [gateChain.id] },
              { jobId: lowerDependentId, blockedByChainIds: [gateChain.id, upperDependentId] },
            ],
          }),
        );
        await holder.rescheduleJobs({
          jobs: [lowerDependentId, upperDependentId].map((jobId) => ({
            jobId,
            schedule: { afterMs: 0 },
          })),
        });
        const claimedJobs = await holder.startJobAttempts({
          batchLimits: { "block-level": 2 },
          workerId: worker.id,
          workerToken: worker.token,
          limit: 2,
        });
        assert.equal(claimedJobs.length, 2);

        const { promise: locked, resolve: signalLocked } = Promise.withResolvers<void>();
        const { promise: lockGate, resolve: releaseLock } = Promise.withResolvers<void>();
        const lockTx = holder.withTransaction(async (txCtx) => {
          await holder.getChains({ txCtx, chainIds: [lowerDependentId], lock: "exclusive" });
          signalLocked();
          await lockGate;
        });
        await locked;

        let unblockSettled = false;
        const unblockTx = Promise.resolve(
          holder.withTransaction(async (txCtx) => {
            await holder.completeJobs({ txCtx, jobs: [{ jobId: gateChain.id, output: null }] });
            return holder.unblockJobs({ txCtx, blockedByChainIds: [gateChain.id] });
          }),
        ).finally(() => {
          unblockSettled = true;
        });
        await sleep(LOCK_BLOCK_OBSERVATION_MS);

        let blockSettled = false;
        const blockTx = Promise.resolve(
          waiter.withTransaction(async (txCtx) =>
            waiter.blockJobs({
              txCtx,
              jobs: [lowerDependentId, upperDependentId].map((jobId) => ({
                jobId,
                attemptToken: claimedJobs.find((job) => job.id === jobId)!.attemptToken!,
                workerId: worker.id,
              })),
            }),
          ),
        ).finally(() => {
          blockSettled = true;
        });
        await sleep(LOCK_BLOCK_OBSERVATION_MS);
        assert.equal(unblockSettled, false);
        assert.equal(blockSettled, false);

        releaseLock();
        assert.notEqual(
          await raceWithSleep(
            Promise.all([lockTx, unblockTx, blockTx]).then(() => "settled"),
            5 * LOCK_BLOCK_OBSERVATION_MS,
          ),
          undefined,
        );
        assert.deepEqual(
          (await unblockTx).map((entry) => [entry.jobId, entry.unblocked, entry.job.status]),
          [
            [lowerDependentId, false, "running"],
            [upperDependentId, false, "running"],
          ],
        );
        assert.deepEqual(
          (await blockTx).map((job) => job?.status),
          ["blocked", "running"],
        );
      },
    },
    {
      name: "blocks a batch holding a blocker and a chain two levels below it without deadlocking against a deletion that spans the chain between them",
      run: async ({ createHolderStateAdapter, createWaiterStateAdapter }) => {
        await using holder = await createHolderStateAdapter();
        await using waiter = await createWaiterStateAdapter();
        const worker = await holder.startWorker({
          workerId: holder.config.generateWorkerId(),
          typeNames: ["block-span"],
          concurrency: 2,
          leaseMs: 60_000,
        });
        const [bottomId, topId] = [
          holder.config.generateJobId(),
          holder.config.generateJobId(),
        ].toSorted((a, b) => (a < b ? -1 : 1));
        const middleId = holder.config.generateJobId();
        await holder.withTransaction(async (txCtx) =>
          holder.createJobs({
            txCtx,
            jobs: [
              {
                id: topId,
                typeName: "block-span",
                input: null,
                priority: 0,
              },
              {
                id: middleId,
                typeName: "block-span-middle",
                input: null,
                priority: 0,
              },
              {
                id: bottomId,
                typeName: "block-span",
                input: null,
                priority: 0,
                schedule: { at: new Date(Date.now() + 60_000) },
              },
            ],
          }),
        );
        await holder.withTransaction(async (txCtx) =>
          holder.addJobsBlockers({
            txCtx,
            jobBlockers: [
              { jobId: middleId, blockedByChainIds: [topId] },
              { jobId: bottomId, blockedByChainIds: [middleId] },
            ],
          }),
        );
        await holder.rescheduleJobs({
          jobs: [{ jobId: bottomId, schedule: { afterMs: 0 } }],
        });
        const claimedJobs = await holder.startJobAttempts({
          batchLimits: { "block-span": 2 },
          workerId: worker.id,
          workerToken: worker.token,
          limit: 2,
        });
        assert.equal(claimedJobs.length, 2);

        const { promise: locked, resolve: signalLocked } = Promise.withResolvers<void>();
        const { promise: lockGate, resolve: releaseLock } = Promise.withResolvers<void>();
        const lockTx = holder.withTransaction(async (txCtx) => {
          await holder.getChains({ txCtx, chainIds: [topId], lock: "exclusive" });
          signalLocked();
          await lockGate;
        });
        await locked;

        let deleteSettled = false;
        const deleteTx = Promise.resolve(
          holder.withTransaction(async (txCtx) =>
            holder.deleteChains({ txCtx, chainIds: [topId, middleId, bottomId] }),
          ),
        ).finally(() => {
          deleteSettled = true;
        });
        await sleep(LOCK_BLOCK_OBSERVATION_MS);

        let blockSettled = false;
        const blockTx = Promise.resolve(
          waiter.withTransaction(async (txCtx) =>
            waiter.blockJobs({
              txCtx,
              jobs: [topId, bottomId].map((jobId) => ({
                jobId,
                attemptToken: claimedJobs.find((job) => job.id === jobId)!.attemptToken!,
                workerId: worker.id,
              })),
            }),
          ),
        ).finally(() => {
          blockSettled = true;
        });
        await sleep(LOCK_BLOCK_OBSERVATION_MS);
        assert.equal(deleteSettled, false);
        assert.equal(blockSettled, false);

        releaseLock();
        assert.notEqual(
          await raceWithSleep(
            Promise.all([lockTx, deleteTx, blockTx]).then(() => "settled"),
            5 * LOCK_BLOCK_OBSERVATION_MS,
          ),
          undefined,
        );
        assert.deepEqual(
          (await deleteTx).map((chain) => [chain?.head.id, chain?.referenced]),
          [
            [topId, false],
            [middleId, false],
            [bottomId, false],
          ],
        );
        assert.deepEqual(await blockTx, [undefined, undefined]);
      },
    },
  ],
};

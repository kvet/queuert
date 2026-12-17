import assert from "node:assert/strict";

import { raceWithSleep, sleep } from "@queuert/helpers/sleep";
import { dynamicSyncAsync, resource, step, wait } from "@queuert/sync-async";

import type { ConformanceGroup } from "../../conformance/runner.ts";
import type { LockWaitConformanceContext, StateAdapterConformanceContext } from "../types.ts";

const LOCK_BLOCK_OBSERVATION_MS = 100;
const SETTLE_BOUND_MS = 2_000;

export const startJobAttemptGroup: ConformanceGroup<StateAdapterConformanceContext> = {
  name: "startJobAttempts",
  cases: [
    {
      name: "acquires oldest eligible pending job",
      run: dynamicSyncAsync(function* ({ createStateAdapter }) {
        const stateAdapter = yield* resource(createStateAdapter());

        const worker = yield* step(
          stateAdapter.startWorker({
            workerId: stateAdapter.config.generateWorkerId(),
            typeNames: ["acquire-test"],
            concurrency: 1,
            leaseMs: 60_000,
          }),
        );
        yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.createJobs({
              txCtx,
              jobs: [
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "acquire-test",
                  input: { order: 1 },
                  priority: 0,
                },
              ],
            }),
          ),
        );
        yield* wait(sleep(5));

        yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.createJobs({
              txCtx,
              jobs: [
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "acquire-test",
                  input: { order: 2 },
                  priority: 0,
                },
              ],
            }),
          ),
        );

        const [acquired] = yield* step(
          stateAdapter.startJobAttempts({
            workerId: worker.id,
            workerToken: worker.token,
            batchLimits: { "acquire-test": 1 },
            limit: 1,
          }),
        );

        assert.notEqual(acquired, undefined);
        assert.deepEqual(acquired.input, { order: 1 });
        assert.equal(acquired.status, "running");
        assert.ok(acquired.attemptAt instanceof Date);
        assert.equal(acquired.attemptBy, worker.id);
        assert.equal(typeof acquired.attemptToken, "string");
        assert.equal(acquired.completedAt, null);
        assert.equal(acquired.attempt, 1);
      }),
    },
    {
      name: "returns no jobs when no eligible jobs exist",
      run: dynamicSyncAsync(function* ({ createStateAdapter }) {
        const stateAdapter = yield* resource(createStateAdapter());

        const worker = yield* step(
          stateAdapter.startWorker({
            workerId: stateAdapter.config.generateWorkerId(),
            typeNames: ["nonexistent-type"],
            concurrency: 1,
            leaseMs: 60_000,
          }),
        );
        const acquired = yield* step(
          stateAdapter.startJobAttempts({
            workerId: worker.id,
            workerToken: worker.token,
            batchLimits: { "nonexistent-type": 1 },
            limit: 1,
          }),
        );

        assert.deepEqual(acquired, []);
      }),
    },
    {
      name: "does not acquire blocked jobs",
      run: dynamicSyncAsync(function* ({ createStateAdapter }) {
        const stateAdapter = yield* resource(createStateAdapter());

        const worker = yield* step(
          stateAdapter.startWorker({
            workerId: stateAdapter.config.generateWorkerId(),
            typeNames: ["blocked-skip"],
            concurrency: 1,
            leaseMs: 60_000,
          }),
        );
        const [blockerChain] = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.createJobs({
              txCtx,
              jobs: [
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "blocked-skip",
                  input: null,
                  priority: 0,
                },
              ],
            }),
          ),
        );

        const [mainChain] = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.createJobs({
              txCtx,
              jobs: [
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "blocked-skip",
                  input: null,
                  priority: 0,
                },
              ],
            }),
          ),
        );

        yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.addJobsBlockers({
              txCtx,
              jobBlockers: [
                { jobId: mainChain.head.id, blockedByChainIds: [blockerChain.head.chainId] },
              ],
            }),
          ),
        );

        const [acquired] = yield* step(
          stateAdapter.startJobAttempts({
            workerId: worker.id,
            workerToken: worker.token,
            batchLimits: { "blocked-skip": 1 },
            limit: 1,
          }),
        );

        assert.notEqual(acquired, undefined);
        assert.equal(acquired.id, blockerChain.head.id);
      }),
    },
    {
      name: "acquires a due pending job whose blocker has not completed as running, its pending chain running",
      run: dynamicSyncAsync(function* ({ createStateAdapter }) {
        const stateAdapter = yield* resource(createStateAdapter());

        const worker = yield* step(
          stateAdapter.startWorker({
            workerId: stateAdapter.config.generateWorkerId(),
            typeNames: ["claim-waiting"],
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
                  typeName: "claim-waiting-blocker",
                  input: null,
                  priority: 0,
                },
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "claim-waiting",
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

        const [acquired] = yield* step(
          stateAdapter.startJobAttempts({
            workerId: worker.id,
            workerToken: worker.token,
            batchLimits: { "claim-waiting": 1 },
            limit: 1,
          }),
        );

        assert.equal(acquired.id, mainChain.id);
        assert.equal(acquired.status, "running");
        assert.equal(acquired.attempt, 1);
        assert.equal(acquired.attemptBy, worker.id);
        assert.notEqual(acquired.attemptToken, null);
        assert.equal(acquired.hasBlockers, true);
        assert.equal(acquired.chain.status, "running");
      }),
    },
    {
      name: "does not acquire blocked jobs when no unblocked jobs exist",
      run: dynamicSyncAsync(function* ({ createStateAdapter }) {
        const stateAdapter = yield* resource(createStateAdapter());

        const worker = yield* step(
          stateAdapter.startWorker({
            workerId: stateAdapter.config.generateWorkerId(),
            typeNames: ["blocked-only"],
            concurrency: 1,
            leaseMs: 60_000,
          }),
        );
        const [blockerChain] = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.createJobs({
              txCtx,
              jobs: [
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "blocked-only",
                  input: null,
                  priority: 0,
                },
              ],
            }),
          ),
        );

        yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.completeJobs({
              txCtx,
              jobs: [{ jobId: blockerChain.head.id, output: null }],
            }),
          ),
        );

        const [blockedChain] = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.createJobs({
              txCtx,
              jobs: [
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "blocked-only",
                  input: { value: "blocked" },
                  priority: 0,
                },
              ],
            }),
          ),
        );

        const [anotherBlockerChain] = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.createJobs({
              txCtx,
              jobs: [
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "blocked-only",
                  input: null,
                  priority: 0,
                },
              ],
            }),
          ),
        );

        yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.addJobsBlockers({
              txCtx,
              jobBlockers: [
                {
                  jobId: blockedChain.head.id,
                  blockedByChainIds: [anotherBlockerChain.head.chainId],
                },
              ],
            }),
          ),
        );

        const [acquired] = yield* step(
          stateAdapter.startJobAttempts({
            workerId: worker.id,
            workerToken: worker.token,
            batchLimits: { "blocked-only": 1 },
            limit: 1,
          }),
        );

        assert.notEqual(acquired, undefined);
        assert.equal(acquired.id, anotherBlockerChain.head.id);

        const acquired2 = yield* step(
          stateAdapter.startJobAttempts({
            workerId: worker.id,
            workerToken: worker.token,
            batchLimits: { "blocked-only": 1 },
            limit: 1,
          }),
        );

        assert.deepEqual(acquired2, []);
      }),
    },
    {
      name: "does not acquire jobs scheduled in the future",
      run: dynamicSyncAsync(function* ({ createStateAdapter }) {
        const stateAdapter = yield* resource(createStateAdapter());

        const worker = yield* step(
          stateAdapter.startWorker({
            workerId: stateAdapter.config.generateWorkerId(),
            typeNames: ["future-acquire"],
            concurrency: 1,
            leaseMs: 60_000,
          }),
        );
        yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.createJobs({
              txCtx,
              jobs: [
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "future-acquire",
                  input: null,
                  schedule: { afterMs: 60_000 },
                  priority: 0,
                },
              ],
            }),
          ),
        );

        const acquired = yield* step(
          stateAdapter.startJobAttempts({
            workerId: worker.id,
            workerToken: worker.token,
            batchLimits: { "future-acquire": 1 },
            limit: 1,
          }),
        );

        assert.deepEqual(acquired, []);
      }),
    },
    {
      name: "acquires up to limit jobs, oldest first",
      run: dynamicSyncAsync(function* ({ createStateAdapter }) {
        const stateAdapter = yield* resource(createStateAdapter());

        const worker = yield* step(
          stateAdapter.startWorker({
            workerId: stateAdapter.config.generateWorkerId(),
            typeNames: ["acquire-limit"],
            concurrency: 1,
            leaseMs: 60_000,
          }),
        );
        const createdChains = [];
        for (let order = 1; order <= 3; order++) {
          const [createdChain] = yield* step(
            stateAdapter.withTransaction((txCtx) =>
              stateAdapter.createJobs({
                txCtx,
                jobs: [
                  {
                    id: stateAdapter.config.generateJobId(),
                    typeName: "acquire-limit",
                    input: { order },
                    priority: 0,
                  },
                ],
              }),
            ),
          );
          createdChains.push(createdChain);
          yield* wait(sleep(5));
        }

        const firstBatch = yield* step(
          stateAdapter.startJobAttempts({
            workerId: worker.id,
            workerToken: worker.token,
            batchLimits: { "acquire-limit": 1 },
            limit: 2,
          }),
        );
        assert.deepEqual(
          firstBatch.map((job) => job.id).sort(),
          [createdChains[0].head.id, createdChains[1].head.id].sort(),
        );
        for (const job of firstBatch) {
          assert.equal(job.status, "running");
          assert.equal(job.attemptBy, worker.id);
          assert.equal(job.attempt, 1);
        }
        assert.equal(new Set(firstBatch.map((job) => job.attemptToken)).size, firstBatch.length);

        const secondBatch = yield* step(
          stateAdapter.startJobAttempts({
            workerId: worker.id,
            workerToken: worker.token,
            batchLimits: { "acquire-limit": 1 },
            limit: 5,
          }),
        );
        assert.deepEqual(
          secondBatch.map((job) => job.id),
          [createdChains[2].head.id],
        );
      }),
    },
    {
      name: "acquires jobs of several types in one call",
      run: dynamicSyncAsync(function* ({ createStateAdapter }) {
        const stateAdapter = yield* resource(createStateAdapter());

        const worker = yield* step(
          stateAdapter.startWorker({
            workerId: stateAdapter.config.generateWorkerId(),
            typeNames: ["acquire-multi-a", "acquire-multi-b"],
            concurrency: 1,
            leaseMs: 60_000,
          }),
        );
        const [chainA, chainB] = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.createJobs({
              txCtx,
              jobs: [
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "acquire-multi-a",
                  input: null,
                  priority: 0,
                },
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "acquire-multi-b",
                  input: null,
                  priority: 0,
                },
              ],
            }),
          ),
        );

        const acquired = yield* step(
          stateAdapter.startJobAttempts({
            workerId: worker.id,
            workerToken: worker.token,
            batchLimits: { "acquire-multi-a": 1, "acquire-multi-b": 1 },
            limit: 5,
          }),
        );

        assert.deepEqual(
          acquired.map((job) => job.id).sort(),
          [chainA.head.id, chainB.head.id].sort(),
        );
        for (const job of acquired) {
          assert.equal(job.chain.id, job.chainId);
          assert.equal(job.hasBlockers, false);
        }
      }),
    },
    {
      name: "fills limit from one type when the other typeNames have no due jobs",
      run: dynamicSyncAsync(function* ({ createStateAdapter }) {
        const stateAdapter = yield* resource(createStateAdapter());

        const worker = yield* step(
          stateAdapter.startWorker({
            workerId: stateAdapter.config.generateWorkerId(),
            typeNames: ["acquire-fill-a", "acquire-fill-b", "acquire-fill-c"],
            concurrency: 5,
            leaseMs: 60_000,
          }),
        );
        const chains = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.createJobs({
              txCtx,
              jobs: Array.from({ length: 6 }, () => ({
                id: stateAdapter.config.generateJobId(),
                typeName: "acquire-fill-a",
                input: null,
                priority: 0,
              })),
            }),
          ),
        );

        const acquired = yield* step(
          stateAdapter.startJobAttempts({
            workerId: worker.id,
            workerToken: worker.token,
            batchLimits: { "acquire-fill-a": 1, "acquire-fill-b": 1, "acquire-fill-c": 1 },
            limit: 5,
          }),
        );

        assert.equal(acquired.length, 5);
        assert.equal(new Set(acquired.map((job) => job.id)).size, 5);
        for (const job of acquired) {
          assert.equal(
            chains.some((chain) => chain.head.id === job.id),
            true,
          );
        }
      }),
    },
    {
      name: "acquires up to limit batches of a type's oldest jobs, every batch full but the last",
      run: dynamicSyncAsync(function* ({ createStateAdapter }) {
        const stateAdapter = yield* resource(createStateAdapter());

        const worker = yield* step(
          stateAdapter.startWorker({
            workerId: stateAdapter.config.generateWorkerId(),
            typeNames: ["acquire-batch"],
            concurrency: 2,
            leaseMs: 60_000,
          }),
        );
        const older = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.createJobs({
              txCtx,
              jobs: Array.from({ length: 6 }, () => ({
                id: stateAdapter.config.generateJobId(),
                typeName: "acquire-batch",
                input: null,
                priority: 0,
              })),
            }),
          ),
        );
        yield* wait(sleep(10));
        const newer = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.createJobs({
              txCtx,
              jobs: Array.from({ length: 2 }, () => ({
                id: stateAdapter.config.generateJobId(),
                typeName: "acquire-batch",
                input: null,
                priority: 0,
              })),
            }),
          ),
        );

        const acquired = yield* step(
          stateAdapter.startJobAttempts({
            workerId: worker.id,
            workerToken: worker.token,
            batchLimits: { "acquire-batch": 3 },
            limit: 2,
          }),
        );

        assert.deepEqual(
          acquired.map((job) => job.id).sort(),
          older.map((chain) => chain.head.id).sort(),
        );

        const rest = yield* step(
          stateAdapter.startJobAttempts({
            workerId: worker.id,
            workerToken: worker.token,
            batchLimits: { "acquire-batch": 3 },
            limit: 2,
          }),
        );

        assert.deepEqual(
          rest.map((job) => job.id).sort(),
          newer.map((chain) => chain.head.id).sort(),
        );
      }),
    },
    {
      name: "counts batches of every type against limit",
      run: dynamicSyncAsync(function* ({ createStateAdapter }) {
        const stateAdapter = yield* resource(createStateAdapter());

        const worker = yield* step(
          stateAdapter.startWorker({
            workerId: stateAdapter.config.generateWorkerId(),
            typeNames: ["acquire-batch-a", "acquire-batch-b"],
            concurrency: 3,
            leaseMs: 60_000,
          }),
        );
        yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.createJobs({
              txCtx,
              jobs: Array.from({ length: 4 }, () => ({
                id: stateAdapter.config.generateJobId(),
                typeName: "acquire-batch-a",
                input: null,
                priority: 0,
              })),
            }),
          ),
        );
        yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.createJobs({
              txCtx,
              jobs: Array.from({ length: 3 }, () => ({
                id: stateAdapter.config.generateJobId(),
                typeName: "acquire-batch-b",
                input: null,
                priority: 0,
              })),
            }),
          ),
        );

        const acquired = yield* step(
          stateAdapter.startJobAttempts({
            workerId: worker.id,
            workerToken: worker.token,
            batchLimits: { "acquire-batch-a": 3, "acquire-batch-b": 1 },
            limit: 3,
          }),
        );

        assert.equal(
          Math.ceil(acquired.filter((job) => job.typeName === "acquire-batch-a").length / 3) +
            acquired.filter((job) => job.typeName === "acquire-batch-b").length,
          3,
        );
      }),
    },
    {
      name: "acquires the oldest batches across types",
      run: dynamicSyncAsync(function* ({ createStateAdapter }) {
        const stateAdapter = yield* resource(createStateAdapter());

        const worker = yield* step(
          stateAdapter.startWorker({
            workerId: stateAdapter.config.generateWorkerId(),
            typeNames: ["acquire-oldest-a", "acquire-oldest-b"],
            concurrency: 2,
            leaseMs: 60_000,
          }),
        );
        const older = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.createJobs({
              txCtx,
              jobs: Array.from({ length: 4 }, () => ({
                id: stateAdapter.config.generateJobId(),
                typeName: "acquire-oldest-b",
                input: null,
                priority: 0,
              })),
            }),
          ),
        );
        yield* wait(sleep(10));
        yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.createJobs({
              txCtx,
              jobs: [
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "acquire-oldest-a",
                  input: null,
                  priority: 0,
                },
              ],
            }),
          ),
        );

        const acquired = yield* step(
          stateAdapter.startJobAttempts({
            workerId: worker.id,
            workerToken: worker.token,
            batchLimits: { "acquire-oldest-a": 1, "acquire-oldest-b": 2 },
            limit: 2,
          }),
        );

        assert.deepEqual(
          acquired.map((job) => job.id).sort(),
          older.map((chain) => chain.head.id).sort(),
        );
      }),
    },
    {
      name: "acquires the highest-priority due job first, then the oldest",
      run: dynamicSyncAsync(function* ({ createStateAdapter }) {
        const stateAdapter = yield* resource(createStateAdapter());

        const worker = yield* step(
          stateAdapter.startWorker({
            workerId: stateAdapter.config.generateWorkerId(),
            typeNames: ["priority-order"],
            concurrency: 1,
            leaseMs: 60_000,
          }),
        );
        const createdIds = [];
        for (const priority of [0, 3, 3, -2] as const) {
          const [createdChain] = yield* step(
            stateAdapter.withTransaction((txCtx) =>
              stateAdapter.createJobs({
                txCtx,
                jobs: [
                  {
                    id: stateAdapter.config.generateJobId(),
                    typeName: "priority-order",
                    input: null,
                    priority,
                  },
                ],
              }),
            ),
          );
          createdIds.push(createdChain.head.id);
          yield* wait(sleep(10));
        }

        const claimedIds = [];
        for (let claim = 0; claim < createdIds.length; claim++) {
          const [claimed] = yield* step(
            stateAdapter.startJobAttempts({
              workerId: worker.id,
              workerToken: worker.token,
              batchLimits: { "priority-order": 1 },
              limit: 1,
            }),
          );
          claimedIds.push(claimed.id);
        }

        assert.deepEqual(claimedIds, [createdIds[1], createdIds[2], createdIds[0], createdIds[3]]);
      }),
    },
    {
      name: "acquires a due lower-priority job while higher-priority jobs are scheduled in the future",
      run: dynamicSyncAsync(function* ({ createStateAdapter }) {
        const stateAdapter = yield* resource(createStateAdapter());

        const worker = yield* step(
          stateAdapter.startWorker({
            workerId: stateAdapter.config.generateWorkerId(),
            typeNames: ["priority-future"],
            concurrency: 1,
            leaseMs: 60_000,
          }),
        );
        yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.createJobs({
              txCtx,
              jobs: Array.from({ length: 3 }, () => ({
                id: stateAdapter.config.generateJobId(),
                typeName: "priority-future",
                input: null,
                priority: 5,
                schedule: { afterMs: 60_000 },
              })),
            }),
          ),
        );
        const [due] = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.createJobs({
              txCtx,
              jobs: [
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "priority-future",
                  input: null,
                  priority: -5,
                },
              ],
            }),
          ),
        );

        const acquired = yield* step(
          stateAdapter.startJobAttempts({
            workerId: worker.id,
            workerToken: worker.token,
            batchLimits: { "priority-future": 5 },
            limit: 5,
          }),
        );

        assert.deepEqual(
          acquired.map((job) => job.id),
          [due.head.id],
        );
      }),
    },
    {
      name: "splits a type's due jobs into batches in priority order, a batch spanning levels",
      run: dynamicSyncAsync(function* ({ createStateAdapter }) {
        const stateAdapter = yield* resource(createStateAdapter());

        const worker = yield* step(
          stateAdapter.startWorker({
            workerId: stateAdapter.config.generateWorkerId(),
            typeNames: ["priority-batch"],
            concurrency: 2,
            leaseMs: 60_000,
          }),
        );
        const createdIds = [];
        for (const priority of [0, 5, 0, 5, -1] as const) {
          const [createdChain] = yield* step(
            stateAdapter.withTransaction((txCtx) =>
              stateAdapter.createJobs({
                txCtx,
                jobs: [
                  {
                    id: stateAdapter.config.generateJobId(),
                    typeName: "priority-batch",
                    input: null,
                    priority,
                  },
                ],
              }),
            ),
          );
          createdIds.push(createdChain.head.id);
          yield* wait(sleep(10));
        }

        const first = yield* step(
          stateAdapter.startJobAttempts({
            workerId: worker.id,
            workerToken: worker.token,
            batchLimits: { "priority-batch": 3 },
            limit: 1,
          }),
        );
        const second = yield* step(
          stateAdapter.startJobAttempts({
            workerId: worker.id,
            workerToken: worker.token,
            batchLimits: { "priority-batch": 3 },
            limit: 1,
          }),
        );

        assert.deepEqual(
          first.map((job) => job.id).sort(),
          [createdIds[1], createdIds[3], createdIds[0]].sort(),
        );
        assert.deepEqual(second.map((job) => job.id).sort(), [createdIds[2], createdIds[4]].sort());
      }),
    },
    {
      name: "acquires the batches whose first job has the highest priority across types",
      run: dynamicSyncAsync(function* ({ createStateAdapter }) {
        const stateAdapter = yield* resource(createStateAdapter());

        const worker = yield* step(
          stateAdapter.startWorker({
            workerId: stateAdapter.config.generateWorkerId(),
            typeNames: ["priority-across-a", "priority-across-b"],
            concurrency: 2,
            leaseMs: 60_000,
          }),
        );
        const older = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.createJobs({
              txCtx,
              jobs: Array.from({ length: 2 }, () => ({
                id: stateAdapter.config.generateJobId(),
                typeName: "priority-across-a",
                input: null,
                priority: 0,
              })),
            }),
          ),
        );
        yield* wait(sleep(10));
        const newer = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.createJobs({
              txCtx,
              jobs: [
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "priority-across-b",
                  input: null,
                  priority: 2,
                },
              ],
            }),
          ),
        );

        const first = yield* step(
          stateAdapter.startJobAttempts({
            workerId: worker.id,
            workerToken: worker.token,
            batchLimits: { "priority-across-a": 2, "priority-across-b": 2 },
            limit: 1,
          }),
        );
        const second = yield* step(
          stateAdapter.startJobAttempts({
            workerId: worker.id,
            workerToken: worker.token,
            batchLimits: { "priority-across-a": 2, "priority-across-b": 2 },
            limit: 1,
          }),
        );

        assert.deepEqual(
          first.map((job) => job.id),
          [newer[0].head.id],
        );
        assert.deepEqual(
          second.map((job) => job.id).sort(),
          older.map((chain) => chain.head.id).sort(),
        );
      }),
    },
    {
      name: "acquires several batches in one call by the priority of their first job, a batch carrying lower-priority jobs ahead of another type",
      run: dynamicSyncAsync(function* ({ createStateAdapter }) {
        const stateAdapter = yield* resource(createStateAdapter());

        const batchLimits = { "priority-carry-a": 2, "priority-carry-b": 2 };
        const worker = yield* step(
          stateAdapter.startWorker({
            workerId: stateAdapter.config.generateWorkerId(),
            typeNames: Object.keys(batchLimits),
            concurrency: 3,
            leaseMs: 60_000,
          }),
        );
        const createdIds = [];
        for (const [typeName, priority] of [
          ["priority-carry-a", 5],
          ["priority-carry-a", 0],
          ["priority-carry-a", 0],
          ["priority-carry-b", 3],
        ] as const) {
          const [createdChain] = yield* step(
            stateAdapter.withTransaction((txCtx) =>
              stateAdapter.createJobs({
                txCtx,
                jobs: [
                  { id: stateAdapter.config.generateJobId(), typeName, input: null, priority },
                ],
              }),
            ),
          );
          createdIds.push(createdChain.head.id);
          yield* wait(sleep(10));
        }

        const first = yield* step(
          stateAdapter.startJobAttempts({
            workerId: worker.id,
            workerToken: worker.token,
            batchLimits,
            limit: 2,
          }),
        );
        const second = yield* step(
          stateAdapter.startJobAttempts({
            workerId: worker.id,
            workerToken: worker.token,
            batchLimits,
            limit: 2,
          }),
        );

        assert.deepEqual(
          first.map((job) => job.id).sort(),
          [createdIds[0], createdIds[1], createdIds[3]].sort(),
        );
        assert.deepEqual(
          second.map((job) => job.id),
          [createdIds[2]],
        );
      }),
    },
    {
      name: "acquires across types by priority, then the oldest, passing types without jobs and levels with only future jobs",
      run: dynamicSyncAsync(function* ({ createStateAdapter }) {
        const stateAdapter = yield* resource(createStateAdapter());

        const batchLimits = {
          "priority-sparse-empty": 1,
          "priority-sparse-a": 1,
          "priority-sparse-b": 1,
        };
        const worker = yield* step(
          stateAdapter.startWorker({
            workerId: stateAdapter.config.generateWorkerId(),
            typeNames: Object.keys(batchLimits),
            concurrency: 1,
            leaseMs: 60_000,
          }),
        );
        yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.createJobs({
              txCtx,
              jobs: Array.from({ length: 2 }, () => ({
                id: stateAdapter.config.generateJobId(),
                typeName: "priority-sparse-a",
                input: null,
                priority: 5,
                schedule: { afterMs: 60_000 },
              })),
            }),
          ),
        );
        const createdIds = [];
        for (const [typeName, priority] of [
          ["priority-sparse-a", -3],
          ["priority-sparse-b", -3],
          ["priority-sparse-b", 1],
          ["priority-sparse-a", 3],
        ] as const) {
          const [createdChain] = yield* step(
            stateAdapter.withTransaction((txCtx) =>
              stateAdapter.createJobs({
                txCtx,
                jobs: [
                  { id: stateAdapter.config.generateJobId(), typeName, input: null, priority },
                ],
              }),
            ),
          );
          createdIds.push(createdChain.head.id);
          yield* wait(sleep(10));
        }

        const claimedIds = [];
        for (let claim = 0; claim <= createdIds.length; claim++) {
          const claimed = yield* step(
            stateAdapter.startJobAttempts({
              workerId: worker.id,
              workerToken: worker.token,
              batchLimits,
              limit: 1,
            }),
          );
          claimedIds.push(claimed.map((job) => job.id));
        }

        assert.deepEqual(claimedIds, [
          [createdIds[3]],
          [createdIds[2]],
          [createdIds[0]],
          [createdIds[1]],
          [],
        ]);
      }),
    },
    {
      name: "acquires jobs by the priority setChainPriorities gave their chain",
      run: dynamicSyncAsync(function* ({ createStateAdapter }) {
        const stateAdapter = yield* resource(createStateAdapter());

        const worker = yield* step(
          stateAdapter.startWorker({
            workerId: stateAdapter.config.generateWorkerId(),
            typeNames: ["priority-set"],
            concurrency: 1,
            leaseMs: 60_000,
          }),
        );
        const [older] = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.createJobs({
              txCtx,
              jobs: [
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "priority-set",
                  input: null,
                  priority: 0,
                },
              ],
            }),
          ),
        );
        yield* wait(sleep(10));
        const [newer] = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.createJobs({
              txCtx,
              jobs: [
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "priority-set",
                  input: null,
                  priority: 0,
                },
              ],
            }),
          ),
        );
        yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.setChainPriorities({
              txCtx,
              chains: [{ chainId: newer.id, priority: 4 }],
            }),
          ),
        );

        const [first] = yield* step(
          stateAdapter.startJobAttempts({
            workerId: worker.id,
            workerToken: worker.token,
            batchLimits: { "priority-set": 1 },
            limit: 1,
          }),
        );
        const [second] = yield* step(
          stateAdapter.startJobAttempts({
            workerId: worker.id,
            workerToken: worker.token,
            batchLimits: { "priority-set": 1 },
            limit: 1,
          }),
        );

        assert.equal(first.id, newer.id);
        assert.equal(first.priority, 4);
        assert.equal(second.id, older.id);
      }),
    },
    {
      name: "returns the acquired job's chain",
      run: dynamicSyncAsync(function* ({ createStateAdapter }) {
        const stateAdapter = yield* resource(createStateAdapter());

        const worker = yield* step(
          stateAdapter.startWorker({
            workerId: stateAdapter.config.generateWorkerId(),
            typeNames: ["acquire-chain"],
            concurrency: 1,
            leaseMs: 60_000,
          }),
        );
        const [stateChain] = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.createJobs({
              txCtx,
              jobs: [
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "acquire-chain",
                  input: null,
                  chainTraceContext: "chain-trace",
                  priority: 0,
                },
              ],
            }),
          ),
        );

        const [acquired] = yield* step(
          stateAdapter.startJobAttempts({
            workerId: worker.id,
            workerToken: worker.token,
            batchLimits: { "acquire-chain": 1 },
            limit: 1,
          }),
        );

        assert.notEqual(acquired, undefined);
        assert.equal(acquired.chain.id, stateChain.head.chainId);
        assert.equal(acquired.chain.typeName, "acquire-chain");
        assert.equal(acquired.chain.completedAt, null);
        assert.equal(acquired.chain.traceContext, "chain-trace");
      }),
    },
    {
      name: "reports hasBlockers only for jobs that have blocker rows",
      run: dynamicSyncAsync(function* ({ createStateAdapter }) {
        const stateAdapter = yield* resource(createStateAdapter());

        const worker = yield* step(
          stateAdapter.startWorker({
            workerId: stateAdapter.config.generateWorkerId(),
            typeNames: ["has-blockers", "has-no-blockers"],
            concurrency: 1,
            leaseMs: 60_000,
          }),
        );
        const [blockerChain] = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.createJobs({
              txCtx,
              jobs: [
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "has-blockers-blocker",
                  input: null,
                  priority: 0,
                },
              ],
            }),
          ),
        );

        yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.completeJobs({
              txCtx,
              jobs: [{ jobId: blockerChain.head.id, output: null }],
            }),
          ),
        );

        const [withBlockersChain] = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.createJobs({
              txCtx,
              jobs: [
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "has-blockers",
                  input: null,
                  priority: 0,
                },
              ],
            }),
          ),
        );

        yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.addJobsBlockers({
              txCtx,
              jobBlockers: [
                {
                  jobId: withBlockersChain.head.id,
                  blockedByChainIds: [blockerChain.head.chainId],
                },
              ],
            }),
          ),
        );

        const [acquiredWithBlockers] = yield* step(
          stateAdapter.startJobAttempts({
            workerId: worker.id,
            workerToken: worker.token,
            batchLimits: { "has-blockers": 1 },
            limit: 1,
          }),
        );

        assert.notEqual(acquiredWithBlockers, undefined);
        assert.equal(acquiredWithBlockers.id, withBlockersChain.head.id);
        assert.equal(acquiredWithBlockers.hasBlockers, true);

        yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.createJobs({
              txCtx,
              jobs: [
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "has-no-blockers",
                  input: null,
                  priority: 0,
                },
              ],
            }),
          ),
        );

        const [acquiredWithoutBlockers] = yield* step(
          stateAdapter.startJobAttempts({
            workerId: worker.id,
            workerToken: worker.token,
            batchLimits: { "has-no-blockers": 1 },
            limit: 1,
          }),
        );

        assert.notEqual(acquiredWithoutBlockers, undefined);
        assert.equal(acquiredWithoutBlockers.hasBlockers, false);
      }),
    },
    {
      name: "only acquires jobs of typeNames",
      run: dynamicSyncAsync(function* ({ createStateAdapter }) {
        const stateAdapter = yield* resource(createStateAdapter());

        const worker = yield* step(
          stateAdapter.startWorker({
            workerId: stateAdapter.config.generateWorkerId(),
            typeNames: ["timeout-unrelated"],
            concurrency: 1,
            leaseMs: 60_000,
          }),
        );
        yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.createJobs({
              txCtx,
              jobs: [
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "timeout-other",
                  input: null,
                  priority: 0,
                },
              ],
            }),
          ),
        );

        const acquired = yield* step(
          stateAdapter.startJobAttempts({
            workerId: worker.id,
            workerToken: worker.token,
            batchLimits: { "timeout-unrelated": 1 },
            limit: 1,
          }),
        );
        assert.deepEqual(acquired, []);
      }),
    },
    {
      name: "acquires without a txCtx, committing the attempt on its own",
      run: dynamicSyncAsync(function* ({ createStateAdapter }) {
        const stateAdapter = yield* resource(createStateAdapter());

        const worker = yield* step(
          stateAdapter.startWorker({
            workerId: stateAdapter.config.generateWorkerId(),
            typeNames: ["acquire-autocommit"],
            concurrency: 1,
            leaseMs: 60_000,
          }),
        );
        const otherWorker = yield* step(
          stateAdapter.startWorker({
            workerId: stateAdapter.config.generateWorkerId(),
            typeNames: ["acquire-autocommit"],
            concurrency: 1,
            leaseMs: 60_000,
          }),
        );
        const [createdChain] = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.createJobs({
              txCtx,
              jobs: [
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "acquire-autocommit",
                  input: null,
                  priority: 0,
                },
              ],
            }),
          ),
        );

        const [acquired] = yield* step(
          stateAdapter.startJobAttempts({
            workerId: worker.id,
            workerToken: worker.token,
            batchLimits: { "acquire-autocommit": 1 },
            limit: 1,
          }),
        );
        assert.equal(acquired.id, createdChain.head.id);
        assert.equal(acquired.status, "running");
        assert.equal(acquired.attempt, 1);

        const [stored] = yield* step(stateAdapter.getJobs({ jobIds: [createdChain.head.id] }));
        assert.equal(stored!.status, "running");
        assert.equal(stored!.attempt, 1);
        assert.equal(stored!.attemptBy, worker.id);

        const again = yield* step(
          stateAdapter.startJobAttempts({
            workerId: otherWorker.id,
            workerToken: otherWorker.token,
            batchLimits: { "acquire-autocommit": 1 },
            limit: 1,
          }),
        );
        assert.deepEqual(again, []);
      }),
    },
    {
      name: "claims nothing for a worker with no row",
      run: dynamicSyncAsync(function* ({ createStateAdapter }) {
        const stateAdapter = yield* resource(createStateAdapter());

        const [createdChain] = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.createJobs({
              txCtx,
              jobs: [
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "gate-no-row",
                  input: null,
                  priority: 0,
                },
              ],
            }),
          ),
        );

        assert.deepEqual(
          yield* step(
            stateAdapter.startJobAttempts({
              workerId: stateAdapter.config.generateWorkerId(),
              workerToken: crypto.randomUUID(),
              batchLimits: { "gate-no-row": 1 },
              limit: 1,
            }),
          ),
          [],
        );

        const [stored] = yield* step(stateAdapter.getJobs({ jobIds: [createdChain.head.id] }));
        assert.equal(stored!.status, "pending");
        assert.equal(stored!.attempt, 0);
        assert.equal(stored!.attemptBy, null);
      }),
    },
    {
      name: "claims nothing once the worker's lease expired",
      run: dynamicSyncAsync(function* ({ createStateAdapter }) {
        const stateAdapter = yield* resource(createStateAdapter());

        const worker = yield* step(
          stateAdapter.startWorker({
            workerId: stateAdapter.config.generateWorkerId(),
            typeNames: ["gate-expired"],
            concurrency: 1,
            leaseMs: 1,
          }),
        );
        const [createdChain] = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.createJobs({
              txCtx,
              jobs: [
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "gate-expired",
                  input: null,
                  priority: 0,
                },
              ],
            }),
          ),
        );
        yield* wait(sleep(20));

        assert.deepEqual(
          yield* step(
            stateAdapter.startJobAttempts({
              workerId: worker.id,
              workerToken: worker.token,
              batchLimits: { "gate-expired": 1 },
              limit: 1,
            }),
          ),
          [],
        );

        const [stored] = yield* step(stateAdapter.getJobs({ jobIds: [createdChain.head.id] }));
        assert.equal(stored!.status, "pending");
        assert.equal(stored!.attempt, 0);
        assert.equal(stored!.attemptBy, null);
      }),
    },
    {
      name: "claims for a live worker while the process clock runs ahead of the database",
      run: dynamicSyncAsync(function* ({ createStateAdapter, sharesProcessClock }) {
        if (sharesProcessClock === true) return;
        const stateAdapter = yield* resource(createStateAdapter());

        const worker = yield* step(
          stateAdapter.startWorker({
            workerId: stateAdapter.config.generateWorkerId(),
            typeNames: ["gate-clock-ahead"],
            concurrency: 1,
            leaseMs: 60_000,
          }),
        );
        const [createdChain] = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.createJobs({
              txCtx,
              jobs: [
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "gate-clock-ahead",
                  input: null,
                  priority: 0,
                },
              ],
            }),
          ),
        );

        const processNow = Date.now;
        Date.now = () => processNow() + 600_000;
        try {
          const claimed = yield* step(
            stateAdapter.startJobAttempts({
              workerId: worker.id,
              workerToken: worker.token,
              batchLimits: { "gate-clock-ahead": 1 },
              limit: 1,
            }),
          );
          assert.deepEqual(
            claimed.map((job) => job.id),
            [createdChain.head.id],
          );
        } finally {
          Date.now = processNow;
        }
      }),
    },
    {
      name: "claims nothing after the worker stopped",
      run: dynamicSyncAsync(function* ({ createStateAdapter }) {
        const stateAdapter = yield* resource(createStateAdapter());

        const worker = yield* step(
          stateAdapter.startWorker({
            workerId: stateAdapter.config.generateWorkerId(),
            typeNames: ["gate-stopped"],
            concurrency: 1,
            leaseMs: 60_000,
          }),
        );
        yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.createJobs({
              txCtx,
              jobs: [
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "gate-stopped",
                  input: null,
                  priority: 0,
                },
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "gate-stopped",
                  input: null,
                  priority: 0,
                },
              ],
            }),
          ),
        );

        assert.equal(
          (yield* step(
            stateAdapter.startJobAttempts({
              workerId: worker.id,
              workerToken: worker.token,
              batchLimits: { "gate-stopped": 1 },
              limit: 1,
            }),
          )).length,
          1,
        );

        yield* step(
          stateAdapter.stopWorker({
            workerId: worker.id,
            workerToken: worker.token,
          }),
        );

        assert.deepEqual(
          yield* step(
            stateAdapter.startJobAttempts({
              workerId: worker.id,
              workerToken: worker.token,
              batchLimits: { "gate-stopped": 1 },
              limit: 1,
            }),
          ),
          [],
        );
      }),
    },
    {
      name: "claims nothing for a stale registration of the worker",
      run: dynamicSyncAsync(function* ({ createStateAdapter }) {
        const stateAdapter = yield* resource(createStateAdapter());

        const workerId = stateAdapter.config.generateWorkerId();
        const staleRun = yield* step(
          stateAdapter.startWorker({
            workerId,
            typeNames: ["gate-stale-run"],
            concurrency: 1,
            leaseMs: 60_000,
          }),
        );
        yield* step(stateAdapter.stopWorker({ workerId, workerToken: staleRun.token }));
        yield* wait(sleep(5));
        const currentRun = yield* step(
          stateAdapter.startWorker({
            workerId,
            typeNames: ["gate-stale-run"],
            concurrency: 1,
            leaseMs: 60_000,
          }),
        );
        assert.notEqual(currentRun.startedAt.getTime(), staleRun.startedAt.getTime());
        const [createdChain] = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.createJobs({
              txCtx,
              jobs: [
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "gate-stale-run",
                  input: null,
                  priority: 0,
                },
              ],
            }),
          ),
        );

        assert.deepEqual(
          yield* step(
            stateAdapter.startJobAttempts({
              workerId,
              workerToken: staleRun.token,
              batchLimits: { "gate-stale-run": 1 },
              limit: 1,
            }),
          ),
          [],
        );

        const [stored] = yield* step(stateAdapter.getJobs({ jobIds: [createdChain.head.id] }));
        assert.equal(stored!.status, "pending");
        assert.equal(stored!.attempt, 0);
        assert.equal(stored!.attemptBy, null);

        const [claimed] = yield* step(
          stateAdapter.startJobAttempts({
            workerId,
            workerToken: currentRun.token,
            batchLimits: { "gate-stale-run": 1 },
            limit: 1,
          }),
        );
        assert.equal(claimed.id, createdChain.head.id);
        assert.equal(claimed.attemptBy, workerId);
      }),
    },
    {
      name: "a head's first attempt makes its pending chain running, and its chain stays running after a reschedule",
      run: dynamicSyncAsync(function* ({ createStateAdapter }) {
        const stateAdapter = yield* resource(createStateAdapter());

        const worker = yield* step(
          stateAdapter.startWorker({
            workerId: stateAdapter.config.generateWorkerId(),
            typeNames: ["status-claim"],
            concurrency: 1,
            leaseMs: 60_000,
          }),
        );
        const [created] = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.createJobs({
              txCtx,
              jobs: [
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "status-claim",
                  input: null,
                  priority: 0,
                },
              ],
            }),
          ),
        );

        const [acquired] = yield* step(
          stateAdapter.startJobAttempts({
            workerId: worker.id,
            workerToken: worker.token,
            batchLimits: { "status-claim": 1 },
            limit: 1,
          }),
        );
        assert.equal(acquired.id, created.id);
        assert.equal(acquired.chain.status, "running");
        const [afterClaim] = yield* step(stateAdapter.getChains({ chainIds: [created.id] }));
        assert.equal(afterClaim!.status, "running");

        const [rescheduled] = yield* step(
          stateAdapter.rescheduleJobs({
            jobs: [{ jobId: created.id, attemptToken: acquired.attemptToken!, error: "failed" }],
          }),
        );
        assert.equal(rescheduled!.status, "pending");
        assert.equal(rescheduled!.chain.status, "running");
        const [afterReschedule] = yield* step(stateAdapter.getChains({ chainIds: [created.id] }));
        assert.equal(afterReschedule!.status, "running");
      }),
    },
  ],
};

export const startJobAttemptHeldTransactionGroup: ConformanceGroup<StateAdapterConformanceContext> =
  {
    name: "startJobAttempts",
    cases: [
      {
        name: "claims a job whose schedule passed during an open transaction",
        run: async ({ createStateAdapter }) => {
          await using stateAdapter = await createStateAdapter();

          const jobId = stateAdapter.config.generateJobId();

          const acquired = await stateAdapter.withTransaction(async (txCtx) => {
            const worker = await stateAdapter.startWorker({
              txCtx,
              workerId: stateAdapter.config.generateWorkerId(),
              typeNames: ["acquire-schedule-in-tx"],
              concurrency: 1,
              leaseMs: 60_000,
            });
            await stateAdapter.createJobs({
              txCtx,
              jobs: [
                {
                  id: jobId,
                  typeName: "acquire-schedule-in-tx",
                  input: null,
                  schedule: { afterMs: 100 },
                  priority: 0,
                },
              ],
            });
            await sleep(300);
            return stateAdapter.startJobAttempts({
              txCtx,
              workerId: worker.id,
              workerToken: worker.token,
              batchLimits: { "acquire-schedule-in-tx": 1 },
              limit: 1,
            });
          });

          assert.deepEqual(
            acquired.map((job) => job.id),
            [jobId],
          );
        },
      },
      {
        name: "a claim waiting on a transaction that locks and deletes the worker claims nothing",
        run: async ({ createStateAdapter }) => {
          await using stateAdapter = await createStateAdapter();

          const worker = await stateAdapter.startWorker({
            workerId: stateAdapter.config.generateWorkerId(),
            typeNames: ["gate-reclaimed"],
            concurrency: 1,
            leaseMs: 60_000,
          });
          const [createdChain] = await stateAdapter.withTransaction((txCtx) =>
            stateAdapter.createJobs({
              txCtx,
              jobs: [
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "gate-reclaimed",
                  input: null,
                  priority: 0,
                },
              ],
            }),
          );

          const reclaimerGate = Promise.withResolvers<void>();
          const workerLocked = Promise.withResolvers<void>();

          const reclaimerTx = stateAdapter.withTransaction(async (txCtx) => {
            await stateAdapter.getWorkers({ txCtx, workerIds: [worker.id], lock: "exclusive" });
            workerLocked.resolve();
            await reclaimerGate.promise;
            await stateAdapter.stopWorker({
              txCtx,
              workerId: worker.id,
              workerToken: worker.token,
            });
          });

          await workerLocked.promise;

          const claim = Promise.resolve(
            stateAdapter.startJobAttempts({
              workerId: worker.id,
              workerToken: worker.token,
              batchLimits: { "gate-reclaimed": 1 },
              limit: 1,
            }),
          );

          assert.equal(
            await raceWithSleep(
              claim.then(() => "resolved"),
              LOCK_BLOCK_OBSERVATION_MS,
            ),
            undefined,
          );

          reclaimerGate.resolve();
          await reclaimerTx;

          assert.deepEqual(await claim, []);
          const [stored] = await stateAdapter.getJobs({ jobIds: [createdChain.head.id] });
          assert.equal(stored!.status, "pending");
          assert.equal(stored!.attemptBy, null);
        },
      },
    ],
  };

export const startJobAttemptConcurrentTransactionsGroup: ConformanceGroup<StateAdapterConformanceContext> =
  {
    name: "startJobAttempts",
    cases: [
      {
        name: "parallel calls return distinct jobs (no double-dispatch)",
        run: async ({ createStateAdapter }) => {
          await using stateAdapter = await createStateAdapter();

          const worker = await stateAdapter.startWorker({
            workerId: stateAdapter.config.generateWorkerId(),
            typeNames: ["acquire-concurrency"],
            concurrency: 1,
            leaseMs: 60_000,
          });
          const count = 5;
          await stateAdapter.withTransaction((txCtx) =>
            stateAdapter.createJobs({
              txCtx,
              jobs: Array.from({ length: count }, (_, i) => ({
                id: stateAdapter.config.generateJobId(),
                typeName: "acquire-concurrency",
                input: { index: i },
                priority: 0,
              })),
            }),
          );

          const results = await Promise.all(
            Array.from({ length: count }, async () =>
              stateAdapter.startJobAttempts({
                workerId: worker.id,
                workerToken: worker.token,
                batchLimits: { "acquire-concurrency": 1 },
                limit: 1,
              }),
            ),
          );

          const acquiredJobs = results.flat();
          const acquiredIds = new Set(acquiredJobs.map((result) => result.id));

          assert.equal(acquiredJobs.length, count);
          assert.equal(acquiredIds.size, count);
        },
      },
      {
        name: "parallel batched calls return disjoint jobs",
        run: async ({ createStateAdapter }) => {
          await using stateAdapter = await createStateAdapter();

          const worker = await stateAdapter.startWorker({
            workerId: stateAdapter.config.generateWorkerId(),
            typeNames: ["acquire-batch-concurrency"],
            concurrency: 1,
            leaseMs: 60_000,
          });
          const count = 10;
          await stateAdapter.withTransaction((txCtx) =>
            stateAdapter.createJobs({
              txCtx,
              jobs: Array.from({ length: count }, (_, index) => ({
                id: stateAdapter.config.generateJobId(),
                typeName: "acquire-batch-concurrency",
                input: { index },
                priority: 0,
              })),
            }),
          );

          const results = await Promise.all(
            Array.from({ length: 4 }, async () =>
              stateAdapter.startJobAttempts({
                workerId: worker.id,
                workerToken: worker.token,
                batchLimits: { "acquire-batch-concurrency": 1 },
                limit: 3,
              }),
            ),
          );
          const acquiredIds = results.flat().map((job) => job.id);

          assert.equal(new Set(acquiredIds).size, acquiredIds.length);
          for (const batch of results) {
            assert.ok(batch.length <= 3);
          }

          const remaining = await stateAdapter.startJobAttempts({
            workerId: worker.id,
            workerToken: worker.token,
            batchLimits: { "acquire-batch-concurrency": 1 },
            limit: count,
          });
          assert.equal(acquiredIds.length + remaining.length, count);
        },
      },
    ],
  };

export const startJobAttemptConcurrentTransactionsTwoConnectionGroup: ConformanceGroup<StateAdapterConformanceContext> =
  {
    name: "startJobAttempts",
    cases: [
      {
        name: "a claim in an open transaction leaves the other due jobs to a concurrent claim",
        run: async ({ createStateAdapter }) => {
          await using stateAdapter = await createStateAdapter();

          const firstWorker = await stateAdapter.startWorker({
            workerId: stateAdapter.config.generateWorkerId(),
            typeNames: ["claim-footprint"],
            concurrency: 1,
            leaseMs: 60_000,
          });
          const secondWorker = await stateAdapter.startWorker({
            workerId: stateAdapter.config.generateWorkerId(),
            typeNames: ["claim-footprint"],
            concurrency: 1,
            leaseMs: 60_000,
          });
          const count = 10;
          const firstLimit = 3;
          await stateAdapter.withTransaction(async (txCtx) =>
            stateAdapter.createJobs({
              txCtx,
              jobs: Array.from({ length: count }, (_, index) => ({
                id: stateAdapter.config.generateJobId(),
                typeName: "claim-footprint",
                input: { index },
                priority: 0,
              })),
            }),
          );

          const firstClaimed = Promise.withResolvers<void>();
          const releaseFirst = Promise.withResolvers<void>();
          const firstTx = stateAdapter.withTransaction(async (txCtx) => {
            const jobs = await stateAdapter.startJobAttempts({
              txCtx,
              workerId: firstWorker.id,
              workerToken: firstWorker.token,
              batchLimits: { "claim-footprint": 1 },
              limit: firstLimit,
            });
            firstClaimed.resolve();
            await releaseFirst.promise;
            return jobs;
          });
          await firstClaimed.promise;

          const secondClaim = stateAdapter.startJobAttempts({
            workerId: secondWorker.id,
            workerToken: secondWorker.token,
            batchLimits: { "claim-footprint": 1 },
            limit: count - firstLimit,
          });
          try {
            assert.equal(
              await raceWithSleep(
                Promise.resolve(secondClaim).then(() => "settled"),
                SETTLE_BOUND_MS,
              ),
              "settled",
            );
          } finally {
            releaseFirst.resolve();
          }

          const firstJobs = await firstTx;
          const secondJobs = await secondClaim;
          assert.equal(firstJobs.length, firstLimit);
          assert.equal(secondJobs.length, count - firstLimit);
          const claimedIds = [...firstJobs, ...secondJobs].map((job) => job.id);
          assert.equal(new Set(claimedIds).size, count);
        },
      },
      {
        name: "a claim in an open transaction leaves a due lower-priority job to a concurrent claim",
        run: async ({ createStateAdapter }) => {
          await using stateAdapter = await createStateAdapter();

          const firstWorker = await stateAdapter.startWorker({
            workerId: stateAdapter.config.generateWorkerId(),
            typeNames: ["claim-priority-footprint"],
            concurrency: 1,
            leaseMs: 60_000,
          });
          const secondWorker = await stateAdapter.startWorker({
            workerId: stateAdapter.config.generateWorkerId(),
            typeNames: ["claim-priority-footprint"],
            concurrency: 1,
            leaseMs: 60_000,
          });
          const [high, low] = await stateAdapter.withTransaction(async (txCtx) =>
            stateAdapter.createJobs({
              txCtx,
              jobs: [
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "claim-priority-footprint",
                  input: null,
                  priority: 5,
                },
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "claim-priority-footprint",
                  input: null,
                  priority: 0,
                },
              ],
            }),
          );

          const firstClaimed = Promise.withResolvers<void>();
          const releaseFirst = Promise.withResolvers<void>();
          const firstTx = stateAdapter.withTransaction(async (txCtx) => {
            const jobs = await stateAdapter.startJobAttempts({
              txCtx,
              workerId: firstWorker.id,
              workerToken: firstWorker.token,
              batchLimits: { "claim-priority-footprint": 1 },
              limit: 1,
            });
            firstClaimed.resolve();
            await releaseFirst.promise;
            return jobs;
          });
          await firstClaimed.promise;

          const secondClaim = stateAdapter.startJobAttempts({
            workerId: secondWorker.id,
            workerToken: secondWorker.token,
            batchLimits: { "claim-priority-footprint": 1 },
            limit: 1,
          });
          try {
            assert.equal(
              await raceWithSleep(
                Promise.resolve(secondClaim).then(() => "settled"),
                SETTLE_BOUND_MS,
              ),
              "settled",
            );
          } finally {
            releaseFirst.resolve();
          }

          const firstJobs = await firstTx;
          const secondJobs = await secondClaim;
          assert.deepEqual(
            firstJobs.map((job) => job.id),
            [high.head.id],
          );
          assert.deepEqual(
            secondJobs.map((job) => job.id),
            [low.head.id],
          );
        },
      },
      ...[
        {
          shape: "batch limits differ",
          groups: [
            { typeName: "claim-footprint-a", batchLimit: 1, count: 4 },
            { typeName: "claim-footprint-b", batchLimit: 3, count: 6 },
          ],
          idleTypes: 0,
          firstLimit: 2,
          firstTakes: [2, 0],
        },
        {
          shape: "the claim spans types",
          groups: [
            { typeName: "claim-span-a", batchLimit: 1, count: 2 },
            { typeName: "claim-span-b", batchLimit: 2, count: 4 },
          ],
          idleTypes: 0,
          firstLimit: 3,
          firstTakes: [2, 2],
        },
        {
          shape: "batch limits are equal",
          groups: [
            { typeName: "claim-equal-a", batchLimit: 1, count: 3 },
            { typeName: "claim-equal-b", batchLimit: 1, count: 3 },
          ],
          idleTypes: 0,
          firstLimit: 2,
          firstTakes: [2, 0],
        },
        {
          shape: "most types are idle",
          groups: [
            { typeName: "claim-idle-a", batchLimit: 2, count: 6 },
            { typeName: "claim-idle-b", batchLimit: 1, count: 2 },
          ],
          idleTypes: 20,
          firstLimit: 1,
          firstTakes: [2, 0],
        },
        {
          shape: "a batch is short",
          groups: [
            { typeName: "claim-short-a", batchLimit: 5, count: 2 },
            { typeName: "claim-short-b", batchLimit: 1, count: 4 },
          ],
          idleTypes: 0,
          firstLimit: 1,
          firstTakes: [2, 0],
        },
      ].map(({ shape, groups, idleTypes, firstLimit, firstTakes }) => ({
        name: `a claim in an open transaction leaves every due job it does not take to a concurrent claim when ${shape}`,
        run: async ({ createStateAdapter }: StateAdapterConformanceContext) => {
          await using stateAdapter = await createStateAdapter();

          const batchLimits = Object.fromEntries([
            ...groups.map(({ typeName, batchLimit }) => [typeName, batchLimit]),
            ...Array.from({ length: idleTypes }, (_, index) => [
              `${groups[0].typeName}-idle-${index}`,
              1,
            ]),
          ]);
          const typeNames = Object.keys(batchLimits);
          const firstWorker = await stateAdapter.startWorker({
            workerId: stateAdapter.config.generateWorkerId(),
            typeNames,
            concurrency: firstLimit,
            leaseMs: 60_000,
          });
          const secondWorker = await stateAdapter.startWorker({
            workerId: stateAdapter.config.generateWorkerId(),
            typeNames,
            concurrency: 20,
            leaseMs: 60_000,
          });
          const createdIds: string[][] = [];
          for (const { typeName, count } of groups) {
            await sleep(10);
            const chains = await stateAdapter.withTransaction(async (txCtx) =>
              stateAdapter.createJobs({
                txCtx,
                jobs: Array.from({ length: count }, () => ({
                  id: stateAdapter.config.generateJobId(),
                  typeName,
                  input: null,
                  priority: 0,
                })),
              }),
            );
            createdIds.push(chains.map((chain) => chain.head.id));
          }

          const firstClaimed = Promise.withResolvers<void>();
          const releaseFirst = Promise.withResolvers<void>();
          const firstTx = stateAdapter.withTransaction(async (txCtx) => {
            const jobs = await stateAdapter.startJobAttempts({
              txCtx,
              workerId: firstWorker.id,
              workerToken: firstWorker.token,
              batchLimits,
              limit: firstLimit,
            });
            firstClaimed.resolve();
            await releaseFirst.promise;
            return jobs;
          });
          await firstClaimed.promise;

          const secondClaim = stateAdapter.startJobAttempts({
            workerId: secondWorker.id,
            workerToken: secondWorker.token,
            batchLimits,
            limit: 20,
          });
          try {
            assert.equal(
              await raceWithSleep(
                Promise.resolve(secondClaim).then(() => "settled"),
                SETTLE_BOUND_MS,
              ),
              "settled",
            );
          } finally {
            releaseFirst.resolve();
          }

          const firstIds = (await firstTx).map((job) => job.id);
          const secondIds = (await secondClaim).map((job) => job.id);
          assert.deepEqual(
            createdIds.map((ids) => ids.filter((id) => firstIds.includes(id)).length),
            firstTakes,
          );
          assert.deepEqual([...firstIds, ...secondIds].sort(), createdIds.flat().sort());
        },
      })),
      {
        name: "a producer does not wait on an open claim that drained the queue",
        run: async ({ createStateAdapter }) => {
          await using stateAdapter = await createStateAdapter();

          const worker = await stateAdapter.startWorker({
            workerId: stateAdapter.config.generateWorkerId(),
            typeNames: ["claim-drained"],
            concurrency: 1,
            leaseMs: 60_000,
          });
          const [lastChain] = await stateAdapter.withTransaction(async (txCtx) =>
            stateAdapter.createJobs({
              txCtx,
              jobs: [
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "claim-drained",
                  input: null,
                  priority: 0,
                },
              ],
            }),
          );

          const claimed = Promise.withResolvers<void>();
          const releaseClaim = Promise.withResolvers<void>();
          const claimTx = stateAdapter.withTransaction(async (txCtx) => {
            const jobs = await stateAdapter.startJobAttempts({
              txCtx,
              workerId: worker.id,
              workerToken: worker.token,
              batchLimits: { "claim-drained": 1 },
              limit: 5,
            });
            claimed.resolve();
            await releaseClaim.promise;
            return jobs;
          });
          await claimed.promise;

          const producedId = stateAdapter.config.generateJobId();
          const produce = stateAdapter.withTransaction(async (txCtx) =>
            stateAdapter.createJobs({
              txCtx,
              jobs: [{ id: producedId, typeName: "claim-drained", input: null, priority: 0 }],
            }),
          );
          try {
            assert.equal(
              await raceWithSleep(
                Promise.resolve(produce).then(() => "settled"),
                SETTLE_BOUND_MS,
              ),
              "settled",
            );
          } finally {
            releaseClaim.resolve();
          }

          const [produced] = await produce;
          const claimedIds = (await claimTx).map((job) => job.id);
          assert.ok(claimedIds.includes(lastChain.head.id));
          assert.equal(produced.head.id, producedId);
          const [stored] = await stateAdapter.getJobs({ jobIds: [producedId] });
          assert.equal(stored!.typeName, "claim-drained");
        },
      },
      {
        name: "acquires a due job while only its chain head is locked",
        run: async ({ createStateAdapter }) => {
          await using stateAdapter = await createStateAdapter();

          const worker = await stateAdapter.startWorker({
            workerId: stateAdapter.config.generateWorkerId(),
            typeNames: ["locked-head-acquire"],
            concurrency: 1,
            leaseMs: 60_000,
          });

          const [lockedChain] = await stateAdapter.withTransaction((txCtx) =>
            stateAdapter.createJobs({
              txCtx,
              jobs: [
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "locked-head",
                  input: null,
                  priority: 0,
                },
              ],
            }),
          );
          const [continued] = await stateAdapter.withTransaction((txCtx) =>
            stateAdapter.continueJobs({
              txCtx,
              jobs: [
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "locked-head-acquire",
                  input: null,
                  continueFromId: lockedChain.head.id,
                },
              ],
            }),
          );
          const continuation = continued!.continuation;

          const { promise: headLocked, resolve: signalHeadLocked } = Promise.withResolvers<void>();
          const { promise: headGate, resolve: releaseHead } = Promise.withResolvers<void>();

          const lockerTx = stateAdapter.withTransaction(async (txCtx) => {
            await stateAdapter.getChains({ txCtx, chainIds: [lockedChain.id], lock: "exclusive" });
            signalHeadLocked();
            await headGate;
          });

          await headLocked;

          try {
            assert.equal(
              await stateAdapter.getStartAttemptDelayMs({ typeNames: ["locked-head-acquire"] }),
              0,
            );

            const [acquired] = await stateAdapter.startJobAttempts({
              workerId: worker.id,
              workerToken: worker.token,
              batchLimits: { "locked-head-acquire": 1 },
              limit: 1,
            });
            assert.equal(acquired?.id, continuation.id);
          } finally {
            releaseHead();
            await lockerTx;
          }
        },
      },
      {
        name: "skips a due job whose row is locked and getStartAttemptDelayMs ignores it",
        run: async ({ createStateAdapter }) => {
          await using stateAdapter = await createStateAdapter();

          const worker = await stateAdapter.startWorker({
            workerId: stateAdapter.config.generateWorkerId(),
            typeNames: ["locked-job"],
            concurrency: 1,
            leaseMs: 60_000,
          });

          const [lockedChain] = await stateAdapter.withTransaction((txCtx) =>
            stateAdapter.createJobs({
              txCtx,
              jobs: [
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "locked-job",
                  input: null,
                  priority: 0,
                },
              ],
            }),
          );

          const { promise: jobLocked, resolve: signalJobLocked } = Promise.withResolvers<void>();
          const { promise: jobGate, resolve: releaseJob } = Promise.withResolvers<void>();

          const lockerTx = stateAdapter.withTransaction(async (txCtx) => {
            await stateAdapter.getJobs({ txCtx, jobIds: [lockedChain.head.id], lock: "exclusive" });
            signalJobLocked();
            await jobGate;
          });

          await jobLocked;

          try {
            assert.equal(
              await stateAdapter.getStartAttemptDelayMs({ typeNames: ["locked-job"] }),
              null,
            );

            const [otherChain] = await stateAdapter.withTransaction((txCtx) =>
              stateAdapter.createJobs({
                txCtx,
                jobs: [
                  {
                    id: stateAdapter.config.generateJobId(),
                    typeName: "locked-job",
                    input: null,
                    priority: 0,
                  },
                ],
              }),
            );
            assert.equal(
              await stateAdapter.getStartAttemptDelayMs({ typeNames: ["locked-job"] }),
              0,
            );

            const [acquired] = await stateAdapter.startJobAttempts({
              workerId: worker.id,
              workerToken: worker.token,
              batchLimits: { "locked-job": 1 },
              limit: 1,
            });
            assert.equal(acquired?.id, otherChain.head.id);
          } finally {
            releaseJob();
            await lockerTx;
          }

          const [acquiredAfterRelease] = await stateAdapter.startJobAttempts({
            workerId: worker.id,
            workerToken: worker.token,
            batchLimits: { "locked-job": 1 },
            limit: 1,
          });
          assert.equal(acquiredAfterRelease?.id, lockedChain.head.id);
        },
      },
      {
        name: "a claim over several job types takes a younger type's job when the oldest type's due job is locked",
        run: async ({ createStateAdapter }) => {
          await using stateAdapter = await createStateAdapter();

          const worker = await stateAdapter.startWorker({
            workerId: stateAdapter.config.generateWorkerId(),
            typeNames: ["locked-oldest", "free-younger"],
            concurrency: 1,
            leaseMs: 60_000,
          });

          const [lockedChain] = await stateAdapter.withTransaction((txCtx) =>
            stateAdapter.createJobs({
              txCtx,
              jobs: [
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "locked-oldest",
                  input: null,
                  priority: 0,
                },
              ],
            }),
          );
          await sleep(10);
          const [freeChain] = await stateAdapter.withTransaction((txCtx) =>
            stateAdapter.createJobs({
              txCtx,
              jobs: [
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "free-younger",
                  input: null,
                  priority: 0,
                },
              ],
            }),
          );

          const { promise: jobLocked, resolve: signalJobLocked } = Promise.withResolvers<void>();
          const { promise: jobGate, resolve: releaseJob } = Promise.withResolvers<void>();

          const lockerTx = stateAdapter.withTransaction(async (txCtx) => {
            await stateAdapter.getJobs({ txCtx, jobIds: [lockedChain.head.id], lock: "exclusive" });
            signalJobLocked();
            await jobGate;
          });

          await jobLocked;

          try {
            const acquired = await stateAdapter.startJobAttempts({
              workerId: worker.id,
              workerToken: worker.token,
              batchLimits: { "locked-oldest": 1, "free-younger": 1 },
              limit: 1,
            });
            assert.deepEqual(
              acquired.map((job) => job.id),
              [freeChain.head.id],
            );
          } finally {
            releaseJob();
            await lockerTx;
          }
        },
      },
    ],
  };

export const startJobAttemptLockWaitGroup: ConformanceGroup<LockWaitConformanceContext> = {
  name: "startJobAttempts",
  cases: [
    {
      name: "a reclaim waiting on a claim by the reclaimed worker reschedules the claimed job",
      run: async ({ createHolderStateAdapter, createWaiterStateAdapter }) => {
        await using holder = await createHolderStateAdapter();
        await using waiter = await createWaiterStateAdapter();

        const worker = await holder.startWorker({
          workerId: holder.config.generateWorkerId(),
          typeNames: ["reclaimed-claim"],
          concurrency: 1,
          leaseMs: 60_000,
        });
        const [createdChain] = await holder.withTransaction(async (txCtx) =>
          holder.createJobs({
            txCtx,
            jobs: [
              {
                id: holder.config.generateJobId(),
                typeName: "reclaimed-claim",
                input: null,
                priority: 0,
              },
            ],
          }),
        );

        const { promise: claimed, resolve: signalClaimed } = Promise.withResolvers<void>();
        const { promise: claimGate, resolve: releaseClaim } = Promise.withResolvers<void>();
        const claimTx = holder.withTransaction(async (txCtx) => {
          const acquired = await holder.startJobAttempts({
            txCtx,
            workerId: worker.id,
            workerToken: worker.token,
            batchLimits: { "reclaimed-claim": 1 },
            limit: 1,
          });
          signalClaimed();
          await claimGate;
          return acquired;
        });
        await claimed;

        const reclaimTx = Promise.resolve(
          waiter.withTransaction(async (txCtx) => {
            await waiter.getJobs({ txCtx, jobIds: [createdChain.head.id] });
            await waiter.getWorkers({ txCtx, workerIds: [worker.id], lock: "exclusive" });
            await waiter.stopWorker({ txCtx, workerId: worker.id, workerToken: worker.token });
            const { items: runningJobs } = await waiter.listWorkerJobs({
              txCtx,
              workerId: worker.id,
              orderDirection: "asc",
              page: { limit: 10 },
            });
            return waiter.rescheduleJobs({
              txCtx,
              jobs: runningJobs.map((job) => ({
                jobId: job.id,
                schedule: { afterMs: 0 },
                attemptToken: job.attemptToken!,
                error: "reclaimed",
              })),
            });
          }),
        );
        assert.equal(
          await raceWithSleep(
            reclaimTx.then(() => "resolved"),
            LOCK_BLOCK_OBSERVATION_MS,
          ),
          undefined,
        );

        releaseClaim();
        assert.deepEqual(
          (await claimTx).map((job) => job.id),
          [createdChain.head.id],
        );
        assert.deepEqual(
          (await reclaimTx).map((job) => job?.id),
          [createdChain.head.id],
        );
        const [stored] = await holder.getJobs({ jobIds: [createdChain.head.id] });
        assert.equal(stored!.status, "pending");
        assert.equal(stored!.attemptBy, null);
      },
    },
  ],
};

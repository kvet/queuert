import assert from "node:assert/strict";

import { assertRejects } from "@queuert/helpers/assert-rejects";
import { sleep } from "@queuert/helpers/sleep";
import { dynamicSyncAsync, syncAsync, resource, step } from "@queuert/sync-async";

import { runInModeOf } from "../../conformance/adapters.ts";
import type { ConformanceGroup } from "../../conformance/runner.ts";
import { SchemaFencedError } from "../../errors.ts";
import type { SchemaFenceConformanceContext } from "../types.ts";

const LOCK_BLOCK_OBSERVATION_MS = 100;

export const schemaFenceGroup: ConformanceGroup<SchemaFenceConformanceContext> = {
  name: "schemaFence",
  cases: [
    {
      name: "createJobs fails with SchemaFencedError once its writes are fenced, even through a statement that already ran, creating nothing",
      run: dynamicSyncAsync(function* ({ createStateAdapter, ...context }) {
        const stateAdapter = yield* resource(createStateAdapter());

        yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.createJobs({
              txCtx,
              jobs: [
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "fenced-create",
                  input: null,
                  priority: 0,
                },
              ],
            }),
          ),
        );
        const fencedJobId = stateAdapter.config.generateJobId();

        yield* step(
          context.withWritesFenced(() =>
            assertRejects(
              () =>
                stateAdapter.withTransaction((txCtx) =>
                  stateAdapter.createJobs({
                    txCtx,
                    jobs: [
                      { id: fencedJobId, typeName: "fenced-create", input: null, priority: 0 },
                    ],
                  }),
                ),
              (error: unknown) => error instanceof SchemaFencedError && error.cause !== undefined,
            ),
          ),
        );
        try {
          yield* step(
            context.withWritesFenced(() =>
              stateAdapter.withTransaction((txCtx) =>
                runInModeOf(
                  stateAdapter,
                  syncAsync(function* () {
                    try {
                      yield* step(
                        stateAdapter.createJobs({
                          txCtx,
                          jobs: [
                            {
                              id: fencedJobId,
                              typeName: "fenced-create",
                              input: null,
                              priority: 0,
                            },
                          ],
                        }),
                      );
                    } catch (error) {
                      assert.ok(error instanceof SchemaFencedError && error.cause !== undefined);
                    }
                  }),
                ),
              ),
            ),
          );
        } catch (error) {
          assert.ok(error instanceof Error);
        }

        assert.deepEqual(yield* step(stateAdapter.getJobs({ jobIds: [fencedJobId] })), [undefined]);
      }),
    },
    {
      name: "continueJobs fails with SchemaFencedError once its writes are fenced, leaving the running job unchanged",
      run: dynamicSyncAsync(function* ({ createStateAdapter, ...context }) {
        const stateAdapter = yield* resource(createStateAdapter());

        const worker = yield* step(
          stateAdapter.startWorker({
            workerId: stateAdapter.config.generateWorkerId(),
            typeNames: ["fenced-continue"],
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
                  typeName: "fenced-continue",
                  input: null,
                  priority: 0,
                },
              ],
            }),
          ),
        );
        const [job] = yield* step(
          stateAdapter.startJobAttempts({
            workerId: worker.id,
            workerToken: worker.token,
            batchLimits: { "fenced-continue": 1 },
            limit: 1,
          }),
        );
        const before = yield* step(stateAdapter.getJobs({ jobIds: [job.id] }));
        const continuationId = stateAdapter.config.generateJobId();

        yield* step(
          context.withWritesFenced(() =>
            assertRejects(
              () =>
                stateAdapter.withTransaction((txCtx) =>
                  stateAdapter.continueJobs({
                    txCtx,
                    jobs: [
                      {
                        id: continuationId,
                        typeName: "fenced-continue:next",
                        input: null,
                        continueFromId: job.id,
                        attemptToken: job.attemptToken!,
                        workerId: job.attemptBy!,
                      },
                    ],
                  }),
                ),
              SchemaFencedError,
            ),
          ),
        );
        try {
          yield* step(
            context.withWritesFenced(() =>
              stateAdapter.withTransaction((txCtx) =>
                runInModeOf(
                  stateAdapter,
                  syncAsync(function* () {
                    try {
                      yield* step(
                        stateAdapter.continueJobs({
                          txCtx,
                          jobs: [
                            {
                              id: continuationId,
                              typeName: "fenced-continue:next",
                              input: null,
                              continueFromId: job.id,
                              attemptToken: job.attemptToken!,
                              workerId: job.attemptBy!,
                            },
                          ],
                        }),
                      );
                    } catch (error) {
                      assert.ok(error instanceof SchemaFencedError);
                    }
                  }),
                ),
              ),
            ),
          );
        } catch (error) {
          assert.ok(error instanceof Error);
        }

        assert.deepEqual(yield* step(stateAdapter.getJobs({ jobIds: [job.id] })), before);
        assert.deepEqual(yield* step(stateAdapter.getJobs({ jobIds: [continuationId] })), [
          undefined,
        ]);
      }),
    },
    {
      name: "addJobsBlockers fails with SchemaFencedError once its writes are fenced, adding no blocker",
      run: dynamicSyncAsync(function* ({ createStateAdapter, ...context }) {
        const stateAdapter = yield* resource(createStateAdapter());

        const [blockerChain, mainChain] = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.createJobs({
              txCtx,
              jobs: [
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "fenced-blocker",
                  input: null,
                  priority: 0,
                },
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "fenced-main",
                  input: null,
                  priority: 0,
                },
              ],
            }),
          ),
        );
        const before = yield* step(stateAdapter.getJobs({ jobIds: [mainChain.head.id] }));

        yield* step(
          context.withWritesFenced(() =>
            assertRejects(
              () =>
                stateAdapter.withTransaction((txCtx) =>
                  stateAdapter.addJobsBlockers({
                    txCtx,
                    jobBlockers: [
                      { jobId: mainChain.head.id, blockedByChainIds: [blockerChain.id] },
                    ],
                  }),
                ),
              SchemaFencedError,
            ),
          ),
        );
        try {
          yield* step(
            context.withWritesFenced(() =>
              stateAdapter.withTransaction((txCtx) =>
                runInModeOf(
                  stateAdapter,
                  syncAsync(function* () {
                    try {
                      yield* step(
                        stateAdapter.addJobsBlockers({
                          txCtx,
                          jobBlockers: [
                            { jobId: mainChain.head.id, blockedByChainIds: [blockerChain.id] },
                          ],
                        }),
                      );
                    } catch (error) {
                      assert.ok(error instanceof SchemaFencedError);
                    }
                  }),
                ),
              ),
            ),
          );
        } catch (error) {
          assert.ok(error instanceof Error);
        }

        assert.deepEqual(
          yield* step(stateAdapter.getJobs({ jobIds: [mainChain.head.id] })),
          before,
        );
        assert.deepEqual(
          yield* step(stateAdapter.getJobsBlockers({ jobIds: [mainChain.head.id] })),
          [[]],
        );
      }),
    },
    {
      name: "unblockJobs fails with SchemaFencedError once its writes are fenced, leaving the dependent blocked",
      run: dynamicSyncAsync(function* ({ createStateAdapter, ...context }) {
        const stateAdapter = yield* resource(createStateAdapter());

        const [blockerChain, mainChain] = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.createJobs({
              txCtx,
              jobs: [
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "fenced-blocker",
                  input: null,
                  priority: 0,
                },
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "fenced-main",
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
              jobBlockers: [{ jobId: mainChain.head.id, blockedByChainIds: [blockerChain.id] }],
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
        const before = yield* step(stateAdapter.getJobs({ jobIds: [mainChain.head.id] }));

        yield* step(
          context.withWritesFenced(() =>
            assertRejects(
              () =>
                stateAdapter.withTransaction((txCtx) =>
                  stateAdapter.unblockJobs({ txCtx, blockedByChainIds: [blockerChain.id] }),
                ),
              SchemaFencedError,
            ),
          ),
        );
        try {
          yield* step(
            context.withWritesFenced(() =>
              stateAdapter.withTransaction((txCtx) =>
                runInModeOf(
                  stateAdapter,
                  syncAsync(function* () {
                    try {
                      yield* step(
                        stateAdapter.unblockJobs({ txCtx, blockedByChainIds: [blockerChain.id] }),
                      );
                    } catch (error) {
                      assert.ok(error instanceof SchemaFencedError);
                    }
                  }),
                ),
              ),
            ),
          );
        } catch (error) {
          assert.ok(error instanceof Error);
        }

        assert.equal(before[0]!.status, "blocked");
        assert.deepEqual(
          yield* step(stateAdapter.getJobs({ jobIds: [mainChain.head.id] })),
          before,
        );
      }),
    },
    {
      name: "startWorker fails with SchemaFencedError once its writes are fenced, registering no worker",
      run: dynamicSyncAsync(function* ({ createStateAdapter, ...context }) {
        const stateAdapter = yield* resource(createStateAdapter());

        const workerId = stateAdapter.config.generateWorkerId();

        yield* step(
          context.withWritesFenced(() =>
            assertRejects(
              () =>
                stateAdapter.startWorker({
                  workerId,
                  typeNames: ["fenced-worker"],
                  concurrency: 1,
                  leaseMs: 60_000,
                }),
              SchemaFencedError,
            ),
          ),
        );

        assert.deepEqual(yield* step(stateAdapter.getWorkers({ workerIds: [workerId] })), [
          undefined,
        ]);
      }),
    },
    {
      name: "lockIdentityKeys fails with SchemaFencedError once its writes are fenced",
      run: dynamicSyncAsync(function* ({ createStateAdapter, ...context }) {
        const stateAdapter = yield* resource(createStateAdapter());

        yield* step(
          context.withWritesFenced(() =>
            assertRejects(
              () =>
                stateAdapter.withTransaction((txCtx) =>
                  stateAdapter.lockIdentityKeys({ txCtx, identityKeys: ["fenced-key"] }),
                ),
              SchemaFencedError,
            ),
          ),
        );

        const { now } = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.lockIdentityKeys({ txCtx, identityKeys: ["fenced-key"] }),
          ),
        );
        assert.ok(now instanceof Date);
      }),
    },
    {
      name: "extendWorkerLease fails with SchemaFencedError once its writes are fenced, leaving the lease unchanged",
      run: dynamicSyncAsync(function* ({ createStateAdapter, ...context }) {
        const stateAdapter = yield* resource(createStateAdapter());

        const worker = yield* step(
          stateAdapter.startWorker({
            workerId: stateAdapter.config.generateWorkerId(),
            typeNames: ["fenced-lease"],
            concurrency: 1,
            leaseMs: 60_000,
          }),
        );
        const before = yield* step(stateAdapter.getWorkers({ workerIds: [worker.id] }));

        yield* step(
          context.withWritesFenced(() =>
            assertRejects(
              () =>
                stateAdapter.extendWorkerLease({
                  workerId: worker.id,
                  workerToken: worker.token,
                  leaseMs: 120_000,
                }),
              SchemaFencedError,
            ),
          ),
        );

        assert.deepEqual(yield* step(stateAdapter.getWorkers({ workerIds: [worker.id] })), before);
      }),
    },
    {
      name: "startJobAttempts fails with SchemaFencedError once its writes are fenced, for one job type or several, leaving the job pending",
      run: dynamicSyncAsync(function* ({ createStateAdapter, ...context }) {
        const stateAdapter = yield* resource(createStateAdapter());

        const worker = yield* step(
          stateAdapter.startWorker({
            workerId: stateAdapter.config.generateWorkerId(),
            typeNames: ["fenced-start-attempt", "fenced-start-attempt-other"],
            concurrency: 1,
            leaseMs: 60_000,
          }),
        );
        const [chain] = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.createJobs({
              txCtx,
              jobs: [
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "fenced-start-attempt",
                  input: null,
                  priority: 0,
                },
              ],
            }),
          ),
        );
        const before = yield* step(stateAdapter.getJobs({ jobIds: [chain.head.id] }));

        yield* step(
          context.withWritesFenced(() =>
            assertRejects(
              () =>
                stateAdapter.startJobAttempts({
                  workerId: worker.id,
                  workerToken: worker.token,
                  batchLimits: { "fenced-start-attempt": 1 },
                  limit: 1,
                }),
              SchemaFencedError,
            ),
          ),
        );
        yield* step(
          context.withWritesFenced(() =>
            assertRejects(
              () =>
                stateAdapter.startJobAttempts({
                  workerId: worker.id,
                  workerToken: worker.token,
                  batchLimits: { "fenced-start-attempt": 1, "fenced-start-attempt-other": 1 },
                  limit: 1,
                }),
              SchemaFencedError,
            ),
          ),
        );

        assert.deepEqual(yield* step(stateAdapter.getJobs({ jobIds: [chain.head.id] })), before);
      }),
    },
    {
      name: "completeJobs fails with SchemaFencedError once its writes are fenced, leaving the job unchanged",
      run: dynamicSyncAsync(function* ({ createStateAdapter, ...context }) {
        const stateAdapter = yield* resource(createStateAdapter());

        const [chain] = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.createJobs({
              txCtx,
              jobs: [
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "fenced-complete",
                  input: null,
                  priority: 0,
                },
              ],
            }),
          ),
        );
        const before = yield* step(stateAdapter.getJobs({ jobIds: [chain.head.id] }));

        yield* step(
          context.withWritesFenced(() =>
            assertRejects(
              () =>
                stateAdapter.withTransaction((txCtx) =>
                  stateAdapter.completeJobs({
                    txCtx,
                    jobs: [{ jobId: chain.head.id, output: null }],
                  }),
                ),
              SchemaFencedError,
            ),
          ),
        );
        try {
          yield* step(
            context.withWritesFenced(() =>
              stateAdapter.withTransaction((txCtx) =>
                runInModeOf(
                  stateAdapter,
                  syncAsync(function* () {
                    try {
                      yield* step(
                        stateAdapter.completeJobs({
                          txCtx,
                          jobs: [{ jobId: chain.head.id, output: null }],
                        }),
                      );
                    } catch (error) {
                      assert.ok(error instanceof SchemaFencedError);
                    }
                  }),
                ),
              ),
            ),
          );
        } catch (error) {
          assert.ok(error instanceof Error);
        }

        assert.deepEqual(yield* step(stateAdapter.getJobs({ jobIds: [chain.head.id] })), before);
      }),
    },
    {
      name: "rescheduleJobs fails with SchemaFencedError once its writes are fenced, leaving the job unchanged",
      run: dynamicSyncAsync(function* ({ createStateAdapter, ...context }) {
        const stateAdapter = yield* resource(createStateAdapter());

        const [chain] = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.createJobs({
              txCtx,
              jobs: [
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "fenced-reschedule",
                  input: null,
                  priority: 0,
                },
              ],
            }),
          ),
        );
        const before = yield* step(stateAdapter.getJobs({ jobIds: [chain.head.id] }));

        yield* step(
          context.withWritesFenced(() =>
            assertRejects(
              () =>
                stateAdapter.rescheduleJobs({
                  jobs: [{ jobId: chain.head.id, schedule: { afterMs: 60_000 } }],
                }),
              SchemaFencedError,
            ),
          ),
        );

        assert.deepEqual(yield* step(stateAdapter.getJobs({ jobIds: [chain.head.id] })), before);
      }),
    },
    {
      name: "setChainPriorities fails with SchemaFencedError once its writes are fenced, leaving priorities unchanged",
      run: dynamicSyncAsync(function* ({ createStateAdapter, ...context }) {
        const stateAdapter = yield* resource(createStateAdapter());

        const [chain] = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.createJobs({
              txCtx,
              jobs: [
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "fenced-priority",
                  input: null,
                  priority: 0,
                },
              ],
            }),
          ),
        );
        const before = yield* step(stateAdapter.getJobs({ jobIds: [chain.head.id] }));

        yield* step(
          context.withWritesFenced(() =>
            assertRejects(
              () =>
                stateAdapter.withTransaction((txCtx) =>
                  stateAdapter.setChainPriorities({
                    txCtx,
                    chains: [{ chainId: chain.head.id, priority: 5 }],
                  }),
                ),
              SchemaFencedError,
            ),
          ),
        );

        assert.deepEqual(yield* step(stateAdapter.getJobs({ jobIds: [chain.head.id] })), before);
        assert.equal(before[0]!.priority, 0);
      }),
    },
    {
      name: "deleteChains fails with SchemaFencedError once its writes are fenced, keeping the chain and the chain it waits on",
      run: dynamicSyncAsync(function* ({ createStateAdapter, ...context }) {
        const stateAdapter = yield* resource(createStateAdapter());

        const [blockerChain, chain] = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.createJobs({
              txCtx,
              jobs: [
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "fenced-delete-blocker",
                  input: null,
                  priority: 0,
                },
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "fenced-delete",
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
              jobBlockers: [{ jobId: chain.head.id, blockedByChainIds: [blockerChain.id] }],
            }),
          ),
        );
        const before = yield* step(
          stateAdapter.getChains({ chainIds: [blockerChain.id, chain.id] }),
        );

        yield* step(
          context.withWritesFenced(() =>
            assertRejects(
              () =>
                stateAdapter.withTransaction((txCtx) =>
                  stateAdapter.deleteChains({ txCtx, chainIds: [chain.id] }),
                ),
              SchemaFencedError,
            ),
          ),
        );
        try {
          yield* step(
            context.withWritesFenced(() =>
              stateAdapter.withTransaction((txCtx) =>
                runInModeOf(
                  stateAdapter,
                  syncAsync(function* () {
                    try {
                      yield* step(stateAdapter.deleteChains({ txCtx, chainIds: [chain.id] }));
                    } catch (error) {
                      assert.ok(error instanceof SchemaFencedError);
                    }
                  }),
                ),
              ),
            ),
          );
        } catch (error) {
          assert.ok(error instanceof Error);
        }

        assert.deepEqual(
          yield* step(stateAdapter.getChains({ chainIds: [blockerChain.id, chain.id] })),
          before,
        );
      }),
    },
    {
      name: "stopWorker fails with SchemaFencedError once its writes are fenced, keeping the worker and its running job",
      run: dynamicSyncAsync(function* ({ createStateAdapter, ...context }) {
        const stateAdapter = yield* resource(createStateAdapter());

        const worker = yield* step(
          stateAdapter.startWorker({
            workerId: stateAdapter.config.generateWorkerId(),
            typeNames: ["fenced-stop"],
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
                  typeName: "fenced-stop",
                  input: null,
                  priority: 0,
                },
              ],
            }),
          ),
        );
        const [job] = yield* step(
          stateAdapter.startJobAttempts({
            workerId: worker.id,
            workerToken: worker.token,
            batchLimits: { "fenced-stop": 1 },
            limit: 1,
          }),
        );
        const before = yield* step(stateAdapter.getWorkers({ workerIds: [worker.id] }));
        const jobBefore = yield* step(stateAdapter.getJobs({ jobIds: [job.id] }));

        yield* step(
          context.withWritesFenced(() =>
            assertRejects(
              () => stateAdapter.stopWorker({ workerId: worker.id, workerToken: worker.token }),
              SchemaFencedError,
            ),
          ),
        );

        assert.deepEqual(yield* step(stateAdapter.getWorkers({ workerIds: [worker.id] })), before);
        assert.deepEqual(yield* step(stateAdapter.getJobs({ jobIds: [job.id] })), jobBefore);
      }),
    },
    {
      name: "reads chains, jobs and workers while writes are fenced",
      run: dynamicSyncAsync(function* ({ createStateAdapter, ...context }) {
        const stateAdapter = yield* resource(createStateAdapter());

        const worker = yield* step(
          stateAdapter.startWorker({
            workerId: stateAdapter.config.generateWorkerId(),
            typeNames: ["fenced-read"],
            concurrency: 1,
            leaseMs: 60_000,
          }),
        );
        const [chain] = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.createJobs({
              txCtx,
              jobs: [
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "fenced-read",
                  input: null,
                  priority: 0,
                },
              ],
            }),
          ),
        );

        yield* step(
          context.withWritesFenced(() =>
            runInModeOf(
              stateAdapter,
              syncAsync(function* () {
                const [readChain] = yield* step(stateAdapter.getChains({ chainIds: [chain.id] }));
                assert.equal(readChain?.id, chain.id);
                const [job] = yield* step(stateAdapter.getJobs({ jobIds: [chain.head.id] }));
                assert.equal(job?.id, chain.head.id);
                const [readWorker] = yield* step(
                  stateAdapter.getWorkers({ workerIds: [worker.id] }),
                );
                assert.equal(readWorker?.id, worker.id);
              }),
            ),
          ),
        );
      }),
    },
  ],
};

export const schemaFenceConcurrentTransactionsGroup: ConformanceGroup<SchemaFenceConformanceContext> =
  {
    name: "schemaFence",
    cases: [
      {
        name: "fails a write with SchemaFencedError when its writes are fenced after the transaction began",
        run: async ({ createStateAdapter, ...context }) => {
          await using stateAdapter = await createStateAdapter();

          const [chain] = await stateAdapter.withTransaction((txCtx) =>
            stateAdapter.createJobs({
              txCtx,
              jobs: [
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "fenced-open-tx",
                  input: null,
                  priority: 0,
                },
              ],
            }),
          );
          const fencedJobId = stateAdapter.config.generateJobId();

          await assert.rejects(
            Promise.resolve(
              stateAdapter.withTransaction(async (txCtx) => {
                await stateAdapter.getJobs({ txCtx, jobIds: [chain.head.id] });
                await context.withWritesFenced(async () =>
                  stateAdapter.createJobs({
                    txCtx,
                    jobs: [
                      { id: fencedJobId, typeName: "fenced-open-tx", input: null, priority: 0 },
                    ],
                  }),
                );
              }),
            ),
            SchemaFencedError,
          );

          assert.deepEqual(await stateAdapter.getJobs({ jobIds: [fencedJobId] }), [undefined]);
        },
      },
      {
        name: "commits a transaction that already wrote before its writes are fenced",
        run: async ({ createStateAdapter, ...context }) => {
          await using stateAdapter = await createStateAdapter();

          const jobId = stateAdapter.config.generateJobId();
          let dropped = false;
          let readAfterDrop: Promise<unknown> | undefined;

          await stateAdapter.withTransaction(async (txCtx) => {
            await stateAdapter.createJobs({
              txCtx,
              jobs: [{ id: jobId, typeName: "fenced-committed", input: null, priority: 0 }],
            });
            readAfterDrop = Promise.resolve(
              context.withWritesFenced(async () => {
                dropped = true;
                return stateAdapter.getJobs({ jobIds: [jobId] });
              }),
            );
            await sleep(LOCK_BLOCK_OBSERVATION_MS);
            assert.equal(dropped, false);
          });

          const [job] = (await readAfterDrop) as ({ id: string } | undefined)[];
          assert.equal(job?.id, jobId);
        },
      },
    ],
  };

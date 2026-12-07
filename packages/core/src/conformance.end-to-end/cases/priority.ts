import assert from "node:assert/strict";

import { assertRejects } from "@queuert/helpers/assert-rejects";
import { raceWithSleep, sleep } from "@queuert/helpers/sleep";
import { dynamicSyncAsync, syncAsync, resource, step, wait } from "@queuert/sync-async";

import { createClient } from "../../client/client.ts";
import type { StateAdapterConformanceContext } from "../../conformance.state-adapter/types.ts";
import type { ConformanceGroup } from "../../conformance/runner.ts";
import type { ChainPriority } from "../../entities/priority.ts";
import { ChainNotFoundError, ChainTypeMismatchError } from "../../errors.ts";
import { createProcessors } from "../../job-type-processors/create-job-type-processors.ts";
import { defineJobTypes } from "../../job-types/define-job-types.ts";
import { typed } from "../../typed.ts";
import { createWorkerRunner } from "../../worker/worker-runner.ts";
import { createCaseNotifyAdapter } from "../support/create-case-notify-adapter.ts";
import { createCaseStateAdapter } from "../support/create-case-state-adapter.ts";

const completionOptions = {
  pollIntervalMs: 100,
  timeoutMs: 5000,
};

export const priorityGroup: ConformanceGroup<StateAdapterConformanceContext> = {
  name: "priority",
  cases: [
    {
      name: "createChains > stores each item's priority",
      run: dynamicSyncAsync(function* ({ createStateAdapter, createNotifyAdapter }) {
        const stateAdapter = yield* resource(createCaseStateAdapter(createStateAdapter));
        const notifyAdapter = yield* resource(
          createCaseNotifyAdapter(createNotifyAdapter, stateAdapter),
        );
        const jobTypes = defineJobTypes({
          test: {
            entry: true,
            input: typed<{ value: number }>(),
            output: typed<null>(),
          },
        });
        const client = createClient({ stateAdapter, notifyAdapter, jobTypes });

        const created = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChains({
              ...txCtx,
              items: [
                { typeName: "test", input: { value: 1 }, priority: 5 },
                { typeName: "test", input: { value: 2 }, priority: -5 },
                { typeName: "test", input: { value: 3 } },
              ],
            }),
          ),
        );
        const stored = yield* step(client.getChains({ ids: created.map((chain) => chain.id) }));
        const heads = yield* step(client.getJobs({ ids: created.map((chain) => chain.id) }));

        assert.deepEqual(
          created.map((chain) => chain.priority),
          [5, -5, 0],
        );
        assert.deepEqual(
          stored.map((chain) => chain!.priority),
          [5, -5, 0],
        );
        assert.deepEqual(
          heads.map((job) => job!.chainPriority),
          [5, -5, 0],
        );
      }),
    },
    {
      name: "createChain and createChains reject a priority that is not an integer from -5 to 5 with RangeError, creating nothing",
      run: dynamicSyncAsync(function* ({ createStateAdapter, createNotifyAdapter }) {
        const stateAdapter = yield* resource(createCaseStateAdapter(createStateAdapter));
        const notifyAdapter = yield* resource(
          createCaseNotifyAdapter(createNotifyAdapter, stateAdapter),
        );
        const jobTypes = defineJobTypes({
          test: {
            entry: true,
            input: typed<{ value: number }>(),
            output: typed<null>(),
          },
        });
        const client = createClient({ stateAdapter, notifyAdapter, jobTypes });

        for (const priority of [6, -6, 1.5, Number.NaN] as ChainPriority[]) {
          yield* step(
            assertRejects(
              () =>
                stateAdapter.withTransaction((txCtx) =>
                  client.createChain({ ...txCtx, typeName: "test", input: { value: 1 }, priority }),
                ),
              RangeError,
            ),
          );
          yield* step(
            assertRejects(
              () =>
                stateAdapter.withTransaction((txCtx) =>
                  client.createChains({
                    ...txCtx,
                    items: [
                      { typeName: "test", input: { value: 1 }, priority: 5 },
                      { typeName: "test", input: { value: 2 }, priority },
                    ],
                  }),
                ),
              RangeError,
            ),
          );
        }

        const chains = yield* step(client.listChains({ typeName: "test" }));
        assert.equal(chains.items.length, 0);
      }),
    },
    {
      name: "a deduplicated createChain returns the existing chain with its own priority",
      run: dynamicSyncAsync(function* ({ createStateAdapter, createNotifyAdapter }) {
        const stateAdapter = yield* resource(createCaseStateAdapter(createStateAdapter));
        const notifyAdapter = yield* resource(
          createCaseNotifyAdapter(createNotifyAdapter, stateAdapter),
        );
        const jobTypes = defineJobTypes({
          test: {
            entry: true,
            input: typed<null>(),
            output: typed<null>(),
          },
        });
        const client = createClient({ stateAdapter, notifyAdapter, jobTypes });

        const createDeduplicated = syncAsync(function* (priority: ChainPriority) {
          return yield* step(
            stateAdapter.withTransaction((txCtx) =>
              client.createChain({
                ...txCtx,
                typeName: "test",
                input: null,
                priority,
                deduplication: { key: "priority-key", scope: "running" },
              }),
            ),
          );
        });
        const original = yield* createDeduplicated.steps(2);
        const duplicate = yield* createDeduplicated.steps(-3);

        assert.equal(duplicate.deduplicated, true);
        assert.equal(duplicate.id, original.id);
        assert.equal(duplicate.priority, 2);
        const stored = yield* step(client.getChain({ id: original.id }));
        assert.equal(stored!.priority, 2);
      }),
    },
    {
      name: "a worker processes due chains by priority, highest first",
      run: dynamicSyncAsync(function* ({ createStateAdapter, createNotifyAdapter }) {
        const stateAdapter = yield* resource(createCaseStateAdapter(createStateAdapter));
        const notifyAdapter = yield* resource(
          createCaseNotifyAdapter(createNotifyAdapter, stateAdapter),
        );
        const jobTypes = defineJobTypes({
          test: {
            entry: true,
            input: typed<{ value: number }>(),
            output: typed<null>(),
          },
        });
        const client = createClient({ stateAdapter, notifyAdapter, jobTypes });
        const processed: number[] = [];
        const workerRunner = yield* resource(
          createWorkerRunner({
            client,
            concurrency: 1,
            pollIntervalMs: 50,
            processors: createProcessors({
              client,
              jobTypes,
              processors: {
                test: {
                  attemptHandler: async ({ job, applyJobOutcome }) => {
                    processed.push(job.input.value);
                    await stateAdapter.withTransaction((txCtx) =>
                      applyJobOutcome({ ...txCtx, output: null }),
                    );
                  },
                },
              },
            }),
          }),
        );

        const chains = [];
        for (const [value, priority] of [
          [0, 0],
          [1, 5],
          [2, -3],
          [3, 5],
        ] as const) {
          chains.push(
            yield* step(
              stateAdapter.withTransaction((txCtx) =>
                client.createChain({ ...txCtx, typeName: "test", input: { value }, priority }),
              ),
            ),
          );
          yield* wait(sleep(10));
        }

        yield* wait(workerRunner.start());
        for (const chain of chains) {
          yield* wait(client.awaitChain({ chain, pollIntervalMs: 50, timeoutMs: 5000 }));
        }

        assert.deepEqual(processed, [1, 3, 0, 2]);
      }),
    },
    {
      name: "a worker processes due chains of several types by priority, then the oldest",
      run: dynamicSyncAsync(function* ({ createStateAdapter, createNotifyAdapter }) {
        const stateAdapter = yield* resource(createCaseStateAdapter(createStateAdapter));
        const notifyAdapter = yield* resource(
          createCaseNotifyAdapter(createNotifyAdapter, stateAdapter),
        );
        const jobTypes = defineJobTypes({
          alpha: {
            entry: true,
            input: typed<{ value: number }>(),
            output: typed<null>(),
          },
          beta: {
            entry: true,
            input: typed<{ value: number }>(),
            output: typed<null>(),
          },
        });
        const client = createClient({ stateAdapter, notifyAdapter, jobTypes });
        const processed: number[] = [];
        const workerRunner = yield* resource(
          createWorkerRunner({
            client,
            concurrency: 1,
            pollIntervalMs: 50,
            processors: createProcessors({
              client,
              jobTypes,
              processors: {
                alpha: {
                  attemptHandler: async ({ job, applyJobOutcome }) => {
                    processed.push(job.input.value);
                    await stateAdapter.withTransaction((txCtx) =>
                      applyJobOutcome({ ...txCtx, output: null }),
                    );
                  },
                },
                beta: {
                  attemptHandler: async ({ job, applyJobOutcome }) => {
                    processed.push(job.input.value);
                    await stateAdapter.withTransaction((txCtx) =>
                      applyJobOutcome({ ...txCtx, output: null }),
                    );
                  },
                },
              },
            }),
          }),
        );

        const chains = [];
        for (const [typeName, value, priority] of [
          ["alpha", 0, 0],
          ["beta", 1, 3],
          ["alpha", 2, 3],
          ["beta", 3, -1],
        ] as const) {
          chains.push(
            yield* step(
              stateAdapter.withTransaction((txCtx) =>
                client.createChain({ ...txCtx, typeName, input: { value }, priority }),
              ),
            ),
          );
          yield* wait(sleep(10));
        }

        yield* wait(workerRunner.start());
        yield* wait(client.awaitChains({ chains, ...completionOptions }));

        assert.deepEqual(processed, [1, 2, 0, 3]);
      }),
    },
    {
      name: "a due low-priority chain runs while higher-priority chains wait for their schedule",
      run: dynamicSyncAsync(function* ({ createStateAdapter, createNotifyAdapter }) {
        const stateAdapter = yield* resource(createCaseStateAdapter(createStateAdapter));
        const notifyAdapter = yield* resource(
          createCaseNotifyAdapter(createNotifyAdapter, stateAdapter),
        );
        const jobTypes = defineJobTypes({
          test: {
            entry: true,
            input: typed<{ value: number }>(),
            output: typed<null>(),
          },
        });
        const client = createClient({ stateAdapter, notifyAdapter, jobTypes });
        const workerRunner = yield* resource(
          createWorkerRunner({
            client,
            concurrency: 1,
            pollIntervalMs: 50,
            processors: createProcessors({
              client,
              jobTypes,
              processors: {
                test: {
                  attemptHandler: async ({ applyJobOutcome }) => {
                    await stateAdapter.withTransaction((txCtx) =>
                      applyJobOutcome({ ...txCtx, output: null }),
                    );
                  },
                },
              },
            }),
          }),
        );

        const waiting = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChains({
              ...txCtx,
              items: [
                {
                  typeName: "test",
                  input: { value: 1 },
                  priority: 5,
                  schedule: { afterMs: 60_000 },
                },
                {
                  typeName: "test",
                  input: { value: 2 },
                  priority: 4,
                  schedule: { afterMs: 60_000 },
                },
              ],
            }),
          ),
        );
        const due = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChain({ ...txCtx, typeName: "test", input: { value: 3 }, priority: -5 }),
          ),
        );

        yield* wait(workerRunner.start());
        yield* wait(client.awaitChain({ chain: due, pollIntervalMs: 50, timeoutMs: 5000 }));

        const stored = yield* step(client.getChains({ ids: waiting.map((chain) => chain.id) }));
        assert.deepEqual(
          stored.map((chain) => chain!.status),
          ["running", "running"],
        );
      }),
    },
    {
      name: "fills a type's batches in priority order, then the oldest, a batch spanning priorities",
      run: dynamicSyncAsync(function* ({ createStateAdapter, createNotifyAdapter }) {
        const stateAdapter = yield* resource(createCaseStateAdapter(createStateAdapter));
        const notifyAdapter = yield* resource(
          createCaseNotifyAdapter(createNotifyAdapter, stateAdapter),
        );
        const jobTypes = defineJobTypes({
          task: {
            entry: true,
            input: typed<{ value: number }>(),
            output: typed<null>(),
          },
        });
        const client = createClient({ stateAdapter, notifyAdapter, jobTypes });
        const batches: number[][] = [];
        const workerRunner = yield* resource(
          createWorkerRunner({
            client,
            concurrency: 1,
            pollIntervalMs: 50,
            processors: createProcessors({
              client,
              jobTypes,
              processors: {
                task: {
                  batchLimit: 3,
                  batchAttemptHandler: async ({ jobs, applyJobOutcomes }) => {
                    batches.push(jobs.map((job) => job.input.value));
                    await stateAdapter.withTransaction((txCtx) =>
                      applyJobOutcomes({
                        ...txCtx,
                        items: jobs.map((job) => ({ job, output: null })),
                      }),
                    );
                  },
                },
              },
            }),
          }),
        );

        const chains = [];
        for (const [value, priority] of [
          [0, 0],
          [1, 5],
          [2, -3],
          [3, 5],
          [4, 0],
        ] as const) {
          chains.push(
            yield* step(
              stateAdapter.withTransaction((txCtx) =>
                client.createChain({ ...txCtx, typeName: "task", input: { value }, priority }),
              ),
            ),
          );
          yield* wait(sleep(10));
        }

        yield* wait(workerRunner.start());
        yield* wait(client.awaitChains({ chains, ...completionOptions }));

        assert.deepEqual(
          batches.map((batch) => batch.toSorted((a, b) => a - b)),
          [
            [0, 1, 3],
            [2, 4],
          ],
        );
      }),
    },
    {
      name: "a failed job keeps its priority on retry and runs again ahead of older lower-priority jobs",
      run: dynamicSyncAsync(function* ({ createStateAdapter, createNotifyAdapter }) {
        const stateAdapter = yield* resource(createCaseStateAdapter(createStateAdapter));
        const notifyAdapter = yield* resource(
          createCaseNotifyAdapter(createNotifyAdapter, stateAdapter),
        );
        const jobTypes = defineJobTypes({
          test: {
            entry: true,
            input: typed<{ value: number }>(),
            output: typed<null>(),
          },
        });
        const client = createClient({ stateAdapter, notifyAdapter, jobTypes });
        const attempts: { value: number; attempt: number; priority: number }[] = [];
        const workerRunner = yield* resource(
          createWorkerRunner({
            client,
            concurrency: 1,
            pollIntervalMs: 50,
            processors: createProcessors({
              client,
              jobTypes,
              processors: {
                test: {
                  backoffConfig: { initialDelayMs: 0, multiplier: 1, maxDelayMs: 0 },
                  attemptHandler: async ({ job, applyJobOutcome }) => {
                    attempts.push({
                      value: job.input.value,
                      attempt: job.attempt,
                      priority: job.chainPriority,
                    });
                    if (job.input.value === 0 && job.attempt === 1) {
                      await stateAdapter.withTransaction((txCtx) =>
                        client.createChains({
                          ...txCtx,
                          items: [
                            { typeName: "test", input: { value: 1 } },
                            { typeName: "test", input: { value: 2 } },
                          ],
                        }),
                      );
                      throw new Error("Simulated handler error");
                    }
                    await stateAdapter.withTransaction((txCtx) =>
                      applyJobOutcome({ ...txCtx, output: null }),
                    );
                  },
                },
              },
            }),
          }),
        );

        const chain = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChain({ ...txCtx, typeName: "test", input: { value: 0 }, priority: 4 }),
          ),
        );

        yield* wait(workerRunner.start());
        yield* wait(client.awaitChain({ chain, ...completionOptions }));

        assert.deepEqual(attempts.slice(0, 2), [
          { value: 0, attempt: 1, priority: 4 },
          { value: 0, attempt: 2, priority: 4 },
        ]);
      }),
    },
    {
      name: "an unblocked job runs by its priority ahead of older lower-priority jobs",
      run: dynamicSyncAsync(function* ({ createStateAdapter, createNotifyAdapter }) {
        const stateAdapter = yield* resource(createCaseStateAdapter(createStateAdapter));
        const notifyAdapter = yield* resource(
          createCaseNotifyAdapter(createNotifyAdapter, stateAdapter),
        );
        const jobTypes = defineJobTypes({
          blocker: {
            entry: true,
            input: typed<{ value: number }>(),
            output: typed<null>(),
          },
          task: {
            entry: true,
            input: typed<{ value: number }>(),
            output: typed<null>(),
          },
          main: {
            entry: true,
            input: typed<{ value: number }>(),
            output: typed<null>(),
            blockers: typed<[{ typeName: "blocker" }]>(),
          },
        });
        const client = createClient({ stateAdapter, notifyAdapter, jobTypes });
        const processed: number[] = [];
        const workerRunner = yield* resource(
          createWorkerRunner({
            client,
            concurrency: 1,
            pollIntervalMs: 50,
            processors: createProcessors({
              client,
              jobTypes,
              processors: {
                blocker: {
                  attemptHandler: async ({ job, applyJobOutcome }) => {
                    processed.push(job.input.value);
                    await stateAdapter.withTransaction((txCtx) =>
                      applyJobOutcome({ ...txCtx, output: null }),
                    );
                  },
                },
                task: {
                  attemptHandler: async ({ job, applyJobOutcome }) => {
                    processed.push(job.input.value);
                    await stateAdapter.withTransaction((txCtx) =>
                      applyJobOutcome({ ...txCtx, output: null }),
                    );
                  },
                },
                main: {
                  attemptHandler: async ({ job, applyJobOutcome }) => {
                    processed.push(job.input.value);
                    await stateAdapter.withTransaction((txCtx) =>
                      applyJobOutcome({ ...txCtx, output: null }),
                    );
                  },
                },
              },
            }),
          }),
        );

        const blocker = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChain({ ...txCtx, typeName: "blocker", input: { value: 0 } }),
          ),
        );
        yield* wait(sleep(10));
        const tasks = [];
        for (const value of [2, 3]) {
          tasks.push(
            yield* step(
              stateAdapter.withTransaction((txCtx) =>
                client.createChain({ ...txCtx, typeName: "task", input: { value } }),
              ),
            ),
          );
          yield* wait(sleep(10));
        }
        const main = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChain({
              ...txCtx,
              typeName: "main",
              input: { value: 1 },
              priority: 5,
              blockers: [blocker],
            }),
          ),
        );

        yield* wait(workerRunner.start());
        yield* wait(
          client.awaitChains({ chains: [blocker, ...tasks, main], ...completionOptions }),
        );

        assert.deepEqual(processed, [0, 1, 2, 3]);
      }),
    },
    {
      name: "continueWith carries the chain's priority to the continuation",
      run: dynamicSyncAsync(function* ({ createStateAdapter, createNotifyAdapter }) {
        const stateAdapter = yield* resource(createCaseStateAdapter(createStateAdapter));
        const notifyAdapter = yield* resource(
          createCaseNotifyAdapter(createNotifyAdapter, stateAdapter),
        );
        const jobTypes = defineJobTypes({
          first: {
            entry: true,
            input: typed<null>(),
            continueWith: typed<{ typeName: "second" }>(),
          },
          second: {
            input: typed<null>(),
            output: typed<null>(),
          },
        });
        const client = createClient({ stateAdapter, notifyAdapter, jobTypes });
        const workerRunner = yield* resource(
          createWorkerRunner({
            client,
            concurrency: 1,
            pollIntervalMs: 50,
            processors: createProcessors({
              client,
              jobTypes,
              processors: {
                first: {
                  attemptHandler: async ({ applyJobOutcome }) => {
                    await stateAdapter.withTransaction((txCtx) =>
                      applyJobOutcome({
                        ...txCtx,
                        continueWith: { typeName: "second", input: null },
                      }),
                    );
                  },
                },
                second: {
                  attemptHandler: async ({ applyJobOutcome }) => {
                    await stateAdapter.withTransaction((txCtx) =>
                      applyJobOutcome({ ...txCtx, output: null }),
                    );
                  },
                },
              },
            }),
          }),
        );

        const chain = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChain({ ...txCtx, typeName: "first", input: null, priority: -4 }),
          ),
        );

        yield* wait(workerRunner.start());
        yield* wait(client.awaitChain({ chain, pollIntervalMs: 50, timeoutMs: 5000 }));

        const jobs = yield* step(client.listChainJobs({ chainId: chain.id }));
        assert.deepEqual(
          jobs.items.map((job) => job.chainPriority),
          [-4, -4],
        );
        const stored = yield* step(client.getChain({ id: chain.id }));
        assert.equal(stored!.priority, -4);
      }),
    },
    {
      name: "setChainPriority moves a pending chain ahead of older ones",
      run: dynamicSyncAsync(function* ({ createStateAdapter, createNotifyAdapter }) {
        const stateAdapter = yield* resource(createCaseStateAdapter(createStateAdapter));
        const notifyAdapter = yield* resource(
          createCaseNotifyAdapter(createNotifyAdapter, stateAdapter),
        );
        const jobTypes = defineJobTypes({
          test: {
            entry: true,
            input: typed<{ value: number }>(),
            output: typed<null>(),
          },
        });
        const client = createClient({ stateAdapter, notifyAdapter, jobTypes });
        const processed: number[] = [];
        const workerRunner = yield* resource(
          createWorkerRunner({
            client,
            concurrency: 1,
            pollIntervalMs: 50,
            processors: createProcessors({
              client,
              jobTypes,
              processors: {
                test: {
                  attemptHandler: async ({ job, applyJobOutcome }) => {
                    processed.push(job.input.value);
                    await stateAdapter.withTransaction((txCtx) =>
                      applyJobOutcome({ ...txCtx, output: null }),
                    );
                  },
                },
              },
            }),
          }),
        );

        const older = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChain({ ...txCtx, typeName: "test", input: { value: 1 } }),
          ),
        );
        yield* wait(sleep(10));
        const newer = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChain({ ...txCtx, typeName: "test", input: { value: 2 } }),
          ),
        );
        const updated = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.setChainPriority({ ...txCtx, id: newer.id, typeName: "test", priority: 2 }),
          ),
        );

        yield* wait(workerRunner.start());
        yield* wait(client.awaitChain({ chain: older, pollIntervalMs: 50, timeoutMs: 5000 }));
        yield* wait(client.awaitChain({ chain: newer, pollIntervalMs: 50, timeoutMs: 5000 }));

        assert.equal(updated.priority, 2);
        assert.deepEqual(processed, [2, 1]);
      }),
    },
    {
      name: "setChainPriority on a running chain reaches the continuation its job creates",
      run: dynamicSyncAsync(function* ({ createStateAdapter, createNotifyAdapter }) {
        const stateAdapter = yield* resource(createCaseStateAdapter(createStateAdapter));
        const notifyAdapter = yield* resource(
          createCaseNotifyAdapter(createNotifyAdapter, stateAdapter),
        );
        const jobTypes = defineJobTypes({
          first: {
            entry: true,
            input: typed<null>(),
            continueWith: typed<{ typeName: "second" }>(),
          },
          second: {
            input: typed<null>(),
            output: typed<null>(),
          },
        });
        const client = createClient({ stateAdapter, notifyAdapter, jobTypes });
        const workerRunner = yield* resource(
          createWorkerRunner({
            client,
            concurrency: 1,
            pollIntervalMs: 50,
            processors: createProcessors({
              client,
              jobTypes,
              processors: {
                first: {
                  attemptHandler: async ({ job, applyJobOutcome }) => {
                    await stateAdapter.withTransaction((txCtx) =>
                      client.setChainPriority({ ...txCtx, id: job.chainId, priority: 3 }),
                    );
                    await stateAdapter.withTransaction((txCtx) =>
                      applyJobOutcome({
                        ...txCtx,
                        continueWith: { typeName: "second", input: null },
                      }),
                    );
                  },
                },
                second: {
                  attemptHandler: async ({ applyJobOutcome }) => {
                    await stateAdapter.withTransaction((txCtx) =>
                      applyJobOutcome({ ...txCtx, output: null }),
                    );
                  },
                },
              },
            }),
          }),
        );

        const chain = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChain({ ...txCtx, typeName: "first", input: null }),
          ),
        );

        yield* wait(workerRunner.start());
        yield* wait(client.awaitChain({ chain, ...completionOptions }));

        const jobs = yield* step(client.listChainJobs({ chainId: chain.id }));
        assert.deepEqual(
          jobs.items.map((job) => job.chainPriority),
          [3, 3],
        );
      }),
    },
    {
      name: "setChainPriority throws ChainNotFoundError for an unknown chain and ChainTypeMismatchError for a wrong typeName, changing nothing",
      run: dynamicSyncAsync(function* ({ createStateAdapter, createNotifyAdapter }) {
        const stateAdapter = yield* resource(createCaseStateAdapter(createStateAdapter));
        const notifyAdapter = yield* resource(
          createCaseNotifyAdapter(createNotifyAdapter, stateAdapter),
        );
        const jobTypes = defineJobTypes({
          first: {
            entry: true,
            input: typed<null>(),
            output: typed<null>(),
          },
          second: {
            entry: true,
            input: typed<null>(),
            output: typed<null>(),
          },
        });
        const client = createClient({ stateAdapter, notifyAdapter, jobTypes });

        const chain = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChain({ ...txCtx, typeName: "first", input: null }),
          ),
        );

        yield* step(
          assertRejects(
            () =>
              stateAdapter.withTransaction((txCtx) =>
                client.setChainPriority({
                  ...txCtx,
                  id: stateAdapter.config.generateJobId(),
                  priority: 3,
                }),
              ),
            ChainNotFoundError,
          ),
        );
        yield* step(
          assertRejects(
            () =>
              stateAdapter.withTransaction((txCtx) =>
                client.setChainPriority({
                  ...txCtx,
                  id: chain.id,
                  typeName: "second",
                  priority: 3,
                }),
              ),
            ChainTypeMismatchError,
          ),
        );

        const stored = yield* step(client.getChain({ id: chain.id }));
        assert.equal(stored!.priority, 0);
      }),
    },
    {
      name: "setChainPriority rejects a priority outside -5 to 5 with RangeError",
      run: dynamicSyncAsync(function* ({ createStateAdapter, createNotifyAdapter }) {
        const stateAdapter = yield* resource(createCaseStateAdapter(createStateAdapter));
        const notifyAdapter = yield* resource(
          createCaseNotifyAdapter(createNotifyAdapter, stateAdapter),
        );
        const jobTypes = defineJobTypes({
          test: {
            entry: true,
            input: typed<null>(),
            output: typed<null>(),
          },
        });
        const client = createClient({ stateAdapter, notifyAdapter, jobTypes });

        const chain = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChain({ ...txCtx, typeName: "test", input: null, priority: 1 }),
          ),
        );

        for (const priority of [6, -6, 0.5, Number.NaN] as ChainPriority[]) {
          yield* step(
            assertRejects(
              () =>
                stateAdapter.withTransaction((txCtx) =>
                  client.setChainPriority({ ...txCtx, id: chain.id, priority }),
                ),
              RangeError,
            ),
          );
        }

        const stored = yield* step(client.getChain({ id: chain.id }));
        assert.equal(stored!.priority, 1);
      }),
    },
    {
      name: "setChainPriorities sets each chain's priority and returns the chains in input order",
      run: dynamicSyncAsync(function* ({ createStateAdapter, createNotifyAdapter }) {
        const stateAdapter = yield* resource(createCaseStateAdapter(createStateAdapter));
        const notifyAdapter = yield* resource(
          createCaseNotifyAdapter(createNotifyAdapter, stateAdapter),
        );
        const jobTypes = defineJobTypes({
          first: {
            entry: true,
            input: typed<null>(),
            output: typed<null>(),
          },
          second: {
            entry: true,
            input: typed<null>(),
            output: typed<null>(),
          },
        });
        const client = createClient({ stateAdapter, notifyAdapter, jobTypes });

        const [first, second] = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChains({
              ...txCtx,
              items: [
                { typeName: "first", input: null },
                { typeName: "second", input: null, priority: 4 },
              ],
            }),
          ),
        );

        const updated = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.setChainPriorities({
              ...txCtx,
              items: [
                { id: second.id, typeName: "second", priority: -2 },
                { id: first.id, priority: 5 },
              ],
            }),
          ),
        );
        assert.deepEqual(
          updated.map((chain) => [chain.id, chain.priority]),
          [
            [second.id, -2],
            [first.id, 5],
          ],
        );

        const stored = yield* step(client.getChains({ ids: [first.id, second.id] }));
        assert.deepEqual(
          stored.map((chain) => chain!.priority),
          [5, -2],
        );
      }),
    },
    {
      name: "setChainPriorities lists every missing and mismatched chain, rejects a chain named twice, and changes nothing",
      run: dynamicSyncAsync(function* ({ createStateAdapter, createNotifyAdapter }) {
        const stateAdapter = yield* resource(createCaseStateAdapter(createStateAdapter));
        const notifyAdapter = yield* resource(
          createCaseNotifyAdapter(createNotifyAdapter, stateAdapter),
        );
        const jobTypes = defineJobTypes({
          first: {
            entry: true,
            input: typed<null>(),
            output: typed<null>(),
          },
          second: {
            entry: true,
            input: typed<null>(),
            output: typed<null>(),
          },
        });
        const client = createClient({ stateAdapter, notifyAdapter, jobTypes });

        const [first, second] = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChains({
              ...txCtx,
              items: [
                { typeName: "first", input: null },
                { typeName: "first", input: null },
              ],
            }),
          ),
        );
        const missingIds = [
          stateAdapter.config.generateJobId(),
          stateAdapter.config.generateJobId(),
        ];

        yield* step(
          assertRejects(
            () =>
              stateAdapter.withTransaction((txCtx) =>
                client.setChainPriorities({
                  ...txCtx,
                  items: [
                    { id: missingIds[0], priority: 1 },
                    { id: first.id, priority: 1 },
                    { id: missingIds[1], priority: 1 },
                  ],
                }),
              ),
            { name: "ChainsNotFoundError", chainIds: missingIds },
          ),
        );

        yield* step(
          assertRejects(
            () =>
              stateAdapter.withTransaction((txCtx) =>
                client.setChainPriorities({
                  ...txCtx,
                  items: [
                    { id: first.id, typeName: "second", priority: 1 },
                    { id: second.id, typeName: "second", priority: 1 },
                  ],
                }),
              ),
            { name: "ChainsTypeMismatchError", chainIds: [first.id, second.id] },
          ),
        );

        yield* step(
          assertRejects(
            () =>
              stateAdapter.withTransaction((txCtx) =>
                client.setChainPriorities({
                  ...txCtx,
                  items: [
                    { id: first.id, priority: 1 },
                    { id: first.id, priority: 2 },
                  ],
                }),
              ),
            TypeError,
          ),
        );

        const stored = yield* step(client.getChains({ ids: [first.id, second.id] }));
        assert.deepEqual(
          stored.map((chain) => chain!.priority),
          [0, 0],
        );
      }),
    },
  ],
};

export const priorityConcurrentTransactionsLockWaitGroup: ConformanceGroup<StateAdapterConformanceContext> =
  {
    name: "priority",
    cases: [
      {
        name: "setChainPriority reaches the continuation a worker creates from a job past the head while the change waits on its lock",
        run: async ({ createStateAdapter, createNotifyAdapter }) => {
          await using stateAdapter = await createCaseStateAdapter(createStateAdapter);
          await using notifyAdapter = await createCaseNotifyAdapter(
            createNotifyAdapter,
            stateAdapter,
          );
          const jobTypes = defineJobTypes({
            first: {
              entry: true,
              input: typed<null>(),
              continueWith: typed<{ typeName: "second" }>(),
            },
            second: {
              input: typed<null>(),
              continueWith: typed<{ typeName: "third" }>(),
            },
            third: {
              input: typed<null>(),
              output: typed<null>(),
            },
          });
          const client = createClient({ stateAdapter, notifyAdapter, jobTypes });
          const continued = Promise.withResolvers<void>();
          const release = Promise.withResolvers<void>();
          await using workerRunner = createWorkerRunner({
            client,
            concurrency: 1,
            pollIntervalMs: 50,
            processors: createProcessors({
              client,
              jobTypes,
              processors: {
                first: {
                  attemptHandler: async ({ applyJobOutcome }) => {
                    await stateAdapter.withTransaction((txCtx) =>
                      applyJobOutcome({
                        ...txCtx,
                        continueWith: { typeName: "second", input: null },
                      }),
                    );
                  },
                },
                second: {
                  attemptHandler: async ({ applyJobOutcome }) => {
                    await stateAdapter.withTransaction(async (txCtx) => {
                      await applyJobOutcome({
                        ...txCtx,
                        continueWith: { typeName: "third", input: null },
                      });
                      continued.resolve();
                      await release.promise;
                    });
                  },
                },
                third: {
                  attemptHandler: async ({ applyJobOutcome }) => {
                    await stateAdapter.withTransaction((txCtx) =>
                      applyJobOutcome({ ...txCtx, output: null }),
                    );
                  },
                },
              },
            }),
          });

          const chain = await stateAdapter.withTransaction(async (txCtx) =>
            client.createChain({ ...txCtx, typeName: "first", input: null }),
          );
          await workerRunner.start();
          await continued.promise;

          const changeTx = Promise.resolve(
            stateAdapter.withTransaction(async (txCtx) =>
              client.setChainPriority({ ...txCtx, id: chain.id, priority: 3 }),
            ),
          );
          const settledEarly = await raceWithSleep(
            changeTx.then(() => "settled"),
            100,
          );
          release.resolve();
          assert.equal(settledEarly, undefined);
          await changeTx;
          await client.awaitChain({ chain, ...completionOptions });

          const jobs = await client.listChainJobs({ chainId: chain.id, orderDirection: "asc" });
          assert.deepEqual(
            jobs.items.map((job) => [job.typeName, job.chainPriority]),
            [
              ["first", 3],
              ["second", 3],
              ["third", 3],
            ],
          );
        },
      },
    ],
  };

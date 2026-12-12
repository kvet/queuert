import assert from "node:assert/strict";

import { assertRejects } from "@queuert/helpers/assert-rejects";
import { sleep } from "@queuert/helpers/sleep";
import { dynamicSyncAsync, syncAsync, resource, step, wait } from "@queuert/sync-async";

import { createClient } from "../../client/client.ts";
import type { StateAdapterConformanceContext } from "../../conformance.state-adapter/types.ts";
import { runInModeOf } from "../../conformance/adapters.ts";
import type { ConformanceGroup } from "../../conformance/runner.ts";
import type { Chain } from "../../entities/chain.ts";
import {
  JobBlockerLimitExceededError,
  ChainTypeMismatchError,
  JobsBlockerLimitExceededError,
} from "../../errors.ts";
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

export const blockerChainsGroup: ConformanceGroup<StateAdapterConformanceContext> = {
  name: "blocker-chains",
  cases: [
    {
      name: "handles long blocker chains",
      run: dynamicSyncAsync(function* ({ createStateAdapter, createNotifyAdapter }) {
        const stateAdapter = yield* resource(createCaseStateAdapter(createStateAdapter));
        const notifyAdapter = yield* resource(
          createCaseNotifyAdapter(createNotifyAdapter, stateAdapter),
        );
        const jobTypes = defineJobTypes({
          blocker: {
            entry: true,
            input: typed<{ value: number }>(),
            output: typed<{ done: true }>(),
            continueWith: typed<{ typeName: "blocker" }>(),
          },
          main: {
            entry: true,
            input: typed<{ start: boolean }>(),
            output: typed<{ finalResult: number }>(),
            blockers: typed<[{ typeName: "blocker" }]>(),
          },
        });

        const client = createClient({ stateAdapter, notifyAdapter, jobTypes });
        let blockerChainId: string;

        const workerRunner = yield* resource(
          createWorkerRunner({
            client,
            concurrency: 1,
            processors: createProcessors({
              client,
              jobTypes,
              processors: {
                blocker: {
                  attemptHandler: async ({ job, applyJobOutcome }) => {
                    assert.deepEqual(job.chainId, blockerChainId);

                    await stateAdapter.withTransaction((txCtx) =>
                      runInModeOf(
                        stateAdapter,
                        syncAsync(function* () {
                          if (job.input.value < 1) {
                            return yield* step(
                              applyJobOutcome({
                                ...txCtx,
                                continueWith: {
                                  typeName: "blocker",
                                  input: { value: job.input.value + 1 },
                                },
                              }),
                            );
                          }
                          return yield* step(applyJobOutcome({ ...txCtx, output: { done: true } }));
                        }),
                      ),
                    );
                  },
                },
                main: {
                  attemptHandler: async ({
                    job: {
                      input,
                      blockers: [blocker],
                    },
                    applyJobOutcome,
                  }) => {
                    await stateAdapter.withTransaction((txCtx) =>
                      applyJobOutcome({
                        ...txCtx,
                        output: {
                          finalResult: (blocker.output.done ? 1 : 0) + (input.start ? 1 : 0),
                        },
                      }),
                    );
                  },
                },
              },
            }),
          }),
        );

        const chain = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            runInModeOf(
              stateAdapter,
              syncAsync(function* () {
                const dependencyChain = yield* step(
                  client.createChain({
                    ...txCtx,
                    typeName: "blocker",
                    input: { value: 0 },
                  }),
                );
                blockerChainId = dependencyChain.id;

                const chain = yield* step(
                  client.createChain({
                    ...txCtx,
                    typeName: "main",
                    input: { start: true },
                    blockers: [dependencyChain],
                  }),
                );

                return chain;
              }),
            ),
          ),
        );

        yield* wait(workerRunner.start());
        const succeededChain = yield* wait(client.awaitChain({ chain, ...completionOptions }));

        assert.deepEqual(succeededChain.output, { finalResult: 2 });
      }),
    },
    {
      name: "handles completed blocker chains",
      run: dynamicSyncAsync(function* ({ createStateAdapter, createNotifyAdapter }) {
        const stateAdapter = yield* resource(createCaseStateAdapter(createStateAdapter));
        const notifyAdapter = yield* resource(
          createCaseNotifyAdapter(createNotifyAdapter, stateAdapter),
        );
        const jobTypes = defineJobTypes({
          blocker: {
            entry: true,
            input: typed<{ value: number }>(),
            output: typed<{ result: number }>(),
          },
          main: {
            entry: true,
            input: typed<null>(),
            output: typed<{ finalResult: number }>(),
            blockers: typed<[{ typeName: "blocker" }]>(),
          },
        });

        const client = createClient({ stateAdapter, notifyAdapter, jobTypes });
        const workerRunner = yield* resource(
          createWorkerRunner({
            client,
            concurrency: 1,
            processors: createProcessors({
              client,
              jobTypes,
              processors: {
                blocker: {
                  attemptHandler: async ({ job, applyJobOutcome }) => {
                    await stateAdapter.withTransaction((txCtx) =>
                      applyJobOutcome({ ...txCtx, output: { result: job.input.value } }),
                    );
                  },
                },
                main: {
                  attemptHandler: async ({ job, applyJobOutcome }) => {
                    const [blocker] = job.blockers;

                    await stateAdapter.withTransaction((txCtx) =>
                      applyJobOutcome({
                        ...txCtx,
                        output: {
                          finalResult: blocker.output.result,
                        },
                      }),
                    );
                  },
                },
              },
            }),
          }),
        );

        const blockerChain = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChain({
              ...txCtx,
              typeName: "blocker",
              input: { value: 1 },
            }),
          ),
        );
        const completedBlockerJob = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.applyJobOutcome({
              ...txCtx,
              job: { id: blockerChain.id, typeName: "blocker" },
              output: { result: blockerChain.input.value },
            }),
          ),
        );

        const chain = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChain({
              ...txCtx,
              typeName: "main",
              input: null,
              blockers: [blockerChain],
            }),
          ),
        );

        yield* wait(workerRunner.start());
        const succeededChain = yield* wait(client.awaitChain({ chain, ...completionOptions }));

        assert.deepEqual(succeededChain.output, {
          finalResult: completedBlockerJob.output.result,
        });
      }),
    },
    {
      name: "rejects createChain declaring more blockers than the limit",
      run: dynamicSyncAsync(function* ({ createStateAdapter, createNotifyAdapter }) {
        const stateAdapter = yield* resource(createCaseStateAdapter(createStateAdapter));
        const notifyAdapter = yield* resource(
          createCaseNotifyAdapter(createNotifyAdapter, stateAdapter),
        );
        const jobTypes = defineJobTypes({
          blocker: {
            entry: true,
            input: typed<null>(),
            output: typed<null>(),
          },
          main: {
            entry: true,
            input: typed<null>(),
            output: typed<null>(),
            blockers: typed<{ typeName: "blocker" }[]>(),
          },
        });

        const client = createClient({ stateAdapter, notifyAdapter, jobTypes });

        const blockerChain = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChain({
              ...txCtx,
              typeName: "blocker",
              input: null,
            }),
          ),
        );

        let error: unknown;
        try {
          yield* step(
            stateAdapter.withTransaction((txCtx) =>
              client.createChain({
                ...txCtx,
                typeName: "main",
                input: null,
                blockers: Array.from(
                  { length: stateAdapter.config.maxBlockersPerJob + 1 },
                  () => blockerChain,
                ),
              }),
            ),
          );
        } catch (caught) {
          error = caught;
        }
        assert.ok(error instanceof JobBlockerLimitExceededError);
        assert.equal(error.count, stateAdapter.config.maxBlockersPerJob + 1);
        assert.equal(error.limit, stateAdapter.config.maxBlockersPerJob);
        assert.equal(error.typeName, "main");

        const overLimitBlockers = Array.from(
          { length: stateAdapter.config.maxBlockersPerJob + 1 },
          () => blockerChain,
        );
        yield* step(
          assertRejects(
            () =>
              stateAdapter.withTransaction((txCtx) =>
                client.createChains({
                  ...txCtx,
                  items: [
                    { typeName: "main", input: null, blockers: overLimitBlockers },
                    { typeName: "main", input: null, blockers: [blockerChain] },
                    { typeName: "main", input: null, blockers: overLimitBlockers },
                  ],
                }),
              ),
            (error: unknown) => {
              assert.ok(error instanceof JobsBlockerLimitExceededError);
              assert.deepEqual(error.itemIndexes, [0, 2]);
              assert.deepEqual(
                error.errors.map(({ typeName, count, limit }) => [typeName, count, limit]),
                [
                  ["main", overLimitBlockers.length, stateAdapter.config.maxBlockersPerJob],
                  ["main", overLimitBlockers.length, stateAdapter.config.maxBlockersPerJob],
                ],
              );
              return true;
            },
          ),
        );
      }),
    },
    {
      name: "rejects continueWith declaring more blockers than the limit",
      run: dynamicSyncAsync(function* ({ createStateAdapter, createNotifyAdapter }) {
        const stateAdapter = yield* resource(createCaseStateAdapter(createStateAdapter));
        const notifyAdapter = yield* resource(
          createCaseNotifyAdapter(createNotifyAdapter, stateAdapter),
        );
        const jobTypes = defineJobTypes({
          blocker: {
            entry: true,
            input: typed<null>(),
            output: typed<null>(),
          },
          starter: {
            entry: true,
            input: typed<null>(),
            output: typed<null>(),
            continueWith: typed<{ typeName: "next" }>(),
          },
          next: {
            input: typed<null>(),
            output: typed<null>(),
            blockers: typed<{ typeName: "blocker" }[]>(),
          },
        });

        const client = createClient({ stateAdapter, notifyAdapter, jobTypes });

        const blockerChain = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChain({
              ...txCtx,
              typeName: "blocker",
              input: null,
            }),
          ),
        );

        const workerRunner = yield* resource(
          createWorkerRunner({
            client,
            concurrency: 1,
            processors: createProcessors({
              client,
              jobTypes,
              processors: {
                blocker: {
                  attemptHandler: async ({ applyJobOutcome }) => {
                    await stateAdapter.withTransaction((txCtx) =>
                      applyJobOutcome({ ...txCtx, output: null }),
                    );
                  },
                },
                starter: {
                  backoffConfig: { initialDelayMs: 1, multiplier: 1, maxDelayMs: 1 },
                  attemptHandler: async ({ job, applyJobOutcome }) => {
                    if (job.attempt === 1) {
                      await stateAdapter.withTransaction((txCtx) =>
                        applyJobOutcome({
                          ...txCtx,
                          continueWith: {
                            typeName: "next",
                            input: null,
                            blockers: Array.from(
                              { length: stateAdapter.config.maxBlockersPerJob + 1 },
                              () => blockerChain,
                            ),
                          },
                        }),
                      );
                      return;
                    }

                    assert.ok(typeof job?.lastAttemptError === "string");

                    assert.ok(job.lastAttemptError.includes("JobBlockerLimitExceededError"));
                    assert.ok(typeof job?.lastAttemptError === "string");
                    assert.ok(
                      job.lastAttemptError.includes(
                        `exceeding the limit of ${stateAdapter.config.maxBlockersPerJob}`,
                      ),
                    );
                    await stateAdapter.withTransaction((txCtx) =>
                      applyJobOutcome({ ...txCtx, output: null }),
                    );
                  },
                },
                next: {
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
            client.createChain({
              ...txCtx,
              typeName: "starter",
              input: null,
            }),
          ),
        );

        yield* wait(workerRunner.start());
        yield* wait(client.awaitChain({ chain, ...completionOptions }));
      }),
    },
    {
      name: "independent chains spawned during processing do not inherit context",
      run: dynamicSyncAsync(function* ({ createStateAdapter, createNotifyAdapter }) {
        const stateAdapter = yield* resource(createCaseStateAdapter(createStateAdapter));
        const notifyAdapter = yield* resource(
          createCaseNotifyAdapter(createNotifyAdapter, stateAdapter),
        );
        const jobTypes = defineJobTypes({
          inner: {
            entry: true,
            input: typed<null>(),
            output: typed<null>(),
          },
          outer: {
            entry: true,
            input: typed<null>(),
            output: typed<null>(),
          },
        });

        const client = createClient({ stateAdapter, notifyAdapter, jobTypes });
        const childChains: Chain<string, "inner", null, null>[] = [];

        const workerRunner = yield* resource(
          createWorkerRunner({
            client,
            concurrency: 1,
            processors: createProcessors({
              client,
              jobTypes,
              processors: {
                inner: {
                  attemptHandler: async ({ applyJobOutcome }) => {
                    await stateAdapter.withTransaction((txCtx) =>
                      applyJobOutcome({ ...txCtx, output: null }),
                    );
                  },
                },
                outer: {
                  attemptHandler: async ({ applyJobOutcome }) => {
                    await stateAdapter.withTransaction((txCtx) =>
                      runInModeOf(
                        stateAdapter,
                        syncAsync(function* () {
                          childChains.push(
                            yield* step(
                              client.createChain({
                                ...txCtx,
                                typeName: "inner",
                                input: null,
                              }),
                            ),
                          );
                        }),
                      ),
                    );

                    await stateAdapter.withTransaction((txCtx) =>
                      runInModeOf(
                        stateAdapter,
                        syncAsync(function* () {
                          childChains.push(
                            yield* step(
                              client.createChain({
                                ...txCtx,
                                typeName: "inner",
                                input: null,
                              }),
                            ),
                          );

                          return yield* step(applyJobOutcome({ ...txCtx, output: null }));
                        }),
                      ),
                    );
                  },
                },
              },
            }),
          }),
        );

        const chain = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChain({
              ...txCtx,
              typeName: "outer",
              input: null,
            }),
          ),
        );

        yield* wait(workerRunner.start());
        yield* wait(client.awaitChain({ chain, ...completionOptions }));

        const succeededChildChains = yield* wait(
          client.awaitChains({ chains: childChains, ...completionOptions }),
        );

        assert.equal(succeededChildChains.length, 2);
      }),
    },
    {
      name: "handles chains that are distributed across workers",
      run: dynamicSyncAsync(function* ({ createStateAdapter, createNotifyAdapter }) {
        const stateAdapter = yield* resource(createCaseStateAdapter(createStateAdapter));
        const notifyAdapter = yield* resource(
          createCaseNotifyAdapter(createNotifyAdapter, stateAdapter),
        );
        const jobTypes = defineJobTypes({
          test: {
            entry: true,
            input: typed<{ value: number }>(),
            continueWith: typed<{ typeName: "finish" }>(),
          },
          finish: {
            input: typed<{ valueNext: number }>(),
            output: typed<{ result: number }>(),
          },
        });

        const client = createClient({ stateAdapter, notifyAdapter, jobTypes });
        const workerRunner1 = yield* resource(
          createWorkerRunner({
            client,
            concurrency: 1,
            pollIntervalMs: 100,
            processors: createProcessors({
              client,
              jobTypes,
              processors: {
                test: {
                  attemptHandler: async ({ job, applyJobOutcome }) => {
                    await stateAdapter.withTransaction((txCtx) =>
                      applyJobOutcome({
                        ...txCtx,
                        continueWith: {
                          typeName: "finish",
                          input: { valueNext: job.input.value + 1 },
                        },
                      }),
                    );
                  },
                },
              },
            }),
          }),
        );
        const workerRunner2 = yield* resource(
          createWorkerRunner({
            client,
            concurrency: 1,
            pollIntervalMs: 100,
            processors: createProcessors({
              client,
              jobTypes,
              processors: {
                finish: {
                  attemptHandler: async ({ job, applyJobOutcome }) => {
                    await stateAdapter.withTransaction((txCtx) =>
                      applyJobOutcome({
                        ...txCtx,
                        output: { result: job.input.valueNext + 1 },
                      }),
                    );
                  },
                },
              },
            }),
          }),
        );

        const chain = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChain({
              ...txCtx,
              typeName: "test",
              input: { value: 1 },
            }),
          ),
        );

        yield* wait(workerRunner1.start());
        yield* wait(workerRunner2.start());
        const finishedChain = yield* wait(client.awaitChain({ chain, ...completionOptions }));

        assert.deepEqual(finishedChain.output, { result: 3 });
      }),
    },
    {
      name: "handles multiple blocker chains",
      run: dynamicSyncAsync(function* ({ createStateAdapter, createNotifyAdapter }) {
        const stateAdapter = yield* resource(createCaseStateAdapter(createStateAdapter));
        const notifyAdapter = yield* resource(
          createCaseNotifyAdapter(createNotifyAdapter, stateAdapter),
        );
        const jobTypes = defineJobTypes({
          blocker: {
            entry: true,
            input: typed<{ value: number }>(),
            output: typed<{ result: number }>(),
          },
          main: {
            entry: true,
            input: typed<null>(),
            output: typed<{ finalResult: number[] }>(),
            blockers: typed<{ typeName: "blocker" }[]>(),
          },
        });

        const client = createClient({ stateAdapter, notifyAdapter, jobTypes });
        const workerRunner = yield* resource(
          createWorkerRunner({
            client,
            concurrency: 1,
            processors: createProcessors({
              client,
              jobTypes,
              processors: {
                blocker: {
                  attemptHandler: async ({ job, applyJobOutcome }) => {
                    await stateAdapter.withTransaction((txCtx) =>
                      applyJobOutcome({ ...txCtx, output: { result: job.input.value } }),
                    );
                  },
                },
                main: {
                  attemptHandler: async ({ job, applyJobOutcome }) => {
                    await stateAdapter.withTransaction((txCtx) =>
                      applyJobOutcome({
                        ...txCtx,
                        output: {
                          finalResult: job.blockers.map((blocker) => blocker.output.result),
                        },
                      }),
                    );
                  },
                },
              },
            }),
          }),
        );

        const chain = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            runInModeOf(
              stateAdapter,
              syncAsync(function* () {
                const blockerChains = yield* step(
                  client.createChains({
                    ...txCtx,
                    items: Array.from({ length: 5 }, (_, i) => ({
                      typeName: "blocker",
                      input: { value: i + 1 },
                    })),
                  }),
                );
                return yield* step(
                  client.createChain({
                    ...txCtx,
                    typeName: "main",
                    input: null,
                    blockers: blockerChains,
                  }),
                );
              }),
            ),
          ),
        );

        yield* wait(workerRunner.start());
        const succeededChain = yield* wait(client.awaitChain({ chain, ...completionOptions }));

        assert.deepEqual(succeededChain.output, {
          finalResult: Array.from({ length: 5 }, (_, i) => i + 1),
        });
      }),
    },
    {
      name: "continueWith supports blockers",
      run: dynamicSyncAsync(function* ({ createStateAdapter, createNotifyAdapter }) {
        const stateAdapter = yield* resource(createCaseStateAdapter(createStateAdapter));
        const notifyAdapter = yield* resource(
          createCaseNotifyAdapter(createNotifyAdapter, stateAdapter),
        );
        const jobTypes = defineJobTypes({
          blocker: {
            entry: true,
            input: typed<{ value: number }>(),
            output: typed<{ result: number }>(),
          },
          first: {
            entry: true,
            input: typed<{ id: string }>(),
            continueWith: typed<{ typeName: "second" }>(),
          },
          second: {
            input: typed<{ fromFirst: string }>(),
            output: typed<{ finalResult: number }>(),
            blockers: typed<[{ typeName: "blocker" }]>(),
          },
        });

        const client = createClient({ stateAdapter, notifyAdapter, jobTypes });
        const workerRunner = yield* resource(
          createWorkerRunner({
            client,
            concurrency: 1,
            processors: createProcessors({
              client,
              jobTypes,
              processors: {
                blocker: {
                  attemptHandler: async ({ job, applyJobOutcome }) => {
                    await stateAdapter.withTransaction((txCtx) =>
                      applyJobOutcome({ ...txCtx, output: { result: job.input.value * 10 } }),
                    );
                  },
                },
                first: {
                  attemptHandler: async ({ job, applyJobOutcome }) => {
                    await stateAdapter.withTransaction((txCtx) =>
                      runInModeOf(
                        stateAdapter,
                        syncAsync(function* () {
                          const blockerChain = yield* step(
                            client.createChain({
                              ...txCtx,
                              typeName: "blocker",
                              input: { value: 5 },
                            }),
                          );
                          return yield* step(
                            applyJobOutcome({
                              ...txCtx,
                              continueWith: {
                                typeName: "second",
                                input: { fromFirst: job.input.id },
                                blockers: [blockerChain],
                              },
                            }),
                          );
                        }),
                      ),
                    );
                  },
                },
                second: {
                  attemptHandler: async ({ job, applyJobOutcome }) => {
                    const [blocker] = job.blockers;
                    await stateAdapter.withTransaction((txCtx) =>
                      applyJobOutcome({
                        ...txCtx,
                        output: { finalResult: blocker.output.result },
                      }),
                    );
                  },
                },
              },
            }),
          }),
        );

        const chain = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChain({
              ...txCtx,
              typeName: "first",
              input: { id: "test-123" },
            }),
          ),
        );

        yield* wait(workerRunner.start());
        const succeededChain = yield* wait(client.awaitChain({ chain, ...completionOptions }));

        assert.deepEqual(succeededChain.output, { finalResult: 50 });
      }),
    },
    {
      name: "continueWith accepts blockers by id and resolves them from the stored chain",
      run: dynamicSyncAsync(function* ({ createStateAdapter, createNotifyAdapter }) {
        const stateAdapter = yield* resource(createCaseStateAdapter(createStateAdapter));
        const notifyAdapter = yield* resource(
          createCaseNotifyAdapter(createNotifyAdapter, stateAdapter),
        );
        const jobTypes = defineJobTypes({
          blocker: {
            entry: true,
            input: typed<{ value: number }>(),
            output: typed<{ result: number }>(),
          },
          other: {
            entry: true,
            input: typed<{ value: number }>(),
            output: typed<{ result: number }>(),
          },
          first: {
            entry: true,
            input: typed<{ blockerId: string; otherId: string }>(),
            continueWith: typed<{ typeName: "second" }>(),
          },
          second: {
            input: typed<null>(),
            output: typed<{ sum: number }>(),
            blockers: typed<[{ typeName: "blocker" }, ...{ typeName: "blocker" | "other" }[]]>(),
          },
        });

        const client = createClient({ stateAdapter, notifyAdapter, jobTypes });
        const workerRunner = yield* resource(
          createWorkerRunner({
            client,
            concurrency: 1,
            processors: createProcessors({
              client,
              jobTypes,
              processors: {
                blocker: {
                  attemptHandler: async ({ job, applyJobOutcome }) => {
                    await stateAdapter.withTransaction((txCtx) =>
                      applyJobOutcome({ ...txCtx, output: { result: job.input.value } }),
                    );
                  },
                },
                other: {
                  attemptHandler: async ({ job, applyJobOutcome }) => {
                    await stateAdapter.withTransaction((txCtx) =>
                      applyJobOutcome({ ...txCtx, output: { result: job.input.value } }),
                    );
                  },
                },
                first: {
                  attemptHandler: async ({ job, applyJobOutcome }) => {
                    await stateAdapter.withTransaction((txCtx) =>
                      applyJobOutcome({
                        ...txCtx,
                        continueWith: {
                          typeName: "second",
                          input: null,
                          blockers: [{ id: job.input.blockerId }, { id: job.input.otherId }],
                        },
                      }),
                    );
                  },
                },
                second: {
                  attemptHandler: async ({ job, applyJobOutcome }) => {
                    await stateAdapter.withTransaction((txCtx) =>
                      applyJobOutcome({
                        ...txCtx,
                        output: {
                          sum: job.blockers.reduce(
                            (sum, blocker) => sum + blocker.output.result,
                            0,
                          ),
                        },
                      }),
                    );
                  },
                },
              },
            }),
          }),
        );

        const { blockerChain, otherChain } = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            runInModeOf(
              stateAdapter,
              syncAsync(function* () {
                const blockerChain = yield* step(
                  client.createChain({
                    ...txCtx,
                    typeName: "blocker",
                    input: { value: 1 },
                  }),
                );
                const otherChain = yield* step(
                  client.createChain({
                    ...txCtx,
                    typeName: "other",
                    input: { value: 10 },
                  }),
                );
                return { blockerChain, otherChain };
              }),
            ),
          ),
        );

        const mismatchChain = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChain({
              ...txCtx,
              typeName: "first",
              input: { blockerId: blockerChain.id, otherId: otherChain.id },
            }),
          ),
        );
        yield* step(
          assertRejects(
            () =>
              stateAdapter.withTransaction((txCtx) =>
                client.applyJobOutcome({
                  ...txCtx,
                  job: { id: mismatchChain.id, typeName: "first" },
                  continueWith: {
                    typeName: "second",
                    input: null,
                    blockers: [{ id: otherChain.id, typeName: "blocker" }],
                  },
                }),
              ),
            ChainTypeMismatchError,
          ),
        );

        const chain = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChain({
              ...txCtx,
              typeName: "first",
              input: { blockerId: blockerChain.id, otherId: otherChain.id },
            }),
          ),
        );

        yield* wait(workerRunner.start());
        const succeededChain = yield* wait(client.awaitChain({ chain, ...completionOptions }));

        assert.deepEqual(succeededChain.output, { sum: 11 });
      }),
    },
    {
      name: "accepts blockers by id and resolves them from the stored chain",
      run: dynamicSyncAsync(function* ({ createStateAdapter, createNotifyAdapter }) {
        const stateAdapter = yield* resource(createCaseStateAdapter(createStateAdapter));
        const notifyAdapter = yield* resource(
          createCaseNotifyAdapter(createNotifyAdapter, stateAdapter),
        );
        const jobTypes = defineJobTypes({
          blocker: {
            entry: true,
            input: typed<{ value: number }>(),
            output: typed<{ result: number }>(),
          },
          other: {
            entry: true,
            input: typed<{ value: number }>(),
            output: typed<{ result: number }>(),
          },
          main: {
            entry: true,
            input: typed<null>(),
            output: typed<{ sum: number }>(),
            blockers: typed<[{ typeName: "blocker" }, ...{ typeName: "blocker" | "other" }[]]>(),
          },
        });

        const client = createClient({ stateAdapter, notifyAdapter, jobTypes });
        const workerRunner = yield* resource(
          createWorkerRunner({
            client,
            concurrency: 1,
            processors: createProcessors({
              client,
              jobTypes,
              processors: {
                blocker: {
                  attemptHandler: async ({ job, applyJobOutcome }) => {
                    await stateAdapter.withTransaction((txCtx) =>
                      applyJobOutcome({ ...txCtx, output: { result: job.input.value } }),
                    );
                  },
                },
                other: {
                  attemptHandler: async ({ job, applyJobOutcome }) => {
                    await stateAdapter.withTransaction((txCtx) =>
                      applyJobOutcome({ ...txCtx, output: { result: job.input.value } }),
                    );
                  },
                },
                main: {
                  attemptHandler: async ({ job, applyJobOutcome }) => {
                    await stateAdapter.withTransaction((txCtx) =>
                      applyJobOutcome({
                        ...txCtx,
                        output: {
                          sum: job.blockers.reduce(
                            (sum, blocker) => sum + blocker.output.result,
                            0,
                          ),
                        },
                      }),
                    );
                  },
                },
              },
            }),
          }),
        );

        const { blockerChain, otherChain } = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            runInModeOf(
              stateAdapter,
              syncAsync(function* () {
                const blockerChain = yield* step(
                  client.createChain({
                    ...txCtx,
                    typeName: "blocker",
                    input: { value: 1 },
                  }),
                );
                const otherChain = yield* step(
                  client.createChain({
                    ...txCtx,
                    typeName: "other",
                    input: { value: 10 },
                  }),
                );
                return { blockerChain, otherChain };
              }),
            ),
          ),
        );

        const chain = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChain({
              ...txCtx,
              typeName: "main",
              input: null,
              blockers: [
                { id: blockerChain.id },
                { id: otherChain.id, typeName: "other" },
                blockerChain,
              ],
            }),
          ),
        );

        yield* step(
          assertRejects(
            () =>
              stateAdapter.withTransaction((txCtx) =>
                client.createChain({
                  ...txCtx,
                  typeName: "main",
                  input: null,
                  blockers: [{ id: otherChain.id, typeName: "blocker" }],
                }),
              ),
            ChainTypeMismatchError,
          ),
        );

        yield* step(
          assertRejects(
            () =>
              stateAdapter.withTransaction((txCtx) =>
                client.createChain({
                  ...txCtx,
                  typeName: "main",
                  input: null,
                  blockers: [{ ...otherChain, typeName: "blocker" as const }],
                }),
              ),
            ChainTypeMismatchError,
          ),
        );

        yield* step(
          assertRejects(
            () =>
              stateAdapter.withTransaction((txCtx) =>
                client.createChains({
                  ...txCtx,
                  items: [
                    {
                      typeName: "main",
                      input: null,
                      blockers: [{ id: otherChain.id, typeName: "blocker" }],
                    },
                    { typeName: "main", input: null, blockers: [blockerChain] },
                    {
                      typeName: "main",
                      input: null,
                      blockers: [blockerChain, { id: blockerChain.id, typeName: "other" }],
                    },
                  ],
                }),
              ),
            {
              name: "ChainsTypeMismatchError",
              chainIds: [otherChain.id, blockerChain.id],
              expectedTypeNames: ["blocker", "other"],
              actualTypeNames: ["other", "blocker"],
            },
          ),
        );

        yield* wait(workerRunner.start());
        const succeededChain = yield* wait(client.awaitChain({ chain, ...completionOptions }));

        assert.deepEqual(succeededChain.output, { sum: 12 });
      }),
    },
    {
      name: "batch-creates multiple blocker chains",
      run: dynamicSyncAsync(function* ({ createStateAdapter, createNotifyAdapter }) {
        const stateAdapter = yield* resource(createCaseStateAdapter(createStateAdapter));
        const notifyAdapter = yield* resource(
          createCaseNotifyAdapter(createNotifyAdapter, stateAdapter),
        );
        const jobTypes = defineJobTypes({
          blocker: {
            entry: true,
            input: typed<{ value: number }>(),
            output: typed<{ result: number }>(),
          },
          main: {
            entry: true,
            input: typed<null>(),
            output: typed<{ finalResult: number[] }>(),
            blockers: typed<[{ typeName: "blocker" }, ...{ typeName: "blocker" }[]]>(),
          },
        });

        const client = createClient({ stateAdapter, notifyAdapter, jobTypes });
        const workerRunner = yield* resource(
          createWorkerRunner({
            client,
            concurrency: 1,
            processors: createProcessors({
              client,
              jobTypes,
              processors: {
                blocker: {
                  attemptHandler: async ({ job, applyJobOutcome }) => {
                    await stateAdapter.withTransaction((txCtx) =>
                      applyJobOutcome({ ...txCtx, output: { result: job.input.value } }),
                    );
                  },
                },
                main: {
                  attemptHandler: async ({ job, applyJobOutcome }) => {
                    await stateAdapter.withTransaction((txCtx) =>
                      applyJobOutcome({
                        ...txCtx,
                        output: {
                          finalResult: job.blockers.map((blocker) => blocker.output.result),
                        },
                      }),
                    );
                  },
                },
              },
            }),
          }),
        );

        const chain = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            runInModeOf(
              stateAdapter,
              syncAsync(function* () {
                const blockerChains = yield* step(
                  client.createChains({
                    ...txCtx,
                    items: [
                      {
                        typeName: "blocker",
                        input: { value: 1 },
                      },
                      {
                        typeName: "blocker",
                        input: { value: 2 },
                      },
                      {
                        typeName: "blocker",
                        input: { value: 3 },
                      },
                      {
                        typeName: "blocker",
                        input: { value: 4 },
                      },
                      {
                        typeName: "blocker",
                        input: { value: 5 },
                      },
                    ],
                  }),
                );
                return yield* step(
                  client.createChain({
                    ...txCtx,
                    typeName: "main",
                    input: null,
                    blockers: blockerChains,
                  }),
                );
              }),
            ),
          ),
        );

        yield* wait(workerRunner.start());
        const succeededChain = yield* wait(client.awaitChain({ chain, ...completionOptions }));

        assert.deepEqual(succeededChain.output, {
          finalResult: Array.from({ length: 5 }, (_, i) => i + 1),
        });
      }),
    },
    {
      name: "batch-creates chains with shared blocker",
      run: dynamicSyncAsync(function* ({ createStateAdapter, createNotifyAdapter }) {
        const stateAdapter = yield* resource(createCaseStateAdapter(createStateAdapter));
        const notifyAdapter = yield* resource(
          createCaseNotifyAdapter(createNotifyAdapter, stateAdapter),
        );
        const jobTypes = defineJobTypes({
          blocker: {
            entry: true,
            input: typed<{ value: number }>(),
            output: typed<{ result: number }>(),
          },
          main: {
            entry: true,
            input: typed<{ label: string }>(),
            output: typed<{ finalResult: number }>(),
            blockers: typed<[{ typeName: "blocker" }]>(),
          },
        });

        const client = createClient({ stateAdapter, notifyAdapter, jobTypes });
        const workerRunner = yield* resource(
          createWorkerRunner({
            client,
            concurrency: 2,
            processors: createProcessors({
              client,
              jobTypes,
              processors: {
                blocker: {
                  attemptHandler: async ({ job, applyJobOutcome }) => {
                    await stateAdapter.withTransaction((txCtx) =>
                      applyJobOutcome({ ...txCtx, output: { result: job.input.value } }),
                    );
                  },
                },
                main: {
                  attemptHandler: async ({ job, applyJobOutcome }) => {
                    await stateAdapter.withTransaction((txCtx) =>
                      applyJobOutcome({
                        ...txCtx,
                        output: {
                          finalResult: job.blockers[0].output.result,
                        },
                      }),
                    );
                  },
                },
              },
            }),
          }),
        );

        const blocker = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChain({
              ...txCtx,
              typeName: "blocker",
              input: { value: 99 },
            }),
          ),
        );

        const [mainA, mainB] = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChains({
              ...txCtx,
              items: [
                { typeName: "main", input: { label: "A" }, blockers: [blocker] },
                { typeName: "main", input: { label: "B" }, blockers: [blocker] },
              ],
            }),
          ),
        );

        assert.equal(mainA.status, "blocked");
        assert.equal(mainB.status, "blocked");

        const jobA = yield* step(client.getJob({ id: mainA.id }));
        const jobB = yield* step(client.getJob({ id: mainB.id }));
        assert.equal(jobA!.status, "blocked");
        assert.equal(jobB!.status, "blocked");

        yield* wait(workerRunner.start());
        const [resultA, resultB] = yield* wait(
          Promise.all([
            client.awaitChain({ chain: mainA, ...completionOptions }),
            client.awaitChain({ chain: mainB, ...completionOptions }),
          ]),
        );

        assert.deepEqual(resultA.output, { finalResult: 99 });
        assert.deepEqual(resultB.output, { finalResult: 99 });
      }),
    },
    {
      name: "handles duplicate blocker chain ids without breaking unblock",
      run: dynamicSyncAsync(function* ({ createStateAdapter, createNotifyAdapter }) {
        const stateAdapter = yield* resource(createCaseStateAdapter(createStateAdapter));
        const notifyAdapter = yield* resource(
          createCaseNotifyAdapter(createNotifyAdapter, stateAdapter),
        );
        const jobTypes = defineJobTypes({
          blocker: {
            entry: true,
            input: typed<null>(),
            output: typed<null>(),
          },
          main: {
            entry: true,
            input: typed<null>(),
            output: typed<{ done: true }>(),
            blockers: typed<{ typeName: "blocker" }[]>(),
          },
        });

        const client = createClient({ stateAdapter, notifyAdapter, jobTypes });

        const workerRunner = yield* resource(
          createWorkerRunner({
            client,
            concurrency: 2,
            processors: createProcessors({
              client,
              jobTypes,
              processors: {
                blocker: {
                  attemptHandler: async ({ applyJobOutcome }) => {
                    await stateAdapter.withTransaction((txCtx) =>
                      applyJobOutcome({ ...txCtx, output: null }),
                    );
                  },
                },
                main: {
                  attemptHandler: async ({ applyJobOutcome }) => {
                    await stateAdapter.withTransaction((txCtx) =>
                      applyJobOutcome({ ...txCtx, output: { done: true as const } }),
                    );
                  },
                },
              },
            }),
          }),
        );

        const blockerChain = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChain({
              ...txCtx,
              typeName: "blocker",
              input: null,
            }),
          ),
        );

        const mainChain = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChain({
              ...txCtx,
              typeName: "main",
              input: null,
              blockers: [blockerChain, blockerChain, blockerChain],
            }),
          ),
        );

        const mainJob = yield* step(client.getJob({ id: mainChain.id }));
        assert.notEqual(mainJob, undefined);
        assert.equal(mainJob!.status, "blocked");

        yield* wait(workerRunner.start());
        const result = yield* wait(client.awaitChain({ chain: mainChain, ...completionOptions }));
        assert.deepEqual(result.output, { done: true });
      }),
    },
    {
      name: "batch-creates chains that repeat blocker ids in different positions",
      run: dynamicSyncAsync(function* ({ createStateAdapter, createNotifyAdapter }) {
        const stateAdapter = yield* resource(createCaseStateAdapter(createStateAdapter));
        const notifyAdapter = yield* resource(
          createCaseNotifyAdapter(createNotifyAdapter, stateAdapter),
        );
        const jobTypes = defineJobTypes({
          blocker: {
            entry: true,
            input: typed<{ value: number }>(),
            output: typed<{ result: number }>(),
          },
          main: {
            entry: true,
            input: typed<null>(),
            output: typed<{ results: number[] }>(),
            blockers: typed<{ typeName: "blocker" }[]>(),
          },
        });

        const client = createClient({ stateAdapter, notifyAdapter, jobTypes });

        const workerRunner = yield* resource(
          createWorkerRunner({
            client,
            concurrency: 2,
            processors: createProcessors({
              client,
              jobTypes,
              processors: {
                blocker: {
                  attemptHandler: async ({ job, applyJobOutcome }) => {
                    await stateAdapter.withTransaction((txCtx) =>
                      applyJobOutcome({ ...txCtx, output: { result: job.input.value } }),
                    );
                  },
                },
                main: {
                  attemptHandler: async ({ job, applyJobOutcome }) => {
                    await stateAdapter.withTransaction((txCtx) =>
                      applyJobOutcome({
                        ...txCtx,
                        output: { results: job.blockers.map((blocker) => blocker.output.result) },
                      }),
                    );
                  },
                },
              },
            }),
          }),
        );

        const [first, second] = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChains({
              ...txCtx,
              items: [
                { typeName: "blocker", input: { value: 1 } },
                { typeName: "blocker", input: { value: 2 } },
              ],
            }),
          ),
        );

        const [mainA, mainB] = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChains({
              ...txCtx,
              items: [
                { typeName: "main", input: null, blockers: [first, second] },
                { typeName: "main", input: null, blockers: [second, first, second] },
              ],
            }),
          ),
        );

        assert.equal((yield* step(client.getJob({ id: mainA.id })))!.status, "blocked");
        assert.equal((yield* step(client.getJob({ id: mainB.id })))!.status, "blocked");

        yield* wait(workerRunner.start());
        const [resultA, resultB] = yield* wait(
          Promise.all([
            client.awaitChain({ chain: mainA, ...completionOptions }),
            client.awaitChain({ chain: mainB, ...completionOptions }),
          ]),
        );
        assert.deepEqual(resultA.output, { results: [1, 2] });
        assert.deepEqual(resultB.output, { results: [2, 1, 2] });
      }),
    },
    {
      name: "raises scheduledAt to unblock time so blocked-since-creation jobs don't jump the queue",
      run: dynamicSyncAsync(function* ({ createStateAdapter, createNotifyAdapter }) {
        const stateAdapter = yield* resource(createCaseStateAdapter(createStateAdapter));
        const notifyAdapter = yield* resource(
          createCaseNotifyAdapter(createNotifyAdapter, stateAdapter),
        );
        const jobTypes = defineJobTypes({
          blocker: {
            entry: true,
            input: typed<null>(),
            output: typed<null>(),
          },
          main: {
            entry: true,
            input: typed<null>(),
            output: typed<null>(),
            blockers: typed<[{ typeName: "blocker" }]>(),
          },
        });

        const client = createClient({ stateAdapter, notifyAdapter, jobTypes });

        const blockerHeld = Promise.withResolvers<void>();
        const releaseBlocker = Promise.withResolvers<void>();

        const mainChain = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            runInModeOf(
              stateAdapter,
              syncAsync(function* () {
                const blockerChain = yield* step(
                  client.createChain({
                    ...txCtx,
                    typeName: "blocker",
                    input: null,
                  }),
                );
                return yield* step(
                  client.createChain({
                    ...txCtx,
                    typeName: "main",
                    input: null,
                    blockers: [blockerChain],
                  }),
                );
              }),
            ),
          ),
        );

        const mainAtCreation = yield* step(client.getJob({ id: mainChain.id }));
        assert.notEqual(mainAtCreation, undefined);
        const creationScheduledAt = mainAtCreation!.scheduledAt.getTime();

        const workerRunner = yield* resource(
          createWorkerRunner({
            client,
            concurrency: 1,
            processors: createProcessors({
              client,
              jobTypes,
              processors: {
                blocker: {
                  attemptHandler: async ({ applyJobOutcome }) => {
                    blockerHeld.resolve();
                    await releaseBlocker.promise;
                    await stateAdapter.withTransaction((txCtx) =>
                      applyJobOutcome({ ...txCtx, output: null }),
                    );
                  },
                },
                main: {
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

        yield* wait(workerRunner.start());
        yield* wait(blockerHeld.promise);
        yield* wait(sleep(10));
        releaseBlocker.resolve();
        yield* wait(client.awaitChain({ chain: mainChain, ...completionOptions }));

        const unblockedMain = yield* step(client.getJob({ id: mainChain.id }));
        assert.notEqual(unblockedMain, undefined);
        assert.ok(unblockedMain!.scheduledAt.getTime() > creationScheduledAt);
      }),
    },
  ],
};

export const blockerChainsConcurrentTransactionsGroup: ConformanceGroup<StateAdapterConformanceContext> =
  {
    name: "blocker-chains",
    cases: [
      {
        name: "unblocks all jobs when multiple shared blocker chains complete concurrently",
        run: async ({ createStateAdapter, createNotifyAdapter }) => {
          await using stateAdapter = await createCaseStateAdapter(createStateAdapter);
          await using notifyAdapter = await createCaseNotifyAdapter(
            createNotifyAdapter,
            stateAdapter,
          );
          const blockerCount = 5;
          const mainCount = 5;

          const jobTypes = defineJobTypes({
            blocker: {
              entry: true,
              input: typed<null>(),
              output: typed<null>(),
            },
            main: {
              entry: true,
              input: typed<{ index: number }>(),
              output: typed<{ result: number }>(),
              blockers: typed<{ typeName: "blocker" }[]>(),
            },
          });

          const client = createClient({ stateAdapter, notifyAdapter, jobTypes });

          let readyBlockers = 0;
          const allBlockersReady = Promise.withResolvers<void>();
          const releaseBlockers = Promise.withResolvers<void>();

          await using workerRunner = createWorkerRunner({
            client,
            concurrency: blockerCount + mainCount,
            processors: createProcessors({
              client,
              jobTypes,
              processors: {
                blocker: {
                  attemptHandler: async ({ applyJobOutcome }) => {
                    await stateAdapter.withTransaction((txCtx) =>
                      runInModeOf(
                        stateAdapter,
                        syncAsync(function* () {
                          readyBlockers++;
                          if (readyBlockers === blockerCount) allBlockersReady.resolve();
                          yield* step(releaseBlockers.promise);
                          return applyJobOutcome({ ...txCtx, output: null });
                        }),
                      ),
                    );
                  },
                },
                main: {
                  attemptHandler: async ({ job, applyJobOutcome }) => {
                    await stateAdapter.withTransaction((txCtx) =>
                      applyJobOutcome({ ...txCtx, output: { result: job.input.index } }),
                    );
                  },
                },
              },
            }),
          });

          const blockerChains = await stateAdapter.withTransaction((txCtx) =>
            client.createChains({
              ...txCtx,
              items: Array.from({ length: blockerCount }, () => ({
                typeName: "blocker",
                input: null,
              })),
            }),
          );

          const mainChains = await stateAdapter.withTransaction((txCtx) =>
            client.createChains({
              ...txCtx,
              items: Array.from({ length: mainCount }, (_, i) => ({
                typeName: "main",
                input: { index: i },
                blockers: blockerChains,
              })),
            }),
          );

          for (const chain of mainChains) {
            const job = await client.getJob({ id: chain.id });
            assert.notEqual(job, undefined);
            assert.equal(job!.status, "blocked");
          }

          await workerRunner.start();
          await allBlockersReady.promise;
          releaseBlockers.resolve();

          const results = await client.awaitChains({ chains: mainChains, ...completionOptions });

          for (let i = 0; i < results.length; i++) {
            assert.deepEqual(results[i].output, { result: i });
          }
        },
      },
    ],
  };

export const blockerChainsNotifyConcurrentTransactionsGroup: ConformanceGroup<StateAdapterConformanceContext> =
  {
    name: "blocker-chains",
    cases: [
      {
        name: "starts a pending blocker job once the transaction attaching a dependent to it commits",
        run: async ({ createStateAdapter, createNotifyAdapter }) => {
          await using stateAdapter = await createCaseStateAdapter(createStateAdapter);
          await using notifyAdapter = await createCaseNotifyAdapter(
            createNotifyAdapter,
            stateAdapter,
          );

          const jobTypes = defineJobTypes({
            blocker: {
              entry: true,
              input: typed<null>(),
              output: typed<null>(),
            },
            main: {
              entry: true,
              input: typed<null>(),
              output: typed<null>(),
              blockers: typed<[{ typeName: "blocker" }]>(),
            },
          });

          const workerIdle = Promise.withResolvers<void>();
          const client = createClient({
            stateAdapter: {
              ...stateAdapter,
              getStartAttemptDelayMs: async (params) => {
                const delayMs = await stateAdapter.getStartAttemptDelayMs(params);
                workerIdle.resolve();
                return delayMs;
              },
            },
            notifyAdapter,
            jobTypes,
          });

          await using workerRunner = createWorkerRunner({
            client,
            concurrency: 1,
            pollIntervalMs: 60_000,
            processors: createProcessors({
              client,
              jobTypes,
              processors: {
                blocker: {
                  attemptHandler: async ({ applyJobOutcome }) => {
                    await stateAdapter.withTransaction((txCtx) =>
                      applyJobOutcome({ ...txCtx, output: null }),
                    );
                  },
                },
                main: {
                  attemptHandler: async ({ applyJobOutcome }) => {
                    await stateAdapter.withTransaction((txCtx) =>
                      applyJobOutcome({ ...txCtx, output: null }),
                    );
                  },
                },
              },
            }),
          });

          const blockerChain = await stateAdapter.withTransaction((txCtx) =>
            client.createChain({ ...txCtx, typeName: "blocker", input: null }),
          );

          const attached = Promise.withResolvers<void>();
          const release = Promise.withResolvers<void>();
          const mainChainPromise = stateAdapter.withTransaction(async (txCtx) => {
            const chain = await client.createChain({
              ...txCtx,
              typeName: "main",
              input: null,
              blockers: [blockerChain],
            });
            attached.resolve();
            await release.promise;
            return chain;
          });

          await attached.promise;
          await workerRunner.start();
          await workerIdle.promise;
          release.resolve();
          const mainChain = await mainChainPromise;

          await client.awaitChain({ chain: blockerChain, ...completionOptions });
          await client.awaitChain({ chain: mainChain, ...completionOptions });
        },
      },
      {
        name: "starts a pending blocker job once the transaction attaching a dependent to it rolls back",
        run: async ({ createStateAdapter, createNotifyAdapter }) => {
          await using stateAdapter = await createCaseStateAdapter(createStateAdapter);
          await using notifyAdapter = await createCaseNotifyAdapter(
            createNotifyAdapter,
            stateAdapter,
          );

          const jobTypes = defineJobTypes({
            blocker: {
              entry: true,
              input: typed<null>(),
              output: typed<null>(),
            },
            main: {
              entry: true,
              input: typed<null>(),
              output: typed<null>(),
              blockers: typed<[{ typeName: "blocker" }]>(),
            },
          });

          const workerIdle = Promise.withResolvers<void>();
          const client = createClient({
            stateAdapter: {
              ...stateAdapter,
              getStartAttemptDelayMs: async (params) => {
                const delayMs = await stateAdapter.getStartAttemptDelayMs(params);
                workerIdle.resolve();
                return delayMs;
              },
            },
            notifyAdapter,
            jobTypes,
          });

          await using workerRunner = createWorkerRunner({
            client,
            concurrency: 1,
            pollIntervalMs: 60_000,
            processors: createProcessors({
              client,
              jobTypes,
              processors: {
                blocker: {
                  attemptHandler: async ({ applyJobOutcome }) => {
                    await stateAdapter.withTransaction((txCtx) =>
                      applyJobOutcome({ ...txCtx, output: null }),
                    );
                  },
                },
                main: {
                  attemptHandler: async ({ applyJobOutcome }) => {
                    await stateAdapter.withTransaction((txCtx) =>
                      applyJobOutcome({ ...txCtx, output: null }),
                    );
                  },
                },
              },
            }),
          });

          const blockerChain = await stateAdapter.withTransaction((txCtx) =>
            client.createChain({ ...txCtx, typeName: "blocker", input: null }),
          );

          const attached = Promise.withResolvers<void>();
          const release = Promise.withResolvers<void>();
          const rolledBack = assertRejects(
            async () =>
              stateAdapter.withTransaction(async (txCtx) => {
                await client.createChain({
                  ...txCtx,
                  typeName: "main",
                  input: null,
                  blockers: [blockerChain],
                });
                attached.resolve();
                await release.promise;
                throw new Error("rollback");
              }),
            Error,
          );

          await attached.promise;
          await workerRunner.start();
          await workerIdle.promise;
          release.resolve();
          await rolledBack;

          await client.awaitChain({ chain: blockerChain, ...completionOptions });
        },
      },
      {
        name: "starts a pending blocker job once the attempt continuing with a dependent on it commits",
        run: async ({ createStateAdapter, createNotifyAdapter }) => {
          await using stateAdapter = await createCaseStateAdapter(createStateAdapter);
          await using notifyAdapter = await createCaseNotifyAdapter(
            createNotifyAdapter,
            stateAdapter,
          );

          const jobTypes = defineJobTypes({
            blocker: {
              entry: true,
              input: typed<null>(),
              output: typed<null>(),
            },
            first: {
              entry: true,
              input: typed<null>(),
              continueWith: typed<{ typeName: "main" }>(),
            },
            main: {
              input: typed<null>(),
              output: typed<null>(),
              blockers: typed<[{ typeName: "blocker" }]>(),
            },
          });

          const client = createClient({ stateAdapter, notifyAdapter, jobTypes });
          const blockerChain = await stateAdapter.withTransaction((txCtx) =>
            client.createChain({ ...txCtx, typeName: "blocker", input: null }),
          );

          const attached = Promise.withResolvers<void>();
          const release = Promise.withResolvers<void>();
          await using continuingWorkerRunner = createWorkerRunner({
            client,
            concurrency: 1,
            processors: createProcessors({
              client,
              jobTypes,
              processors: {
                first: {
                  attemptHandler: async ({ applyJobOutcome }) => {
                    await stateAdapter.withTransaction(async (txCtx) => {
                      await applyJobOutcome({
                        ...txCtx,
                        continueWith: { typeName: "main", input: null, blockers: [blockerChain] },
                      });
                      attached.resolve();
                      await release.promise;
                    });
                  },
                },
              },
            }),
          });

          const blockerWorkerIdle = Promise.withResolvers<void>();
          const blockerClient = createClient({
            stateAdapter: {
              ...stateAdapter,
              getStartAttemptDelayMs: async (params) => {
                const delayMs = await stateAdapter.getStartAttemptDelayMs(params);
                blockerWorkerIdle.resolve();
                return delayMs;
              },
            },
            notifyAdapter,
            jobTypes,
          });
          await using blockerWorkerRunner = createWorkerRunner({
            client: blockerClient,
            concurrency: 1,
            pollIntervalMs: 60_000,
            processors: createProcessors({
              client: blockerClient,
              jobTypes,
              processors: {
                blocker: {
                  attemptHandler: async ({ applyJobOutcome }) => {
                    await stateAdapter.withTransaction((txCtx) =>
                      applyJobOutcome({ ...txCtx, output: null }),
                    );
                  },
                },
              },
            }),
          });

          await stateAdapter.withTransaction((txCtx) =>
            client.createChain({ ...txCtx, typeName: "first", input: null }),
          );
          await continuingWorkerRunner.start();
          await attached.promise;
          await blockerWorkerRunner.start();
          await blockerWorkerIdle.promise;
          release.resolve();

          await client.awaitChain({ chain: blockerChain, ...completionOptions });
        },
      },
      {
        name: "starts a pending blocker job once the attempt continuing with a dependent on it rolls back",
        run: async ({ createStateAdapter, createNotifyAdapter }) => {
          await using stateAdapter = await createCaseStateAdapter(createStateAdapter);
          await using notifyAdapter = await createCaseNotifyAdapter(
            createNotifyAdapter,
            stateAdapter,
          );

          const jobTypes = defineJobTypes({
            blocker: {
              entry: true,
              input: typed<null>(),
              output: typed<null>(),
            },
            first: {
              entry: true,
              input: typed<null>(),
              continueWith: typed<{ typeName: "main" }>(),
            },
            main: {
              input: typed<null>(),
              output: typed<null>(),
              blockers: typed<[{ typeName: "blocker" }]>(),
            },
          });

          const client = createClient({ stateAdapter, notifyAdapter, jobTypes });
          const blockerChain = await stateAdapter.withTransaction((txCtx) =>
            client.createChain({ ...txCtx, typeName: "blocker", input: null }),
          );

          const attached = Promise.withResolvers<void>();
          const release = Promise.withResolvers<void>();
          await using continuingWorkerRunner = createWorkerRunner({
            client,
            concurrency: 1,
            processors: createProcessors({
              client,
              jobTypes,
              processors: {
                first: {
                  attemptHandler: async ({ applyJobOutcome }) => {
                    await stateAdapter.withTransaction(async (txCtx) => {
                      await applyJobOutcome({
                        ...txCtx,
                        continueWith: { typeName: "main", input: null, blockers: [blockerChain] },
                      });
                      attached.resolve();
                      await release.promise;
                      throw new Error("rollback");
                    });
                  },
                },
              },
            }),
          });

          const blockerWorkerIdle = Promise.withResolvers<void>();
          const blockerClient = createClient({
            stateAdapter: {
              ...stateAdapter,
              getStartAttemptDelayMs: async (params) => {
                const delayMs = await stateAdapter.getStartAttemptDelayMs(params);
                blockerWorkerIdle.resolve();
                return delayMs;
              },
            },
            notifyAdapter,
            jobTypes,
          });
          await using blockerWorkerRunner = createWorkerRunner({
            client: blockerClient,
            concurrency: 1,
            pollIntervalMs: 60_000,
            processors: createProcessors({
              client: blockerClient,
              jobTypes,
              processors: {
                blocker: {
                  attemptHandler: async ({ applyJobOutcome }) => {
                    await stateAdapter.withTransaction((txCtx) =>
                      applyJobOutcome({ ...txCtx, output: null }),
                    );
                  },
                },
              },
            }),
          });

          await stateAdapter.withTransaction((txCtx) =>
            client.createChain({ ...txCtx, typeName: "first", input: null }),
          );
          await continuingWorkerRunner.start();
          await attached.promise;
          await blockerWorkerRunner.start();
          await blockerWorkerIdle.promise;
          release.resolve();

          await client.awaitChain({ chain: blockerChain, ...completionOptions });
        },
      },
    ],
  };

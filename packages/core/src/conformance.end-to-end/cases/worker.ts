import assert from "node:assert/strict";

import { assertRejects } from "@queuert/helpers/assert-rejects";
import { sleep } from "@queuert/helpers/sleep";
import { dynamicSyncAsync, syncAsync, resource, step, wait } from "@queuert/sync-async";

import type { AttemptMiddleware } from "../../attempt-middleware/attempt-middleware.ts";
import { createClient } from "../../client/client.ts";
import type { StateAdapterConformanceContext } from "../../conformance.state-adapter/types.ts";
import { runInModeOf } from "../../conformance/adapters.ts";
import { retryUntilPasses } from "../../conformance/retry-until-passes.ts";
import type { ConformanceGroup } from "../../conformance/runner.ts";
import type { Chain } from "../../entities/chain.ts";
import { JobAlreadyCompletedError, JobTakenByAnotherWorkerError } from "../../errors.ts";
import { createProcessors } from "../../job-type-processors/create-job-type-processors.ts";
import {
  omitProcessors,
  pickProcessors,
} from "../../job-type-processors/pick-job-type-processors.ts";
import { defineJobTypes } from "../../job-types/define-job-types.ts";
import type { StateAdapter } from "../../state-adapter/state-adapter.ts";
import { typed } from "../../typed.ts";
import { createWorkerRunner } from "../../worker/worker-runner.ts";
import { createCaseNotifyAdapter } from "../support/create-case-notify-adapter.ts";
import { createCaseStateAdapter } from "../support/create-case-state-adapter.ts";
import { createSpyStateAdapter } from "../support/spy-state-adapter.ts";
import type { EndToEndTxContext } from "../types.ts";

const completionOptions = {
  pollIntervalMs: 100,
  timeoutMs: 5000,
};

export const workerGroup: ConformanceGroup<StateAdapterConformanceContext> = {
  name: "worker",
  cases: [
    {
      name: "picks up job that was added while it was offline",
      run: dynamicSyncAsync(function* ({ createStateAdapter, createNotifyAdapter }) {
        const stateAdapter = yield* resource(createCaseStateAdapter(createStateAdapter));
        const notifyAdapter = yield* resource(
          createCaseNotifyAdapter(createNotifyAdapter, stateAdapter),
        );
        const jobTypes = defineJobTypes({
          test: {
            entry: true,
            input: typed<{ test: boolean }>(),
            output: typed<{ result: boolean }>(),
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
                test: {
                  attemptHandler: async ({ job, applyJobOutcome }) => {
                    await stateAdapter.withTransaction((txCtx) =>
                      applyJobOutcome({ ...txCtx, output: { result: job.input.test } }),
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
              input: { test: true },
            }),
          ),
        );

        yield* wait(workerRunner.start());
        const completedChain = yield* wait(client.awaitChain({ chain, ...completionOptions }));
        assert.deepEqual(completedChain.output, { result: true });
      }),
    },
    {
      name: "processes multiple job types with proper gauge attribution",
      run: dynamicSyncAsync(function* ({ createStateAdapter, createNotifyAdapter }) {
        const stateAdapter = yield* resource(createCaseStateAdapter(createStateAdapter));
        const notifyAdapter = yield* resource(
          createCaseNotifyAdapter(createNotifyAdapter, stateAdapter),
        );
        const processedTypes: string[] = [];

        const jobTypes = defineJobTypes({
          email: {
            entry: true,
            input: typed<{ to: string }>(),
            output: typed<{ sent: boolean }>(),
          },
          sms: {
            entry: true,
            input: typed<{ phone: string }>(),
            output: typed<{ sent: boolean }>(),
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
                email: {
                  attemptHandler: async ({ applyJobOutcome }) => {
                    processedTypes.push("email");
                    await stateAdapter.withTransaction((txCtx) =>
                      applyJobOutcome({ ...txCtx, output: { sent: true } }),
                    );
                  },
                },
                sms: {
                  attemptHandler: async ({ applyJobOutcome }) => {
                    processedTypes.push("sms");
                    await stateAdapter.withTransaction((txCtx) =>
                      applyJobOutcome({ ...txCtx, output: { sent: true } }),
                    );
                  },
                },
              },
            }),
          }),
        );

        const emailChain = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChain({
              ...txCtx,
              typeName: "email",
              input: { to: "test@example.com" },
            }),
          ),
        );
        const smsChain = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChain({
              ...txCtx,
              typeName: "sms",
              input: { phone: "+1234567890" },
            }),
          ),
        );

        yield* wait(workerRunner.start());
        yield* wait(
          Promise.all([
            client.awaitChain({ chain: emailChain, ...completionOptions }),
            client.awaitChain({ chain: smsChain, ...completionOptions }),
          ]),
        );

        assert.ok(processedTypes.includes("email"));
        assert.ok(processedTypes.includes("sms"));
        assert.equal(processedTypes.length, 2);
      }),
    },
    {
      name: "splits registries across workers with pickProcessors and omitProcessors",
      run: dynamicSyncAsync(function* ({ createStateAdapter, createNotifyAdapter }) {
        const stateAdapter = yield* resource(createCaseStateAdapter(createStateAdapter));
        const notifyAdapter = yield* resource(
          createCaseNotifyAdapter(createNotifyAdapter, stateAdapter),
        );
        const processed: string[] = [];

        const imageJobTypes = defineJobTypes({
          "images.resize": {
            entry: true,
            input: typed<null>(),
            output: typed<null>(),
          },
          "images.notify": {
            entry: true,
            input: typed<null>(),
            output: typed<null>(),
          },
        });
        const billingJobTypes = defineJobTypes({
          "billing.charge": {
            entry: true,
            input: typed<null>(),
            output: typed<null>(),
          },
        });

        const client = createClient({
          stateAdapter,
          notifyAdapter,
          jobTypes: [imageJobTypes, billingJobTypes],
        });

        const traceMiddleware: AttemptMiddleware<any, { trace: string }> = {
          wrapHandler: async ({ next }) => next({ trace: "trace-1" }),
        };
        const imageProcessors = createProcessors({
          client,
          jobTypes: imageJobTypes,
          attemptMiddleware: [traceMiddleware],
          processors: {
            "images.resize": {
              attemptHandler: async ({ job, trace, applyJobOutcome }) => {
                processed.push(`${job.typeName}:${trace}`);
                await stateAdapter.withTransaction((txCtx) =>
                  applyJobOutcome({ ...txCtx, output: null }),
                );
              },
            },
            "images.notify": {
              attemptHandler: async ({ job, trace, applyJobOutcome }) => {
                processed.push(`${job.typeName}:${trace}`);
                await stateAdapter.withTransaction((txCtx) =>
                  applyJobOutcome({ ...txCtx, output: null }),
                );
              },
            },
          },
        });
        const billingProcessors = createProcessors({
          client,
          jobTypes: billingJobTypes,
          processors: {
            "billing.charge": {
              attemptHandler: async ({ job, applyJobOutcome }) => {
                processed.push(job.typeName);
                await stateAdapter.withTransaction((txCtx) =>
                  applyJobOutcome({ ...txCtx, output: null }),
                );
              },
            },
          },
        });

        const dedicatedWorkerRunner = yield* resource(
          createWorkerRunner({
            client,
            processors: [
              pickProcessors(imageProcessors, ["images.resize"]),
              pickProcessors(billingProcessors, ["billing.charge"]),
            ],
          }),
        );
        const restWorkerRunner = yield* resource(
          createWorkerRunner({
            client,
            processors: omitProcessors(imageProcessors, ["images.resize"]),
          }),
        );

        const [resizeChain, chargeChain, notifyChain] = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            runInModeOf(
              stateAdapter,
              syncAsync(function* () {
                const resize = yield* step(
                  client.createChain({
                    ...txCtx,
                    typeName: "images.resize",
                    input: null,
                  }),
                );
                const charge = yield* step(
                  client.createChain({
                    ...txCtx,
                    typeName: "billing.charge",
                    input: null,
                  }),
                );
                const notify = yield* step(
                  client.createChain({
                    ...txCtx,
                    typeName: "images.notify",
                    input: null,
                  }),
                );
                return [resize, charge, notify] as const;
              }),
            ),
          ),
        );

        yield* wait(restWorkerRunner.start());
        yield* wait(client.awaitChain({ chain: notifyChain, ...completionOptions }));
        yield* wait(restWorkerRunner.close());
        assert.deepEqual(processed, ["images.notify:trace-1"]);
        assert.equal((yield* step(client.getChain({ id: resizeChain.id })))?.status, "pending");
        assert.equal((yield* step(client.getChain({ id: chargeChain.id })))?.status, "pending");

        yield* wait(dedicatedWorkerRunner.start());
        yield* wait(
          Promise.all([
            client.awaitChain({ chain: resizeChain, ...completionOptions }),
            client.awaitChain({ chain: chargeChain, ...completionOptions }),
          ]),
        );
        yield* wait(dedicatedWorkerRunner.close());
        assert.deepEqual(processed.toSorted(), [
          "billing.charge",
          "images.notify:trace-1",
          "images.resize:trace-1",
        ]);
      }),
    },
    {
      name: "picks up job that is added while it is online",
      run: dynamicSyncAsync(function* ({ createStateAdapter, createNotifyAdapter }) {
        const stateAdapter = yield* resource(createCaseStateAdapter(createStateAdapter));
        const notifyAdapter = yield* resource(
          createCaseNotifyAdapter(createNotifyAdapter, stateAdapter),
        );
        const jobTypes = defineJobTypes({
          test: {
            entry: true,
            input: typed<{ test: boolean }>(),
            output: typed<{ result: boolean }>(),
          },
        });

        const client = createClient({ stateAdapter, notifyAdapter, jobTypes });
        const workerRunner = yield* resource(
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
                      applyJobOutcome({ ...txCtx, output: { result: job.input.test } }),
                    );
                  },
                },
              },
            }),
          }),
        );

        yield* wait(workerRunner.start());
        const chain = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChain({
              ...txCtx,
              typeName: "test",
              input: { test: true },
            }),
          ),
        );

        const completedChain = yield* wait(client.awaitChain({ chain, ...completionOptions }));
        assert.deepEqual(completedChain.output, { result: true });
      }),
    },
    {
      name: "processes jobs in order",
      run: dynamicSyncAsync(function* ({ createStateAdapter, createNotifyAdapter }) {
        const stateAdapter = yield* resource(createCaseStateAdapter(createStateAdapter));
        const notifyAdapter = yield* resource(
          createCaseNotifyAdapter(createNotifyAdapter, stateAdapter),
        );
        const processedJobs: number[] = [];

        const jobTypes = defineJobTypes({
          test: {
            entry: true,
            input: typed<{ jobNumber: number }>(),
            output: typed<{ success: boolean }>(),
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
                test: {
                  attemptHandler: async ({ job, applyJobOutcome }) => {
                    processedJobs.push(job.input.jobNumber);
                    await sleep(10);

                    await stateAdapter.withTransaction((txCtx) =>
                      applyJobOutcome({ ...txCtx, output: { success: true } }),
                    );
                  },
                },
              },
            }),
          }),
        );

        const chains: Chain<string, "test", { jobNumber: number }, { success: boolean }>[] = [];
        for (let i = 0; i < 5; i++) {
          chains.push(
            yield* step(
              stateAdapter.withTransaction((txCtx) =>
                client.createChain({
                  ...txCtx,
                  typeName: "test",
                  input: { jobNumber: i },
                }),
              ),
            ),
          );
          yield* wait(sleep(5));
        }

        yield* wait(workerRunner.start());
        yield* wait(client.awaitChains({ chains, ...completionOptions }));
        yield* wait(workerRunner.close());

        assert.deepEqual(processedJobs, [0, 1, 2, 3, 4]);
      }),
    },
    {
      name: "composes registry-level wrapHandler onion with typed ctx",
      run: dynamicSyncAsync(function* ({ createStateAdapter, createNotifyAdapter }) {
        const stateAdapter = yield* resource(createCaseStateAdapter(createStateAdapter));
        const notifyAdapter = yield* resource(
          createCaseNotifyAdapter(createNotifyAdapter, stateAdapter),
        );
        const order: string[] = [];
        const observed: { trace?: string; audit?: string; jobTypeName?: string }[] = [];

        const jobTypes = defineJobTypes({
          test: {
            entry: true,
            input: typed<{ value: number }>(),
            output: typed<null>(),
          },
        });

        const client = createClient({ stateAdapter, notifyAdapter, jobTypes });

        const traceMiddleware: AttemptMiddleware<any, { trace: string }> = {
          wrapHandler: async ({ jobs, next }) => {
            order.push("mw1-before");
            observed.push(...jobs.map((job) => ({ jobTypeName: job.typeName })));
            await next({ trace: "trace-1" });
            order.push("mw1-after");
          },
        };
        const auditMiddleware: AttemptMiddleware<any, { audit: string }> = {
          wrapHandler: async ({ next }) => {
            order.push("mw2-before");
            await next({ audit: "audit-1" });
            order.push("mw2-after");
          },
        };
        const workerRunner = yield* resource(
          createWorkerRunner({
            client,
            concurrency: 1,
            processors: createProcessors({
              client,
              jobTypes,
              attemptMiddleware: [traceMiddleware, auditMiddleware],
              processors: {
                test: {
                  attemptHandler: async ({ trace, audit, applyJobOutcome }) => {
                    order.push("process");
                    observed.push({ trace, audit });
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
              typeName: "test",
              input: { value: 42 },
            }),
          ),
        );

        yield* wait(workerRunner.start());
        yield* wait(client.awaitChain({ chain, ...completionOptions }));
        yield* wait(workerRunner.close());

        assert.deepEqual(order, ["mw1-before", "mw2-before", "process", "mw2-after", "mw1-after"]);
        assert.deepEqual(observed, [
          { jobTypeName: "test" },
          { trace: "trace-1", audit: "audit-1" },
        ]);
      }),
    },
    {
      name: "surfaces handler failures to wrapHandler",
      run: dynamicSyncAsync(function* ({ createStateAdapter, createNotifyAdapter }) {
        const stateAdapter = yield* resource(createCaseStateAdapter(createStateAdapter));
        const notifyAdapter = yield* resource(
          createCaseNotifyAdapter(createNotifyAdapter, stateAdapter),
        );
        const order: string[] = [];

        const jobTypes = defineJobTypes({
          test: {
            entry: true,
            input: typed<{ value: number }>(),
            output: typed<null>(),
          },
        });

        const client = createClient({ stateAdapter, notifyAdapter, jobTypes });

        const failureMiddleware: AttemptMiddleware<any> = {
          wrapHandler: async ({ next }) => {
            try {
              await next({});
              order.push("handler-resolved");
            } catch (error) {
              order.push(`handler-caught:${(error as Error).message}`);
              throw error;
            }
          },
        };
        const workerRunner = yield* resource(
          createWorkerRunner({
            client,
            concurrency: 1,
            processors: createProcessors({
              client,
              jobTypes,
              attemptMiddleware: [failureMiddleware],
              processors: {
                test: {
                  backoffConfig: { initialDelayMs: 1, multiplier: 1, maxDelayMs: 1 },
                  attemptHandler: async ({ job, applyJobOutcome }) => {
                    if (job.attempt === 1) throw new Error("handler-failure");

                    await stateAdapter.withTransaction((txCtx) => {
                      if (job.attempt === 2) throw new Error("transaction-failure");
                      return applyJobOutcome({ ...txCtx, output: null });
                    });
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

        yield* wait(workerRunner.start());
        yield* wait(client.awaitChain({ chain, ...completionOptions }));
        yield* wait(workerRunner.close());

        assert.deepEqual(order, [
          "handler-caught:handler-failure",
          "handler-caught:transaction-failure",
          "handler-resolved",
        ]);
      }),
    },
    {
      name: "aborts in-flight job signal when worker stops and still allows applyJobOutcome",
      run: dynamicSyncAsync(function* ({ createStateAdapter, createNotifyAdapter }) {
        const stateAdapter = yield* resource(createCaseStateAdapter(createStateAdapter));
        const notifyAdapter = yield* resource(
          createCaseNotifyAdapter(createNotifyAdapter, stateAdapter),
        );
        const { promise: handlerStarted, resolve: onHandlerStarted } =
          Promise.withResolvers<void>();

        const jobTypes = defineJobTypes({
          test: {
            entry: true,
            input: typed<null>(),
            output: typed<null>(),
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
                test: {
                  attemptHandler: async ({ job, applyJobOutcome }) => {
                    onHandlerStarted();
                    await new Promise<void>((resolve) => {
                      if (job.signal.aborted) {
                        resolve();
                        return;
                      }
                      job.signal.addEventListener(
                        "abort",
                        () => {
                          resolve();
                        },
                        { once: true },
                      );
                    });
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
              typeName: "test",
              input: null,
            }),
          ),
        );

        yield* wait(workerRunner.start());
        yield* wait(handlerStarted);
        yield* wait(workerRunner.stop());

        const completedChain = yield* wait(client.awaitChain({ chain, ...completionOptions }));
        assert.equal(completedChain.status, "completed");
      }),
    },
    {
      name: "throws from applyJobOutcome when the attempt is lost after the worker stops",
      run: dynamicSyncAsync(function* ({ createStateAdapter, createNotifyAdapter }) {
        const stateAdapter = yield* resource(createCaseStateAdapter(createStateAdapter));
        const notifyAdapter = yield* resource(
          createCaseNotifyAdapter(createNotifyAdapter, stateAdapter),
        );
        const handlerStarted = Promise.withResolvers<void>();
        const handlerAborted = Promise.withResolvers<void>();
        const chainCompletedExternally = Promise.withResolvers<void>();

        const jobTypes = defineJobTypes({
          test: {
            entry: true,
            input: typed<null>(),
            output: typed<{ source: string }>(),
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
                test: {
                  attemptHandler: async ({ job, applyJobOutcome }) => {
                    handlerStarted.resolve();
                    await new Promise<void>((resolve) => {
                      job.signal.addEventListener(
                        "abort",
                        () => {
                          resolve();
                        },
                        { once: true },
                      );
                    });
                    handlerAborted.resolve();
                    await chainCompletedExternally.promise;

                    await assertRejects(
                      () =>
                        stateAdapter.withTransaction((txCtx) =>
                          applyJobOutcome({ ...txCtx, output: { source: "worker" } }),
                        ),
                      JobAlreadyCompletedError,
                    );
                    throw new Error("attempt lost");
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
              input: null,
            }),
          ),
        );

        yield* wait(workerRunner.start());
        yield* wait(handlerStarted.promise);
        const stopped = workerRunner.stop();
        yield* wait(handlerAborted.promise);

        yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.applyJobOutcome({
              ...txCtx,
              job: { id: chain.id, typeName: "test" },
              output: { source: "external" },
            }),
          ),
        );
        chainCompletedExternally.resolve();
        yield* wait(stopped);

        const completedChain = yield* wait(client.awaitChain({ chain, ...completionOptions }));
        assert.deepEqual(completedChain.output, { source: "external" });
      }),
    },
    {
      name: "blocks a claimed job whose blocker has not completed without running its handler or counting an attempt, and runs it once the blocker completes",
      run: dynamicSyncAsync(function* ({ createStateAdapter, createNotifyAdapter }) {
        const stateAdapter = yield* resource(createCaseStateAdapter(createStateAdapter));
        const notifyAdapter = yield* resource(
          createCaseNotifyAdapter(createNotifyAdapter, stateAdapter),
        );
        const jobTypes = defineJobTypes({
          "reserve-stock": {
            entry: true,
            input: typed<null>(),
            output: typed<null>(),
          },
          "ship-order": {
            entry: true,
            input: typed<null>(),
            output: typed<null>(),
            blockers: typed<[{ typeName: "reserve-stock" }]>(),
          },
        });

        const client = createClient({ stateAdapter, notifyAdapter, jobTypes });
        const handledAttempts: number[] = [];
        const workerRunner = yield* resource(
          createWorkerRunner({
            client,
            concurrency: 1,
            pollIntervalMs: 100,
            processors: createProcessors({
              client,
              jobTypes,
              processors: {
                "ship-order": {
                  attemptHandler: async ({ job, applyJobOutcome }) => {
                    handledAttempts.push(job.attempt);
                    await stateAdapter.withTransaction((txCtx) =>
                      applyJobOutcome({ ...txCtx, output: null }),
                    );
                  },
                },
              },
            }),
          }),
        );

        const { reserveStock, shipOrder } = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            runInModeOf(
              stateAdapter,
              syncAsync(function* () {
                const reserveStock = yield* step(
                  client.createChain({ ...txCtx, typeName: "reserve-stock", input: null }),
                );
                const shipOrder = yield* step(
                  client.createChain({
                    ...txCtx,
                    typeName: "ship-order",
                    input: null,
                    blockers: [reserveStock],
                    schedule: { afterMs: 60 * 60 * 1000 },
                  }),
                );
                yield* step(
                  client.applyJobOutcome({
                    ...txCtx,
                    job: { id: shipOrder.id, typeName: "ship-order" },
                    reschedule: { afterMs: 0 },
                  }),
                );
                return { reserveStock, shipOrder };
              }),
            ),
          ),
        );
        assert.equal((yield* step(client.getJob({ id: shipOrder.id })))!.status, "pending");

        yield* wait(workerRunner.start());
        yield* wait(
          retryUntilPasses(async () => {
            const job = await client.getJob({ id: shipOrder.id });
            assert.equal(job!.status, "blocked");
            assert.equal(job!.attempt, 0);
          }),
        );
        assert.deepEqual(handledAttempts, []);

        yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.applyJobOutcome({
              ...txCtx,
              job: { id: reserveStock.id, typeName: "reserve-stock" },
              output: null,
            }),
          ),
        );
        yield* wait(client.awaitChain({ chain: shipOrder, ...completionOptions }));
        assert.deepEqual(handledAttempts, [1]);
      }),
    },
    {
      name: "hands a batch processor the claimed jobs without blockers or whose blockers completed",
      run: dynamicSyncAsync(function* ({ createStateAdapter, createNotifyAdapter }) {
        const stateAdapter = yield* resource(createCaseStateAdapter(createStateAdapter));
        const notifyAdapter = yield* resource(
          createCaseNotifyAdapter(createNotifyAdapter, stateAdapter),
        );
        const jobTypes = defineJobTypes({
          "capture-payment": {
            entry: true,
            input: typed<null>(),
            output: typed<null>(),
          },
          "render-invoice-pdf": {
            entry: true,
            input: typed<null>(),
            output: typed<null>(),
            blockers: typed<{ typeName: "capture-payment" }[]>(),
          },
        });

        const client = createClient({ stateAdapter, notifyAdapter, jobTypes });
        const batches: string[][] = [];
        const workerRunner = yield* resource(
          createWorkerRunner({
            client,
            concurrency: 1,
            pollIntervalMs: 100,
            processors: createProcessors({
              client,
              jobTypes,
              processors: {
                "render-invoice-pdf": {
                  batchLimit: 5,
                  batchAttemptHandler: async ({ jobs, applyJobOutcomes }) => {
                    batches.push(jobs.map((job) => job.id));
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

        const { pendingPayment, readyInvoice, waitingInvoice, plainInvoice } = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            runInModeOf(
              stateAdapter,
              syncAsync(function* () {
                const [capturedPayment, pendingPayment] = yield* step(
                  client.createChains({
                    ...txCtx,
                    items: [
                      { typeName: "capture-payment", input: null },
                      { typeName: "capture-payment", input: null },
                    ],
                  }),
                );
                yield* step(
                  client.applyJobOutcome({
                    ...txCtx,
                    job: { id: capturedPayment.id, typeName: "capture-payment" },
                    output: null,
                  }),
                );
                const [readyInvoice, waitingInvoice, plainInvoice] = yield* step(
                  client.createChains({
                    ...txCtx,
                    items: [[capturedPayment], [pendingPayment], []].map((blockers) => ({
                      typeName: "render-invoice-pdf" as const,
                      input: null,
                      blockers,
                      schedule: { afterMs: 60 * 60 * 1000 },
                    })),
                  }),
                );
                yield* step(
                  client.applyJobOutcomes({
                    ...txCtx,
                    items: [readyInvoice, waitingInvoice, plainInvoice].map((invoice) => ({
                      job: { id: invoice.id, typeName: "render-invoice-pdf" as const },
                      reschedule: { afterMs: 0 },
                    })),
                  }),
                );
                return { pendingPayment, readyInvoice, waitingInvoice, plainInvoice };
              }),
            ),
          ),
        );

        yield* wait(workerRunner.start());
        yield* wait(
          client.awaitChains({ chains: [readyInvoice, plainInvoice], ...completionOptions }),
        );
        assert.equal(batches.length, 1);
        assert.deepEqual(batches[0].toSorted(), [readyInvoice.id, plainInvoice.id].toSorted());
        assert.equal((yield* step(client.getJob({ id: waitingInvoice.id })))!.status, "blocked");

        yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.applyJobOutcome({
              ...txCtx,
              job: { id: pendingPayment.id, typeName: "capture-payment" },
              output: null,
            }),
          ),
        );
        yield* wait(client.awaitChain({ chain: waitingInvoice, ...completionOptions }));
        assert.deepEqual(batches.slice(1), [[waitingInvoice.id]]);
      }),
    },
    {
      name: "claims the next due job right after a batch whose every job was blocked",
      run: dynamicSyncAsync(function* ({ createStateAdapter, createNotifyAdapter }) {
        const stateAdapter = yield* resource(createCaseStateAdapter(createStateAdapter));
        const notifyAdapter = yield* resource(
          createCaseNotifyAdapter(createNotifyAdapter, stateAdapter),
        );
        const jobTypes = defineJobTypes({
          "provision-account": {
            entry: true,
            input: typed<null>(),
            output: typed<null>(),
          },
          "send-welcome-email": {
            entry: true,
            input: typed<null>(),
            output: typed<null>(),
            blockers: typed<[{ typeName: "provision-account" }]>(),
          },
          "daily-digest": {
            entry: true,
            input: typed<null>(),
            output: typed<null>(),
          },
        });

        const client = createClient({ stateAdapter, notifyAdapter, jobTypes });
        const workerRunner = yield* resource(
          createWorkerRunner({
            client,
            concurrency: 1,
            pollIntervalMs: 60_000,
            processors: createProcessors({
              client,
              jobTypes,
              processors: {
                "send-welcome-email": {
                  attemptHandler: async ({ applyJobOutcome }) => {
                    await stateAdapter.withTransaction((txCtx) =>
                      applyJobOutcome({ ...txCtx, output: null }),
                    );
                  },
                },
                "daily-digest": {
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

        const { welcomeEmail, digest } = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            runInModeOf(
              stateAdapter,
              syncAsync(function* () {
                const account = yield* step(
                  client.createChain({ ...txCtx, typeName: "provision-account", input: null }),
                );
                const welcomeEmail = yield* step(
                  client.createChain({
                    ...txCtx,
                    typeName: "send-welcome-email",
                    input: null,
                    priority: 5,
                    blockers: [account],
                    schedule: { afterMs: 60 * 60 * 1000 },
                  }),
                );
                yield* step(
                  client.applyJobOutcome({
                    ...txCtx,
                    job: { id: welcomeEmail.id, typeName: "send-welcome-email" },
                    reschedule: { afterMs: 0 },
                  }),
                );
                const digest = yield* step(
                  client.createChain({ ...txCtx, typeName: "daily-digest", input: null }),
                );
                return { welcomeEmail, digest };
              }),
            ),
          ),
        );

        yield* wait(workerRunner.start());
        yield* wait(client.awaitChain({ chain: digest, ...completionOptions }));
        const welcomeJob = yield* step(client.getJob({ id: welcomeEmail.id }));
        assert.equal(welcomeJob!.status, "blocked");
        assert.equal(welcomeJob!.attempt, 0);
      }),
    },
    {
      name: "does not poll for a start delay while every slot is busy",
      run: dynamicSyncAsync(function* ({ createStateAdapter, createNotifyAdapter }) {
        const stateAdapter = yield* resource(createCaseStateAdapter(createStateAdapter));
        const notifyAdapter = yield* resource(
          createCaseNotifyAdapter(createNotifyAdapter, stateAdapter),
        );
        const jobTypes = defineJobTypes({
          slow: {
            entry: true,
            input: typed<null>(),
            output: typed<null>(),
          },
        });

        let startAttemptDelayCalls = 0;
        const client = createClient({
          stateAdapter: {
            ...stateAdapter,
            getStartAttemptDelayMs: (params) => {
              startAttemptDelayCalls++;
              return stateAdapter.getStartAttemptDelayMs(params);
            },
          },
          notifyAdapter,
          jobTypes,
        });
        const workerRunner = yield* resource(
          createWorkerRunner({
            client,
            concurrency: 1,
            processors: createProcessors({
              client,
              jobTypes,
              processors: {
                slow: {
                  attemptHandler: async ({ applyJobOutcome }) => {
                    await sleep(200);
                    await stateAdapter.withTransaction((txCtx) =>
                      applyJobOutcome({ ...txCtx, output: null }),
                    );
                  },
                },
              },
            }),
          }),
        );

        const chains = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChains({
              ...txCtx,
              items: Array.from({ length: 3 }, () => ({ typeName: "slow" as const, input: null })),
            }),
          ),
        );

        yield* wait(workerRunner.start());
        yield* wait(client.awaitChains({ chains, ...completionOptions }));
        yield* wait(workerRunner.close());

        assert.ok(startAttemptDelayCalls <= 10);
      }),
    },
    {
      name: "fills every idle slot with a single acquisition",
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
        const spyStateAdapter = createSpyStateAdapter(stateAdapter);
        const client = createClient({ stateAdapter: spyStateAdapter, notifyAdapter, jobTypes });

        const concurrency = 4;
        let startedCount = 0;
        const allStarted = Promise.withResolvers<void>();
        const workerRunner = yield* resource(
          createWorkerRunner({
            client,
            concurrency,
            processors: createProcessors({
              client,
              jobTypes,
              processors: {
                test: {
                  attemptHandler: async ({ applyJobOutcome }) => {
                    if (++startedCount === concurrency) allStarted.resolve();
                    await allStarted.promise;
                    await stateAdapter.withTransaction((txCtx) =>
                      applyJobOutcome({ ...txCtx, output: null }),
                    );
                  },
                },
              },
            }),
          }),
        );

        const chains = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            runInModeOf(
              stateAdapter,
              syncAsync(function* () {
                const created = [];
                for (let i = 0; i < concurrency; i++) {
                  created.push(
                    yield* step(client.createChain({ ...txCtx, typeName: "test", input: null })),
                  );
                }
                return created;
              }),
            ),
          ),
        );

        yield* wait(workerRunner.start());
        yield* wait(allStarted.promise);
        assert.equal(
          spyStateAdapter.calls.filter((call) => call.name === "startJobAttempts").length,
          1,
        );
        yield* wait(client.awaitChains({ chains, ...completionOptions }));
      }),
    },
    {
      name: "completes an attempt that outlives the lease duration",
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
        const leaseConfig = { durationMs: 300, heartbeatMs: 50 };
        const workerRunner = yield* resource(
          createWorkerRunner({
            client,
            leaseConfig,
            processors: createProcessors({
              client,
              jobTypes,
              processors: {
                test: {
                  attemptHandler: async ({ job, applyJobOutcome }) => {
                    await sleep(leaseConfig.durationMs * 2);
                    assert.equal(job.signal.aborted, false);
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
            client.createChain({ ...txCtx, typeName: "test", input: null }),
          ),
        );

        yield* wait(workerRunner.start());
        yield* wait(client.awaitChain({ chain, ...completionOptions }));

        assert.partialDeepStrictEqual(yield* step(client.getJob({ id: chain.id })), {
          status: "completed",
          attempt: 1,
        });
      }),
    },
    {
      name: "registers under the configured workerId",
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
        const workerId = stateAdapter.config.generateWorkerId();
        const workerRunner = yield* resource(
          createWorkerRunner({
            client,
            workerId,
            processors: createProcessors({
              client,
              jobTypes,
              processors: {
                test: {
                  attemptHandler: async () => {},
                },
              },
            }),
          }),
        );

        yield* wait(workerRunner.start());
        yield* wait(
          retryUntilPasses(async () => {
            assert.notEqual(await client.getWorker({ id: workerId }), undefined);
          }),
        );
      }),
    },
    {
      name: "registers under the state adapter's generateWorkerId by default",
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

        const workerId = stateAdapter.config.generateWorkerId();
        const client = createClient({
          stateAdapter: {
            ...stateAdapter,
            config: { ...stateAdapter.config, generateWorkerId: () => workerId },
          },
          notifyAdapter,
          jobTypes,
        });
        const workerRunner = yield* resource(
          createWorkerRunner({
            client,
            processors: createProcessors({
              client,
              jobTypes,
              processors: {
                test: {
                  attemptHandler: async () => {},
                },
              },
            }),
          }),
        );

        yield* wait(workerRunner.start());
        yield* wait(
          retryUntilPasses(async () => {
            assert.notEqual(await client.getWorker({ id: workerId }), undefined);
          }),
        );
      }),
    },
    {
      name: "deletes its worker row on stop",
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
        const workerId = stateAdapter.config.generateWorkerId();
        const workerRunner = yield* resource(
          createWorkerRunner({
            client,
            workerId,
            processors: createProcessors({
              client,
              jobTypes,
              processors: {
                test: {
                  attemptHandler: async () => {},
                },
              },
            }),
          }),
        );

        yield* wait(workerRunner.start());
        yield* wait(
          retryUntilPasses(async () => {
            assert.notEqual(await client.getWorker({ id: workerId }), undefined);
          }),
        );
        yield* wait(workerRunner.close());

        assert.equal(yield* step(client.getWorker({ id: workerId })), undefined);
      }),
    },
    {
      name: "reclaims the job of an expired worker with a worker of another type and rejects its late `fenceJob` and `applyJobOutcome`",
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
          other: {
            entry: true,
            input: typed<null>(),
            output: typed<null>(),
          },
        });

        const client = createClient({ stateAdapter, notifyAdapter, jobTypes });
        const leaseLosingClient = createClient({
          stateAdapter: { ...stateAdapter, extendWorkerLease: async () => undefined },
          notifyAdapter,
          jobTypes,
        });

        const jobStarted = Promise.withResolvers<void>();
        const handlerReleased = Promise.withResolvers<void>();
        const lateApplyJobOutcome = Promise.withResolvers<unknown>();

        const leaseLosingWorkerRunner = yield* resource(
          createWorkerRunner({
            client: leaseLosingClient,
            leaseConfig: { durationMs: 200, heartbeatMs: 50 },
            processors: createProcessors({
              client: leaseLosingClient,
              jobTypes,
              processors: {
                test: {
                  attemptHandler: async ({ applyJobOutcome, fenceJob }) => {
                    jobStarted.resolve();
                    await handlerReleased.promise;
                    await assertRejects(async () => {
                      await stateAdapter.withTransaction((txCtx) =>
                        runInModeOf(
                          stateAdapter,
                          syncAsync(function* () {
                            yield* step(fenceJob({ ...txCtx }));
                          }),
                        ),
                      );
                    }, JobTakenByAnotherWorkerError);
                    try {
                      await stateAdapter.withTransaction((txCtx) =>
                        applyJobOutcome({ ...txCtx, output: null }),
                      );
                    } catch (error) {
                      lateApplyJobOutcome.resolve(error);
                      throw error;
                    }
                  },
                },
                other: {
                  attemptHandler: async () => {},
                },
              },
            }),
          }),
        );
        const otherTypeWorkerRunner = yield* resource(
          createWorkerRunner({
            client,
            pollIntervalMs: 20,
            processors: pickProcessors(
              createProcessors({
                client,
                jobTypes,
                processors: {
                  test: {
                    attemptHandler: async () => {},
                  },
                  other: {
                    attemptHandler: async () => {},
                  },
                },
              }),
              ["other"],
            ),
          }),
        );

        const chain = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChain({ ...txCtx, typeName: "test", input: null }),
          ),
        );

        yield* wait(leaseLosingWorkerRunner.start());
        yield* wait(jobStarted.promise);
        yield* wait(otherTypeWorkerRunner.start());
        yield* wait(
          retryUntilPasses(
            async () => {
              const job = await client.getJob({ id: chain.id });
              assert.equal(job?.status, "pending");
              assert.ok(typeof job.lastAttemptError === "string");
              assert.match(job.lastAttemptError, /JobAttemptReclaimedError/);
              assert.equal(job.consecutiveFailures, 1);
              assert.ok(job.scheduledAt.getTime() >= job.lastAttemptAt!.getTime() + 9_000);
            },
            { intervalMs: 20, timeoutMs: 5000 },
          ),
        );
        yield* wait(otherTypeWorkerRunner.close());
        handlerReleased.resolve();
        assert.ok(
          (yield* wait(lateApplyJobOutcome.promise)) instanceof JobTakenByAnotherWorkerError,
        );
      }),
    },
    {
      name: "deletes the rows of crashed workers without running jobs once idle",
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
          other: {
            entry: true,
            input: typed<null>(),
            output: typed<null>(),
          },
        });

        const client = createClient({ stateAdapter, notifyAdapter, jobTypes });
        const crashedWorkerIds = [
          stateAdapter.config.generateWorkerId(),
          stateAdapter.config.generateWorkerId(),
        ];
        for (const crashedWorkerId of crashedWorkerIds) {
          yield* step(
            stateAdapter.startWorker({
              workerId: crashedWorkerId,
              typeNames: ["other"],
              concurrency: 1,
              leaseMs: 1,
            }),
          );
        }
        yield* wait(
          retryUntilPasses(
            async () => {
              assert.deepEqual(await client.countWorkers({ filters: [{ expired: true }] }), [
                { count: 2, hasMore: false },
              ]);
            },
            { intervalMs: 20, timeoutMs: 5000 },
          ),
        );

        const workerRunner = yield* resource(
          createWorkerRunner({
            client,
            pollIntervalMs: 20,
            processors: pickProcessors(
              createProcessors({
                client,
                jobTypes,
                processors: {
                  test: { attemptHandler: async () => {} },
                  other: { attemptHandler: async () => {} },
                },
              }),
              ["test"],
            ),
          }),
        );
        yield* wait(workerRunner.start());
        yield* wait(
          retryUntilPasses(
            async () => {
              assert.deepEqual(await client.getWorkers({ ids: crashedWorkerIds }), [
                undefined,
                undefined,
              ]);
              assert.deepEqual(await client.countWorkers({ filters: [{ expired: true }] }), [
                { count: 0, hasMore: false },
              ]);
            },
            { intervalMs: 20, timeoutMs: 5000 },
          ),
        );
        yield* wait(workerRunner.close());
      }),
    },
    {
      name: "aborts its attempts when it loses its lease and restarts under the same id",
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

        const firstRenewal = new AbortController();
        const client = createClient({
          stateAdapter: {
            ...stateAdapter,
            extendWorkerLease: ((params) => {
              if (firstRenewal.signal.aborted) return stateAdapter.extendWorkerLease(params);
              firstRenewal.abort();
              return undefined;
            }) as StateAdapter<EndToEndTxContext, string, string, "async">["extendWorkerLease"],
          },
          notifyAdapter,
          jobTypes,
        });
        const workerId = stateAdapter.config.generateWorkerId();
        const workerRunner = yield* resource(
          createWorkerRunner({
            client,
            workerId,
            leaseConfig: { durationMs: 200, heartbeatMs: 50 },
            recoveryBackoffConfig: { initialDelayMs: 20, multiplier: 1, maxDelayMs: 20 },
            backoffConfig: { initialDelayMs: 1, multiplier: 1, maxDelayMs: 1 },
            processors: createProcessors({
              client,
              jobTypes,
              processors: {
                test: {
                  attemptHandler: async ({ job, applyJobOutcome }) => {
                    if (job.attempt === 1) {
                      await new Promise((resolve) => {
                        job.signal.addEventListener("abort", resolve, { once: true });
                      });
                      throw new Error("aborted by the lost lease");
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
            client.createChain({ ...txCtx, typeName: "test", input: null }),
          ),
        );

        yield* wait(workerRunner.start());
        yield* wait(client.awaitChain({ chain, ...completionOptions }));

        assert.partialDeepStrictEqual(yield* step(client.getJob({ id: chain.id })), {
          status: "completed",
          attempt: 2,
          completedBy: workerId,
        });
      }),
    },
    {
      name: "waits for a live worker holding its id to expire, then reclaims its job and starts",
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
        const leaseLosingClient = createClient({
          stateAdapter: { ...stateAdapter, extendWorkerLease: async () => undefined },
          notifyAdapter,
          jobTypes,
        });
        const workerId = stateAdapter.config.generateWorkerId();
        const jobStarted = Promise.withResolvers<void>();
        const handlerReleased = Promise.withResolvers<void>();

        const leaseLosingWorkerRunner = yield* resource(
          createWorkerRunner({
            client: leaseLosingClient,
            backoffConfig: { initialDelayMs: 1, multiplier: 1, maxDelayMs: 1 },
            workerId,
            leaseConfig: { durationMs: 200, heartbeatMs: 50 },
            processors: createProcessors({
              client: leaseLosingClient,
              jobTypes,
              processors: {
                test: {
                  attemptHandler: async () => {
                    jobStarted.resolve();
                    await handlerReleased.promise;
                    throw new Error("released after the job was reclaimed");
                  },
                },
              },
            }),
          }),
        );
        const sameIdWorkerRunner = yield* resource(
          createWorkerRunner({
            client,
            backoffConfig: { initialDelayMs: 1, multiplier: 1, maxDelayMs: 1 },
            workerId,
            recoveryBackoffConfig: { initialDelayMs: 20, multiplier: 1, maxDelayMs: 20 },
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

        const chain = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChain({ ...txCtx, typeName: "test", input: null }),
          ),
        );

        yield* wait(leaseLosingWorkerRunner.start());
        yield* wait(jobStarted.promise);
        yield* wait(sameIdWorkerRunner.start());
        yield* wait(client.awaitChain({ chain, ...completionOptions }));
        yield* wait(sameIdWorkerRunner.close());
        handlerReleased.resolve();
        yield* wait(leaseLosingWorkerRunner.close());

        assert.partialDeepStrictEqual(yield* step(client.getJob({ id: chain.id })), {
          status: "completed",
          attempt: 2,
          completedBy: workerId,
        });
      }),
    },
    {
      name: "keeps the row of the registration that replaced a frozen registration under the same id",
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
        const frozenClient = createClient({
          stateAdapter: {
            ...stateAdapter,
            extendWorkerLease: ({ txCtx, workerId }) =>
              runInModeOf(
                stateAdapter,
                syncAsync(function* () {
                  const [worker] = yield* step(
                    stateAdapter.getWorkers({ txCtx, workerIds: [workerId] }),
                  );
                  return worker;
                }),
              ),
          },
          notifyAdapter,
          jobTypes,
        });
        const workerId = stateAdapter.config.generateWorkerId();
        const jobStarted = Promise.withResolvers<void>();

        const frozenWorkerRunner = yield* resource(
          createWorkerRunner({
            client: frozenClient,
            backoffConfig: { initialDelayMs: 1, multiplier: 1, maxDelayMs: 1 },
            workerId,
            leaseConfig: { durationMs: 200, heartbeatMs: 50 },
            recoveryBackoffConfig: { initialDelayMs: 20, multiplier: 1, maxDelayMs: 20 },
            processors: createProcessors({
              client: frozenClient,
              jobTypes,
              processors: {
                test: {
                  attemptHandler: async ({ job }) => {
                    jobStarted.resolve();
                    await new Promise((resolve) => {
                      job.signal.addEventListener("abort", resolve, { once: true });
                    });
                    throw new Error("aborted");
                  },
                },
              },
            }),
          }),
        );
        const sameIdWorkerRunner = yield* resource(
          createWorkerRunner({
            client,
            backoffConfig: { initialDelayMs: 1, multiplier: 1, maxDelayMs: 1 },
            workerId,
            recoveryBackoffConfig: { initialDelayMs: 20, multiplier: 1, maxDelayMs: 20 },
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

        const chain = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChain({ ...txCtx, typeName: "test", input: null }),
          ),
        );

        yield* wait(frozenWorkerRunner.start());
        yield* wait(jobStarted.promise);
        yield* wait(sameIdWorkerRunner.start());
        yield* wait(client.awaitChain({ chain, ...completionOptions }));
        yield* wait(frozenWorkerRunner.stop());

        assert.partialDeepStrictEqual(yield* step(client.getWorker({ id: workerId })), {
          id: workerId,
        });

        assert.partialDeepStrictEqual(yield* step(client.getJob({ id: chain.id })), {
          status: "completed",
          attempt: 2,
          completedBy: workerId,
        });
      }),
    },
    {
      name: "reclaims its own job left running by a failed reschedule once it is idle",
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

        const firstReschedule = new AbortController();
        const client = createClient({
          stateAdapter: {
            ...stateAdapter,
            rescheduleJobs: (params) => {
              if (firstReschedule.signal.aborted) return stateAdapter.rescheduleJobs(params);
              firstReschedule.abort();
              throw new Error("database unreachable");
            },
          },
          notifyAdapter,
          jobTypes,
        });
        const workerRunner = yield* resource(
          createWorkerRunner({
            client,
            backoffConfig: { initialDelayMs: 1, multiplier: 1, maxDelayMs: 1 },
            pollIntervalMs: 20,
            processors: createProcessors({
              client,
              jobTypes,
              processors: {
                test: {
                  attemptHandler: async ({ job, applyJobOutcome }) => {
                    if (job.attempt === 1) throw new Error("fails before completing");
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
            client.createChain({ ...txCtx, typeName: "test", input: null }),
          ),
        );

        yield* wait(workerRunner.start());
        yield* wait(client.awaitChain({ chain, ...completionOptions }));

        assert.partialDeepStrictEqual(yield* step(client.getJob({ id: chain.id })), {
          status: "completed",
          attempt: 2,
        });
      }),
    },
    {
      name: "reclaims its own job claimed by a claim that committed but threw once it is idle",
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

        const firstClaim = new AbortController();
        const client = createClient({
          stateAdapter: {
            ...stateAdapter,
            startJobAttempts: (params) => {
              if (firstClaim.signal.aborted) return stateAdapter.startJobAttempts(params);
              firstClaim.abort();
              return runInModeOf(
                stateAdapter,
                syncAsync(function* () {
                  yield* step(stateAdapter.startJobAttempts(params));
                  throw new Error("connection lost after commit");
                }),
              );
            },
          },
          notifyAdapter,
          jobTypes,
        });
        const workerRunner = yield* resource(
          createWorkerRunner({
            client,
            backoffConfig: { initialDelayMs: 1, multiplier: 1, maxDelayMs: 1 },
            pollIntervalMs: 20,
            recoveryBackoffConfig: { initialDelayMs: 10, multiplier: 1, maxDelayMs: 10 },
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

        const chain = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChain({ ...txCtx, typeName: "test", input: null }),
          ),
        );

        yield* wait(workerRunner.start());
        yield* wait(client.awaitChain({ chain, ...completionOptions }));

        assert.partialDeepStrictEqual(yield* step(client.getJob({ id: chain.id })), {
          status: "completed",
          attempt: 2,
        });
      }),
    },
    {
      name: "keeps a claimed job running under its worker when blocking it fails, and reclaims it once idle, counting the attempt",
      run: dynamicSyncAsync(function* ({ createStateAdapter, createNotifyAdapter }) {
        const stateAdapter = yield* resource(createCaseStateAdapter(createStateAdapter));
        const notifyAdapter = yield* resource(
          createCaseNotifyAdapter(createNotifyAdapter, stateAdapter),
        );
        const jobTypes = defineJobTypes({
          "reserve-stock": {
            entry: true,
            input: typed<null>(),
            output: typed<null>(),
          },
          "ship-order": {
            entry: true,
            input: typed<null>(),
            output: typed<null>(),
            blockers: typed<[{ typeName: "reserve-stock" }]>(),
          },
        });

        const firstBlock = new AbortController();
        const client = createClient({
          stateAdapter: {
            ...stateAdapter,
            blockJobs: (params) => {
              if (firstBlock.signal.aborted) return stateAdapter.blockJobs(params);
              firstBlock.abort();
              throw new Error("database unreachable");
            },
          },
          notifyAdapter,
          jobTypes,
        });
        const handledAttempts: number[] = [];
        const workerRunner = yield* resource(
          createWorkerRunner({
            client,
            backoffConfig: { initialDelayMs: 1, multiplier: 1, maxDelayMs: 1 },
            pollIntervalMs: 20,
            processors: createProcessors({
              client,
              jobTypes,
              processors: {
                "ship-order": {
                  attemptHandler: async ({ job, applyJobOutcome }) => {
                    handledAttempts.push(job.attempt);
                    await stateAdapter.withTransaction((txCtx) =>
                      applyJobOutcome({ ...txCtx, output: null }),
                    );
                  },
                },
              },
            }),
          }),
        );

        const { reserveStock, shipOrder } = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            runInModeOf(
              stateAdapter,
              syncAsync(function* () {
                const reserveStock = yield* step(
                  client.createChain({ ...txCtx, typeName: "reserve-stock", input: null }),
                );
                const shipOrder = yield* step(
                  client.createChain({
                    ...txCtx,
                    typeName: "ship-order",
                    input: null,
                    blockers: [reserveStock],
                    schedule: { afterMs: 60 * 60 * 1000 },
                  }),
                );
                yield* step(
                  client.applyJobOutcome({
                    ...txCtx,
                    job: { id: shipOrder.id, typeName: "ship-order" },
                    reschedule: { afterMs: 0 },
                  }),
                );
                return { reserveStock, shipOrder };
              }),
            ),
          ),
        );

        yield* wait(workerRunner.start());
        yield* wait(
          retryUntilPasses(async () => {
            assert.partialDeepStrictEqual(await client.getJob({ id: shipOrder.id }), {
              status: "blocked",
              attempt: 1,
              consecutiveFailures: 1,
            });
          }),
        );
        assert.match(
          (yield* step(client.getJob({ id: shipOrder.id })))!.lastAttemptError!,
          /no longer runs it/,
        );
        assert.deepEqual(handledAttempts, []);

        yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.applyJobOutcome({
              ...txCtx,
              job: { id: reserveStock.id, typeName: "reserve-stock" },
              output: null,
            }),
          ),
        );
        yield* wait(client.awaitChain({ chain: shipOrder, ...completionOptions }));
        assert.deepEqual(handledAttempts, [2]);
      }),
    },
    {
      name: "reclaims its own jobs at most once per heartbeat while idle",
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

        const workerId = stateAdapter.config.generateWorkerId();
        let ownJobListings = 0;
        let idleIterations = 0;
        const client = createClient({
          stateAdapter: {
            ...stateAdapter,
            listWorkerJobs: (params) => {
              if (params.workerId === workerId) ownJobListings += 1;
              return stateAdapter.listWorkerJobs(params);
            },
            getStartAttemptDelayMs: (params) => {
              idleIterations += 1;
              return stateAdapter.getStartAttemptDelayMs(params);
            },
          },
          notifyAdapter,
          jobTypes,
        });
        const workerRunner = yield* resource(
          createWorkerRunner({
            client,
            workerId,
            pollIntervalMs: 20,
            leaseConfig: { durationMs: 300_000, heartbeatMs: 60_000 },
            processors: createProcessors({
              client,
              jobTypes,
              processors: {
                test: {
                  attemptHandler: async () => {
                    throw new Error("not expected to run");
                  },
                },
              },
            }),
          }),
        );

        yield* wait(workerRunner.start());
        yield* wait(
          retryUntilPasses(async () => {
            assert.ok(idleIterations >= 5);
          }),
        );
        assert.equal(ownJobListings, 1);
      }),
    },
    {
      name: "keeps a sibling slot's running attempt when an idle slot reclaims its own jobs",
      run: dynamicSyncAsync(function* ({ createStateAdapter, createNotifyAdapter }) {
        const stateAdapter = yield* resource(createCaseStateAdapter(createStateAdapter));
        const notifyAdapter = yield* resource(
          createCaseNotifyAdapter(createNotifyAdapter, stateAdapter),
        );
        const jobTypes = defineJobTypes({
          test: {
            entry: true,
            input: typed<{ slow: boolean }>(),
            output: typed<null>(),
          },
        });

        const slowStarted = Promise.withResolvers<void>();
        const releaseSlow = Promise.withResolvers<void>();
        const fastCompleted = new AbortController();
        const reclaimPassed = Promise.withResolvers<void>();
        const client = createClient({
          stateAdapter: {
            ...stateAdapter,
            listWorkerJobs: (params) =>
              runInModeOf(
                stateAdapter,
                syncAsync(function* () {
                  const page = yield* step(stateAdapter.listWorkerJobs(params));
                  if (fastCompleted.signal.aborted) reclaimPassed.resolve();
                  return page;
                }),
              ),
          },
          notifyAdapter,
          jobTypes,
        });
        const workerRunner = yield* resource(
          createWorkerRunner({
            client,
            concurrency: 2,
            pollIntervalMs: 20,
            leaseConfig: { durationMs: 60_000, heartbeatMs: 20 },
            processors: createProcessors({
              client,
              jobTypes,
              processors: {
                test: {
                  attemptHandler: async ({ job, applyJobOutcome }) => {
                    if (job.input.slow) {
                      slowStarted.resolve();
                      await releaseSlow.promise;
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

        const slowChain = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChain({ ...txCtx, typeName: "test", input: { slow: true } }),
          ),
        );

        yield* wait(workerRunner.start());
        yield* wait(slowStarted.promise);
        const fastChain = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChain({
              ...txCtx,
              typeName: "test",
              input: { slow: false },
            }),
          ),
        );
        yield* wait(client.awaitChain({ chain: fastChain, ...completionOptions }));
        fastCompleted.abort();
        yield* wait(reclaimPassed.promise);
        releaseSlow.resolve();
        yield* wait(client.awaitChain({ chain: slowChain, ...completionOptions }));

        assert.partialDeepStrictEqual(yield* step(client.getJob({ id: slowChain.id })), {
          status: "completed",
          attempt: 1,
        });
      }),
    },
    {
      name: "keeps the running attempt of a chain recreated under the id of a chain it deleted",
      run: dynamicSyncAsync(function* ({ createStateAdapter, createNotifyAdapter }) {
        const stateAdapter = yield* resource(createCaseStateAdapter(createStateAdapter));
        const notifyAdapter = yield* resource(
          createCaseNotifyAdapter(createNotifyAdapter, stateAdapter),
        );
        const jobTypes = defineJobTypes({
          test: {
            entry: true,
            input: typed<{ run: "deleted" | "recreated" }>(),
            output: typed<null>(),
          },
        });

        const deletedStarted = Promise.withResolvers<void>();
        const releaseDeleted = Promise.withResolvers<void>();
        const recreatedStarted = Promise.withResolvers<void>();
        const releaseRecreated = Promise.withResolvers<void>();
        const deletedFinished = new AbortController();
        const reclaimPassed = Promise.withResolvers<void>();
        const client = createClient({
          stateAdapter: {
            ...stateAdapter,
            listWorkerJobs: (params) =>
              runInModeOf(
                stateAdapter,
                syncAsync(function* () {
                  const page = yield* step(stateAdapter.listWorkerJobs(params));
                  if (deletedFinished.signal.aborted) reclaimPassed.resolve();
                  return page;
                }),
              ),
          },
          notifyAdapter,
          jobTypes,
        });
        const workerRunner = yield* resource(
          createWorkerRunner({
            client,
            concurrency: 2,
            pollIntervalMs: 20,
            leaseConfig: { durationMs: 60_000, heartbeatMs: 20 },
            processors: createProcessors({
              client,
              jobTypes,
              processors: {
                test: {
                  attemptHandler: async ({ job, applyJobOutcome }) => {
                    if (job.input.run === "deleted") {
                      deletedStarted.resolve();
                      await releaseDeleted.promise;
                      deletedFinished.abort();
                      throw new Error("chain was deleted");
                    }
                    recreatedStarted.resolve();
                    await releaseRecreated.promise;
                    await stateAdapter.withTransaction((txCtx) =>
                      applyJobOutcome({ ...txCtx, output: null }),
                    );
                  },
                },
              },
            }),
          }),
        );

        const chainId = stateAdapter.config.generateJobId();
        yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChain({
              ...txCtx,
              typeName: "test",
              id: chainId,
              input: { run: "deleted" },
            }),
          ),
        );

        yield* wait(workerRunner.start());
        yield* wait(deletedStarted.promise);
        yield* step(
          stateAdapter.withTransaction((txCtx) => client.deleteChain({ ...txCtx, id: chainId })),
        );
        const recreatedChain = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChain({
              ...txCtx,
              typeName: "test",
              id: chainId,
              input: { run: "recreated" },
            }),
          ),
        );
        yield* wait(recreatedStarted.promise);
        releaseDeleted.resolve();
        yield* wait(reclaimPassed.promise);
        releaseRecreated.resolve();
        yield* wait(client.awaitChain({ chain: recreatedChain, ...completionOptions }));

        assert.partialDeepStrictEqual(yield* step(client.getJob({ id: chainId })), {
          status: "completed",
          attempt: 1,
        });
      }),
    },
    {
      name: "applies the worker-level backoffConfig when the processor has none",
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
        const workerRunner = yield* resource(
          createWorkerRunner({
            client,
            pollIntervalMs: 20,
            backoffConfig: { initialDelayMs: 1, multiplier: 1, maxDelayMs: 1 },
            processors: createProcessors({
              client,
              jobTypes,
              processors: {
                test: {
                  attemptHandler: async ({ job, applyJobOutcome }) => {
                    if (job.attempt < 3) throw new Error("retry");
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
            client.createChain({ ...txCtx, typeName: "test", input: null }),
          ),
        );

        yield* wait(workerRunner.start());
        yield* wait(client.awaitChain({ chain, ...completionOptions }));

        assert.partialDeepStrictEqual(yield* step(client.getJob({ id: chain.id })), {
          status: "completed",
          attempt: 3,
        });
      }),
    },
    {
      name: "prefers the processor-level backoffConfig over the worker-level one",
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
        const workerRunner = yield* resource(
          createWorkerRunner({
            client,
            pollIntervalMs: 20,
            backoffConfig: { initialDelayMs: 60_000, multiplier: 1, maxDelayMs: 60_000 },
            processors: createProcessors({
              client,
              jobTypes,
              processors: {
                test: {
                  backoffConfig: { initialDelayMs: 1, multiplier: 1, maxDelayMs: 1 },
                  attemptHandler: async ({ job, applyJobOutcome }) => {
                    if (job.attempt < 2) throw new Error("retry");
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
            client.createChain({ ...txCtx, typeName: "test", input: null }),
          ),
        );

        yield* wait(workerRunner.start());
        yield* wait(client.awaitChain({ chain, ...completionOptions }));

        assert.partialDeepStrictEqual(yield* step(client.getJob({ id: chain.id })), {
          status: "completed",
          attempt: 2,
        });
      }),
    },
    {
      name: "registers with a 60s lease by default",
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
        const workerId = stateAdapter.config.generateWorkerId();
        const workerRunner = yield* resource(
          createWorkerRunner({
            client,
            workerId,
            processors: createProcessors({
              client,
              jobTypes,
              processors: {
                test: {
                  attemptHandler: async () => {},
                },
              },
            }),
          }),
        );

        yield* wait(workerRunner.start());
        yield* wait(
          retryUntilPasses(async () => {
            const registered = await client.getWorker({ id: workerId });
            assert.equal(
              registered && registered.leaseUntil.getTime() - registered.startedAt.getTime(),
              60_000,
            );
          }),
        );
      }),
    },
  ],
};

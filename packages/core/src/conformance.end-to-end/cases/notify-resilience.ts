import assert from "node:assert/strict";

import { dynamicSyncAsync, resource, step, wait } from "@queuert/sync-async";

import { createClient } from "../../client/client.ts";
import type { ConformanceGroup } from "../../conformance/runner.ts";
import { createProcessors } from "../../job-type-processors/create-job-type-processors.ts";
import { defineJobTypes } from "../../job-types/define-job-types.ts";
import { typed } from "../../typed.ts";
import { createWorkerRunner } from "../../worker/worker-runner.ts";
import { createCaseNotifyAdapter } from "../support/create-case-notify-adapter.ts";
import { createCaseStateAdapter } from "../support/create-case-state-adapter.ts";
import { createFlakyNotifyAdapter } from "../support/flaky-notify-adapter.ts";
import type { EndToEndNotifyContext } from "../types.ts";

export const notifyResilienceGroup: ConformanceGroup<EndToEndNotifyContext> = {
  name: "notify-resilience",
  cases: [
    {
      name: "handles transient notify adapter errors gracefully",
      run: dynamicSyncAsync(function* ({ createStateAdapter, createNotifyAdapter, mode }) {
        const stateAdapter = yield* resource(createCaseStateAdapter(createStateAdapter, mode));
        const notifyAdapter = yield* resource(
          createCaseNotifyAdapter(createNotifyAdapter, stateAdapter),
        );
        const jobTypes = defineJobTypes({
          test: {
            entry: true,
            input: typed<{ value: number }>(),
            output: typed<{ result: number }>(),
          },
        });
        const flaky = createFlakyNotifyAdapter(notifyAdapter);
        const client = createClient({
          stateAdapter,
          notifyAdapter: flaky.notifyAdapter,
          jobTypes,
        });
        const workerRunner = yield* resource(
          createWorkerRunner({
            client,
            concurrency: 1,
            recoveryBackoffConfig: { initialDelayMs: 1, multiplier: 1, maxDelayMs: 1 },
            pollIntervalMs: 1_000_000,
            processors: createProcessors({
              client,
              jobTypes,
              backoffConfig: { initialDelayMs: 1, multiplier: 1, maxDelayMs: 1 },
              processors: {
                test: {
                  attemptHandler: async ({ job, applyJobOutcome }) => {
                    await stateAdapter.withTransaction((txCtx) =>
                      applyJobOutcome({ ...txCtx, output: { result: job.input.value * 2 } }),
                    );
                  },
                },
              },
            }),
          }),
        );

        yield* wait(workerRunner.start());
        const chains = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChains({
              ...txCtx,
              items: Array.from({ length: 20 }, (_, i) => ({
                typeName: "test",
                input: { value: i },
              })),
            }),
          ),
        );

        yield* wait(client.awaitChains({ chains, pollIntervalMs: 100, timeoutMs: 5000 }));
        yield* wait(workerRunner.close());

        if (flaky.counts.calls > 5) {
          assert.ok(flaky.counts.errors > 0);
        }
      }),
    },
  ],
};

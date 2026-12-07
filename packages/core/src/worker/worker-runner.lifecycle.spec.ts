import { sleep } from "@queuert/helpers/sleep";
import { describe, expect, it } from "vitest";

import { createClient } from "../client/client.ts";
import { createProcessors } from "../job-type-processors/create-job-type-processors.ts";
import { defineJobTypes } from "../job-types/define-job-types.ts";
import { createInProcessStateAdapter } from "../state-adapter.in-process/state-adapter.in-process.ts";
import { typed } from "../typed.ts";
import { createWorkerRunner } from "./worker-runner.ts";

const jobTypes = defineJobTypes({
  foo: {
    entry: true,
    input: typed<null>(),
    output: typed<null>(),
  },
});

describe("createWorkerRunner lifecycle", () => {
  it("starts, stops and starts again, rejecting start while started or stopping", async () => {
    const stateAdapter = createInProcessStateAdapter({ mode: "async" });
    const client = createClient({ stateAdapter, jobTypes });
    const workerRunner = createWorkerRunner({
      client,
      workerId: "lifecycle-worker",
      processors: createProcessors({
        client,
        jobTypes,
        processors: {
          foo: {
            attemptHandler: async ({ applyJobOutcome }) => {
              await stateAdapter.withTransaction(async (txCtx) =>
                applyJobOutcome({ ...txCtx, output: null }),
              );
            },
          },
        },
      }),
    });
    const runChain = async () => {
      const chain = await stateAdapter.withTransaction(async (txCtx) =>
        client.createChain({ ...txCtx, typeName: "foo", input: null }),
      );
      await client.awaitChain({ chain, timeoutMs: 5000 });
    };

    await workerRunner.stop();

    await workerRunner.start();
    await expect(workerRunner.start()).rejects.toThrow("the worker runner is already started");
    await runChain();
    const stopping = workerRunner.stop();
    await expect(workerRunner.start()).rejects.toThrow("the worker runner is already started");
    await stopping;
    expect(await client.getWorker({ id: "lifecycle-worker" })).toBeUndefined();

    await workerRunner.start();
    await runChain();
    await workerRunner.stop();
    expect(await client.getWorker({ id: "lifecycle-worker" })).toBeUndefined();
  });

  it("resolves concurrent stops only once the running attempt ends", async () => {
    const stateAdapter = createInProcessStateAdapter({ mode: "async" });
    const client = createClient({ stateAdapter, jobTypes });
    const attemptStarted = Promise.withResolvers<void>();
    const attemptReleased = Promise.withResolvers<void>();
    const workerRunner = createWorkerRunner({
      client,
      workerId: "lifecycle-worker",
      processors: createProcessors({
        client,
        jobTypes,
        processors: {
          foo: {
            attemptHandler: async ({ applyJobOutcome }) => {
              attemptStarted.resolve();
              await attemptReleased.promise;
              await stateAdapter.withTransaction(async (txCtx) =>
                applyJobOutcome({ ...txCtx, output: null }),
              );
            },
          },
        },
      }),
    });

    await workerRunner.start();
    await stateAdapter.withTransaction(async (txCtx) =>
      client.createChain({ ...txCtx, typeName: "foo", input: null }),
    );
    await attemptStarted.promise;

    let resolvedStops = 0;
    const stops = [workerRunner.stop(), workerRunner.stop()].map(async (stop) =>
      stop.then(() => {
        resolvedStops++;
      }),
    );
    await sleep(100);
    expect(resolvedStops).toBe(0);

    attemptReleased.resolve();
    await Promise.all(stops);
    expect(resolvedStops).toBe(2);
    expect(await client.getWorker({ id: "lifecycle-worker" })).toBeUndefined();

    await workerRunner.start();
    await workerRunner.stop();
  });

  it("closes once a stop in flight ends and rejects every later start", async () => {
    const stateAdapter = createInProcessStateAdapter({ mode: "async" });
    const client = createClient({ stateAdapter, jobTypes });
    const attemptStarted = Promise.withResolvers<void>();
    const attemptReleased = Promise.withResolvers<void>();
    const workerRunner = createWorkerRunner({
      client,
      workerId: "lifecycle-worker",
      processors: createProcessors({
        client,
        jobTypes,
        processors: {
          foo: {
            attemptHandler: async ({ applyJobOutcome }) => {
              attemptStarted.resolve();
              await attemptReleased.promise;
              await stateAdapter.withTransaction(async (txCtx) =>
                applyJobOutcome({ ...txCtx, output: null }),
              );
            },
          },
        },
      }),
    });

    await workerRunner.start();
    await stateAdapter.withTransaction(async (txCtx) =>
      client.createChain({ ...txCtx, typeName: "foo", input: null }),
    );
    await attemptStarted.promise;

    let closed = false;
    const stopping = workerRunner.stop();
    const closing = workerRunner.close().then(() => {
      closed = true;
    });
    await sleep(100);
    expect(closed).toBe(false);

    attemptReleased.resolve();
    await Promise.all([stopping, closing]);
    expect(await client.getWorker({ id: "lifecycle-worker" })).toBeUndefined();
    await expect(workerRunner.start()).rejects.toThrow("the worker runner is closed");
    await workerRunner.close();
    await workerRunner.stop();
  });

  it("rejects start once closed directly or by an await using scope", async () => {
    const stateAdapter = createInProcessStateAdapter({ mode: "async" });
    const client = createClient({ stateAdapter, jobTypes });
    const processors = createProcessors({
      client,
      jobTypes,
      processors: {
        foo: {
          attemptHandler: async () => {},
        },
      },
    });

    const neverStartedWorkerRunner = createWorkerRunner({ client, processors });
    await neverStartedWorkerRunner.close();
    await expect(neverStartedWorkerRunner.start()).rejects.toThrow("the worker runner is closed");

    const scopedWorkerRunner = createWorkerRunner({
      client,
      workerId: "lifecycle-worker",
      processors,
    });
    {
      await using workerRunner = scopedWorkerRunner;
      await workerRunner.start();
    }
    expect(await client.getWorker({ id: "lifecycle-worker" })).toBeUndefined();
    await expect(scopedWorkerRunner.start()).rejects.toThrow("the worker runner is closed");
  });
});

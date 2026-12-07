import assert from "node:assert/strict";

import {
  createClient,
  createInProcessStateAdapter,
  createProcessors,
  createWorkerRunner,
  defineJobTypes,
  typed,
} from "queuert";

const jobTypes = defineJobTypes({
  "images.resize": {
    entry: true,
    input: typed<{ imageId: string }>(),
    continueWith: typed<{ typeName: "notifications.send-email" }>(),
  },
  "images.transcode": {
    entry: true,
    input: typed<{ imageId: string }>(),
    output: typed<{ transcodedAt: number }>(),
  },
  "notifications.send-email": {
    input: typed<{ imageId: string }>(),
    output: typed<{ sentAt: number }>(),
  },
});

await using stateAdapter = createInProcessStateAdapter({ mode: "async" });
const client = createClient({ stateAdapter, jobTypes });

const handledBy: { workerId: string; typeName: string; imageId: string }[] = [];

const appProcessors = createProcessors({
  client,
  jobTypes,
  processors: {
    "images.resize": {
      attemptHandler: async ({ job, applyJobOutcome }) => {
        // #hide
        handledBy.push({
          workerId: job.attemptBy,
          typeName: job.typeName,
          imageId: job.input.imageId,
        });
        // #endhide
        await stateAdapter.withTransaction(async (txCtx) =>
          applyJobOutcome({
            ...txCtx,
            continueWith: {
              typeName: "notifications.send-email",
              input: { imageId: job.input.imageId },
            },
          }),
        );
      },
    },
    "images.transcode": {
      attemptHandler: async ({ job, applyJobOutcome }) => {
        // #hide
        handledBy.push({
          workerId: job.attemptBy,
          typeName: job.typeName,
          imageId: job.input.imageId,
        });
        // #endhide
        await stateAdapter.withTransaction(async (txCtx) =>
          applyJobOutcome({ ...txCtx, output: { transcodedAt: Date.now() } }),
        );
      },
    },
    "notifications.send-email": {
      attemptHandler: async ({ job, applyJobOutcome }) => {
        // #hide
        handledBy.push({
          workerId: job.attemptBy,
          typeName: job.typeName,
          imageId: job.input.imageId,
        });
        // #endhide
        await stateAdapter.withTransaction(async (txCtx) =>
          applyJobOutcome({ ...txCtx, output: { sentAt: Date.now() } }),
        );
      },
    },
  },
});

{
  // #region identical
  const createWorker = (workerId: string) =>
    createWorkerRunner({
      client,
      workerId,
      concurrency: 10,
      processors: appProcessors,
    });

  await using workerA = createWorker("worker-a");
  await using workerB = createWorker("worker-b");
  await using workerC = createWorker("worker-c");
  // #endregion
  await Promise.all([workerA.start(), workerB.start(), workerC.start()]);

  const transcodeChains = await stateAdapter.withTransaction(async (txCtx) =>
    client.createChains({
      ...txCtx,
      items: [
        { typeName: "images.transcode", input: { imageId: "img-1" } },
        { typeName: "images.transcode", input: { imageId: "img-2" } },
      ],
    }),
  );
  await client.awaitChains({ chains: transcodeChains, timeoutMs: 5000 });

  assert.deepEqual(handledBy.map((entry) => entry.imageId).sort(), ["img-1", "img-2"]);
  for (const entry of handledBy) {
    assert.ok(["worker-a", "worker-b", "worker-c"].includes(entry.workerId));
  }
  handledBy.length = 0;
}

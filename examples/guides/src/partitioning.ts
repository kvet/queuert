import assert from "node:assert/strict";
import { setTimeout } from "node:timers/promises";

import {
  createClient,
  createInProcessStateAdapter,
  createProcessors,
  createWorkerRunner,
  defineJobTypes,
  omitProcessors,
  pickProcessors,
  typed,
} from "queuert";

// #region job-types
const jobTypes = defineJobTypes({
  /*
   * email.transactional --> transactional worker (concurrency 3)
   */
  "email.transactional": {
    entry: true,
    input: typed<{ to: string; subject: string }>(),
    output: typed<{ sentAt: number }>(),
  },
  /*
   * email.marketing --> marketing worker (concurrency 1)
   */
  "email.marketing": {
    entry: true,
    input: typed<{ to: string; subject: string }>(),
    output: typed<{ sentAt: number }>(),
  },
  // #hide

  /*
   * alert.dispatch (transactional worker) --> alert.archive (marketing worker)
   */
  "alert.dispatch": {
    entry: true,
    input: typed<{ alertId: string }>(),
    continueWith: typed<{ typeName: "alert.archive" }>(),
  },
  "alert.archive": {
    input: typed<{ alertId: string }>(),
    output: typed<{ archivedAt: number }>(),
  },
  // #endhide
});
// #endregion

const completions: { worker: "transactional" | "marketing"; label: string }[] = [];
const simulateWork = async (
  worker: "transactional" | "marketing",
  label: string,
  durationMs: number,
) => {
  await setTimeout(durationMs);
  completions.push({ worker, label });
};

await using stateAdapter = createInProcessStateAdapter({ mode: "async" });

// #region workers
const client = createClient({ stateAdapter, jobTypes });

await using transactionalWorkerRunner = createWorkerRunner({
  client,
  concurrency: 3,
  processors: createProcessors({
    client,
    jobTypes,
    processors: {
      "email.transactional": {
        attemptHandler: async ({ job, applyJobOutcome }) => {
          await simulateWork("transactional", job.input.to, 20);
          await stateAdapter.withTransaction(async (txCtx) =>
            applyJobOutcome({ ...txCtx, output: { sentAt: Date.now() } }),
          );
        },
      },
      // #hide
      // #region handoff
      "alert.dispatch": {
        attemptHandler: async ({ job, applyJobOutcome }) => {
          await simulateWork("transactional", job.input.alertId, 20);
          await stateAdapter.withTransaction(async (txCtx) =>
            applyJobOutcome({
              ...txCtx,
              continueWith: { typeName: "alert.archive", input: { alertId: job.input.alertId } },
            }),
          );
        },
      },
      // #endregion
      // #endhide
    },
  }),
});

await using marketingWorkerRunner = createWorkerRunner({
  client,
  concurrency: 1,
  processors: createProcessors({
    client,
    jobTypes,
    processors: {
      "email.marketing": {
        attemptHandler: async ({ job, applyJobOutcome }) => {
          await simulateWork("marketing", job.input.to, 200);
          await stateAdapter.withTransaction(async (txCtx) =>
            applyJobOutcome({ ...txCtx, output: { sentAt: Date.now() } }),
          );
        },
      },
      // #hide
      "alert.archive": {
        attemptHandler: async ({ job, applyJobOutcome }) => {
          await simulateWork("marketing", job.input.alertId, 200);
          await stateAdapter.withTransaction(async (txCtx) =>
            applyJobOutcome({ ...txCtx, output: { archivedAt: Date.now() } }),
          );
        },
      },
      // #endhide
    },
  }),
});
// #endregion
await transactionalWorkerRunner.start();
await marketingWorkerRunner.start();

const marketingChains = await stateAdapter.withTransaction(async (txCtx) =>
  client.createChains({
    ...txCtx,
    items: Array.from({ length: 5 }, (_, index) => ({
      typeName: "email.marketing" as const,
      input: { to: `reader-${index}@example.com`, subject: "Weekly digest" },
    })),
  }),
);
const transactionalChains = await stateAdapter.withTransaction(async (txCtx) =>
  client.createChains({
    ...txCtx,
    items: ["alice", "bob", "carol"].map((name) => ({
      typeName: "email.transactional" as const,
      input: { to: `${name}@example.com`, subject: "Password reset" },
    })),
  }),
);
await client.awaitChains({ chains: [...marketingChains, ...transactionalChains], timeoutMs: 5000 });

const workers = completions.map((completion) => completion.worker);
const marketingPositions = workers.flatMap((worker, index) =>
  worker === "marketing" ? [index] : [],
);
assert.ok(workers.lastIndexOf("transactional") < marketingPositions[2]);

completions.length = 0;
const alertChain = await stateAdapter.withTransaction(async (txCtx) =>
  client.createChain({ ...txCtx, typeName: "alert.dispatch", input: { alertId: "alert-42" } }),
);
const alert = await client.awaitChain({ chain: alertChain, timeoutMs: 5000 });

assert.equal(typeof alert.output.archivedAt, "number");
assert.deepEqual(completions, [
  { worker: "transactional", label: "alert-42" },
  { worker: "marketing", label: "alert-42" },
]);

const imageJobTypes = defineJobTypes({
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

await using imageStateAdapter = createInProcessStateAdapter({ mode: "async" });
const imageClient = createClient({ stateAdapter: imageStateAdapter, jobTypes: imageJobTypes });

const handledBy: { workerId: string; typeName: string }[] = [];

// #region registry
const appProcessors = createProcessors({
  client: imageClient,
  jobTypes: imageJobTypes,
  processors: {
    "images.resize": {
      attemptHandler: async ({ job, applyJobOutcome }) => {
        // #hide
        handledBy.push({ workerId: job.attemptBy, typeName: job.typeName });
        // #endhide
        await imageStateAdapter.withTransaction(async (txCtx) =>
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
        handledBy.push({ workerId: job.attemptBy, typeName: job.typeName });
        // #endhide
        await imageStateAdapter.withTransaction(async (txCtx) =>
          applyJobOutcome({ ...txCtx, output: { transcodedAt: Date.now() } }),
        );
      },
    },
    "notifications.send-email": {
      attemptHandler: async ({ job, applyJobOutcome }) => {
        // #hide
        handledBy.push({ workerId: job.attemptBy, typeName: job.typeName });
        // #endhide
        await imageStateAdapter.withTransaction(async (txCtx) =>
          applyJobOutcome({ ...txCtx, output: { sentAt: Date.now() } }),
        );
      },
    },
  },
});
// #endregion

// #region split
const imageJobTypeNames = ["images.resize", "images.transcode"] as const;

await using imageWorkerRunner = createWorkerRunner({
  client: imageClient,
  workerId: "image-worker",
  concurrency: 1,
  processors: pickProcessors(appProcessors, imageJobTypeNames),
});

await using defaultWorkerRunner = createWorkerRunner({
  client: imageClient,
  workerId: "default-worker",
  concurrency: 100,
  processors: omitProcessors(appProcessors, imageJobTypeNames),
});
// #endregion

await imageWorkerRunner.start();
await defaultWorkerRunner.start();

const imageChains = await imageStateAdapter.withTransaction(async (txCtx) =>
  imageClient.createChains({
    ...txCtx,
    items: [
      { typeName: "images.resize", input: { imageId: "img-1" } },
      { typeName: "images.transcode", input: { imageId: "img-2" } },
    ],
  }),
);
await imageClient.awaitChains({ chains: imageChains, timeoutMs: 5000 });

const expectedWorkerIds: Record<string, string> = {
  "images.resize": "image-worker",
  "images.transcode": "image-worker",
  "notifications.send-email": "default-worker",
};
assert.equal(handledBy.length, 3);
for (const entry of handledBy) {
  assert.equal(entry.workerId, expectedWorkerIds[entry.typeName], entry.typeName);
}

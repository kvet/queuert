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
  "email.send": {
    entry: true,
    input: typed<{ to: string; subject: string }>(),
    output: typed<{ sentAt: number }>(),
  },
});

await using stateAdapter = createInProcessStateAdapter({ mode: "async" });
const client = createClient({ stateAdapter, jobTypes });

// #region priority
const processedOrder: string[] = [];
await using workerRunner = createWorkerRunner({
  client,
  concurrency: 1,
  processors: createProcessors({
    client,
    jobTypes,
    processors: {
      "email.send": {
        attemptHandler: async ({ job, applyJobOutcome }) => {
          processedOrder.push(job.input.subject);
          await stateAdapter.withTransaction(async (txCtx) =>
            applyJobOutcome({ ...txCtx, output: { sentAt: Date.now() } }),
          );
        },
      },
    },
  }),
});

const [digest, backfill, newsletter] = await stateAdapter.withTransaction(async (txCtx) =>
  client.createChains({
    ...txCtx,
    items: [
      { typeName: "email.send", input: { to: "reader@example.com", subject: "Digest" } },
      {
        typeName: "email.send",
        input: { to: "reader@example.com", subject: "Backfill" },
        priority: -3,
      },
      { typeName: "email.send", input: { to: "reader@example.com", subject: "Newsletter" } },
    ],
  }),
);
const reminder = await stateAdapter.withTransaction(async (txCtx) =>
  client.createChain({
    ...txCtx,
    typeName: "email.send",
    input: { to: "reader@example.com", subject: "Reminder" },
    priority: 5,
  }),
);
await stateAdapter.withTransaction(async (txCtx) =>
  client.setChainPriority({ ...txCtx, id: newsletter.id, priority: 2 }),
);

await workerRunner.start();
await client.awaitChains({ chains: [digest, backfill, newsletter, reminder], timeoutMs: 5000 });
// #endregion

assert.deepEqual(processedOrder, ["Reminder", "Newsletter", "Digest", "Backfill"]);

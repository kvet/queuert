import { createClient, createProcessors, createWorkerRunner, defineJobTypes, typed } from "queuert";

import { openDatabase } from "./db.ts";

const jobTypes = defineJobTypes({
  "send-welcome-email": {
    entry: true,
    input: typed<{ userId: string }>(),
    output: typed<{ sentAt: string }>(),
  },
});

await using db = await openDatabase();
const { stateAdapter, transaction } = db;
const client = createClient({ stateAdapter, jobTypes });

const processors = createProcessors({
  client,
  jobTypes,
  processors: {
    "send-welcome-email": {
      attemptHandler: async ({ job, applyJobOutcome }) => {
        console.log(`Sending a welcome email to ${job.input.userId}`);
        const sentAt = new Date().toISOString();
        await transaction(async (txCtx) => applyJobOutcome({ ...txCtx, output: { sentAt } }));
      },
    },
  },
});

await using workerRunner = createWorkerRunner({ client, processors });
await workerRunner.start();

const chain = await transaction(async (txCtx) =>
  client.createChain({ ...txCtx, typeName: "send-welcome-email", input: { userId: "ada" } }),
);
const completed = await client.awaitChain({ chain, timeoutMs: 5000 });
console.log("Chain completed with", completed.output);

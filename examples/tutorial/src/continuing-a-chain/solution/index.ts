import { createClient, createProcessors, createWorkerRunner, defineJobTypes, typed } from "queuert";

import { openDatabase } from "./db.ts";

const jobTypes = defineJobTypes({
  "provision-account": {
    entry: true,
    input: typed<{ userId: string }>(),
    continueWith: typed<{ typeName: "send-welcome-email" }>(),
  },
  "send-welcome-email": {
    input: typed<{ accountId: string }>(),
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
    "provision-account": {
      attemptHandler: async ({ job, applyJobOutcome }) => {
        const accountId = `acc-${job.input.userId}`;
        console.log(`Provisioned ${accountId}`);
        await transaction(async (txCtx) =>
          applyJobOutcome({
            ...txCtx,
            continueWith: { typeName: "send-welcome-email", input: { accountId } },
          }),
        );
      },
    },
    "send-welcome-email": {
      attemptHandler: async ({ job, applyJobOutcome }) => {
        console.log(`Sending a welcome email to ${job.input.accountId}`);
        const sentAt = new Date().toISOString();
        await transaction(async (txCtx) => applyJobOutcome({ ...txCtx, output: { sentAt } }));
      },
    },
  },
});

await using workerRunner = createWorkerRunner({ client, processors });
await workerRunner.start();

const chain = await transaction(async (txCtx) =>
  client.createChain({ ...txCtx, typeName: "provision-account", input: { userId: "ada" } }),
);
const completed = await client.awaitChain({ chain, timeoutMs: 5000 });
console.log("Chain completed with", completed.output);

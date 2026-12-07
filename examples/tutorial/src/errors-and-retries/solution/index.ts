import { createClient, createProcessors, createWorkerRunner, defineJobTypes, typed } from "queuert";

import { openDatabase } from "./db.ts";

const jobTypes = defineJobTypes({
  "sync-to-crm": {
    entry: true,
    input: typed<{ contactId: string }>(),
    output: typed<{ crmId: string }>(),
  },
});

await using db = await openDatabase();
const { stateAdapter, transaction } = db;
const client = createClient({ stateAdapter, jobTypes });

const processors = createProcessors({
  client,
  jobTypes,
  processors: {
    "sync-to-crm": {
      backoffConfig: { initialDelayMs: 20, maxDelayMs: 200 },
      attemptHandler: async ({ job, applyJobOutcome }) => {
        console.log(`Syncing ${job.input.contactId} to the CRM, attempt ${job.attempt}`);
        if (job.attempt < 3) throw new Error("The CRM is unavailable");
        await transaction(async (txCtx) =>
          applyJobOutcome({ ...txCtx, output: { crmId: `crm-${job.input.contactId}` } }),
        );
      },
    },
  },
});

await using workerRunner = createWorkerRunner({ client, processors });
await workerRunner.start();

const chain = await transaction(async (txCtx) =>
  client.createChain({ ...txCtx, typeName: "sync-to-crm", input: { contactId: "ada" } }),
);
try {
  const completed = await client.awaitChain({ chain, timeoutMs: 3000 });
  console.log("Chain completed with", completed.output);
} catch {
  console.log("The chain did not finish within 3 seconds");
}

import { createClient, createProcessors, createWorkerRunner, defineJobTypes, typed } from "queuert";

import { openDatabase } from "./db.ts";

const jobTypes = defineJobTypes({
  "send-welcome-email": {
    entry: true,
    input: typed<{ userId: string; email: string }>(),
    output: typed<{ sentAt: string }>(),
  },
});

await using db = await openDatabase();
const { stateAdapter, transaction, sql } = db;
const client = createClient({ stateAdapter, jobTypes });

await sql()`CREATE TABLE users (id TEXT PRIMARY KEY, email TEXT NOT NULL UNIQUE)`;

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

const signUp = async (userId: string, email: string) => {
  await transaction(async (txCtx) =>
    client.createChain({ ...txCtx, typeName: "send-welcome-email", input: { userId, email } }),
  );
  await transaction(async (txCtx) => {
    await sql(txCtx)`INSERT INTO users (id, email) VALUES (${userId}, ${email})`;
  });
};

await signUp("ada", "ada@example.com");
await signUp("ada-again", "ada@example.com").catch(() => {
  console.log("ada@example.com is taken");
});

const { items: chains } = await client.listChains({ typeName: "send-welcome-email" });
await client.awaitChains({ chains, timeoutMs: 5000 });
const users = await sql()`SELECT id FROM users ORDER BY id`;
console.log(`Users: ${users.map((user) => user.id).join(", ")}`);

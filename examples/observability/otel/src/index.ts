/**
 * OpenTelemetry Observability Showcase
 *
 * Demonstrates tracing integration with OpenTelemetry for Queuert job-chain observability.
 *
 * Scenarios:
 * 1. Single Job: Basic chain with one job → one chain span, one job span, one attempt span
 * 2. Continuations: Linear chain of jobs → chain span contains multiple sequential job spans
 * 3. Blockers: Fan-out/fan-in pattern → chain span shows parallel blocker jobs with links
 * 4. Batched Work: Work in the handler's own transactions → still a single attempt span
 * 5. Retries: Job fails then succeeds → job span contains multiple attempt spans
 * 6. Client Completion: Job completed externally → one settle span without queuert.worker.id, ending right away
 */

import { createSqliteStateAdapter } from "@queuert/sqlite";
import Database from "better-sqlite3";
import { createBetterSqlite3StateProvider } from "example-sqlite-state-better-sqlite3/provider";
import { createClient, createWorkerRunner, createProcessors, defineJobTypes, typed } from "queuert";

import { flush, observabilityAdapter, shutdown } from "./observability.ts";

const jobTypes = defineJobTypes({
  /*
   * Scenario 1 - Single Job:
   *   greet → "Hello, {name}!"
   *
   * Trace structure:
   *   chain-span
   *     └─ job-span (greet)                     send greet
   *          └─ attempt-span #1                 process greet
   */
  greet: {
    entry: true,
    input: typed<{ name: string }>(),
    output: typed<{ greeting: string }>(),
  },
  /*
   * Scenario 2 - Continuations:
   *   order:validate → order:process → order:complete
   *
   * Trace structure:
   *   chain-span
   *     ├─ job-span (order:validate)            send order:validate
   *     │    └─ attempt-span #1                 process order:validate
   *     ├─ job-span (order:process)             send order:process
   *     │    └─ attempt-span #1                 process order:process
   *     └─ job-span (order:complete)            send order:complete
   *          └─ attempt-span #1                 process order:complete
   *
   *   All three share messaging.message.conversation_id (the chain ID).
   */
  "order:validate": {
    entry: true,
    input: typed<{ orderId: string }>(),
    output: typed<{ orderId: string; validated: true }>(),
    continueWith: typed<{ typeName: "order:process" }>(),
  },
  "order:process": {
    input: typed<{ orderId: string; validated: true }>(),
    output: typed<{ orderId: string; processed: true }>(),
    continueWith: typed<{ typeName: "order:complete" }>(),
  },
  "order:complete": {
    input: typed<{ orderId: string; processed: true }>(),
    output: typed<{ orderId: string; status: "completed" }>(),
  },
  /*
   * Scenario 3 - Blockers (fan-out):
   *   fetch-user ------+
   *                    +--> process-with-blockers
   *   fetch-permissions+
   *
   * Trace structure:
   *   chain-span (process-with-blockers)
   *     └─ job-span
   *          ├─ await chain.fetch-user ──link──→ chain fetch-user
   *          │    └─ complete chain.fetch-user
   *          ├─ await chain.fetch-permissions ──link──→ chain fetch-permissions
   *          │    └─ complete chain.fetch-permissions
   *          └─ attempt-span
   */
  "fetch-user": {
    entry: true,
    input: typed<{ userId: string }>(),
    output: typed<{ userId: string; name: string }>(),
  },
  "fetch-permissions": {
    entry: true,
    input: typed<{ userId: string }>(),
    output: typed<{ userId: string; permissions: string[] }>(),
  },
  "process-with-blockers": {
    entry: true,
    input: typed<{ taskId: string }>(),
    output: typed<{ taskId: string; result: string }>(),
    blockers: typed<[{ typeName: "fetch-user" }, { typeName: "fetch-permissions" }]>(),
  },
  /*
   * Scenario 4 - Batched work:
   *   batch-process → one transaction per batch, then complete in its own transaction
   *
   * Trace structure (queuert adds no child spans for the handler's transactions):
   *   chain-span
   *     └─ job-span (batch-process)
   *          └─ attempt-span #1
   */
  "batch-process": {
    entry: true,
    input: typed<{ items: number[] }>(),
    output: typed<{ total: number }>(),
  },
  /*
   * Scenario 5 - Retries:
   *   might-fail (attempt #1: fail) → (attempt #2: success)
   *
   * Trace structure:
   *   chain-span
   *     └─ job-span (might-fail)
   *          ├─ attempt-span #1 [ERROR]          process might-fail, error.type Error
   *          └─ attempt-span #2 [OK]             process might-fail
   */
  "might-fail": {
    entry: true,
    input: typed<{ shouldFail: boolean }>(),
    output: typed<{ success: true }>(),
  },
  /*
   * Scenario 6 - Client Completion:
   *   awaiting-approval → completed externally via applyJobOutcome
   *
   * Trace structure:
   *   chain-span
   *     └─ job-span PRODUCER (awaiting-approval)        send awaiting-approval
   *
   *   attempt-span CLIENT (no queuert.worker.id)        settle awaiting-approval, link → job-span
   *     └─ chain-span
   */
  "awaiting-approval": {
    entry: true,
    input: typed<{ requestId: string }>(),
    output: typed<{ approved: boolean; approvedBy: string }>(),
  },
});

// Create adapters
await using telemetry = new AsyncDisposableStack();
telemetry.defer(async () => {
  console.log("\nFlushing telemetry...");
  await flush();
  await shutdown();
});
using drivers = new DisposableStack();
const db = drivers.adopt(new Database(":memory:"), (db) => {
  db.close();
});
using stateAdapter = createSqliteStateAdapter({
  stateProvider: createBetterSqlite3StateProvider({ db }),
});
stateAdapter.migrateToLatest();

// #region client
const client = createClient({
  stateAdapter,
  observabilityAdapter,
  jobTypes,
});
// #endregion

// Create worker runner with processors
await using workerRunner = createWorkerRunner({
  client,
  processors: createProcessors({
    client,
    jobTypes,
    processors: {
      // Scenario 1: Simple job
      greet: {
        attemptHandler: async ({ job, applyJobOutcome }) => {
          await new Promise((r) => setTimeout(r, 20));
          stateAdapter.withTransaction((ctx) =>
            applyJobOutcome({
              ...ctx,
              output: {
                greeting: `Hello, ${job.input.name}!`,
              },
            }),
          );
        },
      },

      // Scenario 2: Continuation jobs
      "order:validate": {
        attemptHandler: async ({ job, applyJobOutcome }) => {
          await new Promise((r) => setTimeout(r, 50));
          stateAdapter.withTransaction((ctx) =>
            applyJobOutcome({
              ...ctx,
              continueWith: {
                typeName: "order:process",
                input: { orderId: job.input.orderId, validated: true },
              },
            }),
          );
        },
      },
      "order:process": {
        attemptHandler: async ({ job, applyJobOutcome }) => {
          await new Promise((r) => setTimeout(r, 100));
          stateAdapter.withTransaction((ctx) =>
            applyJobOutcome({
              ...ctx,
              continueWith: {
                typeName: "order:complete",
                input: { orderId: job.input.orderId, processed: true },
              },
            }),
          );
        },
      },
      "order:complete": {
        attemptHandler: async ({ job, applyJobOutcome }) => {
          await new Promise((r) => setTimeout(r, 30));
          stateAdapter.withTransaction((ctx) =>
            applyJobOutcome({
              ...ctx,
              output: {
                orderId: job.input.orderId,
                status: "completed",
              },
            }),
          );
        },
      },

      // Scenario 3: Blocker jobs
      "fetch-user": {
        attemptHandler: async ({ job, applyJobOutcome }) => {
          await new Promise((r) => setTimeout(r, 80));
          stateAdapter.withTransaction((ctx) =>
            applyJobOutcome({
              ...ctx,
              output: {
                userId: job.input.userId,
                name: "Alice",
              },
            }),
          );
        },
      },
      "fetch-permissions": {
        attemptHandler: async ({ job, applyJobOutcome }) => {
          await new Promise((r) => setTimeout(r, 60));
          stateAdapter.withTransaction((ctx) =>
            applyJobOutcome({
              ...ctx,
              output: {
                userId: job.input.userId,
                permissions: ["read", "write"],
              },
            }),
          );
        },
      },
      "process-with-blockers": {
        attemptHandler: async ({ job, applyJobOutcome }) => {
          const [userBlocker, permBlocker] = job.blockers;
          await new Promise((r) => setTimeout(r, 40));
          stateAdapter.withTransaction((ctx) =>
            applyJobOutcome({
              ...ctx,
              output: {
                taskId: job.input.taskId,
                result: `${userBlocker.output.name} has ${permBlocker.output.permissions.join(", ")}`,
              },
            }),
          );
        },
      },

      // Scenario 4: Batched work
      "batch-process": {
        attemptHandler: async ({ job, applyJobOutcome }) => {
          let total = 0;
          for (const item of job.input.items) {
            await new Promise((r) => setTimeout(r, 30));
            total += stateAdapter.withTransaction(() => item * 2);
          }
          stateAdapter.withTransaction((ctx) => applyJobOutcome({ ...ctx, output: { total } }));
        },
      },

      // Scenario 5: Failing job
      "might-fail": {
        attemptHandler: async ({ job, applyJobOutcome }) => {
          if (job.input.shouldFail && job.attempt < 2) {
            throw new Error("Simulated failure");
          }
          stateAdapter.withTransaction((ctx) =>
            applyJobOutcome({ ...ctx, output: { success: true as const } }),
          );
        },
        backoffConfig: { initialDelayMs: 100, maxDelayMs: 100 },
      },
    },
  }),
});

await workerRunner.start();

// Run all scenarios
console.log("\n=== OpenTelemetry Observability Showcase ===\n");
console.log("Optional: Run `pnpm tui` in another terminal to view traces\n");

// Scenario 1: Single Job
console.log("--- Scenario 1: Single Job ---");
console.log("One chain, one job, one attempt. Simplest trace structure.\n");
const greetChain = stateAdapter.withTransaction((ctx) =>
  client.createChain({ ...ctx, typeName: "greet", input: { name: "World" } }),
);
const greetResult = await client.awaitChain({ chain: greetChain, timeoutMs: 5000 });
console.log("Result:", greetResult.output);

// Scenario 2: Continuations
console.log("\n--- Scenario 2: Continuations ---");
console.log("validate → process → complete. Chain span contains 3 sequential job spans.\n");
const orderChain = stateAdapter.withTransaction((ctx) =>
  client.createChain({
    ...ctx,
    typeName: "order:validate",
    input: { orderId: "ORD-123" },
  }),
);
const orderResult = await client.awaitChain({ chain: orderChain, timeoutMs: 10000 });
console.log("Result:", orderResult.output);

// Scenario 3: Blockers (fan-out)
console.log("\n--- Scenario 3: Blockers ---");
console.log("Two blockers run in parallel, main job waits. Traces linked across chains.\n");
const blockerChain = stateAdapter.withTransaction((ctx) => {
  const userBlocker = client.createChain({
    ...ctx,
    typeName: "fetch-user",
    input: { userId: "user-1" },
  });
  const permBlocker = client.createChain({
    ...ctx,
    typeName: "fetch-permissions",
    input: { userId: "user-1" },
  });
  return client.createChain({
    ...ctx,
    typeName: "process-with-blockers",
    input: { taskId: "TASK-456" },
    blockers: [userBlocker, permBlocker],
  });
});
const blockerResult = await client.awaitChain({ chain: blockerChain, timeoutMs: 10000 });
console.log("Result:", blockerResult.output);

// Scenario 4: Batched work
console.log("\n--- Scenario 4: Batched Work ---");
console.log(
  "Handler runs one transaction per batch, then finishes in its own. One attempt span, no child spans.\n",
);
const batchChain = stateAdapter.withTransaction((ctx) =>
  client.createChain({
    ...ctx,
    typeName: "batch-process",
    input: { items: [10, 20] },
  }),
);
const batchResult = await client.awaitChain({ chain: batchChain, timeoutMs: 5000 });
console.log("Result:", batchResult.output);

// Scenario 5: Retries
console.log("\n--- Scenario 5: Retries ---");
console.log("First attempt fails, second succeeds. Job span shows multiple attempt spans.\n");
const retryChain = stateAdapter.withTransaction((ctx) =>
  client.createChain({
    ...ctx,
    typeName: "might-fail",
    input: { shouldFail: true },
  }),
);
const retryResult = await client.awaitChain({ chain: retryChain, timeoutMs: 5000 });
console.log("Result:", retryResult.output);

// Scenario 6: Client Completion
console.log("\n--- Scenario 6: Client Completion ---");
console.log(
  "Job completed externally without a worker. One settle span (CLIENT) without queuert.worker.id, ending right away.\n",
);
const approvalChain = stateAdapter.withTransaction((ctx) =>
  client.createChain({
    ...ctx,
    typeName: "awaiting-approval",
    input: { requestId: "REQ-789" },
  }),
);
const approvalResult = stateAdapter.withTransaction((ctx) =>
  client.applyJobOutcome({
    ...ctx,
    job: { id: approvalChain.id, typeName: "awaiting-approval" },
    output: { approved: true, approvedBy: "admin" },
  }),
);
console.log("Result:", approvalResult.output);

console.log("\n" + "=".repeat(45));
console.log("All scenarios completed.");
console.log("=".repeat(45));

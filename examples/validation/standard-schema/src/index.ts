import { createSqliteStateAdapter } from "@queuert/sqlite";
import Database from "better-sqlite3";
import { createBetterSqlite3StateProvider } from "example-sqlite-state-better-sqlite3/provider";
import {
  JobTypeValidationError,
  createClient,
  createProcessors,
  createWorkerRunner,
} from "queuert";

import { notificationJobTypes } from "./notification-job-types.ts";
import { orderJobTypes } from "./order-job-types.ts";
import { reportJobTypes } from "./report-job-types.ts";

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
  jobTypes: [orderJobTypes, notificationJobTypes, reportJobTypes],
});
// #endregion

await using workerRunner = createWorkerRunner({
  client,
  processors: [
    createProcessors({
      client,
      jobTypes: orderJobTypes,
      processors: {
        "orders.place-order": {
          attemptHandler: async ({ job, applyJobOutcome }) => {
            stateAdapter.withTransaction((ctx) =>
              applyJobOutcome({
                ...ctx,
                continueWith: {
                  typeName: "orders.confirm-order",
                  input: { orderId: job.input.orderId },
                },
              }),
            );
          },
        },
        "orders.confirm-order": {
          attemptHandler: async ({ applyJobOutcome }) => {
            stateAdapter.withTransaction((ctx) =>
              applyJobOutcome({ ...ctx, output: { confirmedAt: new Date().toISOString() } }),
            );
          },
        },
      },
    }),
    createProcessors({
      client,
      jobTypes: notificationJobTypes,
      processors: {
        "notifications.send-email": {
          attemptHandler: async ({ job, applyJobOutcome }) => {
            console.log(`Sending "${job.input.subject}" to ${job.input.to}`);
            stateAdapter.withTransaction((ctx) =>
              applyJobOutcome({ ...ctx, output: { messageId: `message-${job.id}` } }),
            );
          },
        },
      },
    }),
    createProcessors({
      client,
      jobTypes: reportJobTypes,
      processors: {
        "reports.order-summary": {
          attemptHandler: async ({ job, applyJobOutcome }) => {
            const [, ...orders] = job.blockers;
            stateAdapter.withTransaction((ctx) =>
              applyJobOutcome({ ...ctx, output: { orderCount: orders.length } }),
            );
          },
        },
      },
    }),
  ],
});
await workerRunner.start();

// #region chains
const reportChain = stateAdapter.withTransaction((ctx) => {
  const orderChains = ["order-1", "order-2"].map((orderId) =>
    client.createChain({
      ...ctx,
      typeName: "orders.place-order",
      input: { orderId, email: "buyer@example.com" },
    }),
  );
  const emailChain = client.createChain({
    ...ctx,
    typeName: "notifications.send-email",
    input: { to: "team@example.com", subject: "Daily orders" },
  });
  return client.createChain({
    ...ctx,
    typeName: "reports.order-summary",
    input: { day: "2026-12-09" },
    blockers: [emailChain, ...orderChains],
  });
});

const report = await client.awaitChain({ chain: reportChain, timeoutMs: 5000 });
console.log("Report:", report.output);
// #endregion

// #region invalid-input
try {
  stateAdapter.withTransaction((ctx) =>
    client.createChain({
      ...ctx,
      typeName: "orders.place-order",
      input: { orderId: "order-3", email: "not-an-email" },
    }),
  );
} catch (error) {
  if (!(error instanceof JobTypeValidationError)) throw error;
  console.log(`Rejected ${error.typeName} (${error.code}):`, (error.cause as Error).message);
}
// #endregion

// #region describe
const summary = client
  .describeJobTypes()
  .find((jobType) => jobType.typeName === "reports.order-summary");
console.log("Blockers of reports.order-summary:", JSON.stringify(summary?.blockers, null, 2));
// #endregion

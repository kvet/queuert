/**
 * OpenTelemetry Collector Showcase
 *
 * Sends Queuert traces from two services to an OpenTelemetry Collector whose config knows nothing
 * about Queuert: it keeps spans that carry `messaging.system.name`, derives per-destination
 * metrics with the `spanmetrics` connector and producer → consumer edges with the `servicegraph`
 * connector, the same pipeline a Kafka or SQS workload would use.
 *
 * Services:
 * - checkout-api: creates chains and approves refunds (settle)
 * - fulfillment-worker: runs the worker (process)
 */

import { setTimeout as sleep } from "node:timers/promises";

import { createSqliteStateAdapter } from "@queuert/sqlite";
import Database from "better-sqlite3";
import { createBetterSqlite3StateProvider } from "example-sqlite-state-better-sqlite3/provider";
import {
  createClient,
  createInProcessNotifyAdapter,
  createProcessors,
  createWorkerRunner,
  defineJobTypes,
  typed,
} from "queuert";

import { collector, isCollectorRunning } from "./collector.ts";
import { printMessagingMetrics, readMetrics, waitForRun } from "./report.ts";
import { createServiceTelemetry } from "./telemetry.ts";

class PaymentDeclinedError extends Error {
  override name = "PaymentDeclinedError";
}

const jobTypes = defineJobTypes({
  "order:validate": {
    entry: true,
    input: typed<{ orderId: number }>(),
    output: typed<null>(),
    continueWith: typed<{ typeName: "order:charge" }>(),
  },
  "order:charge": {
    input: typed<{ orderId: number }>(),
    output: typed<{ charged: true }>(),
  },
  "email:send": {
    entry: true,
    input: typed<{ to: string }>(),
    output: typed<null>(),
  },
  "report:render": {
    entry: true,
    input: typed<{ reportId: number }>(),
    output: typed<null>(),
  },
  "refund:approve": {
    entry: true,
    input: typed<{ refundId: number }>(),
    output: typed<{ approved: boolean }>(),
  },
});

const collectorRunning = await isCollectorRunning();
if (!collectorRunning) {
  console.log("No Collector found: run `pnpm ui` in another terminal to see the derived metrics.");
}

await using telemetry = new AsyncDisposableStack();
const api = telemetry.use(createServiceTelemetry("checkout-api", collector.otlpHttpEndpoint));
const worker = telemetry.use(
  createServiceTelemetry("fulfillment-worker", collector.otlpHttpEndpoint),
);

using drivers = new DisposableStack();
const db = drivers.adopt(new Database(":memory:"), (db) => {
  db.close();
});
using stateAdapter = createSqliteStateAdapter({
  stateProvider: createBetterSqlite3StateProvider({ db }),
});
stateAdapter.migrateToLatest();
const notifyAdapter = createInProcessNotifyAdapter();

const apiClient = createClient({
  stateAdapter,
  notifyAdapter,
  observabilityAdapter: api.observabilityAdapter,
  jobTypes,
});
const workerClient = createClient({
  stateAdapter,
  notifyAdapter,
  observabilityAdapter: worker.observabilityAdapter,
  jobTypes,
});

await using workerRunner = createWorkerRunner({
  client: workerClient,
  concurrency: 4,
  processors: createProcessors({
    client: workerClient,
    jobTypes,
    backoffConfig: { initialDelayMs: 50, maxDelayMs: 50 },
    processors: {
      "order:validate": {
        attemptHandler: async ({ job, applyJobOutcome }) => {
          await sleep(10);
          stateAdapter.withTransaction((ctx) =>
            applyJobOutcome({
              ...ctx,
              continueWith: { typeName: "order:charge", input: { orderId: job.input.orderId } },
            }),
          );
        },
      },
      "order:charge": {
        attemptHandler: async ({ job, applyJobOutcome }) => {
          await sleep(40);
          if (job.input.orderId % 3 === 0 && job.attempt === 1) {
            throw new PaymentDeclinedError(`Order ${job.input.orderId} declined`);
          }
          stateAdapter.withTransaction((ctx) =>
            applyJobOutcome({ ...ctx, output: { charged: true } }),
          );
        },
      },
      "email:send": {
        attemptHandler: async ({ applyJobOutcome }) => {
          await sleep(5);
          stateAdapter.withTransaction((ctx) => applyJobOutcome({ ...ctx, output: null }));
        },
      },
      "report:render": {
        attemptHandler: async ({ applyJobOutcome }) => {
          await sleep(200);
          stateAdapter.withTransaction((ctx) => applyJobOutcome({ ...ctx, output: null }));
        },
      },
    },
  }),
});
await workerRunner.start();

const metricsBefore = collectorRunning ? await readMetrics(collector.prometheusUrl) : [];
console.log("Running workload...");

const chains = await api.tracer.startActiveSpan("POST /checkout", async (span) => {
  const created = stateAdapter.withTransaction((ctx) => [
    ...Array.from({ length: 9 }, (_, i) =>
      apiClient.createChain({ ...ctx, typeName: "order:validate", input: { orderId: i + 1 } }),
    ),
    ...Array.from({ length: 12 }, (_, i) =>
      apiClient.createChain({
        ...ctx,
        typeName: "email:send",
        input: { to: `user${i}@shop.test` },
      }),
    ),
    ...Array.from({ length: 3 }, (_, i) =>
      apiClient.createChain({ ...ctx, typeName: "report:render", input: { reportId: i + 1 } }),
    ),
  ]);
  span.end();
  return created;
});

const refunds = stateAdapter.withTransaction((ctx) =>
  [1, 2].map((refundId) =>
    apiClient.createChain({ ...ctx, typeName: "refund:approve", input: { refundId } }),
  ),
);
for (const refund of refunds) {
  await api.tracer.startActiveSpan(
    `POST /refunds/${refund.input.refundId}/approve`,
    async (span) => {
      stateAdapter.withTransaction((ctx) =>
        apiClient.applyJobOutcome({
          ...ctx,
          job: { id: refund.id, typeName: "refund:approve" },
          output: { approved: true },
        }),
      );
      span.end();
    },
  );
}

for (const chain of chains) {
  await apiClient.awaitChain({ chain, timeoutMs: 15_000 });
}
await workerRunner.close();

await telemetry.disposeAsync();

if (collectorRunning) {
  console.log("Waiting for the Collector to derive metrics...\n");
  printMessagingMetrics(
    await waitForRun(collector.prometheusUrl, metricsBefore, {
      settles: refunds.length,
      timeoutMs: 30_000,
    }),
  );
  console.log("\nOpen:");
  console.log(`  Grafana     ${collector.grafanaUrl}`);
  console.log(`  Prometheus  ${collector.prometheusUiUrl}`);
  console.log(`  zPages      ${collector.zpagesUrl}`);
}

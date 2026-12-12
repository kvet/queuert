import assert from "node:assert/strict";
import { setTimeout as sleep } from "node:timers/promises";

import { resourceFromAttributes } from "@opentelemetry/resources";
import {
  AggregationTemporality,
  DataPointType,
  InMemoryMetricExporter,
  MeterProvider,
  PeriodicExportingMetricReader,
} from "@opentelemetry/sdk-metrics";
import {
  createClient,
  createHealthDefinitions,
  createInProcessStateAdapter,
  createProcessors,
  createWorkerRunner,
  defineJobTypes,
  type HealthDefinitions,
  mergeHealthDefinitions,
  typed,
} from "queuert";

const SNAPSHOT_INTERVAL_MS = 30_000;

// #hide
const metricExporters: InMemoryMetricExporter[] = [];
const createMetricExporter = (): InMemoryMetricExporter => {
  const exporter = new InMemoryMetricExporter(AggregationTemporality.CUMULATIVE);
  metricExporters.push(exporter);
  return exporter;
};
// #endhide

// #region snapshot
type StateSnapshot = {
  takenAt: number;
  jobTypes: Record<
    string,
    {
      blocked: number;
      pending: number;
      running: number;
      due: number;
      oldestDueAgeMs: number | null;
      liveWorkers: number;
      failing: number;
    }
  >;
  chainTypes: Record<
    string,
    { pending: number; blocked: number; running: number; overdue: number | null }
  >;
  workers: { live: number; expired: number; capacity: number; runningJobs: number };
};

const stateSnapshotJobTypes = defineJobTypes({
  /*
   * queuert.state-snapshot --(schedules the next run)--> queuert.state-snapshot
   */
  "queuert.state-snapshot": {
    entry: true,
    input: typed<null>(),
    output: typed<null>(),
  },
});
// #endregion

const userJobTypes = defineJobTypes({
  "send-welcome-email": {
    entry: true,
    input: typed<{ userId: string }>(),
    output: typed<{ sentAt: string }>(),
  },
});

// #region health-definitions
const userHealth = createHealthDefinitions({
  jobTypes: userJobTypes,
  definitions: {
    "send-welcome-email": { minConsecutiveFailures: 1, chainOverdueMs: 0 },
  },
});

const healthDefinitions: HealthDefinitions = mergeHealthDefinitions([userHealth]);
// #endregion

await using stateAdapter = createInProcessStateAdapter({ mode: "async" });

const client = createClient({ stateAdapter, jobTypes: [stateSnapshotJobTypes, userJobTypes] });

// #region take-snapshot
const takeStateSnapshot = async (): Promise<StateSnapshot> => {
  const now = new Date();
  const [jobTypeNames, chainTypeNames] = await Promise.all([
    client.getJobTypeNames(),
    client.getChainTypeNames(),
  ]);
  const overdueChainTypes = chainTypeNames.filter(
    (typeName) => healthDefinitions[typeName].chainOverdueMs !== undefined,
  );

  const [
    blocked,
    pending,
    running,
    due,
    oldestPending,
    liveWorkersByType,
    failingJobs,
    pendingChains,
    blockedChains,
    runningChains,
    overdueChains,
    workerCounts,
  ] = await Promise.all([
    client.countJobs({
      filters: jobTypeNames.map((typeName) => ({ typeName, status: "blocked" })),
    }),
    client.countJobs({
      filters: jobTypeNames.map((typeName) => ({ typeName, status: "pending" })),
    }),
    client.countJobs({
      filters: jobTypeNames.map((typeName) => ({ typeName, status: "running" })),
    }),
    client.countJobs({
      filters: jobTypeNames.map((typeName) => ({
        typeName,
        status: "pending",
        orderBy: "scheduledAt",
        to: now,
      })),
    }),
    Promise.all(
      jobTypeNames.map(async (typeName) =>
        client.listJobs({
          typeName,
          status: "pending",
          orderBy: "scheduledAt",
          to: now,
          orderDirection: "asc",
          limit: 1,
        }),
      ),
    ),
    client.countWorkers({
      filters: jobTypeNames.map((typeName) => ({ typeName, expired: false })),
    }),
    client.countJobs({
      filters: jobTypeNames.map((typeName) => ({
        typeName,
        minConsecutiveFailures: healthDefinitions[typeName].minConsecutiveFailures,
      })),
    }),
    client.countChains({
      filters: chainTypeNames.map((typeName) => ({ typeName, status: "pending" })),
    }),
    client.countChains({
      filters: chainTypeNames.map((typeName) => ({ typeName, status: "blocked" })),
    }),
    client.countChains({
      filters: chainTypeNames.map((typeName) => ({ typeName, status: "running" })),
    }),
    client.countChains({
      filters: overdueChainTypes.map((typeName) => ({
        typeName,
        orderBy: "dueSince",
        to: new Date(now.getTime() - healthDefinitions[typeName].chainOverdueMs!),
      })),
    }),
    client.countWorkers({ filters: [{ expired: false }, { expired: true }] }),
  ]);

  let capacity = 0;
  let runningJobs = 0;
  let cursor: string | undefined;
  do {
    const page = await client.listWorkers({
      expired: false,
      ...(cursor != null ? { cursor } : {}),
    });
    capacity += page.items.reduce((sum, worker) => sum + worker.concurrency, 0);
    const workerJobs = await client.countWorkerJobs({
      filters: page.items.map((worker) => ({ workerId: worker.id })),
    });
    runningJobs += workerJobs.reduce((sum, count) => sum + count.count, 0);
    cursor = page.nextCursor ?? undefined;
  } while (cursor);

  return {
    takenAt: now.getTime(),
    jobTypes: Object.fromEntries(
      jobTypeNames.map((typeName, index) => {
        const oldest = oldestPending[index].items[0];
        return [
          typeName,
          {
            blocked: blocked[index].count,
            pending: pending[index].count,
            running: running[index].count,
            due: due[index].count,
            oldestDueAgeMs:
              oldest === undefined ? null : now.getTime() - oldest.scheduledAt.getTime(),
            liveWorkers: liveWorkersByType[index].count,
            failing: failingJobs[index].count,
          },
        ];
      }),
    ),
    chainTypes: Object.fromEntries(
      chainTypeNames.map((typeName, index) => {
        const overdueIndex = overdueChainTypes.indexOf(typeName);
        return [
          typeName,
          {
            pending: pendingChains[index].count,
            blocked: blockedChains[index].count,
            running: runningChains[index].count,
            overdue: overdueIndex === -1 ? null : overdueChains[overdueIndex].count,
          },
        ];
      }),
    ),
    workers: {
      live: workerCounts[0].count,
      expired: workerCounts[1].count,
      capacity,
      runningJobs,
    },
  };
};

// #endregion

// #region export-snapshot
const exportStateSnapshot = async (snapshot: StateSnapshot): Promise<void> => {
  const meterProvider = new MeterProvider({
    resource: resourceFromAttributes({ "service.name": "queuert-state" }),
    readers: [
      new PeriodicExportingMetricReader({
        exporter: createMetricExporter(),
        exportIntervalMillis: SNAPSHOT_INTERVAL_MS,
      }),
    ],
  });
  const meter = meterProvider.getMeter("queuert-state");
  const takenAt = meter.createGauge("queuert.state.snapshot.taken_at", { unit: "s" });
  const jobCount = meter.createGauge("queuert.state.job.count");
  const jobDue = meter.createGauge("queuert.state.job.due");
  const jobWait = meter.createGauge("queuert.state.job.wait", { unit: "s" });
  const jobWorkers = meter.createGauge("queuert.state.job.workers");
  const jobFailing = meter.createGauge("queuert.state.job.failing");
  const chainCount = meter.createGauge("queuert.state.chain.count");
  const chainOverdue = meter.createGauge("queuert.state.chain.overdue");
  const workerCount = meter.createGauge("queuert.state.worker.count");
  const workerUtilization = meter.createGauge("queuert.state.worker.utilization");

  takenAt.record(snapshot.takenAt / 1000);
  for (const [typeName, job] of Object.entries(snapshot.jobTypes)) {
    const type = { "queuert.job.type": typeName };
    for (const status of ["blocked", "pending", "running"] as const) {
      jobCount.record(job[status], { ...type, "queuert.job.status": status });
    }
    jobDue.record(job.due, type);
    jobWait.record((job.oldestDueAgeMs ?? 0) / 1000, type);
    jobWorkers.record(job.liveWorkers, type);
    jobFailing.record(job.failing, type);
  }
  for (const [typeName, chain] of Object.entries(snapshot.chainTypes)) {
    const type = { "queuert.chain.type": typeName };
    for (const status of ["pending", "blocked", "running"] as const) {
      chainCount.record(chain[status], { ...type, "queuert.chain.status": status });
    }
    if (chain.overdue !== null) chainOverdue.record(chain.overdue, type);
  }
  workerCount.record(snapshot.workers.live, { "queuert.worker.state": "live" });
  workerCount.record(snapshot.workers.expired, { "queuert.worker.state": "expired" });
  workerUtilization.record(
    snapshot.workers.capacity === 0 ? 0 : snapshot.workers.runningJobs / snapshot.workers.capacity,
  );

  await meterProvider.shutdown();
};
// #endregion

// #region processor
const stateSnapshotProcessors = createProcessors({
  client,
  jobTypes: stateSnapshotJobTypes,
  processors: {
    "queuert.state-snapshot": {
      attemptHandler: async ({ applyJobOutcome }) => {
        await exportStateSnapshot(await takeStateSnapshot());

        await stateAdapter.withTransaction(async (txCtx) => {
          await applyJobOutcome({ ...txCtx, output: null });

          await client.createChain({
            ...txCtx,
            typeName: "queuert.state-snapshot",
            input: null,
            schedule: { afterMs: SNAPSHOT_INTERVAL_MS },
            deduplication: { key: "queuert.state-snapshot", scope: "incomplete" },
          });
        });
      },
    },
  },
});
// #endregion

const userProcessors = createProcessors({
  client,
  jobTypes: userJobTypes,
  backoffConfig: { initialDelayMs: 60_000, maxDelayMs: 60_000 },
  processors: {
    "send-welcome-email": {
      attemptHandler: async ({ job, applyJobOutcome }) => {
        if (job.input.userId === "mallory") {
          throw new Error("Mailbox unavailable");
        }
        await stateAdapter.withTransaction(async (txCtx) =>
          applyJobOutcome({ ...txCtx, output: { sentAt: new Date().toISOString() } }),
        );
      },
    },
  },
});

await using workerRunner = createWorkerRunner({
  client,
  processors: [stateSnapshotProcessors, userProcessors],
});
await workerRunner.start();

const [aliceChain, malloryChain] = await stateAdapter.withTransaction(async (txCtx) =>
  client.createChains({
    ...txCtx,
    items: [
      { typeName: "send-welcome-email", input: { userId: "alice" } },
      { typeName: "send-welcome-email", input: { userId: "mallory" } },
      { typeName: "send-welcome-email", input: { userId: "dave" }, schedule: { afterMs: 60_000 } },
    ],
  }),
);
await client.awaitChain({ chain: aliceChain, timeoutMs: 5000 });
while ((await client.getJob({ id: malloryChain.id }))?.consecutiveFailures !== 1) {
  await sleep(10);
}

// #region schedule-first-run
const scheduleStateSnapshot = async () =>
  stateAdapter.withTransaction(async (txCtx) =>
    client.createChain({
      ...txCtx,
      typeName: "queuert.state-snapshot",
      input: null,
      deduplication: { key: "queuert.state-snapshot", scope: "incomplete" },
    }),
  );
// #endregion

const snapshotChain = await scheduleStateSnapshot();
await client.awaitChain({ chain: snapshotChain, timeoutMs: 5000 });

const [exported] = metricExporters[0].getMetrics();
assert.equal(exported.resource.attributes["service.name"], "queuert-state");
const pointsOf = (name: string) =>
  exported.scopeMetrics
    .flatMap((scopeMetrics) => scopeMetrics.metrics)
    .filter((metric) => metric.descriptor.name === name)
    .flatMap((metric) => (metric.dataPointType === DataPointType.GAUGE ? metric.dataPoints : []))
    .map((point) => ({ attributes: point.attributes, value: point.value }));

const emailType = { "queuert.job.type": "send-welcome-email" };
assert.deepEqual(
  pointsOf("queuert.state.job.count").filter(
    (point) => point.attributes["queuert.job.type"] === "send-welcome-email",
  ),
  [
    { attributes: { ...emailType, "queuert.job.status": "blocked" }, value: 0 },
    { attributes: { ...emailType, "queuert.job.status": "pending" }, value: 2 },
    { attributes: { ...emailType, "queuert.job.status": "running" }, value: 0 },
  ],
);
assert.deepEqual(pointsOf("queuert.state.job.failing"), [
  { attributes: { "queuert.job.type": "queuert.state-snapshot" }, value: 0 },
  { attributes: emailType, value: 1 },
]);
const emailChainType = { "queuert.chain.type": "send-welcome-email" };
assert.deepEqual(
  pointsOf("queuert.state.chain.count").filter(
    (point) => point.attributes["queuert.chain.type"] === "send-welcome-email",
  ),
  [
    { attributes: { ...emailChainType, "queuert.chain.status": "pending" }, value: 1 },
    { attributes: { ...emailChainType, "queuert.chain.status": "blocked" }, value: 0 },
    { attributes: { ...emailChainType, "queuert.chain.status": "running" }, value: 1 },
  ],
);
assert.deepEqual(pointsOf("queuert.state.chain.overdue"), [
  { attributes: { "queuert.chain.type": "send-welcome-email" }, value: 1 },
]);
assert.deepEqual(pointsOf("queuert.state.worker.utilization"), [{ attributes: {}, value: 1 }]);

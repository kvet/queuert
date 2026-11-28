# Built-in state metrics

Ship the state snapshot as a slice plus two scheduling helpers, the way built-in cleanup ([builtin-cleanup.md](builtin-cleanup.md)) ships cleanup, so users export the live state of the job table as OpenTelemetry gauges without copying the State metrics guide's job type, handler and gauge registration, and install the recurring snapshot without touching `createChain` or the chain identity machinery.

## Problem

The `ObservabilityAdapter` only emits events, so it sees transitions and misses state: work that is due and not picked up, work no live worker takes, how busy the workers are, and work that keeps failing or runs past its limit. A histogram such as `queuert.chain.duration` records a chain only when it completes, so it never sees chains that have not completed.

The State metrics guide (`docs/src/content/docs/guides/state-metrics.mdx`, `examples/guides/src/state-metrics.ts`) solves this in user land with a ~300-line example: a snapshot job type, a handler that counts the state, a gauge registration on a per-run meter provider, a self-rescheduling processor and a first-run call. Every deployment that wants the gauges copies all of it. Only the meter provider, the health definitions, the interval and the types to cover vary.

## Solution

Four exports, from a dedicated `@queuert/otel/state-metrics` entrypoint:

1. **`createStateMetricsJobTypes()`** — job-type registry, mounted on the client via array merge.
2. **`createStateMetricsProcessors({ client, createMeterProvider, healthDefinitions?, attemptMiddleware? })`** — the processor slice, mounted on the worker via array merge. Execution mechanics and the code-level inputs only.
3. **`scheduleStateMetrics({ ...txCtx, txHooks, client, intervalMs, typeNames? })`** — upsert the recurring snapshot schedule.
4. **`unscheduleStateMetrics({ ...txCtx, txHooks, client })`** — cancel it.

As in cleanup, policy (how often, which types) lives on the **schedule**, and mechanics (where gauges are exported, middleware) live on the **processor**. The health definitions also live on the processor: they are code typed against the client's job types and shared with `createDashboard`, not data a schedule should copy. `stateMetricsJobTypeName` and the input type are not exported; the helpers absorb every place a user would need them.

### Export location

`@queuert/otel` already peers on `@opentelemetry/api` and owns the `queuert.*` metric names, so the built-in lives there and `queuert` keeps no OpenTelemetry dependency. A subpath keeps the observability adapter's main entry lean, matching the `queuert/cleanup` precedent.

### Job types factory

```ts
export function createStateMetricsJobTypes() {
  return createJobTypes<{
    "__queuert/state-metrics": { entry: true; input: StateMetricsJobInput; output: null };
  }>({/* validate a positive finite intervalMs and, when given, a non-empty typeNames */});
}
```

`createJobTypes` for the same reason as cleanup: the built-in brings its own runtime validation and merges with both no-op and validated user registries.

### Processor factory

```ts
createStateMetricsProcessors({ client, createMeterProvider, healthDefinitions, attemptMiddleware });
```

- **`client`** — required; the superset check that catches processors mounted without `createStateMetricsJobTypes()` on the client, and the reads the snapshot runs through.
- **`createMeterProvider`** — required; returns a fresh provider for one run: an `@opentelemetry/api` `MeterProvider` with a `shutdown(): Promise<void>`, which the SDK's `MeterProvider` satisfies. The user builds it with a resource that names no pod (`service.name` only) and their exporter. A new provider per run is what makes one series per fleet: shutting it down exports once, and nothing keeps re-exporting values from a pod that no longer runs the snapshot. Taking a factory keeps the SDK and the exporter choice in user code, with only `@opentelemetry/api` as a peer.
- **`healthDefinitions`** — one slice or an array from `createHealthDefinitions`, merged with `mergeHealthDefinitions`, the same input `createDashboard` takes. Without it, the failing and overdue gauges are not recorded.
- **`attemptMiddleware`** — this slice's middleware chain, so the built-in satisfies a worker configured with `requiredAttemptMiddleware`.

### One schedule per state

`scheduleStateMetrics` takes no `name`, unlike `scheduleCleanup`. Two cleanup schedules sweep disjoint types with their own retention; two snapshot schedules would record the same gauge series from two runs and overwrite each other. The schedule is a chain with the fixed identity key `__queuert/state-metrics`, `scope: "running"`, and its input carries `{ intervalMs, typeNames? }`. `typeNames` is typed against the client's job type names and narrows the per-type gauges; omitting it covers every job and chain type `getJobTypeNames` and `getChainTypeNames` return.

### `scheduleStateMetrics` is an upsert

It runs at every boot, so it follows cleanup's read, compare, swap without resetting the timer:

```ts
const identity = { key: "__queuert/state-metrics", scope: "running" } as const;

const existing = await client.getChain({ ...txCtx, identity, lock: "exclusive" });
if (!existing) {
  await client.createChain({ ...txCtx, txHooks, identity /* new schedule */ });
} else if (configDiffers(existing.input, next)) {
  await client.deleteChain({ ...txCtx, txHooks, id: existing.id });
  await client.createChain({ ...txCtx, txHooks, identity /* new schedule */ });
}
// config unchanged → no-op: no delete, no timer reset
```

The absent-row race between two boots is caught by the `running`-scope unique index, and deleting a schedule while a run executes is safe for the same reasons as cleanup: the run's `complete` misses, so the deleted schedule does not self-reschedule, and the worker logs one `workerError`. `unscheduleStateMetrics` is that delete alone.

### The handler

```ts
"__queuert/state-metrics": {
  attemptHandler: async ({ signal, job, complete }) => {
    const { intervalMs, typeNames } = job.input;
    const snapshot = await takeStateSnapshot({ client, healthDefinitions, typeNames, signal });
    await exportStateSnapshot(createMeterProvider(), snapshot);

    return withTxHooks(async (txHooks) =>
      withTransaction(async (txCtx) => {
        const completedJob = await complete({ ...txCtx, txHooks, output: null });
        await client.createChain({ ...txCtx, txHooks,
          typeName: "__queuert/state-metrics", input: job.input,
          schedule: { afterMs: intervalMs },
          identity: { key: "__queuert/state-metrics", scope: "running" } });
        return completedJob;
      }));
  },
}
```

`takeStateSnapshot` and `exportStateSnapshot` are the guide's `take-snapshot` and `export-snapshot` regions, unchanged in what they count and record. The export runs before the transaction, so a failed export throws and the attempt is rescheduled with backoff instead of completing without exporting. The snapshot only reads, so it needs no `fence`: a lost attempt at most exports one extra snapshot, which the next one overwrites. The self-reschedule is a new chain after `complete` in one transaction, as in cleanup.

### Gauges

The same twelve the guide records, all on the meter named `queuert-state`:

- **`queuert.state.snapshot.taken_at`** (s) — when the snapshot was taken, so an alert on it falling behind catches the schedule stopping
- **`queuert.state.job.count`** by `queuert.job.type`, `queuert.job.status` — blocked, pending and running jobs
- **`queuert.state.job.due`** by type — pending jobs whose `scheduledAt` has passed; a reschedule moves it forward, so a backing-off job is not due
- **`queuert.state.job.wait`** (s) by type — the age of the oldest due job
- **`queuert.state.job.workers`** by type — live workers that process the type; with `job.due` it shows work no worker takes
- **`queuert.state.job.failing`** by type — for types with a `minConsecutiveFailures`, their own or the `healthDefault`'s, which measures every type from its first failure unless a slice sets it. Failing is a separate gauge rather than a `status` value because it cuts across statuses, so `count` stays summable across `status`
- **`queuert.state.chain.count`** by `queuert.chain.type`, `queuert.chain.status` — running chains, mirroring `job.count`: completed chains are history whose count tracks cleanup and stops at `countCap`
- **`queuert.state.chain.overdue`** by `queuert.chain.type` — for entry types with `chainOverdueMs`
- **`queuert.state.worker.count`** by `queuert.worker.state` (`live`, `expired`) and **`queuert.state.worker.utilization`** — the live workers' running jobs over their summed `concurrency`, so jobs still held by an expired worker don't read as load; per type it would not be exact, because a worker's concurrency is shared by all its types

Every count stops at the state adapter's `countCap`, so a large backlog reads as a lower bound. A collector that adds pod attributes, such as the Kubernetes attributes processor, splits the series again and has to leave the `queuert-state` service out.

### User setup

```ts
import {
  createStateMetricsJobTypes,
  createStateMetricsProcessors,
  scheduleStateMetrics,
} from "@queuert/otel/state-metrics";

const client = createClient({
  stateAdapter,
  notifyAdapter,
  jobTypes: [createStateMetricsJobTypes(), createCleanupJobTypes(), myJobTypes],
});

const workerRunner = createWorkerRunner({
  client,
  processors: [
    createStateMetricsProcessors({
      client,
      healthDefinitions: [ordersHealth, billingHealth],
      createMeterProvider: () =>
        new MeterProvider({
          resource: resourceFromAttributes({ "service.name": "queuert-state" }),
          readers: [new PeriodicExportingMetricReader({ exporter: new OTLPMetricExporter() })],
        }),
    }),
    createCleanupProcessors({ client }),
    myProcessors,
  ],
});

await withTxHooks((txHooks) =>
  sql.begin((txSql) => scheduleStateMetrics({ sql: txSql, txHooks, client, intervalMs: 30_000 })),
);
```

Completed snapshot chains are left to cleanup, like any other chain.

## Dependencies

Requires [chain-identity.md](chain-identity.md) for `getChain({ identity })` and the post-completion self-reschedule, the same dependency as built-in cleanup. Locked client reads (`lock: "exclusive"`) have shipped.

## Docs

The State metrics guide becomes: mount the slice with a meter provider factory, `scheduleStateMetrics` / `unscheduleStateMetrics`, the gauge catalogue and the alerts it supports, and "write your own" for extra gauges. The Health guide keeps owning the definitions the processor takes. Once the processor folds the snapshot in and takes one slice or an array of slices like `createDashboard`, `mergeHealthDefinitions` has no caller outside them and becomes internal, the way `mergeProcessors` is internal to `createWorkerRunner`. The snapshot job type, the handler and the first-run call disappear from the guide, and `examples/guides/src/state-metrics.ts` shrinks to the setup above.

## Tests

- A run records every gauge once per type and exports once; the provider is shut down even when recording throws.
- Failing and overdue gauges appear only for types their health definitions cover, and not at all without `healthDefinitions`.
- `typeNames` narrows the per-type gauges; omitting it covers every job and chain type in the state.
- A failed export reschedules the attempt and does not complete or self-reschedule.
- The handler self-reschedules a new chain `intervalMs` out, carrying the same input.
- `scheduleStateMetrics` is a no-op when config is unchanged (no delete, timer not reset); changed config replaces the schedule; concurrent boots converge to one chain.
- Deleting a running schedule surfaces one benign `workerError` and no reschedule; `unscheduleStateMetrics` stops the recurrence.
- Invalid input (non-positive or non-finite `intervalMs`, empty `typeNames`) fails validation.
- Mounting the processors without `createStateMetricsJobTypes()` on the client is a type error; `typeNames` outside the client's job types is a type error.
- User middleware is invoked around the handler.

## Open questions

1. **Dashboard source.** The snapshot is not stored, so the dashboard keeps querying live; storing it as the job's output would let the type pages read it, at the cost of a growing history that cleanup has to sweep.
2. **One adapter call.** A snapshot is one batched count call per question across all types, one `listJobs` per type for the oldest due job, and the `listWorkers` pages with one `countWorkerJobs` call each. Whether that justifies a `getStateSnapshot`-style state adapter method.

# Built-in state metrics

The state snapshot ships as a slice, the way built-in cleanup ([builtin-cleanup.md](builtin-cleanup.md)) ships cleanup, so users export the live state of jobs, chains and workers as OpenTelemetry gauges without writing a snapshot job type, handler or gauge registration. The schedule is a recurrence ([chain-policies/recurrence.md](chain-policies/recurrence.md)); this is slice 3 of [chain policies](chain-policies/README.md).

## Problem

The `ObservabilityAdapter` only emits events, so it sees transitions and misses state: work that is due and not picked up, work no live worker takes, how busy the workers are, and work that keeps failing or runs past its limit. A histogram such as `queuert.chain.duration` records a chain only when it completes, so it never sees chains that have not completed. Every deployment that wants these gauges would otherwise copy the same snapshot job; only the meter provider, the health definitions, the interval and the types to cover vary.

## Solution

Two exports, from `@queuert/otel` next to `createOtelObservabilityAdapter`:

1. **`defineStateMetricsJobTypes()`** — the job-type registry of `queuert/state-metrics`, mounted on the client via array merge.
2. **`createStateMetricsProcessors({ client, createMeterProvider, healthDefinitions?, attemptMiddleware? })`** — the processor slice, mounted on the worker runner via array merge. Execution mechanics and code-level inputs only.

Policy (how often, which types) lives on the series of the recurring chain type `queuert/state-metrics`, set with `client.setRecurrence`, and mechanics (where gauges are exported, health definitions, middleware) live on the processor. The health definitions are code typed against the client's job types and shared with `createDashboard`, not data a recurrence should copy. There are no snapshot-specific scheduling functions: the client's recurrence methods set, pause and delete the series like any other, and rescheduling its unstarted occurrence runs it now, from code or the dashboard.

### Export location

`@queuert/otel` already peers on `@opentelemetry/api` and owns the `queuert.*` metric names, so the built-in lives there and `queuert` keeps no OpenTelemetry dependency. It is exported from the package's index: it needs nothing the package does not already peer on, since the user passes the `MeterProvider`, so a subpath would only add an import path to remember. It opens the transaction that completes a run through `getHelpers(client).runInTransaction` from `queuert/internal`.

### Job types

`defineCustomJobTypes` with one entry type, `queuert/state-metrics`, declared `recurrence: true` with the default `overlap: "skip"`, input `{ typeNames: string[] | null }` and output `null`. `encodeInput` rejects a `typeNames` that is neither `null` nor a non-empty array of strings, which the client reports as `JobTypeValidationError`. The job takes no blockers and does not continue.

The registry passes `describeJobType`, so `client.describeJobTypes()` and the dashboard show `queuert/state-metrics` like a validated user type: `entry: true`, an input JSON Schema whose `typeNames` is `null` or a non-empty array of strings, an output schema of `{ type: "null" }`, no continuation references and no blocker positions. The schema is written by hand next to the encoder.

### Processors

- **`client`** — required; its type must include `defineStateMetricsJobTypes()`, a type error otherwise. The snapshot reads through its public read methods.
- **`createMeterProvider`** — required; returns a fresh `@opentelemetry/api` `MeterProvider` with a `shutdown(): Promise<void>` per run, which the SDK's `MeterProvider` satisfies. The user builds it with a resource that names no pod (`service.name` only) and their exporter. A new provider per run is what makes one series per fleet: shutting it down exports once, and nothing keeps re-exporting values from a pod that no longer runs the snapshot.
- **`healthDefinitions`** — one slice or an array from `createHealthDefinitions`, typed and merged like `createDashboard`'s. Without it, the failing and overdue gauges are not recorded.
- **`attemptMiddleware`** — this slice's middleware, so the built-in satisfies a worker configured with `requiredAttemptMiddleware`.

### One recurrence per state

The type is declared `recurrence: true`, so it has one series and no key, unlike cleanup: two snapshot schedules would record the same gauge series from two runs and overwrite each other. `typeNames` is `string[]`, since the built-in type can't know the client's job types, and narrows the per-type gauges to the job and chain types in the state that it lists; omitting it covers every type `getJobTypeNames` and `getChainTypeNames` return, the `queuert/*` ones included.

Being a recurrence gives the schedule its semantics for free: `setRecurrence` with an unchanged schedule and `typeNames` writes nothing, so the call is safe on every boot and never resets the timer; a changed one updates the unstarted run; and runs never overlap. `deleteRecurrence` deletes the series and its unstarted run; a run already executing finishes and is not followed.

### The handler

```ts
attemptHandler: async ({ job, applyJobOutcome }) => {
  const snapshot = await takeStateSnapshot({
    client,
    healthDefinitions,
    typeNames: job.input.typeNames,
  });
  await exportStateSnapshot(createMeterProvider(), snapshot);
  await stateAdapter.withTransaction((txCtx) => applyJobOutcome({ ...txCtx, output: null }));
};
```

- **Snapshot.** One batched count call per question with one filter per type (`countJobs`, `countChains`, `countWorkers`), one `getQueueKey` without a key per wait queue the client knows, one paused-series count per recurring chain type it knows, one `listJobs` per job type for its oldest due job, and the live `listWorkers` pages with one `countWorkerJobs` call each.
- **Export.** The gauges are recorded on the provider's `queuert-state` meter, and the provider is shut down in a `finally`, so it is shut down even when recording throws.
- **Failure.** The run completes only after `shutdown` resolves. A run whose counting or recording throws, or whose `shutdown` rejects, is rescheduled with the processor's backoff; it stays the series' occurrence, so the series holds until it succeeds. The SDK's `PeriodicExportingMetricReader` reports a failed export to the global error handler and resolves `shutdown`, so the guide says that with it a failed export completes the run.
- **No fence.** The snapshot only reads, so a lost attempt at most exports one extra snapshot, which the next one overwrites.
- **No self-reschedule.** The completion refills the recurrence with the next run at the first due time after it completed.

### Gauges

Thirteen, on the meter named `queuert-state`, listed on the OpenTelemetry metrics page under "State gauges":

- **`queuert.state.snapshot.taken_at`** (s) — when the snapshot was taken, so an alert on it falling behind catches the schedule stopping
- **`queuert.state.job.count`** by `queuert.job.type`, `queuert.job.status` — blocked, gated, pending and running jobs
- **`queuert.state.job.due`** by type — pending jobs whose `scheduledAt` has passed; a reschedule moves it forward, so a backing-off job is not due
- **`queuert.state.job.wait`** (s) by type — the age of the oldest due job
- **`queuert.state.job.workers`** by type — live workers that process the type; with `job.due` it shows work no worker takes
- **`queuert.state.job.failing`** by type — with health definitions, for every type, by its own or the `healthDefault`'s `minConsecutiveFailures`. Failing is a separate gauge rather than a `status` value because it cuts across statuses, so `count` stays summable across `status`
- **`queuert.state.chain.count`** by `queuert.chain.type`, `queuert.chain.status` — running chains: completed chains are history whose count tracks cleanup and stops at `countCap`
- **`queuert.state.chain.overdue`** by `queuert.chain.type` — for entry types with `chainOverdueMs`
- **`queuert.state.worker.count`** by `queuert.worker.state` (`live`, `expired`) and **`queuert.state.worker.utilization`** — the live workers' running jobs over their summed `concurrency`, so jobs still held by an expired worker don't read as load; per type it would not be exact, because a worker's concurrency is shared by all its types
- **`queuert.state.queue.parked`** by `queuert.policy.name` — chains parked by a wait queue, across its keys
- **`queuert.state.queue.used`** by `queuert.policy.name` — what a wait queue's admitted chains hold, across its keys; with named limits, also by `queuert.queue.limit`
- **`queuert.state.recurrence.paused`** by `queuert.chain.type` — paused series of a recurring chain type

The two queue gauges come with [wait queues](chain-policies/wait-queues.md); until then the snapshot records eleven.

Every count stops at the state adapter's `countCap`, so a large backlog reads as a lower bound. A collector that adds pod attributes, such as the Kubernetes attributes processor, splits the series again and has to leave the `queuert-state` service out.

### Counts

The policy gauges cover every wait queue and recurring chain type in the client's registries, so the processor takes no list of them. A queue's parked and used totals come from `getQueueKey` without a key. Paused series are counted through the recurrence state adapter, per chain type. Both stop at the state adapter's `countCap`.

### User setup

```ts
import { defineStateMetricsJobTypes, createStateMetricsProcessors } from "@queuert/otel";

const client = createClient({
  stateAdapter,
  jobTypes: [defineStateMetricsJobTypes(), myJobTypes],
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
          readers: [
            new PeriodicExportingMetricReader({
              exporter: new OTLPMetricExporter(),
            }),
          ],
        }),
    }),
    myProcessors,
  ],
});

await sql.begin(async (txSql) => {
  await client.setRecurrence({
    sql: txSql,
    typeName: "queuert/state-metrics",
    schedule: { everyMs: 30_000 },
    input: { typeNames: null },
  });
});
```

Completed snapshot chains are left to cleanup, like any other chain.

## Docs

The State metrics guide mounts the slices, manages the snapshot's series with the recurrence methods, describes a run and its failure modes, links the gauge catalogue on the OpenTelemetry metrics page with the alerts it supports, and points at writing your own snapshot for extra gauges. The Health guide keeps owning the definitions the processor takes, and `examples/guides/src/state-metrics.ts` is the setup above over the in-process adapter. `mergeHealthDefinitions` stays public: the Health guide and the dashboard still document it.

## Tests

`packages/otel/src/specs/state-metrics.spec.ts`, on the in-process adapter with an in-memory metric exporter:

- A run records every gauge once per type and exports once, on a fresh provider per run; its completion refills the series one interval out with the same input.
- Failing and overdue gauges appear only with health definitions, overdue only for types with `chainOverdueMs`; `typeNames` narrows the per-type gauges, and omitting it covers every job and chain type in the state.
- The provider is shut down when recording throws, and the run is rescheduled with backoff without a next run; a rejected `shutdown` fails the run too.
- `setRecurrence` with invalid input fails with `JobTypeValidationError`; the recurrence semantics themselves are tested in the recurrence slice.
- The slice's middleware runs around the handler.
- `client.describeJobTypes()` lists `queuert/state-metrics` as described, with the input schema above.

`state-metrics.types.spec.ts` checks that a client without `defineStateMetricsJobTypes()`, health definitions of unknown types, and a `queuert/state-metrics` series with a key are type errors. The queue and recurrence counts have contract and `countCap` cases in their state adapters' conformance groups.

## Open questions

1. **Dashboard source.** The snapshot is not stored, so the dashboard keeps querying live; storing it as the job's output would let the type pages read it, at the cost of a growing history that cleanup has to sweep.
2. **One adapter call.** A snapshot is one batched count call per question, one `listJobs` per type for the oldest due job, and the `listWorkers` pages with one `countWorkerJobs` call each. Whether that justifies a `getStateSnapshot`-style state adapter method.

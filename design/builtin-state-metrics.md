# Built-in state metrics

The state snapshot ships as a slice plus two scheduling helpers, the way built-in cleanup ([builtin-cleanup.md](builtin-cleanup.md)) ships cleanup, so users export the live state of jobs, chains and workers as OpenTelemetry gauges without writing a snapshot job type, handler or gauge registration. The schedule is a recurrence ([chain-policies.md](chain-policies.md), "Recurrence").

## Problem

The `ObservabilityAdapter` only emits events, so it sees transitions and misses state: work that is due and not picked up, work no live worker takes, how busy the workers are, and work that keeps failing or runs past its limit. A histogram such as `queuert.chain.duration` records a chain only when it completes, so it never sees chains that have not completed. Every deployment that wants these gauges would otherwise copy the same snapshot job; only the meter provider, the health definitions, the interval and the types to cover vary.

## Solution

Four exports, from `@queuert/otel` next to `createOtelObservabilityAdapter`:

1. **`createStateMetricsJobTypes()`** — the job-type registry of `__queuert/state-metrics`, mounted on the client via array merge.
2. **`createStateMetricsProcessors({ client, createMeterProvider, healthDefinitions?, concurrency?, recurrences?, attemptMiddleware? })`** — the processor slice, mounted on the worker runner via array merge. Execution mechanics and code-level inputs only.
3. **`scheduleStateMetrics({ ...txCtx, client, intervalMs, typeNames? })`** — the `upsert` of the built-in `__queuert/state-metrics` recurrence's key, with no key and `rule: { everyMs: intervalMs }`.
4. **`unscheduleStateMetrics({ ...txCtx, client })`** — its `delete`; returns whether it existed.

Policy (how often, which types) lives on the recurrence, and mechanics (where gauges are exported, health definitions, policies to count, middleware) live on the processor. The health definitions are code typed against the client's job types and shared with `createDashboard`, not data a recurrence should copy. The job type name, the recurrence and the input type are not exported; the helpers absorb every place a user would need them.

### Export location

`@queuert/otel` already peers on `@opentelemetry/api` and owns the `queuert.*` metric names, so the built-in lives there and `queuert` keeps no OpenTelemetry dependency. It is exported from the package's index: it needs nothing the package does not already peer on, since the user passes the `MeterProvider`, so a subpath would only add an import path to remember. It reads the client's state adapter through `helpersSymbol` from `queuert/internal`, to open the transaction that completes a run.

### Job types

`createJobTypes` with one entry type, `__queuert/state-metrics`, input `{ typeNames: string[] | null }` and output `null`. `encodeInput` rejects a `typeNames` that is neither `null` nor a non-empty array of strings, which the client reports as `JobTypeValidationError`. The job takes no blockers and does not continue.

The registry passes `describeJobType`, so `client.describeJobTypes()` and the dashboard show `__queuert/state-metrics` like a validated user type: `entry: true`, an input JSON Schema whose `typeNames` is `null` or a non-empty array of strings, an output schema of `{ type: "null" }`, no continuation references and no blocker positions. The schema is written by hand next to the encoder.

### Processors

- **`client`** — required; its type must include `createStateMetricsJobTypes()`, a type error otherwise. The snapshot reads through its public read methods.
- **`createMeterProvider`** — required; returns a fresh `@opentelemetry/api` `MeterProvider` with a `shutdown(): Promise<void>` per run, which the SDK's `MeterProvider` satisfies. The user builds it with a resource that names no pod (`service.name` only) and their exporter. A new provider per run is what makes one series per fleet: shutting it down exports once, and nothing keeps re-exporting values from a pod that no longer runs the snapshot.
- **`healthDefinitions`** — one slice or an array from `createHealthDefinitions`, typed and merged like `createDashboard`'s. Without it, the failing and overdue gauges are not recorded.
- **`concurrency`** and **`recurrences`** — the concurrency policies and recurrences whose waiting chains and paused series the snapshot counts, one series per name. Policy and recurrence names have no discovery method, so the code that declares them passes them; without them, those two gauges are not recorded.
- **`attemptMiddleware`** — this slice's middleware, so the built-in satisfies a worker configured with `requiredAttemptMiddleware`.

### One recurrence per state

`scheduleStateMetrics` takes no `name`, unlike `scheduleCleanup`: two snapshot schedules would record the same gauge series from two runs and overwrite each other. `typeNames` is typed against the client's job type names and narrows the per-type gauges to the job and chain types in the state that it lists; omitting it covers every type `getJobTypeNames` and `getChainTypeNames` return, the `__queuert/*` ones included.

Being a recurrence gives the schedule its semantics for free: an unchanged interval and `typeNames` write nothing, so the call is safe on every boot and never resets the timer; a changed one updates the unstarted run; and runs never overlap. An invalid `intervalMs` throws `InvalidRecurrenceRuleError`. `unscheduleStateMetrics` deletes the series and its unstarted run; a run already executing finishes and is not followed.

### The handler

```ts
attemptHandler: async ({ job, applyJobOutcome }) => {
  const snapshot = await takeStateSnapshot({
    client,
    healthDefinitions,
    typeNames: job.input.typeNames,
    concurrency,
    recurrences,
  });
  await exportStateSnapshot(createMeterProvider(), snapshot);
  await stateAdapter.withTransaction((txCtx) => applyJobOutcome({ ...txCtx, output: null }));
};
```

- **Snapshot.** One batched count call per question with one filter per type, policy or recurrence (`countJobs`, `countChains`, `countWorkers`, and `countWaiting` and `countPaused` per policy), one `listJobs` per job type for its oldest due job, and the live `listWorkers` pages with one `countWorkerJobs` call each.
- **Export.** The gauges are recorded on the provider's `queuert-state` meter, and the provider is shut down in a `finally`, so it is shut down even when recording throws.
- **Failure.** The run completes only after `shutdown` resolves. A run whose counting or recording throws, or whose `shutdown` rejects, is rescheduled with the processor's backoff; it stays the series' occurrence, so the series holds until it succeeds. The SDK's `PeriodicExportingMetricReader` reports a failed export to the global error handler and resolves `shutdown`, so the guide says that with it a failed export completes the run.
- **No fence.** The snapshot only reads, so a lost attempt at most exports one extra snapshot, which the next one overwrites.
- **No self-reschedule.** The completion refills the recurrence with the next run at the first due time after it completed.

### Gauges

Twelve, on the meter named `queuert-state`, listed on the OpenTelemetry metrics page under "State gauges":

- **`queuert.state.snapshot.taken_at`** (s) — when the snapshot was taken, so an alert on it falling behind catches the schedule stopping
- **`queuert.state.job.count`** by `queuert.job.type`, `queuert.job.status` — blocked, pending and running jobs
- **`queuert.state.job.due`** by type — pending jobs whose `scheduledAt` has passed; a reschedule moves it forward, so a backing-off job is not due
- **`queuert.state.job.wait`** (s) by type — the age of the oldest due job
- **`queuert.state.job.workers`** by type — live workers that process the type; with `job.due` it shows work no worker takes
- **`queuert.state.job.failing`** by type — with health definitions, for every type, by its own or the `healthDefault`'s `minConsecutiveFailures`. Failing is a separate gauge rather than a `status` value because it cuts across statuses, so `count` stays summable across `status`
- **`queuert.state.chain.count`** by `queuert.chain.type`, `queuert.chain.status` — running chains: completed chains are history whose count tracks cleanup and stops at `countCap`
- **`queuert.state.chain.overdue`** by `queuert.chain.type` — for entry types with `chainOverdueMs`
- **`queuert.state.worker.count`** by `queuert.worker.state` (`live`, `expired`) and **`queuert.state.worker.utilization`** — the live workers' running jobs over their summed `concurrency`, so jobs still held by an expired worker don't read as load; per type it would not be exact, because a worker's concurrency is shared by all its types
- **`queuert.state.permit.waiting`** by `queuert.policy.name` — chains in a concurrency policy's waiting lines, across its keys
- **`queuert.state.recurrence.paused`** by `queuert.recurrence.name` — paused series of a recurrence

Every count stops at the state adapter's `countCap`, so a large backlog reads as a lower bound. A collector that adds pod attributes, such as the Kubernetes attributes processor, splits the series again and has to leave the `queuert-state` service out.

### Count methods

The two policy gauges read through operations of the policies the processors are given, each on its kind's policy state adapter:

- **`policy.countWaiting({ client })`** on a concurrency definition counts the jobs waiting for a permit under every key, through `StateConcurrencyPolicyAdapter`. `policy.key(key).countWaiting` counts one key's waiting line.
- **`recurrence.countPaused({ client })`** counts the recurrence's paused series, through `StateRecurrencePolicyAdapter`.

Both stop at the state adapter's `countCap`.

### User setup

```ts
import {
  createStateMetricsJobTypes,
  createStateMetricsProcessors,
  scheduleStateMetrics,
} from "@queuert/otel";

const client = createClient({
  stateAdapter,
  jobTypes: [createStateMetricsJobTypes(), myJobTypes],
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
  await scheduleStateMetrics({ sql: txSql, client, intervalMs: 30_000 });
});
```

Completed snapshot chains are left to cleanup, like any other chain.

## Docs

The State metrics guide mounts the slices, schedules and unschedules the snapshot, describes a run and its failure modes, links the gauge catalogue on the OpenTelemetry metrics page with the alerts it supports, and points at writing your own snapshot for extra gauges. The Health guide keeps owning the definitions the processor takes, and `examples/guides/src/state-metrics.ts` is the setup above over the in-process adapter. `mergeHealthDefinitions` stays public: the Health guide and the dashboard still document it.

## Tests

`packages/otel/src/specs/state-metrics.spec.ts`, on the in-process adapter with an in-memory metric exporter:

- A run records every gauge once per type and exports once, on a fresh provider per run; its completion refills the recurrence `intervalMs` out with the same input.
- Failing and overdue gauges appear only with health definitions, overdue only for types with `chainOverdueMs`; `typeNames` narrows the per-type gauges, and omitting it covers every job and chain type in the state.
- The provider is shut down when recording throws, and the run is rescheduled with backoff without a next run; a rejected `shutdown` fails the run too.
- `scheduleStateMetrics` writes nothing for an unchanged config, also when two boots race; a changed config updates the unstarted run; invalid input fails; `unscheduleStateMetrics` deletes the series and its run.
- The slice's middleware runs around the handler.
- `client.describeJobTypes()` lists `__queuert/state-metrics` as described, with the input schema above.

`state-metrics.types.spec.ts` checks that a client without `createStateMetricsJobTypes()`, health definitions of unknown types and `typeNames` outside the client's job types are type errors. The count methods have contract and `countCap` cases in the concurrency and recurrence policy adapters' conformance groups.

## Open questions

1. **Dashboard source.** The snapshot is not stored, so the dashboard keeps querying live; storing it as the job's output would let the type pages read it, at the cost of a growing history that cleanup has to sweep.
2. **One adapter call.** A snapshot is one batched count call per question, one `listJobs` per type for the oldest due job, and the `listWorkers` pages with one `countWorkerJobs` call each. Whether that justifies a `getStateSnapshot`-style state adapter method.
3. **Policy name discovery.** With a method that lists policy and recurrence names, like `getChainTypeNames`, the two policy gauges could cover every name in the state instead of the ones passed to the processor.

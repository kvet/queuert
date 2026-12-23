# Built-in cleanup

Ready-made cleanup as a slice, so users delete completed chains without hand-writing the paginate-delete loop. Its schedules are series of a recurring chain type, managed with the client's recurrence methods like any other series, including per-type retention.

## Problem

Every production deployment needs to delete completed chains, and the loop is identical across users: list completed chains past a cutoff, delete them in batches, run again later. The knobs (retention, interval, which types to sweep) are the only things that vary. Hand-written, the loop also needs a scheduling mechanism that is idempotent across boots, never resets its timer on redeploy, never overlaps itself, and lets a user change a single number without a delete-and-recreate dance.

## Solution

Two exports, from `queuert`:

1. **`defineCleanupJobTypes()`**: the job type slice, mounted on the client via array merge.
2. **`createCleanupProcessors({ client, batchSize?, attemptMiddleware? })`**: the processor slice, mounted on the worker runner via array merge. Execution mechanics only.

A schedule is a series of the recurring chain type `queuert/cleanup` ([chain-policies/recurrence.md](chain-policies/recurrence.md)), keyed by a name; this is slice 2 of [chain policies](chain-policies/README.md). Policy (what to sweep, how long to keep, how often) lives on the **series**, set with `client.setRecurrence`; mechanics (batch size, middleware) live on the **processor**. There are no cleanup-specific scheduling functions: `setRecurrence`, `deleteRecurrence`, `pauseRecurrence`, `resumeRecurrence`, `getRecurrence`, `listRecurrences` and `listRecurrenceOccurrences` manage cleanup as they manage any series, from code or the dashboard, including the history of its runs. Recurrences supply what a hand-written schedule would have to build: one occurrence at a time, the next one created by the completing transaction, and a `setRecurrence` that writes nothing when unchanged.

### Job types

`defineCleanupJobTypes()` is a `defineCustomJobTypes` registry of one entry type, `queuert/cleanup`, declared `recurrence: { key }` with the default `overlap: "skip"`, with input `{ typeNames: string[] | null, retentionMs }` and output `null`. `defineCustomJobTypes` (not `defineJobTypes`) so the built-in validates its input with hand-written checks, without depending on a schema library. Its input encoder rejects a `typeNames` that is not an array of strings and a `retentionMs` that is not a non-negative integer, so `setRecurrence` throws `JobTypeValidationError` for them. The type has no continuation and takes no blockers.

The registry passes `describeJobType`, so `client.describeJobTypes()` and the dashboard show `queuert/cleanup` like a validated user type: `entry: true`, an input JSON Schema with a `typeNames` that is `null` or an array of strings and a non-negative integer `retentionMs`, an output schema of `{ type: "null" }`, no continuation references and no blocker positions. The schema is written by hand next to the encoder, since the built-in has no schema library.

### Processors

```ts
createCleanupProcessors({ client, batchSize?, attemptMiddleware? });
```

- **`client`**: required; carries the `TStateAdapter` generic the middleware types check against. A client whose `jobTypes` lack `defineCleanupJobTypes()` is a type error.
- **`batchSize`**: chains listed and deleted per batch (default 100); not a positive integer throws `TypeError`.
- **`attemptMiddleware`**: this slice's middleware chain, so the built-in can satisfy a worker runner configured with `requiredAttemptMiddleware` (matched by reference identity).

No retention, interval or type names here: those are per schedule, not per worker.

### Schedules

A schedule is addressed by its series key, a name. The key is required, as for every keyed recurring type, so two unrelated call sites (an app boot, a library that also schedules cleanup) never share a schedule by accident. Several names give independent schedules, which is how per-type retention is expressed:

```ts
await client.setRecurrence({
  ...txCtx,
  typeName: "queuert/cleanup",
  key: "emails",
  schedule: { everyMs: HOUR },
  input: { typeNames: ["send-welcome-email"], retentionMs: DAY },
});
await client.setRecurrence({
  ...txCtx,
  typeName: "queuert/cleanup",
  key: "invoices",
  schedule: { cron: "0 3 * * *", timeZone: "Europe/Berlin" },
  input: { typeNames: ["render-invoice-pdf"], retentionMs: 30 * DAY },
});
```

`typeNames` is `string[]`: the built-in type can't know the client's chain types, and cleanup also sweeps types no longer in the registry, so a name that matches no chains deletes nothing. `null` sweeps every chain type present in the data (`client.getChainTypeNames()`), including the completed occurrences of `queuert/cleanup` and the types no longer in the registry.

`setRecurrence` runs at every application boot, and an unchanged schedule writes nothing, so a service redeploying faster than its interval never pushes the next run out. A changed retention or type list updates the unstarted occurrence's input; a changed schedule moves it; an occurrence already running finishes with the input it started with. `deleteRecurrence` deletes the series and its unstarted occurrence; an occurrence already running finishes, and its completion finds no series to refill. Rescheduling its unstarted occurrence to now runs a schedule now, as the dashboard's run-now does, and `pauseRecurrence` stops it without losing its settings.

### Sweeping idempotency keys

After the chains, each run deletes the expired keys of every idempotency policy the client knows ([chain-policies/idempotency.md](chain-policies/idempotency.md)), in batches of `batchSize`, each in its own transaction, through the idempotency state adapter's sweep. Reads treat expired keys as absent, so the sweep only keeps storage bounded. A key whose chain this run deleted reads as `"seen"` until it expires. The sweep runs in every schedule, whatever its `typeNames`: keys belong to policies, not chain types.

### The handler

```ts
"queuert/cleanup": {
  attemptHandler: async ({ job, applyJobOutcome, fenceJob }) => {
    const cutoff = new Date(job.attemptAt.getTime() - job.input.retentionMs);
    const typeNames = job.input.typeNames ?? (await client.getChainTypeNames());
    for (const typeName of typeNames) {
      let cursor;
      while (!job.signal.aborted) {
        const page = await client.listChains({
          typeName, status: "completed", orderBy: "completedAt", orderDirection: "asc",
          blocking: false, to: cutoff, limit: batchSize, ...(cursor !== undefined && { cursor }),
        });
        const ids = page.items.filter((chain) => chain.id !== job.chainId).map(({ id }) => id);
        if (ids.length > 0) {
          await stateAdapter.withTransaction(async (txCtx) => {
            await fenceJob({ ...txCtx });
            return client.deleteChains({ ...txCtx, ids });
          });
        }
        cursor = page.nextCursor ?? undefined;
        if (cursor === undefined) break;
      }
    }
    await stateAdapter.withTransaction((txCtx) => applyJobOutcome({ ...txCtx, output: null }));
  },
}
```

- **Database time.** The cutoff is measured from `job.attemptAt`, which the state adapter set when the worker took the occurrence, so clock skew between worker hosts does not move it.
- **Own transactions.** The built-in has no user database client, so `withTransaction` is the state adapter's own; this is the built-in acting as a user handler, not worker bookkeeping. Each batch deletes in its own transaction, bounding its lock scope, and runs in either mode as one sync-async body.
- **Fenced batches.** Each batch transaction calls `fenceJob` first, so no batch commits once the attempt is lost; the next batch's `fenceJob` throws and aborts `job.signal`.
- **Blockers.** `blocking: false` skips chains a job still references as a blocker, which `deleteChains` would reject. A later run deletes them once their dependents are gone.
- **Its own chain.** The running occurrence is not completed, so it is never listed; the id filter keeps it out regardless.
- **Shutdown.** The scan drops out between batches on `job.signal.aborted` and completes; the next occurrence resumes from the oldest remaining chain.
- **No self-reschedule.** Completing the occurrence refills the series with the next occurrence at the first due time strictly after the completion, in the same transaction. A run that lasts past its next due time skips it; runs never overlap.

### User setup

```ts
import {
  defineCleanupJobTypes,
  createCleanupProcessors,
  createClient,
  createWorkerRunner,
} from "queuert";

const client = createClient({
  stateAdapter,
  notifyAdapter,
  jobTypes: [defineCleanupJobTypes(), myJobTypes],
});

const workerRunner = createWorkerRunner({
  client,
  processors: [createCleanupProcessors({ client }), myProcessors],
});

await sql.begin(async (txSql) =>
  client.setRecurrence({
    sql: txSql,
    typeName: "queuert/cleanup",
    key: "main",
    schedule: { everyMs: HOUR },
    input: { typeNames: null, retentionMs: 7 * DAY },
  }),
);
```

Array merge for the slices, one transaction for the schedule. Rolling deploys compose: deploy N+1 sets the series `"b"` and deletes `"a"`.

### Export location

The two functions are exported from the `queuert` index. Cleanup has no dependency of its own, so a subpath would only add an import path to remember.

## Dependencies

Requires [recurrence](chain-policies/recurrence.md). The idempotency sweep is added with [idempotency](chain-policies/idempotency.md), which lands after cleanup.

## Docs

The cleanup guide mounts the slices, manages its schedules with the recurrence methods, shows per-type retention via keys, describes how a run deletes, and points to writing your own job for archival, metrics or alerting.

## Tests

The cases are in the end-to-end `chainPolicies` group, so every state adapter runs them in both modes; type checks are in `cleanup/cleanup.types.spec.ts`.

- Expired idempotency keys of every policy are deleted across batches, and unexpired ones kept.
- Completed chains of the schedule's type names older than retention are deleted across batches; chains of other types, blocker chains, running chains and younger chains are kept; the series is refilled with a new occurrence carrying the same input.
- Several keys run independent schedules; a schedule without type names sweeps every chain type, including earlier cleanup occurrences, but never its own running chain; the slice's middleware runs around each run.
- `setRecurrence` throws `JobTypeValidationError` for a negative retention or a `typeNames` that is not an array of strings; a non-positive `batchSize` throws `TypeError`. The recurrence semantics themselves are tested in the recurrence slice.
- Deleting the series while a run executes lets the run complete, with no next occurrence.
- `client.describeJobTypes()` lists `queuert/cleanup` as described, with the input schema above; a value the encoder rejects also fails the schema.
- A `queuert/cleanup` series without a key, and a client without `defineCleanupJobTypes()`, are type errors.

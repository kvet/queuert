# Built-in cleanup

Ready-made cleanup as a slice plus two scheduling functions, so users delete completed chains without hand-writing the paginate-delete loop, and manage recurring cleanup schedules, including per-type retention, without touching recurrences directly.

## Problem

Every production deployment needs to delete completed chains, and the loop is identical across users: list completed chains past a cutoff, delete them in batches, run again later. The knobs (retention, interval, which types to sweep) are the only things that vary. Hand-written, the loop also needs a scheduling mechanism that is idempotent across boots, never resets its timer on redeploy, never overlaps itself, and lets a user change a single number without a delete-and-recreate dance.

## Solution

Four exports, from `queuert`:

1. **`createCleanupJobTypes()`**: the job type slice, mounted on the client via array merge.
2. **`createCleanupProcessors({ client, batchSize?, attemptMiddleware? })`**: the processor slice, mounted on the worker runner via array merge. Policy-free: execution mechanics only.
3. **`scheduleCleanup({ ...txCtx, client, name, typeNames?, retentionMs, intervalMs })`**: create or update a named, recurring cleanup schedule.
4. **`unscheduleCleanup({ ...txCtx, client, name })`**: delete one schedule.

Policy (what to sweep, how long to keep, how often) lives on the **schedule**, addressed by `name`; mechanics (batch size, middleware) live on the **processor**. The job type name, its input type and its definitions are not exported: the functions absorb every place a user would have needed them.

A schedule is a series of the built-in `__queuert/cleanup` recurrence ([chain-policies.md](chain-policies.md), "Recurrence"), keyed by `name`. Recurrences supply what a hand-written schedule would have to build: one occurrence at a time, the next one created by the completing transaction, and an upsert that writes nothing when unchanged.

### Job types

`createCleanupJobTypes()` is a `createJobTypes` registry of one entry type, `__queuert/cleanup`, with input `{ name, typeNames: string[] | null, retentionMs }` and output `null`. `createJobTypes` (not `defineJobTypes`) so the built-in supplies its own runtime validation and merges with both no-op and validated user registries. Its input encoder rejects an empty `name`, a `typeNames` that is not an array of strings, and a `retentionMs` that is not a non-negative integer, so `scheduleCleanup` throws `JobTypeValidationError` for them. The type has no continuation and takes no blockers.

The registry passes `describeJobType`, so `client.describeJobTypes()` and the dashboard show `__queuert/cleanup` like a validated user type: `entry: true`, an input JSON Schema with a non-empty string `name`, a `typeNames` that is `null` or an array of strings and a non-negative integer `retentionMs`, an output schema of `{ type: "null" }`, no continuation references and no blocker positions. The schema is written by hand next to the encoder, since the built-in has no schema library.

### Processors

```ts
createCleanupProcessors({ client, batchSize?, attemptMiddleware? });
```

- **`client`**: required; carries the `TStateAdapter` generic the middleware types check against. A client whose `jobTypes` lack `createCleanupJobTypes()` is a type error.
- **`batchSize`**: chains listed and deleted per batch (default 100); not a positive integer throws `TypeError`.
- **`attemptMiddleware`**: this slice's middleware chain, so the built-in can satisfy a worker runner configured with `requiredAttemptMiddleware` (matched by reference identity).

No retention, interval or type names here: those are per schedule, not per worker.

### Named schedules

`name` is required, with no default: it is the identity of a persisted schedule that `scheduleCleanup` upserts and `unscheduleCleanup` deletes by, so a silent default would let two unrelated call sites (an app boot, a library that also schedules cleanup) address the same schedule and clobber each other's config. Multiple names give multiple independent schedules, which is how per-type retention is expressed:

```ts
await scheduleCleanup({
  ...txCtx,
  client,
  name: "emails",
  typeNames: ["send-welcome-email"],
  retentionMs: DAY,
  intervalMs: HOUR,
});
await scheduleCleanup({
  ...txCtx,
  client,
  name: "invoices",
  typeNames: ["render-invoice-pdf"],
  retentionMs: 30 * DAY,
  intervalMs: 6 * HOUR,
});
```

`typeNames` is typed `readonly JobTypeEntryNames<TJobTypeDefinitions>[]`, inferred from the client, so it autocompletes to the client's own entry types and rejects anything else at compile time, with no runtime registry introspection. Omitting it sweeps every chain type present in the data (`client.getChainTypeNames()`), including the completed occurrences of `__queuert/cleanup` and the types no longer in the registry.

### `scheduleCleanup` and `unscheduleCleanup`

```ts
cleanupRecurrence.key(name).upsert({
  ...txCtx,
  client,
  typeName: "__queuert/cleanup",
  input: { name, typeNames: typeNames ?? null, retentionMs },
  rule: { everyMs: intervalMs },
});
```

`scheduleCleanup` is the recurrence key's `upsert`, and returns its `{ changed }`. It runs at every application boot, and an unchanged schedule writes nothing, so a service redeploying faster than `intervalMs` never pushes the next run out. A changed retention or type list updates the unstarted occurrence's input; a changed interval moves it to the new rule's next due time; an occurrence already running finishes with the input it started with. Concurrent boots serialize on the series' record. An invalid `intervalMs` throws `InvalidRecurrenceRuleError` from the rule check.

`unscheduleCleanup` is the recurrence key's `delete`, and returns whether the schedule existed. It deletes the series and its unstarted occurrence. An occurrence already running finishes, and its completion finds no series to refill, so nothing follows it.

Both return in the client's mode, and both need the transaction context, as the recurrence operations do.

### Sweeping policy state

`createCleanupProcessors({ client, policies })` takes the idempotency and pacing policies whose expired state each run deletes after the chains, in batches of `batchSize`, each in its own transaction, through the kind's `sweep` on its policy state adapter. Reads treat expired state as absent, so the sweep only keeps storage bounded; a policy left out keeps its expired state stored.

### The handler

```ts
"__queuert/cleanup": {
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
  createCleanupJobTypes,
  createCleanupProcessors,
  createClient,
  createWorkerRunner,
  scheduleCleanup,
} from "queuert";

const client = createClient({
  stateAdapter,
  notifyAdapter,
  jobTypes: [createCleanupJobTypes(), myJobTypes],
});

const workerRunner = createWorkerRunner({
  client,
  processors: [createCleanupProcessors({ client, policies: [webhookOnce] }), myProcessors],
});

await sql.begin(async (txSql) =>
  scheduleCleanup({
    sql: txSql,
    client,
    name: "main",
    retentionMs: 7 * DAY,
    intervalMs: HOUR,
  }),
);
```

Array merge for the slices, one transaction for the schedule. Rolling deploys compose: deploy N+1 calls `scheduleCleanup({ name: "b" })` and `unscheduleCleanup({ name: "a" })`.

### Export location

The four functions are exported from the `queuert` index. Cleanup has no dependency of its own, so a subpath would only add an import path to remember.

## Dependencies

Requires recurrences from [chain-policies.md](chain-policies.md).

## Docs

The cleanup guide mounts the slices, schedules and unschedules cleanup, shows per-type retention via names, describes how a run deletes, and points to writing your own job for archival, metrics or alerting.

## Tests

The cases are in the end-to-end `chainPolicies` group, so every state adapter runs them in both modes; type checks are in `cleanup/cleanup.types.spec.ts`.

- Completed chains of the schedule's type names older than retention are deleted across batches; chains of other types, blocker chains, running chains and younger chains are kept; the series is refilled with a new occurrence carrying the same input.
- Several names run independent schedules; a schedule without type names sweeps every chain type, including earlier cleanup occurrences, but never its own running chain; the slice's middleware runs around each run.
- `scheduleCleanup` writes nothing when unchanged, updates the unstarted occurrence when changed, throws `JobTypeValidationError` for an empty name or a negative retention and `InvalidRecurrenceRuleError` for a non-positive interval; `unscheduleCleanup` deletes the series and its unstarted occurrence and reports whether it existed; a non-positive `batchSize` throws `TypeError`.
- Unscheduling while a run executes lets the run complete, with no next occurrence.
- `client.describeJobTypes()` lists `__queuert/cleanup` as described, with the input schema above; a value the encoder rejects also fails the schema.
- Omitting `name`, `typeNames` outside the client's entry types, and a client without `createCleanupJobTypes()` are type errors; the schedule functions return in the client's mode.

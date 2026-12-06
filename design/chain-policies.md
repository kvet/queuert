# Chain policies

Core owns when a job starts, which chain a key names, and the generic machinery policies run on: gates, markers and hooks into its own paths. Each built-in kind stores its state through its own state adapter interface, and a custom kind brings its own storage. Policies are additive sugar on that machinery: they decide what a create does when its key is taken, and when a job may run under a shared budget. Core knows no policy kind by name; the built-in kinds and a user's custom kinds are written on the same public contract, and built-ins such as `scheduleCleanup` and `scheduleStateMetrics` are written on the kinds.

Status: design, not built. "Build order" lists the steps.

## Goals

- **A user who needs neither a key nor a budget never meets a policy.** `schedule`, reschedule and a chain key cover delayed jobs, "find the chain for this thing", "snooze" and "one running sync per user".
- **Policies never own a core field.** A policy may compute a start time or pick a chain at create, and it reacts to what happens to the chain after, but any client operation stays valid on any job. Nothing throws because a policy was used.
- **Core has no policy options.** One generic `policies` option carries every kind; there is no `budgets`, `onConflict` or concurrency field in core.
- **Each policy is a kind** written on the public `definePolicyKind` contract, so a custom policy is written the same way as a built-in one.
- **No maintenance job.** Releases run in the transaction that completes, continues, reschedules or deletes. Only records that expire with time are swept, by cleanup.

## Core

### Start time

`schedule: { at | afterMs }` on `createChain` and `continueWith` sets when a job is due. The client's `applyJobOutcome({ reschedule })` moves any job, and the dashboard's run-now uses it. The handler's `reschedule` outcome is attempt control and is unchanged.

### Chain key

```ts
await client.createChain({
  ...txCtx,
  typeName: "send-reminder",
  key: reminderId,
  input,
  schedule: { at },
});
await client.getChain({ typeName: "send-reminder", key: reminderId });
```

- **Per type.** A key is unique within its chain type, so `typeName` is part of every by-key read and write.
- **Among running chains.** A create under a key held by a running chain of the type returns that chain with `created: false`. Once the chain completes or is deleted, the key is free. "Once ever" and "once a day" are policies.
- **Enforced by the database.** A partial unique index on head rows, `(type_name, chain_key) WHERE chain_status = 'running'`, replaces the deduplication predicate, so two concurrent creates cannot both insert (#3).
- **Readable.** `chainKey` is on the public `Chain` and `Job`. `getChain({ typeName, key })` and `getChains` return the running chain that holds the key, or `undefined` once it completed, matching what a create under the key would return; `listChains({ typeName, key })` pages the history of a key, every chain it named, completed ones included, newest first.

`chain_deduplication_key` becomes `chain_key`, and `deduplication: { key, scope }` is removed: `scope: "running"` is the core key, `scope: "any"` is `defineIdempotency`.

### A reminder, with core only

```ts
await client.createChain({
  ...txCtx,
  typeName: "send-reminder",
  key: reminderId,
  input,
  schedule: { at },
});

// snooze, or send now
const reminder = await client.getChain({
  ...txCtx,
  typeName: "send-reminder",
  key: reminderId,
});
await client.applyJobOutcome({
  ...txCtx,
  job: reminder.head,
  reschedule: { afterMs: 2 * HOUR },
});

// cancel
await client.deleteChains({ ...txCtx, ids: [reminder.id] });
```

### Priority

A chain has a priority, set at create with `priority` and changed with `client.setChainPriority`; every job of the chain carries it, continuations included.

- **Strict.** A claim takes a type's due jobs by priority, highest first, then by `scheduled_at`; a worker serving several types splits its claim across them in the same order. A concurrency key's waiting line hands permits out in the same order.
- **No aging.** A steady stream of higher-priority work starves lower-priority work, and the guide says so.
- **No preemption.** Priority orders claims only: it never stops a running job, reserves workers, or runs a job before its `scheduled_at`.
- **A small range.** Priority is an integer from -5 to 5, default 0, so the claim reads each level as its own branch of a fixed `UNION ALL`. Each branch is a range scan of `(type_name, priority, scheduled_at) WHERE status = 'pending'` that stops at `scheduled_at <= now`, so future jobs at a higher level are never read. A single scan in `priority DESC, scheduled_at` order reads every future job of a higher level before reaching the due jobs of a lower one: 100,000 priority-5 reminders due next week make every claim read 100,000 rows.
- **Why -5 to 5.** Higher runs first, and 0 is the default in the middle, so bulk work such as a backfill is demoted with a negative priority without touching any other call site; a range of 0 to 9 with a default of 0 leaves nothing below normal. Widening the range later changes only validation and the claim's branches, while narrowing it would break callers.
- **One pending index.** The claim index replaces `job_pending_idx (type_name, scheduled_at)`, unless a list or count of due jobs needs it, so a pending write maintains one index, not two.

### Gates

A job is `blocked` while it has a blocker chain not completed or a closed gate. A gate is closed by a kind when an attempt starts, or by a custom kind at create or `continueWith`, and opened by a kind in a later transaction; the next claim after the last gate opens runs the job. A job parked on a gate keeps its attempt count, and the chain's `dueSince` stays where it was, so overdue still counts the wait. Concurrency parks jobs on gates; a custom kind can use them for "wait for an approval" or "wait for a quota refill".

### Markers

A job created or continued under policies records them in its `policies` column, each as its kind, name and key, written with the job and never changed. A path that completes, deletes, reschedules or claims a job reads the marker to know which kinds to call and which keys to lock; a job with no marker skips every hook.

### Policy state adapters

Core stores no policy state. Each built-in kind has its own state adapter interface, next to `StateAdapter`, with typed methods over its own tables:

| Interface                       | Holds                                                                                           |
| ------------------------------- | ----------------------------------------------------------------------------------------------- |
| `StateIdempotencyPolicyAdapter` | a spent key's chain and expiry, once its chain completed                                        |
| `StateDebouncePolicyAdapter`    | a key's first create time and merge count                                                       |
| `StateRerunPolicyAdapter`       | a key's queued rerun: its input and the budgets its create passed                               |
| `StateRecurrencePolicyAdapter`  | a series: type, input, rule, budgets, paused                                                    |
| `StatePacingPolicyAdapter`      | a key's next free start time                                                                    |
| `StateConcurrencyPolicyAdapter` | a key's limit override and pause, its holders and its waiting line by priority and request time |

- **Our adapters implement every interface.** `createPgStateAdapter` and the others return `StateAdapter` and all six. `migrate` creates every built-in kind's tables in one migration, under one schema version and write fence, whether the kinds are used or not: a handful of empty tables is cheaper than migrations that depend on configuration.
- **A kind requires its interface.** Passing `tenantExports.key(id)` to a client whose state adapter does not implement `StateConcurrencyPolicyAdapter` is a type error, and throws at runtime. A custom state adapter implements `StateAdapter` alone, and the interfaces of the built-in kinds it wants.
- **Each method does its work in SQL.** Handing a permit to the next waiter is one statement that picks the waiter, records it as holder and opens its gate; taking a pacing turn is one `UPDATE … RETURNING`. Priority and request time are integer and timestamp columns with their own index.
- **A custom kind stores its state itself**, in its own tables through the user's database client and the transaction context its hooks receive, migrated by the user.

## Policies

```ts
await client.createChain({
  ...txCtx,
  typeName: "export-report",
  key: reportId,
  input,
  priority: 10,
  policies: [exportRerun, tenantExports.key(tenantId), emailPacing.key(accountId)],
});
```

`policies` on `createChain`, `createChains` and `continueWith` takes every kind. A kind declares its role, and the role decides when core calls it and how many a call may pass; the types reject a call that breaks the count.

| Role         | Built-in kinds               | Per call                       | Keyed by                         |
| ------------ | ---------------------------- | ------------------------------ | -------------------------------- |
| **Conflict** | idempotency, debounce, rerun | 0 or 1, `createChain` only     | the chain key                    |
| **Budget**   | concurrency, pacing          | concurrency 0 or 1, pacing any | their own key: tenant, provider  |
| **Series**   | recurrence                   | not passed                     | the chain key of its occurrences |

A conflict kind is passed as the definition, since the chain key is its key; a budget is passed bound, `.key(value)`. A call runs its conflict kind, then records its budgets on the marker of the job it settled on; budgets do nothing else at create. With `policies`, `createChain` returns `{ chain, created, outcomes }`, the outcome of its conflict kind typed by its kind, and none for budgets.

### Conflict kinds: what a create under a taken key does

The core answer is "return the running chain". A conflict kind changes the answer:

- **`defineIdempotency({ retentionMs, from?: "created" | "completed", onSpent? })`** keeps the key after the chain completes, for `retentionMs` or `"forever"`. A create under a spent key returns the chain, or reports `spent` once cleanup deleted it. `from: "created"` is throttling: one chain per window, so there is no separate throttle kind. Its record is written when the chain completes or is deleted, and swept by cleanup.
- **`defineDebounce({ delayMs, maxWaitMs?, merge })`** merges the input into the unstarted chain and pushes its start. The start is computed, not owned: a reschedule in between applies, and the next merge recomputes from the first create's time.
- **`defineRerun({ merge? })`**: a create while the chain runs queues one rerun, created by the transaction that completes the chain.

### Budget kinds: when a job may run

Budgets act only when an attempt starts, in the worker's transaction. A create or `continueWith` writes a budget on the job's marker and takes no lock on its key, so producers never wait on each other's transactions for a tenant or a provider: only workers' short transactions contend on a key.

- **Concurrency** (`per: "chain" | "attempt"`). The first attempt of a chain, or every attempt with `per: "attempt"`, asks for a permit; a job without one is parked on a closed gate, its attempt not counted. A released permit opens the gate of the next waiter by priority, then by request time, in the releasing transaction. A `per: "chain"` permit is held until the chain completes or is deleted, a `per: "attempt"` permit until the attempt ends.
- **Pacing.** An attempt takes the key's next turn in an evenly spaced sequence; a turn in the future moves the job to it, uncounted, and the next claim runs it.

A job parked or moved by a budget was claimed once for nothing: a burst of due jobs under one key costs about one extra claim each for the jobs that wait. `continueWith` takes pacing and `per: "attempt"` concurrency.

Rescheduling a permit holder into the future releases its permit and hands it over, and the job asks again when its attempt starts.

### Recurrence

```ts
await digests.key(userId).upsert({
  ...txCtx,
  client,
  typeName: "send-digest",
  input,
  rule: { cron: "0 8 * * *", tz },
  policies: [digestPacing.key("smtp")],
});
```

A series is keyed by the chain key of its occurrences, so `getChain({ typeName: "send-digest", key: userId })` is the current occurrence and `listChains({ typeName, key })` the history. The transaction that completes or deletes an occurrence creates the next one, under the budgets given to `upsert`. Rescheduling an occurrence moves only that occurrence; the next one follows the rule. `upsert`, `get`, `pause`, `resume`, `delete` and `runNow` stay on the bound key, and `list` and `countPaused` on the definition.

### Built-ins on policies

`scheduleCleanup`, `unscheduleCleanup`, `scheduleStateMetrics` and `unscheduleStateMetrics` keep the APIs of [builtin-cleanup.md](builtin-cleanup.md) and [builtin-state-metrics.md](builtin-state-metrics.md). Each is a recurrence whose series key is the schedule's name, for `__queuert/cleanup`, or a fixed key, for `__queuert/state-metrics`. Cleanup's `policies` option sweeps the expired state of idempotency and pacing.

## Policy kinds

`definePolicyKind` is the contract every kind is written on, the built-ins included. A kind has a name, a role, a `lock` step, and hooks:

| Hook                | Runs                                                                              | Returns                                              |
| ------------------- | --------------------------------------------------------------------------------- | ---------------------------------------------------- |
| `resolve`           | at create, conflict kinds, after core found the chain key taken or free           | the chain the create becomes, or proceed             |
| `onAttemptStarting` | a worker claimed the job, before the attempt counts                               | `"run"`, `"park"` on a closed gate, or a later start |
| `onAttemptEnded`    | the attempt completed, continued, was rescheduled or failed, or its lease expired | nothing                                              |
| `onRescheduled`     | the client rescheduled the unstarted job                                          | nothing                                              |
| `onJobCompleted`    | the job completed or continued                                                    | nothing                                              |
| `onChainCompleted`  | the chain completed                                                               | nothing                                              |
| `onChainDeleted`    | the chain was deleted                                                             | nothing                                              |
| `sweep`             | cleanup, at the end of each run                                                   | how many expired rows it deleted                     |

`onAttemptStarting` is the only hook that can stop work: a parked job returns to `blocked`, a job given a later start returns to `pending` at that time, and in both its attempt is not counted and no handler runs. Workerless `applyJobOutcome` ends an attempt without starting one, so it calls `onAttemptEnded` and never `onAttemptStarting`.

### What a hook may do

A hook runs inside the transaction of the path that called it, with a context holding:

- the transaction context, for the kind's own storage: a built-in kind's policy state adapter, a custom kind's database client;
- the transaction's `now` in database time;
- job operations: set the start of an unstarted job, open a gate, create a follow-up chain under recorded policies;
- effects that run after commit, such as notifying workers.

A hook takes no lock beyond the ones its kind's `lock` step took. The `lock` step locks the kind's state for the keys a call names, and the keys a release reaches through them, as a rerun reaches the budgets its create passed; every other row of that state is touched only under those locks.

### Lock order

On adapters whose transactions wait on row locks (PostgreSQL, MySQL), every path locks in one pass, in one order: the `lock` steps of the kinds it touches, by role (conflict, then budget), then by kind and key; then chain heads in ascending id order; then other job rows, such as the waiter whose gate a permit hand-over opens. A create locks only its conflict kind, since budgets act when attempts start. A path that starts from a job reads its marker and its head's without a lock, locks what they name in that order, then compares; a mismatch means a create that had not committed and raises `PolicyLockConflictError`. Adapters that never wait on row locks (SQLite, Redis, in-process) set `lockOrderIndependent` and lock the head first. Core sequences every `lock` step, so a kind keeps the order as long as its hooks lock nothing new; the built-in policy adapters' conformance suites check it, and a custom kind's author follows the same rule.

### Registration

Hooks are code, so records cannot carry them: a kind is registered on the client, `createClient({ policyKinds: [myKind] })`, and built-ins are registered by default. A client that completes, deletes, reschedules or claims a job whose marker names an unregistered kind throws, rather than skipping a release.

## Dashboard

- **Chain page:** the chain key and the policies on its marker, with the job's gate when it waits for a permit.
- **By key:** look a chain up by type and key, and page a key's history.
- **Concurrency:** per policy, the keys with their limit, holders and waiting line, with `setLimit`, `pause` and `resume`.
- **Recurrences:** per recurrence, the series with their rule, current occurrence and paused state, with `pause`, `resume` and `runNow`.

Policy names have no discovery today; the views need a `listPolicyNamespaces` adapter method, which also lets state metrics cover every policy instead of the ones passed to its processors.

## Overdue

A running chain is overdue `chainOverdueMs` after its current job was due, not after its `createdAt`: a schedule, a reschedule, a debounce delay, a pacing turn or a recurrence's due time is an intended wait, while blockers, a gate, a worker and retries are not. Chains carry a `dueSince` that `schedule`, reschedule and kinds set and backoff leaves alone.

## Self-deadlock

A chain holding a `per: "chain"` permit that continues into a job blocked on a chain waiting for the same key never completes. `continueWith` and `createChain` with blockers detect it when the blocker waits for a key the continuing chain holds, and throw `ConcurrencySelfDeadlockError`.

## Storage

- Job rows: `chain_key` (renamed from `chain_deduplication_key`), `priority`, `gates`, `chain_due_since` on the head and `policies`, the marker.
- One table set per built-in kind, behind its policy state adapter interface, created by `migrate` on every adapter.
- The adapters' deduplication branch is replaced by the unique index and a conflict read of the holder.

## Performance

Nothing has been measured. Each build step is benchmarked against the commit before it; in order:

1. **No policies:** `runtime-performance` and `processing-capacity` on `3248e1af` against this design, for the job columns, the unique index and the marker reads on complete, delete and claim.
2. **Per kind:** statements, locks and time per create and per completion for each policy, on PostgreSQL, SQLite and in-process, and the plans of each policy state adapter's queries in `query-performance`.
3. **Claim with priorities:** in `query-performance` on PostgreSQL, a claim over due jobs at a low priority with many future-scheduled jobs at higher ones, for a single `priority DESC, scheduled_at` scan against the per-level `UNION ALL`, under the claim's generic plan.
4. **Contention:** N producers and M workers on one hot key, for pacing turns and concurrency admission when attempts start, the extra claims of parked and moved jobs, concurrency hand-over with a long waiting line and repeated parking when attempts start, counting deadlocks and retries.

## Build order

Each step lands with its tests, its docs and its benchmark, and is reviewed before the next starts.

1. **Chain key:** `chain_key`, the partial unique index, by-key reads, `deduplication` removed.
2. **Priority:** -5 to 5 and the per-level claim.
3. **Gates, markers and the hook pass,** with no kind: the cost for users without policies is measured here.
4. **Recurrence** and `StateRecurrencePolicyAdapter`, then built-in cleanup and state metrics on it.
5. **Idempotency, debounce and rerun.**
6. **Concurrency and pacing.**
7. **Public `definePolicyKind`, then the dashboard views.**

## Open

- Whether a reschedule by key refuses a started job, so a snooze never races a worker, or the client's reschedule is the only path and a running job returns to pending.
- Names: `key` on the chain against `.key()` on budgets and recurrences; `defineRerun`.
- Whether `retentionMs` of an idempotency key counts from completion or from creation by default.
- How a custom kind's hooks run in both modes: `@queuert/sync-async` is private, so the contract either exposes a sync-async form or takes async hooks and rejects custom kinds on a sync client.
- Whether a gate is a counter on the job or named gates, which the dashboard could show and a kind could open by name. With the waiting line in the concurrency tables, a counter is enough.
- Whether debounce, rerun and recurrence, which each keep one row of state per key, share one interface or keep three.
- Whether priority ages, so long-waiting jobs eventually run before newer higher-priority ones, or stays strict.
- Pacing's `maxDelayMs`: with turns taken when attempts start, a create can no longer be rejected for a turn too far away; it either moves to a job outcome, such as failing the attempt, or goes away.

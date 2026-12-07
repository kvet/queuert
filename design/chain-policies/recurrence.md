# Recurrence

Slice 1 of [chain policies](README.md). Series created as data, one occurrence at a time. It lands first: the built-ins, cleanup and state metrics, build on it, and it brings the definition and registry plumbing the later slices extend.

## API

`recurrence: true` for one series per chain type, or `recurrence: { key: typed<string>(), overlap }` for one per key. `createChain` takes a recurring type as any entry type: it makes a plain chain outside the series, such as a backfill with its own input. That chain is not in the series' history, `overlap` doesn't apply to it, and it may run next to the series' own occurrence. `overlap`, as Temporal's schedules, says what a due time that passes during a run does, decided in the transaction that ends the occurrence, so none needs a scheduler tick:

- `"skip"` (default): the next occurrence is due at the first due time after the end;
- `"bufferOne"`: due at once when a due time passed during the run, otherwise as `skip`;
- `"bufferAll"`: due at the due time after the previous occurrence's, so every passed one runs, one after another. Each run reads the due time it stands for with `getRecurrenceOccurrence`, such as the hour an hourly report covers. Counted from the previous due time, it also catches up the due times missed while no worker ran.

Temporal's `allowAll` and `cancelOther` start an occurrence while another runs, which needs the next one created when the current one starts: a later addition to the claim, if a use case needs it.

## Definitions and registry

`defineJobTypes` reads `recurrence` at run time, as `true` or `{ key, overlap }` with `key` a `typed<T>()`, and keeps rejecting unknown properties. `describeJobType` returns it, so the dashboard reads a type's recurrence from the registry it already uses, and `createJobTypes` adapters pass it through the same way. `createClient` checks that a recurring type is an entry type, and builds the registry of recurring chain types from the merged job type slices: the discovery the dashboard and state metrics use.

## Reserved type names

The built-ins are recurring chain types named under `queuert/`, such as `queuert/cleanup`, which the dashboard groups as the `queuert` domain. The prefix is reserved: `defineJobTypes` and `createJobTypes` throw for a type name starting with `queuert/`, and the built-in slices pass the check through `queuert/internal`. Library-owned chains such as the batched unblock in [unbounded-blockers.md](../unbounded-blockers.md) use the same prefix.

## Client

- `setRecurrence({ typeName, key, schedule, input })` creates the series and its first occurrence, and returns `{ changed }`. An unchanged series writes nothing, so an app can call it on every boot without pushing the next run out. A changed input updates the unstarted occurrence; a changed schedule moves it, as in "Due times". A changed `overlap` in the definition is written by the next `setRecurrence`, and counts as a change. `schedule` is `{ everyMs }` or `{ cron, timeZone }`; a non-positive `everyMs`, an invalid cron expression or an unknown time zone throws `InvalidRecurrenceScheduleError`.
- `pauseRecurrence` sets the unstarted occurrence `gated`, so it isn't claimed; a running occurrence finishes, and its successor is created gated. `resumeRecurrence` sets it `pending`, due at the first due time after now, or at once under `bufferOne` / `bufferAll` when one passed.
- Running a series now needs no method of its own: `applyJobOutcome({ job, reschedule })` moves its unstarted occurrence, `getRecurrence(...).chain`, to now, as the dashboard's run-now does. It stays the series' run, with the series' input and its scheduled `dueAt`, and the next occurrence follows the schedule. A reschedule leaves a `gated` job gated, as it leaves a `blocked` one blocked, so a paused series runs once it is resumed; `output` and `continueWith` complete a `gated` job as they complete a `blocked` one. While an occurrence runs there is no unstarted one to move.
- `deleteRecurrence` deletes the series and its unstarted occurrence; a running occurrence finishes and finds no series to refill.
- `getRecurrence`, `getRecurrences` for several keys of a keyed type, `listRecurrences`.
- `getRecurrenceOccurrence({ chainId })` and `getRecurrenceOccurrences({ chainIds })` read which series a chain is a run of, and its `dueAt`: a handler reads its own this way, nothing is injected into the job. `typeName` narrows, as on `getChain`.
- `listRecurrenceOccurrences({ typeName, key })` pages a series' runs, newest due first: its history, as long as cleanup keeps the chains.

## Storage

`gated`, a new job status next to `blocked`, `pending`, `running` and `completed`, for a job a policy holds back. It is a status value, not a column: why the job is held lives in the policy's tables, `recurrence.paused` here and the parked row of a wait queue ([wait-queues.md](wait-queues.md)).

- `blocked` waits for blockers, `gated` for its policy. Neither is claimed, and the claim already selects `pending` jobs only, so it doesn't change. `unblockJobs` and `listBlockedJobs` keep meaning blockers only.
- A job holds one gate at most: recurring types take no policies, and a queue holds a chain by one park whatever the reason, pause, limit, cost or pacing. Only a job without running blockers is gated: a series' unstarted occurrence has none, and a queue parks a head only when claiming it. A second, independent hold on the same job would need a gate count instead.

`recurrence`:

| Column             | Purpose                                             |
| ------------------ | --------------------------------------------------- |
| `type_name`, `key` | Primary key. `''` for a chain type with one series. |
| `schedule`         | `{ everyMs }` or `{ cron, timeZone }`.              |
| `overlap`          | From the definition, written by `setRecurrence`.    |
| `anchor_at`        | Where `everyMs` counts from: see "Due times".       |
| `input`            | The input of the next occurrence.                   |
| `chain_id`         | The current occurrence: unstarted, or running.      |
| `paused`           | Set by `pauseRecurrence`.                           |
| `updated_at`       | When the series last changed.                       |

`recurrence_occurrence` links each run to its series. Job rows gain nothing for it.

| Column             | Purpose                                                                                                     |
| ------------------ | ----------------------------------------------------------------------------------------------------------- |
| `chain_id`         | Primary key: the occurrence.                                                                                |
| `type_name`, `key` | Its series.                                                                                                 |
| `due_at`           | The schedule's due time: set at creation and moved by resume and a changed schedule, never by a reschedule. |

Index on `(type_name, key, due_at)`, for a series' history and the previous due time.

## Due times

- **`everyMs`** counts from `anchor_at`: due times are `anchor_at + n × everyMs`, a fixed grid, so runs don't drift by their own duration. `setRecurrence` sets `anchor_at` when it creates the series or changes its schedule, and the first occurrence is due one interval later.
- **`cron`** due times come from the expression in `timeZone`, UTC by default; the first occurrence is due at the first one after creation.
- **A changed schedule** re-anchors and moves the unstarted occurrence to the new schedule's first due time after now. A running occurrence finishes; the next one follows the new schedule.
- **Database time.** Every "now" comes from the database in the transaction that uses it, as `attemptAt` does, so worker clocks don't move due times. The cron expression is evaluated in the process, from the row.
- **Nothing comes from the registry.** The chain end reads `schedule`, `overlap` and `input` from the series row, so any process can refill a series, also one without the chain type or with an older definition of it.

## Locking

Every writer locks the occurrence's chain first, then the series row, the order the chain end already has: it holds the chain it completes or deletes. A client method reads the series without a lock, locks its current occurrence's head job, locks the series row, and re-checks `chain_id`; when the occurrence changed in between, it starts over. `setRecurrence` creating a series has no chain to lock: the series row's insert is the lock point, and concurrent boots serialize on it.

## Schema

The `gated` status value, `recurrence` and `recurrence_occurrence` are the first additions to the unreleased schema migration.

## Chain end

If the chain is a series' current occurrence, create the next one by `overlap`, from the ending occurrence's `due_at`, insert its `recurrence_occurrence` row, and point `chain_id` at it. Every transaction that creates an occurrence writes its row: `setRecurrence` and the chain end. Deleting the unstarted occurrence with `deleteChains` ends it the same way, so the next one is created. A deleted chain's row is deleted with it by `deleteChains`, in the same transaction, so cleanup's deletes take the rows of the runs they sweep, and occurrences need no sweep or retention of their own: a series' history is as long as its type's chains are kept. `deleteRecurrence` keeps the rows of past runs with their chains, so a series created again under the same key continues its history.

## Adapter

The adapter sets jobs `gated` and back to `pending`, notifying as for any job that became pending. The status column, the public `JobStatus`, the job list filters and the dashboard's status views gain `gated`.

## Dashboard

The Policies view starts here, listing the recurring chain types. Per recurring chain type, its series, schedule, current occurrence and pause, with pause, resume, run-now, which reschedules the unstarted occurrence, and delete. A series' page lists its runs with `listRecurrenceOccurrences`, and a chain page shows the series and due time of an occurrence.

## Changeset

`major`: recurring chain types and the series methods, and the new `gated` job status, which code switching over `JobStatus` must handle.

## Benchmarks

The claim and completion paths without policies are measured against the previous release; the chain-end lookup of the series must not move them.

## Tests

In the end-to-end `chainPolicies` group, so every state adapter runs them in both modes, and in the recurrence state adapter's conformance group:

- `setRecurrence` creates a series with its first occurrence, writes nothing when unchanged, also when two boots race, updates the unstarted occurrence's input, and moves it on a changed schedule; invalid schedules throw.
- Each `overlap` creates the next occurrence at its due time after a short run and after one that spans due times; `bufferAll` catches up after workers were down, and each run reads its own `dueAt`.
- Pause gates the unstarted occurrence and the successor of a running one; resume makes it pending at the next due time, or at once under `bufferOne` / `bufferAll`; a reschedule moves a gated occurrence and leaves it gated.
- Delete leaves a running occurrence to finish without a successor; deleting the unstarted occurrence creates the next one; occurrence rows go with their chains, and past rows stay after `deleteRecurrence`.
- `createChain` on a recurring type makes a chain outside the series; a `queuert/` type name throws; a recurring non-entry type is rejected.
- `gated` jobs are not claimed, not listed as blocked, and counted under their own status.

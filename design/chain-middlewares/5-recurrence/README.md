# Slice 5: recurrence

A ticker per key. A create under a key starts a recurrence: its run, and a tick, a chain due when the next run is. A tick's job creates the run through the type's whole stack and schedules the next tick, whether or not the last run finished, so runs may overlap. A middleware listed after recurrence decides what an overlapping run does: debounce merges it into the pending one, deduplication returns the unfinished one, a throttle drops it. A create under a running recurrence returns its last run, `recurrenceExisted: true`, and stores its request for the next ticks, so a boot is idempotent and a changed rule applies from the tick after the pending one.

## API

- `defineRecurrenceMiddleware`, `createRecurrenceMiddleware(definition, { stateAdapter, nextRun })`; `RecurrenceStateAdapter` on every adapter.
- `nextRun({ rule, after })` returns when the tick after one due `after` is due, or `null` to end the recurrence. By default `afterMs` later, so ticks keep their grid whatever the runs take. A cron rule is typed by the definition and read by `nextRun`.
- `createRecurrenceJobTypes(definition)` and `createRecurrenceProcessors({ definition, client })`: `queuert/<name>/tick`, whose job runs `client.middlewares[name].tick`.
- `client.middlewares[name].getRecurrence({ key })`, with the next tick's time and the last run, and `stopRecurrence({ key })`, which deletes the pending tick. Runs already created go on; deleting a run does not stop the recurrence.
- Goes first in the client's list: a tick and a stop hold the key's row across the create or delete they make.
- Ticks missed while no worker ran collapse into one run; the next tick is the first due after now.
- A tick creates its run without the recurrence's own options, so it never returns the last run. A create without the option is a one-off run beside the recurrence; a recurrence of another chain type under the key throws `ChainTypeMismatchError`.

## Data

- A row per key: the request, the pending tick's chain ID and the last run's, null on the placeholder the lock inserts, so two boots at once start one recurrence. A tick that finds another tick's ID in the row was stopped or replaced and does nothing.

## Decide

1. **A boot after the last run was deleted**, by cleanup or by hand: the draft starts a run, since `createChain` has to return one. A `startRecurrence` method returning no chain, as [builtin-cleanup.md](../../builtin-cleanup.md)'s `setRecurrence` did, would avoid it.

## Done when

- [ ] Conformance on every adapter: two boots start one recurrence; ticks run at `afterMs` intervals whether or not the last run completed; with debounce listed after it, an overlapping tick merges into the pending run; missed ticks collapse into one; stop deletes the pending tick and keeps the runs; a changed request applies from the tick after the pending one.
- [ ] A cron example with croner; a guide.
- [ ] A changeset, minor.

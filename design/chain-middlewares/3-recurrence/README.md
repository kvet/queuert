# Slice 3: recurrence

A chain that runs again and again, built on slice 2's deduplication middleware. Queuert has no scheduler for it: each run creates its next run in the transaction that completes it. Built-in cleanup and built-in state metrics are written the same way, and the slice ships a guide and an example for applications. [recurrence.ts](recurrence.ts) is the application's rule and next due time, and [use-cases.ts](use-cases.ts) uses them.

## The pattern

- The chain type lists a deduplication middleware, and the recurrence's name is the identity key, such as `queuert/cleanup` or `digest:u1`. One middleware can serve every recurring chain type, since deduplication matches per chain type.
- A run completes with `applyJobOutcome`, and in the same transaction creates its next run, scheduled at the next due time with that due time in its input. Completed in that transaction, the run no longer counts as incomplete, so deduplication lets the next run through.
- At boot the application creates the first run. While a run is pending or running the create gets it back, so a boot never adds a second run, a redeploy keeps the timer, and two processes booting at once make one run.
- Runs never overlap: only one run under the key is ever incomplete.

## Missed due times

The handler chooses. From its own due time, the next due time is the one after it, so a late run creates a next run that is already due and every missed time gets its run. From now, missed times are skipped. The example computes `everyMs` on the epoch grid; a cron rule calls a library such as croner with the same signature.

## Find, stop and change

- A recurrence is its identity key: `listChains({ identityKey, typeName, limit: 1 })` reads its newest run, one index read however many runs it has.
- A stop deletes the incomplete run. A run deleted while it runs fails to complete, so it creates no next run. Resume is the boot create.
- A run reads its rule and input when it creates the next run, so a change applies from the next run.

## Built-ins

[builtin-cleanup.md](../../builtin-cleanup.md) and [builtin-state-metrics.md](../../builtin-state-metrics.md) describe their scheduling as series of a recurring chain type, with `setRecurrence`, occurrences and pause methods, all dropped. This slice rewrites those sections: each built-in is a chain type with a deduplication middleware, created at boot with its interval and input from the processor's options, stopped by deleting its run by identity key. What a cleanup run deletes and which gauges a snapshot records stay as designed, without the recurrence and queue gauges.

## Quirks

- A create that gets the pending run back keeps that run's due time and input, not the ones it passed.
- A run that fails and retries delays its next run until it completes.
- A run late by many periods, counting from its own due time, runs them back to back.
- Completed runs stay until the application or the built-in cleanup deletes them.

## Tests

- The example runs under `pnpm examples`: boot twice, one pending run; a completed run creates the next; a stop leaves no incomplete run.
- The built-ins' specs: a second boot keeps the timer, runs never overlap, a deleted run creates no successor.

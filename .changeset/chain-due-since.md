---
"queuert": major
"@queuert/postgres": major
"@queuert/sqlite": major
"@queuert/dashboard": minor
---

A chain has a `dueSince`, and overdue counts from it instead of `createdAt`, so a chain created with a schedule is not overdue before it is due. `dueSince` is the head's `scheduledAt`, moved by a `continueWith` with a `schedule` or a reschedule outcome, and left unchanged by a failed or reclaimed attempt's backoff, so retries still count toward overdue.

- `chain.dueSince` holds it, and chain lists and counts take `orderBy: "dueSince"`, which matches every chain that has not completed, with `to` for overdue chains.
- The dashboard sorts and counts overdue chains by `dueSince`.
- `003_schema_v3` adds the indexed `chain_due_since` column and sets `dueSince` on every chain that has not completed to the head's `scheduledAt` while the head has not started and has had no blockers, else to `createdAt`. Until `migrateToLatest` returns, chains not yet backfilled are missing from overdue lists and counts, and chains completed before it read their `createdAt` as `dueSince`.
- A client reschedule moves `dueSince` too, and a count of running chains with `to` and no `orderBy` keeps counting from `createdAt`.
- Breaking for custom state adapters: `StateChainInfo` has `dueSince`, which `createJobs` sets and `continueJobs` and `rescheduleJobs` move, and `listChains` and `countChains` take `orderBy: "dueSince"` with no `status`.

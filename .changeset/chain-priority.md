---
"queuert": major
"@queuert/postgres": major
"@queuert/sqlite": major
"@queuert/mysql": major
"@queuert/redis": major
"@queuert/dashboard": minor
---

Chains have a priority: an integer from -5 to 5, default 0, set with `priority` on `createChain` and `createChains` and changed with `client.setChainPriority`. A claim takes a type's due jobs with the highest priority first, then the oldest, and reads each priority level only up to now, so future-scheduled jobs at a higher priority never slow the claim of due ones. Priority ships in the breaking `003_schema_v3` migration on PostgreSQL, SQLite, MySQL/MariaDB and Redis, which replaces write fence version 2 with version 3: 0.19 processes fail their writes with `SchemaFencedError` from the swap on, so replace them once the new version is deployed.

- `createChain` and each `createChains` item take `priority`; `chain.priority` and `job.chainPriority` hold it, typed `ChainPriority`, and continuations carry it.
- `client.setChainPriority({ id, typeName?, priority })` sets it on every job of the chain, and `client.setChainPriorities({ items })` does the same for several chains in one call.
- A priority that is not an integer from -5 to 5 throws `RangeError`, and `chainPriorityLevels` lists the valid ones, highest first.
- Priority is strict: a steady stream of higher-priority work starves lower-priority work, and it never runs a job before its schedule.
- Breaking for custom state adapters: `StateJobInfo` has `priority`, `createJobs` items require `priority`, `continueJobs` copies it, `startJobAttempts` claims by priority, and the new `setChainPriorities` method is required.
- `003_schema_v3` adds a `priority` column, 0 for existing jobs. It adds priority to the claim index, `job_pending_idx` on PostgreSQL and SQLite and `job_status_idx` on MySQL/MariaDB, building the new index online; on Redis it writes `priority: 0` into every job record and keeps one pending set per type and priority.
- Dashboard: job and chain detail show the priority, and a chain's actions menu sets its priority.

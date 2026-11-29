# @queuert/mysql

## 0.19.0

### Major Changes

- c7a8f71: The client's `applyJobOutcome` and `applyJobOutcomes`, which replace `completeChain` and `rescheduleJob(s)`, apply the same outcomes an attempt handler passes to its own `applyJobOutcome`. Read the job first with a locked read, such as `getChainTailJob({ lock: "exclusive" })`, check its type and status, then apply the outcome.

  - `client.applyJobOutcome({ job, output | continueWith | reschedule })` and `client.applyJobOutcomes({ items })` apply any outcome to a blocked, pending or running job, all or nothing, and a running job's attempt is lost; `job` is `{ id, typeName? }` or a job read earlier, and `output` / `continueWith` need its `typeName` narrowed to one job type.
  - A job read earlier whose `status` changed since throws the new `JobStatusMismatchError`, or `JobsStatusMismatchError` listing every such job in a batch, instead of being overwritten.
  - `completeChain({ id, typeName, handler })` becomes a locked `getChainTailJob` plus `applyJobOutcome` with `output` or `continueWith`; `rescheduleJob({ id })` becomes `applyJobOutcome({ job: { id }, reschedule: { afterMs: 0 } })`, since `reschedule` has no default; `rescheduleJobs({ ids, schedule })` becomes `applyJobOutcomes` with one `{ job: { id }, reschedule }` item per id.
  - Removed `JobNotReschedulableError` and `JobsNotReschedulableError`: a `reschedule` of a running job returns it to pending, so a wake that arrives mid-attempt is no longer lost, and a completed job throws `JobAlreadyCompletedError`; to leave running jobs alone, check `status` after a locked read ([#10](https://github.com/kvet/queuert/issues/10)).
  - Added `JobsAlreadyCompletedError`. `applyJobOutcomes` throws `JobsTypeMismatchError` listing every job whose `typeName` differs, and `applyJobOutcome` `JobTypeMismatchError`.
  - Passing more than one of `output`, `continueWith` and `reschedule` to `applyJobOutcome` or an `applyJobOutcomes` item is a type error.
  - The dashboard's reschedule action reads the job with a lock and reschedules it in the same transaction, and answers 409 for a running or completed job.

- c8e8113: Every state adapter now records on each chain whether a job waits on it, as a `blocking` flag that is true while at least one blocker references the chain and false once the last one is gone. Completing a chain nothing waits on skips the unblock step. The PostgreSQL and MySQL/MariaDB adapters also keep on each blocked job a count of its incomplete blockers, so completing a blocker counts its dependents down instead of re-checking all their blockers. The `listChains` filter `independent` becomes `blocking` with the opposite meaning, so `independent: true` is now `blocking: false`. The flag ships in the breaking `002_schema_v2` migration on PostgreSQL, SQLite, MySQL/MariaDB and Redis, which replaces write fence version 1 with version 2: 0.18 processes fail their writes with `SchemaFencedError` from the swap on, so stop them once the new version is deployed. Databases still on 0.17 must be migrated with 0.18 first.

  - `StateChainInfo` gains `blocking`; custom state adapters set it when `addJobsBlockers` references a chain, clear it when `deleteChains` removes the last blocker row that references it, and report it on every chain they return.
  - `client.listChains` and the state adapter `listChains` take `blocking` instead of `independent`.
  - Migration `002_schema_v2` adds `blocking` to chain heads, sets it on every chain a blocker references, and adds the `chain_blocking_idx` index (the `blocking-chains:*` sorted sets on Redis).
  - On PostgreSQL, `002_schema_v2` copies the job table into a new one in batches while 0.18 keeps running, then swaps them in one short locked step; the new table keeps the old one's privileges, but policies, publications, triggers or indexes you added to it must be re-created; on SQLite, MySQL/MariaDB and Redis it adds `blocking` to the existing tables or records and backfills it, with 0.18 fenced before the backfill.
  - On PostgreSQL and MySQL/MariaDB, `002_schema_v2` also adds `blockers_remaining` to every job, counts it on every blocked job, moves blocked jobs whose blockers have all completed to `pending`, and moves `running` jobs whose worker no longer exists to `pending`.
  - `migrateToLatest` no longer upgrades a database left by 0.17.
  - The MySQL/MariaDB adapter completes jobs and deletes chains with fewer statements.
  - The dashboard chain list's role filter offers Blocking and Not blocking, with a `blocking` URL parameter in place of `independent`.

- f6fdbf9: Every conformance suite now comes from one call that returns its cases already bound to the options you pass, so each test just calls `conformanceCase.run()`: `queuert/conformance` exports `createStateAdapterConformanceCases`, `createStateAdapterEndToEndConformanceCases`, `createNotifyAdapterConformanceCases`, `createNotifyAdapterEndToEndConformanceCases` and `createValidationAdapterConformanceCases`, and `@queuert/postgres/conformance`, `@queuert/mysql/conformance`, `@queuert/sqlite/conformance` and `@queuert/redis/conformance` export `create…ConformanceCases` for their providers and migrators. Each call is synchronous and runs its setup (such as migrating the schema) lazily before the first case, so you make it where you register the tests and build your pool or client in `beforeAll`.

  - `queuert/conformance` no longer exports the case lists (`stateAdapterConformanceCases`, `asyncStateAdapterConformanceCases`, `concurrentStateAdapterConformanceCases`, `stateAdapterEndToEndConformanceCases`, `asyncStateAdapterEndToEndConformanceCases`, `concurrentStateAdapterEndToEndConformanceCases`, `notifyAdapterConformanceCases`, `notifyAdapterEndToEndConformanceCases`, `validationAdapterConformanceCases`) or the context types (`StateAdapterConformanceContext`, `NotifyAdapterConformanceContext`, `ValidationAdapterConformanceContext`); `createStateAdapterConformanceCases` and `createStateAdapterEndToEndConformanceCases` take a required `mode` (`"sync"` or `"async"`) that adds the async-only cases, and `concurrent: true` adds the cases that hold two transactions open at once.
  - `createNotifyAdapterConformanceCases` and `createNotifyAdapterEndToEndConformanceCases` take a required `mode` (`"sync"` for an adapter with `sync: true`, `"async"` otherwise): a contract case fails when the adapter's `sync` marker does not match it, and the end-to-end cases run with an in-process state adapter of that mode.
  - `ConformanceTestCase` is no longer generic: its `run()` takes no context.
  - The provider suites' `create…ConformanceContext` functions are renamed to `create…ConformanceCases` and return the cases instead of a context; the provider entry points no longer export their case lists, `redisStateAdapterLockWaitCaseNames` or their context types, and re-export only `ConformanceTestCase`.
  - `createSqliteStateProviderConformanceCases` and `createSqliteMigratorConformanceCases` take a required `mode` (`"sync"` or `"async"`) that must match the provider, checked by type and at runtime; `"async"` includes the cases that hold a transaction open across an `await`.
  - The migrator suites take `createStateProvider: () => provider` instead of `stateProvider`, called once when the first case runs.

- 7909c4e: The MySQL and MariaDB adapter is correct when the transactions you pass to Queuert run at READ COMMITTED, REPEATABLE READ (InnoDB's default) or SERIALIZABLE, set as the session default or per transaction and mixed across transactions, with REPEATABLE READ and SERIALIZABLE experimental. The reads that decide blocker bookkeeping, chain deletion and ownership checks in such a transaction are locking reads, so they see the latest committed row instead of a stale snapshot; deduplication on create stays best-effort at the stricter levels, as on PostgreSQL. The transactions Queuert opens itself stay at READ COMMITTED, since locking scans at REPEATABLE READ take gap locks that stall inserts of new jobs.

  - The adapter retries the transactions and statements it runs itself (acquisition, lease renewal, reclaims) on deadlocks (1213) and MariaDB snapshot conflicts (1020), as the new `transactionRetry` option configures (default `{ maxTries: 5, initialDelayMs: 50, maxDelayMs: 50 }`); retry the transactions you pass to Queuert yourself, with fresh `txHooks` or inside `txHooks.retryBoundary`. `StateAdapter.withTransaction` may therefore call its callback more than once.
  - `MysqlErrorClassification` gains `{ kind: "transaction_conflict" }`; a custom provider's `classifyError` returns it for errors 1213 and 1020, or the adapter does not retry.
  - `deleteChains` refuses to delete a chain that a dependent was attached to while the delete waited for its locks, and on MariaDB `getChains` with a lock returns the head as committed, not as of the transaction's snapshot.
  - Migration transactions, Queuert's own and `createMysqlMigrator`'s, serialize on a turn row in the lease table (`id = 2`), so they take turns even before the history has rows, and acquiring the lease treats a deadlock as not acquired.
  - `createMysqlStateProviderConformanceCases` checks that `classifyError` reports a deadlock as `transaction_conflict`.
  - The migrator conformance cases (`createMysqlMigratorConformanceCases`, `createPgMigratorConformanceCases`, `createSqliteMigratorConformanceCases`) check that a migration transaction waits for an open one while the history is empty.

- b7ec784: Jobs count the attempts in a row that failed and keep the reason they were last rescheduled next to the last attempt's error, and backoff follows that count instead of the attempt number. A job that rescheduled itself twenty times and then failed backs off as from its first failure, and an attempt reclaimed from a worker that lost its lease or stopped backs off too instead of running again at once. The new columns ship in the same breaking `002_schema_v2` migration as the chain `blocking` flag; upgrade every process before or right after migrating.

  - `Job` gains `consecutiveFailures`; any outcome other than a failure resets it to 0, including an attempt handler's `applyJobOutcome({ reschedule })` and a client `applyJobOutcome` / `applyJobOutcomes` with `reschedule`.
  - `Job` gains `lastRescheduleReason`, the reason a handler or client gave for the last reschedule, or `null`.
  - `Job.lastAttemptError` is `null` after an attempt that ended without failing, and a client reschedule leaves it in place.
  - An attempt handler's `applyJobOutcome({ reschedule, reason })` and a client `applyJobOutcome` / `applyJobOutcomes` with `reschedule` accept an optional reason, truncated to 10,000 characters; `reason` without `reschedule` is a type error.
  - Backoff uses `consecutiveFailures` instead of `attempt`; reclaimed attempts back off with the processor's `backoffConfig`, or the reclaiming worker's default when it does not run that job type.
  - State adapters: `StateJobInfo` gains `consecutiveFailures` and `lastRescheduleReason`, and `rescheduleJobs` entries accept `reason`, resetting the count on every reschedule that is not a failure.
  - PostgreSQL, SQLite and MySQL store `last_attempt_error` as plain text and add `last_reschedule_reason` and `consecutive_failures`, set to 1 for jobs that hold an error; Redis adds the count to stored jobs the same way.
  - `jobRescheduled` and the `job_rescheduled` log entry carry `consecutiveFailures` and the `reason`.
  - `@queuert/otel` adds `queuert.reschedule.reason` to the attempt span.
  - The dashboard shows how many times in a row a job failed and the reason it was rescheduled.

- 530a0de: Workers no longer miss a pending job that another transaction held locked while they looked for work. Attaching a dependent to a blocker chain, the locked client reads, `applyJobOutcome` / `applyJobOutcomes` and `deleteChains` lock jobs they read, and a worker polling at that moment skipped a locked pending job and then waited for its next poll, up to `pollIntervalMs`. The client now wakes workers for those jobs when the transaction ends, or right away when a savepoint or `retryBoundary` try that locked them rolls back, so they pick them up without waiting, except for the jobs the transaction itself completed, continued, rescheduled or deleted. To tell which transaction a context belongs to, state adapters and state providers replace `isTransaction` with `getTransaction`.

  - Creating a chain with blockers, or continuing with blockers, wakes workers for each blocker chain whose head job was pending, on commit and on rollback.
  - `getChain(s)`, `getJob(s)` and `getChainTailJob(s)` with `lock: "exclusive"` wake workers for the pending jobs they locked on rollback, and on commit for those the transaction left pending.
  - `applyJobOutcome` / `applyJobOutcomes` wake workers for the pending jobs they locked when the transaction rolls back, or when it commits without the outcome, such as after the call failed or its savepoint rolled back.
  - `deleteChains` wakes workers for the pending jobs of the chains it deleted when the transaction rolls back, and for those of the chains it refused to delete on commit and on rollback.
  - A transaction sends its notify events once when it ends, each job type, chain and job at most once per kind, however many calls in it scheduled, completed or locked them; over a sync notify adapter too, which sent them call by call.
  - State adapters and the PostgreSQL, SQLite and MySQL state providers replace `isTransaction(txCtx)` with `getTransaction(txCtx)`, which returns the object identifying the open transaction a context belongs to, or `undefined` outside one and once it has ended, so mutating client methods reject a context whose transaction has ended.
  - Every context of one transaction, savepoints and `retryBoundary` tries included, gets the same object from `getTransaction`; a provider that carries `txHooks` in its context returns them while `txHooks.isOpen`.
  - `TxHooks` gains `isOpen`, `true` until the hooks are flushed or discarded.
  - `createStateAdapterConformanceCases` checks `getTransaction` in place of `isTransaction`, including that it returns `undefined` once the transaction has ended; `createStateAdapterEndToEndConformanceCases` with `concurrent: true` adds cases that a worker starts a locked pending job as soon as the transaction holding it commits or rolls back, and every end-to-end suite adds cases that a commit does not wake workers for jobs the transaction completed, continued, rescheduled or deleted.

### Minor Changes

- 530a0de: Rollback callbacks can be asynchronous, like commit callbacks: what a state provider registers with `onTransactionRollback` may return a promise, and the call that opened the transaction settles only after it does. `TxHooks` runs them the same way it runs commit callbacks, so a rollback's side effects no longer outlive the transaction call.

  - `TxHooks.onRollback` accepts a callback that returns a promise, and `TxHooksHandle.discard()` returns a promise when one did; await it in a provider that calls `createTxHooks` directly.
  - Rollback callbacks run when a savepoint or `retryBoundary` try rolls back start right away, and the `flush` or `discard` that ends the transaction awaits their promises, ignoring rejections.
  - In a synchronous transaction, a rollback callback that returns a promise on a savepoint rollback makes the flush throw, as a commit callback that returns one does.
  - `onTransactionRollback` on `StateAdapter`, `PgStateProvider`, `MysqlStateProvider` and `SqliteStateProvider` takes the same callback type as `onTransactionCommit`.
  - The Redis state adapter awaits the rollback callbacks of a transaction it rolls back.

- b5a1dcb: Processors can opt into batches with the experimental `batchAttemptHandler` and `batchLimit`, whose API may change in a minor release: the handler receives up to `batchLimit` due jobs of its type in one call, never waiting for more, each with its own attempt and its own `job.signal`. The handler settles them with `applyJobOutcomes`, together in one transaction or each in its own: a call that names a lost job throws, and letting its transaction roll back undoes the call for every job it names, while jobs settled in different transactions do not share a fate, and jobs left unsettled when the handler ends fail. A batch takes one worker runner concurrency slot until its handler returns.

  - Added `batchAttemptHandler`, with a required `batchLimit`, to processors as the alternative to `attemptHandler`; it receives `jobs`, `applyJobOutcomes({ ...txCtx, items })` with items naming their job like `client.applyJobOutcomes`, and `fenceJobs({ ...txCtx, jobs })`.
  - Added the `{ fail: error }` outcome to a batched handler's `applyJobOutcomes`, which fails a single job with backoff.
  - Added the `jobAttemptBatchSize` hook to `ObservabilityAdapter`, which custom adapters must implement: it is called once per attempt handler call with the number of jobs received, and the OpenTelemetry adapter records it as the `queuert.job.attempt.batch_size` histogram.
  - Added `JobsTakenByAnotherWorkerError`, thrown by a batched handler's `applyJobOutcomes` and `fenceJobs`, which also throw `JobsAlreadyCompletedError` and `JobsNotFoundError`, listing the lost jobs: the deleted ones if any, else the completed ones, else the reclaimed ones.
  - Attempt middleware's `wrapHandler` receives `jobs`, one job or the whole batch, instead of `job`.
  - `StateAdapter.startJobAttempts` takes a `batchLimits` map from job type name to the most jobs per batch in place of `typeNames`, and claims whole batches of a type's oldest due jobs, up to `limit` batches; the PostgreSQL, SQLite, MySQL and Redis state adapters claim every batch in one statement or script.
  - An attempt's `jobAttemptDuration` and span end when its outcome commits rather than when the handler returns.
  - Each client write, and each `applyJobOutcome` or `applyJobOutcomes` call an attempt handler makes, registers one `onTransactionCommit` and one `onTransactionRollback` callback on the state provider however many jobs it writes, rather than a pair per job and event.
  - `createProcessors` throws a `TypeError` listing every invalid registry or processor `backoffConfig`, which `createWorkerRunner` checked before, every invalid processor `batchLimit`, and every processor without exactly one of `attemptHandler` and `batchAttemptHandler`.

- 76a99fd: Jobs that keep failing and chains that run too long can be listed, counted and shown in the dashboard. `listJobs` and `countJobs` take `minConsecutiveFailures`, and an overdue chain is a running chain created before a cutoff (`status: "running"` and `to`). The count methods take a batch of filters with the same options as the list methods and return a capped `{ count, hasMore }` per filter in input order. The indexes that serve the new filters ship in the same `002_schema_v2` migration as the chain `blocking` flag.

  - `client.countChains({ filters })` and `client.countJobs({ filters })` replace `countChainsByTypeName` and `countJobsByTypeName`; `client.countWorkers({ filters })` replaces `countWorkers()` and `countWorkersByTypeName`, and `client.countWorkerJobs({ filters: [{ workerId }] })` replaces `countRunningJobsByWorkerId`.
  - `client.listJobs` and `client.countJobs` take `minConsecutiveFailures: n`, a positive integer; jobs filtered by it are ordered by `createdAt`.
  - `client.listWorkers` and `client.countWorkers` take `expired: boolean` and a `typeName` typed to the client's job type names, and `listWorkers` lists newest workers first by default.
  - `Worker` takes the job type names as a second type parameter; `ChainFilter`, `JobFilter`, `WorkerFilter`, `StateChainFilter` and `StateJobFilter` are exported.
  - `client.listBlockedJobs` takes `chainTypeName` instead of `typeName`.
  - PostgreSQL and MySQL: `listJobs` and `listChains` with `to` include rows created in the same millisecond as `to`.
  - `createHealthDefinitions` and `mergeHealthDefinitions` (experimental) define failing thresholds per job type and overdue thresholds per chain type, and `createDashboard` takes them as `healthDefinitions` to show failing and overdue chips, labels and Health filters; `HealthDefinition` and `HealthDefinitions` are exported.
  - Reading `healthDefinitions[typeName]` returns that job type's thresholds with the `healthDefault` filling the ones its definition leaves out, so a type without its own definition gets the default ones.
  - State adapters: `countChains`, `countJobs`, `countWorkers` and `countWorkerJobs` replace `countChainsByTypeName`, `countJobsByTypeName`, `countWorkersByTypeName` and `countRunningJobsByWorkerId`; `listWorkers` and `countWorkers` take a `StateWorkerFilter` with `expired` instead of `status`, and `StateWorkerCounts` is removed.

- e63bd8d: State adapters read the blockers of many jobs in one call, so loading a batch's blockers costs one round trip instead of one per job. A custom state adapter must rename and widen one method; `client.getJobBlockers` is unchanged.

  - State adapters: `getJobBlockers({ jobId })` is replaced by `getJobsBlockers({ jobIds })`, which returns each job's blocker chains in index order, one list per id in the order of `jobIds`, and an empty list for an unknown job.
  - `createStateAdapterConformanceCases` renames its `getJobBlockers` cases to `getJobsBlockers` and adds cases for several, repeated and unknown ids.

- d664cf5: Client reads can lock what they return, so a transaction can read a job or chain, check it and then write without a worker or another caller changing it in between. A custom state adapter must implement the new `getChainTails` method.

  - `getJob`, `getJobs`, `getChain`, `getChains`, `getChainTailJob` and `getChainTailJobs` accept `lock: "exclusive"` in a transaction, locking the rows they return until it ends, and a locked tail read that waits on a worker continuing the chain returns the continuation.
  - `getChainTailJob` and `getChainTailJobs` are no longer experimental.
  - State adapters: a new `getChainTails` method reads each chain's tail job and, with `lock`, locks its head and tail.
  - `createStateAdapterConformanceCases` adds `getChainTails` cases and lock-wait cases for `getChainTails` and `completeJobs`; `createStateAdapterEndToEndConformanceCases` adds locked-read cases.

- Queuert 0.19 lets you lock reads and apply job outcomes from your own transactions, adds experimental batched processors and health signals for failing jobs and overdue chains, and supports REPEATABLE READ and SERIALIZABLE on PostgreSQL and MySQL. It ships the breaking `002_schema_v2` migration and reworks the adapter contracts, so stop 0.18 processes once 0.19 is deployed, and custom adapters need updating.
- 28448c5: Queuert takes row locks in one order: chain heads before any other job, and blockers before the chains that wait on them where the blockers are known up front. Client calls that lock the same chains wait on each other instead of deadlocking. `deleteChains` locks the chains and checks blocker references in the client, so the state adapter method only deletes.

  - `deleteChains` refuses any chain with `blocking: true`, even when the jobs waiting on it belong to chains in the same call; delete the waiting chains first, in an earlier call in the same transaction.
  - `BlockerReferenceError` carries `chainIds`, the chains that blocked the deletion, in place of `references`.
  - On PostgreSQL and MySQL/MariaDB, `deleteChains` locks the chains it deletes and the chains they wait on blocker first, a blocker before the chains that wait on it, including a blocker a chain gains while the delete waits, so deleting chains while one of their blockers completes, or alongside other deletes on MariaDB, does not deadlock; a locked read of a blocker together with a chain that waits on it can still deadlock with a delete, and the database aborts one of the two transactions.
  - `deleteChains` locks each chain's head and current tail, as `getChainTailJobs` with `lock: "exclusive"` does, before it checks and deletes.
  - `applyJobOutcome(s)` locks the blocker chains named in `continueWith` before the jobs it applies outcomes to.
  - `getJob(s)` with `lock: "exclusive"` locks the chain heads before the jobs on PostgreSQL and MySQL/MariaDB, and `getChainTailJob(s)` locks every head before any tail on MySQL/MariaDB.
  - State adapters: `getChainTails` takes `lockBlockers`, which locks the chains and the chains they wait on blocker first; `deleteChains` expects the caller to hold those locks, returns `(StateChain | undefined)[]`, and no longer checks references from outside jobs.

### Patch Changes

- e279dde: The PostgreSQL, SQLite and MySQL state adapters no longer import `node:crypto`. They use the global `crypto` instead, so they load in any runtime that provides Web Crypto, including browsers and edge workers. The default job and worker ID type is still the UUID string `crypto.randomUUID()` returns.

  - The adapters' declarations type the default IDs as `ReturnType<typeof crypto.randomUUID>` instead of importing `UUID` from `node:crypto`.
  - The MySQL adapter generates attempt and worker tokens with `crypto.randomUUID()`.

- 0b14f20: State adapter calls that carry many items no longer slow down with the batch size, which speeds up bulk enqueues, `applyJobOutcomes` and completing jobs with many outputs, deleting many chains, and the dashboard's worker counts.

  - SQLite completes many jobs in one write in time linear in their number, and looks up every deduplication key of a `createJobs` call in one query.
  - MySQL and MariaDB continue many jobs without re-reading the batch per job, and MariaDB looks deduplication keys up through their index.
  - SQLite, MySQL, MariaDB and the in-process adapter count workers by type name in one pass over the workers instead of one per requested type.
  - Redis deletes many chains in a fixed number of round trips instead of several per chain.

- c60f1ce: A worker runner with several job types claims the batches whose first job is oldest across its types on every state adapter, and a claim locks only the jobs it takes, so concurrent worker runners are no longer kept off jobs that another claim locked but left behind.

  - PostgreSQL claimed whole runs of one randomly picked type, and MySQL claimed round-robin across types by name; both now take the oldest batches first, like the in-process, SQLite and Redis adapters.
  - PostgreSQL and MySQL picked a claim's jobs from a larger set of locked rows, up to every type's full share; they now size each type's share with a read that takes no locks and lock only that share, so a claim racing another may return fewer batches and the worker runner claims the rest on its next wake-up.
  - Redis locks the jobs a claim inside an open transaction takes, so a concurrent claim leaves them to it instead of taking them and making the transaction retry.

- 15cc7d3: `migrateToLatest()` on an empty database creates the latest schema in one step and records every schema migration as applied, so a new install skips the history, such as the job table copy of `002_schema_v2` on PostgreSQL. A database an earlier release created runs only the migrations it is missing, as before.
- Updated dependencies [c7a8f71]
- Updated dependencies [2e56c7e]
- Updated dependencies [530a0de]
- Updated dependencies [bae523c]
- Updated dependencies [bae523c]
- Updated dependencies [be357b9]
- Updated dependencies [0b14f20]
- Updated dependencies [1277d21]
- Updated dependencies [b5a1dcb]
- Updated dependencies [c8e8113]
- Updated dependencies [f6fdbf9]
- Updated dependencies [76a99fd]
- Updated dependencies [c60f1ce]
- Updated dependencies [e63bd8d]
- Updated dependencies [d664cf5]
- Updated dependencies [9939bcf]
- Updated dependencies [c7a8f71]
- Updated dependencies
- Updated dependencies [b7ec784]
- Updated dependencies [cce3e79]
- Updated dependencies [28448c5]
- Updated dependencies [940d9ab]
- Updated dependencies [530a0de]
- Updated dependencies [9b83147]
- Updated dependencies [bae523c]
  - queuert@0.19.0

## 0.18.0

### Minor Changes

- 1499392: The state provider conformance helpers take `stateAdapterOptions`, so the suite can run against the adapter configuration your application uses. Before, every helper built its adapter with the defaults, so it could not run against a database migrated with another schema, table prefix or ID type, and custom ID generators were never exercised.

  - `createPgStateProviderConformanceContext`, `createMysqlStateProviderConformanceContext` and `createSqliteStateProviderConformanceContext` take `stateAdapterOptions` (the adapter's options besides its provider, and `dialect` for MySQL), create every adapter with them, and migrate and clear the tables they name.
  - `createRedisStateProviderConformanceContext` takes `stateAdapterOptions` besides its provider and `keyPrefix`; each case still writes under a key prefix of its own.
  - The PostgreSQL and SQLite `classifyError` cases and the MySQL isolation-level case no longer read the `queuert_job` table.

- 9bffa41: New experimental package `@queuert/mysql`: a state adapter for MySQL 8.4+ and MariaDB 11.4+ (InnoDB), so chains and jobs commit in the same transactions as application data kept in either server. One adapter serves both servers through a required `dialect` option, and, as on PostgreSQL, Queuert supports READ COMMITTED only: its own transactions open at READ COMMITTED, and transactions you pass in must use it too. There is no notify adapter: pair it with the Redis or NATS notify adapter, or let workers poll.

  - `createMysqlStateAdapter({ stateProvider, dialect, schema?, tablePrefix?, jobIdType?, workerIdType?, … })` with the `MysqlStateAdapter` and `MysqlStateProvider` types; `jobIdType` and `workerIdType` take `"uuid"` or `"varchar(n)"`.
  - `migrateToLatest()` installs the schema with idempotent statements, so a run that stopped partway resumes.
  - Type names, deduplication keys and text ids use an exact NO PAD binary collation, and timestamps are stored as UTC `DATETIME(6)` whatever the server or session time zone.
  - `createMysqlMigrator` runs your application's own migrations with the same lease and history as `createPgMigrator`; DDL commits implicitly on MySQL and MariaDB, so schema changes belong in rerunnable `non-transactional` migrations.
  - `@queuert/mysql/conformance` exports `mysqlStateProviderConformanceCases`, `mysqlMigratorConformanceCases` and their context helpers to check a provider you write; the `state-mysql-mysql2` example is a reference provider for mysql2.
  - The migrator conformance cases gain one that checks a failing transactional migration rolls back its row writes, and the DDL rollback case moved into its own group, so stores whose servers commit DDL implicitly can run the rest; `pgMigratorConformanceCases` and `sqliteMigratorConformanceCases` include the new case.

- Queuert 0.18 can run synchronously inside your driver's own transaction. It adds experimental MySQL/MariaDB and Redis state adapters, a broker-free IPC notify adapter and a public migrator for your own migrations. Schema fencing protects state across upgrades, and the release reworks tx hooks, the worker runner, job type codecs and adapter conformance, with breaking API changes and a Node.js 24 minimum.

### Patch Changes

- 9e6c2b5: Functions that run in both synchronous and asynchronous mode now carry their real names in stack traces and CPU profiles, and a synchronous client or in-process state adapter given a callback that returns a promise reports it with one shared error message.

  - Compiled functions are named after the variable or property they belong to, such as `createChainSync` and `createChainAsync`, instead of `sync` and `async`.
  - A promise returned to a synchronous `completeChain` handler, `completeJob` callback or in-process `withTransaction` callback throws "A synchronous step got a promise: the value must be synchronous".

- Updated dependencies [8e6214a]
- Updated dependencies [5faa717]
- Updated dependencies [23481af]
- Updated dependencies [fa5f72e]
- Updated dependencies [9358147]
- Updated dependencies [77e02a0]
- Updated dependencies [bce5c32]
- Updated dependencies [aedda52]
- Updated dependencies [68cb9eb]
- Updated dependencies [0834205]
- Updated dependencies [9832912]
- Updated dependencies [b1c0838]
- Updated dependencies [6df6caf]
- Updated dependencies
- Updated dependencies [cb19191]
- Updated dependencies [e4244e4]
- Updated dependencies [9e6c2b5]
- Updated dependencies [bce5c32]
- Updated dependencies [cf464c5]
- Updated dependencies [747cd37]
- Updated dependencies [cf464c5]
  - queuert@0.18.0

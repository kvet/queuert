# @queuert/dashboard

## 0.19.0

### Minor Changes

- c8e8113: Every state adapter now records on each chain whether a job waits on it, as a `blocking` flag that is true while at least one blocker references the chain and false once the last one is gone. Completing a chain nothing waits on skips the unblock step. The PostgreSQL and MySQL/MariaDB adapters also keep on each blocked job a count of its incomplete blockers, so completing a blocker counts its dependents down instead of re-checking all their blockers. The `listChains` filter `independent` becomes `blocking` with the opposite meaning, so `independent: true` is now `blocking: false`. The flag ships in the breaking `002_schema_v2` migration on PostgreSQL, SQLite, MySQL/MariaDB and Redis, which replaces write fence version 1 with version 2: 0.18 processes fail their writes with `SchemaFencedError` from the swap on, so stop them once the new version is deployed. Databases still on 0.17 must be migrated with 0.18 first.

  - `StateChainInfo` gains `blocking`; custom state adapters set it when `addJobsBlockers` references a chain, clear it when `deleteChains` removes the last blocker row that references it, and report it on every chain they return.
  - `client.listChains` and the state adapter `listChains` take `blocking` instead of `independent`.
  - Migration `002_schema_v2` adds `blocking` to chain heads, sets it on every chain a blocker references, and adds the `chain_blocking_idx` index (the `blocking-chains:*` sorted sets on Redis).
  - On PostgreSQL, `002_schema_v2` copies the job table into a new one in batches while 0.18 keeps running, then swaps them in one short locked step; the new table keeps the old one's privileges, but policies, publications, triggers or indexes you added to it must be re-created; on SQLite, MySQL/MariaDB and Redis it adds `blocking` to the existing tables or records and backfills it, with 0.18 fenced before the backfill.
  - On PostgreSQL and MySQL/MariaDB, `002_schema_v2` also adds `blockers_remaining` to every job, counts it on every blocked job, moves blocked jobs whose blockers have all completed to `pending`, and moves `running` jobs whose worker no longer exists to `pending`.
  - `migrateToLatest` no longer upgrades a database left by 0.17.
  - The MySQL/MariaDB adapter completes jobs and deletes chains with fewer statements.
  - The dashboard chain list's role filter offers Blocking and Not blocking, with a `blocking` URL parameter in place of `independent`.

- The dashboard home page shows what needs attention as status chips instead of warning banners, and `createDashboard` checks its health definitions against the client's job types.

  - Home chips show due jobs with the oldest one's wait, job types with due jobs and no live worker, workers that lost their lease, and live worker utilization.
  - Job types needing attention are listed first, the job types page has a "No live workers" filter, and Health filters offer only what some type is measured for.
  - `createDashboard` is generic over the client's job types, so `healthDefinitions` slices covering job types unknown to the client are a type error; overlapping slices throw `DuplicateJobTypeError`, and slices setting different `healthDefault`s throw `TypeError`.

- 83960e1: The dashboard frontend runs on Solid 2 with Solid Router 2, and loads its data through TanStack Query, so pages share what they loaded: going back to a list or opening a chain, job or worker seen a moment ago shows the cached data at once and refreshes it in the background instead of flashing a loading state.

  - Chain, job and worker lists are virtualized against the page scroll and load the next page as you near the end.
  - Every view's data is cached across pages and refetched when it is a few seconds old, when the window regains focus, and after a reschedule or delete.
  - The find dialog's type suggestions and matches are a listbox: arrow keys move through them, Arrow Up from the first returns to the input, and Enter opens the highlighted one; the JSON view's tree and raw switch moves with arrow keys too.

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

- Queuert 0.19 lets you lock reads and apply job outcomes from your own transactions, adds experimental batched processors and health signals for failing jobs and overdue chains, and supports REPEATABLE READ and SERIALIZABLE on PostgreSQL and MySQL. It ships the breaking `002_schema_v2` migration and reworks the adapter contracts, so stop 0.18 processes once 0.19 is deployed, and custom adapters need updating.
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

### Patch Changes

- c7a8f71: The client's `applyJobOutcome` and `applyJobOutcomes`, which replace `completeChain` and `rescheduleJob(s)`, apply the same outcomes an attempt handler passes to its own `applyJobOutcome`. Read the job first with a locked read, such as `getChainTailJob({ lock: "exclusive" })`, check its type and status, then apply the outcome.

  - `client.applyJobOutcome({ job, output | continueWith | reschedule })` and `client.applyJobOutcomes({ items })` apply any outcome to a blocked, pending or running job, all or nothing, and a running job's attempt is lost; `job` is `{ id, typeName? }` or a job read earlier, and `output` / `continueWith` need its `typeName` narrowed to one job type.
  - A job read earlier whose `status` changed since throws the new `JobStatusMismatchError`, or `JobsStatusMismatchError` listing every such job in a batch, instead of being overwritten.
  - `completeChain({ id, typeName, handler })` becomes a locked `getChainTailJob` plus `applyJobOutcome` with `output` or `continueWith`; `rescheduleJob({ id })` becomes `applyJobOutcome({ job: { id }, reschedule: { afterMs: 0 } })`, since `reschedule` has no default; `rescheduleJobs({ ids, schedule })` becomes `applyJobOutcomes` with one `{ job: { id }, reschedule }` item per id.
  - Removed `JobNotReschedulableError` and `JobsNotReschedulableError`: a `reschedule` of a running job returns it to pending, so a wake that arrives mid-attempt is no longer lost, and a completed job throws `JobAlreadyCompletedError`; to leave running jobs alone, check `status` after a locked read ([#10](https://github.com/kvet/queuert/issues/10)).
  - Added `JobsAlreadyCompletedError`. `applyJobOutcomes` throws `JobsTypeMismatchError` listing every job whose `typeName` differs, and `applyJobOutcome` `JobTypeMismatchError`.
  - Passing more than one of `output`, `continueWith` and `reschedule` to `applyJobOutcome` or an `applyJobOutcomes` item is a type error.
  - The dashboard's reschedule action reads the job with a lock and reschedules it in the same transaction, and answers 409 for a running or completed job.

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

### Major Changes

- 927d23f: The dashboard frontend now talks to its server through a single `POST {basePath}/api/rpc` endpoint, replacing the per-resource `/api/chains`, `/api/jobs` and `/api/workers` routes. The `createDashboard` options and `{ fetch }` handler are unchanged; only middleware or proxy rules that match the old API paths or methods need updating.

  - The endpoint accepts only `POST` with `Content-Type: application/json`; other methods get a `405` and other content types a `415`.
  - Responses stream as NDJSON, so an action such as deleting a chain is acknowledged immediately and its outcome arrives on the same response once the transaction commits.
  - Reads and writes share the one endpoint and method, so a proxy rule can no longer tell them apart by HTTP method; gate `/api/rpc` as a whole.
  - Responses decode without `eval`, so the dashboard works under a Content Security Policy without `unsafe-eval`.

- 0834205: Queuert now requires Node.js 24 or later. Node.js 22 is no longer supported; upgrade the runtime before upgrading Queuert.

  - The `engines.node` field of every package is now `>=24`.

- cf464c5: Every factory now returns its value synchronously instead of a promise, so a client, worker runner or adapter can be built at module top level or in a non-async context. `await` on the result keeps working.

  - Synchronous: `createClient`, `createWorkerRunner`, `createPgStateAdapter`, `createPgNotifyAdapter`, `createSqliteStateAdapter`, `createRedisNotifyAdapter`, `createNatsNotifyAdapter`, `createOtelObservabilityAdapter` and `createDashboard`.
  - Construction-time validation errors (invalid worker runner options, `InvalidWorkerIdError`, `DuplicateJobTypeError`, missing `requiredAttemptMiddleware`, invalid `schema`, `tablePrefix`, `jobIdType` or `workerIdType`) throw instead of rejecting.
  - `createX(...).then((x) => ...)` becomes `const x = createX(...)`, and `createX(...).catch(...)` becomes a `try` / `catch` around the call.
  - A `Promise<Client>` (or other `Promise<...>`) annotation on a factory result becomes `Client`, and `Awaited<ReturnType<typeof createX>>` can be simplified to `ReturnType<typeof createX>`.

### Minor Changes

- Queuert 0.18 can run synchronously inside your driver's own transaction. It adds experimental MySQL/MariaDB and Redis state adapters, a broker-free IPC notify adapter and a public migrator for your own migrations. Schema fencing protects state across upgrades, and the release reworks tx hooks, the worker runner, job type codecs and adapter conformance, with breaking API changes and a Node.js 24 minimum.

### Patch Changes

- 5faa717: The dashboard's theme follows a change made in another tab of the same dashboard: switching between System, Light and Dark updates every open tab.
- bce5c32: Users with a SQLite driver that runs statements synchronously can call Queuert inside the driver's own synchronous transaction, such as `db.transaction(() => …)()`. The client follows its state adapter's mode: over a `StateAdapter` in the `"sync"` mode, `createClient` returns a client whose state-touching methods, workerless `completeChain`, and the attempt handler's `complete` and `fence` return plain values and throw synchronously, so an error rolls the transaction back. Over an async `StateAdapter` they return promises as before. `createProcessors`, `createWorkerRunner`, `withTxHooks` and `createTxHooks` are the same API in both modes.

  - `StateAdapter` and `NotifyAdapter` take a required mode parameter, so existing references must name it: `StateAdapter<TTxContext, TJobId, TWorkerId, "async">` and `NotifyAdapter<"async">` are the promise-returning adapters, `StateAdapter<TTxContext, TJobId, TWorkerId, "sync">` and `NotifyAdapter<"sync">` are adapters that set `sync: true`, close synchronously and are held with `using`, and `StateAdapter<any, any, any, "async" | "sync">` is an adapter of either mode; an async adapter leaves `sync` unset or `false`. Every method of an adapter with `sync: true` must return a plain value: one that returns a promise fails the call with an error. Also new in `queuert`: `PageParams`.
  - `createClient` takes a state adapter of either mode and types `Client`'s methods by it; over an async state adapter the notify adapter may be of either mode, while a sync state adapter takes only a sync notify adapter, and `createClient` throws otherwise; `awaitChain` returns a promise in both.
  - Over a synchronous client, the handlers of `createProcessors` get a synchronous `complete` and `fence`, and the worker runner keeps its async `start`, `stop`, `close` and `[Symbol.asyncDispose]`.
  - `withTxHooks` returns the callback's value and runs the commit callbacks synchronously when the callback returns a plain value, and throws after every commit callback has run if one of them returned a promise; `createTxHooks().flush()` returns a promise only when a commit callback returned one.
  - Attempt middleware passed to `createProcessors` must be typed for the client's state adapter: middleware typed for a different concrete state adapter is a compile error.
  - `createDashboard` accepts a client over a state adapter of either mode.
  - The conformance case lists in `queuert/conformance` run over an adapter of either mode, taking the mode from its `sync` marker. The cases only an async adapter can pass moved to their own lists, which an async adapter runs next to the base lists: `asyncStateAdapterConformanceCases` and `asyncStateAdapterEndToEndConformanceCases`, and `asyncSqliteStateProviderConformanceCases` in `@queuert/sqlite/conformance`.
  - `SqliteStateProvider` and `SqliteStateAdapter` in `@queuert/sqlite` take a mode parameter (`"async"` by default). `createSqliteStateAdapter` returns a `SqliteStateAdapter<…, "sync">` over a `SqliteStateProvider<…, "sync">`, which sets `sync: true`; a synchronous provider takes no lock, implements synchronous `onTransactionCommit` and `onTransactionRollback` (carrying `TxHooks` in its context when the driver has no transaction events), and its `executeSql` throws when a statement without `txCtx` finds the connection inside an open transaction.
  - `createSqliteStateAdapter` takes the provider type as its first type parameter instead of the transaction context type, so `createSqliteStateAdapter<TTxContext, TJobId>` becomes `createSqliteStateAdapter<typeof stateProvider, TJobId>`; `createSqliteMigrator` no longer takes a type parameter and infers everything from its `stateProvider`.
  - `Migrator`, `Migration` and `MigrationScript` in `@queuert/sqlite` take an optional mode parameter (`"async"` by default): `createSqliteMigrator` returns a `Migrator<"sync">` over a synchronous provider, which takes `Migration<TTxContext, "sync">` migrations and no lease.
  - `sqliteStateProviderConformanceCases` and `sqliteMigratorConformanceCases` in `@queuert/sqlite/conformance` run over a provider of either mode, adding the synchronous provider's own contract cases and passing the migrator's lease cases over a synchronous one. `createSqliteStateProviderConformanceContext` and `createSqliteMigratorConformanceContext` accept a synchronous provider, and the state provider context is returned directly for one.

- 747cd37: Transaction hooks are renamed to tx hooks across the library and gain `txHooks.retryBoundary` for drivers that rerun the transaction callback (MongoDB's `session.withTransaction`, Mongoose's `connection.transaction`, or a retry loop inside `withTxHooks`). Rename `transactionHooks` to `txHooks` in every client, `complete` and workerless call, and `withTransactionHooks` / `createTransactionHooks` to `withTxHooks` / `createTxHooks`. Custom hooks move from the keyed hook registry to `txHooks.onCommit(callback)` and `txHooks.onRollback(callback)`, which roll back with savepoints and `retryBoundary` tries on their own, so side effects registered in a rolled-back savepoint never run.

  - Renamed: `withTransactionHooks` → `withTxHooks`, `createTransactionHooks` → `createTxHooks`, `TransactionHooks` → `TxHooks`, `TransactionHooksHandle` → `TxHooksHandle`, `TransactionHooksSavepoint` → `TxHooksSavepoint`, and the `transactionHooks` option field → `txHooks`.
  - New `txHooks.retryBoundary(fn)`: each rerun of `fn` rolls back what the previous try buffered, so a `complete` in a rolled-back try no longer blocks the retry and its events no longer flush.
  - The worker runs its own transactions (registration, reclaiming expired or finished attempts, stop) inside `retryBoundary`, so a state adapter whose `withTransaction` reruns its callback no longer reports a reclaim twice.
  - Registering a hook, opening a savepoint or starting a `retryBoundary` try on tx hooks that were already flushed or discarded throws, instead of buffering a side effect that never runs; rolling back an earlier savepoint at that point does nothing.
  - Removed: `txHooks.set`, `get`, `has`, `delete` and `getOrInsert`, the `HookDefinition` type and `HookNotRegisteredError`. Register `txHooks.onCommit(() => …)` for work after commit and `txHooks.onRollback(() => …)` for compensation; aggregate or deduplicate inside the callback.
  - `onRollback` callbacks run newest first when a savepoint or `retryBoundary` try rolls back or the hooks are discarded, and must be synchronous; the handle's `discard()` returns `void` instead of a promise.
  - Rolling back a savepoint releases every savepoint created after it, so rolling one of those back afterwards does nothing.
  - The docs guide moves to `/guides/tx-hooks/`.
  - With knex, pass `{ doNotRejectOnRollback: false }` to `knex.transaction` so a bare `trx.rollback()` rejects instead of flushing the hooks.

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

## 0.17.0

### Major Changes

- Queuert 0.17 moves job completion into your own database transactions and replaces per-job attempt leases with a worker registry, so ownership is fenced end to end. It also batches acquisition and notifications to cut database and broker round trips. This is a breaking release: read the migration notes before upgrading, and run the `002_worker_liveness` migration.
- 1a6d8c7: The attempt lease moves from jobs to workers. Each in-process worker registers a row in a new `worker` table with a lease that one heartbeat renews (`createInProcessWorker({ leaseConfig: { durationMs, heartbeatMs } })`, defaults 60s / 15s), and a running job is live exactly while its worker's lease is live. A worker that loses its lease aborts its attempts and registers again; an idle worker reclaims expired workers' running jobs as failed attempts with no backoff. The `002_worker_liveness` migration creates the `worker` table, adds `job.attempt_token`, drops `job.attempt_until` and returns every running job to pending. Processes on the previous version can keep running while new ones deploy: they still create chains, but an attempt they run fails to complete, and an upgraded worker reschedules a job they claimed, without an attempt token, once its attempt is older than `leaseConfig.durationMs`, so the job runs again. On PostgreSQL the migration gives up after 5s if it cannot take its locks, instead of waiting behind old processes.

  - Removed `attemptConfig`, `AttemptConfig`, the `defaults` option of `createInProcessWorker`, `InProcessWorkerDefaults`, `Job.attemptUntil` and the unused `RetryConfig` type; `createInProcessWorker` takes a top-level `backoffConfig` fallback, and `WorkerLeaseConfig` is exported.
  - The `workerName` option is replaced by `workerId`, defaulting to the state adapter's new `generateWorkerId` and checked with `validateWorkerId` (throwing the new `InvalidWorkerIdError`); two in-process workers with the same id never run at once, reported through the new `WorkerAlreadyLiveError` and `WorkerLeaseLostError`.
  - `start()` registers the worker in the background, and throws when called again before its `stop` resolved; `stop()` reschedules the worker's running jobs and deletes its row; `recoveryBackoffConfig` covers failed registrations, loop errors and restarts.
  - Attempt-scoped writes carry an attempt token, so a stale attempt's `complete` writes nothing and throws.
  - An idle worker reclaims one expired worker at a time, picked at random among the oldest eight, and reschedules its own running jobs that no attempt runs after an error and otherwise at most once per `leaseConfig.heartbeatMs`.
  - A reclaimed job records a serialized `JobAttemptReclaimedError` (new export) as its last attempt error and emits `jobRescheduled`; `jobAttemptReclaimed` carries `reclaimedFrom`, and `workerLeaseLost` is added with the `queuert.worker.lease_lost` metric.
  - `createPgStateAdapter` and `createSqliteStateAdapter` take a `workerIdType` option; on PostgreSQL the migration recreates `job.attempt_by` and `job.completed_by` with that type, clearing stored worker IDs, while SQLite keeps them.
  - `StateAdapter`, `StateAdapterConfig`, `PgStateAdapter`, `SqliteStateAdapter` and `Job` gain a `TWorkerId` type parameter right after `TJobId`, shifting the later parameters by one.
  - PostgreSQL compares schedules and leases against the statement's time rather than the transaction's start.
  - `Worker` is exported and the client gains `getWorker`, `getWorkers`, `countWorkers`, `countWorkersByTypeName`, `countRunningJobsByWorkerId`, `listWorkers` and `listWorkerJobs`.
  - Custom state adapters implement the new worker methods and attempt-token checks, list the running jobs that hold no attempt token for `listWorkerJobs({ workerId: null })`, and drop `extendJobAttempt` and `reclaimExpiredJobAttempts`; the [state adapter interface](https://kvet.github.io/queuert/integrations/state-adapters/#the-stateadapter-interface) lists the contract.
  - The dashboard adds Workers pages, links a running job's worker, warns about workers that lost their lease and job types with no live worker, and drops the "Deadline" sort.

### Minor Changes

- fa33ee2: Removed auto-refresh, the refresh button and the "List has changed" banner: reload the page or navigate to see fresh data. The dashboard is also easier to read and shows which version you are running: body text uses the system sans-serif font, with monospace kept for headings, labels, type names, IDs and JSON, and the top bar carries the dashboard's version.

  - Body text uses the system sans-serif font; headings, labels, status pills, type names, IDs and JSON stay monospace
  - The top bar shows the `@queuert/dashboard` version next to the logo
  - The auto-refresh interval picker is removed, and a stored auto-refresh setting is ignored
  - The refresh button and its "last loaded" label are removed from the top bar
  - The "List has changed · Show" banner on chain and job lists is removed, since lists no longer refresh in place
  - The top bar and page width match the docs site: translucent page-colored background, a brand underline under the active section, and a wider content column

### Patch Changes

- 6700274: Fix the chain and job list status selector, group the list filters into one filter bar, and restyle the selects.

  - Only the selected status is highlighted now; previously every status tab showed the active underline.
  - The status selector no longer shows a stray vertical scrollbar.
  - The status filter, the chain role select (All / Independent / Used as blocker), and sorting share a single labelled filter bar that sits on one line on wide screens and wraps on narrow ones.
  - The type switcher and the sort selects share one style, and browsers with customizable selects (`appearance: base-select`) show a matching styled picker; other browsers keep their native picker.

- 4c54665: Rescheduling a job or deleting a chain from the dashboard notifies workers only after the change commits, so a worker woken by the notification no longer looks for the job before it is visible.
- cee9361: The dashboard's type pages now share the lists' status filter, the find dialog also finds types, and type rows are simpler.

  - The chain and job type pages have the same status filter as the chain and job lists, with the number of matching types per status; types with nothing in the selected status are hidden. The pages always list types by name; the name filter and sort control are gone, since the find dialog now finds types.
  - The home page's chain and job type lists leave out types with no running chains or no blocked, pending or running jobs.
  - Type rows no longer show a total next to the type name.
  - The find dialog (`⌘K` / `Ctrl+K`) now also finds chain and job types by name and opens the chosen type's list.
  - The Overview tab is folded into the home page, opened by the Queuert logo.
  - Type search in the find dialog works like fzf: letters in order, space-separated words in any order, smart case, and best matches first. `Enter` opens the top matching type when the text is no chain, job or worker ID.
  - Completed chains and jobs are now shown in gray instead of green, so blocked, pending and running work stands out.

- Updated dependencies [51fa015]
- Updated dependencies [7a80970]
- Updated dependencies [690c5cf]
- Updated dependencies [8586b33]
- Updated dependencies [1a6d8c7]
- Updated dependencies [6f3903d]
- Updated dependencies [1a6d8c7]
- Updated dependencies [ed1c13b]
- Updated dependencies [4327b34]
- Updated dependencies [488a10a]
- Updated dependencies [88e70f4]
- Updated dependencies
- Updated dependencies [bc5cc1a]
- Updated dependencies [cfdc0f4]
- Updated dependencies [d6e1c62]
- Updated dependencies [ce2bfff]
- Updated dependencies [1a6d8c7]
  - queuert@0.17.0

## 0.16.0

### Major Changes

- da06e7d: Redesign the job model around the head row: a chain's head row _is_ the chain, and the chain's own facts — type name, status, deduplication key, trace context and completion time — live on that row and are written when the chain ends rather than inferred from its latest job. This is a breaking schema change that replaces the job tables: the database must already be at v0.15.1. On PostgreSQL, `migrateToLatest()` copies the tables while v0.15.1 workers keep running and blocks them only for a final swap that verifies the copy, which takes roughly a second per million jobs; on SQLite, all workers and clients must be stopped while it runs.

  - `ChainStatus` drops `"blocked"` and `"pending"`, leaving `"running" | "completed"`; a chain is running until its tail job completes terminally, and only the `completed` variant of `Chain` carries `output` and `completedAt`. Job status is unchanged (`blocked` stays a job status).
  - Completed jobs carry `continuedToId`: `null` with `output` when the job ended its chain, the successor's id (and no `output`) when it continued.
  - The running `Job` variant replaces the optional `leasedBy` / `leasedUntil` with `attemptAt` (when the current attempt started), `attemptBy` and `attemptUntil`.
  - Lease terminology becomes attempt terminology: `leaseConfig` → `attemptConfig` on processors and worker defaults (`leaseMs` → `timeoutMs`, `renewIntervalMs` → `heartbeatMs`; type `LeaseConfig` → `AttemptConfig`); log events `job_attempt_lease_expired` / `job_attempt_lease_renewed` / `job_reaped` → `job_attempt_expired` / `job_attempt_extended` / `job_attempt_reclaimed`; OTEL metrics `queuert.job.attempt.lease_expired` / `queuert.job.attempt.lease_renewed` / `queuert.job.reaped` → `queuert.job.attempt.expired` / `queuert.job.attempt.extended` / `queuert.job.attempt.reclaimed`.
  - `listChains`, `listJobs` and `listChainJobs` take flat options with a single `status` string instead of a `filter` object with arrays, and `orderBy` is status-dependent and checked at compile time (e.g. running jobs by `attemptAt` or `attemptUntil`, completed jobs and chains by `completedAt`). `root` is renamed `independent` on `listChains`, `listChainJobs` takes `chainTypeName` instead of `typeName`, its cursors are opaque, and `CreatedAtCursor` is renamed `TimestampWithIdCursor`.
  - Deduplication `scope` is now required, and `"incomplete"` is renamed `"running"`; a missing `scope` (previously defaulting to `"incomplete"`) or an unknown one now throws a `TypeError` at runtime.
  - Fix a race where a job created with `blockers` while a blocker chain was being continued in another transaction started as `pending` instead of `blocked`; the blocker check now reads the chain's status from its locked head row ([#4](https://github.com/kvet/queuert/issues/4)).
  - The dashboard follows the model: the chain status filter offers only running and completed.
  - Concurrent `migrateToLatest()` calls are safe across processes: PostgreSQL serializes them through a new single-row `{tablePrefix}migration_lock` table (SQLite relies on its single writer).
  - The migration history collapses to a single `001_initial_schema` migration that fresh installs and upgrades run alike; the 0.15.x records are removed from `{tablePrefix}migration`, and on PostgreSQL the `{tablePrefix}job_status` enum is dropped.
  - Schema: the job table is rebuilt with chain facts on the head row (`chain_status`, `chain_completed_at`, `chain_deduplication_key`), `continued_to_id` and `attempt_at` added, `leased_*` renamed `attempt_*`, `status` as `text` with a CHECK constraint, and job/blocker foreign keys dropped; indexes are replaced by one partial index per status. See the PostgreSQL and SQLite internals docs for the full layout.

- 23ed227: Anchor every listing query to a single type so it can use a type-specific index, and add type discovery so callers (and the dashboard) can find which types to list. `listChains` and `listJobs` now require a single `typeName` string instead of accepting an optional array.

  - Add `client.listChainTypeNames()` and `client.listJobTypeNames()`, which return a sorted array of the distinct chain and job type names present in the store.
  - Add `client.countByChainTypeNames()` and `client.countByJobTypeNames()` for per-status counts of the given type names, each capped with a `hasMore` flag.
  - **Breaking:** `listChains` and `listJobs` require `typeName: string`; the `chainId` and `jobId` filters are removed from both, and `chainTypeName` is removed from `listJobs` — use `listChainJobs({ chainId })` to read the jobs of a specific chain and `getJob`/`getJobs` to fetch jobs by id.

- 63e0378: Remove the `cascade` option from `deleteChains` and `deleteChain`. Cascade deletion, which expanded the requested chains to include the blocker chains they transitively depend on, is no longer supported: callers that relied on `cascade: true` must enumerate the chains to delete explicitly. Collect a chain's blocker chains with `getJobBlockers` and pass them in the same `deleteChains` call as the chain that depends on them (or delete the dependent chain first); deleting a chain that is still a blocker for a job outside the deleted set fails with `BlockerReferenceError` and deletes nothing.

  - `deleteChains({ cascade })` and `deleteChain({ cascade })` are no longer accepted.
  - The dashboard's delete dialog loses its cascade checkbox and `DELETE /api/chains/:id` no longer honors `?cascade=true`.

### Minor Changes

- d43b954: Redesign the dashboard UI. Types and lists are redesigned: list rows show their input and output at a glance, a new Overview home page shows totals per status across all types, and IDs are looked up from anywhere with Find by ID (`⌘K`). The API now answers malformed IDs with "not found" instead of a server error.

  - New Overview home page; `/` no longer redirects to the chain types.
  - A terminal-like look: monospace text, near-square corners. Types use one compact row each, and chain and job list rows show status, ID and time with one-line input and output previews; detail pages are a single column; status filtering moves to status tabs, and the "All" tab replaces clicking the selected count chip again.
  - Find by ID (`⌘K` / `Ctrl+K`) with a `/find` results page replaces the ID inputs and per-row "filter by ID" buttons; `/chains?ids=` and `/jobs?ids=` redirect to it.
  - Jobs rescheduled after an error show their attempt count and last error; chain detail shows its jobs in sequence and folds runs of repeated completed jobs.
  - A running chain's detail page names its current job and that job's status (the chain detail API returns it as `currentJob`); job rows link to their chain as "#N of chain-type · chain-id".
  - "Run now" reports failures instead of failing silently.
  - Blocked jobs on chain detail link to the job instead of its chain.
  - Delete warns up front when the chain is still a blocker, and returns to that type's list.
  - New Queuert logo in the top bar, also used as the browser tab icon.
  - Theme switch (System / Light / Dark), manual refresh with optional auto-refresh (off by default), and relative times that update live.
  - Malformed IDs return 404 from detail and action endpoints and are omitted from by-ids results; by-ids rejects more than 100 IDs with a 400; uncaught API errors return a 500 with an `{ error }` body like other API errors, instead of propagating to the host server (so host error middleware no longer sees them), and unknown `/api` paths or methods return a 404 instead of the dashboard page or a read.

- Queuert 0.16 rebuilds the job model around the chain's head row and reworks attempt handling around a single `finish` outcome API, with a one-step schema migration from v0.15.1. It also brings faster listing queries, a redesigned dashboard, and a leaner, more consistent public API. This release contains many breaking changes — review the upgrade notes before migrating.

### Patch Changes

- Updated dependencies [0719785]
- Updated dependencies [09f353d]
- Updated dependencies [24ff428]
- Updated dependencies [a44004b]
- Updated dependencies [a1e6c1a]
- Updated dependencies [67833e1]
- Updated dependencies [24ff428]
- Updated dependencies [dc5a2b8]
- Updated dependencies [e7dd362]
- Updated dependencies [314fe95]
- Updated dependencies [7cb4d94]
- Updated dependencies [da06e7d]
- Updated dependencies [23ed227]
- Updated dependencies
- Updated dependencies [63e0378]
- Updated dependencies [c2a4fe0]
- Updated dependencies [24ff428]
- Updated dependencies [ca681b1]
- Updated dependencies [63aa316]
  - queuert@0.16.0

## 0.15.1

### Patch Changes

- f7194ab: Fix a worker busy-loop and make Postgres job acquisition use the acquisition index. A worker whose slots were all busy kept polling the state adapter as fast as the event loop allowed: with a due job in the backlog the poll reported `0ms`, so the wait returned immediately and the worker re-entered the loop without being able to take work. Saturated workers now wait for a slot to free instead of polling. Separately, the Postgres `acquireJob` and `getNextJobAvailableInMs` queries matched jobs with `type_name IN (...)` and ordered by `scheduled_at`, which Postgres cannot satisfy from the `(type_name, scheduled_at)` acquisition index for more than one job type — it fell back to scanning and sorting the entire pending backlog on every acquisition and every poll. Both queries now look up each job type separately so the index is used, turning a scan of the backlog into one index lookup per job type. Workers polling a large Postgres backlog should see a substantial drop in database load.
  - Saturated in-process workers no longer poll `getNextJobAvailableInMs`; they wake when a slot frees or after `pollIntervalMs`
  - Postgres `acquireJob` / `getNextJobAvailableInMs` rewritten as per-job-type `LATERAL` lookups
  - On Postgres, when several job types are polled together, acquisition now picks a job type at random and takes its oldest due job, rather than always taking the globally oldest job; this keeps a backlogged job type from starving the others
  - Postgres `getNextJobAvailableInMs` no longer takes row locks on jobs scheduled in the future

- Updated dependencies [f7194ab]
  - queuert@0.15.1

## 0.15.0

### Major Changes

- 02b2167: Rename the client `triggerJob` / `triggerJobs` methods to `rescheduleJob` / `rescheduleJobs`, add an optional `schedule` param, introduce strict batch errors, and make breaking provider changes. No DB migration.
  - `client.triggerJob` → `client.rescheduleJob` and `client.triggerJobs` → `client.rescheduleJobs`. Both now accept an optional `schedule: { at: Date } | { afterMs: number }`; omitting it reschedules to now (the previous behavior) and a past time clamps to now, matching `startChain`. Only `pending` jobs are reschedulable, and batch validation stays atomic.
  - The error classes `JobNotTriggerableError` / `JobsNotTriggerableError` are renamed to `JobNotReschedulableError` / `JobsNotReschedulableError`. New batch error variants `JobsNotFoundError` and `JobsNotReschedulableError` are thrown by `client.rescheduleJobs` when one or more inputs are missing or not pending. The `status` property has been removed from `JobNotReschedulableError`; the batch variant exposes offending ids via `jobIds`.
  - The observability event `jobTriggered` is renamed to `jobRescheduled`; the OpenTelemetry counter `queuert.job.triggered` becomes `queuert.job.rescheduled` and the structured log entry `job_triggered` becomes `job_rescheduled`.
  - `jobRescheduled` is now also emitted by the worker retry path (after a failed attempt is rescheduled), not just by client reschedules, making it the single signal for "a job's `scheduledAt` changed." It carries the resolved `scheduledAt` — the value actually stored. Correspondingly, `jobAttemptFailed` is now a pure failure event — the previous `rescheduledAt` / `rescheduledAfterMs` fields are removed from it (and from the `job_attempt_failed` log entry); observability-adapter authors should read `scheduledAt` from `jobRescheduled` instead.
  - Both `jobCreated` and `jobRescheduled` now report the resolved `scheduledAt` (the absolute value stored after clamping a past time to now) and nothing else schedule-related. The redundant `scheduleAfterMs` field is dropped from both events and their log entries.
  - `StateProvider` (both `@queuert/postgres` and `@queuert/sqlite`) gains a required `transactionConcurrency: "concurrent" | "serialized"` field that reports whether two `withTransaction` callbacks can run in flight at once. Custom providers must declare it — use `"concurrent"` for connection-pool backed providers (pg, postgres-js, Drizzle, Kysely, Prisma over pg) and `"serialized"` for single-handle SQLite drivers.

### Minor Changes

- 385bec3: Dashboard UX improvements: infinite scroll, real links on cards, and smart back navigation.
  - List views (chains, jobs, chain detail jobs) now load the next page automatically as you scroll, with the "Load more" button retained as a manual fallback. Page size increased from 25 to 100. The chain detail view pages through its jobs via a new `GET /api/chains/{chainId}/jobs` endpoint and a `nextCursor` on the chain detail response. The chain detail "Blocking" list is likewise paged 100 at a time with cursor/limit support.
  - Chain and job cards are now real `<a>` links, so right-click, middle-click, or ⌘/Ctrl-click opens in a new tab. Nested filter buttons and chain links inside each card stay individually clickable, and cards are keyboard-focusable.
  - The back link now pops browser history to return you to where you came from (preserving filters), falling back to the relevant list when there is no in-app history (deep link, reload, or new tab).

### Patch Changes

- Updated dependencies [f5b7f9d]
- Updated dependencies [af22109]
- Updated dependencies [082650f]
- Updated dependencies [02b2167]
  - queuert@0.15.0

## 0.14.1

### Patch Changes

- ee13b9a: Conformance fixture cleanup. `StateConformanceFixture` now propagates `generateId` and `generateInvalidId` through to the cases — previously the runner only forwarded `stateAdapter` and `poisonTransaction`, so adapters configured with a custom `validateId` could not exercise the caller-supplied `id` path. As part of the fix, the separate `StateAdapterConformanceContext` and `NotifyAdapterConformanceContext` types were collapsed into `StateConformanceFixture` / `NotifyConformanceFixture` so a future field addition cannot be silently dropped at the fixture↔context bridge.
  - Added `generateId?: () => string` and `generateInvalidId?: () => string` to `StateConformanceFixture`; `runStateAdapterConformance` now forwards them.
  - Removed `StateAdapterConformanceContext` and `NotifyAdapterConformanceContext`. Callers that referenced these types (e.g. `it.extend<NotifyAdapterConformanceContext>(...)` in vitest specs) should switch to `StateConformanceFixture` / `NotifyConformanceFixture`.

- Updated dependencies [ee13b9a]
  - queuert@0.14.1

## 0.14.0

### Patch Changes

- Updated dependencies [66a3c9c]
- Updated dependencies [956bbd3]
- Updated dependencies [3da743c]
- Updated dependencies [0fd8d55]
- Updated dependencies [673d669]
  - queuert@0.14.0

## 0.13.0

### Minor Changes

- Add worker-level defaults and required cross-slice middleware, restore composition of multiple external slices for validation adapters, tighten public error class fields, align `@queuert/otel` metric attributes with OpenTelemetry semantic conventions, and make `executeSql.id` uniquely identify the resolved SQL so custom state providers can cache prepared statements by id alone.

  **Features:**
  - `createInProcessWorker`: new `defaults: { backoffConfig?, leaseConfig? }` option for fleet-wide fallbacks (resolution: processor → registry → worker `defaults` → library default), plus `InProcessWorkerDefaults` exported from the package root.
  - `createInProcessWorker`: new `requiredAttemptMiddleware` tuple enforces (at compile time against the merged slice middleware, and at runtime by reference identity) that every slice includes the listed `AttemptMiddleware` instances as an in-order subsequence. The worker does not execute them itself — this guarantees cross-cutting concerns (auth, tracing, logging) are wired into every slice without giving up the per-slice middleware model.
  - Validation adapters now accept either a single external slice or a `readonly` array, restoring the multi-slice composition path that was removed alongside `mergeJobTypeRegistries` in 0.12. New public `JobTypesDefinitions<T>` resolves either form to the merged `BaseJobTypeDefinitions` record.
  - `@queuert/postgres` and `@queuert/sqlite` re-export `RuntimeType` so custom state-provider authors can type their serialization/parsing without reaching into `@queuert/typed-sql`.
  - New `state-sqlite-bun` example demonstrates `@queuert/sqlite` running on `bun:sqlite`.

  **Breaking:**
  - `createInProcessWorker`: `workerId` option renamed to `workerName` — an optional human-readable label restricted to `/^[A-Za-z0-9._-]+$/`. The runtime always appends a random UUID to produce the final worker id (`${workerName}-${uuid}`, or just `${uuid}` when omitted), making duplicate worker ids impossible to express. Observability events and error fields continue to expose the full id under `workerId`.
  - Validation adapter signatures accept the "single slice or readonly array" shape `createClient` already takes; `ExternalJobTypeDefinitions` is no longer exported (use `JobTypeDefinitions` for a single slice or `JobTypesDefinitions` for either form). Adapter authors implementing `runValidationAdapterConformance` must add a `buildWithExternalSlices` fixture, and `buildWithExternalSlice`'s `blockers` tightens from a readonly array to a tuple — schemas under test must switch from `array(...)` to `tuple([...])` (`z.tuple`, `v.tuple`, `Type.Tuple`, `type([...])`).
  - Public error classes (`JobNotFoundError`, `ChainNotFoundError`, `JobTakenByAnotherWorkerError`, `JobAlreadyCompletedError`, `JobNotTriggerableError`, `WaitChainTimeoutError`) have their contextual fields (`jobId`, `chainTypeName`, etc.) tightened to non-optional `string` / `number`, and constructor options promoted from optional to required — caught errors no longer need null-checks. `JobTakenByAnotherWorkerError.leasedBy` is now `string | null` (an omitted constructor option is normalized to `null`); narrowings via `=== undefined` should switch to `=== null`.
  - `@queuert/otel`: every metric attribute key renamed to OpenTelemetry semantic-convention style (lowercase, dotted) to align with the span attributes already emitted by the tracing layer. Metric _names_ are unchanged, so queries still resolve — but dashboards, alerts, and recording rules that group by or filter on the old keys silently return empty results until updated. `workerId` → `queuert.worker.id`, `typeName` → `queuert.job.type`, `chainTypeName` → `queuert.chain.type`, `continued` → `queuert.job.continued`, `operation` → `queuert.adapter.operation`. Two value encodings also changed on `queuert.job.completed`: `queuert.job.continued` is now a real boolean (not `"true"` / `"false"`), and `queuert.worker.id` is omitted for workerless completions (no longer the literal string `"null"`).
  - `@queuert/postgres` and `@queuert/sqlite`: `executeSql`'s `id` now uniquely identifies the resolved SQL within a provider — the template applier folds variants like `schema` / `tablePrefix` into a hashed suffix. The built-in `pg.Pool` provider drops its SHA1 name-hash (`query.name = id`); built-in `better-sqlite3` and `node:sqlite` providers drop their per-database SQL→Statement maps and key the cache by `id`. Custom providers can do the same.

  **Fixes:**
  - Relax the generic bound on `AttemptMiddleware`'s `TStateAdapter` from `StateAdapter<BaseTxContext, any>` to `StateAdapter<any, any>`. The previous bound was unusable in practice: because the transaction-context type parameter appears in contravariant positions, no concrete adapter with a non-empty `txCtx` could satisfy `StateAdapter<BaseTxContext = {}, any>`. Adapter-aware middleware and generic test helpers now type-check without `any` workarounds.

### Patch Changes

- Updated dependencies
  - queuert@0.13.0

## 0.12.0

### Major Changes

- Restructure registries around composable slices, drop the `Job` prefix from chain naming across the public surface, add adapter `close()` lifecycle, split wake-hint budgets out of `notifyJobScheduled`, run pure-`SELECT` queries concurrently via `AsyncRwLock`, replace dedicated FOR-UPDATE getters with a `lock` option on the existing getters, run transaction-hook `flush`/`discard` concurrently for measurable throughput gains across every adapter, and cache prepared statements via an optional `id` on `TypedSql`. A schema migration `20260430000000_rename_chain_indexes` runs automatically via `migrateToLatest()` (Postgres uses `ALTER INDEX RENAME`; SQLite drops + recreates).

  **Features:**
  - Onion-style `AttemptMiddleware` (`wrapHandler` / `wrapPrepare` / `wrapComplete`) lets middleware wrap each phase of an attempt and inject typed context; chains run per-`Processors` slice instead of worker-wide.
  - Concurrent `SELECT` reads (`AsyncRwLock`) and concurrent transaction-hook flush — end-to-end throughput improves on every adapter (e.g. SQLite better-sqlite3 ~7.2k → ~8.4k jobs/s; Postgres pg notify ~1.5k → ~1.9k jobs/s).
  - Prepared-statement caching: pass `id` to `sql()` to enable per-statement preparation in built-in providers (postgres.js `prepare: true`, pg `query.name`, SQLite `db.prepare` cache).
  - `runValidationAdapterConformance` conformance runner exported from `queuert/conformance` for validation-adapter authors.
  - `UnknownJobTypeError` raised by merged `JobTypes` when a referenced type name isn't owned by any slice.

  **Breaking:**
  - Slice model: `JobTypeRegistry` / `JobTypeProcessorRegistry` → `JobTypes` / `Processors`. `createClient` / `createInProcessWorker` accept a single slice or array of slices; merge helpers (`mergeJobTypeRegistries`, `mergeJobTypeProcessorRegistries`) removed.
  - Middleware: `JobAttemptMiddleware` → `AttemptMiddleware`; lives on the `Processors` slice (`createProcessors({ attemptMiddleware })`).
  - Worker options: `pollIntervalMs` is top-level on `createInProcessWorker`; per-type `backoffConfig` / `leaseConfig` move onto `createProcessors`; the old worker-loop `backoffConfig` is renamed to `recoveryBackoffConfig`.
  - Chain naming: drop `Job` prefix everywhere — types (`Chain`, `ChainStatus`, `ChainNotFoundError`, `ChainData`), client methods (`startChain(s)`, `getChain`, `awaitChain`, `listChains`, `listChainJobs`, `completeChain`, `deleteChain(s)`), notify/observability events, log entry types and messages, and OTEL metrics (`queuert.chain.*`). Drop `ById` suffix on `StateAdapter` getters (`getJob`, `getChain`, `listChains`, `listChainJobs`, `deleteChains`). Filter parameters: `excludeJobChainIds` → `excludeChainIds`, `jobChainId` → `chainId`, `jobChainTypeName` → `chainTypeName`.
  - Adapter lifecycle: `NotifyAdapter` and `StateAdapter` now require an idempotent `close()`. Provider-level `close()` is optional, only on resource-owning providers. `PgPoolNotifyProvider` type removed (`createPgPoolNotifyProvider` returns plain `PgNotifyProvider`).
  - Wake hints: `notifyJobScheduled(typeName)` no longer takes a count. New `provideWakeHint(typeName, count)` and `consumeWakeHint(typeName)` methods, keyed by type name and additive across concurrent publishers.
  - Concurrent reads: `createAsyncLock` / `AsyncLock` → `createAsyncRwLock` / `AsyncRwLock` with `acquireRead()` / `acquireWrite()` returning a `Disposable`-compatible `LockHandle`. `SqliteStateProvider.executeSql` and `PgStateProvider.executeSql` require new `paramTypes` and `readOnly` fields; `params` is no longer optional. Custom SQLite providers must consult `readOnly` to opt into concurrent reads.
  - Lock option replaces FOR UPDATE getters: `getJobForUpdate` and `getLatestChainJobForUpdate` removed. Pass `lock: "exclusive"` to `getJob` / `getChain`. `getChain({ lock: "exclusive" })` now locks only the latest job in the chain.
  - Transaction-hook flush: cross-hook ordering is no longer guaranteed. Custom hooks needing ordering must register under a single key.
  - Cached prepared statements: custom providers see an optional `id?: string` on `executeSql`. Behind transaction-mode poolers (PgBouncer, Supavisor), write a custom provider that ignores `id`.
  - `RescheduleJobError` no longer carries `cause: undefined` when not supplied. `BaseTxContext` exported only from `queuert` (the duplicate from `queuert/internal` is removed).

  **Fixes:**
  - `@queuert/postgres`: `addJobsBlockersSql` now `FOR UPDATE`s the latest job of each blocker chain before inserting blockers, closing a race that could leave a blocked job stuck.

### Patch Changes

- Updated dependencies
  - queuert@0.12.0

## 0.11.0

### Minor Changes

- Promote in-process adapters to the public `queuert` entry (now async), add `queuert/conformance` runner for building and certifying custom adapters, and introduce singular `deleteJobChain` + plural `triggerJobs` client APIs. Add Redis Cluster support (new cluster notify examples), and optional `withSavepoint` hooks on `PgStateProvider` / `SqliteStateProvider` for drivers with native savepoint tracking. New guides and examples for prioritization and error recovery.

  **Breaking:**
  - `runInTransaction` → `withTransaction` (StateAdapter, Pg/Sqlite providers).
  - `HookDef` → `HookDefinition`.
  - `createPgNotifyAdapter` / `createRedisNotifyAdapter`: option `provider` → `notifyProvider`.
  - `createInProcessStateAdapter` / `createInProcessNotifyAdapter` are now async (and moved from `queuert/internal` to `queuert`).
  - `client.deleteJobChain` returns `undefined` for missing chains instead of throwing `JobChainNotFoundError`.
  - `StateAdapter`: `triggerJob` replaced by `triggerJobs`; `deleteJobChains` returns `{ deleted, blockerRefs }`; adapters now enforce blocker validation.
  - Custom `PgStateProvider` / `SqliteStateProvider`: `executeSql` takes `paramTypes` / `columnTypes` (replacing the `returns` flag).
  - `pgLiteral` / `sqliteLiteral` removed from public package entries.
  - `Job<…>` gained a `TOutput` generic parameter.

### Patch Changes

- Updated dependencies
  - queuert@0.11.0

## 0.10.0

### Minor Changes

- - Add `vacuum()` method to Postgres state adapter for on-demand dead-tuple reclamation on job tables. New `vacuum_tuning` migration configures fillfactor and aggressive autovacuum settings to reduce table bloat automatically
  - Add `vacuum()` method to SQLite state adapter for on-demand page reclamation via incremental vacuum. `migrateToLatest()` now validates that `auto_vacuum = INCREMENTAL` is set on the database
  - Fix NATS notification buffering: flush the connection after each publish to ensure timely delivery
  - Relax `@opentelemetry/api` peer dependency from `^1.9.0` to `^0.14.0`

### Patch Changes

- Updated dependencies
  - queuert@0.10.0

## 0.9.5

### Patch Changes

- - Add `excludeJobChainIds` option to deduplication, allowing callers to skip specific chains during deduplication matching
  - Improve Client type covariance: `Client<A | B>` is now assignable to `Client<A>`
  - Add compile-time validation that `createJobTypeProcessorRegistry` receives a client with all required job types
  - Export `BaseTxContext`, `HookDef`, and `TransactionHooksSavepoint` from the public API
  - Add cascade delete option for job chains in the dashboard UI and API
  - BREAKING: `createDashboard` is now async and must be awaited
- Updated dependencies
  - queuert@0.9.5

## 0.9.4

### Patch Changes

- Mutating client methods (`startJobChain`, `startJobChains`, `deleteJobChains`, `triggerJob`, `completeJobChain`) now enforce that a transaction context from `runInTransaction` is provided at runtime, throwing `TransactionContextRequiredError` if omitted. This matches the existing TypeScript type requirements and ensures consistent behavior for JavaScript callers.
- Updated dependencies
  - queuert@0.9.4

## 0.9.3

### Patch Changes

- Simplified `JobAttemptMiddleware` type signature — the second type parameter (`TJobTypeDefinitions`) has been removed from `JobAttemptMiddleware` and `JobTypeProcessorDefaults`. Middleware definitions are now simpler: use `JobAttemptMiddleware<typeof stateAdapter>` instead of `JobAttemptMiddleware<typeof stateAdapter, JobTypeRegistryDefinitions<typeof registry>>`. Additionally, `ResolvedJobChain` now correctly excludes `undefined` from the output type of intermediate chain steps.
- Updated dependencies
  - queuert@0.9.3

## 0.9.2

### Patch Changes

- Fix broken package exports in published npm packages
- Updated dependencies
  - queuert@0.9.2

## 0.9.1

### Patch Changes

- Fix broken package exports in published npm packages
- Updated dependencies
  - queuert@0.9.1

## 0.9.0

### Minor Changes

- ### Features
  - Error messages stored for failed jobs now include the full stack trace and custom Error properties instead of just `[object Object]` or a bare message string.
  - New observability events `jobChainDeleted` and `jobTriggered` are emitted through logging, OTel, and custom observability adapters.
  - `triggerJob` now guards against non-pending jobs and uses row-level locking to prevent race conditions.

  ### Breaking changes
  - The Postgres adapter default schema is now `"public"` with table prefix `"queuert_"` (previously `"queuert"` schema with no prefix). Pass `{ schema: "queuert", tablePrefix: "" }` to `createPgStateAdapter` to preserve existing behavior.
  - Several internal type exports have been removed: `NavigationMap`, `BaseNavigationMap`, `BaseNavigationEntry`, `JobTypeRegistryNavigation`, `ChainJobTypeNames`, `ContinuationJobTypes`, `EntryJobTypeDefinitions`, `BlockedJobTypeNames`, `ChainTypesReaching`, `JobTypeProcessorRegistryNavigation`, `processorNavigationSymbol`. Use `JobTypeNames`, `JobTypeEntryNames`, and `JobTypeProperty` as replacements where applicable.
  - Merged registry definitions are now a union type instead of an intersection.

### Patch Changes

- Updated dependencies
  - queuert@0.9.0

## 0.8.1

### Patch Changes

- ### Dashboard
  - Fixed job detail continuation lookup to use a targeted query instead of fetching the entire chain, significantly improving performance for long chains.
  - Fixed a race condition where changing filters while a "load more" request was in-flight could append stale results in the chain and job list views.
  - The `leasedBy` badge in the job list now only appears for running jobs.
  - Fixed TypeScript type inference for `createDashboard` — the `client` option now preserves generic types instead of requiring `Client<any, any>`.

- Updated dependencies
  - queuert@0.8.1

## 0.8.0

### Minor Changes

- **Breaking changes:**
  - Renamed worker and client options for clarity: `registry` is now `jobTypeRegistry`, `processorRegistry` is now `jobTypeProcessorRegistry`, `processDefaults` is now `jobTypeProcessorDefaults`. The `InProcessWorkerProcessDefaults` type is now `JobTypeProcessorDefaults`. `mergeJobTypeRegistries` and `mergeJobTypeProcessorRegistries` now take `{ slices: [...] }`.
  - The `Job` type now has a 5th type parameter `TOutput`. Completed jobs expose an `output` field.
  - Dashboard now takes a `Client` instance instead of raw adapters.

  **New features:**
  - `triggerJob` client method: trigger a pending job immediately, bypassing its scheduled time.
  - `listJobs` now supports a `jobChainTypeName` filter to query jobs by their chain's type.
  - `createJobTypeProcessorRegistry` rejects merged registries at runtime with a clear error message.

  **Bug fixes:**
  - `continueWith` now uses distributive conditional types for correct type checking across union job types.
  - `completeJobChain` rejects un-narrowed union jobs, preventing ambiguous completions.

  **Dashboard:**
  - Chain deletion with confirmation dialog.
  - "Trigger" button for pending jobs.
  - Dashboard now uses the Client API internally with seroval serialization, preserving Date objects in the UI.

### Patch Changes

- Updated dependencies
  - queuert@0.8.0

## 0.7.0

### Minor Changes

- - Add savepoint support to `TransactionHooks` for automatic rollback of buffered side effects. New methods: `withSavepoint(fn)` and `createSavepoint()`. Hook definitions can now provide a `checkpoint` callback.
  - Fix: lease renewal now only runs in staged mode, avoiding unnecessary work in atomic/deferred modes.
  - Fix: error handler properly rolls back transactions on inner failure, preventing inconsistent job state.
  - Fix: default `TJobId` type corrected from `string` to `UUID` on built-in adapters.
  - `StateAdapter.withSavepoint` is now required with simplified positional signature.
  - `HookDef` and `TransactionHooksSavepoint` types are now exported.

### Patch Changes

- Updated dependencies
  - queuert@0.7.0

## 0.6.0

### Minor Changes

- **New: Batch `startJobChains` API** — Create multiple job chains in a single operation with type-safe returns and optimized DB round-trips.

  **New: Savepoint-protected user callbacks** — `prepare` and `complete` callbacks run inside savepoints on PostgreSQL, preventing transaction poisoning. Custom adapters can opt in via `withSavepoint`.

  **Breaking: StateAdapter interface updated** — `createJob`/`addJobBlockers` replaced by batched `createJobs`/`addJobsBlockers`.

  **Breaking: Removed type exports** — `CompleteJobChainResult` and `JobChainCompleteOptions` are now internal.

### Patch Changes

- Updated dependencies
  - queuert@0.6.0

## 0.5.1

### Patch Changes

- Add compile-time validation for job type definitions and processor registries. Validation adapters now surface definition errors (missing output schemas, invalid blocker references, unknown type names) as TypeScript errors instead of accepting them silently. `createInProcessWorker` rejects processor registries containing job types unknown to the client at compile time. New exported types: `ValidatedJobTypeDefinitions`, `JobTypeDefinitionErrors`.
- Updated dependencies
  - queuert@0.5.1

## 0.5.0

### Minor Changes

- **Renamed core APIs for consistency**: `defineJobTypes` is now `defineJobTypeRegistry`, processor registries use `createJobTypeProcessorRegistry`, and `createInProcessWorker` accepts `processorRegistry`. `mergeJobTypeProcessors` is now `mergeJobTypeProcessorRegistries`.

  **`continueWith` restricted to local types**: `continueWith` targets now validate against local job type definitions only. Blockers remain validated against the full set (local + external).

  **Faster type checking**: Navigation types rewritten in tail-recursive form with precomputed maps, reducing type instantiations by up to 86% in blocker-heavy scenarios.

### Patch Changes

- Updated dependencies
  - queuert@0.5.0

## 0.4.0

### Minor Changes

- Add feature slices with `mergeJobTypeRegistries` and `mergeJobTypeProcessors`

  Split job type definitions and processors into independent feature modules (slices), then merge them at the application level. Duplicate job types are detected at both compile time and runtime.

  `defineJobTypes` now accepts an optional `TExternal` type parameter for compile-time validation of cross-slice blocker and continueWith references.

  Other changes:
  - Trace context types narrowed from `unknown` to `string | null` across `ObservabilityAdapter`, `StateAdapter`, and all storage backends. Postgres trace columns changed from `jsonb` to `text` (migration required).
  - Navigation utility types renamed for clarity: `JobOf` -> `ResolvedJob`, `JobChainOf` -> `ResolvedJobChain`, `ChainJobTypes` -> `ChainJobTypeNames`, and others.
  - Handler/callback types renamed: `AttemptHandlerFn` -> `AttemptHandler`, `PrepareFn` -> `AttemptPrepare`, `CompleteFn` -> `AttemptComplete`, `CompleteCallbackOptions` -> `AttemptCompleteOptions`, `PrepareConfig` -> `AttemptPrepareOptions`.
  - Registry phantom property replaced with symbol; use `JobTypeRegistryDefinitions<T>` utility type. `PartialJobTypeReference` replaced by `JobTypeReference` union.
  - `JobTypeRegistryConfig` now requires `getTypeNames` callback.

### Patch Changes

- Updated dependencies
  - queuert@0.4.0

## 0.3.2

### Patch Changes

- Replace the per-request CSP `nonce` option with a new `basePath` option on `createDashboard()`. Set `basePath` to your mount prefix when serving the dashboard at a sub-path. The `fetch` handler no longer accepts a second argument. The frontend now derives its base URL from the `<base>` tag, making sub-path routing and asset loading reliable across reverse-proxy setups.
- Updated dependencies
  - queuert@0.3.2

## 0.3.1

### Patch Changes

- Fix dashboard sub-path asset loading and CSP nonce support. Update documentation with API reference section.
- Updated dependencies
  - queuert@0.3.1

## 0.3.0

### Minor Changes

- ### Breaking Changes
  - Redesigned worker to use parallel slot-based execution model
  - Simplified API naming by removing redundant `Queuert` prefix (`createClient`, `createInProcessWorker`)
  - Simplified worker config API by reducing property verbosity
  - Renamed deduplication API from strategy to scope
  - Replaced `withNotify` with `CommitHooks` for explicit side-effect buffering
  - Renamed `CommitHooks` to `TransactionHooks` and added discard support
  - Accept client instance in `createInProcessWorker` instead of individual adapters
  - Replaced `startBlockers` callback with `blockers` array
  - Removed `originId` from job model, use deduplication key for continuations
  - Removed `rootChainId` from job model, unified chain deletion
  - Removed `updatedAt` from `StateJob` and database schema
  - Removed state adapter retry wrapper
  - Split trace context into separate chain and job fields
  - Moved blockers from `Job` base type to separate `JobWithBlockers` wrapper
  - Renamed `waitForJobChainCompletion` to `awaitJobChain`
  - Renamed state adapter methods for clarity and consistency
  - Improved error classes and client API consistency
  - Added `chain_index` for deterministic chain ordering and continuation dedup
  - Changed `deleteJobChains` to return deleted chains
  - Added distributed tracing to `ObservabilityAdapter`
  - Hardcoded `queuert` metric prefix and removed messaging semantic convention attributes in OTEL adapter
  - Cleaned up type exports and renamed reference types

  ### New Features
  - **Dashboard**: New `@queuert/dashboard` package with job and chain listing UI
  - **Client query API**: Pagination and type narrowing for `queryJobs` and `queryJobChains`
  - **Distributed tracing**: OTEL blocker spans with trace context persistence across job chains
  - **Cascade deletion**: `cascade` option on `deleteJobChains` for transitive dependency deletion
  - **`awaitJobChain`**: Await chain completion with configurable polling
  - **Table prefix**: PostgreSQL adapter `tablePrefix` configuration option
  - **Migration tracking**: Migration version tracking for PostgreSQL and SQLite adapters
  - **Transaction hooks**: `createTransactionHooks` for manual flush/discard lifecycle
  - **Documentation site**: Astro-based docs with TSDoc API reference generation

  ### Improvements
  - Parallel slot-based worker execution for better throughput
  - Workers only subscribe to job notifications when idle slots are available
  - Buffered observability events via transaction hooks
  - State and notify adapter conformance test suites for adapter authors
  - Comprehensive examples: query, chain-awaiting, chain-deletion, blockers, error-handling, timeouts, workerless, scheduling, deduplication, processing modes, NATS, multi-worker, ArkType validation, memory footprint benchmark
  - Shared TypeScript configuration via `@queuert/tsconfig` package
  - Redesigned dashboard to use standard Web APIs instead of Hono

  ### Bug Fixes
  - Fixed workers reaping their own in-progress jobs with concurrent slots
  - Scoped deduplication key by chain type name
  - Fixed context leakage to independent chains during job processing
  - Fixed orphaned timers blocking process exit
  - Removed notification listeners before releasing PostgreSQL pool client
  - Only subscribe to job notifications when worker has idle slots
  - Added NOT NULL constraint to `chain_id` column in PostgreSQL and SQLite schemas

### Patch Changes

- Updated dependencies
  - queuert@0.3.0

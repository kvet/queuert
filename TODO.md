# Short term

- [EPIC] Chain policies on core primitives. Closing [#3](https://github.com/kvet/queuert/issues/3). See `design/chain-policies.md`.
  - [TASK] Chain key: `chain_deduplication_key` becomes `chain_key` under a partial unique index per type among running chains; `key` on create, `getChain` by key returns the running chain, `listChains` by key pages its history; `deduplication` removed
  - [TASK] Priority: an integer from -5 to 5 read per level in the claim; drop `job_pending_idx` if unused; claim-with-priorities benchmark
  - [TASK] Gates, markers and the hook pass with no kind; measure the no-policy path against the previous commit
  - [TASK] Recurrence and `StateRecurrencePolicyAdapter`; built-in cleanup and state metrics on it (`design/builtin-cleanup.md`, `design/builtin-state-metrics.md`)
  - [TASK] Idempotency (throttle folded in), debounce and rerun, each with its policy state adapter
  - [TASK] Concurrency and pacing, acting when attempts start; a reschedule into the future releases a held permit; `ConcurrencySelfDeadlockError`; contention benchmark
  - [TASK] Overdue anchored on a `due_at` that backoff leaves alone instead of the chain's `createdAt`
  - [TASK] Public `definePolicyKind`, registered on the client
  - [TASK] Dashboard views for chain keys, concurrency and recurrences, with policy name discovery
- [EPIC] how to cleanup chains with 1k+ jobs in a single transaction (SQLite WAL, PG lock footprint)? introduce truncateChainJobs?
  - [TASK] Deleting a blocker and its dependent in one `deleteChains` call

# Medium term

- [EPIC] MongoDB adapter. See `design/mongodb-adapter.md`.
- [EPIC] Redis state adapter performance and open problems. See `design/redis-state-adapter-performance.md`.
- [EPIC] Unbounded blockers. See `design/unbounded-blockers.md`.
  - [TASK] Fix slow list blockers and blocking query

# Long term

- [IDEA] PostgreSQL pipelining
- [IDEA] Bring back the wake budget
- [IDEA] Reset jobs in chains + dashboard
- [IDEA] Split dashboard into API and UI packages (to use the API in other contexts, e.g. CLI)
- [IDEA] CLI tool
- [IDEA] MCP server
- [IDEA] Add OpenTelemetry logs support to @queuert/otel adapter (OTEL logs API is experimental)
- [IDEA] Hard timeout (worker threads) - True isolation with `terminate()`; enables memory limits and untrusted code sandboxing
- [IDEA] Partitioned PG adapter

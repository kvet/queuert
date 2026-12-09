# Short term

- [EPIC] Chain policies. Closing [#3](https://github.com/kvet/queuert/issues/3). See `design/chain-policies/README.md`, prototype in `design/policies-prototype/`.
  - [TASK] Recurrence: the `gated` job status, recurring chain types with `overlap`, `setRecurrence` and the series methods; no-policy claim benchmark. See `design/chain-policies/recurrence.md`
  - [TASK] Built-in cleanup on recurrence. See `design/builtin-cleanup.md`
  - [TASK] Built-in state metrics on recurrence. See `design/builtin-state-metrics.md`
  - [TASK] Policy definitions and idempotency: `defineChainPolicies`, policy slices, `createChain({ idempotency })` with `outcome`, key methods, cleanup sweep. See `design/chain-policies/idempotency.md`
  - [TASK] Join queues and `deduplication` removed, with `migrateDeduplicationKeys`. See `design/chain-policies/join-queues.md`
  - [TASK] Wait queues, with batched wakes on the `queuert/queue-wake` system chain: settle the review's open points first; contention benchmark. See `design/chain-policies/wait-queues.md`
  - [TASK] Named limits and costs. See `design/chain-policies/named-limits.md`
  - [TASK] Pacing. See `design/chain-policies/pacing.md`
  - [TASK] Debounce. See `design/chain-policies/debounce.md`
  - [TASK] Throttle. See `design/chain-policies/throttle.md`
- [EPIC] how to cleanup chains with 1k+ jobs in a single transaction (SQLite WAL, PG lock footprint)? introduce truncateChainJobs?
  - [TASK] Deleting a blocker and its dependent in one `deleteChains` call

# Medium term

- [EPIC] Unbounded blockers. See `design/unbounded-blockers.md`.
  - [TASK] Fix slow list blockers and blocking query
- [EPIC] Standard Schema in `defineJobTypes`: accept a Standard Schema in any `typed<T>()` slot (sync `validate` only, identity schemas), describe job types from Standard JSON Schema with one library-agnostic walker, fold the zod/valibot/arktype examples into one; codec examples stay on `createJobTypes`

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

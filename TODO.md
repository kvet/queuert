# Short term

- [EPIC] Chain middlewares. Closing [#3](https://github.com/kvet/queuert/issues/3). See `design/chain-middlewares/README.md`; `pnpm exec tsc -p design/chain-middlewares` checks the prototypes.
  - [TASK] Blocked on jobs only: chains lose `blocked`, the claim marks due jobs with incomplete blockers, `orderBy: "priorityScheduledAt"`; amends the unreleased migration 003. See `design/chain-middlewares/1-blocked-jobs/README.md`
  - [TASK] Identity key and chain middlewares: `chain_identity_key`, `createChainMiddleware`, deduplication, debounce and throttle, `deduplication: { key, scope }` moved to the deduplication middleware with `scope` deprecated; decide the identity lock and debounce's read of a locked head first. See `design/chain-middlewares/2-chain-middlewares/README.md`
  - [TASK] Recurrence guide on deduplication, runs that create their next run, with built-in cleanup and built-in state metrics moved onto it. See `design/chain-middlewares/3-recurrence/README.md`, `design/builtin-cleanup.md`, `design/builtin-state-metrics.md`
  - [TASK] Gated chains: `gate`, `admit`, the claim skips gated heads; check the claim's generic plan by hand. See `design/chain-middlewares/4-gated-chains/README.md`
  - [TASK] Admission: middlewares that gate and release, `onUpdate`, built-in concurrency with `total` and `perKey`; decide where concurrency keeps its counts first. See `design/chain-middlewares/5-admission/README.md`
  - [TASK] Userland middlewares: cost budget, tenant cap beside an external account cap, admission in a job, fairness. See `design/chain-middlewares/6-userland-middlewares/README.md`
- [EPIC] how to cleanup chains with 1k+ jobs in a single transaction (SQLite WAL, PG lock footprint)? introduce truncateChainJobs?
  - [TASK] Deleting a blocker and its dependent in one `deleteChains` call
- [TASK] Rename `defineJobTypes` to `createJobTypes` and the callback `createJobTypes` to `createCustomJobTypes`, so every public API uses `create`; `createChainMiddleware` follows, taking `typed<T>()` or a Standard Schema, with no `define` twin. Ship it in the open major release, with a migration note for the reused `createJobTypes` name

# Medium term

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
- [IDEA] Standard Codec in `defineJobTypes` slots, once the spec lands (https://github.com/standard-schema/standard-schema/pull/180): `~standard.decode`/`encode` map onto the registry's decode/encode, so a schema that transforms (a `Date` stored as a string) is allowed when it is a codec; would fold the `codec-zod` example into the value form, leaving the callback form for whole-registry codecs like superjson

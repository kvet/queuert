# Short term

- [EPIC] Chain middlewares. Closing [#3](https://github.com/kvet/queuert/issues/3). See `design/chain-middlewares/README.md`; `pnpm exec tsc -p design/chain-middlewares` checks the prototypes.
  - [TASK] `listJobs` and `countJobs` with `orderBy: "priorityScheduledAt"`, listing pending jobs in claim order; its cursor carries the priority
  - [TASK] Read locks: the state adapter defines its locks at runtime and in types (`"shared"` and `"skip"` on PostgreSQL), taken by every locking read. See `design/chain-middlewares/1-read-locks/`
  - [TASK] Chain inputs: `setChainInputs` and `setChainInput` for pending chains. See `design/chain-middlewares/2-chain-inputs/`
  - [TASK] Gates and the gated status: `gated` job status, `chain_gates` on the head job, blockers counted while gated. See `design/chain-middlewares/3-gates/`
  - [TASK] Chain middleware contract: definition and implementation, the four batch wrappers, `client.middlewares`, `admitChains`, both modes for built-ins. See `design/chain-middlewares/4-chain-middlewares/`
  - [TASK] Legacy deduplication middleware: its store, the copy of `chain_deduplication_key`, core's `deduplication` option removed. See `design/chain-middlewares/5-legacy-deduplication/`
  - [TASK] Recurrence middleware: its store, `nextRun` on `dueSince`, `getRecurrence` and `stopRecurrence`, guide and example. See `design/chain-middlewares/6-recurrence/`
  - [TASK] Debounce middleware: its store, gated pending chain, newest input, guide and example. See `design/chain-middlewares/7-debounce/`
  - [TASK] Userland cost limit example and guide recipe. See `design/chain-middlewares/8-cost-limit/`
  - [TASK] Userland idempotency example and guide recipe: an application table maps a key to the first chain. See `design/chain-middlewares/9-idempotency/`
- [EPIC] how to cleanup chains with 1k+ jobs in a single transaction (SQLite WAL, PG lock footprint)? introduce truncateChainJobs?
  - [TASK] Deleting a blocker and its dependent in one `deleteChains` call
- [BUG] The client's `getWorker` and `getWorkers` take no `lock`, while the state adapter's `getWorkers` does: add `lock: "exclusive"`, requiring the caller's transaction, as `getJob(s)` does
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

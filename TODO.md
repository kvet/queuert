# Short term

- [EPIC] Chain middlewares. Closing [#3](https://github.com/kvet/queuert/issues/3). See `design/chain-middlewares/README.md`; `pnpm exec tsc -p design/chain-middlewares` checks the prototypes.
  - [TASK] `listJobs` and `countJobs` with `orderBy: "priorityScheduledAt"`, listing pending jobs in claim order; its cursor carries the priority
  - [TASK] Chain inputs: `setChainInputs` and `setChainInput` for pending chains. See `design/chain-middlewares/1-chain-inputs/`
  - [TASK] Gates and the gated status: `gated` job status, `chain_gates` on the head job, blockers counted while gated. See `design/chain-middlewares/2-gates/`
  - [TASK] Chain middleware contract: definition and implementation, the four batch wrappers, `client.middlewares`, `admitChains`, both modes for built-ins. See `design/chain-middlewares/3-chain-middlewares/`
  - [TASK] Legacy deduplication middleware: its store, the copy of `chain_deduplication_key`, core's `deduplication` option removed. See `design/chain-middlewares/4-legacy-deduplication/`
  - [TASK] Recurrence middleware: its store and tick job type, `nextRun`, `getRecurrence` and `stopRecurrence`, guide and example. See `design/chain-middlewares/5-recurrence/`
  - [TASK] Debounce middleware: its store, gated pending chain, newest input, guide and example. See `design/chain-middlewares/6-debounce/`
  - [TASK] Userland cost limit example and guide recipe. See `design/chain-middlewares/7-cost-limit/`
  - [TASK] Userland idempotency example and guide recipe: an application table maps a key to the first chain. See `design/chain-middlewares/8-idempotency/`
- [EPIC] how to cleanup chains with 1k+ jobs in a single transaction (SQLite WAL, PG lock footprint)? introduce truncateChainJobs?
  - [TASK] Deleting a blocker and its dependent in one `deleteChains` call
- [TASK] Rename the health definitions to health thresholds, following the `define*` / `create*` rule: `createHealthDefinitions` to `defineHealthThresholds` with the options `thresholds` and `defaultThresholds`, `mergeHealthDefinitions` to `mergeHealthThresholds`, the `HealthDefinitions` type to `HealthThresholds`, the `healthDefinitions` option of `createDashboard` to `healthThresholds`, and the `health-definitions/` files; stop exporting the type of one job type's thresholds (`HealthDefinition`), consider `jobMinConsecutiveFailures` next to `chainOverdueMs`, and simplify the types, which need only the job type names and one symbol. Ship it in the open major release
- [TASK] Rename `createProcessors` to `defineAttemptHandlers`, following the `define*` / `create*` rule, and bring the names around it in line: the `Processors` type, `pickProcessors` and `omitProcessors`, the `processors` options of `createProcessors` and `createWorkerRunner`, and the `job-type-processors/` files. Ship it in the open major release
- [EPIC] Support batches of 1,000 on PostgreSQL without quadratic plans or JIT compilation
  - [TASK] `createJobs`: a cached generic plan estimates one row for `to_insert` and joins it to `inserted_jobs` with a nested loop, so 1,000 chains take about 50 ms instead of about 15 ms with a custom plan
  - [TASK] `setChainPriorities`: the tail lookup rescans every updated row once per chain, and crosses `jit_above_cost` between 1,500 and 2,000 chains
  - [TASK] `unblockJobs`: the cost crosses `jit_above_cost` between 2,000 and 3,000 blockers; find the cause
  - [TASK] Query benchmark: add batches of 1,000, run them under cached generic plans too, and check the statements inside `blocker_levels_fn_v1`, which `EXPLAIN` does not show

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

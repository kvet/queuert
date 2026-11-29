# Short term

- [EPIC] Chain identity. Closing [#3](https://github.com/kvet/queuert/issues/3). See `design/chain-identity.md`.
  - [TASK] List chains by identity — `listChains` gains an `identity` filter to page through the full recurrence history of a key
- [EPIC] how to cleanup chains with 1k+ jobs in a single transaction (SQLite WAL, PG lock footprint)? introduce truncateChainJobs?
  - [TASK] Deleting a blocker and its dependent in one `deleteChains` call
- [TASK] Built-in cleanup. See `design/builtin-cleanup.md`.
- [TASK] Built-in state metrics. See `design/builtin-state-metrics.md`.
  - [EPIC] Align `@queuert/otel` with OpenTelemetry messaging semantic conventions
- [TASK] Fix flaky Redis "notify > handles distributed blocker jobs" — 80–88 ms against a 100 ms budget. See "Notify latency" in `design/redis-state-adapter-performance.md`.

# Medium term

- [EPIC] MongoDB adapter. See `design/mongodb-adapter.md`.
- [EPIC] Redis state adapter performance and open problems. See `design/redis-state-adapter-performance.md`.
- [EPIC] Unbounded blockers. See `design/unbounded-blockers.md`.
  - [TASK] Fix slow list blockers and blocking query

# Blocked

- [TASK] Move the hand-rolled overlays (the dashboard's chain actions menu and mobile menu, the docs mobile drawer, the dashboard's `Fact` hint) onto Kobalte's `DropdownMenu`, `Popover`, `Dialog` and `Tooltip` once they work on Solid 2: on `@kobalte/core@2.0.0-alpha.5` the dialog ignores Escape and the popover never renders its content

# Long term

- [IDEA] Singletons/concurrency limit
- [IDEA] Built-in job priority
- [IDEA] PostgreSQL pipelining
- [IDEA] Bring back the wake budget
- [IDEA] Reset jobs in chains + dashboard
- [IDEA] Split dashboard into API and UI packages (to use the API in other contexts, e.g. CLI)
- [IDEA] CLI tool
- [IDEA] MCP server
- [IDEA] Add OpenTelemetry logs support to @queuert/otel adapter (OTEL logs API is experimental)
- [IDEA] Hard timeout (worker threads) - True isolation with `terminate()`; enables memory limits and untrusted code sandboxing
- [IDEA] Partitioned PG adapter

# Short term

- [EPIC] Redis state adapter performance and open problems. See `design/redis-state-adapter-performance.md`.
- [EPIC] MongoDB adapter. See `design/mongodb-adapter.md`.
- [TASK] Fix slow list blockers and blocking query

# Medium term

- [TASK] Built-in cleanup. See `design/builtin-cleanup.md`.
- [TASK] Built-in state metrics. See `design/builtin-state-metrics.md`.
- [TASK] Move the hand-rolled overlays (the dashboard's chain actions menu and mobile menu, the docs mobile drawer, the dashboard's `Fact` hint) onto Kobalte's `DropdownMenu`, `Popover`, `Dialog` and `Tooltip` once they work on Solid 2: on `@kobalte/core@2.0.0-alpha.5` the dialog ignores Escape and the popover never renders its content
- [EPIC] Chain identity. Closing [#3](https://github.com/kvet/queuert/issues/3). See `design/chain-identity.md`.
  - [TASK] List chains by identity — `listChains` gains an `identity` filter to page through the full recurrence history of a key
- [EPIC] Unbounded blockers. See `design/unbounded-blockers.md`.
- [EPIC] how to cleanup chains with 1k+ jobs in a single transaction (SQLite WAL, PG lock footprint)? introduce truncateChainJobs?
- [EPIC] Align `@queuert/otel` with OpenTelemetry messaging semantic conventions
- [TASK] Deleting a blocker and its dependent in one `deleteChains` call
- [TASK] Registered type names API — `client.getJobTypeNames()` / `getChainTypeNames()` return only the names stored in the database; a state snapshot that records zeros or a spec that checks alert config against every job and chain type needs the names the client's job types register, and today calls `getTypeNames()` on every slice and wraps `validateEntry` in a try/catch to tell entry types apart (e.g. `client.getRegisteredTypeNames({ entry?: boolean })` or `slice.isEntry(typeName)`)

# Long term

- [IDEA] PostgreSQL pipelining
- [IDEA] Bring back the wake budget
- [IDEA] Built-in job priority
- [IDEA] Reset jobs in chains + dashboard
- [IDEA] Split dashboard into API and UI packages (to use the API in other contexts, e.g. CLI)
- [IDEA] CLI tool
- [IDEA] MCP server
- [IDEA] Ship an agent skill in the npm package — like `arktype@2.2.9`, which publishes `skills/arktype/SKILL.md` via `files`, so installing it shows an "agent skills awaiting approval" prompt (`pnpm approve`). A `queuert` skill could cover defining job types, chains, workers and adapter setup, and link to the docs site.
- [IDEA] Add OpenTelemetry logs support to @queuert/otel adapter (OTEL logs API is experimental)
- [IDEA] Hard timeout (worker threads) - True isolation with `terminate()`; enables memory limits and untrusted code sandboxing
- [IDEA] Singletons/concurrency limit
- [IDEA] Partitioned PG adapter
- [IDEA] Browser runtime support - SQLite WASM (OPFS) state adapter, Web Workers as job processors, BroadcastChannel notify adapter

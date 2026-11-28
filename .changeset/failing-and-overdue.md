---
"queuert": major
"@queuert/postgres": minor
"@queuert/sqlite": minor
"@queuert/mysql": minor
"@queuert/redis": minor
"@queuert/dashboard": minor
---

Jobs that keep failing and chains that run too long can be listed, counted and shown in the dashboard. `listJobs` and `countJobs` take `minConsecutiveFailures`, and an overdue chain is a running chain created before a cutoff (`status: "running"` and `to`). The count methods take a batch of filters with the same options as the list methods and return a capped `{ count, hasMore }` per filter in input order. The indexes that serve the new filters ship in the same `002_schema_v2` migration as the chain `blocking` flag.

- `client.countChains({ filters })` and `client.countJobs({ filters })` replace `countChainsByTypeName` and `countJobsByTypeName`; `client.countWorkers({ filters })` replaces `countWorkers()` and `countWorkersByTypeName`, and `client.countWorkerJobs({ filters: [{ workerId }] })` replaces `countRunningJobsByWorkerId`.
- `client.listJobs` and `client.countJobs` take `minConsecutiveFailures: n`, a positive integer; jobs filtered by it are ordered by `createdAt`.
- `client.listWorkers` and `client.countWorkers` take `expired: boolean` and a `typeName` typed to the client's job type names, and `listWorkers` lists newest workers first by default.
- `Worker` takes the job type names as a second type parameter; `ChainFilter`, `JobFilter` and `WorkerFilter` are exported.
- `client.listBlockedJobs` takes `chainTypeName` instead of `typeName`.
- PostgreSQL and MySQL: `listJobs` and `listChains` with `to` include rows created in the same millisecond as `to`.
- `createHealthDefinitions` and `mergeHealthDefinitions` (experimental) define failing thresholds per job type and overdue thresholds per chain type, and `createDashboard` takes them as `healthDefinitions` to show failing and overdue chips, labels and Health filters.
- Reading `healthDefinitions[typeName]` returns that job type's thresholds with the `healthDefault` filling the ones its definition leaves out, so a type without its own definition gets the default ones.
- State adapters: `countChains`, `countJobs`, `countWorkers` and `countWorkerJobs` replace `countChainsByTypeName`, `countJobsByTypeName`, `countWorkersByTypeName` and `countRunningJobsByWorkerId`; `listWorkers` and `countWorkers` take a `StateWorkerFilter` with `expired` instead of `status`, and `StateWorkerCounts` is removed.

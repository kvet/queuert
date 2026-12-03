---
"@queuert/redis": patch
"queuert": minor
"@queuert/postgres": minor
"@queuert/sqlite": minor
---

The Redis state adapter sets and checks worker leases by the Redis server's clock (`TIME`) instead of each process's own clock. With the clocks of two hosts more than `heartbeatMs` apart, a worker runner could see another worker's lease as expired before that worker's own deadline, and reclaim jobs it was still running, so the same job ran twice.

- `startWorker` and `extendWorkerLease` set the lease from Redis time, and `getWorkers`, `listWorkers`, `countWorkers` and `startJobAttempts` tell whether a lease expired by Redis time. Job timestamps such as `createdAt` and `scheduledAt` still come from the process clock.
- The state adapter conformance cases check that a worker's lease follows the database clock while the process clock is off, so a third-party adapter that computes leases from `Date.now` fails them.
- The PostgreSQL and SQLite provider conformance cases take `sharesProcessClock`, for a database that shares the process's clock (`Date.now`) such as PGlite or sql.js; it skips those checks.

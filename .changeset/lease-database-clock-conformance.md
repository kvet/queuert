---
"queuert": minor
"@queuert/postgres": minor
"@queuert/sqlite": minor
---

The state adapter conformance cases set the process clock (`Date.now`) behind the database's and check that a worker's lease still follows the database clock. A custom adapter that computes leases from `Date.now` fails them, since its worker runners could reclaim jobs another worker is still running when two hosts' clocks drift apart.

- `createStateAdapterConformanceCases` and the PostgreSQL and SQLite provider conformance cases take `sharesProcessClock`, for a database that shares the process's clock such as PGlite or sql.js; it skips those checks.

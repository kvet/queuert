# Schema migration 003_schema_v3 on PostgreSQL

PostgreSQL 18, pg

```text
  scale 1: 13,392 jobs, 6,332 blocker rows, generated as schema v2 in 0.08s
  Scale 1: loaded as schema v2 in 0.24s, job table 4968 kB
  Scale 1:
    migrateToLatest 0.02s: fence 2.6ms, index build 0.00s, index drop 0.6ms, rename 1.0ms
    migrateToLatest: 1 checks, 0 violated
    invariants: 8 checks, 0 violated
    read back 13392 seeded jobs: 352578 values compared, 0 violated
    fence: 2 checks, 0 violated
  Scale 1, 0.19 writers:
    migrateToLatest 0.04s: fence 4.4ms, index build 0.01s, index drop 0.8ms, rename 0.6ms
    0.19 writes: before 3950 ops/s (p99 4.1ms), longest stall 3.9ms, 19806 committed, 20 fenced, 0 other errors
    migrateToLatest: 1 checks, 0 violated
    invariants: 8 checks, 0 violated
    read back 13392 seeded jobs: 352578 values compared, 0 violated
    read back 29349 jobs 0.19 writers wrote: 264141 values compared, 0 violated
    fence: 2 checks, 0 violated

  scale 10: 131,746 jobs, 63,357 blocker rows, generated as schema v2 in 0.62s
  Scale 10: loaded as schema v2 in 2.09s, job table 46 MB
  Scale 10:
    migrateToLatest 0.05s: fence 2.6ms, index build 0.03s, index drop 0.8ms, rename 1.0ms
    migrateToLatest: 1 checks, 0 violated
    invariants: 8 checks, 0 violated
    read back 131746 seeded jobs: 3469273 values compared, 0 violated
    fence: 2 checks, 0 violated
  Scale 10, 0.19 writers:
    migrateToLatest 0.06s: fence 3.8ms, index build 0.04s, index drop 1.4ms, rename 0.6ms
    0.19 writes: before 4249 ops/s (p99 3.8ms), longest stall 3.9ms, 21294 committed, 31 fenced, 0 other errors
    migrateToLatest: 1 checks, 0 violated
    invariants: 8 checks, 0 violated
    read back 131746 seeded jobs: 3469273 values compared, 0 violated
    read back 31461 jobs 0.19 writers wrote: 283149 values compared, 0 violated
    fence: 2 checks, 0 violated

  scale 100: 1,308,572 jobs, 633,098 blocker rows, generated as schema v2 in 6.18s
  Scale 100: loaded as schema v2 in 22.66s, job table 460 MB
  Scale 100:
    migrateToLatest 0.31s: fence 2.5ms, index build 0.29s, index drop 1.0ms, rename 0.9ms
    migrateToLatest: 1 checks, 0 violated
    invariants: 8 checks, 0 violated
    read back 1308572 seeded jobs: 34461401 values compared, 0 violated
    fence: 2 checks, 0 violated
  Scale 100, 0.19 writers:
    migrateToLatest 0.34s: fence 4.4ms, index build 0.31s, index drop 1.1ms, rename 1.0ms
    0.19 writes: before 3960 ops/s (p99 4.5ms), longest stall 4.3ms, 19858 committed, 40 fenced, 0 other errors
    migrateToLatest: 1 checks, 0 violated
    invariants: 8 checks, 0 violated
    read back 1308572 seeded jobs: 34461401 values compared, 0 violated
    read back 29513 jobs 0.19 writers wrote: 265617 values compared, 0 violated
    fence: 2 checks, 0 violated
```

# Schema migration 003_schema_v3 on PostgreSQL

PostgreSQL 18, pg

```text
  scale 1: 13,392 jobs, 6,332 blocker rows, generated as schema v2 in 0.09s
  Scale 1: loaded as schema v2 in 0.26s, job table 4968 kB
  Scale 1:
    migrateToLatest 0.31s: fence 3.2ms, index build 0.00s, index drop 0.7ms, rename 1.0ms, due index 0.00s, backfill 0.28s
    migrateToLatest: 1 checks, 0 violated
    invariants: 9 checks, 0 violated
    read back 13392 seeded jobs: 352578 values compared, 0 violated
    fence: 2 checks, 0 violated
  Scale 1, 0.19 writers:
    migrateToLatest 0.58s: fence 4.9ms, index build 0.02s, index drop 0.8ms, rename 0.5ms, due index 0.01s, backfill 0.52s
    0.19 writes: before 4036 ops/s (p99 4.0ms), longest stall 4.0ms, 20232 committed, 30 fenced, 0 other errors
    migrateToLatest: 1 checks, 0 violated
    invariants: 9 checks, 0 violated
    read back 13392 seeded jobs: 352578 values compared, 0 violated
    read back 29900 jobs 0.19 writers wrote: 269100 values compared, 0 violated
    fence: 2 checks, 0 violated

  scale 10: 131,746 jobs, 63,357 blocker rows, generated as schema v2 in 0.59s
  Scale 10: loaded as schema v2 in 2.20s, job table 46 MB
  Scale 10:
    migrateToLatest 1.69s: fence 2.4ms, index build 0.03s, index drop 0.7ms, rename 0.8ms, due index 0.03s, backfill 1.61s
    migrateToLatest: 1 checks, 0 violated
    invariants: 9 checks, 0 violated
    read back 131746 seeded jobs: 3469273 values compared, 0 violated
    fence: 2 checks, 0 violated
  Scale 10, 0.19 writers:
    migrateToLatest 2.10s: fence 4.3ms, index build 0.04s, index drop 1.8ms, rename 1.1ms, due index 0.05s, backfill 1.98s
    0.19 writes: before 4105 ops/s (p99 3.9ms), longest stall 4.1ms, 20583 committed, 38 fenced, 0 other errors
    migrateToLatest: 1 checks, 0 violated
    invariants: 9 checks, 0 violated
    read back 131746 seeded jobs: 3469273 values compared, 0 violated
    read back 30632 jobs 0.19 writers wrote: 275688 values compared, 0 violated
    fence: 2 checks, 0 violated

  scale 100: 1,308,572 jobs, 633,098 blocker rows, generated as schema v2 in 6.37s
  Scale 100: loaded as schema v2 in 23.82s, job table 460 MB
  Scale 100:
    migrateToLatest 21.67s: fence 2.5ms, index build 0.31s, index drop 1.1ms, rename 1.0ms, due index 0.35s, backfill 20.95s
    migrateToLatest: 1 checks, 0 violated
    invariants: 9 checks, 0 violated
    read back 1308572 seeded jobs: 34461401 values compared, 0 violated
    fence: 2 checks, 0 violated
  Scale 100, 0.19 writers:
    migrateToLatest 22.34s: fence 5.6ms, index build 0.34s, index drop 1.3ms, rename 1.0ms, due index 0.36s, backfill 21.57s
    0.19 writes: before 4090 ops/s (p99 4.4ms), longest stall 4.8ms, 20505 committed, 17 fenced, 0 other errors
    migrateToLatest: 1 checks, 0 violated
    invariants: 9 checks, 0 violated
    read back 1308572 seeded jobs: 34461401 values compared, 0 violated
    read back 30329 jobs 0.19 writers wrote: 272961 values compared, 0 violated
    fence: 2 checks, 0 violated
```

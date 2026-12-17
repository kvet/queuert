# Schema migration 003_schema_v3 on PostgreSQL

PostgreSQL 18, pg

```text
  scale 1: 13,392 jobs, 6,332 blocker rows, generated as schema v2 in 0.08s
  Scale 1: loaded as schema v2 in 0.25s, job table 4968 kB
  Scale 1:
    migrateToLatest 0.26s: fence 3.2ms, index build 0.00s, index drop 0.7ms, rename 1.0ms, due index 0.00s, status indexes 0.00s, backfill 0.20s, validate 0.00s
    migrateToLatest: 1 checks, 0 violated
    invariants: 9 checks, 0 violated
    read back 13392 seeded jobs: 339186 values compared, 0 violated
    fence: 2 checks, 0 violated
  Scale 1, 0.19 writers:
    migrateToLatest 0.94s: fence 4.8ms, index build 0.02s, index drop 0.8ms, rename 0.6ms, due index 0.01s, status indexes 0.01s, backfill 0.81s, validate 0.00s
    0.19 writes: before 4289 ops/s (p99 3.7ms), longest stall 4.4ms, 21495 committed, 17 fenced, 0 other errors
    migrateToLatest: 1 checks, 0 violated
    invariants: 9 checks, 0 violated
    read back 13392 seeded jobs: 339186 values compared, 0 violated
    read back 31583 jobs 0.19 writers wrote: 252664 values compared, 0 violated
    fence: 2 checks, 0 violated

  scale 10: 131,746 jobs, 63,357 blocker rows, generated as schema v2 in 0.60s
  Scale 10: loaded as schema v2 in 2.13s, job table 46 MB
  Scale 10:
    migrateToLatest 3.80s: fence 2.9ms, index build 0.03s, index drop 0.7ms, rename 0.9ms, due index 0.03s, status indexes 0.01s, backfill 3.47s, validate 0.01s
    migrateToLatest: 1 checks, 0 violated
    invariants: 9 checks, 0 violated
    read back 131746 seeded jobs: 3337527 values compared, 0 violated
    fence: 2 checks, 0 violated
  Scale 10, 0.19 writers:
    migrateToLatest 2.94s: fence 5.2ms, index build 0.05s, index drop 1.2ms, rename 0.7ms, due index 0.04s, status indexes 0.02s, backfill 2.53s, validate 0.01s
    0.19 writes: before 3975 ops/s (p99 4.5ms), longest stall 4.4ms, 19932 committed, 31 fenced, 0 other errors
    migrateToLatest: 1 checks, 0 violated
    invariants: 9 checks, 0 violated
    read back 131746 seeded jobs: 3337527 values compared, 0 violated
    read back 29319 jobs 0.19 writers wrote: 234552 values compared, 0 violated
    fence: 2 checks, 0 violated

  scale 100: 1,308,572 jobs, 633,098 blocker rows, generated as schema v2 in 6.46s
  Scale 100: loaded as schema v2 in 23.09s, job table 460 MB
  Scale 100:
    migrateToLatest 33.83s: fence 2.9ms, index build 0.29s, index drop 0.9ms, rename 1.1ms, due index 0.33s, status indexes 0.10s, backfill 29.31s, validate 0.12s
    migrateToLatest: 1 checks, 0 violated
    invariants: 9 checks, 0 violated
    read back 1308572 seeded jobs: 33152829 values compared, 0 violated
    fence: 2 checks, 0 violated
  Scale 100, 0.19 writers:
    migrateToLatest 36.39s: fence 5.3ms, index build 0.31s, index drop 1.0ms, rename 0.8ms, due index 0.35s, status indexes 0.11s, backfill 31.61s, validate 0.12s
    0.19 writes: before 4396 ops/s (p99 4.0ms), longest stall 4.8ms, 22037 committed, 16 fenced, 0 other errors
    migrateToLatest: 1 checks, 0 violated
    invariants: 9 checks, 0 violated
    read back 1308572 seeded jobs: 33152829 values compared, 0 violated
    read back 32624 jobs 0.19 writers wrote: 260992 values compared, 0 violated
    fence: 2 checks, 0 violated
```

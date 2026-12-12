# Schema migration 003_schema_v3 on PostgreSQL

PostgreSQL 18, pg

```text
  scale 1: 13,392 jobs, 6,332 blocker rows, generated as schema v2 in 0.09s
  Scale 1: loaded as schema v2 in 0.26s, job table 4968 kB
  Scale 1:
    migrateToLatest 0.25s: fence 3.3ms, index build 0.00s, index drop 0.7ms, rename 0.9ms, due index 0.00s, status indexes 0.00s, backfill 0.19s, validate 0.00s
    migrateToLatest: 1 checks, 0 violated
    invariants: 9 checks, 0 violated
    read back 13392 seeded jobs: 339186 values compared, 0 violated
    fence: 2 checks, 0 violated
  Scale 1, 0.19 writers:
    migrateToLatest 0.88s: fence 5.2ms, index build 0.02s, index drop 0.8ms, rename 0.6ms, due index 0.01s, status indexes 0.01s, backfill 0.75s, validate 0.00s
    0.19 writes: before 4033 ops/s (p99 4.3ms), longest stall 4.7ms, 20223 committed, 31 fenced, 0 other errors
    migrateToLatest: 1 checks, 0 violated
    invariants: 9 checks, 0 violated
    read back 13392 seeded jobs: 339186 values compared, 0 violated
    read back 29906 jobs 0.19 writers wrote: 239248 values compared, 0 violated
    fence: 2 checks, 0 violated

  scale 10: 131,746 jobs, 63,357 blocker rows, generated as schema v2 in 0.59s
  Scale 10: loaded as schema v2 in 2.17s, job table 46 MB
  Scale 10:
    migrateToLatest 3.70s: fence 3.5ms, index build 0.03s, index drop 0.8ms, rename 1.0ms, due index 0.03s, status indexes 0.02s, backfill 3.37s, validate 0.01s
    migrateToLatest: 1 checks, 0 violated
    invariants: 9 checks, 0 violated
    read back 131746 seeded jobs: 3337527 values compared, 0 violated
    fence: 2 checks, 0 violated
  Scale 10, 0.19 writers:
    migrateToLatest 2.87s: fence 4.6ms, index build 0.04s, index drop 1.2ms, rename 0.7ms, due index 0.04s, status indexes 0.03s, backfill 2.44s, validate 0.01s
    0.19 writes: before 4165 ops/s (p99 4.1ms), longest stall 4.4ms, 20871 committed, 21 fenced, 0 other errors
    migrateToLatest: 1 checks, 0 violated
    invariants: 9 checks, 0 violated
    read back 131746 seeded jobs: 3337527 values compared, 0 violated
    read back 30720 jobs 0.19 writers wrote: 245760 values compared, 0 violated
    fence: 2 checks, 0 violated

  scale 100: 1,308,572 jobs, 633,098 blocker rows, generated as schema v2 in 6.31s
  Scale 100: loaded as schema v2 in 23.68s, job table 460 MB
  Scale 100:
    migrateToLatest 31.96s: fence 2.9ms, index build 0.30s, index drop 1.0ms, rename 1.0ms, due index 0.33s, status indexes 0.20s, backfill 27.22s, validate 0.12s
    migrateToLatest: 1 checks, 0 violated
    invariants: 9 checks, 0 violated
    read back 1308572 seeded jobs: 33152829 values compared, 0 violated
    fence: 2 checks, 0 violated
  Scale 100, 0.19 writers:
    migrateToLatest 34.76s: fence 7.8ms, index build 0.33s, index drop 1.2ms, rename 1.1ms, due index 0.36s, status indexes 0.22s, backfill 29.56s, validate 0.12s
    0.19 writes: before 3970 ops/s (p99 4.3ms), longest stall 7.6ms, 19904 committed, 31 fenced, 0 other errors
    migrateToLatest: 1 checks, 0 violated
    invariants: 9 checks, 0 violated
    read back 1308572 seeded jobs: 33152829 values compared, 0 violated
    read back 29423 jobs 0.19 writers wrote: 235384 values compared, 0 violated
    fence: 2 checks, 0 violated
```

# Schema migration 003_schema_v3 on PostgreSQL

PostgreSQL 18, pg

```text
  scale 1: 13,392 jobs, 6,332 blocker rows, generated as schema v2 in 0.09s
  Scale 1: loaded as schema v2 in 0.24s, job table 4968 kB
  Scale 1:
    migrateToLatest 0.24s: fence 4.1ms, index build 0.00s, index drop 0.6ms, rename 1.0ms, due index 0.00s, status indexes 0.00s, backfill 0.18s, validate 0.00s
    migrateToLatest: 1 checks, 0 violated
    invariants: 9 checks, 0 violated
    read back 13392 seeded jobs: 339186 values compared, 0 violated
    fence: 2 checks, 0 violated
  Scale 1, 0.19 writers:
    migrateToLatest 0.94s: fence 5.4ms, index build 0.02s, index drop 0.7ms, rename 0.6ms, due index 0.01s, status indexes 0.01s, backfill 0.80s, validate 0.00s
    0.19 writes: before 4469 ops/s (p99 3.4ms), longest stall 4.8ms, 22402 committed, 32 fenced, 0 other errors
    migrateToLatest: 1 checks, 0 violated
    invariants: 9 checks, 0 violated
    read back 13392 seeded jobs: 339186 values compared, 0 violated
    read back 32842 jobs 0.19 writers wrote: 262736 values compared, 0 violated
    fence: 2 checks, 0 violated

  scale 10: 131,746 jobs, 63,357 blocker rows, generated as schema v2 in 0.58s
  Scale 10: loaded as schema v2 in 2.07s, job table 46 MB
  Scale 10:
    migrateToLatest 3.72s: fence 4.3ms, index build 0.03s, index drop 0.7ms, rename 1.0ms, due index 0.03s, status indexes 0.01s, backfill 3.37s, validate 0.01s
    migrateToLatest: 1 checks, 0 violated
    invariants: 9 checks, 0 violated
    read back 131746 seeded jobs: 3337527 values compared, 0 violated
    fence: 2 checks, 0 violated
  Scale 10, 0.19 writers:
    migrateToLatest 3.07s: fence 6.2ms, index build 0.05s, index drop 1.0ms, rename 0.6ms, due index 0.05s, status indexes 0.02s, backfill 2.65s, validate 0.01s
    0.19 writes: before 4548 ops/s (p99 3.4ms), longest stall 5.2ms, 22798 committed, 36 fenced, 0 other errors
    migrateToLatest: 1 checks, 0 violated
    invariants: 9 checks, 0 violated
    read back 131746 seeded jobs: 3337527 values compared, 0 violated
    read back 33532 jobs 0.19 writers wrote: 268256 values compared, 0 violated
    fence: 2 checks, 0 violated

  scale 100: 1,308,572 jobs, 633,098 blocker rows, generated as schema v2 in 6.52s
  Scale 100: loaded as schema v2 in 23.54s, job table 460 MB
  Scale 100:
    migrateToLatest 35.80s: fence 5.8ms, index build 0.41s, index drop 1.3ms, rename 1.0ms, due index 0.36s, status indexes 0.11s, backfill 30.85s, validate 0.16s
    migrateToLatest: 1 checks, 0 violated
    invariants: 9 checks, 0 violated
    read back 1308572 seeded jobs: 33152829 values compared, 0 violated
    fence: 2 checks, 0 violated
  Scale 100, 0.19 writers:
    migrateToLatest 35.58s: fence 5.2ms, index build 0.32s, index drop 0.9ms, rename 0.8ms, due index 0.35s, status indexes 0.11s, backfill 31.03s, validate 0.12s
    0.19 writes: before 4459 ops/s (p99 3.8ms), longest stall 4.8ms, 22346 committed, 16 fenced, 0 other errors
    migrateToLatest: 1 checks, 0 violated
    invariants: 9 checks, 0 violated
    read back 1308572 seeded jobs: 33152829 values compared, 0 violated
    read back 33008 jobs 0.19 writers wrote: 264064 values compared, 0 violated
    fence: 2 checks, 0 violated
```

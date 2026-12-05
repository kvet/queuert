# Schema migration 003_schema_v3 on MariaDB

mariadb:13, mysql2

```text
  scale 1: 13,392 jobs, 6,332 blocker rows, generated as schema v2 in 0.09s
  Scale 1: loaded as schema v2 in 0.74s
  Scale 1: copied in 0.18s
    migrateToLatest 0.04s: add column 0.01s, index build 0.01s, fence 0.00s, index swap 0.01s
    invariants: 7 checks, 0 violated
    read back 13392 seeded jobs: 352578 values compared, 0 violated
    fence: 2 checks, 0 violated
  Scale 1, 0.19 writers: copied in 0.18s
    migrateToLatest 0.08s: add column 0.01s, index build 0.04s, fence 0.01s, index swap 0.01s
    0.19 writes: before 1988 ops/s (p99 6.5ms), during index build 1437 ops/s (p99 12.4ms), longest stall 13.2ms, 10046 committed, 28 fenced, 0 other errors
    invariants: 7 checks, 0 violated
    read back 13392 seeded jobs: 352578 values compared, 0 violated
    read back 15934 jobs 0.19 writers wrote: 143406 values compared, 0 violated
    fence: 2 checks, 0 violated

  scale 10: 131,746 jobs, 63,357 blocker rows, generated as schema v2 in 0.59s
  Scale 10: loaded as schema v2 in 7.46s
  Scale 10: copied in 1.77s
    migrateToLatest 0.14s: add column 0.01s, index build 0.12s, fence 0.00s, index swap 0.01s
          116.6ms  ALTER TABLE queuert_job ADD KEY queuert_job_status_v3_idx (type_name, status, priority, status_ts), ALGORITHM=
    invariants: 7 checks, 0 violated
    read back 131746 seeded jobs: 3469273 values compared, 0 violated
    fence: 2 checks, 0 violated
  Scale 10, 0.19 writers: copied in 1.68s
    migrateToLatest 0.21s: add column 0.01s, index build 0.17s, fence 0.01s, index swap 0.01s
          168.5ms  ALTER TABLE queuert_job ADD KEY queuert_job_status_v3_idx (type_name, status, priority, status_ts), ALGORITHM=
    0.19 writes: before 2021 ops/s (p99 6.8ms), during index build 1543 ops/s (p99 17.2ms), longest stall 18.1ms, 10407 committed, 32 fenced, 0 other errors
    invariants: 7 checks, 0 violated
    read back 131746 seeded jobs: 3469273 values compared, 0 violated
    read back 16554 jobs 0.19 writers wrote: 148986 values compared, 0 violated
    fence: 2 checks, 0 violated

  scale 100: 1,308,572 jobs, 633,098 blocker rows, generated as schema v2 in 6.23s
  Scale 100: loaded as schema v2 in 86.66s
  Scale 100: copied in 29.69s
    migrateToLatest 2.28s: add column 0.01s, index build 2.24s, fence 0.00s, index swap 0.01s
         2242.4ms  ALTER TABLE queuert_job ADD KEY queuert_job_status_v3_idx (type_name, status, priority, status_ts), ALGORITHM=
    invariants: 7 checks, 0 violated
    read back 1308572 seeded jobs: 34461401 values compared, 0 violated
    fence: 2 checks, 0 violated
  Scale 100, 0.19 writers: copied in 29.98s
    migrateToLatest 3.16s: add column 0.04s, index build 3.09s, fence 0.01s, index swap 0.01s
         3093.4ms  ALTER TABLE queuert_job ADD KEY queuert_job_status_v3_idx (type_name, status, priority, status_ts), ALGORITHM=
    0.19 writes: before 1552 ops/s (p99 14.0ms), during index build 1281 ops/s (p99 44.4ms), longest stall 74.5ms, 11766 committed, 26 fenced, 0 other errors
    invariants: 7 checks, 0 violated
    read back 1308572 seeded jobs: 34461401 values compared, 0 violated
    read back 17784 jobs 0.19 writers wrote: 160056 values compared, 0 violated
    fence: 2 checks, 0 violated
```

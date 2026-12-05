# Schema migration 003_schema_v3 on MySQL

mysql:26, mysql2

```text
  scale 1: 13,392 jobs, 6,332 blocker rows, generated as schema v2 in 0.09s
  Scale 1: loaded as schema v2 in 0.51s
  Scale 1: copied in 0.25s
    migrateToLatest 0.06s: add column 0.01s, index build 0.03s, fence 0.00s, index swap 0.00s
    invariants: 7 checks, 0 violated
    read back 13392 seeded jobs: 352578 values compared, 0 violated
    fence: 2 checks, 0 violated
  Scale 1, 0.19 writers: copied in 0.26s
    migrateToLatest 0.19s: add column 0.01s, index build 0.12s, fence 0.02s, index swap 0.00s
          118.2ms  ALTER TABLE queuert_job ADD KEY queuert_job_status_v3_idx (type_name, status, priority, status_ts), ALGORITHM=
    0.19 writes: before 1905 ops/s (p99 9.4ms), during index build 1667 ops/s (p99 10.8ms), longest stall 16.6ms, 9768 committed, 25 fenced, 0 other errors
    invariants: 7 checks, 0 violated
    read back 13392 seeded jobs: 352578 values compared, 0 violated
    read back 15108 jobs 0.19 writers wrote: 135972 values compared, 0 violated
    fence: 2 checks, 0 violated

  scale 10: 131,746 jobs, 63,357 blocker rows, generated as schema v2 in 0.60s
  Scale 10: loaded as schema v2 in 5.24s
  Scale 10: copied in 2.44s
    migrateToLatest 0.20s: add column 0.01s, index build 0.17s, fence 0.00s, index swap 0.00s
          167.8ms  ALTER TABLE queuert_job ADD KEY queuert_job_status_v3_idx (type_name, status, priority, status_ts), ALGORITHM=
    invariants: 7 checks, 0 violated
    read back 131746 seeded jobs: 3469273 values compared, 0 violated
    fence: 2 checks, 0 violated
  Scale 10, 0.19 writers: copied in 2.44s
    migrateToLatest 0.58s: add column 0.01s, index build 0.53s, fence 0.01s, index swap 0.00s
          529.0ms  ALTER TABLE queuert_job ADD KEY queuert_job_status_v3_idx (type_name, status, priority, status_ts), ALGORITHM=
    0.19 writes: before 1775 ops/s (p99 18.8ms), during index build 1495 ops/s (p99 13.8ms), longest stall 18.6ms, 9713 committed, 27 fenced, 0 other errors
    invariants: 7 checks, 0 violated
    read back 131746 seeded jobs: 3469273 values compared, 0 violated
    read back 14948 jobs 0.19 writers wrote: 134532 values compared, 0 violated
    fence: 2 checks, 0 violated

  scale 100: 1,308,572 jobs, 633,098 blocker rows, generated as schema v2 in 6.61s
  Scale 100: loaded as schema v2 in 75.36s
  Scale 100: copied in 48.38s
    migrateToLatest 1.75s: add column 0.01s, index build 1.71s, fence 0.01s, index swap 0.00s
         1709.8ms  ALTER TABLE queuert_job ADD KEY queuert_job_status_v3_idx (type_name, status, priority, status_ts), ALGORITHM=
    invariants: 7 checks, 0 violated
    read back 1308572 seeded jobs: 34461401 values compared, 0 violated
    fence: 2 checks, 0 violated
  Scale 100, 0.19 writers: copied in 51.80s
    migrateToLatest 4.90s: add column 0.02s, index build 4.85s, fence 0.01s, index swap 0.01s
         4846.4ms  ALTER TABLE queuert_job ADD KEY queuert_job_status_v3_idx (type_name, status, priority, status_ts), ALGORITHM=
    0.19 writes: before 1404 ops/s (p99 27.5ms), during index build 1166 ops/s (p99 31.2ms), longest stall 116.3ms, 12725 committed, 23 fenced, 0 other errors
    invariants: 7 checks, 0 violated
    read back 1308572 seeded jobs: 34461401 values compared, 0 violated
    read back 19242 jobs 0.19 writers wrote: 173178 values compared, 0 violated
    fence: 2 checks, 0 violated
```

# Schema migration 002_schema_v2 on PostgreSQL

PostgreSQL 18, pg

```text
  scale 1: 14,192 jobs, 6,932 blocker rows, generated as schema v1 in 0.10s
  Scale 1: loaded as schema v1 in 0.26s, job table 4984 kB
    migrateToLatest 0.21s: copy 0.14s in 16 batches (p50 9.3ms, max 10.5ms), ACCESS EXCLUSIVE wait 0.2ms, held 15.8ms, ANALYZE 0.04s
    migrateToLatest: 1 checks, 0 violated
    invariants: 14 checks, 0 violated
    read back 14192 seeded jobs: 359363 values compared, 0 violated
    fence: 2 checks, 0 violated
  Scale 1, schema v1 writers: loaded as schema v1 in 0.24s, job table 4984 kB
    migrateToLatest 1.42s: copy 1.01s in 48 batches (p50 19.3ms, max 53.5ms), ACCESS EXCLUSIVE wait 2.0ms, held 77.5ms, ANALYZE 0.09s
      swap      43.5ms  UPDATE public.queuert_job_v2 j SET blockers_remaining = c.blockers_remaining, status = CASE WHEN c.blockers_re
    schema v1 writes: before 4277 ops/s (p99 3.9ms), during copy 3365 ops/s (p50 2.4ms, p99 7.0ms), longest stall 74.7ms, 25768 committed, 30 fenced, 0 other errors
    migrateToLatest: 1 checks, 0 violated
    invariants: 14 checks, 0 violated
    read back 14192 seeded jobs: 359363 values compared, 0 violated
    read back 34649 jobs schema v1 writers wrote: 277192 values compared, 0 violated
    fence: 2 checks, 0 violated

  scale 10: 139,746 jobs, 69,357 blocker rows, generated as schema v1 in 0.68s
  Scale 10: loaded as schema v1 in 2.09s, job table 47 MB
    migrateToLatest 1.57s: copy 1.39s in 141 batches (p50 9.6ms, max 14.8ms), ACCESS EXCLUSIVE wait 0.2ms, held 71.0ms, ANALYZE 0.09s
      swap      25.5ms  UPDATE public.queuert_job_v2 h SET blocking = EXISTS ( SELECT 1 FROM public.queuert_job_blocker jb WHERE jb.bl
      swap      30.1ms  UPDATE public.queuert_job_v2 j SET blockers_remaining = c.blockers_remaining, status = CASE WHEN c.blockers_re
    migrateToLatest: 1 checks, 0 violated
    invariants: 14 checks, 0 violated
    read back 139746 seeded jobs: 3539312 values compared, 0 violated
    fence: 2 checks, 0 violated
  Scale 10, schema v1 writers: loaded as schema v1 in 2.05s, job table 47 MB
    migrateToLatest 4.27s: copy 3.70s in 180 batches (p50 19.9ms, max 52.6ms), ACCESS EXCLUSIVE wait 1.5ms, held 190.3ms, ANALYZE 0.10s
      swap      91.9ms  UPDATE public.queuert_job_v2 h SET blocking = EXISTS ( SELECT 1 FROM public.queuert_job_blocker jb WHERE jb.bl
      swap      76.8ms  UPDATE public.queuert_job_v2 j SET blockers_remaining = c.blockers_remaining, status = CASE WHEN c.blockers_re
    schema v1 writes: before 4282 ops/s (p99 3.7ms), during copy 3250 ops/s (p50 2.6ms, p99 5.6ms), longest stall 186.4ms, 34547 committed, 26 fenced, 0 other errors
    migrateToLatest: 1 checks, 0 violated
    invariants: 14 checks, 0 violated
    read back 139746 seeded jobs: 3539312 values compared, 0 violated
    read back 46677 jobs schema v1 writers wrote: 373416 values compared, 0 violated
    fence: 2 checks, 0 violated

  scale 100: 1,388,572 jobs, 693,098 blocker rows, generated as schema v1 in 7.92s
  Scale 100: loaded as schema v1 in 23.09s, job table 469 MB
    migrateToLatest 39.07s: copy 38.75s in 1390 batches (p50 26.7ms, max 119.3ms), ACCESS EXCLUSIVE wait 0.2ms, held 152.9ms, ANALYZE 0.15s
      swap     119.4ms  UPDATE public.queuert_job_v2 j SET status = 'pending', attempt_at = NULL, attempt_by = NULL, attempt_token = N
    migrateToLatest: 1 checks, 0 violated
    invariants: 14 checks, 0 violated
    read back 1388572 seeded jobs: 35170645 values compared, 0 violated
    fence: 2 checks, 0 violated
  Scale 100, schema v1 writers: loaded as schema v1 in 22.31s, job table 469 MB
    migrateToLatest 68.35s: copy 66.35s in 1512 batches (p50 41.3ms, max 118.4ms), ACCESS EXCLUSIVE wait 6.4ms, held 1728.0ms, ANALYZE 0.19s
      swap     352.3ms  UPDATE public.queuert_job_v2 h SET blocking = EXISTS ( SELECT 1 FROM public.queuert_job_blocker jb WHERE jb.bl
      swap    1212.1ms  UPDATE public.queuert_job_v2 j SET blockers_remaining = c.blockers_remaining, status = CASE WHEN c.blockers_re
      swap     118.5ms  UPDATE public.queuert_job_v2 j SET status = 'pending', attempt_at = NULL, attempt_by = NULL, attempt_token = N
    schema v1 writes: before 4055 ops/s (p99 4.4ms), during copy 1847 ops/s (p50 3.8ms, p99 15.6ms), longest stall 1710.5ms, 143108 committed, 25 fenced, 0 other errors
    migrateToLatest: 1 checks, 0 violated
    invariants: 14 checks, 0 violated
    read back 1388572 seeded jobs: 35170645 values compared, 0 violated
    read back 184724 jobs schema v1 writers wrote: 1477792 values compared, 0 violated
    fence: 2 checks, 0 violated
```

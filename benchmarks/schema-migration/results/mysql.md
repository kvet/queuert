# Schema migration 002_schema_v2 on MySQL

mysql:26, mysql2

```text
  scale 1: 14,192 jobs, 6,932 blocker rows, generated as schema v1 in 0.10s
  Scale 1: loaded as schema v1 in 0.49s
    migrateToLatest 0.20s: 0.09s before the fence, 0.11s after
    invariants: 13 checks, 0 violated
    read back 14192 seeded jobs: 359363 values compared, 0 violated
    fence: 2 checks, 0 violated
  Scale 1, schema v1 writers: loaded as schema v1 in 0.47s
    migrateToLatest 0.51s: 0.26s before the fence, 0.25s after
          103.0ms  CREATE INDEX queuert_chain_blocking_idx ON queuert_job (type_name, blocking, chain_index, created_at)
           98.3ms  CREATE INDEX queuert_job_failing_idx ON queuert_job (type_name, consecutive_failures)
          101.7ms  UPDATE queuert_job h SET h.blocking = TRUE WHERE h.chain_index = 0 AND h.blocking = FALSE AND h.id IN (SELECT
           85.6ms  UPDATE queuert_job j LEFT JOIN ( SELECT jb.job_id, COUNT(*) AS remaining FROM queuert_job_blocker jb LEFT JOIN
    schema v1 writes: before 1960 ops/s (p99 8.8ms), until the fence 1480 ops/s (p99 12.6ms), longest stall 13.4ms, 10194 committed, 38 fenced, 0 other errors
    invariants: 13 checks, 0 violated
    read back 14192 seeded jobs: 359363 values compared, 0 violated
    read back 14159 jobs schema v1 writers wrote: 113272 values compared, 0 violated
    fence: 2 checks, 0 violated

  scale 10: 139,746 jobs, 69,357 blocker rows, generated as schema v1 in 0.69s
  Scale 10: loaded as schema v1 in 5.07s
    migrateToLatest 1.27s: 0.35s before the fence, 0.92s after
          170.6ms  CREATE INDEX queuert_chain_blocking_idx ON queuert_job (type_name, blocking, chain_index, created_at)
          147.5ms  CREATE INDEX queuert_job_failing_idx ON queuert_job (type_name, consecutive_failures)
          199.5ms  UPDATE queuert_job h SET h.blocking = TRUE WHERE h.chain_index = 0 AND h.blocking = FALSE AND h.id IN (SELECT
          473.1ms  UPDATE queuert_job j LEFT JOIN ( SELECT jb.job_id, COUNT(*) AS remaining FROM queuert_job_blocker jb LEFT JOIN
           50.9ms  UPDATE queuert_job j SET j.status = 'pending', j.scheduled_at = GREATEST(j.scheduled_at, UTC_TIMESTAMP(6)), j.
          117.9ms  UPDATE queuert_job SET last_attempt_error_text = JSON_UNQUOTE(last_attempt_error), consecutive_failures = 1 WH
    invariants: 13 checks, 0 violated
    read back 139746 seeded jobs: 3539312 values compared, 0 violated
    fence: 2 checks, 0 violated
  Scale 10, schema v1 writers: loaded as schema v1 in 5.33s
    migrateToLatest 2.22s: 1.14s before the fence, 1.08s after
          490.0ms  CREATE INDEX queuert_chain_blocking_idx ON queuert_job (type_name, blocking, chain_index, created_at)
          550.9ms  CREATE INDEX queuert_job_failing_idx ON queuert_job (type_name, consecutive_failures)
          335.4ms  UPDATE queuert_job h SET h.blocking = TRUE WHERE h.chain_index = 0 AND h.blocking = FALSE AND h.id IN (SELECT
          480.9ms  UPDATE queuert_job j LEFT JOIN ( SELECT jb.job_id, COUNT(*) AS remaining FROM queuert_job_blocker jb LEFT JOIN
           55.3ms  UPDATE queuert_job j SET j.status = 'pending', j.scheduled_at = GREATEST(j.scheduled_at, UTC_TIMESTAMP(6)) WHE
           57.0ms  UPDATE queuert_job j SET j.status = 'pending', j.scheduled_at = GREATEST(j.scheduled_at, UTC_TIMESTAMP(6)), j.
          123.8ms  UPDATE queuert_job SET last_attempt_error_text = JSON_UNQUOTE(last_attempt_error), consecutive_failures = 1 WH
    schema v1 writes: before 1873 ops/s (p99 19.0ms), until the fence 1502 ops/s (p99 16.1ms), longest stall 106.4ms, 11087 committed, 22 fenced, 0 other errors
    invariants: 13 checks, 0 violated
    read back 139746 seeded jobs: 3539312 values compared, 0 violated
    read back 15715 jobs schema v1 writers wrote: 125720 values compared, 0 violated
    fence: 2 checks, 0 violated

  scale 100: 1,388,572 jobs, 693,098 blocker rows, generated as schema v1 in 7.68s
  Scale 100: loaded as schema v1 in 68.27s
    migrateToLatest 12.46s: 2.63s before the fence, 9.82s after
         1599.8ms  CREATE INDEX queuert_chain_blocking_idx ON queuert_job (type_name, blocking, chain_index, created_at)
          988.6ms  CREATE INDEX queuert_job_failing_idx ON queuert_job (type_name, consecutive_failures)
         2500.3ms  UPDATE queuert_job h SET h.blocking = TRUE WHERE h.chain_index = 0 AND h.blocking = FALSE AND h.id IN (SELECT
         5073.6ms  UPDATE queuert_job j LEFT JOIN ( SELECT jb.job_id, COUNT(*) AS remaining FROM queuert_job_blocker jb LEFT JOIN
          516.9ms  UPDATE queuert_job j SET j.status = 'pending', j.scheduled_at = GREATEST(j.scheduled_at, UTC_TIMESTAMP(6)) WHE
          526.9ms  UPDATE queuert_job j SET j.status = 'pending', j.scheduled_at = GREATEST(j.scheduled_at, UTC_TIMESTAMP(6)), j.
         1157.6ms  UPDATE queuert_job SET last_attempt_error_text = JSON_UNQUOTE(last_attempt_error), consecutive_failures = 1 WH
    invariants: 13 checks, 0 violated
    read back 1388572 seeded jobs: 35170645 values compared, 0 violated
    fence: 2 checks, 0 violated
  Scale 100, schema v1 writers: loaded as schema v1 in 70.54s
    migrateToLatest 21.66s: 10.57s before the fence, 11.09s after
         4954.3ms  CREATE INDEX queuert_chain_blocking_idx ON queuert_job (type_name, blocking, chain_index, created_at)
         5490.3ms  CREATE INDEX queuert_job_failing_idx ON queuert_job (type_name, consecutive_failures)
         2795.9ms  UPDATE queuert_job h SET h.blocking = TRUE WHERE h.chain_index = 0 AND h.blocking = FALSE AND h.id IN (SELECT
          121.6ms  UPDATE queuert_migration_lock SET locked_until = UTC_TIMESTAMP(6) + INTERVAL ROUND(? * 1000) MICROSECOND WHERE
         5896.9ms  UPDATE queuert_job j LEFT JOIN ( SELECT jb.job_id, COUNT(*) AS remaining FROM queuert_job_blocker jb LEFT JOIN
          526.5ms  UPDATE queuert_job j SET j.status = 'pending', j.scheduled_at = GREATEST(j.scheduled_at, UTC_TIMESTAMP(6)) WHE
          545.4ms  UPDATE queuert_job j SET j.status = 'pending', j.scheduled_at = GREATEST(j.scheduled_at, UTC_TIMESTAMP(6)), j.
         1275.0ms  UPDATE queuert_job SET last_attempt_error_text = JSON_UNQUOTE(last_attempt_error), consecutive_failures = 1 WH
    schema v1 writes: before 1809 ops/s (p99 18.7ms), until the fence 1091 ops/s (p99 36.0ms), longest stall 115.5ms, 20591 committed, 38 fenced, 0 other errors
    invariants: 13 checks, 0 violated
    read back 1388572 seeded jobs: 35170645 values compared, 0 violated
    read back 28659 jobs schema v1 writers wrote: 229272 values compared, 0 violated
    fence: 2 checks, 0 violated
```

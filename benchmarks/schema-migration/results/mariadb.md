# Schema migration 002_schema_v2 on MariaDB

mariadb:13, mysql2

```text
  scale 1: 14,192 jobs, 6,932 blocker rows, generated as schema v1 in 0.10s
  Scale 1: loaded as schema v1 in 0.64s
    migrateToLatest 0.12s: 0.06s before the fence, 0.07s after
    invariants: 13 checks, 0 violated
    read back 14192 seeded jobs: 359363 values compared, 0 violated
    fence: 2 checks, 0 violated
  Scale 1, schema v1 writers: loaded as schema v1 in 0.62s
    migrateToLatest 0.26s: 0.12s before the fence, 0.14s after
           57.7ms  UPDATE queuert_job j LEFT JOIN ( SELECT jb.job_id, COUNT(*) AS remaining FROM queuert_job_blocker jb LEFT JOIN
    schema v1 writes: before 2117 ops/s (p99 6.3ms), until the fence 1295 ops/s (p99 12.9ms), longest stall 12.9ms, 10744 committed, 20 fenced, 0 other errors
    invariants: 13 checks, 0 violated
    read back 14192 seeded jobs: 359363 values compared, 0 violated
    read back 15721 jobs schema v1 writers wrote: 125768 values compared, 0 violated
    fence: 2 checks, 0 violated

  scale 10: 139,746 jobs, 69,357 blocker rows, generated as schema v1 in 0.67s
  Scale 10: loaded as schema v1 in 6.51s
    migrateToLatest 0.84s: 0.25s before the fence, 0.58s after
          126.8ms  CREATE INDEX queuert_chain_blocking_idx ON queuert_job (type_name, blocking, chain_index, created_at)
          102.3ms  CREATE INDEX queuert_job_failing_idx ON queuert_job (type_name, consecutive_failures)
          128.8ms  UPDATE queuert_job h SET h.blocking = TRUE WHERE h.chain_index = 0 AND h.blocking = FALSE AND h.id IN (SELECT
          272.3ms  UPDATE queuert_job j LEFT JOIN ( SELECT jb.job_id, COUNT(*) AS remaining FROM queuert_job_blocker jb LEFT JOIN
           76.6ms  UPDATE queuert_job SET last_attempt_error_text = JSON_UNQUOTE(last_attempt_error), consecutive_failures = 1 WH
    invariants: 13 checks, 0 violated
    read back 139746 seeded jobs: 3539312 values compared, 0 violated
    fence: 2 checks, 0 violated
  Scale 10, schema v1 writers: loaded as schema v1 in 6.48s
    migrateToLatest 1.10s: 0.36s before the fence, 0.74s after
          169.6ms  CREATE INDEX queuert_chain_blocking_idx ON queuert_job (type_name, blocking, chain_index, created_at)
          137.0ms  CREATE INDEX queuert_job_failing_idx ON queuert_job (type_name, consecutive_failures)
          179.5ms  UPDATE queuert_job h SET h.blocking = TRUE WHERE h.chain_index = 0 AND h.blocking = FALSE AND h.id IN (SELECT
          348.5ms  UPDATE queuert_job j LEFT JOIN ( SELECT jb.job_id, COUNT(*) AS remaining FROM queuert_job_blocker jb LEFT JOIN
           51.0ms  UPDATE queuert_job j SET j.status = 'pending', j.scheduled_at = GREATEST(j.scheduled_at, UTC_TIMESTAMP(6)), j.
           86.8ms  UPDATE queuert_job SET last_attempt_error_text = JSON_UNQUOTE(last_attempt_error), consecutive_failures = 1 WH
    schema v1 writes: before 2196 ops/s (p99 6.4ms), until the fence 1667 ops/s (p99 14.3ms), longest stall 17.3ms, 11593 committed, 29 fenced, 0 other errors
    invariants: 13 checks, 0 violated
    read back 139746 seeded jobs: 3539312 values compared, 0 violated
    read back 17071 jobs schema v1 writers wrote: 136568 values compared, 0 violated
    fence: 2 checks, 0 violated

  scale 100: 1,388,572 jobs, 693,098 blocker rows, generated as schema v1 in 8.24s
  Scale 100: loaded as schema v1 in 75.35s
    migrateToLatest 11.12s: 2.42s before the fence, 8.70s after
         1385.9ms  CREATE INDEX queuert_chain_blocking_idx ON queuert_job (type_name, blocking, chain_index, created_at)
          991.8ms  CREATE INDEX queuert_job_failing_idx ON queuert_job (type_name, consecutive_failures)
          931.6ms  UPDATE queuert_job h SET h.blocking = TRUE WHERE h.chain_index = 0 AND h.blocking = FALSE AND h.id IN (SELECT
         5828.6ms  UPDATE queuert_job j LEFT JOIN ( SELECT jb.job_id, COUNT(*) AS remaining FROM queuert_job_blocker jb LEFT JOIN
          387.9ms  UPDATE queuert_job j SET j.status = 'pending', j.scheduled_at = GREATEST(j.scheduled_at, UTC_TIMESTAMP(6)) WHE
          462.7ms  UPDATE queuert_job j SET j.status = 'pending', j.scheduled_at = GREATEST(j.scheduled_at, UTC_TIMESTAMP(6)), j.
         1045.2ms  UPDATE queuert_job SET last_attempt_error_text = JSON_UNQUOTE(last_attempt_error), consecutive_failures = 1 WH
    invariants: 13 checks, 0 violated
    read back 1388572 seeded jobs: 35170645 values compared, 0 violated
    fence: 2 checks, 0 violated
  Scale 100, schema v1 writers: loaded as schema v1 in 77.94s
    migrateToLatest 13.33s: 4.11s before the fence, 9.22s after
         2441.2ms  CREATE INDEX queuert_chain_blocking_idx ON queuert_job (type_name, blocking, chain_index, created_at)
         1568.4ms  CREATE INDEX queuert_job_failing_idx ON queuert_job (type_name, consecutive_failures)
         1216.6ms  UPDATE queuert_job h SET h.blocking = TRUE WHERE h.chain_index = 0 AND h.blocking = FALSE AND h.id IN (SELECT
         6102.9ms  UPDATE queuert_job j LEFT JOIN ( SELECT jb.job_id, COUNT(*) AS remaining FROM queuert_job_blocker jb LEFT JOIN
          409.9ms  UPDATE queuert_job j SET j.status = 'pending', j.scheduled_at = GREATEST(j.scheduled_at, UTC_TIMESTAMP(6)) WHE
          446.8ms  UPDATE queuert_job j SET j.status = 'pending', j.scheduled_at = GREATEST(j.scheduled_at, UTC_TIMESTAMP(6)), j.
          995.3ms  UPDATE queuert_job SET last_attempt_error_text = JSON_UNQUOTE(last_attempt_error), consecutive_failures = 1 WH
    schema v1 writes: before 2139 ops/s (p99 6.6ms), until the fence 1202 ops/s (p99 55.9ms), longest stall 124.7ms, 15645 committed, 27 fenced, 0 other errors
    invariants: 13 checks, 0 violated
    read back 1388572 seeded jobs: 35170645 values compared, 0 violated
    read back 22968 jobs schema v1 writers wrote: 183744 values compared, 0 violated
    fence: 2 checks, 0 violated
```

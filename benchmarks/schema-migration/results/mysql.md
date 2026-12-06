# Schema migration 003_schema_v3 on MySQL

mysql:26, mysql2

```text
  scale 1: 13,392 jobs, 6,332 blocker rows, generated as schema v2 in 0.09s
  Scale 1: loaded as schema v2 in 0.53s
  Scale 1: copied in 0.26s
    migrateToLatest 0.34s: add column 0.01s, index build 0.03s, fence 0.00s, index swap 0.00s, due index 0.03s, backfill 0.20s
    invariants: 9 checks, 0 violated
    read back 13392 seeded jobs: 352578 values compared, 0 violated
    fence: 2 checks, 0 violated
  Scale 1, 0.19 writers: copied in 0.27s
    migrateToLatest 0.86s: add column 0.01s, index build 0.17s, fence 0.03s, index swap 0.00s, due index 0.16s, backfill 0.40s
          172.2ms  ALTER TABLE queuert_job ADD KEY queuert_job_status_v3_idx (type_name, status, priority, status_ts), ALGORITHM=
          158.3ms  ALTER TABLE queuert_job ADD KEY queuert_chain_due_idx (type_name, chain_status, chain_due_since), ALGORITHM=IN
    0.19 writes: before 1852 ops/s (p99 9.9ms), during index build 1057 ops/s (p99 34.9ms), longest stall 104.9ms, 9575 committed, 22 fenced, 0 other errors
    invariants: 9 checks, 0 violated
    read back 13392 seeded jobs: 352578 values compared, 0 violated
    read back 14776 jobs 0.19 writers wrote: 132984 values compared, 0 violated
    fence: 2 checks, 0 violated

  scale 10: 131,746 jobs, 63,357 blocker rows, generated as schema v2 in 0.63s
  Scale 10: loaded as schema v2 in 5.66s
  Scale 10: copied in 2.82s
    migrateToLatest 2.80s: add column 0.01s, index build 0.19s, fence 0.00s, index swap 0.00s, due index 0.15s, backfill 2.25s
          191.8ms  ALTER TABLE queuert_job ADD KEY queuert_job_status_v3_idx (type_name, status, priority, status_ts), ALGORITHM=
          154.5ms  ALTER TABLE queuert_job ADD KEY queuert_chain_due_idx (type_name, chain_status, chain_due_since), ALGORITHM=IN
    invariants: 9 checks, 0 violated
    read back 131746 seeded jobs: 3469273 values compared, 0 violated
    fence: 2 checks, 0 violated
  Scale 10, 0.19 writers: copied in 2.87s
    migrateToLatest 3.99s: add column 0.01s, index build 0.53s, fence 0.02s, index swap 0.00s, due index 0.56s, backfill 2.60s
          527.5ms  ALTER TABLE queuert_job ADD KEY queuert_job_status_v3_idx (type_name, status, priority, status_ts), ALGORITHM=
          562.0ms  ALTER TABLE queuert_job ADD KEY queuert_chain_due_idx (type_name, chain_status, chain_due_since), ALGORITHM=IN
           70.6ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
           66.7ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
           58.7ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
           50.5ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
    0.19 writes: before 1592 ops/s (p99 20.0ms), during index build 1566 ops/s (p99 12.0ms), longest stall 22.7ms, 9530 committed, 28 fenced, 0 other errors
    invariants: 9 checks, 0 violated
    read back 131746 seeded jobs: 3469273 values compared, 0 violated
    read back 14626 jobs 0.19 writers wrote: 131634 values compared, 0 violated
    fence: 2 checks, 0 violated

  scale 100: 1,308,572 jobs, 633,098 blocker rows, generated as schema v2 in 6.76s
  Scale 100: loaded as schema v2 in 79.28s
  Scale 100: copied in 53.47s
    migrateToLatest 37.81s: add column 0.01s, index build 1.74s, fence 0.01s, index swap 0.01s, due index 1.41s, backfill 33.08s
         1735.4ms  ALTER TABLE queuert_job ADD KEY queuert_job_status_v3_idx (type_name, status, priority, status_ts), ALGORITHM=
         1412.4ms  ALTER TABLE queuert_job ADD KEY queuert_chain_due_idx (type_name, chain_status, chain_due_since), ALGORITHM=IN
          272.2ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
           64.1ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
          158.1ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
          130.4ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
          132.4ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
          124.4ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
          125.7ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
          124.4ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
          127.1ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
           62.2ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
           58.8ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
          231.9ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
          161.2ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
          157.6ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
          153.1ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
          154.3ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
          156.5ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
          128.5ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
          127.6ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
          131.7ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
          127.5ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
          129.1ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
          132.4ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
          130.7ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
          124.1ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
          127.9ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
          128.7ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
          128.6ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
          125.0ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
           57.9ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
           68.6ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
          205.4ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
          170.7ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
          173.0ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
          179.9ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
          173.2ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
          172.1ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
          169.1ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
          170.0ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
          171.8ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
          175.8ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
          169.8ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
          171.8ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
          173.7ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
           57.4ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
          332.0ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
          295.8ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
          303.0ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
          287.7ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
          354.1ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
          376.2ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
          413.2ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
          434.7ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
          391.7ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
          313.9ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
           50.6ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
           52.7ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
          220.4ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
          178.0ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
          177.0ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
          180.3ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
          176.5ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
          174.3ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
          175.4ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
          174.6ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
          187.4ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
          176.8ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
          175.7ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
          172.1ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
          174.1ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
          174.0ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
          175.4ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
          173.3ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
          174.6ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
          174.3ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
          174.2ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
          175.9ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
          175.1ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
          175.1ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
          178.4ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
          175.2ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
           57.0ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
           96.4ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
           83.0ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
           81.3ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
           82.9ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
           64.8ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
           57.7ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
           55.6ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
           65.1ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
           60.6ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
           56.5ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
           55.7ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
           56.0ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
           98.7ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
           83.3ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
           82.3ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
           81.2ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
           82.4ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
           80.8ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
    invariants: 9 checks, 0 violated
    read back 1308572 seeded jobs: 34461401 values compared, 0 violated
    fence: 2 checks, 0 violated
  Scale 100, 0.19 writers: copied in 52.66s
    migrateToLatest 49.96s: add column 0.02s, index build 5.04s, fence 0.01s, index swap 0.01s, due index 4.28s, backfill 38.85s
         5040.4ms  ALTER TABLE queuert_job ADD KEY queuert_job_status_v3_idx (type_name, status, priority, status_ts), ALGORITHM=
         4275.3ms  ALTER TABLE queuert_job ADD KEY queuert_chain_due_idx (type_name, chain_status, chain_due_since), ALGORITHM=IN
          527.2ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
          434.5ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
          151.2ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
          140.7ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
          136.5ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
          133.4ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
          134.0ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
          132.1ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
          132.0ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
           88.0ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
          156.1ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
          144.6ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
          152.4ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
          132.7ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
          133.8ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
          153.5ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
          135.2ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
          134.3ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
          142.5ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
          136.6ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
          134.2ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
          135.0ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
          134.0ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
          133.7ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
          133.7ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
          146.9ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
          132.1ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
          133.1ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
          137.3ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
           58.7ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
           66.6ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
           60.5ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
          203.0ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
          188.0ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
          178.7ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
          180.1ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
          184.7ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
          178.8ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
          177.6ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
          178.4ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
          176.3ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
          182.8ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
          179.3ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
          176.9ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
          178.2ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
           79.3ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
           67.2ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
          437.2ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
          327.4ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
          333.2ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
          330.2ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
          327.0ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
          326.4ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
          326.8ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
          324.6ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
          322.0ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
          323.2ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
           61.0ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
           65.6ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
          212.8ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
          186.3ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
          205.4ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
          185.0ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
          184.1ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
          185.4ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
          183.7ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
          193.6ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
          183.5ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
          182.4ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
          182.2ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
          181.9ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
          188.8ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
          182.7ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
          182.7ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
          185.7ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
          182.4ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
          194.7ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
          183.5ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
          185.2ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
          182.8ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
          185.2ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
          185.3ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
          184.0ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
          181.9ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
          184.2ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
           52.7ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
           55.8ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
           69.1ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
           99.8ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
          104.8ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
           68.3ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
           62.5ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
           63.5ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
          148.1ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
           62.6ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
           64.5ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
           61.5ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
           63.5ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
          149.9ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
           93.8ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
           88.8ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
           91.3ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
           90.1ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
           88.8ms  UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN
    0.19 writes: before 1439 ops/s (p99 24.3ms), during index build 1126 ops/s (p99 30.4ms), longest stall 131.4ms, 17769 committed, 29 fenced, 0 other errors
    invariants: 9 checks, 0 violated
    read back 1308572 seeded jobs: 34461401 values compared, 0 violated
    read back 27286 jobs 0.19 writers wrote: 245574 values compared, 0 violated
    fence: 2 checks, 0 violated
```

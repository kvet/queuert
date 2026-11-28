# Schema migration 002_schema_v2 on Redis

Redis 8, ioredis

```text
  scale 1: 14,192 jobs, 6,932 blocker rows, generated as schema v1 in 0.10s
  Scale 1: loaded as schema v1 in 0.31s, 29904 keys, 24.38M
    migrateToLatest 0.21s: fence and blocking flags 0.04s, consecutiveFailures rewrite 0.17s
    read back 14192 seeded jobs: 359386 values compared, 0 violated
    fence: 2 checks, 0 violated

  scale 10: 139,746 jobs, 69,357 blocker rows, generated as schema v1 in 0.65s
  Scale 10: loaded as schema v1 in 2.73s, 289089 keys, 178.95M
    migrateToLatest 1.77s: fence and blocking flags 0.21s, consecutiveFailures rewrite 1.56s
    read back 139746 seeded jobs: 3539527 values compared, 0 violated
    fence: 2 checks, 0 violated

  scale 100: 1,388,572 jobs, 693,098 blocker rows, generated as schema v1 in 7.64s
  Scale 100: loaded as schema v1 in 29.37s, 2866883 keys, 1.61G
    migrateToLatest 19.57s: fence and blocking flags 1.94s, consecutiveFailures rewrite 17.63s
    read back 1388572 seeded jobs: 35172829 values compared, 0 violated
    fence: 2 checks, 0 violated
```

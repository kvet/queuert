# Schema migration 003_schema_v3 on Redis

Redis 8, ioredis

```text
  scale 1: 13,392 jobs, 6,332 blocker rows, generated as schema v2 in 0.09s
  Scale 1: loaded as schema v2 in 0.28s, 27158 keys, 27.82M
    migrateToLatest 0.18s: pending set move 0.02s, record rewrite 0.15s
    read back 13392 seeded jobs: 352578 values compared, 0 violated
    fence: 2 checks, 0 violated

  scale 10: 131,746 jobs, 63,357 blocker rows, generated as schema v2 in 0.59s
  Scale 10: loaded as schema v2 in 2.62s, 261151 keys, 168.16M
    migrateToLatest 1.58s: pending set move 0.02s, record rewrite 1.55s
    read back 131746 seeded jobs: 3469273 values compared, 0 violated
    fence: 2 checks, 0 violated

  scale 100: 1,308,572 jobs, 633,098 blocker rows, generated as schema v2 in 6.50s
  Scale 100: loaded as schema v2 in 28.01s, 2586971 keys, 1.57G
    migrateToLatest 15.67s: pending set move 0.02s, record rewrite 15.65s
    read back 1308572 seeded jobs: 34461401 values compared, 0 violated
    fence: 2 checks, 0 violated
```

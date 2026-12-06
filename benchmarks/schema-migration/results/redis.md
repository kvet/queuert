# Schema migration 003_schema_v3 on Redis

Redis 8, ioredis

```text
  scale 1: 13,392 jobs, 6,332 blocker rows, generated as schema v2 in 0.09s
  Scale 1: loaded as schema v2 in 0.28s, 27158 keys, 28.05M
    migrateToLatest 0.38s: pending set move 0.03s, record rewrite 0.35s
    read back 13392 seeded jobs: 352578 values compared, 0 violated
    fence: 2 checks, 0 violated

  scale 10: 131,746 jobs, 63,357 blocker rows, generated as schema v2 in 0.56s
  Scale 10: loaded as schema v2 in 2.49s, 261151 keys, 175.04M
    migrateToLatest 3.20s: pending set move 0.02s, record rewrite 3.18s
    read back 131746 seeded jobs: 3469273 values compared, 0 violated
    fence: 2 checks, 0 violated

  scale 100: 1,308,572 jobs, 633,098 blocker rows, generated as schema v2 in 5.90s
  Scale 100: loaded as schema v2 in 27.21s, 2586971 keys, 1.59G
    migrateToLatest 34.74s: pending set move 0.02s, record rewrite 34.72s
    read back 1308572 seeded jobs: 34461401 values compared, 0 violated
    fence: 2 checks, 0 violated
```

# Schema migration 003_schema_v3 on SQLite

better-sqlite3, file in WAL mode

```text
  scale 1: 13,392 jobs, 6,332 blocker rows, generated as schema v2 in 0.07s
  Scale 1: loaded as schema v2 in 0.26s, database file 8 MB
    migrateToLatest 0.05s, one transaction
    invariants: 8 checks, 0 violated
    read back 13392 seeded jobs: 339186 values compared, 0 violated
    fence: 2 checks, 0 violated

  scale 10: 131,746 jobs, 63,357 blocker rows, generated as schema v2 in 0.56s
  Scale 10: loaded as schema v2 in 2.96s, database file 79 MB
    migrateToLatest 0.70s, one transaction
    invariants: 8 checks, 0 violated
    read back 131746 seeded jobs: 3337527 values compared, 0 violated
    fence: 2 checks, 0 violated

  scale 100: 1,308,572 jobs, 633,098 blocker rows, generated as schema v2 in 6.48s
  Scale 100: loaded as schema v2 in 56.93s, database file 783 MB
    migrateToLatest 11.39s, one transaction
    invariants: 8 checks, 0 violated
    read back 1308572 seeded jobs: 33152829 values compared, 0 violated
    fence: 2 checks, 0 violated
```

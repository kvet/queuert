# Schema migration 003_schema_v3 on SQLite

better-sqlite3, file in WAL mode

```text
  scale 1: 13,392 jobs, 6,332 blocker rows, generated as schema v2 in 0.07s
  Scale 1: loaded as schema v2 in 0.26s, database file 8 MB
    migrateToLatest 0.02s, one transaction
    invariants: 8 checks, 0 violated
    read back 13392 seeded jobs: 352578 values compared, 0 violated
    fence: 2 checks, 0 violated

  scale 10: 131,746 jobs, 63,357 blocker rows, generated as schema v2 in 0.56s
  Scale 10: loaded as schema v2 in 2.97s, database file 79 MB
    migrateToLatest 0.23s, one transaction
    invariants: 8 checks, 0 violated
    read back 131746 seeded jobs: 3469273 values compared, 0 violated
    fence: 2 checks, 0 violated

  scale 100: 1,308,572 jobs, 633,098 blocker rows, generated as schema v2 in 6.41s
  Scale 100: loaded as schema v2 in 54.50s, database file 783 MB
    migrateToLatest 3.22s, one transaction
    invariants: 8 checks, 0 violated
    read back 1308572 seeded jobs: 34461401 values compared, 0 violated
    fence: 2 checks, 0 violated
```

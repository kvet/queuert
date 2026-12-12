# Schema migration 003_schema_v3 plans on SQLite

Plans of every statement the migration to 003_schema_v3 runs, per run, in the order each first runs, planned in its transaction just before it runs, without cost and row estimates, and with IDs and timestamps replaced by placeholders. Rerun `pnpm start:sqlite` after a migration change and review the diff.

## Scale 1

1. `UPDATE queuert_write_lock SET id = id WHERE 0`

```
SCAN queuert_write_lock
```

2. `SELECT name FROM queuert_migration ORDER BY name`

```
SCAN queuert_migration USING COVERING INDEX sqlite_autoindex_queuert_migration_1
```

3. `INSERT INTO queuert_job ( created_at, scheduled_at, completed_at, last_attempt_at, attempt_at, chain_completed`

```
SCAN j
SEARCH t USING INDEX queuert_chain_index_idx (chain_id=? AND chain_index=?) LEFT-JOIN
CORRELATED SCALAR SUBQUERY 2
SEARCH x USING COVERING INDEX queuert_chain_index_idx (chain_id=? AND chain_index>?)
CORRELATED SCALAR SUBQUERY 1
SEARCH jb USING COVERING INDEX sqlite_autoindex_queuert_job_blocker_1 (job_id=?)
```

## Scale 10

1. `UPDATE queuert_write_lock SET id = id WHERE 0`

```
SCAN queuert_write_lock
```

2. `SELECT name FROM queuert_migration ORDER BY name`

```
SCAN queuert_migration USING COVERING INDEX sqlite_autoindex_queuert_migration_1
```

3. `INSERT INTO queuert_job ( created_at, scheduled_at, completed_at, last_attempt_at, attempt_at, chain_completed`

```
SCAN j
SEARCH t USING INDEX queuert_chain_index_idx (chain_id=? AND chain_index=?) LEFT-JOIN
CORRELATED SCALAR SUBQUERY 2
SEARCH x USING COVERING INDEX queuert_chain_index_idx (chain_id=? AND chain_index>?)
CORRELATED SCALAR SUBQUERY 1
SEARCH jb USING COVERING INDEX sqlite_autoindex_queuert_job_blocker_1 (job_id=?)
```

## Scale 100

1. `UPDATE queuert_write_lock SET id = id WHERE 0`

```
SCAN queuert_write_lock
```

2. `SELECT name FROM queuert_migration ORDER BY name`

```
SCAN queuert_migration USING COVERING INDEX sqlite_autoindex_queuert_migration_1
```

3. `INSERT INTO queuert_job ( created_at, scheduled_at, completed_at, last_attempt_at, attempt_at, chain_completed`

```
SCAN j
SEARCH t USING INDEX queuert_chain_index_idx (chain_id=? AND chain_index=?) LEFT-JOIN
CORRELATED SCALAR SUBQUERY 2
SEARCH x USING COVERING INDEX queuert_chain_index_idx (chain_id=? AND chain_index>?)
CORRELATED SCALAR SUBQUERY 1
SEARCH jb USING COVERING INDEX sqlite_autoindex_queuert_job_blocker_1 (job_id=?)
```

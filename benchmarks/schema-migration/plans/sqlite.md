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

3. `UPDATE queuert_job SET chain_due_since = CASE WHEN status IN ('pending', 'blocked') AND attempt = 0 AND NOT EXIST`

```
SCAN queuert_job USING INDEX queuert_chain_running_idx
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

3. `UPDATE queuert_job SET chain_due_since = CASE WHEN status IN ('pending', 'blocked') AND attempt = 0 AND NOT EXIST`

```
SCAN queuert_job USING INDEX queuert_chain_running_idx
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

3. `UPDATE queuert_job SET chain_due_since = CASE WHEN status IN ('pending', 'blocked') AND attempt = 0 AND NOT EXIST`

```
SCAN queuert_job USING INDEX queuert_chain_running_idx
CORRELATED SCALAR SUBQUERY 1
SEARCH jb USING COVERING INDEX sqlite_autoindex_queuert_job_blocker_1 (job_id=?)
```

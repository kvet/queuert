# Schema migration 002_schema_v2 plans on SQLite

Plans of every statement 002_schema_v2 runs, per run, in the order each first runs, planned in its transaction just before it runs, without cost and row estimates, and with IDs and timestamps replaced by placeholders. Rerun `pnpm start:sqlite` after a migration change and review the diff.

## Scale 1

1. `UPDATE queuert_write_lock SET id = id WHERE 0`

```
SCAN queuert_write_lock
```

2. `SELECT name FROM queuert_migration ORDER BY name`

```
SCAN queuert_migration USING COVERING INDEX sqlite_autoindex_queuert_migration_1
```

3. `UPDATE queuert_job SET blocking = 1 WHERE chain_index = 0 AND id IN (SELECT blocked_by_chain_id FROM queuert_j`

```
SEARCH queuert_job USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
LIST SUBQUERY 1
SCAN queuert_job_blocker USING COVERING INDEX queuert_job_blocker_chain_idx
```

4. `UPDATE queuert_job SET last_attempt_error = CASE WHEN json_valid(last_attempt_error) THEN json_extract(last_at`

```
SCAN queuert_job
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

3. `UPDATE queuert_job SET blocking = 1 WHERE chain_index = 0 AND id IN (SELECT blocked_by_chain_id FROM queuert_j`

```
SEARCH queuert_job USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
LIST SUBQUERY 1
SCAN queuert_job_blocker USING COVERING INDEX queuert_job_blocker_chain_idx
```

4. `UPDATE queuert_job SET last_attempt_error = CASE WHEN json_valid(last_attempt_error) THEN json_extract(last_at`

```
SCAN queuert_job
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

3. `UPDATE queuert_job SET blocking = 1 WHERE chain_index = 0 AND id IN (SELECT blocked_by_chain_id FROM queuert_j`

```
SEARCH queuert_job USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
LIST SUBQUERY 1
SCAN queuert_job_blocker USING COVERING INDEX queuert_job_blocker_chain_idx
```

4. `UPDATE queuert_job SET last_attempt_error = CASE WHEN json_valid(last_attempt_error) THEN json_extract(last_at`

```
SCAN queuert_job
```

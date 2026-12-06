# Schema migration 003_schema_v3 plans on MariaDB

Plans of every statement the migration to 003_schema_v3 runs, per run, in the order each first runs, planned in its transaction just before it runs, without cost and row estimates, and with IDs and timestamps replaced by placeholders. Rerun `pnpm start:mariadb` after a migration change and review the diff.

## Scale 1

1. `INSERT INTO queuert_migration_lock (id, locked_by, locked_until) VALUES (1, ?, UTC_TIMESTAMP(6) + INTERVAL ROU`

```
id=1  select_type=INSERT  table=queuert_migration_lock  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=null
```

2. `SELECT locked_by FROM queuert_migration_lock WHERE id = 1`

```
id=1  select_type=SIMPLE  table=queuert_migration_lock  type=const  possible_keys=PRIMARY  key=PRIMARY  key_len=4  ref=const  Extra=
```

3. `INSERT INTO queuert_migration_lock (id, locked_by, locked_until) VALUES (2, '', UTC_TIMESTAMP(6)) ON DUPLICATE`

```
id=1  select_type=INSERT  table=queuert_migration_lock  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=null
```

4. `SELECT name FROM queuert_migration ORDER BY name`

```
id=1  select_type=SIMPLE  table=queuert_migration  type=index  possible_keys=null  key=PRIMARY  key_len=257  ref=null  Extra=
```

5. `SELECT COUNT(*) AS count FROM information_schema.tables WHERE table_schema = DATABASE() AND table_name = 'queu`

```
id=1  select_type=SIMPLE  table=tables  type=ALL  possible_keys=null  key=TABLE_SCHEMA,TABLE_NAME  key_len=null  ref=null  Extra=Using where; Skip_open_table; Scanned 0 databases
```

6. `SELECT COUNT(*) AS count FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'que`

```
id=1  select_type=SIMPLE  table=columns  type=ALL  possible_keys=null  key=TABLE_SCHEMA,TABLE_NAME  key_len=null  ref=null  Extra=Using where; Open_frm_only; Scanned 0 databases
```

7. `SELECT COUNT(*) AS count FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'que`

```
id=1  select_type=SIMPLE  table=columns  type=ALL  possible_keys=null  key=TABLE_SCHEMA,TABLE_NAME  key_len=null  ref=null  Extra=Using where; Open_frm_only; Scanned 0 databases
```

8. `SELECT COUNT(*) AS count FROM information_schema.statistics WHERE table_schema = DATABASE() AND table_name = '`

```
id=1  select_type=SIMPLE  table=statistics  type=ALL  possible_keys=null  key=TABLE_SCHEMA,TABLE_NAME  key_len=null  ref=null  Extra=Using where; Open_frm_only; Scanned 0 databases
```

9. `SELECT COUNT(*) AS count FROM information_schema.statistics WHERE table_schema = DATABASE() AND table_name = '`

```
id=1  select_type=SIMPLE  table=statistics  type=ALL  possible_keys=null  key=TABLE_SCHEMA,TABLE_NAME  key_len=null  ref=null  Extra=Using where; Open_frm_only; Scanned 0 databases
```

10. `SELECT COUNT(*) AS count FROM information_schema.statistics WHERE table_schema = DATABASE() AND table_name = '`

```
id=1  select_type=SIMPLE  table=statistics  type=ALL  possible_keys=null  key=TABLE_SCHEMA,TABLE_NAME  key_len=null  ref=null  Extra=Using where; Open_frm_only; Scanned 0 databases
```

11. `SELECT DISTINCT type_name FROM queuert_job`

```
id=1  select_type=SIMPLE  table=queuert_job  type=range  possible_keys=null  key=queuert_job_failing_idx  key_len=1022  ref=null  Extra=Using index for group-by
```

12. `SELECT COUNT(*) AS count FROM ( SELECT 1 FROM queuert_job WHERE type_name = ? AND chain_status = 'running' AND`

```
id=1  select_type=PRIMARY  table=<derived2>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=2  select_type=DERIVED  table=queuert_job  type=ref  possible_keys=queuert_job_idx,queuert_chain_idx,queuert_chain_running_idx,queuert_chain_completed_idx,queuert_chain_blocking_idx,queuert_job_failing_idx,queuert_job_status_idx,queuert_chain_due_idx  key=queuert_chain_running_idx  key_len=1041  ref=const,const  Extra=Using index condition; Using where
```

13. `UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN`

```
id=1  select_type=PRIMARY  table=j  type=range  possible_keys=queuert_job_idx,queuert_chain_idx,queuert_chain_running_idx,queuert_chain_completed_idx,queuert_chain_blocking_idx,queuert_job_failing_idx,queuert_job_status_idx,queuert_chain_due_idx  key=queuert_chain_running_idx  key_len=1041  ref=null  Extra=Using where; Using filesort
id=2  select_type=DEPENDENT SUBQUERY  table=jb  type=ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=bench_1_idle.j.id  Extra=
```

14. `INSERT IGNORE INTO queuert_migration (name) VALUES (?)`

```
id=1  select_type=INSERT  table=queuert_migration  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=null
```

15. `DELETE FROM queuert_migration_lock WHERE id = 1 AND locked_by = ?`

```
id=1  select_type=SIMPLE  table=queuert_migration_lock  type=range  possible_keys=PRIMARY  key=PRIMARY  key_len=4  ref=null  Extra=Using where
```

## Scale 1, 0.19 writers

1. `INSERT INTO queuert_migration_lock (id, locked_by, locked_until) VALUES (1, ?, UTC_TIMESTAMP(6) + INTERVAL ROU`

```
id=1  select_type=INSERT  table=queuert_migration_lock  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=null
```

2. `SELECT locked_by FROM queuert_migration_lock WHERE id = 1`

```
id=1  select_type=SIMPLE  table=queuert_migration_lock  type=const  possible_keys=PRIMARY  key=PRIMARY  key_len=4  ref=const  Extra=
```

3. `INSERT INTO queuert_migration_lock (id, locked_by, locked_until) VALUES (2, '', UTC_TIMESTAMP(6)) ON DUPLICATE`

```
id=1  select_type=INSERT  table=queuert_migration_lock  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=null
```

4. `SELECT name FROM queuert_migration ORDER BY name`

```
id=1  select_type=SIMPLE  table=queuert_migration  type=index  possible_keys=null  key=PRIMARY  key_len=257  ref=null  Extra=
```

5. `SELECT COUNT(*) AS count FROM information_schema.tables WHERE table_schema = DATABASE() AND table_name = 'queu`

```
id=1  select_type=SIMPLE  table=tables  type=ALL  possible_keys=null  key=TABLE_SCHEMA,TABLE_NAME  key_len=null  ref=null  Extra=Using where; Skip_open_table; Scanned 0 databases
```

6. `SELECT COUNT(*) AS count FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'que`

```
id=1  select_type=SIMPLE  table=columns  type=ALL  possible_keys=null  key=TABLE_SCHEMA,TABLE_NAME  key_len=null  ref=null  Extra=Using where; Open_frm_only; Scanned 0 databases
```

7. `SELECT COUNT(*) AS count FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'que`

```
id=1  select_type=SIMPLE  table=columns  type=ALL  possible_keys=null  key=TABLE_SCHEMA,TABLE_NAME  key_len=null  ref=null  Extra=Using where; Open_frm_only; Scanned 0 databases
```

8. `SELECT COUNT(*) AS count FROM information_schema.statistics WHERE table_schema = DATABASE() AND table_name = '`

```
id=1  select_type=SIMPLE  table=statistics  type=ALL  possible_keys=null  key=TABLE_SCHEMA,TABLE_NAME  key_len=null  ref=null  Extra=Using where; Open_frm_only; Scanned 0 databases
```

9. `SELECT COUNT(*) AS count FROM information_schema.statistics WHERE table_schema = DATABASE() AND table_name = '`

```
id=1  select_type=SIMPLE  table=statistics  type=ALL  possible_keys=null  key=TABLE_SCHEMA,TABLE_NAME  key_len=null  ref=null  Extra=Using where; Open_frm_only; Scanned 0 databases
```

10. `SELECT COUNT(*) AS count FROM information_schema.statistics WHERE table_schema = DATABASE() AND table_name = '`

```
id=1  select_type=SIMPLE  table=statistics  type=ALL  possible_keys=null  key=TABLE_SCHEMA,TABLE_NAME  key_len=null  ref=null  Extra=Using where; Open_frm_only; Scanned 0 databases
```

11. `SELECT DISTINCT type_name FROM queuert_job`

```
id=1  select_type=SIMPLE  table=queuert_job  type=range  possible_keys=null  key=queuert_job_status_idx  key_len=1022  ref=null  Extra=Using index for group-by
```

12. `SELECT COUNT(*) AS count FROM ( SELECT 1 FROM queuert_job WHERE type_name = ? AND chain_status = 'running' AND`

```
id=1  select_type=PRIMARY  table=<derived2>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=2  select_type=DERIVED  table=queuert_job  type=ref  possible_keys=queuert_job_idx,queuert_chain_idx,queuert_chain_running_idx,queuert_chain_completed_idx,queuert_chain_blocking_idx,queuert_job_failing_idx,queuert_job_status_idx,queuert_chain_due_idx  key=queuert_chain_running_idx  key_len=1041  ref=const,const  Extra=Using index condition; Using where
```

13. `UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN`

```
id=1  select_type=PRIMARY  table=j  type=range  possible_keys=queuert_job_idx,queuert_chain_idx,queuert_chain_running_idx,queuert_chain_completed_idx,queuert_chain_blocking_idx,queuert_job_failing_idx,queuert_job_status_idx,queuert_chain_due_idx  key=queuert_chain_running_idx  key_len=1041  ref=null  Extra=Using where; Using filesort
id=2  select_type=DEPENDENT SUBQUERY  table=jb  type=ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=bench_1_writers.j.id  Extra=
```

14. `INSERT IGNORE INTO queuert_migration (name) VALUES (?)`

```
id=1  select_type=INSERT  table=queuert_migration  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=null
```

15. `DELETE FROM queuert_migration_lock WHERE id = 1 AND locked_by = ?`

```
id=1  select_type=SIMPLE  table=queuert_migration_lock  type=range  possible_keys=PRIMARY  key=PRIMARY  key_len=4  ref=null  Extra=Using where
```

## Scale 10

1. `INSERT INTO queuert_migration_lock (id, locked_by, locked_until) VALUES (1, ?, UTC_TIMESTAMP(6) + INTERVAL ROU`

```
id=1  select_type=INSERT  table=queuert_migration_lock  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=null
```

2. `SELECT locked_by FROM queuert_migration_lock WHERE id = 1`

```
id=1  select_type=SIMPLE  table=queuert_migration_lock  type=const  possible_keys=PRIMARY  key=PRIMARY  key_len=4  ref=const  Extra=
```

3. `INSERT INTO queuert_migration_lock (id, locked_by, locked_until) VALUES (2, '', UTC_TIMESTAMP(6)) ON DUPLICATE`

```
id=1  select_type=INSERT  table=queuert_migration_lock  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=null
```

4. `SELECT name FROM queuert_migration ORDER BY name`

```
id=1  select_type=SIMPLE  table=queuert_migration  type=index  possible_keys=null  key=PRIMARY  key_len=257  ref=null  Extra=
```

5. `SELECT COUNT(*) AS count FROM information_schema.tables WHERE table_schema = DATABASE() AND table_name = 'queu`

```
id=1  select_type=SIMPLE  table=tables  type=ALL  possible_keys=null  key=TABLE_SCHEMA,TABLE_NAME  key_len=null  ref=null  Extra=Using where; Skip_open_table; Scanned 0 databases
```

6. `SELECT COUNT(*) AS count FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'que`

```
id=1  select_type=SIMPLE  table=columns  type=ALL  possible_keys=null  key=TABLE_SCHEMA,TABLE_NAME  key_len=null  ref=null  Extra=Using where; Open_frm_only; Scanned 0 databases
```

7. `SELECT COUNT(*) AS count FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'que`

```
id=1  select_type=SIMPLE  table=columns  type=ALL  possible_keys=null  key=TABLE_SCHEMA,TABLE_NAME  key_len=null  ref=null  Extra=Using where; Open_frm_only; Scanned 0 databases
```

8. `SELECT COUNT(*) AS count FROM information_schema.statistics WHERE table_schema = DATABASE() AND table_name = '`

```
id=1  select_type=SIMPLE  table=statistics  type=ALL  possible_keys=null  key=TABLE_SCHEMA,TABLE_NAME  key_len=null  ref=null  Extra=Using where; Open_frm_only; Scanned 0 databases
```

9. `SELECT COUNT(*) AS count FROM information_schema.statistics WHERE table_schema = DATABASE() AND table_name = '`

```
id=1  select_type=SIMPLE  table=statistics  type=ALL  possible_keys=null  key=TABLE_SCHEMA,TABLE_NAME  key_len=null  ref=null  Extra=Using where; Open_frm_only; Scanned 0 databases
```

10. `SELECT COUNT(*) AS count FROM information_schema.statistics WHERE table_schema = DATABASE() AND table_name = '`

```
id=1  select_type=SIMPLE  table=statistics  type=ALL  possible_keys=null  key=TABLE_SCHEMA,TABLE_NAME  key_len=null  ref=null  Extra=Using where; Open_frm_only; Scanned 0 databases
```

11. `SELECT DISTINCT type_name FROM queuert_job`

```
id=1  select_type=SIMPLE  table=queuert_job  type=range  possible_keys=null  key=queuert_chain_completed_idx  key_len=1022  ref=null  Extra=Using index for group-by
```

12. `SELECT COUNT(*) AS count FROM ( SELECT 1 FROM queuert_job WHERE type_name = ? AND chain_status = 'running' AND`

```
id=1  select_type=PRIMARY  table=<derived2>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=2  select_type=DERIVED  table=queuert_job  type=ref  possible_keys=queuert_job_idx,queuert_chain_idx,queuert_chain_running_idx,queuert_chain_completed_idx,queuert_chain_blocking_idx,queuert_job_failing_idx,queuert_job_status_idx,queuert_chain_due_idx  key=queuert_chain_completed_idx  key_len=1041  ref=const,const  Extra=Using index condition; Using where
```

13. `UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN`

```
id=1  select_type=PRIMARY  table=j  type=range  possible_keys=queuert_job_idx,queuert_chain_idx,queuert_chain_running_idx,queuert_chain_completed_idx,queuert_chain_blocking_idx,queuert_job_failing_idx,queuert_job_status_idx,queuert_chain_due_idx  key=queuert_chain_completed_idx  key_len=1041  ref=null  Extra=Using where; Using filesort
id=2  select_type=DEPENDENT SUBQUERY  table=jb  type=ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=bench_10_idle.j.id  Extra=
```

14. `INSERT IGNORE INTO queuert_migration (name) VALUES (?)`

```
id=1  select_type=INSERT  table=queuert_migration  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=null
```

15. `DELETE FROM queuert_migration_lock WHERE id = 1 AND locked_by = ?`

```
id=1  select_type=SIMPLE  table=queuert_migration_lock  type=range  possible_keys=PRIMARY  key=PRIMARY  key_len=4  ref=null  Extra=Using where
```

## Scale 10, 0.19 writers

1. `INSERT INTO queuert_migration_lock (id, locked_by, locked_until) VALUES (1, ?, UTC_TIMESTAMP(6) + INTERVAL ROU`

```
id=1  select_type=INSERT  table=queuert_migration_lock  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=null
```

2. `SELECT locked_by FROM queuert_migration_lock WHERE id = 1`

```
id=1  select_type=SIMPLE  table=queuert_migration_lock  type=const  possible_keys=PRIMARY  key=PRIMARY  key_len=4  ref=const  Extra=
```

3. `INSERT INTO queuert_migration_lock (id, locked_by, locked_until) VALUES (2, '', UTC_TIMESTAMP(6)) ON DUPLICATE`

```
id=1  select_type=INSERT  table=queuert_migration_lock  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=null
```

4. `SELECT name FROM queuert_migration ORDER BY name`

```
id=1  select_type=SIMPLE  table=queuert_migration  type=index  possible_keys=null  key=PRIMARY  key_len=257  ref=null  Extra=
```

5. `SELECT COUNT(*) AS count FROM information_schema.tables WHERE table_schema = DATABASE() AND table_name = 'queu`

```
id=1  select_type=SIMPLE  table=tables  type=ALL  possible_keys=null  key=TABLE_SCHEMA,TABLE_NAME  key_len=null  ref=null  Extra=Using where; Skip_open_table; Scanned 0 databases
```

6. `SELECT COUNT(*) AS count FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'que`

```
id=1  select_type=SIMPLE  table=columns  type=ALL  possible_keys=null  key=TABLE_SCHEMA,TABLE_NAME  key_len=null  ref=null  Extra=Using where; Open_frm_only; Scanned 0 databases
```

7. `SELECT COUNT(*) AS count FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'que`

```
id=1  select_type=SIMPLE  table=columns  type=ALL  possible_keys=null  key=TABLE_SCHEMA,TABLE_NAME  key_len=null  ref=null  Extra=Using where; Open_frm_only; Scanned 0 databases
```

8. `SELECT COUNT(*) AS count FROM information_schema.statistics WHERE table_schema = DATABASE() AND table_name = '`

```
id=1  select_type=SIMPLE  table=statistics  type=ALL  possible_keys=null  key=TABLE_SCHEMA,TABLE_NAME  key_len=null  ref=null  Extra=Using where; Open_frm_only; Scanned 0 databases
```

9. `SELECT COUNT(*) AS count FROM information_schema.statistics WHERE table_schema = DATABASE() AND table_name = '`

```
id=1  select_type=SIMPLE  table=statistics  type=ALL  possible_keys=null  key=TABLE_SCHEMA,TABLE_NAME  key_len=null  ref=null  Extra=Using where; Open_frm_only; Scanned 0 databases
```

10. `SELECT COUNT(*) AS count FROM information_schema.statistics WHERE table_schema = DATABASE() AND table_name = '`

```
id=1  select_type=SIMPLE  table=statistics  type=ALL  possible_keys=null  key=TABLE_SCHEMA,TABLE_NAME  key_len=null  ref=null  Extra=Using where; Open_frm_only; Scanned 0 databases
```

11. `SELECT DISTINCT type_name FROM queuert_job`

```
id=1  select_type=SIMPLE  table=queuert_job  type=range  possible_keys=null  key=queuert_job_failing_idx  key_len=1022  ref=null  Extra=Using index for group-by
```

12. `SELECT COUNT(*) AS count FROM ( SELECT 1 FROM queuert_job WHERE type_name = ? AND chain_status = 'running' AND`

```
id=1  select_type=PRIMARY  table=<derived2>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=2  select_type=DERIVED  table=queuert_job  type=ref  possible_keys=queuert_job_idx,queuert_chain_idx,queuert_chain_running_idx,queuert_chain_completed_idx,queuert_chain_blocking_idx,queuert_job_failing_idx,queuert_job_status_idx,queuert_chain_due_idx  key=queuert_chain_completed_idx  key_len=1041  ref=const,const  Extra=Using index condition; Using where
```

13. `UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN`

```
id=1  select_type=PRIMARY  table=j  type=range  possible_keys=queuert_job_idx,queuert_chain_idx,queuert_chain_running_idx,queuert_chain_completed_idx,queuert_chain_blocking_idx,queuert_job_failing_idx,queuert_job_status_idx,queuert_chain_due_idx  key=queuert_chain_completed_idx  key_len=1041  ref=null  Extra=Using where; Using filesort
id=2  select_type=DEPENDENT SUBQUERY  table=jb  type=ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=bench_10_writers.j.id  Extra=
```

14. `INSERT IGNORE INTO queuert_migration (name) VALUES (?)`

```
id=1  select_type=INSERT  table=queuert_migration  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=null
```

15. `DELETE FROM queuert_migration_lock WHERE id = 1 AND locked_by = ?`

```
id=1  select_type=SIMPLE  table=queuert_migration_lock  type=range  possible_keys=PRIMARY  key=PRIMARY  key_len=4  ref=null  Extra=Using where
```

## Scale 100

1. `INSERT INTO queuert_migration_lock (id, locked_by, locked_until) VALUES (1, ?, UTC_TIMESTAMP(6) + INTERVAL ROU`

```
id=1  select_type=INSERT  table=queuert_migration_lock  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=null
```

2. `SELECT locked_by FROM queuert_migration_lock WHERE id = 1`

```
id=1  select_type=SIMPLE  table=queuert_migration_lock  type=const  possible_keys=PRIMARY  key=PRIMARY  key_len=4  ref=const  Extra=
```

3. `INSERT INTO queuert_migration_lock (id, locked_by, locked_until) VALUES (2, '', UTC_TIMESTAMP(6)) ON DUPLICATE`

```
id=1  select_type=INSERT  table=queuert_migration_lock  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=null
```

4. `SELECT name FROM queuert_migration ORDER BY name`

```
id=1  select_type=SIMPLE  table=queuert_migration  type=index  possible_keys=null  key=PRIMARY  key_len=257  ref=null  Extra=
```

5. `SELECT COUNT(*) AS count FROM information_schema.tables WHERE table_schema = DATABASE() AND table_name = 'queu`

```
id=1  select_type=SIMPLE  table=tables  type=ALL  possible_keys=null  key=TABLE_SCHEMA,TABLE_NAME  key_len=null  ref=null  Extra=Using where; Skip_open_table; Scanned 0 databases
```

6. `SELECT COUNT(*) AS count FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'que`

```
id=1  select_type=SIMPLE  table=columns  type=ALL  possible_keys=null  key=TABLE_SCHEMA,TABLE_NAME  key_len=null  ref=null  Extra=Using where; Open_frm_only; Scanned 0 databases
```

7. `SELECT COUNT(*) AS count FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'que`

```
id=1  select_type=SIMPLE  table=columns  type=ALL  possible_keys=null  key=TABLE_SCHEMA,TABLE_NAME  key_len=null  ref=null  Extra=Using where; Open_frm_only; Scanned 0 databases
```

8. `SELECT COUNT(*) AS count FROM information_schema.statistics WHERE table_schema = DATABASE() AND table_name = '`

```
id=1  select_type=SIMPLE  table=statistics  type=ALL  possible_keys=null  key=TABLE_SCHEMA,TABLE_NAME  key_len=null  ref=null  Extra=Using where; Open_frm_only; Scanned 0 databases
```

9. `SELECT COUNT(*) AS count FROM information_schema.statistics WHERE table_schema = DATABASE() AND table_name = '`

```
id=1  select_type=SIMPLE  table=statistics  type=ALL  possible_keys=null  key=TABLE_SCHEMA,TABLE_NAME  key_len=null  ref=null  Extra=Using where; Open_frm_only; Scanned 0 databases
```

10. `SELECT COUNT(*) AS count FROM information_schema.statistics WHERE table_schema = DATABASE() AND table_name = '`

```
id=1  select_type=SIMPLE  table=statistics  type=ALL  possible_keys=null  key=TABLE_SCHEMA,TABLE_NAME  key_len=null  ref=null  Extra=Using where; Open_frm_only; Scanned 0 databases
```

11. `SELECT DISTINCT type_name FROM queuert_job`

```
id=1  select_type=SIMPLE  table=queuert_job  type=range  possible_keys=null  key=queuert_job_failing_idx  key_len=1022  ref=null  Extra=Using index for group-by
```

12. `SELECT COUNT(*) AS count FROM ( SELECT 1 FROM queuert_job WHERE type_name = ? AND chain_status = 'running' AND`

```
id=1  select_type=PRIMARY  table=<derived2>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=2  select_type=DERIVED  table=queuert_job  type=ref  possible_keys=queuert_job_idx,queuert_chain_idx,queuert_chain_running_idx,queuert_chain_completed_idx,queuert_chain_blocking_idx,queuert_job_failing_idx,queuert_job_status_idx,queuert_chain_due_idx  key=queuert_chain_due_idx  key_len=1050  ref=const,const,const  Extra=Using index condition; Using where
```

13. `UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN`

```
id=1  select_type=PRIMARY  table=j  type=range  possible_keys=queuert_job_idx,queuert_chain_idx,queuert_chain_running_idx,queuert_chain_completed_idx,queuert_chain_blocking_idx,queuert_job_failing_idx,queuert_job_status_idx,queuert_chain_due_idx  key=queuert_chain_due_idx  key_len=1050  ref=null  Extra=Using where; Using filesort
id=2  select_type=DEPENDENT SUBQUERY  table=jb  type=ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=bench_100_idle.j.id  Extra=
```

14. `UPDATE queuert_migration_lock SET locked_until = UTC_TIMESTAMP(6) + INTERVAL ROUND(? * 1000) MICROSECOND WHERE`

```
id=1  select_type=SIMPLE  table=queuert_migration_lock  type=range  possible_keys=PRIMARY  key=PRIMARY  key_len=4  ref=null  Extra=Using where
```

15. `INSERT IGNORE INTO queuert_migration (name) VALUES (?)`

```
id=1  select_type=INSERT  table=queuert_migration  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=null
```

16. `DELETE FROM queuert_migration_lock WHERE id = 1 AND locked_by = ?`

```
id=1  select_type=SIMPLE  table=queuert_migration_lock  type=range  possible_keys=PRIMARY  key=PRIMARY  key_len=4  ref=null  Extra=Using where
```

## Scale 100, 0.19 writers

1. `INSERT INTO queuert_migration_lock (id, locked_by, locked_until) VALUES (1, ?, UTC_TIMESTAMP(6) + INTERVAL ROU`

```
id=1  select_type=INSERT  table=queuert_migration_lock  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=null
```

2. `SELECT locked_by FROM queuert_migration_lock WHERE id = 1`

```
id=1  select_type=SIMPLE  table=queuert_migration_lock  type=const  possible_keys=PRIMARY  key=PRIMARY  key_len=4  ref=const  Extra=
```

3. `INSERT INTO queuert_migration_lock (id, locked_by, locked_until) VALUES (2, '', UTC_TIMESTAMP(6)) ON DUPLICATE`

```
id=1  select_type=INSERT  table=queuert_migration_lock  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=null
```

4. `SELECT name FROM queuert_migration ORDER BY name`

```
id=1  select_type=SIMPLE  table=queuert_migration  type=index  possible_keys=null  key=PRIMARY  key_len=257  ref=null  Extra=
```

5. `SELECT COUNT(*) AS count FROM information_schema.tables WHERE table_schema = DATABASE() AND table_name = 'queu`

```
id=1  select_type=SIMPLE  table=tables  type=ALL  possible_keys=null  key=TABLE_SCHEMA,TABLE_NAME  key_len=null  ref=null  Extra=Using where; Skip_open_table; Scanned 0 databases
```

6. `SELECT COUNT(*) AS count FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'que`

```
id=1  select_type=SIMPLE  table=columns  type=ALL  possible_keys=null  key=TABLE_SCHEMA,TABLE_NAME  key_len=null  ref=null  Extra=Using where; Open_frm_only; Scanned 0 databases
```

7. `SELECT COUNT(*) AS count FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'que`

```
id=1  select_type=SIMPLE  table=columns  type=ALL  possible_keys=null  key=TABLE_SCHEMA,TABLE_NAME  key_len=null  ref=null  Extra=Using where; Open_frm_only; Scanned 0 databases
```

8. `SELECT COUNT(*) AS count FROM information_schema.statistics WHERE table_schema = DATABASE() AND table_name = '`

```
id=1  select_type=SIMPLE  table=statistics  type=ALL  possible_keys=null  key=TABLE_SCHEMA,TABLE_NAME  key_len=null  ref=null  Extra=Using where; Open_frm_only; Scanned 0 databases
```

9. `SELECT COUNT(*) AS count FROM information_schema.statistics WHERE table_schema = DATABASE() AND table_name = '`

```
id=1  select_type=SIMPLE  table=statistics  type=ALL  possible_keys=null  key=TABLE_SCHEMA,TABLE_NAME  key_len=null  ref=null  Extra=Using where; Open_frm_only; Scanned 0 databases
```

10. `SELECT COUNT(*) AS count FROM information_schema.statistics WHERE table_schema = DATABASE() AND table_name = '`

```
id=1  select_type=SIMPLE  table=statistics  type=ALL  possible_keys=null  key=TABLE_SCHEMA,TABLE_NAME  key_len=null  ref=null  Extra=Using where; Open_frm_only; Scanned 0 databases
```

11. `SELECT DISTINCT type_name FROM queuert_job`

```
id=1  select_type=SIMPLE  table=queuert_job  type=range  possible_keys=null  key=queuert_job_failing_idx  key_len=1022  ref=null  Extra=Using index for group-by
```

12. `SELECT COUNT(*) AS count FROM ( SELECT 1 FROM queuert_job WHERE type_name = ? AND chain_status = 'running' AND`

```
id=1  select_type=PRIMARY  table=<derived2>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=2  select_type=DERIVED  table=queuert_job  type=ref  possible_keys=queuert_job_idx,queuert_chain_idx,queuert_chain_running_idx,queuert_chain_completed_idx,queuert_chain_blocking_idx,queuert_job_failing_idx,queuert_job_status_idx,queuert_chain_due_idx  key=queuert_chain_due_idx  key_len=1050  ref=const,const,const  Extra=Using index condition; Using where
```

13. `UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN`

```
id=1  select_type=PRIMARY  table=j  type=range  possible_keys=queuert_job_idx,queuert_chain_idx,queuert_chain_running_idx,queuert_chain_completed_idx,queuert_chain_blocking_idx,queuert_job_failing_idx,queuert_job_status_idx,queuert_chain_due_idx  key=queuert_chain_due_idx  key_len=1050  ref=null  Extra=Using where; Using filesort
id=2  select_type=DEPENDENT SUBQUERY  table=jb  type=ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=bench_100_writers.j.id  Extra=
```

14. `UPDATE queuert_migration_lock SET locked_until = UTC_TIMESTAMP(6) + INTERVAL ROUND(? * 1000) MICROSECOND WHERE`

```
id=1  select_type=SIMPLE  table=queuert_migration_lock  type=range  possible_keys=PRIMARY  key=PRIMARY  key_len=4  ref=null  Extra=Using where
```

15. `INSERT IGNORE INTO queuert_migration (name) VALUES (?)`

```
id=1  select_type=INSERT  table=queuert_migration  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=null
```

16. `DELETE FROM queuert_migration_lock WHERE id = 1 AND locked_by = ?`

```
id=1  select_type=SIMPLE  table=queuert_migration_lock  type=range  possible_keys=PRIMARY  key=PRIMARY  key_len=4  ref=null  Extra=Using where
```

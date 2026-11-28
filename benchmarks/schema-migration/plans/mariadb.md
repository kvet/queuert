# Schema migration 002_schema_v2 plans on MariaDB

Plans of every statement 002_schema_v2 runs, per run, in the order each first runs, planned in its transaction just before it runs, without cost and row estimates, and with IDs and timestamps replaced by placeholders. Rerun `pnpm start:mariadb` after a migration change and review the diff.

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

8. `SELECT COUNT(*) AS count FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'que`

```
id=1  select_type=SIMPLE  table=columns  type=ALL  possible_keys=null  key=TABLE_SCHEMA,TABLE_NAME  key_len=null  ref=null  Extra=Using where; Open_frm_only; Scanned 0 databases
```

9. `SELECT COUNT(*) AS count FROM information_schema.statistics WHERE table_schema = DATABASE() AND table_name = '`

```
id=1  select_type=SIMPLE  table=statistics  type=ALL  possible_keys=null  key=TABLE_SCHEMA,TABLE_NAME  key_len=null  ref=null  Extra=Using where; Open_frm_only; Scanned 0 databases
```

10. `SELECT COUNT(*) AS count FROM information_schema.statistics WHERE table_schema = DATABASE() AND table_name = '`

```
id=1  select_type=SIMPLE  table=statistics  type=ALL  possible_keys=null  key=TABLE_SCHEMA,TABLE_NAME  key_len=null  ref=null  Extra=Using where; Open_frm_only; Scanned 0 databases
```

11. `UPDATE queuert_job h SET h.blocking = TRUE WHERE h.chain_index = 0 AND h.blocking = FALSE AND h.id IN (SELECT `

```
id=1  select_type=PRIMARY  table=jb  type=index  possible_keys=queuert_job_blocker_chain_idx  key=queuert_job_blocker_chain_idx  key_len=36  ref=null  Extra=Using index; LooseScan
id=1  select_type=PRIMARY  table=h  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=bench_1_idle.jb.blocked_by_chain_id  Extra=Using where
```

12. `UPDATE queuert_job j LEFT JOIN ( SELECT jb.job_id, COUNT(*) AS remaining FROM queuert_job_blocker jb LEFT JOIN`

```
id=1  select_type=PRIMARY  table=j  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Using where
id=1  select_type=PRIMARY  table=<derived2>  type=ref  possible_keys=key0  key=key0  key_len=37  ref=bench_1_idle.j.id  Extra=
id=2  select_type=DERIVED  table=jb  type=index  possible_keys=PRIMARY  key=PRIMARY  key_len=76  ref=null  Extra=
id=2  select_type=DERIVED  table=h  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=bench_1_idle.jb.blocked_by_chain_id  Extra=Using where
```

13. `UPDATE queuert_job j SET j.status = 'pending', j.scheduled_at = GREATEST(j.scheduled_at, UTC_TIMESTAMP(6)) WHE`

```
id=1  select_type=SIMPLE  table=j  type=index  possible_keys=null  key=PRIMARY  key_len=36  ref=null  Extra=Using where
```

14. `UPDATE queuert_job j SET j.status = 'pending', j.scheduled_at = GREATEST(j.scheduled_at, UTC_TIMESTAMP(6)), j.`

```
id=1  select_type=PRIMARY  table=j  type=index  possible_keys=null  key=PRIMARY  key_len=36  ref=null  Extra=Using where
id=2  select_type=DEPENDENT SUBQUERY  table=w  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=bench_1_idle.j.attempt_by  Extra=
```

15. `SELECT COUNT(*) AS count FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'que`

```
id=1  select_type=SIMPLE  table=columns  type=ALL  possible_keys=null  key=TABLE_SCHEMA,TABLE_NAME  key_len=null  ref=null  Extra=Using where; Open_frm_only; Scanned 0 databases
```

16. `SELECT COUNT(*) AS count FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'que`

```
id=1  select_type=SIMPLE  table=columns  type=ALL  possible_keys=null  key=TABLE_SCHEMA,TABLE_NAME  key_len=null  ref=null  Extra=Using where; Open_frm_only; Scanned 0 databases
```

17. `UPDATE queuert_job SET last_attempt_error_text = JSON_UNQUOTE(last_attempt_error), consecutive_failures = 1 WH`

```
id=1  select_type=SIMPLE  table=queuert_job  type=index  possible_keys=null  key=PRIMARY  key_len=36  ref=null  Extra=Using where
```

18. `INSERT IGNORE INTO queuert_migration (name) VALUES (?)`

```
id=1  select_type=INSERT  table=queuert_migration  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=null
```

19. `DELETE FROM queuert_migration_lock WHERE id = 1 AND locked_by = ?`

```
id=1  select_type=SIMPLE  table=queuert_migration_lock  type=range  possible_keys=PRIMARY  key=PRIMARY  key_len=4  ref=null  Extra=Using where
```

## Scale 1, schema v1 writers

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

8. `SELECT COUNT(*) AS count FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'que`

```
id=1  select_type=SIMPLE  table=columns  type=ALL  possible_keys=null  key=TABLE_SCHEMA,TABLE_NAME  key_len=null  ref=null  Extra=Using where; Open_frm_only; Scanned 0 databases
```

9. `SELECT COUNT(*) AS count FROM information_schema.statistics WHERE table_schema = DATABASE() AND table_name = '`

```
id=1  select_type=SIMPLE  table=statistics  type=ALL  possible_keys=null  key=TABLE_SCHEMA,TABLE_NAME  key_len=null  ref=null  Extra=Using where; Open_frm_only; Scanned 0 databases
```

10. `SELECT COUNT(*) AS count FROM information_schema.statistics WHERE table_schema = DATABASE() AND table_name = '`

```
id=1  select_type=SIMPLE  table=statistics  type=ALL  possible_keys=null  key=TABLE_SCHEMA,TABLE_NAME  key_len=null  ref=null  Extra=Using where; Open_frm_only; Scanned 0 databases
```

11. `UPDATE queuert_job h SET h.blocking = TRUE WHERE h.chain_index = 0 AND h.blocking = FALSE AND h.id IN (SELECT `

```
id=1  select_type=PRIMARY  table=jb  type=index  possible_keys=queuert_job_blocker_chain_idx  key=queuert_job_blocker_chain_idx  key_len=36  ref=null  Extra=Using index; LooseScan
id=1  select_type=PRIMARY  table=h  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=bench_1_writers.jb.blocked_by_chain_id  Extra=Using where
```

12. `UPDATE queuert_job j LEFT JOIN ( SELECT jb.job_id, COUNT(*) AS remaining FROM queuert_job_blocker jb LEFT JOIN`

```
id=1  select_type=PRIMARY  table=j  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Using where
id=1  select_type=PRIMARY  table=<derived2>  type=ref  possible_keys=key0  key=key0  key_len=37  ref=bench_1_writers.j.id  Extra=
id=2  select_type=DERIVED  table=jb  type=index  possible_keys=PRIMARY  key=PRIMARY  key_len=76  ref=null  Extra=
id=2  select_type=DERIVED  table=h  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=bench_1_writers.jb.blocked_by_chain_id  Extra=Using where
```

13. `UPDATE queuert_job j SET j.status = 'pending', j.scheduled_at = GREATEST(j.scheduled_at, UTC_TIMESTAMP(6)) WHE`

```
id=1  select_type=SIMPLE  table=j  type=index  possible_keys=null  key=PRIMARY  key_len=36  ref=null  Extra=Using where
```

14. `UPDATE queuert_job j SET j.status = 'pending', j.scheduled_at = GREATEST(j.scheduled_at, UTC_TIMESTAMP(6)), j.`

```
id=1  select_type=PRIMARY  table=j  type=index  possible_keys=null  key=PRIMARY  key_len=36  ref=null  Extra=Using where
id=2  select_type=DEPENDENT SUBQUERY  table=w  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=bench_1_writers.j.attempt_by  Extra=
```

15. `SELECT COUNT(*) AS count FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'que`

```
id=1  select_type=SIMPLE  table=columns  type=ALL  possible_keys=null  key=TABLE_SCHEMA,TABLE_NAME  key_len=null  ref=null  Extra=Using where; Open_frm_only; Scanned 0 databases
```

16. `SELECT COUNT(*) AS count FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'que`

```
id=1  select_type=SIMPLE  table=columns  type=ALL  possible_keys=null  key=TABLE_SCHEMA,TABLE_NAME  key_len=null  ref=null  Extra=Using where; Open_frm_only; Scanned 0 databases
```

17. `UPDATE queuert_job SET last_attempt_error_text = JSON_UNQUOTE(last_attempt_error), consecutive_failures = 1 WH`

```
id=1  select_type=SIMPLE  table=queuert_job  type=index  possible_keys=null  key=PRIMARY  key_len=36  ref=null  Extra=Using where
```

18. `INSERT IGNORE INTO queuert_migration (name) VALUES (?)`

```
id=1  select_type=INSERT  table=queuert_migration  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=null
```

19. `DELETE FROM queuert_migration_lock WHERE id = 1 AND locked_by = ?`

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

8. `SELECT COUNT(*) AS count FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'que`

```
id=1  select_type=SIMPLE  table=columns  type=ALL  possible_keys=null  key=TABLE_SCHEMA,TABLE_NAME  key_len=null  ref=null  Extra=Using where; Open_frm_only; Scanned 0 databases
```

9. `SELECT COUNT(*) AS count FROM information_schema.statistics WHERE table_schema = DATABASE() AND table_name = '`

```
id=1  select_type=SIMPLE  table=statistics  type=ALL  possible_keys=null  key=TABLE_SCHEMA,TABLE_NAME  key_len=null  ref=null  Extra=Using where; Open_frm_only; Scanned 0 databases
```

10. `SELECT COUNT(*) AS count FROM information_schema.statistics WHERE table_schema = DATABASE() AND table_name = '`

```
id=1  select_type=SIMPLE  table=statistics  type=ALL  possible_keys=null  key=TABLE_SCHEMA,TABLE_NAME  key_len=null  ref=null  Extra=Using where; Open_frm_only; Scanned 0 databases
```

11. `UPDATE queuert_job h SET h.blocking = TRUE WHERE h.chain_index = 0 AND h.blocking = FALSE AND h.id IN (SELECT `

```
id=1  select_type=PRIMARY  table=h  type=ALL  possible_keys=PRIMARY  key=null  key_len=null  ref=null  Extra=Using where
id=1  select_type=PRIMARY  table=<subquery2>  type=eq_ref  possible_keys=distinct_key  key=distinct_key  key_len=36  ref=func  Extra=
id=2  select_type=MATERIALIZED  table=jb  type=index  possible_keys=queuert_job_blocker_chain_idx  key=queuert_job_blocker_chain_idx  key_len=36  ref=null  Extra=Using index
```

12. `UPDATE queuert_job j LEFT JOIN ( SELECT jb.job_id, COUNT(*) AS remaining FROM queuert_job_blocker jb LEFT JOIN`

```
id=1  select_type=PRIMARY  table=j  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Using where
id=1  select_type=PRIMARY  table=<derived2>  type=ref  possible_keys=key0  key=key0  key_len=37  ref=bench_10_idle.j.id  Extra=
id=2  select_type=DERIVED  table=jb  type=index  possible_keys=PRIMARY  key=PRIMARY  key_len=76  ref=null  Extra=
id=2  select_type=DERIVED  table=h  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=bench_10_idle.jb.blocked_by_chain_id  Extra=Using where
```

13. `UPDATE queuert_job j SET j.status = 'pending', j.scheduled_at = GREATEST(j.scheduled_at, UTC_TIMESTAMP(6)) WHE`

```
id=1  select_type=SIMPLE  table=j  type=index  possible_keys=null  key=PRIMARY  key_len=36  ref=null  Extra=Using where
```

14. `UPDATE queuert_job j SET j.status = 'pending', j.scheduled_at = GREATEST(j.scheduled_at, UTC_TIMESTAMP(6)), j.`

```
id=1  select_type=PRIMARY  table=j  type=index  possible_keys=null  key=PRIMARY  key_len=36  ref=null  Extra=Using where
id=2  select_type=DEPENDENT SUBQUERY  table=w  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=bench_10_idle.j.attempt_by  Extra=
```

15. `SELECT COUNT(*) AS count FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'que`

```
id=1  select_type=SIMPLE  table=columns  type=ALL  possible_keys=null  key=TABLE_SCHEMA,TABLE_NAME  key_len=null  ref=null  Extra=Using where; Open_frm_only; Scanned 0 databases
```

16. `SELECT COUNT(*) AS count FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'que`

```
id=1  select_type=SIMPLE  table=columns  type=ALL  possible_keys=null  key=TABLE_SCHEMA,TABLE_NAME  key_len=null  ref=null  Extra=Using where; Open_frm_only; Scanned 0 databases
```

17. `UPDATE queuert_job SET last_attempt_error_text = JSON_UNQUOTE(last_attempt_error), consecutive_failures = 1 WH`

```
id=1  select_type=SIMPLE  table=queuert_job  type=index  possible_keys=null  key=PRIMARY  key_len=36  ref=null  Extra=Using where
```

18. `INSERT IGNORE INTO queuert_migration (name) VALUES (?)`

```
id=1  select_type=INSERT  table=queuert_migration  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=null
```

19. `DELETE FROM queuert_migration_lock WHERE id = 1 AND locked_by = ?`

```
id=1  select_type=SIMPLE  table=queuert_migration_lock  type=range  possible_keys=PRIMARY  key=PRIMARY  key_len=4  ref=null  Extra=Using where
```

## Scale 10, schema v1 writers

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

8. `SELECT COUNT(*) AS count FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'que`

```
id=1  select_type=SIMPLE  table=columns  type=ALL  possible_keys=null  key=TABLE_SCHEMA,TABLE_NAME  key_len=null  ref=null  Extra=Using where; Open_frm_only; Scanned 0 databases
```

9. `SELECT COUNT(*) AS count FROM information_schema.statistics WHERE table_schema = DATABASE() AND table_name = '`

```
id=1  select_type=SIMPLE  table=statistics  type=ALL  possible_keys=null  key=TABLE_SCHEMA,TABLE_NAME  key_len=null  ref=null  Extra=Using where; Open_frm_only; Scanned 0 databases
```

10. `SELECT COUNT(*) AS count FROM information_schema.statistics WHERE table_schema = DATABASE() AND table_name = '`

```
id=1  select_type=SIMPLE  table=statistics  type=ALL  possible_keys=null  key=TABLE_SCHEMA,TABLE_NAME  key_len=null  ref=null  Extra=Using where; Open_frm_only; Scanned 0 databases
```

11. `UPDATE queuert_job h SET h.blocking = TRUE WHERE h.chain_index = 0 AND h.blocking = FALSE AND h.id IN (SELECT `

```
id=1  select_type=PRIMARY  table=h  type=ALL  possible_keys=PRIMARY  key=null  key_len=null  ref=null  Extra=Using where
id=1  select_type=PRIMARY  table=<subquery2>  type=eq_ref  possible_keys=distinct_key  key=distinct_key  key_len=36  ref=func  Extra=
id=2  select_type=MATERIALIZED  table=jb  type=index  possible_keys=queuert_job_blocker_chain_idx  key=queuert_job_blocker_chain_idx  key_len=36  ref=null  Extra=Using index
```

12. `UPDATE queuert_job j LEFT JOIN ( SELECT jb.job_id, COUNT(*) AS remaining FROM queuert_job_blocker jb LEFT JOIN`

```
id=1  select_type=PRIMARY  table=j  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Using where
id=1  select_type=PRIMARY  table=<derived2>  type=ref  possible_keys=key0  key=key0  key_len=37  ref=bench_10_writers.j.id  Extra=
id=2  select_type=DERIVED  table=jb  type=index  possible_keys=PRIMARY  key=PRIMARY  key_len=76  ref=null  Extra=
id=2  select_type=DERIVED  table=h  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=bench_10_writers.jb.blocked_by_chain_id  Extra=Using where
```

13. `UPDATE queuert_job j SET j.status = 'pending', j.scheduled_at = GREATEST(j.scheduled_at, UTC_TIMESTAMP(6)) WHE`

```
id=1  select_type=SIMPLE  table=j  type=index  possible_keys=null  key=PRIMARY  key_len=36  ref=null  Extra=Using where
```

14. `UPDATE queuert_job j SET j.status = 'pending', j.scheduled_at = GREATEST(j.scheduled_at, UTC_TIMESTAMP(6)), j.`

```
id=1  select_type=PRIMARY  table=j  type=index  possible_keys=null  key=PRIMARY  key_len=36  ref=null  Extra=Using where
id=2  select_type=DEPENDENT SUBQUERY  table=w  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=bench_10_writers.j.attempt_by  Extra=
```

15. `SELECT COUNT(*) AS count FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'que`

```
id=1  select_type=SIMPLE  table=columns  type=ALL  possible_keys=null  key=TABLE_SCHEMA,TABLE_NAME  key_len=null  ref=null  Extra=Using where; Open_frm_only; Scanned 0 databases
```

16. `SELECT COUNT(*) AS count FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'que`

```
id=1  select_type=SIMPLE  table=columns  type=ALL  possible_keys=null  key=TABLE_SCHEMA,TABLE_NAME  key_len=null  ref=null  Extra=Using where; Open_frm_only; Scanned 0 databases
```

17. `UPDATE queuert_job SET last_attempt_error_text = JSON_UNQUOTE(last_attempt_error), consecutive_failures = 1 WH`

```
id=1  select_type=SIMPLE  table=queuert_job  type=index  possible_keys=null  key=PRIMARY  key_len=36  ref=null  Extra=Using where
```

18. `INSERT IGNORE INTO queuert_migration (name) VALUES (?)`

```
id=1  select_type=INSERT  table=queuert_migration  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=null
```

19. `DELETE FROM queuert_migration_lock WHERE id = 1 AND locked_by = ?`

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

8. `SELECT COUNT(*) AS count FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'que`

```
id=1  select_type=SIMPLE  table=columns  type=ALL  possible_keys=null  key=TABLE_SCHEMA,TABLE_NAME  key_len=null  ref=null  Extra=Using where; Open_frm_only; Scanned 0 databases
```

9. `SELECT COUNT(*) AS count FROM information_schema.statistics WHERE table_schema = DATABASE() AND table_name = '`

```
id=1  select_type=SIMPLE  table=statistics  type=ALL  possible_keys=null  key=TABLE_SCHEMA,TABLE_NAME  key_len=null  ref=null  Extra=Using where; Open_frm_only; Scanned 0 databases
```

10. `SELECT COUNT(*) AS count FROM information_schema.statistics WHERE table_schema = DATABASE() AND table_name = '`

```
id=1  select_type=SIMPLE  table=statistics  type=ALL  possible_keys=null  key=TABLE_SCHEMA,TABLE_NAME  key_len=null  ref=null  Extra=Using where; Open_frm_only; Scanned 0 databases
```

11. `UPDATE queuert_job h SET h.blocking = TRUE WHERE h.chain_index = 0 AND h.blocking = FALSE AND h.id IN (SELECT `

```
id=1  select_type=PRIMARY  table=jb  type=index  possible_keys=queuert_job_blocker_chain_idx  key=queuert_job_blocker_chain_idx  key_len=36  ref=null  Extra=Using index; LooseScan
id=1  select_type=PRIMARY  table=h  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=bench_100_idle.jb.blocked_by_chain_id  Extra=Using where
```

12. `UPDATE queuert_job j LEFT JOIN ( SELECT jb.job_id, COUNT(*) AS remaining FROM queuert_job_blocker jb LEFT JOIN`

```
id=1  select_type=PRIMARY  table=j  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Using where
id=1  select_type=PRIMARY  table=<derived2>  type=ref  possible_keys=key0  key=key0  key_len=37  ref=bench_100_idle.j.id  Extra=
id=2  select_type=DERIVED  table=jb  type=index  possible_keys=PRIMARY  key=PRIMARY  key_len=76  ref=null  Extra=
id=2  select_type=DERIVED  table=h  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=bench_100_idle.jb.blocked_by_chain_id  Extra=Using where
```

13. `UPDATE queuert_job j SET j.status = 'pending', j.scheduled_at = GREATEST(j.scheduled_at, UTC_TIMESTAMP(6)) WHE`

```
id=1  select_type=SIMPLE  table=j  type=index  possible_keys=null  key=PRIMARY  key_len=36  ref=null  Extra=Using where
```

14. `UPDATE queuert_job j SET j.status = 'pending', j.scheduled_at = GREATEST(j.scheduled_at, UTC_TIMESTAMP(6)), j.`

```
id=1  select_type=PRIMARY  table=j  type=index  possible_keys=null  key=PRIMARY  key_len=36  ref=null  Extra=Using where
id=2  select_type=DEPENDENT SUBQUERY  table=w  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=bench_100_idle.j.attempt_by  Extra=
```

15. `SELECT COUNT(*) AS count FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'que`

```
id=1  select_type=SIMPLE  table=columns  type=ALL  possible_keys=null  key=TABLE_SCHEMA,TABLE_NAME  key_len=null  ref=null  Extra=Using where; Open_frm_only; Scanned 0 databases
```

16. `SELECT COUNT(*) AS count FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'que`

```
id=1  select_type=SIMPLE  table=columns  type=ALL  possible_keys=null  key=TABLE_SCHEMA,TABLE_NAME  key_len=null  ref=null  Extra=Using where; Open_frm_only; Scanned 0 databases
```

17. `UPDATE queuert_job SET last_attempt_error_text = JSON_UNQUOTE(last_attempt_error), consecutive_failures = 1 WH`

```
id=1  select_type=SIMPLE  table=queuert_job  type=index  possible_keys=null  key=PRIMARY  key_len=36  ref=null  Extra=Using where
```

18. `INSERT IGNORE INTO queuert_migration (name) VALUES (?)`

```
id=1  select_type=INSERT  table=queuert_migration  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=null
```

19. `DELETE FROM queuert_migration_lock WHERE id = 1 AND locked_by = ?`

```
id=1  select_type=SIMPLE  table=queuert_migration_lock  type=range  possible_keys=PRIMARY  key=PRIMARY  key_len=4  ref=null  Extra=Using where
```

## Scale 100, schema v1 writers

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

8. `SELECT COUNT(*) AS count FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'que`

```
id=1  select_type=SIMPLE  table=columns  type=ALL  possible_keys=null  key=TABLE_SCHEMA,TABLE_NAME  key_len=null  ref=null  Extra=Using where; Open_frm_only; Scanned 0 databases
```

9. `SELECT COUNT(*) AS count FROM information_schema.statistics WHERE table_schema = DATABASE() AND table_name = '`

```
id=1  select_type=SIMPLE  table=statistics  type=ALL  possible_keys=null  key=TABLE_SCHEMA,TABLE_NAME  key_len=null  ref=null  Extra=Using where; Open_frm_only; Scanned 0 databases
```

10. `SELECT COUNT(*) AS count FROM information_schema.statistics WHERE table_schema = DATABASE() AND table_name = '`

```
id=1  select_type=SIMPLE  table=statistics  type=ALL  possible_keys=null  key=TABLE_SCHEMA,TABLE_NAME  key_len=null  ref=null  Extra=Using where; Open_frm_only; Scanned 0 databases
```

11. `UPDATE queuert_job h SET h.blocking = TRUE WHERE h.chain_index = 0 AND h.blocking = FALSE AND h.id IN (SELECT `

```
id=1  select_type=PRIMARY  table=jb  type=index  possible_keys=queuert_job_blocker_chain_idx  key=queuert_job_blocker_chain_idx  key_len=36  ref=null  Extra=Using index; LooseScan
id=1  select_type=PRIMARY  table=h  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=bench_100_writers.jb.blocked_by_chain_id  Extra=Using where
```

12. `UPDATE queuert_job j LEFT JOIN ( SELECT jb.job_id, COUNT(*) AS remaining FROM queuert_job_blocker jb LEFT JOIN`

```
id=1  select_type=PRIMARY  table=j  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Using where
id=1  select_type=PRIMARY  table=<derived2>  type=ref  possible_keys=key0  key=key0  key_len=37  ref=bench_100_writers.j.id  Extra=
id=2  select_type=DERIVED  table=jb  type=index  possible_keys=PRIMARY  key=PRIMARY  key_len=76  ref=null  Extra=
id=2  select_type=DERIVED  table=h  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=bench_100_writers.jb.blocked_by_chain_id  Extra=Using where
```

13. `UPDATE queuert_job j SET j.status = 'pending', j.scheduled_at = GREATEST(j.scheduled_at, UTC_TIMESTAMP(6)) WHE`

```
id=1  select_type=SIMPLE  table=j  type=index  possible_keys=null  key=PRIMARY  key_len=36  ref=null  Extra=Using where
```

14. `UPDATE queuert_job j SET j.status = 'pending', j.scheduled_at = GREATEST(j.scheduled_at, UTC_TIMESTAMP(6)), j.`

```
id=1  select_type=PRIMARY  table=j  type=index  possible_keys=null  key=PRIMARY  key_len=36  ref=null  Extra=Using where
id=2  select_type=DEPENDENT SUBQUERY  table=w  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=bench_100_writers.j.attempt_by  Extra=
```

15. `SELECT COUNT(*) AS count FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'que`

```
id=1  select_type=SIMPLE  table=columns  type=ALL  possible_keys=null  key=TABLE_SCHEMA,TABLE_NAME  key_len=null  ref=null  Extra=Using where; Open_frm_only; Scanned 0 databases
```

16. `SELECT COUNT(*) AS count FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'que`

```
id=1  select_type=SIMPLE  table=columns  type=ALL  possible_keys=null  key=TABLE_SCHEMA,TABLE_NAME  key_len=null  ref=null  Extra=Using where; Open_frm_only; Scanned 0 databases
```

17. `UPDATE queuert_job SET last_attempt_error_text = JSON_UNQUOTE(last_attempt_error), consecutive_failures = 1 WH`

```
id=1  select_type=SIMPLE  table=queuert_job  type=index  possible_keys=null  key=PRIMARY  key_len=36  ref=null  Extra=Using where
```

18. `INSERT IGNORE INTO queuert_migration (name) VALUES (?)`

```
id=1  select_type=INSERT  table=queuert_migration  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=null
```

19. `DELETE FROM queuert_migration_lock WHERE id = 1 AND locked_by = ?`

```
id=1  select_type=SIMPLE  table=queuert_migration_lock  type=range  possible_keys=PRIMARY  key=PRIMARY  key_len=4  ref=null  Extra=Using where
```

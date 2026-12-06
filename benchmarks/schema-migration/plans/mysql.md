# Schema migration 003_schema_v3 plans on MySQL

Plans of every statement the migration to 003_schema_v3 runs, per run, in the order each first runs, planned in its transaction just before it runs, without cost and row estimates, and with IDs and timestamps replaced by placeholders. Rerun `pnpm start:mysql` after a migration change and review the diff.

## Scale 1

1. `INSERT INTO queuert_migration_lock (id, locked_by, locked_until) VALUES (1, ?, UTC_TIMESTAMP(6) + INTERVAL ROU`

```
-> Insert into queuert_migration_lock
    -> Rows fetched before execution
```

2. `SELECT locked_by FROM queuert_migration_lock WHERE id = 1`

```
-> Rows fetched before execution
```

3. `INSERT INTO queuert_migration_lock (id, locked_by, locked_until) VALUES (2, '', UTC_TIMESTAMP(6)) ON DUPLICATE`

```
-> Insert into queuert_migration_lock
    -> Rows fetched before execution
```

4. `SELECT name FROM queuert_migration ORDER BY name`

```
-> Covering index scan on queuert_migration using PRIMARY
```

5. `SELECT COUNT(*) AS count FROM information_schema.tables WHERE table_schema = DATABASE() AND table_name = 'queu`

```
-> Aggregate: count(0)
    -> Nested loop left join
        -> Nested loop left join
            -> Nested loop left join
                -> Nested loop inner join
                    -> Nested loop inner join
                        -> Covering index scan on cat using name
                        -> Single-row covering index lookup on sch using catalog_id (catalog_id = cat.id, name = database())
                    -> Filter: ((0 <> can_access_table(sch.`name`,tbl.`name`)) and (0 <> is_visible_dd_object(tbl.hidden)))
                        -> Single-row index lookup on tbl using schema_id (schema_id = sch.id, name = 'queuert_schema_fence_v3')
                -> Single-row covering index lookup on col using PRIMARY (id = tbl.collation_id)
            -> Single-row covering index lookup on ts using PRIMARY (id = tbl.tablespace_id)
        -> Constant row from stat
```

6. `SELECT COUNT(*) AS count FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'que`

```
-> Aggregate: count(0)
    -> Nested loop inner join
        -> Nested loop inner join
            -> Nested loop inner join
                -> Nested loop inner join
                    -> Nested loop inner join
                        -> Covering index scan on cat using name
                        -> Single-row covering index lookup on sch using catalog_id (catalog_id = cat.id, name = database())
                    -> Filter: (0 <> internal_get_view_warning_or_error(sch.`name`,tbl.`name`,tbl.`type`,tbl.`options`))
                        -> Single-row index lookup on tbl using schema_id (schema_id = sch.id, name = 'queuert_job')
                -> Filter: (((col.`name` collate utf8mb3_tolower_ci) = 'priority') and (0 <> can_access_column(sch.`name`,tbl.`name`,col.`name`)) and (0 <> is_visible_dd_object(tbl.hidden,(col.hidden not in ('Visible','User')),col.`options`)) and (col.collation_id is not null))
                    -> Single-row index lookup on col using table_id (table_id = tbl.id, name = 'priority')
            -> Single-row index lookup on coll using PRIMARY (id = col.collation_id)
        -> Single-row covering index lookup on cs using PRIMARY (id = coll.character_set_id)
```

7. `SELECT COUNT(*) AS count FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'que`

```
-> Aggregate: count(0)
    -> Nested loop inner join
        -> Nested loop inner join
            -> Nested loop inner join
                -> Nested loop inner join
                    -> Nested loop inner join
                        -> Covering index scan on cat using name
                        -> Single-row covering index lookup on sch using catalog_id (catalog_id = cat.id, name = database())
                    -> Filter: (0 <> internal_get_view_warning_or_error(sch.`name`,tbl.`name`,tbl.`type`,tbl.`options`))
                        -> Single-row index lookup on tbl using schema_id (schema_id = sch.id, name = 'queuert_job')
                -> Filter: (((col.`name` collate utf8mb3_tolower_ci) = 'chain_due_since') and (0 <> can_access_column(sch.`name`,tbl.`name`,col.`name`)) and (0 <> is_visible_dd_object(tbl.hidden,(col.hidden not in ('Visible','User')),col.`options`)) and (col.collation_id is not null))
                    -> Single-row index lookup on col using table_id (table_id = tbl.id, name = 'chain_due_since')
            -> Single-row index lookup on coll using PRIMARY (id = col.collation_id)
        -> Single-row covering index lookup on cs using PRIMARY (id = coll.character_set_id)
```

8. `SELECT COUNT(*) AS count FROM information_schema.statistics WHERE table_schema = DATABASE() AND table_name = '`

```
-> Aggregate: count(0)
    -> Nested loop left join
        -> Nested loop inner join
            -> Nested loop inner join
                -> Nested loop inner join
                    -> Nested loop inner join
                        -> Nested loop inner join
                            -> Nested loop inner join
                                -> Covering index scan on cat using name
                                -> Single-row covering index lookup on sch using catalog_id (catalog_id = cat.id, name = database())
                            -> Filter: ((0 <> can_access_table(sch.`name`,tbl.`name`)) and (tbl.collation_id is not null))
                                -> Single-row index lookup on tbl using schema_id (schema_id = sch.id, name = 'queuert_job')
                        -> Single-row covering index lookup on coll using PRIMARY (id = tbl.collation_id)
                    -> Filter: ((idx.`name` collate utf8mb3_tolower_ci) in ('queuert_job_status_v3_idx','queuert_job_status_idx'))
                        -> Index lookup on idx using table_id (table_id = tbl.id)
                -> Filter: (0 <> is_visible_dd_object(tbl.hidden,((0 <> idx.hidden) or (0 <> icu.hidden)),idx.`options`))
                    -> Covering index lookup on icu using index_id_2 (index_id = idx.id)
            -> Filter: (if((col.hidden = 'SQL'),NULL,(col.`name` collate utf8mb3_tolower_ci)) = 'priority')
                -> Single-row index lookup on col using PRIMARY (id = icu.column_id)
        -> Filter: ((idx.`name` = stat.index_name) and (col.`name` = stat.`column_name`))
            -> Single-row covering index lookup on stat using schema_name (schema_name = database(), table_name = 'queuert_job', index_name = idx.`name`, column_name = col.`name`)
```

9. `SELECT COUNT(*) AS count FROM information_schema.statistics WHERE table_schema = DATABASE() AND table_name = '`

```
-> Aggregate: count(0)
    -> Nested loop left join
        -> Nested loop inner join
            -> Nested loop inner join
                -> Nested loop inner join
                    -> Nested loop inner join
                        -> Nested loop inner join
                            -> Nested loop inner join
                                -> Covering index scan on cat using name
                                -> Single-row covering index lookup on sch using catalog_id (catalog_id = cat.id, name = database())
                            -> Filter: ((0 <> can_access_table(sch.`name`,tbl.`name`)) and (tbl.collation_id is not null))
                                -> Single-row index lookup on tbl using schema_id (schema_id = sch.id, name = 'queuert_job')
                        -> Single-row covering index lookup on coll using PRIMARY (id = tbl.collation_id)
                    -> Filter: ((idx.`name` collate utf8mb3_tolower_ci) = 'queuert_chain_due_idx')
                        -> Single-row index lookup on idx using table_id (table_id = tbl.id, name = 'queuert_chain_due_idx')
                -> Filter: (0 <> is_visible_dd_object(tbl.hidden,((0 <> idx.hidden) or (0 <> icu.hidden)),idx.`options`))
                    -> Covering index lookup on icu using index_id_2 (index_id = idx.id)
            -> Single-row index lookup on col using PRIMARY (id = icu.column_id)
        -> Filter: ((idx.`name` = stat.index_name) and (col.`name` = stat.`column_name`))
            -> Single-row covering index lookup on stat using schema_name (schema_name = database(), table_name = 'queuert_job', index_name = idx.`name`, column_name = col.`name`)
```

10. `SELECT COUNT(*) AS count FROM information_schema.statistics WHERE table_schema = DATABASE() AND table_name = '`

```
-> Aggregate: count(0)
    -> Nested loop left join
        -> Nested loop inner join
            -> Nested loop inner join
                -> Nested loop inner join
                    -> Nested loop inner join
                        -> Nested loop inner join
                            -> Nested loop inner join
                                -> Covering index scan on cat using name
                                -> Single-row covering index lookup on sch using catalog_id (catalog_id = cat.id, name = database())
                            -> Filter: ((0 <> can_access_table(sch.`name`,tbl.`name`)) and (tbl.collation_id is not null))
                                -> Single-row index lookup on tbl using schema_id (schema_id = sch.id, name = 'queuert_job')
                        -> Single-row covering index lookup on coll using PRIMARY (id = tbl.collation_id)
                    -> Filter: ((idx.`name` collate utf8mb3_tolower_ci) = 'queuert_job_status_v3_idx')
                        -> Single-row index lookup on idx using table_id (table_id = tbl.id, name = 'queuert_job_status_v3_idx')
                -> Filter: (0 <> is_visible_dd_object(tbl.hidden,((0 <> idx.hidden) or (0 <> icu.hidden)),idx.`options`))
                    -> Covering index lookup on icu using index_id_2 (index_id = idx.id)
            -> Single-row index lookup on col using PRIMARY (id = icu.column_id)
        -> Filter: ((idx.`name` = stat.index_name) and (col.`name` = stat.`column_name`))
            -> Single-row covering index lookup on stat using schema_name (schema_name = database(), table_name = 'queuert_job', index_name = idx.`name`, column_name = col.`name`)
```

11. `SELECT DISTINCT type_name FROM queuert_job`

```
-> Covering index skip scan for deduplication on queuert_job using queuert_job_idx
```

12. `SELECT COUNT(*) AS count FROM ( SELECT 1 FROM queuert_job WHERE type_name = ? AND chain_status = 'running' AND`

```
-> Aggregate: count(0)
    -> Rows fetched before execution
```

13. `UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN`

```
-> <not executable by iterator executor>
```

14. `INSERT IGNORE INTO queuert_migration (name) VALUES (?)`

```
-> Insert into queuert_migration
    -> Rows fetched before execution
```

15. `DELETE FROM queuert_migration_lock WHERE id = 1 AND locked_by = ?`

```
-> <not executable by iterator executor>
```

## Scale 1, 0.19 writers

1. `INSERT INTO queuert_migration_lock (id, locked_by, locked_until) VALUES (1, ?, UTC_TIMESTAMP(6) + INTERVAL ROU`

```
-> Insert into queuert_migration_lock
    -> Rows fetched before execution
```

2. `SELECT locked_by FROM queuert_migration_lock WHERE id = 1`

```
-> Rows fetched before execution
```

3. `INSERT INTO queuert_migration_lock (id, locked_by, locked_until) VALUES (2, '', UTC_TIMESTAMP(6)) ON DUPLICATE`

```
-> Insert into queuert_migration_lock
    -> Rows fetched before execution
```

4. `SELECT name FROM queuert_migration ORDER BY name`

```
-> Covering index scan on queuert_migration using PRIMARY
```

5. `SELECT COUNT(*) AS count FROM information_schema.tables WHERE table_schema = DATABASE() AND table_name = 'queu`

```
-> Aggregate: count(0)
    -> Nested loop left join
        -> Nested loop left join
            -> Nested loop left join
                -> Nested loop inner join
                    -> Nested loop inner join
                        -> Covering index scan on cat using name
                        -> Single-row covering index lookup on sch using catalog_id (catalog_id = cat.id, name = database())
                    -> Filter: ((0 <> can_access_table(sch.`name`,tbl.`name`)) and (0 <> is_visible_dd_object(tbl.hidden)))
                        -> Single-row index lookup on tbl using schema_id (schema_id = sch.id, name = 'queuert_schema_fence_v3')
                -> Single-row covering index lookup on col using PRIMARY (id = tbl.collation_id)
            -> Single-row covering index lookup on ts using PRIMARY (id = tbl.tablespace_id)
        -> Constant row from stat
```

6. `SELECT COUNT(*) AS count FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'que`

```
-> Aggregate: count(0)
    -> Nested loop inner join
        -> Nested loop inner join
            -> Nested loop inner join
                -> Nested loop inner join
                    -> Nested loop inner join
                        -> Covering index scan on cat using name
                        -> Single-row covering index lookup on sch using catalog_id (catalog_id = cat.id, name = database())
                    -> Filter: (0 <> internal_get_view_warning_or_error(sch.`name`,tbl.`name`,tbl.`type`,tbl.`options`))
                        -> Single-row index lookup on tbl using schema_id (schema_id = sch.id, name = 'queuert_job')
                -> Filter: (((col.`name` collate utf8mb3_tolower_ci) = 'priority') and (0 <> can_access_column(sch.`name`,tbl.`name`,col.`name`)) and (0 <> is_visible_dd_object(tbl.hidden,(col.hidden not in ('Visible','User')),col.`options`)) and (col.collation_id is not null))
                    -> Single-row index lookup on col using table_id (table_id = tbl.id, name = 'priority')
            -> Single-row index lookup on coll using PRIMARY (id = col.collation_id)
        -> Single-row covering index lookup on cs using PRIMARY (id = coll.character_set_id)
```

7. `SELECT COUNT(*) AS count FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'que`

```
-> Aggregate: count(0)
    -> Nested loop inner join
        -> Nested loop inner join
            -> Nested loop inner join
                -> Nested loop inner join
                    -> Nested loop inner join
                        -> Covering index scan on cat using name
                        -> Single-row covering index lookup on sch using catalog_id (catalog_id = cat.id, name = database())
                    -> Filter: (0 <> internal_get_view_warning_or_error(sch.`name`,tbl.`name`,tbl.`type`,tbl.`options`))
                        -> Single-row index lookup on tbl using schema_id (schema_id = sch.id, name = 'queuert_job')
                -> Filter: (((col.`name` collate utf8mb3_tolower_ci) = 'chain_due_since') and (0 <> can_access_column(sch.`name`,tbl.`name`,col.`name`)) and (0 <> is_visible_dd_object(tbl.hidden,(col.hidden not in ('Visible','User')),col.`options`)) and (col.collation_id is not null))
                    -> Single-row index lookup on col using table_id (table_id = tbl.id, name = 'chain_due_since')
            -> Single-row index lookup on coll using PRIMARY (id = col.collation_id)
        -> Single-row covering index lookup on cs using PRIMARY (id = coll.character_set_id)
```

8. `SELECT COUNT(*) AS count FROM information_schema.statistics WHERE table_schema = DATABASE() AND table_name = '`

```
-> Aggregate: count(0)
    -> Nested loop left join
        -> Nested loop inner join
            -> Nested loop inner join
                -> Nested loop inner join
                    -> Nested loop inner join
                        -> Nested loop inner join
                            -> Nested loop inner join
                                -> Covering index scan on cat using name
                                -> Single-row covering index lookup on sch using catalog_id (catalog_id = cat.id, name = database())
                            -> Filter: ((0 <> can_access_table(sch.`name`,tbl.`name`)) and (tbl.collation_id is not null))
                                -> Single-row index lookup on tbl using schema_id (schema_id = sch.id, name = 'queuert_job')
                        -> Single-row covering index lookup on coll using PRIMARY (id = tbl.collation_id)
                    -> Filter: ((idx.`name` collate utf8mb3_tolower_ci) in ('queuert_job_status_v3_idx','queuert_job_status_idx'))
                        -> Index lookup on idx using table_id (table_id = tbl.id)
                -> Filter: (0 <> is_visible_dd_object(tbl.hidden,((0 <> idx.hidden) or (0 <> icu.hidden)),idx.`options`))
                    -> Covering index lookup on icu using index_id_2 (index_id = idx.id)
            -> Filter: (if((col.hidden = 'SQL'),NULL,(col.`name` collate utf8mb3_tolower_ci)) = 'priority')
                -> Single-row index lookup on col using PRIMARY (id = icu.column_id)
        -> Filter: ((idx.`name` = stat.index_name) and (col.`name` = stat.`column_name`))
            -> Single-row covering index lookup on stat using schema_name (schema_name = database(), table_name = 'queuert_job', index_name = idx.`name`, column_name = col.`name`)
```

9. `SELECT COUNT(*) AS count FROM information_schema.statistics WHERE table_schema = DATABASE() AND table_name = '`

```
-> Aggregate: count(0)
    -> Nested loop left join
        -> Nested loop inner join
            -> Nested loop inner join
                -> Nested loop inner join
                    -> Nested loop inner join
                        -> Nested loop inner join
                            -> Nested loop inner join
                                -> Covering index scan on cat using name
                                -> Single-row covering index lookup on sch using catalog_id (catalog_id = cat.id, name = database())
                            -> Filter: ((0 <> can_access_table(sch.`name`,tbl.`name`)) and (tbl.collation_id is not null))
                                -> Single-row index lookup on tbl using schema_id (schema_id = sch.id, name = 'queuert_job')
                        -> Single-row covering index lookup on coll using PRIMARY (id = tbl.collation_id)
                    -> Filter: ((idx.`name` collate utf8mb3_tolower_ci) = 'queuert_chain_due_idx')
                        -> Single-row index lookup on idx using table_id (table_id = tbl.id, name = 'queuert_chain_due_idx')
                -> Filter: (0 <> is_visible_dd_object(tbl.hidden,((0 <> idx.hidden) or (0 <> icu.hidden)),idx.`options`))
                    -> Index lookup on icu using index_id (index_id = idx.id)
            -> Single-row index lookup on col using PRIMARY (id = icu.column_id)
        -> Filter: ((idx.`name` = stat.index_name) and (col.`name` = stat.`column_name`))
            -> Single-row covering index lookup on stat using schema_name (schema_name = database(), table_name = 'queuert_job', index_name = idx.`name`, column_name = col.`name`)
```

10. `SELECT COUNT(*) AS count FROM information_schema.statistics WHERE table_schema = DATABASE() AND table_name = '`

```
-> Aggregate: count(0)
    -> Nested loop left join
        -> Nested loop inner join
            -> Nested loop inner join
                -> Nested loop inner join
                    -> Nested loop inner join
                        -> Nested loop inner join
                            -> Nested loop inner join
                                -> Covering index scan on cat using name
                                -> Single-row covering index lookup on sch using catalog_id (catalog_id = cat.id, name = database())
                            -> Filter: ((0 <> can_access_table(sch.`name`,tbl.`name`)) and (tbl.collation_id is not null))
                                -> Single-row index lookup on tbl using schema_id (schema_id = sch.id, name = 'queuert_job')
                        -> Single-row covering index lookup on coll using PRIMARY (id = tbl.collation_id)
                    -> Filter: ((idx.`name` collate utf8mb3_tolower_ci) = 'queuert_job_status_v3_idx')
                        -> Single-row index lookup on idx using table_id (table_id = tbl.id, name = 'queuert_job_status_v3_idx')
                -> Filter: (0 <> is_visible_dd_object(tbl.hidden,((0 <> idx.hidden) or (0 <> icu.hidden)),idx.`options`))
                    -> Index lookup on icu using index_id (index_id = idx.id)
            -> Single-row index lookup on col using PRIMARY (id = icu.column_id)
        -> Filter: ((idx.`name` = stat.index_name) and (col.`name` = stat.`column_name`))
            -> Single-row covering index lookup on stat using schema_name (schema_name = database(), table_name = 'queuert_job', index_name = idx.`name`, column_name = col.`name`)
```

11. `SELECT DISTINCT type_name FROM queuert_job`

```
-> Covering index skip scan for deduplication on queuert_job using queuert_job_failing_idx
```

12. `SELECT COUNT(*) AS count FROM ( SELECT 1 FROM queuert_job WHERE type_name = ? AND chain_status = 'running' AND`

```
-> Aggregate: count(0)
    -> Rows fetched before execution
```

13. `UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN`

```
-> <not executable by iterator executor>
```

14. `INSERT IGNORE INTO queuert_migration (name) VALUES (?)`

```
-> Insert into queuert_migration
    -> Rows fetched before execution
```

15. `DELETE FROM queuert_migration_lock WHERE id = 1 AND locked_by = ?`

```
-> <not executable by iterator executor>
```

## Scale 10

1. `INSERT INTO queuert_migration_lock (id, locked_by, locked_until) VALUES (1, ?, UTC_TIMESTAMP(6) + INTERVAL ROU`

```
-> Insert into queuert_migration_lock
    -> Rows fetched before execution
```

2. `SELECT locked_by FROM queuert_migration_lock WHERE id = 1`

```
-> Rows fetched before execution
```

3. `INSERT INTO queuert_migration_lock (id, locked_by, locked_until) VALUES (2, '', UTC_TIMESTAMP(6)) ON DUPLICATE`

```
-> Insert into queuert_migration_lock
    -> Rows fetched before execution
```

4. `SELECT name FROM queuert_migration ORDER BY name`

```
-> Covering index scan on queuert_migration using PRIMARY
```

5. `SELECT COUNT(*) AS count FROM information_schema.tables WHERE table_schema = DATABASE() AND table_name = 'queu`

```
-> Aggregate: count(0)
    -> Nested loop left join
        -> Nested loop left join
            -> Nested loop left join
                -> Nested loop inner join
                    -> Nested loop inner join
                        -> Covering index scan on cat using name
                        -> Single-row covering index lookup on sch using catalog_id (catalog_id = cat.id, name = database())
                    -> Filter: ((0 <> can_access_table(sch.`name`,tbl.`name`)) and (0 <> is_visible_dd_object(tbl.hidden)))
                        -> Single-row index lookup on tbl using schema_id (schema_id = sch.id, name = 'queuert_schema_fence_v3')
                -> Single-row covering index lookup on col using PRIMARY (id = tbl.collation_id)
            -> Single-row covering index lookup on ts using PRIMARY (id = tbl.tablespace_id)
        -> Constant row from stat
```

6. `SELECT COUNT(*) AS count FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'que`

```
-> Aggregate: count(0)
    -> Nested loop inner join
        -> Nested loop inner join
            -> Nested loop inner join
                -> Nested loop inner join
                    -> Nested loop inner join
                        -> Covering index scan on cat using name
                        -> Single-row covering index lookup on sch using catalog_id (catalog_id = cat.id, name = database())
                    -> Filter: (0 <> internal_get_view_warning_or_error(sch.`name`,tbl.`name`,tbl.`type`,tbl.`options`))
                        -> Single-row index lookup on tbl using schema_id (schema_id = sch.id, name = 'queuert_job')
                -> Filter: (((col.`name` collate utf8mb3_tolower_ci) = 'priority') and (0 <> can_access_column(sch.`name`,tbl.`name`,col.`name`)) and (0 <> is_visible_dd_object(tbl.hidden,(col.hidden not in ('Visible','User')),col.`options`)) and (col.collation_id is not null))
                    -> Single-row index lookup on col using table_id (table_id = tbl.id, name = 'priority')
            -> Single-row index lookup on coll using PRIMARY (id = col.collation_id)
        -> Single-row covering index lookup on cs using PRIMARY (id = coll.character_set_id)
```

7. `SELECT COUNT(*) AS count FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'que`

```
-> Aggregate: count(0)
    -> Nested loop inner join
        -> Nested loop inner join
            -> Nested loop inner join
                -> Nested loop inner join
                    -> Nested loop inner join
                        -> Covering index scan on cat using name
                        -> Single-row covering index lookup on sch using catalog_id (catalog_id = cat.id, name = database())
                    -> Filter: (0 <> internal_get_view_warning_or_error(sch.`name`,tbl.`name`,tbl.`type`,tbl.`options`))
                        -> Single-row index lookup on tbl using schema_id (schema_id = sch.id, name = 'queuert_job')
                -> Filter: (((col.`name` collate utf8mb3_tolower_ci) = 'chain_due_since') and (0 <> can_access_column(sch.`name`,tbl.`name`,col.`name`)) and (0 <> is_visible_dd_object(tbl.hidden,(col.hidden not in ('Visible','User')),col.`options`)) and (col.collation_id is not null))
                    -> Single-row index lookup on col using table_id (table_id = tbl.id, name = 'chain_due_since')
            -> Single-row index lookup on coll using PRIMARY (id = col.collation_id)
        -> Single-row covering index lookup on cs using PRIMARY (id = coll.character_set_id)
```

8. `SELECT COUNT(*) AS count FROM information_schema.statistics WHERE table_schema = DATABASE() AND table_name = '`

```
-> Aggregate: count(0)
    -> Nested loop left join
        -> Nested loop inner join
            -> Nested loop inner join
                -> Nested loop inner join
                    -> Nested loop inner join
                        -> Nested loop inner join
                            -> Nested loop inner join
                                -> Covering index scan on cat using name
                                -> Single-row covering index lookup on sch using catalog_id (catalog_id = cat.id, name = database())
                            -> Filter: ((0 <> can_access_table(sch.`name`,tbl.`name`)) and (tbl.collation_id is not null))
                                -> Single-row index lookup on tbl using schema_id (schema_id = sch.id, name = 'queuert_job')
                        -> Single-row covering index lookup on coll using PRIMARY (id = tbl.collation_id)
                    -> Filter: ((idx.`name` collate utf8mb3_tolower_ci) in ('queuert_job_status_v3_idx','queuert_job_status_idx'))
                        -> Index lookup on idx using table_id (table_id = tbl.id)
                -> Filter: (0 <> is_visible_dd_object(tbl.hidden,((0 <> idx.hidden) or (0 <> icu.hidden)),idx.`options`))
                    -> Covering index lookup on icu using index_id_2 (index_id = idx.id)
            -> Filter: (if((col.hidden = 'SQL'),NULL,(col.`name` collate utf8mb3_tolower_ci)) = 'priority')
                -> Single-row index lookup on col using PRIMARY (id = icu.column_id)
        -> Filter: ((idx.`name` = stat.index_name) and (col.`name` = stat.`column_name`))
            -> Single-row covering index lookup on stat using schema_name (schema_name = database(), table_name = 'queuert_job', index_name = idx.`name`, column_name = col.`name`)
```

9. `SELECT COUNT(*) AS count FROM information_schema.statistics WHERE table_schema = DATABASE() AND table_name = '`

```
-> Aggregate: count(0)
    -> Nested loop left join
        -> Nested loop inner join
            -> Nested loop inner join
                -> Nested loop inner join
                    -> Nested loop inner join
                        -> Nested loop inner join
                            -> Nested loop inner join
                                -> Covering index scan on cat using name
                                -> Single-row covering index lookup on sch using catalog_id (catalog_id = cat.id, name = database())
                            -> Filter: ((0 <> can_access_table(sch.`name`,tbl.`name`)) and (tbl.collation_id is not null))
                                -> Single-row index lookup on tbl using schema_id (schema_id = sch.id, name = 'queuert_job')
                        -> Single-row covering index lookup on coll using PRIMARY (id = tbl.collation_id)
                    -> Filter: ((idx.`name` collate utf8mb3_tolower_ci) = 'queuert_chain_due_idx')
                        -> Single-row index lookup on idx using table_id (table_id = tbl.id, name = 'queuert_chain_due_idx')
                -> Filter: (0 <> is_visible_dd_object(tbl.hidden,((0 <> idx.hidden) or (0 <> icu.hidden)),idx.`options`))
                    -> Covering index lookup on icu using index_id_2 (index_id = idx.id)
            -> Single-row index lookup on col using PRIMARY (id = icu.column_id)
        -> Filter: ((idx.`name` = stat.index_name) and (col.`name` = stat.`column_name`))
            -> Single-row covering index lookup on stat using schema_name (schema_name = database(), table_name = 'queuert_job', index_name = idx.`name`, column_name = col.`name`)
```

10. `SELECT COUNT(*) AS count FROM information_schema.statistics WHERE table_schema = DATABASE() AND table_name = '`

```
-> Aggregate: count(0)
    -> Nested loop left join
        -> Nested loop inner join
            -> Nested loop inner join
                -> Nested loop inner join
                    -> Nested loop inner join
                        -> Nested loop inner join
                            -> Nested loop inner join
                                -> Covering index scan on cat using name
                                -> Single-row covering index lookup on sch using catalog_id (catalog_id = cat.id, name = database())
                            -> Filter: ((0 <> can_access_table(sch.`name`,tbl.`name`)) and (tbl.collation_id is not null))
                                -> Single-row index lookup on tbl using schema_id (schema_id = sch.id, name = 'queuert_job')
                        -> Single-row covering index lookup on coll using PRIMARY (id = tbl.collation_id)
                    -> Filter: ((idx.`name` collate utf8mb3_tolower_ci) = 'queuert_job_status_v3_idx')
                        -> Single-row index lookup on idx using table_id (table_id = tbl.id, name = 'queuert_job_status_v3_idx')
                -> Filter: (0 <> is_visible_dd_object(tbl.hidden,((0 <> idx.hidden) or (0 <> icu.hidden)),idx.`options`))
                    -> Covering index lookup on icu using index_id_2 (index_id = idx.id)
            -> Single-row index lookup on col using PRIMARY (id = icu.column_id)
        -> Filter: ((idx.`name` = stat.index_name) and (col.`name` = stat.`column_name`))
            -> Single-row covering index lookup on stat using schema_name (schema_name = database(), table_name = 'queuert_job', index_name = idx.`name`, column_name = col.`name`)
```

11. `SELECT DISTINCT type_name FROM queuert_job`

```
-> Covering index skip scan for deduplication on queuert_job using queuert_job_failing_idx
```

12. `SELECT COUNT(*) AS count FROM ( SELECT 1 FROM queuert_job WHERE type_name = ? AND chain_status = 'running' AND`

```
-> Aggregate: count(0)
    -> Rows fetched before execution
```

13. `UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN`

```
-> <not executable by iterator executor>
```

14. `INSERT IGNORE INTO queuert_migration (name) VALUES (?)`

```
-> Insert into queuert_migration
    -> Rows fetched before execution
```

15. `DELETE FROM queuert_migration_lock WHERE id = 1 AND locked_by = ?`

```
-> <not executable by iterator executor>
```

## Scale 10, 0.19 writers

1. `INSERT INTO queuert_migration_lock (id, locked_by, locked_until) VALUES (1, ?, UTC_TIMESTAMP(6) + INTERVAL ROU`

```
-> Insert into queuert_migration_lock
    -> Rows fetched before execution
```

2. `SELECT locked_by FROM queuert_migration_lock WHERE id = 1`

```
-> Rows fetched before execution
```

3. `INSERT INTO queuert_migration_lock (id, locked_by, locked_until) VALUES (2, '', UTC_TIMESTAMP(6)) ON DUPLICATE`

```
-> Insert into queuert_migration_lock
    -> Rows fetched before execution
```

4. `SELECT name FROM queuert_migration ORDER BY name`

```
-> Covering index scan on queuert_migration using PRIMARY
```

5. `SELECT COUNT(*) AS count FROM information_schema.tables WHERE table_schema = DATABASE() AND table_name = 'queu`

```
-> Aggregate: count(0)
    -> Nested loop left join
        -> Nested loop left join
            -> Nested loop left join
                -> Nested loop inner join
                    -> Nested loop inner join
                        -> Covering index scan on cat using name
                        -> Single-row covering index lookup on sch using catalog_id (catalog_id = cat.id, name = database())
                    -> Filter: ((0 <> can_access_table(sch.`name`,tbl.`name`)) and (0 <> is_visible_dd_object(tbl.hidden)))
                        -> Single-row index lookup on tbl using schema_id (schema_id = sch.id, name = 'queuert_schema_fence_v3')
                -> Single-row covering index lookup on col using PRIMARY (id = tbl.collation_id)
            -> Single-row covering index lookup on ts using PRIMARY (id = tbl.tablespace_id)
        -> Constant row from stat
```

6. `SELECT COUNT(*) AS count FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'que`

```
-> Aggregate: count(0)
    -> Nested loop inner join
        -> Nested loop inner join
            -> Nested loop inner join
                -> Nested loop inner join
                    -> Nested loop inner join
                        -> Covering index scan on cat using name
                        -> Single-row covering index lookup on sch using catalog_id (catalog_id = cat.id, name = database())
                    -> Filter: (0 <> internal_get_view_warning_or_error(sch.`name`,tbl.`name`,tbl.`type`,tbl.`options`))
                        -> Single-row index lookup on tbl using schema_id (schema_id = sch.id, name = 'queuert_job')
                -> Filter: (((col.`name` collate utf8mb3_tolower_ci) = 'priority') and (0 <> can_access_column(sch.`name`,tbl.`name`,col.`name`)) and (0 <> is_visible_dd_object(tbl.hidden,(col.hidden not in ('Visible','User')),col.`options`)) and (col.collation_id is not null))
                    -> Single-row index lookup on col using table_id (table_id = tbl.id, name = 'priority')
            -> Single-row index lookup on coll using PRIMARY (id = col.collation_id)
        -> Single-row covering index lookup on cs using PRIMARY (id = coll.character_set_id)
```

7. `SELECT COUNT(*) AS count FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'que`

```
-> Aggregate: count(0)
    -> Nested loop inner join
        -> Nested loop inner join
            -> Nested loop inner join
                -> Nested loop inner join
                    -> Nested loop inner join
                        -> Covering index scan on cat using name
                        -> Single-row covering index lookup on sch using catalog_id (catalog_id = cat.id, name = database())
                    -> Filter: (0 <> internal_get_view_warning_or_error(sch.`name`,tbl.`name`,tbl.`type`,tbl.`options`))
                        -> Single-row index lookup on tbl using schema_id (schema_id = sch.id, name = 'queuert_job')
                -> Filter: (((col.`name` collate utf8mb3_tolower_ci) = 'chain_due_since') and (0 <> can_access_column(sch.`name`,tbl.`name`,col.`name`)) and (0 <> is_visible_dd_object(tbl.hidden,(col.hidden not in ('Visible','User')),col.`options`)) and (col.collation_id is not null))
                    -> Single-row index lookup on col using table_id (table_id = tbl.id, name = 'chain_due_since')
            -> Single-row index lookup on coll using PRIMARY (id = col.collation_id)
        -> Single-row covering index lookup on cs using PRIMARY (id = coll.character_set_id)
```

8. `SELECT COUNT(*) AS count FROM information_schema.statistics WHERE table_schema = DATABASE() AND table_name = '`

```
-> Aggregate: count(0)
    -> Nested loop left join
        -> Nested loop inner join
            -> Nested loop inner join
                -> Nested loop inner join
                    -> Nested loop inner join
                        -> Nested loop inner join
                            -> Nested loop inner join
                                -> Covering index scan on cat using name
                                -> Single-row covering index lookup on sch using catalog_id (catalog_id = cat.id, name = database())
                            -> Filter: ((0 <> can_access_table(sch.`name`,tbl.`name`)) and (tbl.collation_id is not null))
                                -> Single-row index lookup on tbl using schema_id (schema_id = sch.id, name = 'queuert_job')
                        -> Single-row covering index lookup on coll using PRIMARY (id = tbl.collation_id)
                    -> Filter: ((idx.`name` collate utf8mb3_tolower_ci) in ('queuert_job_status_v3_idx','queuert_job_status_idx'))
                        -> Index lookup on idx using table_id (table_id = tbl.id)
                -> Filter: (0 <> is_visible_dd_object(tbl.hidden,((0 <> idx.hidden) or (0 <> icu.hidden)),idx.`options`))
                    -> Index lookup on icu using index_id (index_id = idx.id)
            -> Filter: (if((col.hidden = 'SQL'),NULL,(col.`name` collate utf8mb3_tolower_ci)) = 'priority')
                -> Single-row index lookup on col using PRIMARY (id = icu.column_id)
        -> Filter: ((idx.`name` = stat.index_name) and (col.`name` = stat.`column_name`))
            -> Single-row covering index lookup on stat using schema_name (schema_name = database(), table_name = 'queuert_job', index_name = idx.`name`, column_name = col.`name`)
```

9. `SELECT COUNT(*) AS count FROM information_schema.statistics WHERE table_schema = DATABASE() AND table_name = '`

```
-> Aggregate: count(0)
    -> Nested loop left join
        -> Nested loop inner join
            -> Nested loop inner join
                -> Nested loop inner join
                    -> Nested loop inner join
                        -> Nested loop inner join
                            -> Nested loop inner join
                                -> Covering index scan on cat using name
                                -> Single-row covering index lookup on sch using catalog_id (catalog_id = cat.id, name = database())
                            -> Filter: ((0 <> can_access_table(sch.`name`,tbl.`name`)) and (tbl.collation_id is not null))
                                -> Single-row index lookup on tbl using schema_id (schema_id = sch.id, name = 'queuert_job')
                        -> Single-row covering index lookup on coll using PRIMARY (id = tbl.collation_id)
                    -> Filter: ((idx.`name` collate utf8mb3_tolower_ci) = 'queuert_chain_due_idx')
                        -> Single-row index lookup on idx using table_id (table_id = tbl.id, name = 'queuert_chain_due_idx')
                -> Filter: (0 <> is_visible_dd_object(tbl.hidden,((0 <> idx.hidden) or (0 <> icu.hidden)),idx.`options`))
                    -> Covering index lookup on icu using index_id_2 (index_id = idx.id)
            -> Single-row index lookup on col using PRIMARY (id = icu.column_id)
        -> Filter: ((idx.`name` = stat.index_name) and (col.`name` = stat.`column_name`))
            -> Single-row covering index lookup on stat using schema_name (schema_name = database(), table_name = 'queuert_job', index_name = idx.`name`, column_name = col.`name`)
```

10. `SELECT COUNT(*) AS count FROM information_schema.statistics WHERE table_schema = DATABASE() AND table_name = '`

```
-> Aggregate: count(0)
    -> Nested loop left join
        -> Nested loop inner join
            -> Nested loop inner join
                -> Nested loop inner join
                    -> Nested loop inner join
                        -> Nested loop inner join
                            -> Nested loop inner join
                                -> Covering index scan on cat using name
                                -> Single-row covering index lookup on sch using catalog_id (catalog_id = cat.id, name = database())
                            -> Filter: ((0 <> can_access_table(sch.`name`,tbl.`name`)) and (tbl.collation_id is not null))
                                -> Single-row index lookup on tbl using schema_id (schema_id = sch.id, name = 'queuert_job')
                        -> Single-row covering index lookup on coll using PRIMARY (id = tbl.collation_id)
                    -> Filter: ((idx.`name` collate utf8mb3_tolower_ci) = 'queuert_job_status_v3_idx')
                        -> Single-row index lookup on idx using table_id (table_id = tbl.id, name = 'queuert_job_status_v3_idx')
                -> Filter: (0 <> is_visible_dd_object(tbl.hidden,((0 <> idx.hidden) or (0 <> icu.hidden)),idx.`options`))
                    -> Index lookup on icu using index_id (index_id = idx.id)
            -> Single-row index lookup on col using PRIMARY (id = icu.column_id)
        -> Filter: ((idx.`name` = stat.index_name) and (col.`name` = stat.`column_name`))
            -> Single-row covering index lookup on stat using schema_name (schema_name = database(), table_name = 'queuert_job', index_name = idx.`name`, column_name = col.`name`)
```

11. `SELECT DISTINCT type_name FROM queuert_job`

```
-> Covering index skip scan for deduplication on queuert_job using queuert_chain_idx
```

12. `SELECT COUNT(*) AS count FROM ( SELECT 1 FROM queuert_job WHERE type_name = ? AND chain_status = 'running' AND`

```
-> Aggregate: count(0)
    -> Rows fetched before execution
```

13. `UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN`

```
-> <not executable by iterator executor>
```

14. `INSERT IGNORE INTO queuert_migration (name) VALUES (?)`

```
-> Insert into queuert_migration
    -> Rows fetched before execution
```

15. `DELETE FROM queuert_migration_lock WHERE id = 1 AND locked_by = ?`

```
-> <not executable by iterator executor>
```

## Scale 100

1. `INSERT INTO queuert_migration_lock (id, locked_by, locked_until) VALUES (1, ?, UTC_TIMESTAMP(6) + INTERVAL ROU`

```
-> Insert into queuert_migration_lock
    -> Rows fetched before execution
```

2. `SELECT locked_by FROM queuert_migration_lock WHERE id = 1`

```
-> Rows fetched before execution
```

3. `INSERT INTO queuert_migration_lock (id, locked_by, locked_until) VALUES (2, '', UTC_TIMESTAMP(6)) ON DUPLICATE`

```
-> Insert into queuert_migration_lock
    -> Rows fetched before execution
```

4. `SELECT name FROM queuert_migration ORDER BY name`

```
-> Covering index scan on queuert_migration using PRIMARY
```

5. `SELECT COUNT(*) AS count FROM information_schema.tables WHERE table_schema = DATABASE() AND table_name = 'queu`

```
-> Aggregate: count(0)
    -> Nested loop left join
        -> Nested loop left join
            -> Nested loop left join
                -> Nested loop inner join
                    -> Nested loop inner join
                        -> Covering index scan on cat using name
                        -> Single-row covering index lookup on sch using catalog_id (catalog_id = cat.id, name = database())
                    -> Filter: ((0 <> can_access_table(sch.`name`,tbl.`name`)) and (0 <> is_visible_dd_object(tbl.hidden)))
                        -> Single-row index lookup on tbl using schema_id (schema_id = sch.id, name = 'queuert_schema_fence_v3')
                -> Single-row covering index lookup on col using PRIMARY (id = tbl.collation_id)
            -> Single-row covering index lookup on ts using PRIMARY (id = tbl.tablespace_id)
        -> Constant row from stat
```

6. `SELECT COUNT(*) AS count FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'que`

```
-> Aggregate: count(0)
    -> Nested loop inner join
        -> Nested loop inner join
            -> Nested loop inner join
                -> Nested loop inner join
                    -> Nested loop inner join
                        -> Covering index scan on cat using name
                        -> Single-row covering index lookup on sch using catalog_id (catalog_id = cat.id, name = database())
                    -> Filter: (0 <> internal_get_view_warning_or_error(sch.`name`,tbl.`name`,tbl.`type`,tbl.`options`))
                        -> Single-row index lookup on tbl using schema_id (schema_id = sch.id, name = 'queuert_job')
                -> Filter: (((col.`name` collate utf8mb3_tolower_ci) = 'priority') and (0 <> can_access_column(sch.`name`,tbl.`name`,col.`name`)) and (0 <> is_visible_dd_object(tbl.hidden,(col.hidden not in ('Visible','User')),col.`options`)) and (col.collation_id is not null))
                    -> Single-row index lookup on col using table_id (table_id = tbl.id, name = 'priority')
            -> Single-row index lookup on coll using PRIMARY (id = col.collation_id)
        -> Single-row covering index lookup on cs using PRIMARY (id = coll.character_set_id)
```

7. `SELECT COUNT(*) AS count FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'que`

```
-> Aggregate: count(0)
    -> Nested loop inner join
        -> Nested loop inner join
            -> Nested loop inner join
                -> Nested loop inner join
                    -> Nested loop inner join
                        -> Covering index scan on cat using name
                        -> Single-row covering index lookup on sch using catalog_id (catalog_id = cat.id, name = database())
                    -> Filter: (0 <> internal_get_view_warning_or_error(sch.`name`,tbl.`name`,tbl.`type`,tbl.`options`))
                        -> Single-row index lookup on tbl using schema_id (schema_id = sch.id, name = 'queuert_job')
                -> Filter: (((col.`name` collate utf8mb3_tolower_ci) = 'chain_due_since') and (0 <> can_access_column(sch.`name`,tbl.`name`,col.`name`)) and (0 <> is_visible_dd_object(tbl.hidden,(col.hidden not in ('Visible','User')),col.`options`)) and (col.collation_id is not null))
                    -> Single-row index lookup on col using table_id (table_id = tbl.id, name = 'chain_due_since')
            -> Single-row index lookup on coll using PRIMARY (id = col.collation_id)
        -> Single-row covering index lookup on cs using PRIMARY (id = coll.character_set_id)
```

8. `SELECT COUNT(*) AS count FROM information_schema.statistics WHERE table_schema = DATABASE() AND table_name = '`

```
-> Aggregate: count(0)
    -> Nested loop left join
        -> Nested loop inner join
            -> Nested loop inner join
                -> Nested loop inner join
                    -> Nested loop inner join
                        -> Nested loop inner join
                            -> Nested loop inner join
                                -> Covering index scan on cat using name
                                -> Single-row covering index lookup on sch using catalog_id (catalog_id = cat.id, name = database())
                            -> Filter: ((0 <> can_access_table(sch.`name`,tbl.`name`)) and (tbl.collation_id is not null))
                                -> Single-row index lookup on tbl using schema_id (schema_id = sch.id, name = 'queuert_job')
                        -> Single-row covering index lookup on coll using PRIMARY (id = tbl.collation_id)
                    -> Filter: ((idx.`name` collate utf8mb3_tolower_ci) in ('queuert_job_status_v3_idx','queuert_job_status_idx'))
                        -> Index lookup on idx using table_id (table_id = tbl.id)
                -> Filter: (0 <> is_visible_dd_object(tbl.hidden,((0 <> idx.hidden) or (0 <> icu.hidden)),idx.`options`))
                    -> Index lookup on icu using index_id (index_id = idx.id)
            -> Filter: (if((col.hidden = 'SQL'),NULL,(col.`name` collate utf8mb3_tolower_ci)) = 'priority')
                -> Single-row index lookup on col using PRIMARY (id = icu.column_id)
        -> Filter: ((idx.`name` = stat.index_name) and (col.`name` = stat.`column_name`))
            -> Single-row covering index lookup on stat using schema_name (schema_name = database(), table_name = 'queuert_job', index_name = idx.`name`, column_name = col.`name`)
```

9. `SELECT COUNT(*) AS count FROM information_schema.statistics WHERE table_schema = DATABASE() AND table_name = '`

```
-> Aggregate: count(0)
    -> Nested loop left join
        -> Nested loop inner join
            -> Nested loop inner join
                -> Nested loop inner join
                    -> Nested loop inner join
                        -> Nested loop inner join
                            -> Nested loop inner join
                                -> Covering index scan on cat using name
                                -> Single-row covering index lookup on sch using catalog_id (catalog_id = cat.id, name = database())
                            -> Filter: ((0 <> can_access_table(sch.`name`,tbl.`name`)) and (tbl.collation_id is not null))
                                -> Single-row index lookup on tbl using schema_id (schema_id = sch.id, name = 'queuert_job')
                        -> Single-row covering index lookup on coll using PRIMARY (id = tbl.collation_id)
                    -> Filter: ((idx.`name` collate utf8mb3_tolower_ci) = 'queuert_chain_due_idx')
                        -> Single-row index lookup on idx using table_id (table_id = tbl.id, name = 'queuert_chain_due_idx')
                -> Filter: (0 <> is_visible_dd_object(tbl.hidden,((0 <> idx.hidden) or (0 <> icu.hidden)),idx.`options`))
                    -> Covering index lookup on icu using index_id_2 (index_id = idx.id)
            -> Single-row index lookup on col using PRIMARY (id = icu.column_id)
        -> Filter: ((idx.`name` = stat.index_name) and (col.`name` = stat.`column_name`))
            -> Single-row covering index lookup on stat using schema_name (schema_name = database(), table_name = 'queuert_job', index_name = idx.`name`, column_name = col.`name`)
```

10. `SELECT COUNT(*) AS count FROM information_schema.statistics WHERE table_schema = DATABASE() AND table_name = '`

```
-> Aggregate: count(0)
    -> Nested loop left join
        -> Nested loop inner join
            -> Nested loop inner join
                -> Nested loop inner join
                    -> Nested loop inner join
                        -> Nested loop inner join
                            -> Nested loop inner join
                                -> Covering index scan on cat using name
                                -> Single-row covering index lookup on sch using catalog_id (catalog_id = cat.id, name = database())
                            -> Filter: ((0 <> can_access_table(sch.`name`,tbl.`name`)) and (tbl.collation_id is not null))
                                -> Single-row index lookup on tbl using schema_id (schema_id = sch.id, name = 'queuert_job')
                        -> Single-row covering index lookup on coll using PRIMARY (id = tbl.collation_id)
                    -> Filter: ((idx.`name` collate utf8mb3_tolower_ci) = 'queuert_job_status_v3_idx')
                        -> Single-row index lookup on idx using table_id (table_id = tbl.id, name = 'queuert_job_status_v3_idx')
                -> Filter: (0 <> is_visible_dd_object(tbl.hidden,((0 <> idx.hidden) or (0 <> icu.hidden)),idx.`options`))
                    -> Covering index lookup on icu using index_id_2 (index_id = idx.id)
            -> Single-row index lookup on col using PRIMARY (id = icu.column_id)
        -> Filter: ((idx.`name` = stat.index_name) and (col.`name` = stat.`column_name`))
            -> Single-row covering index lookup on stat using schema_name (schema_name = database(), table_name = 'queuert_job', index_name = idx.`name`, column_name = col.`name`)
```

11. `SELECT DISTINCT type_name FROM queuert_job`

```
-> Covering index skip scan for deduplication on queuert_job using queuert_chain_blocking_idx
```

12. `SELECT COUNT(*) AS count FROM ( SELECT 1 FROM queuert_job WHERE type_name = ? AND chain_status = 'running' AND`

```
-> Aggregate: count(0)
    -> Rows fetched before execution
```

13. `UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN`

```
-> <not executable by iterator executor>
```

14. `UPDATE queuert_migration_lock SET locked_until = UTC_TIMESTAMP(6) + INTERVAL ROUND(? * 1000) MICROSECOND WHERE`

```
-> <not executable by iterator executor>
```

15. `INSERT IGNORE INTO queuert_migration (name) VALUES (?)`

```
-> Insert into queuert_migration
    -> Rows fetched before execution
```

16. `DELETE FROM queuert_migration_lock WHERE id = 1 AND locked_by = ?`

```
-> <not executable by iterator executor>
```

## Scale 100, 0.19 writers

1. `INSERT INTO queuert_migration_lock (id, locked_by, locked_until) VALUES (1, ?, UTC_TIMESTAMP(6) + INTERVAL ROU`

```
-> Insert into queuert_migration_lock
    -> Rows fetched before execution
```

2. `SELECT locked_by FROM queuert_migration_lock WHERE id = 1`

```
-> Rows fetched before execution
```

3. `INSERT INTO queuert_migration_lock (id, locked_by, locked_until) VALUES (2, '', UTC_TIMESTAMP(6)) ON DUPLICATE`

```
-> Insert into queuert_migration_lock
    -> Rows fetched before execution
```

4. `SELECT name FROM queuert_migration ORDER BY name`

```
-> Covering index scan on queuert_migration using PRIMARY
```

5. `SELECT COUNT(*) AS count FROM information_schema.tables WHERE table_schema = DATABASE() AND table_name = 'queu`

```
-> Aggregate: count(0)
    -> Nested loop left join
        -> Nested loop left join
            -> Nested loop left join
                -> Nested loop inner join
                    -> Nested loop inner join
                        -> Covering index scan on cat using name
                        -> Single-row covering index lookup on sch using catalog_id (catalog_id = cat.id, name = database())
                    -> Filter: ((0 <> can_access_table(sch.`name`,tbl.`name`)) and (0 <> is_visible_dd_object(tbl.hidden)))
                        -> Single-row index lookup on tbl using schema_id (schema_id = sch.id, name = 'queuert_schema_fence_v3')
                -> Single-row covering index lookup on col using PRIMARY (id = tbl.collation_id)
            -> Single-row covering index lookup on ts using PRIMARY (id = tbl.tablespace_id)
        -> Constant row from stat
```

6. `SELECT COUNT(*) AS count FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'que`

```
-> Aggregate: count(0)
    -> Nested loop inner join
        -> Nested loop inner join
            -> Nested loop inner join
                -> Nested loop inner join
                    -> Nested loop inner join
                        -> Covering index scan on cat using name
                        -> Single-row covering index lookup on sch using catalog_id (catalog_id = cat.id, name = database())
                    -> Filter: (0 <> internal_get_view_warning_or_error(sch.`name`,tbl.`name`,tbl.`type`,tbl.`options`))
                        -> Single-row index lookup on tbl using schema_id (schema_id = sch.id, name = 'queuert_job')
                -> Filter: (((col.`name` collate utf8mb3_tolower_ci) = 'priority') and (0 <> can_access_column(sch.`name`,tbl.`name`,col.`name`)) and (0 <> is_visible_dd_object(tbl.hidden,(col.hidden not in ('Visible','User')),col.`options`)) and (col.collation_id is not null))
                    -> Single-row index lookup on col using table_id (table_id = tbl.id, name = 'priority')
            -> Single-row index lookup on coll using PRIMARY (id = col.collation_id)
        -> Single-row covering index lookup on cs using PRIMARY (id = coll.character_set_id)
```

7. `SELECT COUNT(*) AS count FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'que`

```
-> Aggregate: count(0)
    -> Nested loop inner join
        -> Nested loop inner join
            -> Nested loop inner join
                -> Nested loop inner join
                    -> Nested loop inner join
                        -> Covering index scan on cat using name
                        -> Single-row covering index lookup on sch using catalog_id (catalog_id = cat.id, name = database())
                    -> Filter: (0 <> internal_get_view_warning_or_error(sch.`name`,tbl.`name`,tbl.`type`,tbl.`options`))
                        -> Single-row index lookup on tbl using schema_id (schema_id = sch.id, name = 'queuert_job')
                -> Filter: (((col.`name` collate utf8mb3_tolower_ci) = 'chain_due_since') and (0 <> can_access_column(sch.`name`,tbl.`name`,col.`name`)) and (0 <> is_visible_dd_object(tbl.hidden,(col.hidden not in ('Visible','User')),col.`options`)) and (col.collation_id is not null))
                    -> Single-row index lookup on col using table_id (table_id = tbl.id, name = 'chain_due_since')
            -> Single-row index lookup on coll using PRIMARY (id = col.collation_id)
        -> Single-row covering index lookup on cs using PRIMARY (id = coll.character_set_id)
```

8. `SELECT COUNT(*) AS count FROM information_schema.statistics WHERE table_schema = DATABASE() AND table_name = '`

```
-> Aggregate: count(0)
    -> Nested loop left join
        -> Nested loop inner join
            -> Nested loop inner join
                -> Nested loop inner join
                    -> Nested loop inner join
                        -> Nested loop inner join
                            -> Nested loop inner join
                                -> Covering index scan on cat using name
                                -> Single-row covering index lookup on sch using catalog_id (catalog_id = cat.id, name = database())
                            -> Filter: ((0 <> can_access_table(sch.`name`,tbl.`name`)) and (tbl.collation_id is not null))
                                -> Single-row index lookup on tbl using schema_id (schema_id = sch.id, name = 'queuert_job')
                        -> Single-row covering index lookup on coll using PRIMARY (id = tbl.collation_id)
                    -> Filter: ((idx.`name` collate utf8mb3_tolower_ci) in ('queuert_job_status_v3_idx','queuert_job_status_idx'))
                        -> Index lookup on idx using table_id (table_id = tbl.id)
                -> Filter: (0 <> is_visible_dd_object(tbl.hidden,((0 <> idx.hidden) or (0 <> icu.hidden)),idx.`options`))
                    -> Covering index lookup on icu using index_id_2 (index_id = idx.id)
            -> Filter: (if((col.hidden = 'SQL'),NULL,(col.`name` collate utf8mb3_tolower_ci)) = 'priority')
                -> Single-row index lookup on col using PRIMARY (id = icu.column_id)
        -> Filter: ((idx.`name` = stat.index_name) and (col.`name` = stat.`column_name`))
            -> Single-row covering index lookup on stat using schema_name (schema_name = database(), table_name = 'queuert_job', index_name = idx.`name`, column_name = col.`name`)
```

9. `SELECT COUNT(*) AS count FROM information_schema.statistics WHERE table_schema = DATABASE() AND table_name = '`

```
-> Aggregate: count(0)
    -> Nested loop left join
        -> Nested loop inner join
            -> Nested loop inner join
                -> Nested loop inner join
                    -> Nested loop inner join
                        -> Nested loop inner join
                            -> Nested loop inner join
                                -> Covering index scan on cat using name
                                -> Single-row covering index lookup on sch using catalog_id (catalog_id = cat.id, name = database())
                            -> Filter: ((0 <> can_access_table(sch.`name`,tbl.`name`)) and (tbl.collation_id is not null))
                                -> Single-row index lookup on tbl using schema_id (schema_id = sch.id, name = 'queuert_job')
                        -> Single-row covering index lookup on coll using PRIMARY (id = tbl.collation_id)
                    -> Filter: ((idx.`name` collate utf8mb3_tolower_ci) = 'queuert_chain_due_idx')
                        -> Single-row index lookup on idx using table_id (table_id = tbl.id, name = 'queuert_chain_due_idx')
                -> Filter: (0 <> is_visible_dd_object(tbl.hidden,((0 <> idx.hidden) or (0 <> icu.hidden)),idx.`options`))
                    -> Index lookup on icu using index_id (index_id = idx.id)
            -> Single-row index lookup on col using PRIMARY (id = icu.column_id)
        -> Filter: ((idx.`name` = stat.index_name) and (col.`name` = stat.`column_name`))
            -> Single-row covering index lookup on stat using schema_name (schema_name = database(), table_name = 'queuert_job', index_name = idx.`name`, column_name = col.`name`)
```

10. `SELECT COUNT(*) AS count FROM information_schema.statistics WHERE table_schema = DATABASE() AND table_name = '`

```
-> Aggregate: count(0)
    -> Nested loop left join
        -> Nested loop inner join
            -> Nested loop inner join
                -> Nested loop inner join
                    -> Nested loop inner join
                        -> Nested loop inner join
                            -> Nested loop inner join
                                -> Covering index scan on cat using name
                                -> Single-row covering index lookup on sch using catalog_id (catalog_id = cat.id, name = database())
                            -> Filter: ((0 <> can_access_table(sch.`name`,tbl.`name`)) and (tbl.collation_id is not null))
                                -> Single-row index lookup on tbl using schema_id (schema_id = sch.id, name = 'queuert_job')
                        -> Single-row covering index lookup on coll using PRIMARY (id = tbl.collation_id)
                    -> Filter: ((idx.`name` collate utf8mb3_tolower_ci) = 'queuert_job_status_v3_idx')
                        -> Single-row index lookup on idx using table_id (table_id = tbl.id, name = 'queuert_job_status_v3_idx')
                -> Filter: (0 <> is_visible_dd_object(tbl.hidden,((0 <> idx.hidden) or (0 <> icu.hidden)),idx.`options`))
                    -> Index lookup on icu using index_id (index_id = idx.id)
            -> Single-row index lookup on col using PRIMARY (id = icu.column_id)
        -> Filter: ((idx.`name` = stat.index_name) and (col.`name` = stat.`column_name`))
            -> Single-row covering index lookup on stat using schema_name (schema_name = database(), table_name = 'queuert_job', index_name = idx.`name`, column_name = col.`name`)
```

11. `SELECT DISTINCT type_name FROM queuert_job`

```
-> Covering index skip scan for deduplication on queuert_job using queuert_job_failing_idx
```

12. `SELECT COUNT(*) AS count FROM ( SELECT 1 FROM queuert_job WHERE type_name = ? AND chain_status = 'running' AND`

```
-> Aggregate: count(0)
    -> Rows fetched before execution
```

13. `UPDATE queuert_job j SET j.chain_due_since = CASE WHEN j.status IN ('pending', 'blocked') AND j.attempt = 0 AN`

```
-> <not executable by iterator executor>
```

14. `UPDATE queuert_migration_lock SET locked_until = UTC_TIMESTAMP(6) + INTERVAL ROUND(? * 1000) MICROSECOND WHERE`

```
-> <not executable by iterator executor>
```

15. `INSERT IGNORE INTO queuert_migration (name) VALUES (?)`

```
-> Insert into queuert_migration
    -> Rows fetched before execution
```

16. `DELETE FROM queuert_migration_lock WHERE id = 1 AND locked_by = ?`

```
-> <not executable by iterator executor>
```

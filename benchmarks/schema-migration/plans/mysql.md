# Schema migration 002_schema_v2 plans on MySQL

Plans of every statement 002_schema_v2 runs, per run, in the order each first runs, planned in its transaction just before it runs, without cost and row estimates, and with IDs and timestamps replaced by placeholders. Rerun `pnpm start:mysql` after a migration change and review the diff.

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
                        -> Single-row index lookup on tbl using schema_id (schema_id = sch.id, name = 'queuert_schema_fence_v2')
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
                -> Filter: (((col.`name` collate utf8mb3_tolower_ci) = 'blocking') and (0 <> can_access_column(sch.`name`,tbl.`name`,col.`name`)) and (0 <> is_visible_dd_object(tbl.hidden,(col.hidden not in ('Visible','User')),col.`options`)) and (col.collation_id is not null))
                    -> Single-row index lookup on col using table_id (table_id = tbl.id, name = 'blocking')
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
                -> Filter: (((col.`name` collate utf8mb3_tolower_ci) = 'blockers_remaining') and (0 <> can_access_column(sch.`name`,tbl.`name`,col.`name`)) and (0 <> is_visible_dd_object(tbl.hidden,(col.hidden not in ('Visible','User')),col.`options`)) and (col.collation_id is not null))
                    -> Single-row index lookup on col using table_id (table_id = tbl.id, name = 'blockers_remaining')
            -> Single-row index lookup on coll using PRIMARY (id = col.collation_id)
        -> Single-row covering index lookup on cs using PRIMARY (id = coll.character_set_id)
```

8. `SELECT COUNT(*) AS count FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'que`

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
                -> Filter: (((col.`name` collate utf8mb3_tolower_ci) = 'last_reschedule_reason') and (0 <> can_access_column(sch.`name`,tbl.`name`,col.`name`)) and (0 <> is_visible_dd_object(tbl.hidden,(col.hidden not in ('Visible','User')),col.`options`)) and (col.collation_id is not null))
                    -> Single-row index lookup on col using table_id (table_id = tbl.id, name = 'last_reschedule_reason')
            -> Single-row index lookup on coll using PRIMARY (id = col.collation_id)
        -> Single-row covering index lookup on cs using PRIMARY (id = coll.character_set_id)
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
                    -> Filter: ((idx.`name` collate utf8mb3_tolower_ci) = 'queuert_chain_blocking_idx')
                        -> Single-row index lookup on idx using table_id (table_id = tbl.id, name = 'queuert_chain_blocking_idx')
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
                    -> Filter: ((idx.`name` collate utf8mb3_tolower_ci) = 'queuert_job_failing_idx')
                        -> Single-row index lookup on idx using table_id (table_id = tbl.id, name = 'queuert_job_failing_idx')
                -> Filter: (0 <> is_visible_dd_object(tbl.hidden,((0 <> idx.hidden) or (0 <> icu.hidden)),idx.`options`))
                    -> Index lookup on icu using index_id (index_id = idx.id)
            -> Single-row index lookup on col using PRIMARY (id = icu.column_id)
        -> Filter: ((idx.`name` = stat.index_name) and (col.`name` = stat.`column_name`))
            -> Single-row covering index lookup on stat using schema_name (schema_name = database(), table_name = 'queuert_job', index_name = idx.`name`, column_name = col.`name`)
```

11. `UPDATE queuert_job h SET h.blocking = TRUE WHERE h.chain_index = 0 AND h.blocking = FALSE AND h.id IN (SELECT `

```
-> Update h (immediate)
    -> Nested loop semijoin (FirstMatch)
        -> Filter: ((h.blocking = false) and (h.chain_index = 0))
            -> Table scan on h
        -> Covering index lookup on jb using queuert_job_blocker_chain_idx (blocked_by_chain_id = h.id)
```

12. `UPDATE queuert_job j LEFT JOIN ( SELECT jb.job_id, COUNT(*) AS remaining FROM queuert_job_blocker jb LEFT JOIN`

```
-> Update j (immediate)
    -> Nested loop left join
        -> Filter: (j.`status` = 'blocked')
            -> Table scan on j
        -> Index lookup on r using <auto_key0> (job_id = j.id)
            -> Materialize
                -> Group aggregate: count(0)
                    -> Filter: (not((h.chain_status <=> 'completed')))
                        -> Nested loop left join
                            -> Covering index scan on jb using PRIMARY
                            -> Single-row index lookup on h using PRIMARY (id = jb.blocked_by_chain_id)
```

13. `UPDATE queuert_job j SET j.status = 'pending', j.scheduled_at = GREATEST(j.scheduled_at, UTC_TIMESTAMP(6)) WHE`

```
-> <not executable by iterator executor>
```

14. `UPDATE queuert_job j SET j.status = 'pending', j.scheduled_at = GREATEST(j.scheduled_at, UTC_TIMESTAMP(6)), j.`

```
-> Update j (immediate)
    -> Nested loop antijoin
        -> Filter: (j.`status` = 'running')
            -> Table scan on j
        -> Single-row index lookup on <subquery2> using <auto_distinct_key> (id = j.attempt_by)
            -> Materialize with deduplication
                -> Filter: (w.id is not null)
                    -> Covering index scan on w using queuert_worker_idx
```

15. `SELECT COUNT(*) AS count FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'que`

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
                -> Filter: (((col.`name` collate utf8mb3_tolower_ci) = 'last_attempt_error_text') and (0 <> can_access_column(sch.`name`,tbl.`name`,col.`name`)) and (0 <> is_visible_dd_object(tbl.hidden,(col.hidden not in ('Visible','User')),col.`options`)) and (col.collation_id is not null))
                    -> Single-row index lookup on col using table_id (table_id = tbl.id, name = 'last_attempt_error_text')
            -> Single-row index lookup on coll using PRIMARY (id = col.collation_id)
        -> Single-row covering index lookup on cs using PRIMARY (id = coll.character_set_id)
```

16. `SELECT COUNT(*) AS count FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'que`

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
                -> Filter: (((col.`name` collate utf8mb3_tolower_ci) = 'last_attempt_error') and (0 <> can_access_column(sch.`name`,tbl.`name`,col.`name`)) and (0 <> is_visible_dd_object(tbl.hidden,(col.hidden not in ('Visible','User')),col.`options`)) and (col.collation_id is not null))
                    -> Single-row index lookup on col using table_id (table_id = tbl.id, name = 'last_attempt_error')
            -> Single-row index lookup on coll using PRIMARY (id = col.collation_id)
        -> Single-row covering index lookup on cs using PRIMARY (id = coll.character_set_id)
```

17. `UPDATE queuert_job SET last_attempt_error_text = JSON_UNQUOTE(last_attempt_error), consecutive_failures = 1 WH`

```
-> <not executable by iterator executor>
```

18. `INSERT IGNORE INTO queuert_migration (name) VALUES (?)`

```
-> Insert into queuert_migration
    -> Rows fetched before execution
```

19. `DELETE FROM queuert_migration_lock WHERE id = 1 AND locked_by = ?`

```
-> <not executable by iterator executor>
```

## Scale 1, schema v1 writers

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
                        -> Single-row index lookup on tbl using schema_id (schema_id = sch.id, name = 'queuert_schema_fence_v2')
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
                -> Filter: (((col.`name` collate utf8mb3_tolower_ci) = 'blocking') and (0 <> can_access_column(sch.`name`,tbl.`name`,col.`name`)) and (0 <> is_visible_dd_object(tbl.hidden,(col.hidden not in ('Visible','User')),col.`options`)) and (col.collation_id is not null))
                    -> Single-row index lookup on col using table_id (table_id = tbl.id, name = 'blocking')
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
                -> Filter: (((col.`name` collate utf8mb3_tolower_ci) = 'blockers_remaining') and (0 <> can_access_column(sch.`name`,tbl.`name`,col.`name`)) and (0 <> is_visible_dd_object(tbl.hidden,(col.hidden not in ('Visible','User')),col.`options`)) and (col.collation_id is not null))
                    -> Single-row index lookup on col using table_id (table_id = tbl.id, name = 'blockers_remaining')
            -> Single-row index lookup on coll using PRIMARY (id = col.collation_id)
        -> Single-row covering index lookup on cs using PRIMARY (id = coll.character_set_id)
```

8. `SELECT COUNT(*) AS count FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'que`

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
                -> Filter: (((col.`name` collate utf8mb3_tolower_ci) = 'last_reschedule_reason') and (0 <> can_access_column(sch.`name`,tbl.`name`,col.`name`)) and (0 <> is_visible_dd_object(tbl.hidden,(col.hidden not in ('Visible','User')),col.`options`)) and (col.collation_id is not null))
                    -> Single-row index lookup on col using table_id (table_id = tbl.id, name = 'last_reschedule_reason')
            -> Single-row index lookup on coll using PRIMARY (id = col.collation_id)
        -> Single-row covering index lookup on cs using PRIMARY (id = coll.character_set_id)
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
                    -> Filter: ((idx.`name` collate utf8mb3_tolower_ci) = 'queuert_chain_blocking_idx')
                        -> Single-row index lookup on idx using table_id (table_id = tbl.id, name = 'queuert_chain_blocking_idx')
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
                    -> Filter: ((idx.`name` collate utf8mb3_tolower_ci) = 'queuert_job_failing_idx')
                        -> Single-row index lookup on idx using table_id (table_id = tbl.id, name = 'queuert_job_failing_idx')
                -> Filter: (0 <> is_visible_dd_object(tbl.hidden,((0 <> idx.hidden) or (0 <> icu.hidden)),idx.`options`))
                    -> Index lookup on icu using index_id (index_id = idx.id)
            -> Single-row index lookup on col using PRIMARY (id = icu.column_id)
        -> Filter: ((idx.`name` = stat.index_name) and (col.`name` = stat.`column_name`))
            -> Single-row covering index lookup on stat using schema_name (schema_name = database(), table_name = 'queuert_job', index_name = idx.`name`, column_name = col.`name`)
```

11. `UPDATE queuert_job h SET h.blocking = TRUE WHERE h.chain_index = 0 AND h.blocking = FALSE AND h.id IN (SELECT `

```
-> Update h (buffered)
    -> Nested loop inner join (LooseScan)
        -> Remove duplicates from input sorted on queuert_job_blocker_chain_idx
            -> Covering index scan on jb using queuert_job_blocker_chain_idx
        -> Filter: ((h.blocking = false) and (h.chain_index = 0))
            -> Single-row index lookup on h using PRIMARY (id = jb.blocked_by_chain_id)
```

12. `UPDATE queuert_job j LEFT JOIN ( SELECT jb.job_id, COUNT(*) AS remaining FROM queuert_job_blocker jb LEFT JOIN`

```
-> Update j (immediate)
    -> Nested loop left join
        -> Filter: (j.`status` = 'blocked')
            -> Table scan on j
        -> Index lookup on r using <auto_key0> (job_id = j.id)
            -> Materialize
                -> Group aggregate: count(0)
                    -> Filter: (not((h.chain_status <=> 'completed')))
                        -> Nested loop left join
                            -> Covering index scan on jb using PRIMARY
                            -> Single-row index lookup on h using PRIMARY (id = jb.blocked_by_chain_id)
```

13. `UPDATE queuert_job j SET j.status = 'pending', j.scheduled_at = GREATEST(j.scheduled_at, UTC_TIMESTAMP(6)) WHE`

```
-> <not executable by iterator executor>
```

14. `UPDATE queuert_job j SET j.status = 'pending', j.scheduled_at = GREATEST(j.scheduled_at, UTC_TIMESTAMP(6)), j.`

```
-> Update j (immediate)
    -> Nested loop antijoin
        -> Filter: (j.`status` = 'running')
            -> Table scan on j
        -> Single-row index lookup on <subquery2> using <auto_distinct_key> (id = j.attempt_by)
            -> Materialize with deduplication
                -> Filter: (w.id is not null)
                    -> Covering index scan on w using queuert_worker_idx
```

15. `SELECT COUNT(*) AS count FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'que`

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
                -> Filter: (((col.`name` collate utf8mb3_tolower_ci) = 'last_attempt_error_text') and (0 <> can_access_column(sch.`name`,tbl.`name`,col.`name`)) and (0 <> is_visible_dd_object(tbl.hidden,(col.hidden not in ('Visible','User')),col.`options`)) and (col.collation_id is not null))
                    -> Single-row index lookup on col using table_id (table_id = tbl.id, name = 'last_attempt_error_text')
            -> Single-row index lookup on coll using PRIMARY (id = col.collation_id)
        -> Single-row covering index lookup on cs using PRIMARY (id = coll.character_set_id)
```

16. `SELECT COUNT(*) AS count FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'que`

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
                -> Filter: (((col.`name` collate utf8mb3_tolower_ci) = 'last_attempt_error') and (0 <> can_access_column(sch.`name`,tbl.`name`,col.`name`)) and (0 <> is_visible_dd_object(tbl.hidden,(col.hidden not in ('Visible','User')),col.`options`)) and (col.collation_id is not null))
                    -> Single-row index lookup on col using table_id (table_id = tbl.id, name = 'last_attempt_error')
            -> Single-row index lookup on coll using PRIMARY (id = col.collation_id)
        -> Single-row covering index lookup on cs using PRIMARY (id = coll.character_set_id)
```

17. `UPDATE queuert_job SET last_attempt_error_text = JSON_UNQUOTE(last_attempt_error), consecutive_failures = 1 WH`

```
-> <not executable by iterator executor>
```

18. `INSERT IGNORE INTO queuert_migration (name) VALUES (?)`

```
-> Insert into queuert_migration
    -> Rows fetched before execution
```

19. `DELETE FROM queuert_migration_lock WHERE id = 1 AND locked_by = ?`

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
                        -> Single-row index lookup on tbl using schema_id (schema_id = sch.id, name = 'queuert_schema_fence_v2')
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
                -> Filter: (((col.`name` collate utf8mb3_tolower_ci) = 'blocking') and (0 <> can_access_column(sch.`name`,tbl.`name`,col.`name`)) and (0 <> is_visible_dd_object(tbl.hidden,(col.hidden not in ('Visible','User')),col.`options`)) and (col.collation_id is not null))
                    -> Single-row index lookup on col using table_id (table_id = tbl.id, name = 'blocking')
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
                -> Filter: (((col.`name` collate utf8mb3_tolower_ci) = 'blockers_remaining') and (0 <> can_access_column(sch.`name`,tbl.`name`,col.`name`)) and (0 <> is_visible_dd_object(tbl.hidden,(col.hidden not in ('Visible','User')),col.`options`)) and (col.collation_id is not null))
                    -> Single-row index lookup on col using table_id (table_id = tbl.id, name = 'blockers_remaining')
            -> Single-row index lookup on coll using PRIMARY (id = col.collation_id)
        -> Single-row covering index lookup on cs using PRIMARY (id = coll.character_set_id)
```

8. `SELECT COUNT(*) AS count FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'que`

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
                -> Filter: (((col.`name` collate utf8mb3_tolower_ci) = 'last_reschedule_reason') and (0 <> can_access_column(sch.`name`,tbl.`name`,col.`name`)) and (0 <> is_visible_dd_object(tbl.hidden,(col.hidden not in ('Visible','User')),col.`options`)) and (col.collation_id is not null))
                    -> Single-row index lookup on col using table_id (table_id = tbl.id, name = 'last_reschedule_reason')
            -> Single-row index lookup on coll using PRIMARY (id = col.collation_id)
        -> Single-row covering index lookup on cs using PRIMARY (id = coll.character_set_id)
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
                    -> Filter: ((idx.`name` collate utf8mb3_tolower_ci) = 'queuert_chain_blocking_idx')
                        -> Single-row index lookup on idx using table_id (table_id = tbl.id, name = 'queuert_chain_blocking_idx')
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
                    -> Filter: ((idx.`name` collate utf8mb3_tolower_ci) = 'queuert_job_failing_idx')
                        -> Single-row index lookup on idx using table_id (table_id = tbl.id, name = 'queuert_job_failing_idx')
                -> Filter: (0 <> is_visible_dd_object(tbl.hidden,((0 <> idx.hidden) or (0 <> icu.hidden)),idx.`options`))
                    -> Covering index lookup on icu using index_id_2 (index_id = idx.id)
            -> Single-row index lookup on col using PRIMARY (id = icu.column_id)
        -> Filter: ((idx.`name` = stat.index_name) and (col.`name` = stat.`column_name`))
            -> Single-row covering index lookup on stat using schema_name (schema_name = database(), table_name = 'queuert_job', index_name = idx.`name`, column_name = col.`name`)
```

11. `UPDATE queuert_job h SET h.blocking = TRUE WHERE h.chain_index = 0 AND h.blocking = FALSE AND h.id IN (SELECT `

```
-> Update h (immediate)
    -> Nested loop semijoin (FirstMatch)
        -> Filter: ((h.blocking = false) and (h.chain_index = 0))
            -> Table scan on h
        -> Covering index lookup on jb using queuert_job_blocker_chain_idx (blocked_by_chain_id = h.id)
```

12. `UPDATE queuert_job j LEFT JOIN ( SELECT jb.job_id, COUNT(*) AS remaining FROM queuert_job_blocker jb LEFT JOIN`

```
-> Update j (immediate)
    -> Nested loop left join
        -> Filter: (j.`status` = 'blocked')
            -> Table scan on j
        -> Index lookup on r using <auto_key0> (job_id = j.id)
            -> Materialize
                -> Group aggregate: count(0)
                    -> Filter: (not((h.chain_status <=> 'completed')))
                        -> Nested loop left join
                            -> Covering index scan on jb using PRIMARY
                            -> Single-row index lookup on h using PRIMARY (id = jb.blocked_by_chain_id)
```

13. `UPDATE queuert_job j SET j.status = 'pending', j.scheduled_at = GREATEST(j.scheduled_at, UTC_TIMESTAMP(6)) WHE`

```
-> <not executable by iterator executor>
```

14. `UPDATE queuert_job j SET j.status = 'pending', j.scheduled_at = GREATEST(j.scheduled_at, UTC_TIMESTAMP(6)), j.`

```
-> Update j (immediate)
    -> Nested loop antijoin
        -> Filter: (j.`status` = 'running')
            -> Table scan on j
        -> Single-row index lookup on <subquery2> using <auto_distinct_key> (id = j.attempt_by)
            -> Materialize with deduplication
                -> Filter: (w.id is not null)
                    -> Covering index scan on w using queuert_worker_idx
```

15. `SELECT COUNT(*) AS count FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'que`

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
                -> Filter: (((col.`name` collate utf8mb3_tolower_ci) = 'last_attempt_error_text') and (0 <> can_access_column(sch.`name`,tbl.`name`,col.`name`)) and (0 <> is_visible_dd_object(tbl.hidden,(col.hidden not in ('Visible','User')),col.`options`)) and (col.collation_id is not null))
                    -> Single-row index lookup on col using table_id (table_id = tbl.id, name = 'last_attempt_error_text')
            -> Single-row index lookup on coll using PRIMARY (id = col.collation_id)
        -> Single-row covering index lookup on cs using PRIMARY (id = coll.character_set_id)
```

16. `SELECT COUNT(*) AS count FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'que`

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
                -> Filter: (((col.`name` collate utf8mb3_tolower_ci) = 'last_attempt_error') and (0 <> can_access_column(sch.`name`,tbl.`name`,col.`name`)) and (0 <> is_visible_dd_object(tbl.hidden,(col.hidden not in ('Visible','User')),col.`options`)) and (col.collation_id is not null))
                    -> Single-row index lookup on col using table_id (table_id = tbl.id, name = 'last_attempt_error')
            -> Single-row index lookup on coll using PRIMARY (id = col.collation_id)
        -> Single-row covering index lookup on cs using PRIMARY (id = coll.character_set_id)
```

17. `UPDATE queuert_job SET last_attempt_error_text = JSON_UNQUOTE(last_attempt_error), consecutive_failures = 1 WH`

```
-> <not executable by iterator executor>
```

18. `INSERT IGNORE INTO queuert_migration (name) VALUES (?)`

```
-> Insert into queuert_migration
    -> Rows fetched before execution
```

19. `DELETE FROM queuert_migration_lock WHERE id = 1 AND locked_by = ?`

```
-> <not executable by iterator executor>
```

## Scale 10, schema v1 writers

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
                        -> Single-row index lookup on tbl using schema_id (schema_id = sch.id, name = 'queuert_schema_fence_v2')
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
                -> Filter: (((col.`name` collate utf8mb3_tolower_ci) = 'blocking') and (0 <> can_access_column(sch.`name`,tbl.`name`,col.`name`)) and (0 <> is_visible_dd_object(tbl.hidden,(col.hidden not in ('Visible','User')),col.`options`)) and (col.collation_id is not null))
                    -> Single-row index lookup on col using table_id (table_id = tbl.id, name = 'blocking')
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
                -> Filter: (((col.`name` collate utf8mb3_tolower_ci) = 'blockers_remaining') and (0 <> can_access_column(sch.`name`,tbl.`name`,col.`name`)) and (0 <> is_visible_dd_object(tbl.hidden,(col.hidden not in ('Visible','User')),col.`options`)) and (col.collation_id is not null))
                    -> Single-row index lookup on col using table_id (table_id = tbl.id, name = 'blockers_remaining')
            -> Single-row index lookup on coll using PRIMARY (id = col.collation_id)
        -> Single-row covering index lookup on cs using PRIMARY (id = coll.character_set_id)
```

8. `SELECT COUNT(*) AS count FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'que`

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
                -> Filter: (((col.`name` collate utf8mb3_tolower_ci) = 'last_reschedule_reason') and (0 <> can_access_column(sch.`name`,tbl.`name`,col.`name`)) and (0 <> is_visible_dd_object(tbl.hidden,(col.hidden not in ('Visible','User')),col.`options`)) and (col.collation_id is not null))
                    -> Single-row index lookup on col using table_id (table_id = tbl.id, name = 'last_reschedule_reason')
            -> Single-row index lookup on coll using PRIMARY (id = col.collation_id)
        -> Single-row covering index lookup on cs using PRIMARY (id = coll.character_set_id)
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
                    -> Filter: ((idx.`name` collate utf8mb3_tolower_ci) = 'queuert_chain_blocking_idx')
                        -> Single-row index lookup on idx using table_id (table_id = tbl.id, name = 'queuert_chain_blocking_idx')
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
                    -> Filter: ((idx.`name` collate utf8mb3_tolower_ci) = 'queuert_job_failing_idx')
                        -> Single-row index lookup on idx using table_id (table_id = tbl.id, name = 'queuert_job_failing_idx')
                -> Filter: (0 <> is_visible_dd_object(tbl.hidden,((0 <> idx.hidden) or (0 <> icu.hidden)),idx.`options`))
                    -> Index lookup on icu using index_id (index_id = idx.id)
            -> Single-row index lookup on col using PRIMARY (id = icu.column_id)
        -> Filter: ((idx.`name` = stat.index_name) and (col.`name` = stat.`column_name`))
            -> Single-row covering index lookup on stat using schema_name (schema_name = database(), table_name = 'queuert_job', index_name = idx.`name`, column_name = col.`name`)
```

11. `UPDATE queuert_job h SET h.blocking = TRUE WHERE h.chain_index = 0 AND h.blocking = FALSE AND h.id IN (SELECT `

```
-> Update h (immediate)
    -> Nested loop semijoin (FirstMatch)
        -> Filter: ((h.blocking = false) and (h.chain_index = 0))
            -> Table scan on h
        -> Covering index lookup on jb using queuert_job_blocker_chain_idx (blocked_by_chain_id = h.id)
```

12. `UPDATE queuert_job j LEFT JOIN ( SELECT jb.job_id, COUNT(*) AS remaining FROM queuert_job_blocker jb LEFT JOIN`

```
-> Update j (immediate)
    -> Nested loop left join
        -> Filter: (j.`status` = 'blocked')
            -> Table scan on j
        -> Index lookup on r using <auto_key0> (job_id = j.id)
            -> Materialize
                -> Group aggregate: count(0)
                    -> Filter: (not((h.chain_status <=> 'completed')))
                        -> Nested loop left join
                            -> Covering index scan on jb using PRIMARY
                            -> Single-row index lookup on h using PRIMARY (id = jb.blocked_by_chain_id)
```

13. `UPDATE queuert_job j SET j.status = 'pending', j.scheduled_at = GREATEST(j.scheduled_at, UTC_TIMESTAMP(6)) WHE`

```
-> <not executable by iterator executor>
```

14. `UPDATE queuert_job j SET j.status = 'pending', j.scheduled_at = GREATEST(j.scheduled_at, UTC_TIMESTAMP(6)), j.`

```
-> Update j (immediate)
    -> Nested loop antijoin
        -> Filter: (j.`status` = 'running')
            -> Table scan on j
        -> Single-row index lookup on <subquery2> using <auto_distinct_key> (id = j.attempt_by)
            -> Materialize with deduplication
                -> Filter: (w.id is not null)
                    -> Covering index scan on w using queuert_worker_idx
```

15. `SELECT COUNT(*) AS count FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'que`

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
                -> Filter: (((col.`name` collate utf8mb3_tolower_ci) = 'last_attempt_error_text') and (0 <> can_access_column(sch.`name`,tbl.`name`,col.`name`)) and (0 <> is_visible_dd_object(tbl.hidden,(col.hidden not in ('Visible','User')),col.`options`)) and (col.collation_id is not null))
                    -> Single-row index lookup on col using table_id (table_id = tbl.id, name = 'last_attempt_error_text')
            -> Single-row index lookup on coll using PRIMARY (id = col.collation_id)
        -> Single-row covering index lookup on cs using PRIMARY (id = coll.character_set_id)
```

16. `SELECT COUNT(*) AS count FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'que`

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
                -> Filter: (((col.`name` collate utf8mb3_tolower_ci) = 'last_attempt_error') and (0 <> can_access_column(sch.`name`,tbl.`name`,col.`name`)) and (0 <> is_visible_dd_object(tbl.hidden,(col.hidden not in ('Visible','User')),col.`options`)) and (col.collation_id is not null))
                    -> Single-row index lookup on col using table_id (table_id = tbl.id, name = 'last_attempt_error')
            -> Single-row index lookup on coll using PRIMARY (id = col.collation_id)
        -> Single-row covering index lookup on cs using PRIMARY (id = coll.character_set_id)
```

17. `UPDATE queuert_job SET last_attempt_error_text = JSON_UNQUOTE(last_attempt_error), consecutive_failures = 1 WH`

```
-> <not executable by iterator executor>
```

18. `INSERT IGNORE INTO queuert_migration (name) VALUES (?)`

```
-> Insert into queuert_migration
    -> Rows fetched before execution
```

19. `DELETE FROM queuert_migration_lock WHERE id = 1 AND locked_by = ?`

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
                        -> Single-row index lookup on tbl using schema_id (schema_id = sch.id, name = 'queuert_schema_fence_v2')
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
                -> Filter: (((col.`name` collate utf8mb3_tolower_ci) = 'blocking') and (0 <> can_access_column(sch.`name`,tbl.`name`,col.`name`)) and (0 <> is_visible_dd_object(tbl.hidden,(col.hidden not in ('Visible','User')),col.`options`)) and (col.collation_id is not null))
                    -> Single-row index lookup on col using table_id (table_id = tbl.id, name = 'blocking')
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
                -> Filter: (((col.`name` collate utf8mb3_tolower_ci) = 'blockers_remaining') and (0 <> can_access_column(sch.`name`,tbl.`name`,col.`name`)) and (0 <> is_visible_dd_object(tbl.hidden,(col.hidden not in ('Visible','User')),col.`options`)) and (col.collation_id is not null))
                    -> Single-row index lookup on col using table_id (table_id = tbl.id, name = 'blockers_remaining')
            -> Single-row index lookup on coll using PRIMARY (id = col.collation_id)
        -> Single-row covering index lookup on cs using PRIMARY (id = coll.character_set_id)
```

8. `SELECT COUNT(*) AS count FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'que`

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
                -> Filter: (((col.`name` collate utf8mb3_tolower_ci) = 'last_reschedule_reason') and (0 <> can_access_column(sch.`name`,tbl.`name`,col.`name`)) and (0 <> is_visible_dd_object(tbl.hidden,(col.hidden not in ('Visible','User')),col.`options`)) and (col.collation_id is not null))
                    -> Single-row index lookup on col using table_id (table_id = tbl.id, name = 'last_reschedule_reason')
            -> Single-row index lookup on coll using PRIMARY (id = col.collation_id)
        -> Single-row covering index lookup on cs using PRIMARY (id = coll.character_set_id)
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
                        -> Filter: ((idx.`name` collate utf8mb3_tolower_ci) = 'queuert_chain_blocking_idx')
                            -> Single-row index lookup on idx using table_id (table_id = tbl.id, name = 'queuert_chain_blocking_idx')
                    -> Single-row covering index lookup on coll using PRIMARY (id = tbl.collation_id)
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
                        -> Filter: ((idx.`name` collate utf8mb3_tolower_ci) = 'queuert_job_failing_idx')
                            -> Single-row index lookup on idx using table_id (table_id = tbl.id, name = 'queuert_job_failing_idx')
                    -> Single-row covering index lookup on coll using PRIMARY (id = tbl.collation_id)
                -> Filter: (0 <> is_visible_dd_object(tbl.hidden,((0 <> idx.hidden) or (0 <> icu.hidden)),idx.`options`))
                    -> Covering index lookup on icu using index_id_2 (index_id = idx.id)
            -> Single-row index lookup on col using PRIMARY (id = icu.column_id)
        -> Filter: ((idx.`name` = stat.index_name) and (col.`name` = stat.`column_name`))
            -> Single-row covering index lookup on stat using schema_name (schema_name = database(), table_name = 'queuert_job', index_name = idx.`name`, column_name = col.`name`)
```

11. `UPDATE queuert_job h SET h.blocking = TRUE WHERE h.chain_index = 0 AND h.blocking = FALSE AND h.id IN (SELECT `

```
-> Update h (immediate)
    -> Nested loop semijoin (FirstMatch)
        -> Filter: ((h.blocking = false) and (h.chain_index = 0))
            -> Table scan on h
        -> Covering index lookup on jb using queuert_job_blocker_chain_idx (blocked_by_chain_id = h.id)
```

12. `UPDATE queuert_job j LEFT JOIN ( SELECT jb.job_id, COUNT(*) AS remaining FROM queuert_job_blocker jb LEFT JOIN`

```
-> Update j (immediate)
    -> Nested loop left join
        -> Filter: (j.`status` = 'blocked')
            -> Table scan on j
        -> Index lookup on r using <auto_key0> (job_id = j.id)
            -> Materialize
                -> Group aggregate: count(0)
                    -> Filter: (not((h.chain_status <=> 'completed')))
                        -> Nested loop left join
                            -> Covering index scan on jb using PRIMARY
                            -> Single-row index lookup on h using PRIMARY (id = jb.blocked_by_chain_id)
```

13. `UPDATE queuert_job j SET j.status = 'pending', j.scheduled_at = GREATEST(j.scheduled_at, UTC_TIMESTAMP(6)) WHE`

```
-> <not executable by iterator executor>
```

14. `UPDATE queuert_job j SET j.status = 'pending', j.scheduled_at = GREATEST(j.scheduled_at, UTC_TIMESTAMP(6)), j.`

```
-> Update j (immediate)
    -> Nested loop antijoin
        -> Filter: (j.`status` = 'running')
            -> Table scan on j
        -> Single-row index lookup on <subquery2> using <auto_distinct_key> (id = j.attempt_by)
            -> Materialize with deduplication
                -> Filter: (w.id is not null)
                    -> Covering index scan on w using queuert_worker_idx
```

15. `SELECT COUNT(*) AS count FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'que`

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
                -> Filter: (((col.`name` collate utf8mb3_tolower_ci) = 'last_attempt_error_text') and (0 <> can_access_column(sch.`name`,tbl.`name`,col.`name`)) and (0 <> is_visible_dd_object(tbl.hidden,(col.hidden not in ('Visible','User')),col.`options`)) and (col.collation_id is not null))
                    -> Single-row index lookup on col using table_id (table_id = tbl.id, name = 'last_attempt_error_text')
            -> Single-row index lookup on coll using PRIMARY (id = col.collation_id)
        -> Single-row covering index lookup on cs using PRIMARY (id = coll.character_set_id)
```

16. `SELECT COUNT(*) AS count FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'que`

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
                -> Filter: (((col.`name` collate utf8mb3_tolower_ci) = 'last_attempt_error') and (0 <> can_access_column(sch.`name`,tbl.`name`,col.`name`)) and (0 <> is_visible_dd_object(tbl.hidden,(col.hidden not in ('Visible','User')),col.`options`)) and (col.collation_id is not null))
                    -> Single-row index lookup on col using table_id (table_id = tbl.id, name = 'last_attempt_error')
            -> Single-row index lookup on coll using PRIMARY (id = col.collation_id)
        -> Single-row covering index lookup on cs using PRIMARY (id = coll.character_set_id)
```

17. `UPDATE queuert_job SET last_attempt_error_text = JSON_UNQUOTE(last_attempt_error), consecutive_failures = 1 WH`

```
-> <not executable by iterator executor>
```

18. `INSERT IGNORE INTO queuert_migration (name) VALUES (?)`

```
-> Insert into queuert_migration
    -> Rows fetched before execution
```

19. `DELETE FROM queuert_migration_lock WHERE id = 1 AND locked_by = ?`

```
-> <not executable by iterator executor>
```

## Scale 100, schema v1 writers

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
                        -> Single-row index lookup on tbl using schema_id (schema_id = sch.id, name = 'queuert_schema_fence_v2')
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
                -> Filter: (((col.`name` collate utf8mb3_tolower_ci) = 'blocking') and (0 <> can_access_column(sch.`name`,tbl.`name`,col.`name`)) and (0 <> is_visible_dd_object(tbl.hidden,(col.hidden not in ('Visible','User')),col.`options`)) and (col.collation_id is not null))
                    -> Single-row index lookup on col using table_id (table_id = tbl.id, name = 'blocking')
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
                -> Filter: (((col.`name` collate utf8mb3_tolower_ci) = 'blockers_remaining') and (0 <> can_access_column(sch.`name`,tbl.`name`,col.`name`)) and (0 <> is_visible_dd_object(tbl.hidden,(col.hidden not in ('Visible','User')),col.`options`)) and (col.collation_id is not null))
                    -> Single-row index lookup on col using table_id (table_id = tbl.id, name = 'blockers_remaining')
            -> Single-row index lookup on coll using PRIMARY (id = col.collation_id)
        -> Single-row covering index lookup on cs using PRIMARY (id = coll.character_set_id)
```

8. `SELECT COUNT(*) AS count FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'que`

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
                -> Filter: (((col.`name` collate utf8mb3_tolower_ci) = 'last_reschedule_reason') and (0 <> can_access_column(sch.`name`,tbl.`name`,col.`name`)) and (0 <> is_visible_dd_object(tbl.hidden,(col.hidden not in ('Visible','User')),col.`options`)) and (col.collation_id is not null))
                    -> Single-row index lookup on col using table_id (table_id = tbl.id, name = 'last_reschedule_reason')
            -> Single-row index lookup on coll using PRIMARY (id = col.collation_id)
        -> Single-row covering index lookup on cs using PRIMARY (id = coll.character_set_id)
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
                        -> Filter: ((idx.`name` collate utf8mb3_tolower_ci) = 'queuert_chain_blocking_idx')
                            -> Single-row index lookup on idx using table_id (table_id = tbl.id, name = 'queuert_chain_blocking_idx')
                    -> Single-row covering index lookup on coll using PRIMARY (id = tbl.collation_id)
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
                        -> Filter: ((idx.`name` collate utf8mb3_tolower_ci) = 'queuert_job_failing_idx')
                            -> Single-row index lookup on idx using table_id (table_id = tbl.id, name = 'queuert_job_failing_idx')
                    -> Single-row covering index lookup on coll using PRIMARY (id = tbl.collation_id)
                -> Filter: (0 <> is_visible_dd_object(tbl.hidden,((0 <> idx.hidden) or (0 <> icu.hidden)),idx.`options`))
                    -> Index lookup on icu using index_id (index_id = idx.id)
            -> Single-row index lookup on col using PRIMARY (id = icu.column_id)
        -> Filter: ((idx.`name` = stat.index_name) and (col.`name` = stat.`column_name`))
            -> Single-row covering index lookup on stat using schema_name (schema_name = database(), table_name = 'queuert_job', index_name = idx.`name`, column_name = col.`name`)
```

11. `UPDATE queuert_job h SET h.blocking = TRUE WHERE h.chain_index = 0 AND h.blocking = FALSE AND h.id IN (SELECT `

```
-> Update h (immediate)
    -> Nested loop semijoin (FirstMatch)
        -> Filter: ((h.blocking = false) and (h.chain_index = 0))
            -> Table scan on h
        -> Covering index lookup on jb using queuert_job_blocker_chain_idx (blocked_by_chain_id = h.id)
```

12. `UPDATE queuert_job j LEFT JOIN ( SELECT jb.job_id, COUNT(*) AS remaining FROM queuert_job_blocker jb LEFT JOIN`

```
-> Update j (immediate)
    -> Nested loop left join
        -> Filter: (j.`status` = 'blocked')
            -> Table scan on j
        -> Index lookup on r using <auto_key0> (job_id = j.id)
            -> Materialize
                -> Group aggregate: count(0)
                    -> Filter: (not((h.chain_status <=> 'completed')))
                        -> Nested loop left join
                            -> Covering index scan on jb using PRIMARY
                            -> Single-row index lookup on h using PRIMARY (id = jb.blocked_by_chain_id)
```

13. `UPDATE queuert_migration_lock SET locked_until = UTC_TIMESTAMP(6) + INTERVAL ROUND(? * 1000) MICROSECOND WHERE`

```
-> <not executable by iterator executor>
```

14. `UPDATE queuert_job j SET j.status = 'pending', j.scheduled_at = GREATEST(j.scheduled_at, UTC_TIMESTAMP(6)) WHE`

```
-> <not executable by iterator executor>
```

15. `UPDATE queuert_job j SET j.status = 'pending', j.scheduled_at = GREATEST(j.scheduled_at, UTC_TIMESTAMP(6)), j.`

```
-> Update j (immediate)
    -> Nested loop antijoin
        -> Filter: (j.`status` = 'running')
            -> Table scan on j
        -> Single-row index lookup on <subquery2> using <auto_distinct_key> (id = j.attempt_by)
            -> Materialize with deduplication
                -> Filter: (w.id is not null)
                    -> Covering index scan on w using queuert_worker_idx
```

16. `SELECT COUNT(*) AS count FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'que`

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
                -> Filter: (((col.`name` collate utf8mb3_tolower_ci) = 'last_attempt_error_text') and (0 <> can_access_column(sch.`name`,tbl.`name`,col.`name`)) and (0 <> is_visible_dd_object(tbl.hidden,(col.hidden not in ('Visible','User')),col.`options`)) and (col.collation_id is not null))
                    -> Single-row index lookup on col using table_id (table_id = tbl.id, name = 'last_attempt_error_text')
            -> Single-row index lookup on coll using PRIMARY (id = col.collation_id)
        -> Single-row covering index lookup on cs using PRIMARY (id = coll.character_set_id)
```

17. `SELECT COUNT(*) AS count FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'que`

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
                -> Filter: (((col.`name` collate utf8mb3_tolower_ci) = 'last_attempt_error') and (0 <> can_access_column(sch.`name`,tbl.`name`,col.`name`)) and (0 <> is_visible_dd_object(tbl.hidden,(col.hidden not in ('Visible','User')),col.`options`)) and (col.collation_id is not null))
                    -> Single-row index lookup on col using table_id (table_id = tbl.id, name = 'last_attempt_error')
            -> Single-row index lookup on coll using PRIMARY (id = col.collation_id)
        -> Single-row covering index lookup on cs using PRIMARY (id = coll.character_set_id)
```

18. `UPDATE queuert_job SET last_attempt_error_text = JSON_UNQUOTE(last_attempt_error), consecutive_failures = 1 WH`

```
-> <not executable by iterator executor>
```

19. `INSERT IGNORE INTO queuert_migration (name) VALUES (?)`

```
-> Insert into queuert_migration
    -> Rows fetched before execution
```

20. `DELETE FROM queuert_migration_lock WHERE id = 1 AND locked_by = ?`

```
-> <not executable by iterator executor>
```

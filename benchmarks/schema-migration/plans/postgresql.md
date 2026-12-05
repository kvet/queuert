# Schema migration 003_schema_v3 plans on PostgreSQL

Plans of every statement the migration to 003_schema_v3 runs, per run, in the order each first runs, planned in its transaction just before it runs, without cost and row estimates, and with IDs and timestamps replaced by placeholders. Rerun `pnpm start:postgres` after a migration change and review the diff.

## Scale 1

1. `SELECT to_regnamespace('public') IS NOT NULL AS schema_exists, to_regclass('public.queuert_migration') IS NOT `

```
Result
```

2. `INSERT INTO public.queuert_migration_lock AS l (id, locked_by, locked_until) VALUES (1, $1, now() + ($2::doubl`

```
Insert on queuert_migration_lock l
  Conflict Resolution: UPDATE
  Conflict Arbiter Indexes: queuert_migration_lock_pkey
  Conflict Filter: (l.locked_until <= now())
  ->  Result
```

3. `SELECT name FROM public.queuert_migration ORDER BY name`

```
Sort
  Sort Key: name
  ->  Seq Scan on queuert_migration
```

4. `SELECT EXISTS ( SELECT 1 FROM pg_catalog.pg_index i JOIN pg_catalog.pg_attribute a ON a.attrelid = i.indrelid `

```
Result
  InitPlan 1
    ->  Nested Loop
          ->  Index Scan using pg_index_indexrelid_index on pg_index i
                Index Cond: (indexrelid = (to_regclass('public.queuert_job_pending_idx'::text))::oid)
          ->  Index Scan using pg_attribute_relid_attnam_index on pg_attribute a
                Index Cond: ((attrelid = i.indrelid) AND (attname = 'priority'::name))
                Filter: (attnum = ANY ((i.indkey)::smallint[]))
```

5. `SELECT EXISTS ( SELECT 1 FROM pg_catalog.pg_index WHERE indexrelid = to_regclass('public.queuert_job_pending_v`

```
Result
  InitPlan 1
    ->  Index Scan using pg_index_indexrelid_index on pg_index
          Index Cond: (indexrelid = (to_regclass('public.queuert_job_pending_v3_idx'::text))::oid)
          Filter: (NOT indisvalid)
```

6. `SELECT to_regclass('public.queuert_job_pending_v3_idx') IS NOT NULL AS staged`

```
Result
```

7. `INSERT INTO public.queuert_migration (name) VALUES ($1) ON CONFLICT (name) DO NOTHING`

```
Insert on queuert_migration
  Conflict Resolution: NOTHING
  Conflict Arbiter Indexes: queuert_migration_pkey
  ->  Result
```

8. `DELETE FROM public.queuert_migration_lock WHERE id = 1 AND locked_by = $1`

```
Delete on queuert_migration_lock
  ->  Seq Scan on queuert_migration_lock
        Filter: ((id = 1) AND (locked_by = '<uuid>'::text))
```

## Scale 1, 0.19 writers

1. `SELECT to_regnamespace('public') IS NOT NULL AS schema_exists, to_regclass('public.queuert_migration') IS NOT `

```
Result
```

2. `INSERT INTO public.queuert_migration_lock AS l (id, locked_by, locked_until) VALUES (1, $1, now() + ($2::doubl`

```
Insert on queuert_migration_lock l
  Conflict Resolution: UPDATE
  Conflict Arbiter Indexes: queuert_migration_lock_pkey
  Conflict Filter: (l.locked_until <= now())
  ->  Result
```

3. `SELECT name FROM public.queuert_migration ORDER BY name`

```
Sort
  Sort Key: name
  ->  Seq Scan on queuert_migration
```

4. `SELECT EXISTS ( SELECT 1 FROM pg_catalog.pg_index i JOIN pg_catalog.pg_attribute a ON a.attrelid = i.indrelid `

```
Result
  InitPlan 1
    ->  Nested Loop
          ->  Index Scan using pg_index_indexrelid_index on pg_index i
                Index Cond: (indexrelid = (to_regclass('public.queuert_job_pending_idx'::text))::oid)
          ->  Index Scan using pg_attribute_relid_attnam_index on pg_attribute a
                Index Cond: ((attrelid = i.indrelid) AND (attname = 'priority'::name))
                Filter: (attnum = ANY ((i.indkey)::smallint[]))
```

5. `SELECT EXISTS ( SELECT 1 FROM pg_catalog.pg_index WHERE indexrelid = to_regclass('public.queuert_job_pending_v`

```
Result
  InitPlan 1
    ->  Index Scan using pg_index_indexrelid_index on pg_index
          Index Cond: (indexrelid = (to_regclass('public.queuert_job_pending_v3_idx'::text))::oid)
          Filter: (NOT indisvalid)
```

6. `SELECT to_regclass('public.queuert_job_pending_v3_idx') IS NOT NULL AS staged`

```
Result
```

7. `INSERT INTO public.queuert_migration (name) VALUES ($1) ON CONFLICT (name) DO NOTHING`

```
Insert on queuert_migration
  Conflict Resolution: NOTHING
  Conflict Arbiter Indexes: queuert_migration_pkey
  ->  Result
```

8. `DELETE FROM public.queuert_migration_lock WHERE id = 1 AND locked_by = $1`

```
Delete on queuert_migration_lock
  ->  Seq Scan on queuert_migration_lock
        Filter: ((id = 1) AND (locked_by = '<uuid>'::text))
```

## Scale 10

1. `SELECT to_regnamespace('public') IS NOT NULL AS schema_exists, to_regclass('public.queuert_migration') IS NOT `

```
Result
```

2. `INSERT INTO public.queuert_migration_lock AS l (id, locked_by, locked_until) VALUES (1, $1, now() + ($2::doubl`

```
Insert on queuert_migration_lock l
  Conflict Resolution: UPDATE
  Conflict Arbiter Indexes: queuert_migration_lock_pkey
  Conflict Filter: (l.locked_until <= now())
  ->  Result
```

3. `SELECT name FROM public.queuert_migration ORDER BY name`

```
Sort
  Sort Key: name
  ->  Seq Scan on queuert_migration
```

4. `SELECT EXISTS ( SELECT 1 FROM pg_catalog.pg_index i JOIN pg_catalog.pg_attribute a ON a.attrelid = i.indrelid `

```
Result
  InitPlan 1
    ->  Nested Loop
          ->  Index Scan using pg_index_indexrelid_index on pg_index i
                Index Cond: (indexrelid = (to_regclass('public.queuert_job_pending_idx'::text))::oid)
          ->  Index Scan using pg_attribute_relid_attnam_index on pg_attribute a
                Index Cond: ((attrelid = i.indrelid) AND (attname = 'priority'::name))
                Filter: (attnum = ANY ((i.indkey)::smallint[]))
```

5. `SELECT EXISTS ( SELECT 1 FROM pg_catalog.pg_index WHERE indexrelid = to_regclass('public.queuert_job_pending_v`

```
Result
  InitPlan 1
    ->  Index Scan using pg_index_indexrelid_index on pg_index
          Index Cond: (indexrelid = (to_regclass('public.queuert_job_pending_v3_idx'::text))::oid)
          Filter: (NOT indisvalid)
```

6. `SELECT to_regclass('public.queuert_job_pending_v3_idx') IS NOT NULL AS staged`

```
Result
```

7. `INSERT INTO public.queuert_migration (name) VALUES ($1) ON CONFLICT (name) DO NOTHING`

```
Insert on queuert_migration
  Conflict Resolution: NOTHING
  Conflict Arbiter Indexes: queuert_migration_pkey
  ->  Result
```

8. `DELETE FROM public.queuert_migration_lock WHERE id = 1 AND locked_by = $1`

```
Delete on queuert_migration_lock
  ->  Seq Scan on queuert_migration_lock
        Filter: ((id = 1) AND (locked_by = '<uuid>'::text))
```

## Scale 10, 0.19 writers

1. `SELECT to_regnamespace('public') IS NOT NULL AS schema_exists, to_regclass('public.queuert_migration') IS NOT `

```
Result
```

2. `INSERT INTO public.queuert_migration_lock AS l (id, locked_by, locked_until) VALUES (1, $1, now() + ($2::doubl`

```
Insert on queuert_migration_lock l
  Conflict Resolution: UPDATE
  Conflict Arbiter Indexes: queuert_migration_lock_pkey
  Conflict Filter: (l.locked_until <= now())
  ->  Result
```

3. `SELECT name FROM public.queuert_migration ORDER BY name`

```
Sort
  Sort Key: name
  ->  Seq Scan on queuert_migration
```

4. `SELECT EXISTS ( SELECT 1 FROM pg_catalog.pg_index i JOIN pg_catalog.pg_attribute a ON a.attrelid = i.indrelid `

```
Result
  InitPlan 1
    ->  Nested Loop
          ->  Index Scan using pg_index_indexrelid_index on pg_index i
                Index Cond: (indexrelid = (to_regclass('public.queuert_job_pending_idx'::text))::oid)
          ->  Index Scan using pg_attribute_relid_attnam_index on pg_attribute a
                Index Cond: ((attrelid = i.indrelid) AND (attname = 'priority'::name))
                Filter: (attnum = ANY ((i.indkey)::smallint[]))
```

5. `SELECT EXISTS ( SELECT 1 FROM pg_catalog.pg_index WHERE indexrelid = to_regclass('public.queuert_job_pending_v`

```
Result
  InitPlan 1
    ->  Index Scan using pg_index_indexrelid_index on pg_index
          Index Cond: (indexrelid = (to_regclass('public.queuert_job_pending_v3_idx'::text))::oid)
          Filter: (NOT indisvalid)
```

6. `SELECT to_regclass('public.queuert_job_pending_v3_idx') IS NOT NULL AS staged`

```
Result
```

7. `INSERT INTO public.queuert_migration (name) VALUES ($1) ON CONFLICT (name) DO NOTHING`

```
Insert on queuert_migration
  Conflict Resolution: NOTHING
  Conflict Arbiter Indexes: queuert_migration_pkey
  ->  Result
```

8. `DELETE FROM public.queuert_migration_lock WHERE id = 1 AND locked_by = $1`

```
Delete on queuert_migration_lock
  ->  Seq Scan on queuert_migration_lock
        Filter: ((id = 1) AND (locked_by = '<uuid>'::text))
```

## Scale 100

1. `SELECT to_regnamespace('public') IS NOT NULL AS schema_exists, to_regclass('public.queuert_migration') IS NOT `

```
Result
```

2. `INSERT INTO public.queuert_migration_lock AS l (id, locked_by, locked_until) VALUES (1, $1, now() + ($2::doubl`

```
Insert on queuert_migration_lock l
  Conflict Resolution: UPDATE
  Conflict Arbiter Indexes: queuert_migration_lock_pkey
  Conflict Filter: (l.locked_until <= now())
  ->  Result
```

3. `SELECT name FROM public.queuert_migration ORDER BY name`

```
Sort
  Sort Key: name
  ->  Seq Scan on queuert_migration
```

4. `SELECT EXISTS ( SELECT 1 FROM pg_catalog.pg_index i JOIN pg_catalog.pg_attribute a ON a.attrelid = i.indrelid `

```
Result
  InitPlan 1
    ->  Nested Loop
          ->  Index Scan using pg_index_indexrelid_index on pg_index i
                Index Cond: (indexrelid = (to_regclass('public.queuert_job_pending_idx'::text))::oid)
          ->  Index Scan using pg_attribute_relid_attnam_index on pg_attribute a
                Index Cond: ((attrelid = i.indrelid) AND (attname = 'priority'::name))
                Filter: (attnum = ANY ((i.indkey)::smallint[]))
```

5. `SELECT EXISTS ( SELECT 1 FROM pg_catalog.pg_index WHERE indexrelid = to_regclass('public.queuert_job_pending_v`

```
Result
  InitPlan 1
    ->  Index Scan using pg_index_indexrelid_index on pg_index
          Index Cond: (indexrelid = (to_regclass('public.queuert_job_pending_v3_idx'::text))::oid)
          Filter: (NOT indisvalid)
```

6. `SELECT to_regclass('public.queuert_job_pending_v3_idx') IS NOT NULL AS staged`

```
Result
```

7. `INSERT INTO public.queuert_migration (name) VALUES ($1) ON CONFLICT (name) DO NOTHING`

```
Insert on queuert_migration
  Conflict Resolution: NOTHING
  Conflict Arbiter Indexes: queuert_migration_pkey
  ->  Result
```

8. `DELETE FROM public.queuert_migration_lock WHERE id = 1 AND locked_by = $1`

```
Delete on queuert_migration_lock
  ->  Seq Scan on queuert_migration_lock
        Filter: ((id = 1) AND (locked_by = '<uuid>'::text))
```

## Scale 100, 0.19 writers

1. `SELECT to_regnamespace('public') IS NOT NULL AS schema_exists, to_regclass('public.queuert_migration') IS NOT `

```
Result
```

2. `INSERT INTO public.queuert_migration_lock AS l (id, locked_by, locked_until) VALUES (1, $1, now() + ($2::doubl`

```
Insert on queuert_migration_lock l
  Conflict Resolution: UPDATE
  Conflict Arbiter Indexes: queuert_migration_lock_pkey
  Conflict Filter: (l.locked_until <= now())
  ->  Result
```

3. `SELECT name FROM public.queuert_migration ORDER BY name`

```
Sort
  Sort Key: name
  ->  Seq Scan on queuert_migration
```

4. `SELECT EXISTS ( SELECT 1 FROM pg_catalog.pg_index i JOIN pg_catalog.pg_attribute a ON a.attrelid = i.indrelid `

```
Result
  InitPlan 1
    ->  Nested Loop
          ->  Index Scan using pg_index_indexrelid_index on pg_index i
                Index Cond: (indexrelid = (to_regclass('public.queuert_job_pending_idx'::text))::oid)
          ->  Index Scan using pg_attribute_relid_attnam_index on pg_attribute a
                Index Cond: ((attrelid = i.indrelid) AND (attname = 'priority'::name))
                Filter: (attnum = ANY ((i.indkey)::smallint[]))
```

5. `SELECT EXISTS ( SELECT 1 FROM pg_catalog.pg_index WHERE indexrelid = to_regclass('public.queuert_job_pending_v`

```
Result
  InitPlan 1
    ->  Index Scan using pg_index_indexrelid_index on pg_index
          Index Cond: (indexrelid = (to_regclass('public.queuert_job_pending_v3_idx'::text))::oid)
          Filter: (NOT indisvalid)
```

6. `SELECT to_regclass('public.queuert_job_pending_v3_idx') IS NOT NULL AS staged`

```
Result
```

7. `INSERT INTO public.queuert_migration (name) VALUES ($1) ON CONFLICT (name) DO NOTHING`

```
Insert on queuert_migration
  Conflict Resolution: NOTHING
  Conflict Arbiter Indexes: queuert_migration_pkey
  ->  Result
```

8. `DELETE FROM public.queuert_migration_lock WHERE id = 1 AND locked_by = $1`

```
Delete on queuert_migration_lock
  ->  Seq Scan on queuert_migration_lock
        Filter: ((id = 1) AND (locked_by = '<uuid>'::text))
```

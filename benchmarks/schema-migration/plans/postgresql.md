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

7. `SELECT EXISTS ( SELECT 1 FROM pg_catalog.pg_index WHERE indexrelid = to_regclass('public.queuert_chain_due_idx`

```
Result
  InitPlan 1
    ->  Index Scan using pg_index_indexrelid_index on pg_index
          Index Cond: (indexrelid = (to_regclass('public.queuert_chain_due_idx'::text))::oid)
          Filter: (NOT indisvalid)
```

8. `SELECT EXISTS ( SELECT 1 FROM pg_catalog.pg_index WHERE indexrelid = to_regclass('public.queuert_chain_pending`

```
Result
  InitPlan 1
    ->  Index Scan using pg_index_indexrelid_index on pg_index
          Index Cond: (indexrelid = (to_regclass('public.queuert_chain_pending_idx'::text))::oid)
          Filter: (NOT indisvalid)
```

9. `SELECT id FROM ( SELECT id FROM public.queuert_job ORDER BY id LIMIT 1000 ) r ORDER BY id DESC LIMIT 1`

```
Limit
  ->  Sort
        Sort Key: queuert_job.id DESC
        ->  Limit
              ->  Index Only Scan using queuert_job_pkey on queuert_job
```

10. `SELECT id FROM public.queuert_job WHERE id <= $1::uuid AND chain_index = 0 AND chain_tail_id IS NULL ORDER BY `

```
LockRows
  ->  Sort
        Sort Key: id
        ->  Bitmap Heap Scan on queuert_job
              Recheck Cond: (id <= '<uuid>'::uuid)
              Filter: ((chain_tail_id IS NULL) AND (chain_index = 0))
              ->  Bitmap Index Scan on queuert_job_pkey
                    Index Cond: (id <= '<uuid>'::uuid)
```

11. `UPDATE public.queuert_job x SET status = 'pending' FROM unnest($1::uuid[]) AS b(id) CROSS JOIN LATERAL ( SELEC`

```
Update on queuert_job x
  ->  Hash Join
        Hash Cond: (COALESCE((SubPlan 1), b.id) = x.id)
        ->  Function Scan on unnest b
        ->  Hash
              ->  Bitmap Heap Scan on queuert_job x
                    Recheck Cond: ((scheduled_at > statement_timestamp()) AND (status = 'blocked'::text))
                    ->  Bitmap Index Scan on queuert_job_blocked_idx
                          Index Cond: (scheduled_at > statement_timestamp())
        SubPlan 1
          ->  Limit
                ->  Index Scan Backward using queuert_chain_index_idx on queuert_job y
                      Index Cond: (chain_id = b.id)
```

12. `UPDATE public.queuert_job j SET chain_tail_id = COALESCE(t.id, j.id), chain_due_since = CASE WHEN j.chain_stat`

```
Update on queuert_job j
  ->  Nested Loop Left Join
        ->  Hash Join
              Hash Cond: (b.id = j.id)
              ->  Function Scan on unnest b
              ->  Hash
                    ->  Seq Scan on queuert_job j
                          Filter: ((chain_tail_id IS NULL) AND (chain_index = 0))
        ->  Subquery Scan on t
              ->  Limit
                    ->  Index Scan Backward using queuert_chain_index_idx on queuert_job x
                          Index Cond: (chain_id = b.id)
        SubPlan 1
          ->  Index Only Scan using queuert_job_blocker_pkey on queuert_job_blocker jb
                Index Cond: (job_id = j.id)
```

13. `SELECT id FROM ( SELECT id FROM public.queuert_job WHERE id > $1::uuid ORDER BY id LIMIT 1000 ) r ORDER BY id `

```
Limit
  ->  Sort
        Sort Key: queuert_job.id DESC
        ->  Limit
              ->  Index Only Scan using queuert_job_pkey on queuert_job
                    Index Cond: (id > '<uuid>'::uuid)
```

14. `SELECT id FROM public.queuert_job WHERE id > $1::uuid AND id <= $2::uuid AND chain_index = 0 AND chain_tail_id`

```
LockRows
  ->  Sort
        Sort Key: id
        ->  Bitmap Heap Scan on queuert_job
              Recheck Cond: ((id > '<uuid>'::uuid) AND (id <= '<uuid>'::uuid))
              Filter: ((chain_tail_id IS NULL) AND (chain_index = 0))
              ->  Bitmap Index Scan on queuert_job_pkey
                    Index Cond: ((id > '<uuid>'::uuid) AND (id <= '<uuid>'::uuid))
```

15. `SELECT id FROM public.queuert_job WHERE id <= $1::uuid AND chain_index = 0 AND chain_tail_id IS NULL ORDER BY `

```
LockRows
  ->  Sort
        Sort Key: id
        ->  Bitmap Heap Scan on queuert_job
              Recheck Cond: (id <= '<uuid>'::uuid)
              Filter: ((chain_tail_id IS NULL) AND (chain_index = 0))
              ->  Bitmap Index Scan on queuert_job_pkey
                    Index Cond: (id <= '<uuid>'::uuid)
```

16. `SELECT id FROM public.queuert_job WHERE id > $1::uuid AND id <= $2::uuid AND chain_index = 0 AND chain_tail_id`

```
LockRows
  ->  Sort
        Sort Key: id
        ->  Bitmap Heap Scan on queuert_job
              Recheck Cond: ((id > '<uuid>'::uuid) AND (id <= '<uuid>'::uuid))
              Filter: ((chain_tail_id IS NULL) AND (chain_index = 0))
              ->  Bitmap Index Scan on queuert_job_pkey
                    Index Cond: ((id > '<uuid>'::uuid) AND (id <= '<uuid>'::uuid))
```

17. `INSERT INTO public.queuert_migration (name) VALUES ($1) ON CONFLICT (name) DO NOTHING`

```
Insert on queuert_migration
  Conflict Resolution: NOTHING
  Conflict Arbiter Indexes: queuert_migration_pkey
  ->  Result
```

18. `DELETE FROM public.queuert_migration_lock WHERE id = 1 AND locked_by = $1`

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

7. `SELECT EXISTS ( SELECT 1 FROM pg_catalog.pg_index WHERE indexrelid = to_regclass('public.queuert_chain_due_idx`

```
Result
  InitPlan 1
    ->  Index Scan using pg_index_indexrelid_index on pg_index
          Index Cond: (indexrelid = (to_regclass('public.queuert_chain_due_idx'::text))::oid)
          Filter: (NOT indisvalid)
```

8. `SELECT EXISTS ( SELECT 1 FROM pg_catalog.pg_index WHERE indexrelid = to_regclass('public.queuert_chain_pending`

```
Result
  InitPlan 1
    ->  Index Scan using pg_index_indexrelid_index on pg_index
          Index Cond: (indexrelid = (to_regclass('public.queuert_chain_pending_idx'::text))::oid)
          Filter: (NOT indisvalid)
```

9. `SELECT id FROM ( SELECT id FROM public.queuert_job ORDER BY id LIMIT 1000 ) r ORDER BY id DESC LIMIT 1`

```
Limit
  ->  Sort
        Sort Key: queuert_job.id DESC
        ->  Limit
              ->  Index Only Scan using queuert_job_pkey on queuert_job
```

10. `SELECT id FROM public.queuert_job WHERE id <= $1::uuid AND chain_index = 0 AND chain_tail_id IS NULL ORDER BY `

```
LockRows
  ->  Sort
        Sort Key: id
        ->  Bitmap Heap Scan on queuert_job
              Recheck Cond: (id <= '<uuid>'::uuid)
              Filter: ((chain_tail_id IS NULL) AND (chain_index = 0))
              ->  Bitmap Index Scan on queuert_job_pkey
                    Index Cond: (id <= '<uuid>'::uuid)
```

11. `UPDATE public.queuert_job x SET status = 'pending' FROM unnest($1::uuid[]) AS b(id) CROSS JOIN LATERAL ( SELEC`

```
Update on queuert_job x
  ->  Hash Join
        Hash Cond: (COALESCE((SubPlan 1), b.id) = x.id)
        ->  Function Scan on unnest b
        ->  Hash
              ->  Bitmap Heap Scan on queuert_job x
                    Recheck Cond: ((scheduled_at > statement_timestamp()) AND (status = 'blocked'::text))
                    ->  Bitmap Index Scan on queuert_job_blocked_idx
                          Index Cond: (scheduled_at > statement_timestamp())
        SubPlan 1
          ->  Limit
                ->  Index Scan Backward using queuert_chain_index_idx on queuert_job y
                      Index Cond: (chain_id = b.id)
```

12. `UPDATE public.queuert_job j SET chain_tail_id = COALESCE(t.id, j.id), chain_due_since = CASE WHEN j.chain_stat`

```
Update on queuert_job j
  ->  Nested Loop Left Join
        ->  Hash Join
              Hash Cond: (b.id = j.id)
              ->  Function Scan on unnest b
              ->  Hash
                    ->  Seq Scan on queuert_job j
                          Filter: ((chain_tail_id IS NULL) AND (chain_index = 0))
        ->  Subquery Scan on t
              ->  Limit
                    ->  Index Scan Backward using queuert_chain_index_idx on queuert_job x
                          Index Cond: (chain_id = b.id)
        SubPlan 1
          ->  Index Only Scan using queuert_job_blocker_pkey on queuert_job_blocker jb
                Index Cond: (job_id = j.id)
```

13. `SELECT id FROM ( SELECT id FROM public.queuert_job WHERE id > $1::uuid ORDER BY id LIMIT 1000 ) r ORDER BY id `

```
Limit
  ->  Sort
        Sort Key: queuert_job.id DESC
        ->  Limit
              ->  Index Only Scan using queuert_job_pkey on queuert_job
                    Index Cond: (id > '<uuid>'::uuid)
```

14. `SELECT id FROM public.queuert_job WHERE id > $1::uuid AND id <= $2::uuid AND chain_index = 0 AND chain_tail_id`

```
LockRows
  ->  Sort
        Sort Key: id
        ->  Bitmap Heap Scan on queuert_job
              Recheck Cond: ((id > '<uuid>'::uuid) AND (id <= '<uuid>'::uuid))
              Filter: ((chain_tail_id IS NULL) AND (chain_index = 0))
              ->  Bitmap Index Scan on queuert_job_pkey
                    Index Cond: ((id > '<uuid>'::uuid) AND (id <= '<uuid>'::uuid))
```

15. `SELECT id FROM public.queuert_job WHERE id <= $1::uuid AND chain_index = 0 AND chain_tail_id IS NULL ORDER BY `

```
LockRows
  ->  Sort
        Sort Key: id
        ->  Bitmap Heap Scan on queuert_job
              Recheck Cond: (id <= '<uuid>'::uuid)
              Filter: ((chain_tail_id IS NULL) AND (chain_index = 0))
              ->  Bitmap Index Scan on queuert_job_pkey
                    Index Cond: (id <= '<uuid>'::uuid)
```

16. `SELECT id FROM public.queuert_job WHERE id > $1::uuid AND id <= $2::uuid AND chain_index = 0 AND chain_tail_id`

```
LockRows
  ->  Sort
        Sort Key: id
        ->  Bitmap Heap Scan on queuert_job
              Recheck Cond: ((id > '<uuid>'::uuid) AND (id <= '<uuid>'::uuid))
              Filter: ((chain_tail_id IS NULL) AND (chain_index = 0))
              ->  Bitmap Index Scan on queuert_job_pkey
                    Index Cond: ((id > '<uuid>'::uuid) AND (id <= '<uuid>'::uuid))
```

17. `INSERT INTO public.queuert_migration (name) VALUES ($1) ON CONFLICT (name) DO NOTHING`

```
Insert on queuert_migration
  Conflict Resolution: NOTHING
  Conflict Arbiter Indexes: queuert_migration_pkey
  ->  Result
```

18. `DELETE FROM public.queuert_migration_lock WHERE id = 1 AND locked_by = $1`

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

7. `SELECT EXISTS ( SELECT 1 FROM pg_catalog.pg_index WHERE indexrelid = to_regclass('public.queuert_chain_due_idx`

```
Result
  InitPlan 1
    ->  Index Scan using pg_index_indexrelid_index on pg_index
          Index Cond: (indexrelid = (to_regclass('public.queuert_chain_due_idx'::text))::oid)
          Filter: (NOT indisvalid)
```

8. `SELECT EXISTS ( SELECT 1 FROM pg_catalog.pg_index WHERE indexrelid = to_regclass('public.queuert_chain_pending`

```
Result
  InitPlan 1
    ->  Index Scan using pg_index_indexrelid_index on pg_index
          Index Cond: (indexrelid = (to_regclass('public.queuert_chain_pending_idx'::text))::oid)
          Filter: (NOT indisvalid)
```

9. `SELECT id FROM ( SELECT id FROM public.queuert_job ORDER BY id LIMIT 1000 ) r ORDER BY id DESC LIMIT 1`

```
Limit
  ->  Sort
        Sort Key: queuert_job.id DESC
        ->  Limit
              ->  Index Only Scan using queuert_job_pkey on queuert_job
```

10. `SELECT id FROM public.queuert_job WHERE id <= $1::uuid AND chain_index = 0 AND chain_tail_id IS NULL ORDER BY `

```
LockRows
  ->  Sort
        Sort Key: id
        ->  Bitmap Heap Scan on queuert_job
              Recheck Cond: (id <= '<uuid>'::uuid)
              Filter: ((chain_tail_id IS NULL) AND (chain_index = 0))
              ->  Bitmap Index Scan on queuert_job_pkey
                    Index Cond: (id <= '<uuid>'::uuid)
```

11. `UPDATE public.queuert_job x SET status = 'pending' FROM unnest($1::uuid[]) AS b(id) CROSS JOIN LATERAL ( SELEC`

```
Update on queuert_job x
  ->  Hash Join
        Hash Cond: (COALESCE((SubPlan 1), b.id) = x.id)
        ->  Function Scan on unnest b
        ->  Hash
              ->  Bitmap Heap Scan on queuert_job x
                    Recheck Cond: ((scheduled_at > statement_timestamp()) AND (status = 'blocked'::text))
                    ->  Bitmap Index Scan on queuert_job_blocked_idx
                          Index Cond: (scheduled_at > statement_timestamp())
        SubPlan 1
          ->  Limit
                ->  Index Scan Backward using queuert_chain_index_idx on queuert_job y
                      Index Cond: (chain_id = b.id)
```

12. `UPDATE public.queuert_job j SET chain_tail_id = COALESCE(t.id, j.id), chain_due_since = CASE WHEN j.chain_stat`

```
Update on queuert_job j
  ->  Nested Loop Left Join
        ->  Hash Join
              Hash Cond: (b.id = j.id)
              ->  Function Scan on unnest b
              ->  Hash
                    ->  Seq Scan on queuert_job j
                          Filter: ((chain_tail_id IS NULL) AND (chain_index = 0))
        ->  Subquery Scan on t
              ->  Limit
                    ->  Index Scan Backward using queuert_chain_index_idx on queuert_job x
                          Index Cond: (chain_id = b.id)
        SubPlan 1
          ->  Index Only Scan using queuert_job_blocker_pkey on queuert_job_blocker jb
                Index Cond: (job_id = j.id)
```

13. `SELECT id FROM ( SELECT id FROM public.queuert_job WHERE id > $1::uuid ORDER BY id LIMIT 1000 ) r ORDER BY id `

```
Limit
  ->  Sort
        Sort Key: queuert_job.id DESC
        ->  Limit
              ->  Index Only Scan using queuert_job_pkey on queuert_job
                    Index Cond: (id > '<uuid>'::uuid)
```

14. `SELECT id FROM public.queuert_job WHERE id > $1::uuid AND id <= $2::uuid AND chain_index = 0 AND chain_tail_id`

```
LockRows
  ->  Sort
        Sort Key: id
        ->  Bitmap Heap Scan on queuert_job
              Recheck Cond: ((id > '<uuid>'::uuid) AND (id <= '<uuid>'::uuid))
              Filter: ((chain_tail_id IS NULL) AND (chain_index = 0))
              ->  Bitmap Index Scan on queuert_job_pkey
                    Index Cond: ((id > '<uuid>'::uuid) AND (id <= '<uuid>'::uuid))
```

15. `SELECT id FROM public.queuert_job WHERE id <= $1::uuid AND chain_index = 0 AND chain_tail_id IS NULL ORDER BY `

```
LockRows
  ->  Sort
        Sort Key: id
        ->  Bitmap Heap Scan on queuert_job
              Recheck Cond: (id <= '<uuid>'::uuid)
              Filter: ((chain_tail_id IS NULL) AND (chain_index = 0))
              ->  Bitmap Index Scan on queuert_job_pkey
                    Index Cond: (id <= '<uuid>'::uuid)
```

16. `SELECT id FROM public.queuert_job WHERE id > $1::uuid AND id <= $2::uuid AND chain_index = 0 AND chain_tail_id`

```
LockRows
  ->  Sort
        Sort Key: id
        ->  Bitmap Heap Scan on queuert_job
              Recheck Cond: ((id > '<uuid>'::uuid) AND (id <= '<uuid>'::uuid))
              Filter: ((chain_tail_id IS NULL) AND (chain_index = 0))
              ->  Bitmap Index Scan on queuert_job_pkey
                    Index Cond: ((id > '<uuid>'::uuid) AND (id <= '<uuid>'::uuid))
```

17. `INSERT INTO public.queuert_migration (name) VALUES ($1) ON CONFLICT (name) DO NOTHING`

```
Insert on queuert_migration
  Conflict Resolution: NOTHING
  Conflict Arbiter Indexes: queuert_migration_pkey
  ->  Result
```

18. `DELETE FROM public.queuert_migration_lock WHERE id = 1 AND locked_by = $1`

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

7. `SELECT EXISTS ( SELECT 1 FROM pg_catalog.pg_index WHERE indexrelid = to_regclass('public.queuert_chain_due_idx`

```
Result
  InitPlan 1
    ->  Index Scan using pg_index_indexrelid_index on pg_index
          Index Cond: (indexrelid = (to_regclass('public.queuert_chain_due_idx'::text))::oid)
          Filter: (NOT indisvalid)
```

8. `SELECT EXISTS ( SELECT 1 FROM pg_catalog.pg_index WHERE indexrelid = to_regclass('public.queuert_chain_pending`

```
Result
  InitPlan 1
    ->  Index Scan using pg_index_indexrelid_index on pg_index
          Index Cond: (indexrelid = (to_regclass('public.queuert_chain_pending_idx'::text))::oid)
          Filter: (NOT indisvalid)
```

9. `SELECT id FROM ( SELECT id FROM public.queuert_job ORDER BY id LIMIT 1000 ) r ORDER BY id DESC LIMIT 1`

```
Limit
  ->  Sort
        Sort Key: queuert_job.id DESC
        ->  Limit
              ->  Index Only Scan using queuert_job_pkey on queuert_job
```

10. `SELECT id FROM public.queuert_job WHERE id <= $1::uuid AND chain_index = 0 AND chain_tail_id IS NULL ORDER BY `

```
LockRows
  ->  Sort
        Sort Key: id
        ->  Bitmap Heap Scan on queuert_job
              Recheck Cond: (id <= '<uuid>'::uuid)
              Filter: ((chain_tail_id IS NULL) AND (chain_index = 0))
              ->  Bitmap Index Scan on queuert_job_pkey
                    Index Cond: (id <= '<uuid>'::uuid)
```

11. `UPDATE public.queuert_job x SET status = 'pending' FROM unnest($1::uuid[]) AS b(id) CROSS JOIN LATERAL ( SELEC`

```
Update on queuert_job x
  ->  Hash Join
        Hash Cond: (COALESCE((SubPlan 1), b.id) = x.id)
        ->  Function Scan on unnest b
        ->  Hash
              ->  Bitmap Heap Scan on queuert_job x
                    Recheck Cond: ((scheduled_at > statement_timestamp()) AND (status = 'blocked'::text))
                    ->  Bitmap Index Scan on queuert_job_blocked_idx
                          Index Cond: (scheduled_at > statement_timestamp())
        SubPlan 1
          ->  Limit
                ->  Index Scan Backward using queuert_chain_index_idx on queuert_job y
                      Index Cond: (chain_id = b.id)
```

12. `UPDATE public.queuert_job j SET chain_tail_id = COALESCE(t.id, j.id), chain_due_since = CASE WHEN j.chain_stat`

```
Update on queuert_job j
  ->  Nested Loop Left Join
        ->  Nested Loop
              ->  Function Scan on unnest b
              ->  Index Scan using queuert_job_pkey on queuert_job j
                    Index Cond: (id = b.id)
                    Filter: ((chain_tail_id IS NULL) AND (chain_index = 0))
        ->  Subquery Scan on t
              ->  Limit
                    ->  Index Scan Backward using queuert_chain_index_idx on queuert_job x
                          Index Cond: (chain_id = b.id)
        SubPlan 1
          ->  Index Only Scan using queuert_job_blocker_pkey on queuert_job_blocker jb
                Index Cond: (job_id = j.id)
```

13. `SELECT id FROM ( SELECT id FROM public.queuert_job WHERE id > $1::uuid ORDER BY id LIMIT 1000 ) r ORDER BY id `

```
Limit
  ->  Sort
        Sort Key: queuert_job.id DESC
        ->  Limit
              ->  Index Only Scan using queuert_job_pkey on queuert_job
                    Index Cond: (id > '<uuid>'::uuid)
```

14. `SELECT id FROM public.queuert_job WHERE id > $1::uuid AND id <= $2::uuid AND chain_index = 0 AND chain_tail_id`

```
LockRows
  ->  Sort
        Sort Key: id
        ->  Bitmap Heap Scan on queuert_job
              Recheck Cond: ((id > '<uuid>'::uuid) AND (id <= '<uuid>'::uuid))
              Filter: ((chain_tail_id IS NULL) AND (chain_index = 0))
              ->  Bitmap Index Scan on queuert_job_pkey
                    Index Cond: ((id > '<uuid>'::uuid) AND (id <= '<uuid>'::uuid))
```

15. `SELECT id FROM public.queuert_job WHERE id <= $1::uuid AND chain_index = 0 AND chain_tail_id IS NULL ORDER BY `

```
LockRows
  ->  Sort
        Sort Key: id
        ->  Bitmap Heap Scan on queuert_job
              Recheck Cond: (id <= '<uuid>'::uuid)
              Filter: ((chain_tail_id IS NULL) AND (chain_index = 0))
              ->  Bitmap Index Scan on queuert_job_pkey
                    Index Cond: (id <= '<uuid>'::uuid)
```

16. `SELECT id FROM public.queuert_job WHERE id > $1::uuid AND id <= $2::uuid AND chain_index = 0 AND chain_tail_id`

```
LockRows
  ->  Sort
        Sort Key: id
        ->  Bitmap Heap Scan on queuert_job
              Recheck Cond: ((id > '<uuid>'::uuid) AND (id <= '<uuid>'::uuid))
              Filter: ((chain_tail_id IS NULL) AND (chain_index = 0))
              ->  Bitmap Index Scan on queuert_job_pkey
                    Index Cond: ((id > '<uuid>'::uuid) AND (id <= '<uuid>'::uuid))
```

17. `INSERT INTO public.queuert_migration (name) VALUES ($1) ON CONFLICT (name) DO NOTHING`

```
Insert on queuert_migration
  Conflict Resolution: NOTHING
  Conflict Arbiter Indexes: queuert_migration_pkey
  ->  Result
```

18. `DELETE FROM public.queuert_migration_lock WHERE id = 1 AND locked_by = $1`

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

7. `SELECT EXISTS ( SELECT 1 FROM pg_catalog.pg_index WHERE indexrelid = to_regclass('public.queuert_chain_due_idx`

```
Result
  InitPlan 1
    ->  Index Scan using pg_index_indexrelid_index on pg_index
          Index Cond: (indexrelid = (to_regclass('public.queuert_chain_due_idx'::text))::oid)
          Filter: (NOT indisvalid)
```

8. `SELECT EXISTS ( SELECT 1 FROM pg_catalog.pg_index WHERE indexrelid = to_regclass('public.queuert_chain_pending`

```
Result
  InitPlan 1
    ->  Index Scan using pg_index_indexrelid_index on pg_index
          Index Cond: (indexrelid = (to_regclass('public.queuert_chain_pending_idx'::text))::oid)
          Filter: (NOT indisvalid)
```

9. `SELECT id FROM ( SELECT id FROM public.queuert_job ORDER BY id LIMIT 1000 ) r ORDER BY id DESC LIMIT 1`

```
Limit
  ->  Sort
        Sort Key: queuert_job.id DESC
        ->  Limit
              ->  Index Only Scan using queuert_job_pkey on queuert_job
```

10. `SELECT id FROM public.queuert_job WHERE id <= $1::uuid AND chain_index = 0 AND chain_tail_id IS NULL ORDER BY `

```
LockRows
  ->  Sort
        Sort Key: id
        ->  Bitmap Heap Scan on queuert_job
              Recheck Cond: (id <= '<uuid>'::uuid)
              Filter: ((chain_tail_id IS NULL) AND (chain_index = 0))
              ->  Bitmap Index Scan on queuert_job_pkey
                    Index Cond: (id <= '<uuid>'::uuid)
```

11. `UPDATE public.queuert_job x SET status = 'pending' FROM unnest($1::uuid[]) AS b(id) CROSS JOIN LATERAL ( SELEC`

```
Update on queuert_job x
  ->  Nested Loop
        ->  Function Scan on unnest b
        ->  Index Scan using queuert_job_pkey on queuert_job x
              Index Cond: (id = COALESCE((SubPlan 1), b.id))
              Filter: ((status = 'blocked'::text) AND (scheduled_at > statement_timestamp()))
              SubPlan 1
                ->  Limit
                      ->  Index Scan Backward using queuert_chain_index_idx on queuert_job y
                            Index Cond: (chain_id = b.id)
```

12. `UPDATE public.queuert_job j SET chain_tail_id = COALESCE(t.id, j.id), chain_due_since = CASE WHEN j.chain_stat`

```
Update on queuert_job j
  ->  Nested Loop Left Join
        ->  Nested Loop
              ->  Function Scan on unnest b
              ->  Index Scan using queuert_job_pkey on queuert_job j
                    Index Cond: (id = b.id)
                    Filter: ((chain_tail_id IS NULL) AND (chain_index = 0))
        ->  Subquery Scan on t
              ->  Limit
                    ->  Index Scan Backward using queuert_chain_index_idx on queuert_job x
                          Index Cond: (chain_id = b.id)
        SubPlan 1
          ->  Index Only Scan using queuert_job_blocker_pkey on queuert_job_blocker jb
                Index Cond: (job_id = j.id)
```

13. `SELECT id FROM ( SELECT id FROM public.queuert_job WHERE id > $1::uuid ORDER BY id LIMIT 1000 ) r ORDER BY id `

```
Limit
  ->  Sort
        Sort Key: queuert_job.id DESC
        ->  Limit
              ->  Index Only Scan using queuert_job_pkey on queuert_job
                    Index Cond: (id > '<uuid>'::uuid)
```

14. `SELECT id FROM public.queuert_job WHERE id > $1::uuid AND id <= $2::uuid AND chain_index = 0 AND chain_tail_id`

```
LockRows
  ->  Index Scan using queuert_job_pkey on queuert_job
        Index Cond: ((id > '<uuid>'::uuid) AND (id <= '<uuid>'::uuid))
        Filter: ((chain_tail_id IS NULL) AND (chain_index = 0))
```

15. `UPDATE public.queuert_migration_lock SET locked_until = now() + ($2::double precision * interval '1 millisecon`

```
Update on queuert_migration_lock
  ->  Seq Scan on queuert_migration_lock
        Filter: ((id = 1) AND (locked_by = '<uuid>'::text))
```

16. `SELECT id FROM public.queuert_job WHERE id <= $1::uuid AND chain_index = 0 AND chain_tail_id IS NULL ORDER BY `

```
LockRows
  ->  Sort
        Sort Key: id
        ->  Bitmap Heap Scan on queuert_job
              Recheck Cond: (id <= '<uuid>'::uuid)
              Filter: ((chain_tail_id IS NULL) AND (chain_index = 0))
              ->  Bitmap Index Scan on queuert_job_pkey
                    Index Cond: (id <= '<uuid>'::uuid)
```

17. `SELECT id FROM public.queuert_job WHERE id > $1::uuid AND id <= $2::uuid AND chain_index = 0 AND chain_tail_id`

```
LockRows
  ->  Index Scan using queuert_job_pkey on queuert_job
        Index Cond: ((id > '<uuid>'::uuid) AND (id <= '<uuid>'::uuid))
        Filter: ((chain_tail_id IS NULL) AND (chain_index = 0))
```

18. `INSERT INTO public.queuert_migration (name) VALUES ($1) ON CONFLICT (name) DO NOTHING`

```
Insert on queuert_migration
  Conflict Resolution: NOTHING
  Conflict Arbiter Indexes: queuert_migration_pkey
  ->  Result
```

19. `DELETE FROM public.queuert_migration_lock WHERE id = 1 AND locked_by = $1`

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

7. `SELECT EXISTS ( SELECT 1 FROM pg_catalog.pg_index WHERE indexrelid = to_regclass('public.queuert_chain_due_idx`

```
Result
  InitPlan 1
    ->  Index Scan using pg_index_indexrelid_index on pg_index
          Index Cond: (indexrelid = (to_regclass('public.queuert_chain_due_idx'::text))::oid)
          Filter: (NOT indisvalid)
```

8. `SELECT EXISTS ( SELECT 1 FROM pg_catalog.pg_index WHERE indexrelid = to_regclass('public.queuert_chain_pending`

```
Result
  InitPlan 1
    ->  Index Scan using pg_index_indexrelid_index on pg_index
          Index Cond: (indexrelid = (to_regclass('public.queuert_chain_pending_idx'::text))::oid)
          Filter: (NOT indisvalid)
```

9. `SELECT id FROM ( SELECT id FROM public.queuert_job ORDER BY id LIMIT 1000 ) r ORDER BY id DESC LIMIT 1`

```
Limit
  ->  Sort
        Sort Key: queuert_job.id DESC
        ->  Limit
              ->  Index Only Scan using queuert_job_pkey on queuert_job
```

10. `SELECT id FROM public.queuert_job WHERE id <= $1::uuid AND chain_index = 0 AND chain_tail_id IS NULL ORDER BY `

```
LockRows
  ->  Sort
        Sort Key: id
        ->  Bitmap Heap Scan on queuert_job
              Recheck Cond: (id <= '<uuid>'::uuid)
              Filter: ((chain_tail_id IS NULL) AND (chain_index = 0))
              ->  Bitmap Index Scan on queuert_job_pkey
                    Index Cond: (id <= '<uuid>'::uuid)
```

11. `UPDATE public.queuert_job x SET status = 'pending' FROM unnest($1::uuid[]) AS b(id) CROSS JOIN LATERAL ( SELEC`

```
Update on queuert_job x
  ->  Nested Loop
        ->  Function Scan on unnest b
        ->  Index Scan using queuert_job_pkey on queuert_job x
              Index Cond: (id = COALESCE((SubPlan 1), b.id))
              Filter: ((status = 'blocked'::text) AND (scheduled_at > statement_timestamp()))
              SubPlan 1
                ->  Limit
                      ->  Index Scan Backward using queuert_chain_index_idx on queuert_job y
                            Index Cond: (chain_id = b.id)
```

12. `UPDATE public.queuert_job j SET chain_tail_id = COALESCE(t.id, j.id), chain_due_since = CASE WHEN j.chain_stat`

```
Update on queuert_job j
  ->  Nested Loop Left Join
        ->  Nested Loop
              ->  Function Scan on unnest b
              ->  Index Scan using queuert_job_pkey on queuert_job j
                    Index Cond: (id = b.id)
                    Filter: ((chain_tail_id IS NULL) AND (chain_index = 0))
        ->  Subquery Scan on t
              ->  Limit
                    ->  Index Scan Backward using queuert_chain_index_idx on queuert_job x
                          Index Cond: (chain_id = b.id)
        SubPlan 1
          ->  Index Only Scan using queuert_job_blocker_pkey on queuert_job_blocker jb
                Index Cond: (job_id = j.id)
```

13. `SELECT id FROM ( SELECT id FROM public.queuert_job WHERE id > $1::uuid ORDER BY id LIMIT 1000 ) r ORDER BY id `

```
Limit
  ->  Sort
        Sort Key: queuert_job.id DESC
        ->  Limit
              ->  Index Only Scan using queuert_job_pkey on queuert_job
                    Index Cond: (id > '<uuid>'::uuid)
```

14. `SELECT id FROM public.queuert_job WHERE id > $1::uuid AND id <= $2::uuid AND chain_index = 0 AND chain_tail_id`

```
LockRows
  ->  Index Scan using queuert_job_pkey on queuert_job
        Index Cond: ((id > '<uuid>'::uuid) AND (id <= '<uuid>'::uuid))
        Filter: ((chain_tail_id IS NULL) AND (chain_index = 0))
```

15. `UPDATE public.queuert_migration_lock SET locked_until = now() + ($2::double precision * interval '1 millisecon`

```
Update on queuert_migration_lock
  ->  Seq Scan on queuert_migration_lock
        Filter: ((id = 1) AND (locked_by = '<uuid>'::text))
```

16. `SELECT id FROM public.queuert_job WHERE id <= $1::uuid AND chain_index = 0 AND chain_tail_id IS NULL ORDER BY `

```
LockRows
  ->  Sort
        Sort Key: id
        ->  Bitmap Heap Scan on queuert_job
              Recheck Cond: (id <= '<uuid>'::uuid)
              Filter: ((chain_tail_id IS NULL) AND (chain_index = 0))
              ->  Bitmap Index Scan on queuert_job_pkey
                    Index Cond: (id <= '<uuid>'::uuid)
```

17. `SELECT id FROM public.queuert_job WHERE id > $1::uuid AND id <= $2::uuid AND chain_index = 0 AND chain_tail_id`

```
LockRows
  ->  Index Scan using queuert_job_pkey on queuert_job
        Index Cond: ((id > '<uuid>'::uuid) AND (id <= '<uuid>'::uuid))
        Filter: ((chain_tail_id IS NULL) AND (chain_index = 0))
```

18. `INSERT INTO public.queuert_migration (name) VALUES ($1) ON CONFLICT (name) DO NOTHING`

```
Insert on queuert_migration
  Conflict Resolution: NOTHING
  Conflict Arbiter Indexes: queuert_migration_pkey
  ->  Result
```

19. `DELETE FROM public.queuert_migration_lock WHERE id = 1 AND locked_by = $1`

```
Delete on queuert_migration_lock
  ->  Seq Scan on queuert_migration_lock
        Filter: ((id = 1) AND (locked_by = '<uuid>'::text))
```

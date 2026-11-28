# Schema migration 002_schema_v2 plans on PostgreSQL

Plans of every statement 002_schema_v2 runs, per run, in the order each first runs, planned in its transaction just before it runs, without cost and row estimates, and with IDs and timestamps replaced by placeholders. Rerun `pnpm start:postgres` after a migration change and review the diff.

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

4. `SELECT EXISTS ( SELECT 1 FROM pg_catalog.pg_attribute WHERE attrelid = to_regclass('public.queuert_job') AND a`

```
Result
  InitPlan 1
    ->  Index Scan using pg_attribute_relid_attnam_index on pg_attribute
          Index Cond: ((attrelid = (to_regclass('public.queuert_job'::text))::oid) AND (attname = 'blocking'::name))
          Filter: (NOT attisdropped)
```

5. `SELECT to_regclass('public.queuert_job_v2_copied') IS NOT NULL AS copied`

```
Result
```

6. `WITH source AS ( SELECT created_at, scheduled_at, completed_at, last_attempt_at, attempt_at, chain_completed_a`

```
Result
  CTE source
    ->  Limit
          ->  LockRows
                ->  Index Scan using queuert_job_pkey on queuert_job
  CTE copied
    ->  Insert on queuert_job_v2
          Conflict Resolution: NOTHING
          Conflict Arbiter Indexes: queuert_job_v2_pkey
          ->  CTE Scan on source
                SubPlan 2
                  ->  Aggregate
                        ->  Nested Loop Left Join
                              Filter: (h.chain_status IS DISTINCT FROM 'completed'::text)
                              ->  Index Only Scan using queuert_job_blocker_pkey on queuert_job_blocker jb
                                    Index Cond: (job_id = source.id)
                              ->  Index Scan using queuert_job_pkey on queuert_job h
                                    Index Cond: (id = jb.blocked_by_chain_id)
                SubPlan 3
                  ->  Aggregate
                        ->  Nested Loop Left Join
                              Filter: (h_1.chain_status IS DISTINCT FROM 'completed'::text)
                              ->  Index Only Scan using queuert_job_blocker_pkey on queuert_job_blocker jb_1
                                    Index Cond: (job_id = source.id)
                              ->  Index Scan using queuert_job_pkey on queuert_job h_1
                                    Index Cond: (id = jb_1.blocked_by_chain_id)
                SubPlan 5
                  ->  Seq Scan on queuert_job_blocker jb_2
                SubPlan 6
                  ->  Aggregate
                        ->  Nested Loop Left Join
                              Filter: (h_2.chain_status IS DISTINCT FROM 'completed'::text)
                              ->  Index Only Scan using queuert_job_blocker_pkey on queuert_job_blocker jb_3
                                    Index Cond: (job_id = source.id)
                              ->  Index Scan using queuert_job_pkey on queuert_job h_2
                                    Index Cond: (id = jb_3.blocked_by_chain_id)
  InitPlan 8
    ->  Limit
          ->  Sort
                Sort Key: source_1.id DESC
                ->  CTE Scan on source source_1
```

7. `UPDATE public.queuert_job_v2 h SET blocking = EXISTS ( SELECT 1 FROM public.queuert_job_blocker jb WHERE jb.bl`

```
Update on queuert_job_v2 h
  ->  Nested Loop
        ->  Bitmap Heap Scan on queuert_job_v2 h
              Recheck Cond: (chain_index = 0)
              ->  Bitmap Index Scan on queuert_chain_idx_v2
        ->  Index Scan using queuert_job_v2_dirty_pkey on queuert_job_v2_dirty
              Index Cond: (chain_id = h.id)
        SubPlan 1
          ->  Index Only Scan using queuert_job_blocker_chain_idx on queuert_job_blocker jb
                Index Cond: (blocked_by_chain_id = h.id)
```

8. `UPDATE public.queuert_job_v2 j SET blockers_remaining = c.blockers_remaining, status = CASE WHEN c.blockers_re`

```
Update on queuert_job_v2 j
  ->  Nested Loop
        Join Filter: (c.job_id = j.id)
        ->  Subquery Scan on c
              ->  GroupAggregate
                    Group Key: jb.job_id
                    ->  Nested Loop Left Join
                          ->  Nested Loop
                                ->  Unique
                                      ->  Merge Append
                                            Sort Key: dependent.job_id
                                            ->  Sort
                                                  Sort Key: dependent.job_id
                                                  ->  Nested Loop
                                                        ->  Nested Loop
                                                              ->  Bitmap Heap Scan on queuert_job_v2 d
                                                                    Recheck Cond: (status = 'blocked'::text)
                                                                    ->  Bitmap Index Scan on queuert_job_blocked_idx_v2
                                                              ->  Index Only Scan using queuert_job_blocker_pkey on queuert_job_blocker dependent
                                                                    Index Cond: (job_id = d.id)
                                                        ->  Index Only Scan using queuert_job_v2_completed_pkey on queuert_job_v2_completed
                                                              Index Cond: (chain_id = dependent.blocked_by_chain_id)
                                            ->  Index Only Scan using queuert_job_v2_dirty_blocked_pkey on queuert_job_v2_dirty_blocked
                                ->  Index Only Scan using queuert_job_blocker_pkey on queuert_job_blocker jb
                                      Index Cond: (job_id = dependent.job_id)
                          ->  Memoize
                                Cache Key: jb.blocked_by_chain_id
                                Cache Mode: logical
                                ->  Index Scan using queuert_job_v2_pkey on queuert_job_v2 h
                                      Index Cond: (id = jb.blocked_by_chain_id)
        ->  Materialize
              ->  Bitmap Heap Scan on queuert_job_v2 j
                    Recheck Cond: (status = 'blocked'::text)
                    ->  Bitmap Index Scan on queuert_job_blocked_idx_v2
```

9. `UPDATE public.queuert_job_v2 j SET status = 'pending', attempt_at = NULL, attempt_by = NULL, attempt_token = N`

```
Update on queuert_job_v2 j
  ->  Nested Loop Anti Join
        ->  Bitmap Heap Scan on queuert_job_v2 j
              Recheck Cond: (status = 'running'::text)
              ->  Bitmap Index Scan on queuert_job_running_idx_v2
        ->  Index Scan using queuert_worker_pkey on queuert_worker w
              Index Cond: (id = j.attempt_by)
```

10. `INSERT INTO public.queuert_migration (name) VALUES ($1) ON CONFLICT (name) DO NOTHING`

```
Insert on queuert_migration
  Conflict Resolution: NOTHING
  Conflict Arbiter Indexes: queuert_migration_pkey
  ->  Result
```

11. `DELETE FROM public.queuert_migration_lock WHERE id = 1 AND locked_by = $1`

```
Delete on queuert_migration_lock
  ->  Seq Scan on queuert_migration_lock
        Filter: ((id = 1) AND (locked_by = '<uuid>'::text))
```

## Scale 1, schema v1 writers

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

4. `SELECT EXISTS ( SELECT 1 FROM pg_catalog.pg_attribute WHERE attrelid = to_regclass('public.queuert_job') AND a`

```
Result
  InitPlan 1
    ->  Index Scan using pg_attribute_relid_attnam_index on pg_attribute
          Index Cond: ((attrelid = (to_regclass('public.queuert_job'::text))::oid) AND (attname = 'blocking'::name))
          Filter: (NOT attisdropped)
```

5. `SELECT to_regclass('public.queuert_job_v2_copied') IS NOT NULL AS copied`

```
Result
```

6. `WITH source AS ( SELECT created_at, scheduled_at, completed_at, last_attempt_at, attempt_at, chain_completed_a`

```
Result
  CTE source
    ->  Limit
          ->  LockRows
                ->  Index Scan using queuert_job_pkey on queuert_job
  CTE copied
    ->  Insert on queuert_job_v2
          Conflict Resolution: NOTHING
          Conflict Arbiter Indexes: queuert_job_v2_pkey
          ->  CTE Scan on source
                SubPlan 2
                  ->  Aggregate
                        ->  Nested Loop Left Join
                              Filter: (h.chain_status IS DISTINCT FROM 'completed'::text)
                              ->  Bitmap Heap Scan on queuert_job_blocker jb
                                    Recheck Cond: (job_id = source.id)
                                    ->  Bitmap Index Scan on queuert_job_blocker_pkey
                                          Index Cond: (job_id = source.id)
                              ->  Index Scan using queuert_job_pkey on queuert_job h
                                    Index Cond: (id = jb.blocked_by_chain_id)
                SubPlan 3
                  ->  Aggregate
                        ->  Nested Loop Left Join
                              Filter: (h_1.chain_status IS DISTINCT FROM 'completed'::text)
                              ->  Bitmap Heap Scan on queuert_job_blocker jb_1
                                    Recheck Cond: (job_id = source.id)
                                    ->  Bitmap Index Scan on queuert_job_blocker_pkey
                                          Index Cond: (job_id = source.id)
                              ->  Index Scan using queuert_job_pkey on queuert_job h_1
                                    Index Cond: (id = jb_1.blocked_by_chain_id)
                SubPlan 5
                  ->  Seq Scan on queuert_job_blocker jb_2
                SubPlan 6
                  ->  Aggregate
                        ->  Nested Loop Left Join
                              Filter: (h_2.chain_status IS DISTINCT FROM 'completed'::text)
                              ->  Bitmap Heap Scan on queuert_job_blocker jb_3
                                    Recheck Cond: (job_id = source.id)
                                    ->  Bitmap Index Scan on queuert_job_blocker_pkey
                                          Index Cond: (job_id = source.id)
                              ->  Index Scan using queuert_job_pkey on queuert_job h_2
                                    Index Cond: (id = jb_3.blocked_by_chain_id)
  InitPlan 8
    ->  Limit
          ->  Sort
                Sort Key: source_1.id DESC
                ->  CTE Scan on source source_1
```

7. `UPDATE public.queuert_job_v2 h SET blocking = EXISTS ( SELECT 1 FROM public.queuert_job_blocker jb WHERE jb.bl`

```
Update on queuert_job_v2 h
  ->  Nested Loop
        ->  Bitmap Heap Scan on queuert_job_v2 h
              Recheck Cond: (chain_index = 0)
              ->  Bitmap Index Scan on queuert_chain_idx_v2
        ->  Index Scan using queuert_job_v2_dirty_pkey on queuert_job_v2_dirty
              Index Cond: (chain_id = h.id)
        SubPlan 1
          ->  Index Only Scan using queuert_job_blocker_chain_idx on queuert_job_blocker jb
                Index Cond: (blocked_by_chain_id = h.id)
```

8. `UPDATE public.queuert_job_v2 j SET blockers_remaining = c.blockers_remaining, status = CASE WHEN c.blockers_re`

```
Update on queuert_job_v2 j
  ->  Nested Loop
        Join Filter: (c.job_id = j.id)
        ->  Subquery Scan on c
              ->  GroupAggregate
                    Group Key: jb.job_id
                    ->  Nested Loop Left Join
                          ->  Nested Loop
                                ->  Unique
                                      ->  Merge Append
                                            Sort Key: dependent.job_id
                                            ->  Sort
                                                  Sort Key: dependent.job_id
                                                  ->  Nested Loop
                                                        ->  Nested Loop
                                                              ->  Bitmap Heap Scan on queuert_job_v2 d
                                                                    Recheck Cond: (status = 'blocked'::text)
                                                                    ->  Bitmap Index Scan on queuert_job_blocked_idx_v2
                                                              ->  Index Only Scan using queuert_job_blocker_pkey on queuert_job_blocker dependent
                                                                    Index Cond: (job_id = d.id)
                                                        ->  Index Only Scan using queuert_job_v2_completed_pkey on queuert_job_v2_completed
                                                              Index Cond: (chain_id = dependent.blocked_by_chain_id)
                                            ->  Index Only Scan using queuert_job_v2_dirty_blocked_pkey on queuert_job_v2_dirty_blocked
                                ->  Index Only Scan using queuert_job_blocker_pkey on queuert_job_blocker jb
                                      Index Cond: (job_id = dependent.job_id)
                          ->  Index Scan using queuert_job_v2_pkey on queuert_job_v2 h
                                Index Cond: (id = jb.blocked_by_chain_id)
        ->  Materialize
              ->  Bitmap Heap Scan on queuert_job_v2 j
                    Recheck Cond: (status = 'blocked'::text)
                    ->  Bitmap Index Scan on queuert_job_blocked_idx_v2
```

9. `UPDATE public.queuert_job_v2 j SET status = 'pending', attempt_at = NULL, attempt_by = NULL, attempt_token = N`

```
Update on queuert_job_v2 j
  ->  Nested Loop Anti Join
        ->  Bitmap Heap Scan on queuert_job_v2 j
              Recheck Cond: (status = 'running'::text)
              ->  Bitmap Index Scan on queuert_job_attempt_by_idx_v2
        ->  Index Scan using queuert_worker_pkey on queuert_worker w
              Index Cond: (id = j.attempt_by)
```

10. `INSERT INTO public.queuert_migration (name) VALUES ($1) ON CONFLICT (name) DO NOTHING`

```
Insert on queuert_migration
  Conflict Resolution: NOTHING
  Conflict Arbiter Indexes: queuert_migration_pkey
  ->  Result
```

11. `DELETE FROM public.queuert_migration_lock WHERE id = 1 AND locked_by = $1`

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

4. `SELECT EXISTS ( SELECT 1 FROM pg_catalog.pg_attribute WHERE attrelid = to_regclass('public.queuert_job') AND a`

```
Result
  InitPlan 1
    ->  Index Scan using pg_attribute_relid_attnam_index on pg_attribute
          Index Cond: ((attrelid = (to_regclass('public.queuert_job'::text))::oid) AND (attname = 'blocking'::name))
          Filter: (NOT attisdropped)
```

5. `SELECT to_regclass('public.queuert_job_v2_copied') IS NOT NULL AS copied`

```
Result
```

6. `WITH source AS ( SELECT created_at, scheduled_at, completed_at, last_attempt_at, attempt_at, chain_completed_a`

```
Result
  CTE source
    ->  Limit
          ->  LockRows
                ->  Index Scan using queuert_job_pkey on queuert_job
  CTE copied
    ->  Insert on queuert_job_v2
          Conflict Resolution: NOTHING
          Conflict Arbiter Indexes: queuert_job_v2_pkey
          ->  CTE Scan on source
                SubPlan 2
                  ->  Aggregate
                        ->  Nested Loop Left Join
                              Filter: (h.chain_status IS DISTINCT FROM 'completed'::text)
                              ->  Index Only Scan using queuert_job_blocker_pkey on queuert_job_blocker jb
                                    Index Cond: (job_id = source.id)
                              ->  Index Scan using queuert_job_pkey on queuert_job h
                                    Index Cond: (id = jb.blocked_by_chain_id)
                SubPlan 3
                  ->  Aggregate
                        ->  Nested Loop Left Join
                              Filter: (h_1.chain_status IS DISTINCT FROM 'completed'::text)
                              ->  Index Only Scan using queuert_job_blocker_pkey on queuert_job_blocker jb_1
                                    Index Cond: (job_id = source.id)
                              ->  Index Scan using queuert_job_pkey on queuert_job h_1
                                    Index Cond: (id = jb_1.blocked_by_chain_id)
                SubPlan 4
                  ->  Index Only Scan using queuert_job_blocker_chain_idx on queuert_job_blocker jb_2
                        Index Cond: (blocked_by_chain_id = source.id)
                SubPlan 6
                  ->  Aggregate
                        ->  Nested Loop Left Join
                              Filter: (h_2.chain_status IS DISTINCT FROM 'completed'::text)
                              ->  Index Only Scan using queuert_job_blocker_pkey on queuert_job_blocker jb_3
                                    Index Cond: (job_id = source.id)
                              ->  Index Scan using queuert_job_pkey on queuert_job h_2
                                    Index Cond: (id = jb_3.blocked_by_chain_id)
  InitPlan 8
    ->  Limit
          ->  Sort
                Sort Key: source_1.id DESC
                ->  CTE Scan on source source_1
```

7. `UPDATE public.queuert_job_v2 h SET blocking = EXISTS ( SELECT 1 FROM public.queuert_job_blocker jb WHERE jb.bl`

```
Update on queuert_job_v2 h
  ->  Nested Loop
        ->  Bitmap Heap Scan on queuert_job_v2 h
              Recheck Cond: (chain_index = 0)
              ->  Bitmap Index Scan on queuert_chain_idx_v2
        ->  Index Scan using queuert_job_v2_dirty_pkey on queuert_job_v2_dirty
              Index Cond: (chain_id = h.id)
        SubPlan 1
          ->  Index Only Scan using queuert_job_blocker_chain_idx on queuert_job_blocker jb
                Index Cond: (blocked_by_chain_id = h.id)
```

8. `UPDATE public.queuert_job_v2 j SET blockers_remaining = c.blockers_remaining, status = CASE WHEN c.blockers_re`

```
Update on queuert_job_v2 j
  ->  Nested Loop
        ->  Subquery Scan on c
              ->  GroupAggregate
                    Group Key: jb.job_id
                    ->  Nested Loop Left Join
                          ->  Nested Loop
                                ->  Unique
                                      ->  Merge Append
                                            Sort Key: dependent.job_id
                                            ->  Sort
                                                  Sort Key: dependent.job_id
                                                  ->  Nested Loop
                                                        ->  Nested Loop
                                                              ->  Bitmap Heap Scan on queuert_job_v2 d
                                                                    Recheck Cond: (status = 'blocked'::text)
                                                                    ->  Bitmap Index Scan on queuert_job_blocked_idx_v2
                                                              ->  Index Only Scan using queuert_job_blocker_pkey on queuert_job_blocker dependent
                                                                    Index Cond: (job_id = d.id)
                                                        ->  Index Only Scan using queuert_job_v2_completed_pkey on queuert_job_v2_completed
                                                              Index Cond: (chain_id = dependent.blocked_by_chain_id)
                                            ->  Index Only Scan using queuert_job_v2_dirty_blocked_pkey on queuert_job_v2_dirty_blocked
                                ->  Index Only Scan using queuert_job_blocker_pkey on queuert_job_blocker jb
                                      Index Cond: (job_id = dependent.job_id)
                          ->  Index Scan using queuert_job_v2_pkey on queuert_job_v2 h
                                Index Cond: (id = jb.blocked_by_chain_id)
        ->  Index Scan using queuert_job_v2_pkey on queuert_job_v2 j
              Index Cond: (id = c.job_id)
              Filter: (status = 'blocked'::text)
```

9. `UPDATE public.queuert_job_v2 j SET status = 'pending', attempt_at = NULL, attempt_by = NULL, attempt_token = N`

```
Update on queuert_job_v2 j
  ->  Nested Loop Anti Join
        Join Filter: (w.id = j.attempt_by)
        ->  Bitmap Heap Scan on queuert_job_v2 j
              Recheck Cond: (status = 'running'::text)
              ->  Bitmap Index Scan on queuert_job_attempt_by_idx_v2
        ->  Materialize
              ->  Index Scan using queuert_worker_pkey on queuert_worker w
```

10. `INSERT INTO public.queuert_migration (name) VALUES ($1) ON CONFLICT (name) DO NOTHING`

```
Insert on queuert_migration
  Conflict Resolution: NOTHING
  Conflict Arbiter Indexes: queuert_migration_pkey
  ->  Result
```

11. `DELETE FROM public.queuert_migration_lock WHERE id = 1 AND locked_by = $1`

```
Delete on queuert_migration_lock
  ->  Seq Scan on queuert_migration_lock
        Filter: ((id = 1) AND (locked_by = '<uuid>'::text))
```

## Scale 10, schema v1 writers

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

4. `SELECT EXISTS ( SELECT 1 FROM pg_catalog.pg_attribute WHERE attrelid = to_regclass('public.queuert_job') AND a`

```
Result
  InitPlan 1
    ->  Index Scan using pg_attribute_relid_attnam_index on pg_attribute
          Index Cond: ((attrelid = (to_regclass('public.queuert_job'::text))::oid) AND (attname = 'blocking'::name))
          Filter: (NOT attisdropped)
```

5. `SELECT to_regclass('public.queuert_job_v2_copied') IS NOT NULL AS copied`

```
Result
```

6. `WITH source AS ( SELECT created_at, scheduled_at, completed_at, last_attempt_at, attempt_at, chain_completed_a`

```
Result
  CTE source
    ->  Limit
          ->  LockRows
                ->  Index Scan using queuert_job_pkey on queuert_job
  CTE copied
    ->  Insert on queuert_job_v2
          Conflict Resolution: NOTHING
          Conflict Arbiter Indexes: queuert_job_v2_pkey
          ->  CTE Scan on source
                SubPlan 2
                  ->  Aggregate
                        ->  Nested Loop Left Join
                              Filter: (h.chain_status IS DISTINCT FROM 'completed'::text)
                              ->  Index Only Scan using queuert_job_blocker_pkey on queuert_job_blocker jb
                                    Index Cond: (job_id = source.id)
                              ->  Index Scan using queuert_job_pkey on queuert_job h
                                    Index Cond: (id = jb.blocked_by_chain_id)
                SubPlan 3
                  ->  Aggregate
                        ->  Nested Loop Left Join
                              Filter: (h_1.chain_status IS DISTINCT FROM 'completed'::text)
                              ->  Index Only Scan using queuert_job_blocker_pkey on queuert_job_blocker jb_1
                                    Index Cond: (job_id = source.id)
                              ->  Index Scan using queuert_job_pkey on queuert_job h_1
                                    Index Cond: (id = jb_1.blocked_by_chain_id)
                SubPlan 4
                  ->  Index Only Scan using queuert_job_blocker_chain_idx on queuert_job_blocker jb_2
                        Index Cond: (blocked_by_chain_id = source.id)
                SubPlan 6
                  ->  Aggregate
                        ->  Nested Loop Left Join
                              Filter: (h_2.chain_status IS DISTINCT FROM 'completed'::text)
                              ->  Index Only Scan using queuert_job_blocker_pkey on queuert_job_blocker jb_3
                                    Index Cond: (job_id = source.id)
                              ->  Index Scan using queuert_job_pkey on queuert_job h_2
                                    Index Cond: (id = jb_3.blocked_by_chain_id)
  InitPlan 8
    ->  Limit
          ->  Sort
                Sort Key: source_1.id DESC
                ->  CTE Scan on source source_1
```

7. `UPDATE public.queuert_job_v2 h SET blocking = EXISTS ( SELECT 1 FROM public.queuert_job_blocker jb WHERE jb.bl`

```
Update on queuert_job_v2 h
  ->  Nested Loop
        ->  Bitmap Heap Scan on queuert_job_v2 h
              Recheck Cond: (chain_index = 0)
              ->  Bitmap Index Scan on queuert_chain_idx_v2
        ->  Index Scan using queuert_job_v2_dirty_pkey on queuert_job_v2_dirty
              Index Cond: (chain_id = h.id)
        SubPlan 1
          ->  Index Only Scan using queuert_job_blocker_chain_idx on queuert_job_blocker jb
                Index Cond: (blocked_by_chain_id = h.id)
```

8. `UPDATE public.queuert_job_v2 j SET blockers_remaining = c.blockers_remaining, status = CASE WHEN c.blockers_re`

```
Update on queuert_job_v2 j
  ->  Nested Loop
        ->  Subquery Scan on c
              ->  GroupAggregate
                    Group Key: jb.job_id
                    ->  Nested Loop Left Join
                          ->  Nested Loop
                                ->  Unique
                                      ->  Merge Append
                                            Sort Key: dependent.job_id
                                            ->  Sort
                                                  Sort Key: dependent.job_id
                                                  ->  Nested Loop
                                                        ->  Nested Loop
                                                              ->  Bitmap Heap Scan on queuert_job_v2 d
                                                                    Recheck Cond: (status = 'blocked'::text)
                                                                    ->  Bitmap Index Scan on queuert_job_blocked_idx_v2
                                                              ->  Index Only Scan using queuert_job_blocker_pkey on queuert_job_blocker dependent
                                                                    Index Cond: (job_id = d.id)
                                                        ->  Index Only Scan using queuert_job_v2_completed_pkey on queuert_job_v2_completed
                                                              Index Cond: (chain_id = dependent.blocked_by_chain_id)
                                            ->  Index Only Scan using queuert_job_v2_dirty_blocked_pkey on queuert_job_v2_dirty_blocked
                                ->  Index Only Scan using queuert_job_blocker_pkey on queuert_job_blocker jb
                                      Index Cond: (job_id = dependent.job_id)
                          ->  Index Scan using queuert_job_v2_pkey on queuert_job_v2 h
                                Index Cond: (id = jb.blocked_by_chain_id)
        ->  Index Scan using queuert_job_v2_pkey on queuert_job_v2 j
              Index Cond: (id = c.job_id)
              Filter: (status = 'blocked'::text)
```

9. `UPDATE public.queuert_job_v2 j SET status = 'pending', attempt_at = NULL, attempt_by = NULL, attempt_token = N`

```
Update on queuert_job_v2 j
  ->  Nested Loop Anti Join
        Join Filter: (w.id = j.attempt_by)
        ->  Bitmap Heap Scan on queuert_job_v2 j
              Recheck Cond: (status = 'running'::text)
              ->  Bitmap Index Scan on queuert_job_attempt_by_idx_v2
        ->  Materialize
              ->  Index Scan using queuert_worker_pkey on queuert_worker w
```

10. `INSERT INTO public.queuert_migration (name) VALUES ($1) ON CONFLICT (name) DO NOTHING`

```
Insert on queuert_migration
  Conflict Resolution: NOTHING
  Conflict Arbiter Indexes: queuert_migration_pkey
  ->  Result
```

11. `DELETE FROM public.queuert_migration_lock WHERE id = 1 AND locked_by = $1`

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

4. `SELECT EXISTS ( SELECT 1 FROM pg_catalog.pg_attribute WHERE attrelid = to_regclass('public.queuert_job') AND a`

```
Result
  InitPlan 1
    ->  Index Scan using pg_attribute_relid_attnam_index on pg_attribute
          Index Cond: ((attrelid = (to_regclass('public.queuert_job'::text))::oid) AND (attname = 'blocking'::name))
          Filter: (NOT attisdropped)
```

5. `SELECT to_regclass('public.queuert_job_v2_copied') IS NOT NULL AS copied`

```
Result
```

6. `WITH source AS ( SELECT created_at, scheduled_at, completed_at, last_attempt_at, attempt_at, chain_completed_a`

```
Result
  CTE source
    ->  Limit
          ->  LockRows
                ->  Index Scan using queuert_job_pkey on queuert_job
  CTE copied
    ->  Insert on queuert_job_v2
          Conflict Resolution: NOTHING
          Conflict Arbiter Indexes: queuert_job_v2_pkey
          ->  CTE Scan on source
                SubPlan 2
                  ->  Aggregate
                        ->  Nested Loop Left Join
                              Filter: (h.chain_status IS DISTINCT FROM 'completed'::text)
                              ->  Index Only Scan using queuert_job_blocker_pkey on queuert_job_blocker jb
                                    Index Cond: (job_id = source.id)
                              ->  Index Scan using queuert_job_pkey on queuert_job h
                                    Index Cond: (id = jb.blocked_by_chain_id)
                SubPlan 3
                  ->  Aggregate
                        ->  Nested Loop Left Join
                              Filter: (h_1.chain_status IS DISTINCT FROM 'completed'::text)
                              ->  Index Only Scan using queuert_job_blocker_pkey on queuert_job_blocker jb_1
                                    Index Cond: (job_id = source.id)
                              ->  Index Scan using queuert_job_pkey on queuert_job h_1
                                    Index Cond: (id = jb_1.blocked_by_chain_id)
                SubPlan 4
                  ->  Index Only Scan using queuert_job_blocker_chain_idx on queuert_job_blocker jb_2
                        Index Cond: (blocked_by_chain_id = source.id)
                SubPlan 5
                  ->  Aggregate
                        ->  Nested Loop Left Join
                              Filter: (h_2.chain_status IS DISTINCT FROM 'completed'::text)
                              ->  Index Only Scan using queuert_job_blocker_pkey on queuert_job_blocker jb_3
                                    Index Cond: (job_id = source.id)
                              ->  Index Scan using queuert_job_pkey on queuert_job h_2
                                    Index Cond: (id = jb_3.blocked_by_chain_id)
  InitPlan 7
    ->  Limit
          ->  Sort
                Sort Key: source_1.id DESC
                ->  CTE Scan on source source_1
```

7. `UPDATE public.queuert_migration_lock SET locked_until = now() + ($2::double precision * interval '1 millisecon`

```
Update on queuert_migration_lock
  ->  Seq Scan on queuert_migration_lock
        Filter: ((id = 1) AND (locked_by = '<uuid>'::text))
```

8. `UPDATE public.queuert_job_v2 h SET blocking = EXISTS ( SELECT 1 FROM public.queuert_job_blocker jb WHERE jb.bl`

```
Update on queuert_job_v2 h
  ->  Nested Loop
        ->  Index Scan using queuert_job_v2_dirty_pkey on queuert_job_v2_dirty
        ->  Index Scan using queuert_job_v2_pkey on queuert_job_v2 h
              Index Cond: (id = queuert_job_v2_dirty.chain_id)
              Filter: (chain_index = 0)
        SubPlan 1
          ->  Index Only Scan using queuert_job_blocker_chain_idx on queuert_job_blocker jb
                Index Cond: (blocked_by_chain_id = h.id)
```

9. `UPDATE public.queuert_job_v2 j SET blockers_remaining = c.blockers_remaining, status = CASE WHEN c.blockers_re`

```
Update on queuert_job_v2 j
  ->  Nested Loop
        ->  Subquery Scan on c
              ->  GroupAggregate
                    Group Key: jb.job_id
                    ->  Nested Loop Left Join
                          ->  Nested Loop
                                ->  Unique
                                      ->  Sort
                                            Sort Key: dependent.job_id
                                            ->  Append
                                                  ->  Nested Loop
                                                        ->  Nested Loop
                                                              ->  Index Only Scan using queuert_job_v2_completed_pkey on queuert_job_v2_completed
                                                              ->  Index Scan using queuert_job_blocker_chain_idx on queuert_job_blocker dependent
                                                                    Index Cond: (blocked_by_chain_id = queuert_job_v2_completed.chain_id)
                                                        ->  Memoize
                                                              Cache Key: dependent.job_id
                                                              Cache Mode: logical
                                                              ->  Index Scan using queuert_job_v2_pkey on queuert_job_v2 d
                                                                    Index Cond: (id = dependent.job_id)
                                                                    Filter: (status = 'blocked'::text)
                                                  ->  Index Only Scan using queuert_job_v2_dirty_blocked_pkey on queuert_job_v2_dirty_blocked
                                ->  Index Only Scan using queuert_job_blocker_pkey on queuert_job_blocker jb
                                      Index Cond: (job_id = dependent.job_id)
                          ->  Memoize
                                Cache Key: jb.blocked_by_chain_id
                                Cache Mode: logical
                                ->  Index Scan using queuert_job_v2_pkey on queuert_job_v2 h
                                      Index Cond: (id = jb.blocked_by_chain_id)
        ->  Index Scan using queuert_job_v2_pkey on queuert_job_v2 j
              Index Cond: (id = c.job_id)
              Filter: (status = 'blocked'::text)
```

10. `UPDATE public.queuert_job_v2 j SET status = 'pending', attempt_at = NULL, attempt_by = NULL, attempt_token = N`

```
Update on queuert_job_v2 j
  ->  Nested Loop Anti Join
        Join Filter: (w.id = j.attempt_by)
        ->  Bitmap Heap Scan on queuert_job_v2 j
              Recheck Cond: (status = 'running'::text)
              ->  Bitmap Index Scan on queuert_job_attempt_by_idx_v2
        ->  Materialize
              ->  Index Scan using queuert_worker_pkey on queuert_worker w
```

11. `INSERT INTO public.queuert_migration (name) VALUES ($1) ON CONFLICT (name) DO NOTHING`

```
Insert on queuert_migration
  Conflict Resolution: NOTHING
  Conflict Arbiter Indexes: queuert_migration_pkey
  ->  Result
```

12. `DELETE FROM public.queuert_migration_lock WHERE id = 1 AND locked_by = $1`

```
Delete on queuert_migration_lock
  ->  Seq Scan on queuert_migration_lock
        Filter: ((id = 1) AND (locked_by = '<uuid>'::text))
```

## Scale 100, schema v1 writers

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

4. `SELECT EXISTS ( SELECT 1 FROM pg_catalog.pg_attribute WHERE attrelid = to_regclass('public.queuert_job') AND a`

```
Result
  InitPlan 1
    ->  Index Scan using pg_attribute_relid_attnam_index on pg_attribute
          Index Cond: ((attrelid = (to_regclass('public.queuert_job'::text))::oid) AND (attname = 'blocking'::name))
          Filter: (NOT attisdropped)
```

5. `SELECT to_regclass('public.queuert_job_v2_copied') IS NOT NULL AS copied`

```
Result
```

6. `WITH source AS ( SELECT created_at, scheduled_at, completed_at, last_attempt_at, attempt_at, chain_completed_a`

```
Result
  CTE source
    ->  Limit
          ->  LockRows
                ->  Index Scan using queuert_job_pkey on queuert_job
  CTE copied
    ->  Insert on queuert_job_v2
          Conflict Resolution: NOTHING
          Conflict Arbiter Indexes: queuert_job_v2_pkey
          ->  CTE Scan on source
                SubPlan 2
                  ->  Aggregate
                        ->  Nested Loop Left Join
                              Filter: (h.chain_status IS DISTINCT FROM 'completed'::text)
                              ->  Index Only Scan using queuert_job_blocker_pkey on queuert_job_blocker jb
                                    Index Cond: (job_id = source.id)
                              ->  Index Scan using queuert_job_pkey on queuert_job h
                                    Index Cond: (id = jb.blocked_by_chain_id)
                SubPlan 3
                  ->  Aggregate
                        ->  Nested Loop Left Join
                              Filter: (h_1.chain_status IS DISTINCT FROM 'completed'::text)
                              ->  Index Only Scan using queuert_job_blocker_pkey on queuert_job_blocker jb_1
                                    Index Cond: (job_id = source.id)
                              ->  Index Scan using queuert_job_pkey on queuert_job h_1
                                    Index Cond: (id = jb_1.blocked_by_chain_id)
                SubPlan 4
                  ->  Index Only Scan using queuert_job_blocker_chain_idx on queuert_job_blocker jb_2
                        Index Cond: (blocked_by_chain_id = source.id)
                SubPlan 5
                  ->  Aggregate
                        ->  Nested Loop Left Join
                              Filter: (h_2.chain_status IS DISTINCT FROM 'completed'::text)
                              ->  Index Only Scan using queuert_job_blocker_pkey on queuert_job_blocker jb_3
                                    Index Cond: (job_id = source.id)
                              ->  Index Scan using queuert_job_pkey on queuert_job h_2
                                    Index Cond: (id = jb_3.blocked_by_chain_id)
  InitPlan 7
    ->  Limit
          ->  Sort
                Sort Key: source_1.id DESC
                ->  CTE Scan on source source_1
```

7. `UPDATE public.queuert_migration_lock SET locked_until = now() + ($2::double precision * interval '1 millisecon`

```
Update on queuert_migration_lock
  ->  Seq Scan on queuert_migration_lock
        Filter: ((id = 1) AND (locked_by = '<uuid>'::text))
```

8. `UPDATE public.queuert_job_v2 h SET blocking = EXISTS ( SELECT 1 FROM public.queuert_job_blocker jb WHERE jb.bl`

```
Update on queuert_job_v2 h
  ->  Nested Loop
        ->  Index Scan using queuert_job_v2_dirty_pkey on queuert_job_v2_dirty
        ->  Index Scan using queuert_job_v2_pkey on queuert_job_v2 h
              Index Cond: (id = queuert_job_v2_dirty.chain_id)
              Filter: (chain_index = 0)
        SubPlan 1
          ->  Index Only Scan using queuert_job_blocker_chain_idx on queuert_job_blocker jb
                Index Cond: (blocked_by_chain_id = h.id)
```

9. `UPDATE public.queuert_job_v2 j SET blockers_remaining = c.blockers_remaining, status = CASE WHEN c.blockers_re`

```
Update on queuert_job_v2 j
  ->  Nested Loop
        ->  Subquery Scan on c
              ->  GroupAggregate
                    Group Key: jb.job_id
                    ->  Nested Loop Left Join
                          ->  Nested Loop
                                ->  Unique
                                      ->  Merge Append
                                            Sort Key: dependent.job_id
                                            ->  Nested Loop
                                                  ->  Nested Loop
                                                        ->  Index Only Scan using queuert_job_blocker_pkey on queuert_job_blocker dependent
                                                        ->  Memoize
                                                              Cache Key: dependent.job_id
                                                              Cache Mode: logical
                                                              ->  Index Scan using queuert_job_v2_pkey on queuert_job_v2 d
                                                                    Index Cond: (id = dependent.job_id)
                                                                    Filter: (status = 'blocked'::text)
                                                  ->  Memoize
                                                        Cache Key: dependent.blocked_by_chain_id
                                                        Cache Mode: logical
                                                        ->  Index Only Scan using queuert_job_v2_completed_pkey on queuert_job_v2_completed
                                                              Index Cond: (chain_id = dependent.blocked_by_chain_id)
                                            ->  Index Only Scan using queuert_job_v2_dirty_blocked_pkey on queuert_job_v2_dirty_blocked
                                ->  Index Only Scan using queuert_job_blocker_pkey on queuert_job_blocker jb
                                      Index Cond: (job_id = dependent.job_id)
                          ->  Memoize
                                Cache Key: jb.blocked_by_chain_id
                                Cache Mode: logical
                                ->  Index Scan using queuert_job_v2_pkey on queuert_job_v2 h
                                      Index Cond: (id = jb.blocked_by_chain_id)
        ->  Index Scan using queuert_job_v2_pkey on queuert_job_v2 j
              Index Cond: (id = c.job_id)
              Filter: (status = 'blocked'::text)
```

10. `UPDATE public.queuert_job_v2 j SET status = 'pending', attempt_at = NULL, attempt_by = NULL, attempt_token = N`

```
Update on queuert_job_v2 j
  ->  Nested Loop Anti Join
        Join Filter: (w.id = j.attempt_by)
        ->  Bitmap Heap Scan on queuert_job_v2 j
              Recheck Cond: (status = 'running'::text)
              ->  Bitmap Index Scan on queuert_job_attempt_by_idx_v2
        ->  Materialize
              ->  Index Scan using queuert_worker_pkey on queuert_worker w
```

11. `INSERT INTO public.queuert_migration (name) VALUES ($1) ON CONFLICT (name) DO NOTHING`

```
Insert on queuert_migration
  Conflict Resolution: NOTHING
  Conflict Arbiter Indexes: queuert_migration_pkey
  ->  Result
```

12. `DELETE FROM public.queuert_migration_lock WHERE id = 1 AND locked_by = $1`

```
Delete on queuert_migration_lock
  ->  Seq Scan on queuert_migration_lock
        Filter: ((id = 1) AND (locked_by = '<uuid>'::text))
```

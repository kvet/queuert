# PostgreSQL query plans

Plans of every statement each query-performance case runs, at scale 100, without cost and row estimates, and with IDs and timestamps replaced by placeholders. Rerun `pnpm start` after a query or index change and review the diff.

## getChains/default

1. `getChains`

```
Nested Loop Left Join
  ->  Index Scan using queuert_job_pkey on queuert_job head_job
        Index Cond: (id = ANY ('{<uuid>}'::uuid[]))
        Filter: (chain_index = 0)
  ->  Index Scan using queuert_job_pkey on queuert_job
        Index Cond: (id = COALESCE(head_job.chain_tail_id, (SubPlan 1)))
        Filter: (chain_index > 0)
        SubPlan 1
          ->  Limit
                ->  Index Scan Backward using queuert_chain_index_idx on queuert_job x
                      Index Cond: (chain_id = head_job.id)
```

## getChains/lock

1. `getChainsLocked`

```
Result
  One-Time Filter: ((InitPlan 6).col1 > 0)
  CTE head_job_ids
    ->  HashAggregate
          Group Key: unnest('{<uuid>}'::uuid[])
          ->  ProjectSet
                ->  Result
  CTE head_job_levels
    ->  Recursive Union
          ->  Result
                One-Time Filter: ((InitPlan 2).col1 > 1)
                InitPlan 2
                  ->  Aggregate
                        ->  CTE Scan on head_job_ids
                ->  CTE Scan on head_job_ids i
          ->  Nested Loop
                ->  WorkTable Scan on head_job_levels l
                      Filter: (level < 1000)
                ->  Append
                      ->  Subquery Scan on "*SELECT* 1"
                            Filter: ("*SELECT* 1".blocked_by_chain_id <> l.chain_id)
                            ->  Index Only Scan using queuert_job_blocker_pkey on queuert_job_blocker jb
                                  Index Cond: (job_id = l.chain_id)
                      ->  Subquery Scan on "*SELECT* 2"
                            Filter: ("*SELECT* 2".blocked_by_chain_id <> l.chain_id)
                            ->  Nested Loop
                                  ->  Index Scan using queuert_chain_index_idx on queuert_job m
                                        Index Cond: (chain_id = l.chain_id)
                                  ->  Index Only Scan using queuert_job_blocker_pkey on queuert_job_blocker jb_1
                                        Index Cond: (job_id = m.id)
  CTE head_job
    ->  LockRows
          ->  Sort
                Sort Key: (COALESCE(l_1.level, 0)), h.id
                ->  Hash Right Join
                      Hash Cond: (l_1.head_id = h.id)
                      ->  Subquery Scan on l_1
                            ->  HashAggregate
                                  Group Key: head_job_levels.head_id
                                  ->  CTE Scan on head_job_levels
                      ->  Hash
                            ->  Nested Loop
                                  ->  HashAggregate
                                        Group Key: head_job_ids_1.id
                                        ->  CTE Scan on head_job_ids head_job_ids_1
                                  ->  Index Scan using queuert_job_pkey on queuert_job h
                                        Index Cond: (id = head_job_ids_1.id)
                                        Filter: (chain_index = 0)
  InitPlan 6
    ->  Aggregate
          ->  CTE Scan on head_job head_job_1
  ->  Nested Loop Left Join
        ->  CTE Scan on head_job
        ->  Index Scan using queuert_job_pkey on queuert_job
              Index Cond: (id = COALESCE(head_job.chain_tail_id, (SubPlan 5)))
              Filter: (chain_index > 0)
              SubPlan 5
                ->  Limit
                      ->  Index Scan Backward using queuert_chain_index_idx on queuert_job x
                            Index Cond: (chain_id = head_job.id)
```

## getChains/batch100

1. `getChains`

```
Nested Loop Left Join
  ->  Bitmap Heap Scan on queuert_job head_job
        Recheck Cond: (id = ANY ('{<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>}'::uuid[]))
        Filter: (chain_index = 0)
        ->  Bitmap Index Scan on queuert_job_pkey
              Index Cond: (id = ANY ('{<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>}'::uuid[]))
  ->  Index Scan using queuert_job_pkey on queuert_job
        Index Cond: (id = COALESCE(head_job.chain_tail_id, (SubPlan 1)))
        Filter: (chain_index > 0)
        SubPlan 1
          ->  Limit
                ->  Index Scan Backward using queuert_chain_index_idx on queuert_job x
                      Index Cond: (chain_id = head_job.id)
```

## getChains/lockBatch100

1. `getChainsLocked`

```
Result
  One-Time Filter: ((InitPlan 6).col1 > 0)
  CTE head_job_ids
    ->  HashAggregate
          Group Key: unnest('{<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>}'::uuid[])
          ->  ProjectSet
                ->  Result
  CTE head_job_levels
    ->  Recursive Union
          ->  Result
                One-Time Filter: ((InitPlan 2).col1 > 1)
                InitPlan 2
                  ->  Aggregate
                        ->  CTE Scan on head_job_ids
                ->  CTE Scan on head_job_ids i
          ->  Nested Loop
                ->  WorkTable Scan on head_job_levels l
                      Filter: (level < 1000)
                ->  Append
                      ->  Subquery Scan on "*SELECT* 1"
                            Filter: ("*SELECT* 1".blocked_by_chain_id <> l.chain_id)
                            ->  Index Only Scan using queuert_job_blocker_pkey on queuert_job_blocker jb
                                  Index Cond: (job_id = l.chain_id)
                      ->  Subquery Scan on "*SELECT* 2"
                            Filter: ("*SELECT* 2".blocked_by_chain_id <> l.chain_id)
                            ->  Nested Loop
                                  ->  Index Scan using queuert_chain_index_idx on queuert_job m
                                        Index Cond: (chain_id = l.chain_id)
                                  ->  Index Only Scan using queuert_job_blocker_pkey on queuert_job_blocker jb_1
                                        Index Cond: (job_id = m.id)
  CTE head_job
    ->  LockRows
          ->  Sort
                Sort Key: (COALESCE(l_1.level, 0)), h.id
                ->  Hash Left Join
                      Hash Cond: (h.id = l_1.head_id)
                      ->  Nested Loop
                            ->  HashAggregate
                                  Group Key: head_job_ids_1.id
                                  ->  CTE Scan on head_job_ids head_job_ids_1
                            ->  Index Scan using queuert_job_pkey on queuert_job h
                                  Index Cond: (id = head_job_ids_1.id)
                                  Filter: (chain_index = 0)
                      ->  Hash
                            ->  Subquery Scan on l_1
                                  ->  HashAggregate
                                        Group Key: head_job_levels.head_id
                                        ->  CTE Scan on head_job_levels
  InitPlan 6
    ->  Aggregate
          ->  CTE Scan on head_job head_job_1
  ->  Nested Loop Left Join
        ->  CTE Scan on head_job
        ->  Index Scan using queuert_job_pkey on queuert_job
              Index Cond: (id = COALESCE(head_job.chain_tail_id, (SubPlan 5)))
              Filter: (chain_index > 0)
              SubPlan 5
                ->  Limit
                      ->  Index Scan Backward using queuert_chain_index_idx on queuert_job x
                            Index Cond: (chain_id = head_job.id)
```

## getChainTails/default

1. `getChainTails`

```
Nested Loop Left Join
  ->  Index Scan using queuert_job_pkey on queuert_job head_job
        Index Cond: (id = ANY ('{<uuid>}'::uuid[]))
        Filter: (chain_index = 0)
  ->  Index Scan using queuert_job_pkey on queuert_job
        Index Cond: (id = COALESCE(head_job.chain_tail_id, (SubPlan 1)))
        Filter: (chain_index > 0)
        SubPlan 1
          ->  Limit
                ->  Index Scan Backward using queuert_chain_index_idx on queuert_job x
                      Index Cond: (chain_id = head_job.id)
```

## getChainTails/lock

1. `getChainTailsLocked`

```
Result
  One-Time Filter: ((InitPlan 5).col1 > 0)
  CTE head_job_ids
    ->  HashAggregate
          Group Key: unnest('{<uuid>}'::uuid[])
          ->  ProjectSet
                ->  Result
  CTE head_job_levels
    ->  Recursive Union
          ->  Result
                One-Time Filter: ((InitPlan 2).col1 > 1)
                InitPlan 2
                  ->  Aggregate
                        ->  CTE Scan on head_job_ids
                ->  CTE Scan on head_job_ids i
          ->  Nested Loop
                ->  WorkTable Scan on head_job_levels l
                      Filter: (level < 1000)
                ->  Append
                      ->  Subquery Scan on "*SELECT* 1"
                            Filter: ("*SELECT* 1".blocked_by_chain_id <> l.chain_id)
                            ->  Index Only Scan using queuert_job_blocker_pkey on queuert_job_blocker jb
                                  Index Cond: (job_id = l.chain_id)
                      ->  Subquery Scan on "*SELECT* 2"
                            Filter: ("*SELECT* 2".blocked_by_chain_id <> l.chain_id)
                            ->  Nested Loop
                                  ->  Index Scan using queuert_chain_index_idx on queuert_job m
                                        Index Cond: (chain_id = l.chain_id)
                                  ->  Index Only Scan using queuert_job_blocker_pkey on queuert_job_blocker jb_1
                                        Index Cond: (job_id = m.id)
  CTE head_job
    ->  LockRows
          ->  Sort
                Sort Key: (COALESCE(l_1.level, 0)), h.id
                ->  Hash Right Join
                      Hash Cond: (l_1.head_id = h.id)
                      ->  Subquery Scan on l_1
                            ->  HashAggregate
                                  Group Key: head_job_levels.head_id
                                  ->  CTE Scan on head_job_levels
                      ->  Hash
                            ->  Nested Loop
                                  ->  HashAggregate
                                        Group Key: head_job_ids_1.id
                                        ->  CTE Scan on head_job_ids head_job_ids_1
                                  ->  Index Scan using queuert_job_pkey on queuert_job h
                                        Index Cond: (id = head_job_ids_1.id)
                                        Filter: (chain_index = 0)
  InitPlan 5
    ->  Aggregate
          ->  CTE Scan on head_job head_job_1
  ->  Nested Loop Left Join
        ->  CTE Scan on head_job
        ->  Subquery Scan on tail_job
              ->  LockRows
                    InitPlan 6
                      ->  Limit
                            ->  Index Scan Backward using queuert_chain_index_idx on queuert_job x
                                  Index Cond: (chain_id = head_job.id)
                    ->  Index Scan using queuert_job_pkey on queuert_job
                          Index Cond: (id = COALESCE(head_job.chain_tail_id, (InitPlan 6).col1))
                          Filter: (chain_index > 0)
```

## getChainTails/batch100

1. `getChainTails`

```
Nested Loop Left Join
  ->  Bitmap Heap Scan on queuert_job head_job
        Recheck Cond: (id = ANY ('{<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>}'::uuid[]))
        Filter: (chain_index = 0)
        ->  Bitmap Index Scan on queuert_job_pkey
              Index Cond: (id = ANY ('{<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>}'::uuid[]))
  ->  Index Scan using queuert_job_pkey on queuert_job
        Index Cond: (id = COALESCE(head_job.chain_tail_id, (SubPlan 1)))
        Filter: (chain_index > 0)
        SubPlan 1
          ->  Limit
                ->  Index Scan Backward using queuert_chain_index_idx on queuert_job x
                      Index Cond: (chain_id = head_job.id)
```

## getChainTails/lockBatch100

1. `getChainTailsLocked`

```
Result
  One-Time Filter: ((InitPlan 5).col1 > 0)
  CTE head_job_ids
    ->  HashAggregate
          Group Key: unnest('{<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>}'::uuid[])
          ->  ProjectSet
                ->  Result
  CTE head_job_levels
    ->  Recursive Union
          ->  Result
                One-Time Filter: ((InitPlan 2).col1 > 1)
                InitPlan 2
                  ->  Aggregate
                        ->  CTE Scan on head_job_ids
                ->  CTE Scan on head_job_ids i
          ->  Nested Loop
                ->  WorkTable Scan on head_job_levels l
                      Filter: (level < 1000)
                ->  Append
                      ->  Subquery Scan on "*SELECT* 1"
                            Filter: ("*SELECT* 1".blocked_by_chain_id <> l.chain_id)
                            ->  Index Only Scan using queuert_job_blocker_pkey on queuert_job_blocker jb
                                  Index Cond: (job_id = l.chain_id)
                      ->  Subquery Scan on "*SELECT* 2"
                            Filter: ("*SELECT* 2".blocked_by_chain_id <> l.chain_id)
                            ->  Nested Loop
                                  ->  Index Scan using queuert_chain_index_idx on queuert_job m
                                        Index Cond: (chain_id = l.chain_id)
                                  ->  Index Only Scan using queuert_job_blocker_pkey on queuert_job_blocker jb_1
                                        Index Cond: (job_id = m.id)
  CTE head_job
    ->  LockRows
          ->  Sort
                Sort Key: (COALESCE(l_1.level, 0)), h.id
                ->  Hash Left Join
                      Hash Cond: (h.id = l_1.head_id)
                      ->  Nested Loop
                            ->  HashAggregate
                                  Group Key: head_job_ids_1.id
                                  ->  CTE Scan on head_job_ids head_job_ids_1
                            ->  Index Scan using queuert_job_pkey on queuert_job h
                                  Index Cond: (id = head_job_ids_1.id)
                                  Filter: (chain_index = 0)
                      ->  Hash
                            ->  Subquery Scan on l_1
                                  ->  HashAggregate
                                        Group Key: head_job_levels.head_id
                                        ->  CTE Scan on head_job_levels
  InitPlan 5
    ->  Aggregate
          ->  CTE Scan on head_job head_job_1
  ->  Nested Loop Left Join
        ->  CTE Scan on head_job
        ->  Subquery Scan on tail_job
              ->  LockRows
                    InitPlan 6
                      ->  Limit
                            ->  Index Scan Backward using queuert_chain_index_idx on queuert_job x
                                  Index Cond: (chain_id = head_job.id)
                    ->  Index Scan using queuert_job_pkey on queuert_job
                          Index Cond: (id = COALESCE(head_job.chain_tail_id, (InitPlan 6).col1))
                          Filter: (chain_index > 0)
```

## getJobs/default

1. `getJobs`

```
Nested Loop
  ->  Index Scan using queuert_job_pkey on queuert_job j
        Index Cond: (id = ANY ('{<uuid>}'::uuid[]))
  ->  Index Scan using queuert_job_pkey on queuert_job h
        Index Cond: (id = j.chain_id)
```

## getJobs/lock

1. `getJobsLocked`

```
Nested Loop
  Join Filter: (j.chain_id = h.id)
  CTE locked_heads_ids
    ->  Unique
          ->  Sort
                Sort Key: c.chain_id
                ->  Nested Loop
                      ->  HashAggregate
                            Group Key: unnest('{<uuid>}'::uuid[])
                            ->  ProjectSet
                                  ->  Result
                      ->  Index Scan using queuert_job_pkey on queuert_job c
                            Index Cond: (id = (unnest('{<uuid>}'::uuid[])))
  CTE locked_heads_levels
    ->  Recursive Union
          ->  Result
                One-Time Filter: ((InitPlan 2).col1 > 1)
                InitPlan 2
                  ->  Aggregate
                        ->  CTE Scan on locked_heads_ids
                ->  CTE Scan on locked_heads_ids i
          ->  Nested Loop
                ->  WorkTable Scan on locked_heads_levels l
                      Filter: (level < 1000)
                ->  Append
                      ->  Subquery Scan on "*SELECT* 1"
                            Filter: ("*SELECT* 1".blocked_by_chain_id <> l.chain_id)
                            ->  Index Only Scan using queuert_job_blocker_pkey on queuert_job_blocker jb
                                  Index Cond: (job_id = l.chain_id)
                      ->  Subquery Scan on "*SELECT* 2"
                            Filter: ("*SELECT* 2".blocked_by_chain_id <> l.chain_id)
                            ->  Nested Loop
                                  ->  Index Scan using queuert_chain_index_idx on queuert_job m
                                        Index Cond: (chain_id = l.chain_id)
                                  ->  Index Only Scan using queuert_job_blocker_pkey on queuert_job_blocker jb_1
                                        Index Cond: (job_id = m.id)
  CTE locked_heads
    ->  LockRows
          ->  Sort
                Sort Key: (COALESCE(l_1.level, 0)), h_1.id
                ->  Hash Right Join
                      Hash Cond: (l_1.head_id = h_1.id)
                      ->  Subquery Scan on l_1
                            ->  HashAggregate
                                  Group Key: locked_heads_levels.head_id
                                  ->  CTE Scan on locked_heads_levels
                      ->  Hash
                            ->  Nested Loop
                                  ->  HashAggregate
                                        Group Key: locked_heads_ids_1.id
                                        ->  CTE Scan on locked_heads_ids locked_heads_ids_1
                                  ->  Index Scan using queuert_job_pkey on queuert_job h_1
                                        Index Cond: (id = locked_heads_ids_1.id)
                                        Filter: (chain_index = 0)
  CTE locked_jobs
    ->  LockRows
          InitPlan 5
            ->  Aggregate
                  ->  CTE Scan on locked_heads
          ->  Result
                One-Time Filter: ((InitPlan 5).col1 >= 0)
                ->  Index Scan using queuert_job_pkey on queuert_job j_1
                      Index Cond: (id = ANY ('{<uuid>}'::uuid[]))
  ->  CTE Scan on locked_jobs j
  ->  CTE Scan on locked_heads h
```

## getJobs/batch100

1. `getJobs`

```
Nested Loop
  ->  Bitmap Heap Scan on queuert_job j
        Recheck Cond: (id = ANY ('{<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>}'::uuid[]))
        ->  Bitmap Index Scan on queuert_job_pkey
              Index Cond: (id = ANY ('{<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>}'::uuid[]))
  ->  Index Scan using queuert_job_pkey on queuert_job h
        Index Cond: (id = j.chain_id)
```

## getJobs/lockBatch100

1. `getJobsLocked`

```
Hash Join
  Hash Cond: (j.chain_id = h.id)
  CTE locked_heads_ids
    ->  Unique
          ->  Sort
                Sort Key: c.chain_id
                ->  Nested Loop
                      ->  HashAggregate
                            Group Key: unnest('{<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>}'::uuid[])
                            ->  ProjectSet
                                  ->  Result
                      ->  Index Scan using queuert_job_pkey on queuert_job c
                            Index Cond: (id = (unnest('{<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>}'::uuid[])))
  CTE locked_heads_levels
    ->  Recursive Union
          ->  Result
                One-Time Filter: ((InitPlan 2).col1 > 1)
                InitPlan 2
                  ->  Aggregate
                        ->  CTE Scan on locked_heads_ids
                ->  CTE Scan on locked_heads_ids i
          ->  Nested Loop
                ->  WorkTable Scan on locked_heads_levels l
                      Filter: (level < 1000)
                ->  Append
                      ->  Subquery Scan on "*SELECT* 1"
                            Filter: ("*SELECT* 1".blocked_by_chain_id <> l.chain_id)
                            ->  Index Only Scan using queuert_job_blocker_pkey on queuert_job_blocker jb
                                  Index Cond: (job_id = l.chain_id)
                      ->  Subquery Scan on "*SELECT* 2"
                            Filter: ("*SELECT* 2".blocked_by_chain_id <> l.chain_id)
                            ->  Nested Loop
                                  ->  Index Scan using queuert_chain_index_idx on queuert_job m
                                        Index Cond: (chain_id = l.chain_id)
                                  ->  Index Only Scan using queuert_job_blocker_pkey on queuert_job_blocker jb_1
                                        Index Cond: (job_id = m.id)
  CTE locked_heads
    ->  LockRows
          ->  Sort
                Sort Key: (COALESCE(l_1.level, 0)), h_1.id
                ->  Hash Left Join
                      Hash Cond: (h_1.id = l_1.head_id)
                      ->  Nested Loop
                            ->  HashAggregate
                                  Group Key: locked_heads_ids_1.id
                                  ->  CTE Scan on locked_heads_ids locked_heads_ids_1
                            ->  Index Scan using queuert_job_pkey on queuert_job h_1
                                  Index Cond: (id = locked_heads_ids_1.id)
                                  Filter: (chain_index = 0)
                      ->  Hash
                            ->  Subquery Scan on l_1
                                  ->  HashAggregate
                                        Group Key: locked_heads_levels.head_id
                                        ->  CTE Scan on locked_heads_levels
  CTE locked_jobs
    ->  LockRows
          InitPlan 5
            ->  Aggregate
                  ->  CTE Scan on locked_heads
          ->  Sort
                Sort Key: j_1.id
                ->  Result
                      One-Time Filter: ((InitPlan 5).col1 >= 0)
                      ->  Bitmap Heap Scan on queuert_job j_1
                            Recheck Cond: (id = ANY ('{<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>}'::uuid[]))
                            ->  Bitmap Index Scan on queuert_job_pkey
                                  Index Cond: (id = ANY ('{<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>}'::uuid[]))
  ->  CTE Scan on locked_jobs j
  ->  Hash
        ->  CTE Scan on locked_heads h
```

## getWorkers/default

1. `getWorkers`

```
Seq Scan on queuert_worker
  Filter: (id = ANY ('{<uuid>,<uuid>,<uuid>}'::uuid[]))
```

## getWorkers/lock

1. `getWorkersLocked`

```
LockRows
  ->  Sort
        Sort Key: id
        ->  Seq Scan on queuert_worker
              Filter: (id = ANY ('{<uuid>,<uuid>,<uuid>}'::uuid[]))
```

## getWorkers/batch100

1. `getWorkers`

```
Seq Scan on queuert_worker
  Filter: (id = ANY ('{<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>}'::uuid[]))
```

## getWorkers/lockBatch100

1. `getWorkersLocked`

```
LockRows
  ->  Sort
        Sort Key: id
        ->  Seq Scan on queuert_worker
              Filter: (id = ANY ('{<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>}'::uuid[]))
```

## createJobs/default

1. `createJobs`

```
Sort
  Sort Key: ed.ord
  CTE input_data
    ->  Nested Loop
          Join Filter: (raw.ord = t.ord)
          ->  Function Scan on raw
          ->  Function Scan on unnest t
  CTE existing_deduplicated
    ->  Unique
          ->  Sort
                Sort Key: id2.ord, j.created_at DESC
                ->  Nested Loop
                      ->  CTE Scan on input_data id2
                            Filter: ((dedup_key IS NOT NULL) AND ((dedup_scope = 'incomplete'::text) OR (dedup_scope = 'any'::text)))
                      ->  Bitmap Heap Scan on queuert_job j
                            Recheck Cond: ((id2.dedup_key = chain_identity_key) AND (chain_index = 0))
                            Filter: ((id2.type_name = type_name) AND (((id2.dedup_scope = 'incomplete'::text) AND (chain_status <> 'completed'::text)) OR (id2.dedup_scope = 'any'::text)))
                            ->  Bitmap Index Scan on queuert_chain_identity_idx
                                  Index Cond: (chain_identity_key = id2.dedup_key)
  CTE to_insert_all
    ->  Nested Loop Anti Join
          Join Filter: (ed_1.ord = id2_1.ord)
          ->  CTE Scan on input_data id2_1
          ->  CTE Scan on existing_deduplicated ed_1
  CTE to_insert
    ->  CTE Scan on to_insert_all tia_1
          Filter: ((dedup_key IS NULL) OR (NOT EXISTS(SubPlan 4)))
          SubPlan 4
            ->  CTE Scan on to_insert_all tia2
                  Filter: ((ord < tia_1.ord) AND (dedup_key = tia_1.dedup_key) AND (type_name = tia_1.type_name))
  CTE inserted_jobs
    ->  Insert on queuert_job queuert_job_1
          InitPlan 6
            ->  Result
                  One-Time Filter: false
          ->  Result
                One-Time Filter: (NOT (InitPlan 6).col1)
                ->  CTE Scan on to_insert ti_2
  ->  Append
        ->  Nested Loop Left Join
              ->  CTE Scan on existing_deduplicated ed
              ->  Index Scan using queuert_job_pkey on queuert_job
                    Index Cond: (id = COALESCE(ed.chain_tail_id, (SubPlan 8)))
                    Filter: (chain_index > 0)
                    SubPlan 8
                      ->  Limit
                            ->  Index Scan Backward using queuert_chain_index_idx on queuert_job x
                                  Index Cond: (chain_id = ed.id)
        ->  Nested Loop
              Join Filter: ((ti.chain_id = ij.chain_id) AND (ti.chain_index = ij.chain_index))
              ->  Nested Loop
                    Join Filter: ((tia.ord <> ti.ord) AND (tia.dedup_key = ti.dedup_key) AND (tia.type_name = ti.type_name))
                    ->  CTE Scan on to_insert_all tia
                          Filter: (dedup_key IS NOT NULL)
                    ->  CTE Scan on to_insert ti
              ->  CTE Scan on inserted_jobs ij
        ->  Nested Loop
              Join Filter: ((ij_1.chain_id = ti_1.chain_id) AND (ij_1.chain_index = ti_1.chain_index))
              ->  CTE Scan on inserted_jobs ij_1
              ->  CTE Scan on to_insert ti_1
```

## createJobs/deduplication

1. `createJobs`

```
Sort
  Sort Key: ed.ord
  CTE input_data
    ->  Nested Loop
          Join Filter: (raw.ord = t.ord)
          ->  Function Scan on raw
          ->  Function Scan on unnest t
  CTE existing_deduplicated
    ->  Unique
          ->  Sort
                Sort Key: id2.ord, j.created_at DESC
                ->  Nested Loop
                      ->  CTE Scan on input_data id2
                            Filter: ((dedup_key IS NOT NULL) AND ((dedup_scope = 'incomplete'::text) OR (dedup_scope = 'any'::text)))
                      ->  Bitmap Heap Scan on queuert_job j
                            Recheck Cond: ((id2.dedup_key = chain_identity_key) AND (chain_index = 0))
                            Filter: ((id2.type_name = type_name) AND (((id2.dedup_scope = 'incomplete'::text) AND (chain_status <> 'completed'::text)) OR (id2.dedup_scope = 'any'::text)))
                            ->  Bitmap Index Scan on queuert_chain_identity_idx
                                  Index Cond: (chain_identity_key = id2.dedup_key)
  CTE to_insert_all
    ->  Nested Loop Anti Join
          Join Filter: (ed_1.ord = id2_1.ord)
          ->  CTE Scan on input_data id2_1
          ->  CTE Scan on existing_deduplicated ed_1
  CTE to_insert
    ->  CTE Scan on to_insert_all tia_1
          Filter: ((dedup_key IS NULL) OR (NOT EXISTS(SubPlan 4)))
          SubPlan 4
            ->  CTE Scan on to_insert_all tia2
                  Filter: ((ord < tia_1.ord) AND (dedup_key = tia_1.dedup_key) AND (type_name = tia_1.type_name))
  CTE inserted_jobs
    ->  Insert on queuert_job queuert_job_1
          InitPlan 6
            ->  Result
                  One-Time Filter: false
          ->  Result
                One-Time Filter: (NOT (InitPlan 6).col1)
                ->  CTE Scan on to_insert ti_2
  ->  Append
        ->  Nested Loop Left Join
              ->  CTE Scan on existing_deduplicated ed
              ->  Index Scan using queuert_job_pkey on queuert_job
                    Index Cond: (id = COALESCE(ed.chain_tail_id, (SubPlan 8)))
                    Filter: (chain_index > 0)
                    SubPlan 8
                      ->  Limit
                            ->  Index Scan Backward using queuert_chain_index_idx on queuert_job x
                                  Index Cond: (chain_id = ed.id)
        ->  Nested Loop
              Join Filter: ((ti.chain_id = ij.chain_id) AND (ti.chain_index = ij.chain_index))
              ->  Nested Loop
                    Join Filter: ((tia.ord <> ti.ord) AND (tia.dedup_key = ti.dedup_key) AND (tia.type_name = ti.type_name))
                    ->  CTE Scan on to_insert_all tia
                          Filter: (dedup_key IS NOT NULL)
                    ->  CTE Scan on to_insert ti
              ->  CTE Scan on inserted_jobs ij
        ->  Nested Loop
              Join Filter: ((ij_1.chain_id = ti_1.chain_id) AND (ij_1.chain_index = ti_1.chain_index))
              ->  CTE Scan on inserted_jobs ij_1
              ->  CTE Scan on to_insert ti_1
```

## createJobs/batch100

1. `createJobs`

```
Sort
  Sort Key: ed.ord
  CTE input_data
    ->  Merge Join
          Merge Cond: (raw.ord = t.ord)
          ->  Function Scan on raw
          ->  Materialize
                ->  Function Scan on unnest t
  CTE existing_deduplicated
    ->  Unique
          ->  Sort
                Sort Key: id2.ord, j.created_at DESC
                ->  Nested Loop
                      ->  CTE Scan on input_data id2
                            Filter: ((dedup_key IS NOT NULL) AND ((dedup_scope = 'incomplete'::text) OR (dedup_scope = 'any'::text)))
                      ->  Bitmap Heap Scan on queuert_job j
                            Recheck Cond: ((id2.dedup_key = chain_identity_key) AND (chain_index = 0))
                            Filter: ((id2.type_name = type_name) AND (((id2.dedup_scope = 'incomplete'::text) AND (chain_status <> 'completed'::text)) OR (id2.dedup_scope = 'any'::text)))
                            ->  Bitmap Index Scan on queuert_chain_identity_idx
                                  Index Cond: (chain_identity_key = id2.dedup_key)
  CTE to_insert_all
    ->  Hash Anti Join
          Hash Cond: (id2_1.ord = ed_1.ord)
          ->  CTE Scan on input_data id2_1
          ->  Hash
                ->  CTE Scan on existing_deduplicated ed_1
  CTE to_insert
    ->  CTE Scan on to_insert_all tia_1
          Filter: ((dedup_key IS NULL) OR (NOT EXISTS(SubPlan 4)))
          SubPlan 4
            ->  CTE Scan on to_insert_all tia2
                  Filter: ((ord < tia_1.ord) AND (dedup_key = tia_1.dedup_key) AND (type_name = tia_1.type_name))
  CTE inserted_jobs
    ->  Insert on queuert_job queuert_job_1
          InitPlan 6
            ->  Result
                  One-Time Filter: false
          ->  Result
                One-Time Filter: (NOT (InitPlan 6).col1)
                ->  CTE Scan on to_insert ti_2
  ->  Append
        ->  Nested Loop Left Join
              ->  CTE Scan on existing_deduplicated ed
              ->  Index Scan using queuert_job_pkey on queuert_job
                    Index Cond: (id = COALESCE(ed.chain_tail_id, (SubPlan 8)))
                    Filter: (chain_index > 0)
                    SubPlan 8
                      ->  Limit
                            ->  Index Scan Backward using queuert_chain_index_idx on queuert_job x
                                  Index Cond: (chain_id = ed.id)
        ->  Hash Join
              Hash Cond: ((tia.dedup_key = ti.dedup_key) AND (tia.type_name = ti.type_name))
              Join Filter: (tia.ord <> ti.ord)
              ->  CTE Scan on to_insert_all tia
                    Filter: (dedup_key IS NOT NULL)
              ->  Hash
                    ->  Hash Join
                          Hash Cond: ((ti.chain_id = ij.chain_id) AND (ti.chain_index = ij.chain_index))
                          ->  CTE Scan on to_insert ti
                          ->  Hash
                                ->  CTE Scan on inserted_jobs ij
        ->  Hash Join
              Hash Cond: ((ij_1.chain_id = ti_1.chain_id) AND (ij_1.chain_index = ti_1.chain_index))
              ->  CTE Scan on inserted_jobs ij_1
              ->  Hash
                    ->  CTE Scan on to_insert ti_1
```

## createJobs/deduplicationBatch100

1. `createJobs`

```
Sort
  Sort Key: ed.ord
  CTE input_data
    ->  Merge Join
          Merge Cond: (raw.ord = t.ord)
          ->  Function Scan on raw
          ->  Materialize
                ->  Function Scan on unnest t
  CTE existing_deduplicated
    ->  Unique
          ->  Sort
                Sort Key: id2.ord, j.created_at DESC
                ->  Nested Loop
                      ->  CTE Scan on input_data id2
                            Filter: ((dedup_key IS NOT NULL) AND ((dedup_scope = 'incomplete'::text) OR (dedup_scope = 'any'::text)))
                      ->  Bitmap Heap Scan on queuert_job j
                            Recheck Cond: ((id2.dedup_key = chain_identity_key) AND (chain_index = 0))
                            Filter: ((id2.type_name = type_name) AND (((id2.dedup_scope = 'incomplete'::text) AND (chain_status <> 'completed'::text)) OR (id2.dedup_scope = 'any'::text)))
                            ->  Bitmap Index Scan on queuert_chain_identity_idx
                                  Index Cond: (chain_identity_key = id2.dedup_key)
  CTE to_insert_all
    ->  Hash Anti Join
          Hash Cond: (id2_1.ord = ed_1.ord)
          ->  CTE Scan on input_data id2_1
          ->  Hash
                ->  CTE Scan on existing_deduplicated ed_1
  CTE to_insert
    ->  CTE Scan on to_insert_all tia_1
          Filter: ((dedup_key IS NULL) OR (NOT EXISTS(SubPlan 4)))
          SubPlan 4
            ->  CTE Scan on to_insert_all tia2
                  Filter: ((ord < tia_1.ord) AND (dedup_key = tia_1.dedup_key) AND (type_name = tia_1.type_name))
  CTE inserted_jobs
    ->  Insert on queuert_job queuert_job_1
          InitPlan 6
            ->  Result
                  One-Time Filter: false
          ->  Result
                One-Time Filter: (NOT (InitPlan 6).col1)
                ->  CTE Scan on to_insert ti_2
  ->  Append
        ->  Nested Loop Left Join
              ->  CTE Scan on existing_deduplicated ed
              ->  Index Scan using queuert_job_pkey on queuert_job
                    Index Cond: (id = COALESCE(ed.chain_tail_id, (SubPlan 8)))
                    Filter: (chain_index > 0)
                    SubPlan 8
                      ->  Limit
                            ->  Index Scan Backward using queuert_chain_index_idx on queuert_job x
                                  Index Cond: (chain_id = ed.id)
        ->  Hash Join
              Hash Cond: ((tia.dedup_key = ti.dedup_key) AND (tia.type_name = ti.type_name))
              Join Filter: (tia.ord <> ti.ord)
              ->  CTE Scan on to_insert_all tia
                    Filter: (dedup_key IS NOT NULL)
              ->  Hash
                    ->  Hash Join
                          Hash Cond: ((ti.chain_id = ij.chain_id) AND (ti.chain_index = ij.chain_index))
                          ->  CTE Scan on to_insert ti
                          ->  Hash
                                ->  CTE Scan on inserted_jobs ij
        ->  Hash Join
              Hash Cond: ((ij_1.chain_id = ti_1.chain_id) AND (ij_1.chain_index = ti_1.chain_index))
              ->  CTE Scan on inserted_jobs ij_1
              ->  Hash
                    ->  CTE Scan on to_insert ti_1
```

## lockIdentityKeys/default

1. `lockIdentityKeys`

```
Insert on queuert_identity_key
  Conflict Resolution: UPDATE
  Conflict Arbiter Indexes: queuert_identity_key_pkey
  ->  Unique
        InitPlan 1
          ->  Result
                One-Time Filter: false
        ->  Sort
              Sort Key: ((t.k)::text) COLLATE "C"
              ->  Result
                    One-Time Filter: (NOT (InitPlan 1).col1)
                    ->  Function Scan on unnest t
```

## lockIdentityKeys/batch100

1. `lockIdentityKeys`

```
Insert on queuert_identity_key
  Conflict Resolution: UPDATE
  Conflict Arbiter Indexes: queuert_identity_key_pkey
  ->  Unique
        InitPlan 1
          ->  Result
                One-Time Filter: false
        ->  Sort
              Sort Key: ((t.k)::text) COLLATE "C"
              ->  Result
                    One-Time Filter: (NOT (InitPlan 1).col1)
                    ->  Function Scan on unnest t
```

## continueJobs/default

1. `continueJobs`

```
Nested Loop
  Join Filter: (c.continued_to_id = i.id)
  CTE input_data
    ->  Function Scan on t
  CTE locked_heads_ids
    ->  Unique
          ->  Sort
                Sort Key: c_1.chain_id
                ->  Nested Loop
                      ->  HashAggregate
                            Group Key: input_data.continue_from_id
                            ->  CTE Scan on input_data
                      ->  Index Scan using queuert_job_pkey on queuert_job c_1
                            Index Cond: (id = input_data.continue_from_id)
  CTE locked_heads_levels
    ->  Recursive Union
          ->  Result
                One-Time Filter: ((InitPlan 3).col1 > 1)
                InitPlan 3
                  ->  Aggregate
                        ->  CTE Scan on locked_heads_ids
                ->  CTE Scan on locked_heads_ids i_1
          ->  Nested Loop
                ->  WorkTable Scan on locked_heads_levels l
                      Filter: (level < 1000)
                ->  Append
                      ->  Subquery Scan on "*SELECT* 1"
                            Filter: ("*SELECT* 1".blocked_by_chain_id <> l.chain_id)
                            ->  Index Only Scan using queuert_job_blocker_pkey on queuert_job_blocker jb
                                  Index Cond: (job_id = l.chain_id)
                      ->  Subquery Scan on "*SELECT* 2"
                            Filter: ("*SELECT* 2".blocked_by_chain_id <> l.chain_id)
                            ->  Nested Loop
                                  ->  Index Scan using queuert_chain_index_idx on queuert_job m
                                        Index Cond: (chain_id = l.chain_id)
                                  ->  Index Only Scan using queuert_job_blocker_pkey on queuert_job_blocker jb_1
                                        Index Cond: (job_id = m.id)
  CTE locked_heads
    ->  LockRows
          ->  Sort
                Sort Key: (COALESCE(l_1.level, 0)), h_1.id
                ->  Hash Right Join
                      Hash Cond: (l_1.head_id = h_1.id)
                      ->  Subquery Scan on l_1
                            ->  HashAggregate
                                  Group Key: locked_heads_levels.head_id
                                  ->  CTE Scan on locked_heads_levels
                      ->  Hash
                            ->  Nested Loop
                                  ->  HashAggregate
                                        Group Key: locked_heads_ids_1.id
                                        ->  CTE Scan on locked_heads_ids locked_heads_ids_1
                                  ->  Index Scan using queuert_job_pkey on queuert_job h_1
                                        Index Cond: (id = locked_heads_ids_1.id)
                                        Filter: (chain_index = 0)
  CTE completed
    ->  Update on queuert_job j
          InitPlan 6
            ->  Aggregate
                  ->  CTE Scan on locked_heads
          InitPlan 7
            ->  Result
                  One-Time Filter: false
          ->  Result
                One-Time Filter: (((InitPlan 6).col1 >= 0) AND (NOT (InitPlan 7).col1))
                ->  Nested Loop
                      ->  CTE Scan on input_data d
                      ->  Index Scan using queuert_job_pkey on queuert_job j
                            Index Cond: (id = d.continue_from_id)
                            Filter: ((status <> 'completed'::text) AND ((d.attempt_token IS NULL) OR ((status = 'running'::text) AND (attempt_token = d.attempt_token))))
  CTE inserted
    ->  Insert on queuert_job
          InitPlan 9
            ->  Result
                  One-Time Filter: false
          ->  Result
                One-Time Filter: (NOT (InitPlan 9).col1)
                ->  Nested Loop
                      Join Filter: (d_1.continue_from_id = c_2.id)
                      ->  CTE Scan on input_data d_1
                      ->  CTE Scan on completed c_2
  CTE head_due
    ->  Update on queuert_job h_2
          InitPlan 11
            ->  Result
                  One-Time Filter: false
          ->  Result
                One-Time Filter: (NOT (InitPlan 11).col1)
                ->  Nested Loop
                      Join Filter: (i_2.id = d_2.new_id)
                      ->  Nested Loop
                            ->  CTE Scan on inserted i_2
                                  Filter: (chain_index > 1)
                            ->  Index Scan using queuert_job_pkey on queuert_job h_2
                                  Index Cond: (id = i_2.chain_id)
                      ->  CTE Scan on input_data d_2
  ->  Nested Loop Left Join
        Join Filter: (ch.id = c.chain_id)
        ->  Nested Loop Left Join
              Join Filter: (hd.id = c.chain_id)
              ->  Nested Loop
                    Join Filter: (c.chain_id = h.id)
                    ->  CTE Scan on completed c
                    ->  CTE Scan on locked_heads h
              ->  CTE Scan on head_due hd
        ->  CTE Scan on completed ch
  ->  CTE Scan on inserted i
```

## continueJobs/batch100

1. `continueJobs`

```
Nested Loop
  Join Filter: (c.continued_to_id = i.id)
  CTE input_data
    ->  Function Scan on t
  CTE locked_heads_ids
    ->  Unique
          ->  Sort
                Sort Key: c_1.chain_id
                ->  Nested Loop
                      ->  HashAggregate
                            Group Key: input_data.continue_from_id
                            ->  CTE Scan on input_data
                      ->  Index Scan using queuert_job_pkey on queuert_job c_1
                            Index Cond: (id = input_data.continue_from_id)
  CTE locked_heads_levels
    ->  Recursive Union
          ->  Result
                One-Time Filter: ((InitPlan 3).col1 > 1)
                InitPlan 3
                  ->  Aggregate
                        ->  CTE Scan on locked_heads_ids
                ->  CTE Scan on locked_heads_ids i_1
          ->  Nested Loop
                ->  WorkTable Scan on locked_heads_levels l
                      Filter: (level < 1000)
                ->  Append
                      ->  Subquery Scan on "*SELECT* 1"
                            Filter: ("*SELECT* 1".blocked_by_chain_id <> l.chain_id)
                            ->  Index Only Scan using queuert_job_blocker_pkey on queuert_job_blocker jb
                                  Index Cond: (job_id = l.chain_id)
                      ->  Subquery Scan on "*SELECT* 2"
                            Filter: ("*SELECT* 2".blocked_by_chain_id <> l.chain_id)
                            ->  Nested Loop
                                  ->  Index Scan using queuert_chain_index_idx on queuert_job m
                                        Index Cond: (chain_id = l.chain_id)
                                  ->  Index Only Scan using queuert_job_blocker_pkey on queuert_job_blocker jb_1
                                        Index Cond: (job_id = m.id)
  CTE locked_heads
    ->  LockRows
          ->  Sort
                Sort Key: (COALESCE(l_1.level, 0)), h_1.id
                ->  Hash Left Join
                      Hash Cond: (h_1.id = l_1.head_id)
                      ->  Nested Loop
                            ->  HashAggregate
                                  Group Key: locked_heads_ids_1.id
                                  ->  CTE Scan on locked_heads_ids locked_heads_ids_1
                            ->  Index Scan using queuert_job_pkey on queuert_job h_1
                                  Index Cond: (id = locked_heads_ids_1.id)
                                  Filter: (chain_index = 0)
                      ->  Hash
                            ->  Subquery Scan on l_1
                                  ->  HashAggregate
                                        Group Key: locked_heads_levels.head_id
                                        ->  CTE Scan on locked_heads_levels
  CTE completed
    ->  Update on queuert_job j
          InitPlan 6
            ->  Aggregate
                  ->  CTE Scan on locked_heads
          InitPlan 7
            ->  Result
                  One-Time Filter: false
          ->  Result
                One-Time Filter: (((InitPlan 6).col1 >= 0) AND (NOT (InitPlan 7).col1))
                ->  Nested Loop
                      ->  CTE Scan on input_data d
                      ->  Index Scan using queuert_job_pkey on queuert_job j
                            Index Cond: (id = d.continue_from_id)
                            Filter: ((status <> 'completed'::text) AND ((d.attempt_token IS NULL) OR ((status = 'running'::text) AND (attempt_token = d.attempt_token))))
  CTE inserted
    ->  Insert on queuert_job
          InitPlan 9
            ->  Result
                  One-Time Filter: false
          ->  Result
                One-Time Filter: (NOT (InitPlan 9).col1)
                ->  Hash Join
                      Hash Cond: (d_1.continue_from_id = c_2.id)
                      ->  CTE Scan on input_data d_1
                      ->  Hash
                            ->  CTE Scan on completed c_2
  CTE head_due
    ->  Update on queuert_job h_2
          InitPlan 11
            ->  Result
                  One-Time Filter: false
          ->  Result
                One-Time Filter: (NOT (InitPlan 11).col1)
                ->  Nested Loop
                      ->  Hash Join
                            Hash Cond: (d_2.new_id = i_2.id)
                            ->  CTE Scan on input_data d_2
                            ->  Hash
                                  ->  CTE Scan on inserted i_2
                                        Filter: (chain_index > 1)
                      ->  Index Scan using queuert_job_pkey on queuert_job h_2
                            Index Cond: (id = i_2.chain_id)
  ->  Nested Loop Left Join
        Join Filter: (ch.id = c.chain_id)
        ->  Nested Loop Left Join
              Join Filter: (hd.id = c.chain_id)
              ->  Hash Join
                    Hash Cond: (h.id = c.chain_id)
                    ->  CTE Scan on locked_heads h
                    ->  Hash
                          ->  CTE Scan on completed c
              ->  CTE Scan on head_due hd
        ->  CTE Scan on completed ch
  ->  CTE Scan on inserted i
```

## addJobsBlockers/default

1. `addJobsBlockers`

```
Result
  CTE input_data
    ->  Function Scan on t
  CTE locked_heads_ids
    ->  Unique
          ->  Sort
                Sort Key: input_data.blocked_by_chain_id
                ->  Append
                      ->  CTE Scan on input_data
                      ->  Nested Loop
                            ->  HashAggregate
                                  Group Key: input_data_1.job_id
                                  ->  CTE Scan on input_data input_data_1
                            ->  Index Scan using queuert_job_pkey on queuert_job c_1
                                  Index Cond: (id = input_data_1.job_id)
  CTE locked_heads_levels
    ->  Recursive Union
          ->  Result
                One-Time Filter: ((InitPlan 3).col1 > 1)
                InitPlan 3
                  ->  Aggregate
                        ->  CTE Scan on locked_heads_ids
                ->  CTE Scan on locked_heads_ids i
          ->  Nested Loop
                ->  WorkTable Scan on locked_heads_levels l
                      Filter: (level < 1000)
                ->  Append
                      ->  Subquery Scan on "*SELECT* 1"
                            Filter: ("*SELECT* 1".blocked_by_chain_id <> l.chain_id)
                            ->  Index Only Scan using queuert_job_blocker_pkey on queuert_job_blocker jb
                                  Index Cond: (job_id = l.chain_id)
                      ->  Subquery Scan on "*SELECT* 2"
                            Filter: ("*SELECT* 2".blocked_by_chain_id <> l.chain_id)
                            ->  Nested Loop
                                  ->  Index Scan using queuert_chain_index_idx on queuert_job m
                                        Index Cond: (chain_id = l.chain_id)
                                  ->  Index Only Scan using queuert_job_blocker_pkey on queuert_job_blocker jb_1
                                        Index Cond: (job_id = m.id)
  CTE locked_heads
    ->  LockRows
          ->  Sort
                Sort Key: (COALESCE(l_1.level, 0)), h.id
                ->  Hash Right Join
                      Hash Cond: (l_1.head_id = h.id)
                      ->  Subquery Scan on l_1
                            ->  HashAggregate
                                  Group Key: locked_heads_levels.head_id
                                  ->  CTE Scan on locked_heads_levels
                      ->  Hash
                            ->  Nested Loop
                                  ->  Unique
                                        ->  Sort
                                              Sort Key: locked_heads_ids_1.id
                                              ->  CTE Scan on locked_heads_ids locked_heads_ids_1
                                  ->  Index Scan using queuert_job_pkey on queuert_job h
                                        Index Cond: (id = locked_heads_ids_1.id)
                                        Filter: (chain_index = 0)
  CTE locked_blocker_heads
    ->  Hash Semi Join
          Hash Cond: (locked_heads.id = input_data_2.blocked_by_chain_id)
          ->  CTE Scan on locked_heads
          ->  Hash
                ->  CTE Scan on input_data input_data_2
  CTE inserted_blockers
    ->  Insert on queuert_job_blocker
          InitPlan 7
            ->  Result
                  One-Time Filter: false
          ->  Result
                One-Time Filter: (NOT (InitPlan 7).col1)
                ->  Nested Loop
                      Join Filter: (d.blocked_by_chain_id = h_1.id)
                      ->  CTE Scan on input_data d
                      ->  CTE Scan on locked_blocker_heads h_1
  CTE updated_jobs
    ->  Update on queuert_job j
          InitPlan 11
            ->  Aggregate
                  ->  CTE Scan on locked_heads locked_heads_1
          InitPlan 12
            ->  Result
                  One-Time Filter: false
          ->  Result
                One-Time Filter: (((InitPlan 11).col1 >= 0) AND (NOT (InitPlan 12).col1))
                ->  Nested Loop
                      ->  Subquery Scan on t_1
                            ->  HashAggregate
                                  Group Key: locked_blocker_heads_2.id
                                  ->  Append
                                        ->  CTE Scan on locked_blocker_heads locked_blocker_heads_2
                                        ->  HashAggregate
                                              Group Key: d_1.job_id
                                              ->  Nested Loop
                                                    Join Filter: (d_1.blocked_by_chain_id = h_2.id)
                                                    ->  CTE Scan on input_data d_1
                                                    ->  CTE Scan on locked_blocker_heads h_2
                                                          Filter: (chain_status <> 'completed'::text)
                      ->  Index Scan using queuert_job_pkey on queuert_job j
                            Index Cond: (id = t_1.id)
                            Filter: ((status = ANY ('{pending,blocked}'::text[])) OR (ANY (id = (hashed SubPlan 10).col1)))
                            SubPlan 10
                              ->  CTE Scan on locked_blocker_heads locked_blocker_heads_1
                SubPlan 9
                  ->  CTE Scan on locked_blocker_heads
  CTE final_jobs
    ->  Append
          ->  Hash Semi Join
                Hash Cond: (updated_jobs_1.id = input_data_3.job_id)
                ->  CTE Scan on updated_jobs updated_jobs_1
                ->  Hash
                      ->  CTE Scan on input_data input_data_3
          ->  Nested Loop
                ->  HashAggregate
                      Group Key: input_data_4.job_id
                      ->  CTE Scan on input_data input_data_4
                ->  Index Scan using queuert_job_pkey on queuert_job j_1
                      Index Cond: (id = input_data_4.job_id)
                      Filter: (NOT (ANY (id = (hashed SubPlan 14).col1)))
                      SubPlan 14
                        ->  CTE Scan on updated_jobs
  InitPlan 16
    ->  Aggregate
          ->  CTE Scan on final_jobs fj
  InitPlan 18
    ->  Aggregate
          ->  Append
                ->  Subquery Scan on "*SELECT* 1_2"
                      ->  Hash Semi Join
                            Hash Cond: (updated_jobs_3.id = final_jobs.chain_id)
                            ->  CTE Scan on updated_jobs updated_jobs_3
                            ->  Hash
                                  ->  CTE Scan on final_jobs
                ->  Subquery Scan on "*SELECT* 2_1"
                      ->  Nested Loop
                            ->  Unique
                                  ->  Sort
                                        Sort Key: final_jobs_1.chain_id
                                        ->  CTE Scan on final_jobs final_jobs_1
                            ->  Index Scan using queuert_job_pkey on queuert_job h_3
                                  Index Cond: (id = final_jobs_1.chain_id)
                                  Filter: (NOT (ANY (id = (hashed SubPlan 17).col1)))
                                  SubPlan 17
                                    ->  CTE Scan on updated_jobs updated_jobs_2
  InitPlan 19
    ->  Aggregate
          ->  CTE Scan on locked_blocker_heads h_4
```

## addJobsBlockers/batch100

1. `addJobsBlockers`

```
Result
  CTE input_data
    ->  Function Scan on t
  CTE locked_heads_ids
    ->  Unique
          ->  Sort
                Sort Key: input_data.blocked_by_chain_id
                ->  Append
                      ->  CTE Scan on input_data
                      ->  Nested Loop
                            ->  HashAggregate
                                  Group Key: input_data_1.job_id
                                  ->  CTE Scan on input_data input_data_1
                            ->  Index Scan using queuert_job_pkey on queuert_job c_1
                                  Index Cond: (id = input_data_1.job_id)
  CTE locked_heads_levels
    ->  Recursive Union
          ->  Result
                One-Time Filter: ((InitPlan 3).col1 > 1)
                InitPlan 3
                  ->  Aggregate
                        ->  CTE Scan on locked_heads_ids
                ->  CTE Scan on locked_heads_ids i
          ->  Nested Loop
                ->  WorkTable Scan on locked_heads_levels l
                      Filter: (level < 1000)
                ->  Append
                      ->  Subquery Scan on "*SELECT* 1"
                            Filter: ("*SELECT* 1".blocked_by_chain_id <> l.chain_id)
                            ->  Index Only Scan using queuert_job_blocker_pkey on queuert_job_blocker jb
                                  Index Cond: (job_id = l.chain_id)
                      ->  Subquery Scan on "*SELECT* 2"
                            Filter: ("*SELECT* 2".blocked_by_chain_id <> l.chain_id)
                            ->  Nested Loop
                                  ->  Index Scan using queuert_chain_index_idx on queuert_job m
                                        Index Cond: (chain_id = l.chain_id)
                                  ->  Index Only Scan using queuert_job_blocker_pkey on queuert_job_blocker jb_1
                                        Index Cond: (job_id = m.id)
  CTE locked_heads
    ->  LockRows
          ->  Sort
                Sort Key: (COALESCE(l_1.level, 0)), h.id
                ->  Hash Left Join
                      Hash Cond: (h.id = l_1.head_id)
                      ->  Nested Loop
                            ->  HashAggregate
                                  Group Key: locked_heads_ids_1.id
                                  ->  CTE Scan on locked_heads_ids locked_heads_ids_1
                            ->  Index Scan using queuert_job_pkey on queuert_job h
                                  Index Cond: (id = locked_heads_ids_1.id)
                                  Filter: (chain_index = 0)
                      ->  Hash
                            ->  Subquery Scan on l_1
                                  ->  HashAggregate
                                        Group Key: locked_heads_levels.head_id
                                        ->  CTE Scan on locked_heads_levels
  CTE locked_blocker_heads
    ->  Hash Semi Join
          Hash Cond: (locked_heads.id = input_data_2.blocked_by_chain_id)
          ->  CTE Scan on locked_heads
          ->  Hash
                ->  CTE Scan on input_data input_data_2
  CTE inserted_blockers
    ->  Insert on queuert_job_blocker
          InitPlan 7
            ->  Result
                  One-Time Filter: false
          ->  Result
                One-Time Filter: (NOT (InitPlan 7).col1)
                ->  Hash Join
                      Hash Cond: (d.blocked_by_chain_id = h_1.id)
                      ->  CTE Scan on input_data d
                      ->  Hash
                            ->  CTE Scan on locked_blocker_heads h_1
  CTE updated_jobs
    ->  Update on queuert_job j
          InitPlan 11
            ->  Aggregate
                  ->  CTE Scan on locked_heads locked_heads_1
          InitPlan 12
            ->  Result
                  One-Time Filter: false
          ->  Result
                One-Time Filter: (((InitPlan 11).col1 >= 0) AND (NOT (InitPlan 12).col1))
                ->  Nested Loop
                      ->  Subquery Scan on t_1
                            ->  HashAggregate
                                  Group Key: locked_blocker_heads_2.id
                                  ->  Append
                                        ->  CTE Scan on locked_blocker_heads locked_blocker_heads_2
                                        ->  HashAggregate
                                              Group Key: d_1.job_id
                                              ->  Hash Join
                                                    Hash Cond: (d_1.blocked_by_chain_id = h_2.id)
                                                    ->  CTE Scan on input_data d_1
                                                    ->  Hash
                                                          ->  CTE Scan on locked_blocker_heads h_2
                                                                Filter: (chain_status <> 'completed'::text)
                      ->  Index Scan using queuert_job_pkey on queuert_job j
                            Index Cond: (id = t_1.id)
                            Filter: ((status = ANY ('{pending,blocked}'::text[])) OR (ANY (id = (hashed SubPlan 10).col1)))
                            SubPlan 10
                              ->  CTE Scan on locked_blocker_heads locked_blocker_heads_1
                SubPlan 9
                  ->  CTE Scan on locked_blocker_heads
  CTE final_jobs
    ->  Append
          ->  Hash Semi Join
                Hash Cond: (updated_jobs_1.id = input_data_3.job_id)
                ->  CTE Scan on updated_jobs updated_jobs_1
                ->  Hash
                      ->  CTE Scan on input_data input_data_3
          ->  Nested Loop
                ->  HashAggregate
                      Group Key: input_data_4.job_id
                      ->  CTE Scan on input_data input_data_4
                ->  Index Scan using queuert_job_pkey on queuert_job j_1
                      Index Cond: (id = input_data_4.job_id)
                      Filter: (NOT (ANY (id = (hashed SubPlan 14).col1)))
                      SubPlan 14
                        ->  CTE Scan on updated_jobs
  InitPlan 16
    ->  Aggregate
          ->  CTE Scan on final_jobs fj
  InitPlan 18
    ->  Aggregate
          ->  Append
                ->  Subquery Scan on "*SELECT* 1_2"
                      ->  Hash Semi Join
                            Hash Cond: (updated_jobs_3.id = final_jobs.chain_id)
                            ->  CTE Scan on updated_jobs updated_jobs_3
                            ->  Hash
                                  ->  CTE Scan on final_jobs
                ->  Subquery Scan on "*SELECT* 2_1"
                      ->  Nested Loop
                            ->  HashAggregate
                                  Group Key: final_jobs_1.chain_id
                                  ->  CTE Scan on final_jobs final_jobs_1
                            ->  Index Scan using queuert_job_pkey on queuert_job h_3
                                  Index Cond: (id = final_jobs_1.chain_id)
                                  Filter: (NOT (ANY (id = (hashed SubPlan 17).col1)))
                                  SubPlan 17
                                    ->  CTE Scan on updated_jobs updated_jobs_2
  InitPlan 19
    ->  Aggregate
          ->  CTE Scan on locked_blocker_heads h_4
```

## getJobsBlockers/default

1. `getJobsBlockers`

```
Incremental Sort
  Sort Key: b.job_id, b.index
  Presorted Key: b.job_id
  ->  Nested Loop Left Join
        ->  Nested Loop
              ->  Index Only Scan using queuert_job_blocker_pkey on queuert_job_blocker b
                    Index Cond: (job_id = ANY ('{<uuid>}'::uuid[]))
              ->  Index Scan using queuert_job_pkey on queuert_job head_job
                    Index Cond: (id = b.blocked_by_chain_id)
        ->  Index Scan using queuert_job_pkey on queuert_job
              Index Cond: (id = COALESCE(head_job.chain_tail_id, (SubPlan 1)))
              Filter: (chain_index > 0)
              SubPlan 1
                ->  Limit
                      ->  Index Scan Backward using queuert_chain_index_idx on queuert_job x
                            Index Cond: (chain_id = head_job.id)
```

## getJobsBlockers/manyBlockers

1. `getJobsBlockers`

```
Incremental Sort
  Sort Key: b.job_id, b.index
  Presorted Key: b.job_id
  ->  Nested Loop Left Join
        ->  Nested Loop
              ->  Index Only Scan using queuert_job_blocker_pkey on queuert_job_blocker b
                    Index Cond: (job_id = ANY ('{<uuid>}'::uuid[]))
              ->  Index Scan using queuert_job_pkey on queuert_job head_job
                    Index Cond: (id = b.blocked_by_chain_id)
        ->  Index Scan using queuert_job_pkey on queuert_job
              Index Cond: (id = COALESCE(head_job.chain_tail_id, (SubPlan 1)))
              Filter: (chain_index > 0)
              SubPlan 1
                ->  Limit
                      ->  Index Scan Backward using queuert_chain_index_idx on queuert_job x
                            Index Cond: (chain_id = head_job.id)
```

## getJobsBlockers/batch100

1. `getJobsBlockers`

```
Incremental Sort
  Sort Key: b.job_id, b.index
  Presorted Key: b.job_id
  ->  Nested Loop Left Join
        ->  Nested Loop
              ->  Index Only Scan using queuert_job_blocker_pkey on queuert_job_blocker b
                    Index Cond: (job_id = ANY ('{<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>}'::uuid[]))
              ->  Memoize
                    Cache Key: b.blocked_by_chain_id
                    Cache Mode: logical
                    ->  Index Scan using queuert_job_pkey on queuert_job head_job
                          Index Cond: (id = b.blocked_by_chain_id)
        ->  Index Scan using queuert_job_pkey on queuert_job
              Index Cond: (id = COALESCE(head_job.chain_tail_id, (SubPlan 1)))
              Filter: (chain_index > 0)
              SubPlan 1
                ->  Limit
                      ->  Index Scan Backward using queuert_chain_index_idx on queuert_job x
                            Index Cond: (chain_id = head_job.id)
```

## blockJobs/default

1. `blockJobs`

```
Nested Loop
  Join Filter: (b.chain_id = h.id)
  CTE input_data
    ->  Function Scan on t
  CTE locked_heads_ids
    ->  Unique
          ->  Sort
                Sort Key: c.chain_id
                ->  Nested Loop
                      ->  HashAggregate
                            Group Key: input_data.job_id
                            ->  CTE Scan on input_data
                      ->  Index Scan using queuert_job_pkey on queuert_job c
                            Index Cond: (id = input_data.job_id)
  CTE locked_heads_levels
    ->  Recursive Union
          ->  Result
                One-Time Filter: ((InitPlan 3).col1 > 1)
                InitPlan 3
                  ->  Aggregate
                        ->  CTE Scan on locked_heads_ids
                ->  CTE Scan on locked_heads_ids i
          ->  Nested Loop
                ->  WorkTable Scan on locked_heads_levels l
                      Filter: (level < 1000)
                ->  Append
                      ->  Subquery Scan on "*SELECT* 1"
                            Filter: ("*SELECT* 1".blocked_by_chain_id <> l.chain_id)
                            ->  Index Only Scan using queuert_job_blocker_pkey on queuert_job_blocker jb
                                  Index Cond: (job_id = l.chain_id)
                      ->  Subquery Scan on "*SELECT* 2"
                            Filter: ("*SELECT* 2".blocked_by_chain_id <> l.chain_id)
                            ->  Nested Loop
                                  ->  Index Scan using queuert_chain_index_idx on queuert_job m
                                        Index Cond: (chain_id = l.chain_id)
                                  ->  Index Only Scan using queuert_job_blocker_pkey on queuert_job_blocker jb_1
                                        Index Cond: (job_id = m.id)
  CTE locked_heads
    ->  LockRows
          ->  Sort
                Sort Key: (COALESCE(l_1.level, 0)), h_1.id
                ->  Hash Right Join
                      Hash Cond: (l_1.head_id = h_1.id)
                      ->  Subquery Scan on l_1
                            ->  HashAggregate
                                  Group Key: locked_heads_levels.head_id
                                  ->  CTE Scan on locked_heads_levels
                      ->  Hash
                            ->  Nested Loop
                                  ->  HashAggregate
                                        Group Key: locked_heads_ids_1.id
                                        ->  CTE Scan on locked_heads_ids locked_heads_ids_1
                                  ->  Index Scan using queuert_job_pkey on queuert_job h_1
                                        Index Cond: (id = locked_heads_ids_1.id)
                                        Filter: (chain_index = 0)
  CTE owned
    ->  LockRows
          InitPlan 6
            ->  Aggregate
                  ->  CTE Scan on locked_heads
          ->  Sort
                Sort Key: j.id
                ->  Result
                      One-Time Filter: ((InitPlan 6).col1 >= 0)
                      ->  Nested Loop
                            ->  CTE Scan on input_data d
                            ->  Index Scan using queuert_job_pkey on queuert_job j
                                  Index Cond: (id = d.job_id)
                                  Filter: ((status = 'running'::text) AND (d.attempt_token = attempt_token) AND (d.worker_id = attempt_by))
  CTE blocked
    ->  Update on queuert_job j_1
          InitPlan 8
            ->  Result
                  One-Time Filter: false
          ->  Result
                One-Time Filter: (NOT (InitPlan 8).col1)
                ->  Nested Loop
                      ->  CTE Scan on owned o_1
                            Filter: (blockers_remaining > 0)
                      ->  Index Scan using queuert_job_pkey on queuert_job j_1
                            Index Cond: (id = o_1.id)
  ->  CTE Scan on locked_heads h
  ->  Append
        ->  CTE Scan on blocked b
        ->  CTE Scan on owned o
              Filter: (NOT (ANY (id = (hashed SubPlan 10).col1)))
              SubPlan 10
                ->  CTE Scan on blocked
```

## blockJobs/batch100

1. `blockJobs`

```
Hash Join
  Hash Cond: (h.id = b.chain_id)
  CTE input_data
    ->  Function Scan on t
  CTE locked_heads_ids
    ->  Unique
          ->  Sort
                Sort Key: c.chain_id
                ->  Nested Loop
                      ->  HashAggregate
                            Group Key: input_data.job_id
                            ->  CTE Scan on input_data
                      ->  Index Scan using queuert_job_pkey on queuert_job c
                            Index Cond: (id = input_data.job_id)
  CTE locked_heads_levels
    ->  Recursive Union
          ->  Result
                One-Time Filter: ((InitPlan 3).col1 > 1)
                InitPlan 3
                  ->  Aggregate
                        ->  CTE Scan on locked_heads_ids
                ->  CTE Scan on locked_heads_ids i
          ->  Nested Loop
                ->  WorkTable Scan on locked_heads_levels l
                      Filter: (level < 1000)
                ->  Append
                      ->  Subquery Scan on "*SELECT* 1"
                            Filter: ("*SELECT* 1".blocked_by_chain_id <> l.chain_id)
                            ->  Index Only Scan using queuert_job_blocker_pkey on queuert_job_blocker jb
                                  Index Cond: (job_id = l.chain_id)
                      ->  Subquery Scan on "*SELECT* 2"
                            Filter: ("*SELECT* 2".blocked_by_chain_id <> l.chain_id)
                            ->  Nested Loop
                                  ->  Index Scan using queuert_chain_index_idx on queuert_job m
                                        Index Cond: (chain_id = l.chain_id)
                                  ->  Index Only Scan using queuert_job_blocker_pkey on queuert_job_blocker jb_1
                                        Index Cond: (job_id = m.id)
  CTE locked_heads
    ->  LockRows
          ->  Sort
                Sort Key: (COALESCE(l_1.level, 0)), h_1.id
                ->  Hash Left Join
                      Hash Cond: (h_1.id = l_1.head_id)
                      ->  Nested Loop
                            ->  HashAggregate
                                  Group Key: locked_heads_ids_1.id
                                  ->  CTE Scan on locked_heads_ids locked_heads_ids_1
                            ->  Index Scan using queuert_job_pkey on queuert_job h_1
                                  Index Cond: (id = locked_heads_ids_1.id)
                                  Filter: (chain_index = 0)
                      ->  Hash
                            ->  Subquery Scan on l_1
                                  ->  HashAggregate
                                        Group Key: locked_heads_levels.head_id
                                        ->  CTE Scan on locked_heads_levels
  CTE owned
    ->  LockRows
          InitPlan 6
            ->  Aggregate
                  ->  CTE Scan on locked_heads
          ->  Sort
                Sort Key: j.id
                ->  Result
                      One-Time Filter: ((InitPlan 6).col1 >= 0)
                      ->  Nested Loop
                            ->  CTE Scan on input_data d
                            ->  Index Scan using queuert_job_pkey on queuert_job j
                                  Index Cond: (id = d.job_id)
                                  Filter: ((status = 'running'::text) AND (d.attempt_token = attempt_token) AND (d.worker_id = attempt_by))
  CTE blocked
    ->  Update on queuert_job j_1
          InitPlan 8
            ->  Result
                  One-Time Filter: false
          ->  Result
                One-Time Filter: (NOT (InitPlan 8).col1)
                ->  Nested Loop
                      ->  CTE Scan on owned o_1
                            Filter: (blockers_remaining > 0)
                      ->  Index Scan using queuert_job_pkey on queuert_job j_1
                            Index Cond: (id = o_1.id)
  ->  CTE Scan on locked_heads h
  ->  Hash
        ->  Append
              ->  CTE Scan on blocked b
              ->  CTE Scan on owned o
                    Filter: (NOT (ANY (id = (hashed SubPlan 10).col1)))
                    SubPlan 10
                      ->  CTE Scan on blocked
```

## unblockJobs/default

1. `unblockJobs`

```
Result
  CTE dependent_blocker_counts
    ->  GroupAggregate
          Group Key: jb.job_id
          ->  Sort
                Sort Key: jb.job_id
                ->  Bitmap Heap Scan on queuert_job_blocker jb
                      Recheck Cond: (blocked_by_chain_id = ANY ('{<uuid>}'::uuid[]))
                      ->  Bitmap Index Scan on queuert_job_blocker_chain_idx
                            Index Cond: (blocked_by_chain_id = ANY ('{<uuid>}'::uuid[]))
  CTE locked_dependent_heads_ids
    ->  Unique
          ->  Sort
                Sort Key: d.chain_id
                ->  Nested Loop
                      ->  CTE Scan on dependent_blocker_counts c
                      ->  Index Scan using queuert_job_pkey on queuert_job d
                            Index Cond: (id = c.job_id)
                            Filter: (status <> 'completed'::text)
  CTE locked_dependent_heads_levels
    ->  Recursive Union
          ->  Result
                One-Time Filter: ((InitPlan 3).col1 > 1)
                InitPlan 3
                  ->  Aggregate
                        ->  CTE Scan on locked_dependent_heads_ids
                ->  CTE Scan on locked_dependent_heads_ids i
          ->  Nested Loop
                ->  WorkTable Scan on locked_dependent_heads_levels l
                      Filter: (level < 1000)
                ->  Append
                      ->  Subquery Scan on "*SELECT* 1"
                            Filter: ("*SELECT* 1".blocked_by_chain_id <> l.chain_id)
                            ->  Index Only Scan using queuert_job_blocker_pkey on queuert_job_blocker jb_1
                                  Index Cond: (job_id = l.chain_id)
                      ->  Subquery Scan on "*SELECT* 2"
                            Filter: ("*SELECT* 2".blocked_by_chain_id <> l.chain_id)
                            ->  Nested Loop
                                  ->  Index Scan using queuert_chain_index_idx on queuert_job m
                                        Index Cond: (chain_id = l.chain_id)
                                  ->  Index Only Scan using queuert_job_blocker_pkey on queuert_job_blocker jb_2
                                        Index Cond: (job_id = m.id)
  CTE locked_dependent_heads
    ->  LockRows
          ->  Sort
                Sort Key: (COALESCE(l_1.level, 0)), h.id
                ->  Hash Right Join
                      Hash Cond: (l_1.head_id = h.id)
                      ->  Subquery Scan on l_1
                            ->  HashAggregate
                                  Group Key: locked_dependent_heads_levels.head_id
                                  ->  CTE Scan on locked_dependent_heads_levels
                      ->  Hash
                            ->  Nested Loop
                                  ->  HashAggregate
                                        Group Key: locked_dependent_heads_ids_1.id
                                        ->  CTE Scan on locked_dependent_heads_ids locked_dependent_heads_ids_1
                                  ->  Index Scan using queuert_job_pkey on queuert_job h
                                        Index Cond: (id = locked_dependent_heads_ids_1.id)
                                        Filter: (chain_index = 0)
  CTE locked_dependents
    ->  Nested Loop
          ->  CTE Scan on dependent_blocker_counts
          ->  Subquery Scan on l_2
                ->  LockRows
                      InitPlan 6
                        ->  Aggregate
                              ->  CTE Scan on locked_dependent_heads
                      ->  Result
                            One-Time Filter: ((InitPlan 6).col1 >= 0)
                            ->  Index Scan using queuert_job_pkey on queuert_job j
                                  Index Cond: (id = dependent_blocker_counts.job_id)
                                  Filter: (status <> 'completed'::text)
  CTE updated
    ->  Update on queuert_job j_1
          InitPlan 8
            ->  Result
                  One-Time Filter: false
          ->  Result
                One-Time Filter: (NOT (InitPlan 8).col1)
                ->  Nested Loop
                      ->  CTE Scan on locked_dependents l_3
                      ->  Index Scan using queuert_job_pkey on queuert_job j_1
                            Index Cond: (id = l_3.id)
  InitPlan 16
    ->  Aggregate
          ->  Sort
                Sort Key: jb_3.job_id, jb_3.index
                ->  Nested Loop
                      ->  Bitmap Heap Scan on queuert_job_blocker jb_3
                            Recheck Cond: (blocked_by_chain_id = ANY ('{<uuid>}'::uuid[]))
                            ->  Bitmap Index Scan on queuert_job_blocker_chain_idx
                                  Index Cond: (blocked_by_chain_id = ANY ('{<uuid>}'::uuid[]))
                      ->  Index Scan using queuert_job_pkey on queuert_job d_2
                            Index Cond: (id = jb_3.job_id)
                            Filter: ((status = 'completed'::text) OR (ANY (chain_id = (hashed SubPlan 15).col1)))
                            SubPlan 15
                              ->  CTE Scan on locked_dependent_heads locked_dependent_heads_1
          SubPlan 10
            ->  Nested Loop
                  ->  CTE Scan on updated u
                        Filter: (id = jb_3.job_id)
                  ->  CTE Scan on locked_dependents l_4
                        Filter: (id = jb_3.job_id)
          SubPlan 11
            ->  CTE Scan on updated u_1
                  Filter: (id = jb_3.job_id)
          SubPlan 12
            ->  Index Scan using queuert_job_pkey on queuert_job j_2
                  Index Cond: (id = jb_3.job_id)
          SubPlan 13
            ->  CTE Scan on updated u_2
                  Filter: ((id = jb_3.job_id) AND (chain_index = 0))
          SubPlan 14
            ->  Nested Loop
                  ->  Index Scan using queuert_job_pkey on queuert_job d_1
                        Index Cond: (id = jb_3.job_id)
                  ->  Index Scan using queuert_job_pkey on queuert_job h_1
                        Index Cond: (id = d_1.chain_id)
```

## unblockJobs/batch100

1. `unblockJobs`

```
Result
  CTE dependent_blocker_counts
    ->  GroupAggregate
          Group Key: jb.job_id
          ->  Sort
                Sort Key: jb.job_id
                ->  Bitmap Heap Scan on queuert_job_blocker jb
                      Recheck Cond: (blocked_by_chain_id = ANY ('{<uuid>}'::uuid[]))
                      ->  Bitmap Index Scan on queuert_job_blocker_chain_idx
                            Index Cond: (blocked_by_chain_id = ANY ('{<uuid>}'::uuid[]))
  CTE locked_dependent_heads_ids
    ->  Unique
          ->  Sort
                Sort Key: d.chain_id
                ->  Nested Loop
                      ->  CTE Scan on dependent_blocker_counts c
                      ->  Index Scan using queuert_job_pkey on queuert_job d
                            Index Cond: (id = c.job_id)
                            Filter: (status <> 'completed'::text)
  CTE locked_dependent_heads_levels
    ->  Recursive Union
          ->  Result
                One-Time Filter: ((InitPlan 3).col1 > 1)
                InitPlan 3
                  ->  Aggregate
                        ->  CTE Scan on locked_dependent_heads_ids
                ->  CTE Scan on locked_dependent_heads_ids i
          ->  Nested Loop
                ->  WorkTable Scan on locked_dependent_heads_levels l
                      Filter: (level < 1000)
                ->  Append
                      ->  Subquery Scan on "*SELECT* 1"
                            Filter: ("*SELECT* 1".blocked_by_chain_id <> l.chain_id)
                            ->  Index Only Scan using queuert_job_blocker_pkey on queuert_job_blocker jb_1
                                  Index Cond: (job_id = l.chain_id)
                      ->  Subquery Scan on "*SELECT* 2"
                            Filter: ("*SELECT* 2".blocked_by_chain_id <> l.chain_id)
                            ->  Nested Loop
                                  ->  Index Scan using queuert_chain_index_idx on queuert_job m
                                        Index Cond: (chain_id = l.chain_id)
                                  ->  Index Only Scan using queuert_job_blocker_pkey on queuert_job_blocker jb_2
                                        Index Cond: (job_id = m.id)
  CTE locked_dependent_heads
    ->  LockRows
          ->  Sort
                Sort Key: (COALESCE(l_1.level, 0)), h.id
                ->  Hash Right Join
                      Hash Cond: (l_1.head_id = h.id)
                      ->  Subquery Scan on l_1
                            ->  HashAggregate
                                  Group Key: locked_dependent_heads_levels.head_id
                                  ->  CTE Scan on locked_dependent_heads_levels
                      ->  Hash
                            ->  Nested Loop
                                  ->  HashAggregate
                                        Group Key: locked_dependent_heads_ids_1.id
                                        ->  CTE Scan on locked_dependent_heads_ids locked_dependent_heads_ids_1
                                  ->  Index Scan using queuert_job_pkey on queuert_job h
                                        Index Cond: (id = locked_dependent_heads_ids_1.id)
                                        Filter: (chain_index = 0)
  CTE locked_dependents
    ->  Nested Loop
          ->  CTE Scan on dependent_blocker_counts
          ->  Subquery Scan on l_2
                ->  LockRows
                      InitPlan 6
                        ->  Aggregate
                              ->  CTE Scan on locked_dependent_heads
                      ->  Result
                            One-Time Filter: ((InitPlan 6).col1 >= 0)
                            ->  Index Scan using queuert_job_pkey on queuert_job j
                                  Index Cond: (id = dependent_blocker_counts.job_id)
                                  Filter: (status <> 'completed'::text)
  CTE updated
    ->  Update on queuert_job j_1
          InitPlan 8
            ->  Result
                  One-Time Filter: false
          ->  Result
                One-Time Filter: (NOT (InitPlan 8).col1)
                ->  Nested Loop
                      ->  CTE Scan on locked_dependents l_3
                      ->  Index Scan using queuert_job_pkey on queuert_job j_1
                            Index Cond: (id = l_3.id)
  InitPlan 16
    ->  Aggregate
          ->  Sort
                Sort Key: jb_3.job_id, jb_3.index
                ->  Nested Loop
                      ->  Bitmap Heap Scan on queuert_job_blocker jb_3
                            Recheck Cond: (blocked_by_chain_id = ANY ('{<uuid>}'::uuid[]))
                            ->  Bitmap Index Scan on queuert_job_blocker_chain_idx
                                  Index Cond: (blocked_by_chain_id = ANY ('{<uuid>}'::uuid[]))
                      ->  Index Scan using queuert_job_pkey on queuert_job d_2
                            Index Cond: (id = jb_3.job_id)
                            Filter: ((status = 'completed'::text) OR (ANY (chain_id = (hashed SubPlan 15).col1)))
                            SubPlan 15
                              ->  CTE Scan on locked_dependent_heads locked_dependent_heads_1
          SubPlan 10
            ->  Nested Loop
                  ->  CTE Scan on updated u
                        Filter: (id = jb_3.job_id)
                  ->  CTE Scan on locked_dependents l_4
                        Filter: (id = jb_3.job_id)
          SubPlan 11
            ->  CTE Scan on updated u_1
                  Filter: (id = jb_3.job_id)
          SubPlan 12
            ->  Index Scan using queuert_job_pkey on queuert_job j_2
                  Index Cond: (id = jb_3.job_id)
          SubPlan 13
            ->  CTE Scan on updated u_2
                  Filter: ((id = jb_3.job_id) AND (chain_index = 0))
          SubPlan 14
            ->  Nested Loop
                  ->  Index Scan using queuert_job_pkey on queuert_job d_1
                        Index Cond: (id = jb_3.job_id)
                  ->  Index Scan using queuert_job_pkey on queuert_job h_1
                        Index Cond: (id = d_1.chain_id)
```

## startWorker/default

1. `startWorker`

```
Insert on queuert_worker
  ->  Subquery Scan on "*SELECT*"
        ->  Result
              One-Time Filter: (NOT (InitPlan 1).col1)
              InitPlan 1
                ->  Result
                      One-Time Filter: false
```

## startWorker/batch100

1. `startWorker`

```
Insert on queuert_worker
  ->  Subquery Scan on "*SELECT*"
        ->  Result
              One-Time Filter: (NOT (InitPlan 1).col1)
              InitPlan 1
                ->  Result
                      One-Time Filter: false
```

## extendWorkerLease/default

1. `extendWorkerLease`

```
Update on queuert_worker
  InitPlan 1
    ->  Result
          One-Time Filter: false
  ->  Result
        One-Time Filter: (NOT (InitPlan 1).col1)
        ->  Index Scan using queuert_worker_pkey on queuert_worker
              Index Cond: (id = '<uuid>'::uuid)
              Filter: ((token = '<uuid>'::uuid) AND (lease_until > statement_timestamp()))
```

## stopWorker/default

1. `stopWorker`

```
Delete on queuert_worker
  InitPlan 1
    ->  Result
          One-Time Filter: false
  ->  Result
        One-Time Filter: (NOT (InitPlan 1).col1)
        ->  Index Scan using queuert_worker_pkey on queuert_worker
              Index Cond: (id = '<uuid>'::uuid)
              Filter: (token = '<uuid>'::uuid)
```

## startJobAttempts/default

1. `startJobAttemptsOfType`

```
Nested Loop
  CTE live_worker
    ->  Update on queuert_worker w
          InitPlan 1
            ->  Result
                  One-Time Filter: false
          ->  Result
                One-Time Filter: (NOT (InitPlan 1).col1)
                ->  Index Scan using queuert_worker_pkey on queuert_worker w
                      Index Cond: (id = '<uuid>'::uuid)
                      Filter: ((token = '<uuid>'::uuid) AND (lease_until > statement_timestamp()))
  CTE claim_args
    ->  Result
  CTE job_types
    ->  Nested Loop
          ->  CTE Scan on claim_args a
          ->  Function Scan on u_1
  CTE claimed_jobs
    ->  Limit
          InitPlan 5
            ->  CTE Scan on live_worker
          InitPlan 6
            ->  Aggregate
                  ->  CTE Scan on job_types
          ->  Result
                One-Time Filter: (InitPlan 5).col1
                ->  Nested Loop
                      ->  CTE Scan on job_types job_types_1
                      ->  Limit
                            ->  Append
                                  ->  Subquery Scan on b
                                        ->  Limit
                                              ->  LockRows
                                                    ->  Index Scan using queuert_job_pending_idx on queuert_job j
                                                          Index Cond: ((type_name = job_types_1.type_name) AND (priority = 5) AND (scheduled_at <= statement_timestamp()))
                                                          Filter: (status = 'pending'::text)
                                  ->  Subquery Scan on b_1
                                        ->  Limit
                                              ->  LockRows
                                                    ->  Index Scan using queuert_job_pending_idx on queuert_job j_1
                                                          Index Cond: ((type_name = job_types_1.type_name) AND (priority = 4) AND (scheduled_at <= statement_timestamp()))
                                                          Filter: (status = 'pending'::text)
                                  ->  Subquery Scan on b_2
                                        ->  Limit
                                              ->  LockRows
                                                    ->  Index Scan using queuert_job_pending_idx on queuert_job j_2
                                                          Index Cond: ((type_name = job_types_1.type_name) AND (priority = 3) AND (scheduled_at <= statement_timestamp()))
                                                          Filter: (status = 'pending'::text)
                                  ->  Subquery Scan on b_3
                                        ->  Limit
                                              ->  LockRows
                                                    ->  Index Scan using queuert_job_pending_idx on queuert_job j_3
                                                          Index Cond: ((type_name = job_types_1.type_name) AND (priority = 2) AND (scheduled_at <= statement_timestamp()))
                                                          Filter: (status = 'pending'::text)
                                  ->  Subquery Scan on b_4
                                        ->  Limit
                                              ->  LockRows
                                                    ->  Index Scan using queuert_job_pending_idx on queuert_job j_4
                                                          Index Cond: ((type_name = job_types_1.type_name) AND (priority = 1) AND (scheduled_at <= statement_timestamp()))
                                                          Filter: (status = 'pending'::text)
                                  ->  Subquery Scan on b_5
                                        ->  Limit
                                              ->  LockRows
                                                    ->  Index Scan using queuert_job_pending_idx on queuert_job j_5
                                                          Index Cond: ((type_name = job_types_1.type_name) AND (priority = 0) AND (scheduled_at <= statement_timestamp()))
                                                          Filter: (status = 'pending'::text)
                                  ->  Subquery Scan on b_6
                                        ->  Limit
                                              ->  LockRows
                                                    ->  Index Scan using queuert_job_pending_idx on queuert_job j_6
                                                          Index Cond: ((type_name = job_types_1.type_name) AND (priority = '-1'::integer) AND (scheduled_at <= statement_timestamp()))
                                                          Filter: (status = 'pending'::text)
                                  ->  Subquery Scan on b_7
                                        ->  Limit
                                              ->  LockRows
                                                    ->  Index Scan using queuert_job_pending_idx on queuert_job j_7
                                                          Index Cond: ((type_name = job_types_1.type_name) AND (priority = '-2'::integer) AND (scheduled_at <= statement_timestamp()))
                                                          Filter: (status = 'pending'::text)
                                  ->  Subquery Scan on b_8
                                        ->  Limit
                                              ->  LockRows
                                                    ->  Index Scan using queuert_job_pending_idx on queuert_job j_8
                                                          Index Cond: ((type_name = job_types_1.type_name) AND (priority = '-3'::integer) AND (scheduled_at <= statement_timestamp()))
                                                          Filter: (status = 'pending'::text)
                                  ->  Subquery Scan on b_9
                                        ->  Limit
                                              ->  LockRows
                                                    ->  Index Scan using queuert_job_pending_idx on queuert_job j_9
                                                          Index Cond: ((type_name = job_types_1.type_name) AND (priority = '-4'::integer) AND (scheduled_at <= statement_timestamp()))
                                                          Filter: (status = 'pending'::text)
                                  ->  Subquery Scan on b_10
                                        ->  Limit
                                              ->  LockRows
                                                    ->  Index Scan using queuert_job_pending_idx on queuert_job j_10
                                                          Index Cond: ((type_name = job_types_1.type_name) AND (priority = '-5'::integer) AND (scheduled_at <= statement_timestamp()))
                                                          Filter: (status = 'pending'::text)
  CTE updated
    ->  Update on queuert_job job
          InitPlan 8
            ->  Result
                  One-Time Filter: false
          ->  Result
                One-Time Filter: (NOT (InitPlan 8).col1)
                ->  Nested Loop
                      ->  CTE Scan on claimed_jobs
                      ->  Index Scan using queuert_job_pkey on queuert_job job
                            Index Cond: (id = claimed_jobs.id)
  ->  CTE Scan on updated u
  ->  Memoize
        Cache Key: u.chain_id
        Cache Mode: logical
        ->  Index Scan using queuert_job_pkey on queuert_job h
              Index Cond: (id = u.chain_id)
  SubPlan 10
    ->  Index Only Scan using queuert_job_blocker_pkey on queuert_job_blocker jb
          Index Cond: (job_id = u.id)
```

## startJobAttempts/limit100

1. `startJobAttemptsOfType`

```
Nested Loop
  CTE live_worker
    ->  Update on queuert_worker w
          InitPlan 1
            ->  Result
                  One-Time Filter: false
          ->  Result
                One-Time Filter: (NOT (InitPlan 1).col1)
                ->  Index Scan using queuert_worker_pkey on queuert_worker w
                      Index Cond: (id = '<uuid>'::uuid)
                      Filter: ((token = '<uuid>'::uuid) AND (lease_until > statement_timestamp()))
  CTE claim_args
    ->  Result
  CTE job_types
    ->  Nested Loop
          ->  CTE Scan on claim_args a
          ->  Function Scan on u_1
  CTE claimed_jobs
    ->  Limit
          InitPlan 5
            ->  CTE Scan on live_worker
          InitPlan 6
            ->  Aggregate
                  ->  CTE Scan on job_types
          ->  Result
                One-Time Filter: (InitPlan 5).col1
                ->  Nested Loop
                      ->  CTE Scan on job_types job_types_1
                      ->  Limit
                            ->  Append
                                  ->  Subquery Scan on b
                                        ->  Limit
                                              ->  LockRows
                                                    ->  Index Scan using queuert_job_pending_idx on queuert_job j
                                                          Index Cond: ((type_name = job_types_1.type_name) AND (priority = 5) AND (scheduled_at <= statement_timestamp()))
                                                          Filter: (status = 'pending'::text)
                                  ->  Subquery Scan on b_1
                                        ->  Limit
                                              ->  LockRows
                                                    ->  Index Scan using queuert_job_pending_idx on queuert_job j_1
                                                          Index Cond: ((type_name = job_types_1.type_name) AND (priority = 4) AND (scheduled_at <= statement_timestamp()))
                                                          Filter: (status = 'pending'::text)
                                  ->  Subquery Scan on b_2
                                        ->  Limit
                                              ->  LockRows
                                                    ->  Index Scan using queuert_job_pending_idx on queuert_job j_2
                                                          Index Cond: ((type_name = job_types_1.type_name) AND (priority = 3) AND (scheduled_at <= statement_timestamp()))
                                                          Filter: (status = 'pending'::text)
                                  ->  Subquery Scan on b_3
                                        ->  Limit
                                              ->  LockRows
                                                    ->  Index Scan using queuert_job_pending_idx on queuert_job j_3
                                                          Index Cond: ((type_name = job_types_1.type_name) AND (priority = 2) AND (scheduled_at <= statement_timestamp()))
                                                          Filter: (status = 'pending'::text)
                                  ->  Subquery Scan on b_4
                                        ->  Limit
                                              ->  LockRows
                                                    ->  Index Scan using queuert_job_pending_idx on queuert_job j_4
                                                          Index Cond: ((type_name = job_types_1.type_name) AND (priority = 1) AND (scheduled_at <= statement_timestamp()))
                                                          Filter: (status = 'pending'::text)
                                  ->  Subquery Scan on b_5
                                        ->  Limit
                                              ->  LockRows
                                                    ->  Index Scan using queuert_job_pending_idx on queuert_job j_5
                                                          Index Cond: ((type_name = job_types_1.type_name) AND (priority = 0) AND (scheduled_at <= statement_timestamp()))
                                                          Filter: (status = 'pending'::text)
                                  ->  Subquery Scan on b_6
                                        ->  Limit
                                              ->  LockRows
                                                    ->  Index Scan using queuert_job_pending_idx on queuert_job j_6
                                                          Index Cond: ((type_name = job_types_1.type_name) AND (priority = '-1'::integer) AND (scheduled_at <= statement_timestamp()))
                                                          Filter: (status = 'pending'::text)
                                  ->  Subquery Scan on b_7
                                        ->  Limit
                                              ->  LockRows
                                                    ->  Index Scan using queuert_job_pending_idx on queuert_job j_7
                                                          Index Cond: ((type_name = job_types_1.type_name) AND (priority = '-2'::integer) AND (scheduled_at <= statement_timestamp()))
                                                          Filter: (status = 'pending'::text)
                                  ->  Subquery Scan on b_8
                                        ->  Limit
                                              ->  LockRows
                                                    ->  Index Scan using queuert_job_pending_idx on queuert_job j_8
                                                          Index Cond: ((type_name = job_types_1.type_name) AND (priority = '-3'::integer) AND (scheduled_at <= statement_timestamp()))
                                                          Filter: (status = 'pending'::text)
                                  ->  Subquery Scan on b_9
                                        ->  Limit
                                              ->  LockRows
                                                    ->  Index Scan using queuert_job_pending_idx on queuert_job j_9
                                                          Index Cond: ((type_name = job_types_1.type_name) AND (priority = '-4'::integer) AND (scheduled_at <= statement_timestamp()))
                                                          Filter: (status = 'pending'::text)
                                  ->  Subquery Scan on b_10
                                        ->  Limit
                                              ->  LockRows
                                                    ->  Index Scan using queuert_job_pending_idx on queuert_job j_10
                                                          Index Cond: ((type_name = job_types_1.type_name) AND (priority = '-5'::integer) AND (scheduled_at <= statement_timestamp()))
                                                          Filter: (status = 'pending'::text)
  CTE updated
    ->  Update on queuert_job job
          InitPlan 8
            ->  Result
                  One-Time Filter: false
          ->  Result
                One-Time Filter: (NOT (InitPlan 8).col1)
                ->  Nested Loop
                      ->  CTE Scan on claimed_jobs
                      ->  Index Scan using queuert_job_pkey on queuert_job job
                            Index Cond: (id = claimed_jobs.id)
  ->  CTE Scan on updated u
  ->  Memoize
        Cache Key: u.chain_id
        Cache Mode: logical
        ->  Index Scan using queuert_job_pkey on queuert_job h
              Index Cond: (id = u.chain_id)
  SubPlan 10
    ->  Index Only Scan using queuert_job_blocker_pkey on queuert_job_blocker jb
          Index Cond: (job_id = u.id)
```

## startJobAttempts/batchLimit10

1. `startJobAttemptsOfType`

```
Nested Loop
  CTE live_worker
    ->  Update on queuert_worker w
          InitPlan 1
            ->  Result
                  One-Time Filter: false
          ->  Result
                One-Time Filter: (NOT (InitPlan 1).col1)
                ->  Index Scan using queuert_worker_pkey on queuert_worker w
                      Index Cond: (id = '<uuid>'::uuid)
                      Filter: ((token = '<uuid>'::uuid) AND (lease_until > statement_timestamp()))
  CTE claim_args
    ->  Result
  CTE job_types
    ->  Nested Loop
          ->  CTE Scan on claim_args a
          ->  Function Scan on u_1
  CTE claimed_jobs
    ->  Limit
          InitPlan 5
            ->  CTE Scan on live_worker
          InitPlan 6
            ->  Aggregate
                  ->  CTE Scan on job_types
          ->  Result
                One-Time Filter: (InitPlan 5).col1
                ->  Nested Loop
                      ->  CTE Scan on job_types job_types_1
                      ->  Limit
                            ->  Append
                                  ->  Subquery Scan on b
                                        ->  Limit
                                              ->  LockRows
                                                    ->  Index Scan using queuert_job_pending_idx on queuert_job j
                                                          Index Cond: ((type_name = job_types_1.type_name) AND (priority = 5) AND (scheduled_at <= statement_timestamp()))
                                                          Filter: (status = 'pending'::text)
                                  ->  Subquery Scan on b_1
                                        ->  Limit
                                              ->  LockRows
                                                    ->  Index Scan using queuert_job_pending_idx on queuert_job j_1
                                                          Index Cond: ((type_name = job_types_1.type_name) AND (priority = 4) AND (scheduled_at <= statement_timestamp()))
                                                          Filter: (status = 'pending'::text)
                                  ->  Subquery Scan on b_2
                                        ->  Limit
                                              ->  LockRows
                                                    ->  Index Scan using queuert_job_pending_idx on queuert_job j_2
                                                          Index Cond: ((type_name = job_types_1.type_name) AND (priority = 3) AND (scheduled_at <= statement_timestamp()))
                                                          Filter: (status = 'pending'::text)
                                  ->  Subquery Scan on b_3
                                        ->  Limit
                                              ->  LockRows
                                                    ->  Index Scan using queuert_job_pending_idx on queuert_job j_3
                                                          Index Cond: ((type_name = job_types_1.type_name) AND (priority = 2) AND (scheduled_at <= statement_timestamp()))
                                                          Filter: (status = 'pending'::text)
                                  ->  Subquery Scan on b_4
                                        ->  Limit
                                              ->  LockRows
                                                    ->  Index Scan using queuert_job_pending_idx on queuert_job j_4
                                                          Index Cond: ((type_name = job_types_1.type_name) AND (priority = 1) AND (scheduled_at <= statement_timestamp()))
                                                          Filter: (status = 'pending'::text)
                                  ->  Subquery Scan on b_5
                                        ->  Limit
                                              ->  LockRows
                                                    ->  Index Scan using queuert_job_pending_idx on queuert_job j_5
                                                          Index Cond: ((type_name = job_types_1.type_name) AND (priority = 0) AND (scheduled_at <= statement_timestamp()))
                                                          Filter: (status = 'pending'::text)
                                  ->  Subquery Scan on b_6
                                        ->  Limit
                                              ->  LockRows
                                                    ->  Index Scan using queuert_job_pending_idx on queuert_job j_6
                                                          Index Cond: ((type_name = job_types_1.type_name) AND (priority = '-1'::integer) AND (scheduled_at <= statement_timestamp()))
                                                          Filter: (status = 'pending'::text)
                                  ->  Subquery Scan on b_7
                                        ->  Limit
                                              ->  LockRows
                                                    ->  Index Scan using queuert_job_pending_idx on queuert_job j_7
                                                          Index Cond: ((type_name = job_types_1.type_name) AND (priority = '-2'::integer) AND (scheduled_at <= statement_timestamp()))
                                                          Filter: (status = 'pending'::text)
                                  ->  Subquery Scan on b_8
                                        ->  Limit
                                              ->  LockRows
                                                    ->  Index Scan using queuert_job_pending_idx on queuert_job j_8
                                                          Index Cond: ((type_name = job_types_1.type_name) AND (priority = '-3'::integer) AND (scheduled_at <= statement_timestamp()))
                                                          Filter: (status = 'pending'::text)
                                  ->  Subquery Scan on b_9
                                        ->  Limit
                                              ->  LockRows
                                                    ->  Index Scan using queuert_job_pending_idx on queuert_job j_9
                                                          Index Cond: ((type_name = job_types_1.type_name) AND (priority = '-4'::integer) AND (scheduled_at <= statement_timestamp()))
                                                          Filter: (status = 'pending'::text)
                                  ->  Subquery Scan on b_10
                                        ->  Limit
                                              ->  LockRows
                                                    ->  Index Scan using queuert_job_pending_idx on queuert_job j_10
                                                          Index Cond: ((type_name = job_types_1.type_name) AND (priority = '-5'::integer) AND (scheduled_at <= statement_timestamp()))
                                                          Filter: (status = 'pending'::text)
  CTE updated
    ->  Update on queuert_job job
          InitPlan 8
            ->  Result
                  One-Time Filter: false
          ->  Result
                One-Time Filter: (NOT (InitPlan 8).col1)
                ->  Nested Loop
                      ->  CTE Scan on claimed_jobs
                      ->  Index Scan using queuert_job_pkey on queuert_job job
                            Index Cond: (id = claimed_jobs.id)
  ->  CTE Scan on updated u
  ->  Memoize
        Cache Key: u.chain_id
        Cache Mode: logical
        ->  Index Scan using queuert_job_pkey on queuert_job h
              Index Cond: (id = u.chain_id)
  SubPlan 10
    ->  Index Only Scan using queuert_job_blocker_pkey on queuert_job_blocker jb
          Index Cond: (job_id = u.id)
```

## startJobAttempts/batch100

1. `startJobAttempts`

```
Nested Loop
  CTE live_worker
    ->  Update on queuert_worker w
          InitPlan 1
            ->  Result
                  One-Time Filter: false
          ->  Result
                One-Time Filter: (NOT (InitPlan 1).col1)
                ->  Index Scan using queuert_worker_pkey on queuert_worker w
                      Index Cond: (id = '<uuid>'::uuid)
                      Filter: ((token = '<uuid>'::uuid) AND (lease_until > statement_timestamp()))
  CTE claim_args
    ->  Result
  CTE job_types
    ->  Nested Loop
          ->  CTE Scan on claim_args a
          ->  Function Scan on u_1
  CTE pending_levels
    ->  Recursive Union
          ->  CTE Scan on job_types t
                SubPlan 5
                  ->  Limit
                        ->  Index Only Scan Backward using queuert_job_pending_idx on queuert_job j
                              Index Cond: (type_name = t.type_name)
          ->  WorkTable Scan on pending_levels l
                Filter: (priority IS NOT NULL)
  CTE batch_heads
    ->  Subquery Scan on h_1
          Filter: ((h_1."position" < (h_1.claim_limit * h_1.batch_limit)) AND ((h_1."position" % (h_1.batch_limit)::bigint) = 0))
          ->  WindowAgg
                Window: w1 AS (PARTITION BY l_1.type_name ORDER BY j_1.priority, j_1.scheduled_at ROWS UNBOUNDED PRECEDING)
                ->  Sort
                      Sort Key: l_1.type_name, j_1.priority DESC, j_1.scheduled_at
                      ->  Nested Loop
                            ->  CTE Scan on pending_levels l_1
                                  Filter: (priority IS NOT NULL)
                            ->  Limit
                                  ->  Index Only Scan using queuert_job_pending_idx on queuert_job j_1
                                        Index Cond: ((type_name = l_1.type_name) AND (priority = l_1.priority) AND (scheduled_at <= statement_timestamp()))
  CTE type_quotas
    ->  HashAggregate
          Group Key: batch_heads.type_name, batch_heads.batch_limit
          ->  Limit
                InitPlan 9
                  ->  CTE Scan on claim_args
                ->  Sort
                      Sort Key: batch_heads.priority DESC, batch_heads.scheduled_at, batch_heads.type_name
                      ->  CTE Scan on batch_heads
  CTE claimed_jobs
    ->  Limit
          InitPlan 11
            ->  CTE Scan on live_worker
          InitPlan 12
            ->  Aggregate
                  ->  CTE Scan on job_types
          ->  Result
                One-Time Filter: (InitPlan 11).col1
                ->  Nested Loop
                      ->  CTE Scan on type_quotas q
                      ->  Limit
                            ->  Append
                                  ->  Subquery Scan on b
                                        ->  Limit
                                              ->  LockRows
                                                    ->  Index Scan using queuert_job_pending_idx on queuert_job j_2
                                                          Index Cond: ((type_name = q.type_name) AND (priority = 5) AND (scheduled_at <= statement_timestamp()))
                                                          Filter: (status = 'pending'::text)
                                  ->  Subquery Scan on b_1
                                        ->  Limit
                                              ->  LockRows
                                                    ->  Index Scan using queuert_job_pending_idx on queuert_job j_3
                                                          Index Cond: ((type_name = q.type_name) AND (priority = 4) AND (scheduled_at <= statement_timestamp()))
                                                          Filter: (status = 'pending'::text)
                                  ->  Subquery Scan on b_2
                                        ->  Limit
                                              ->  LockRows
                                                    ->  Index Scan using queuert_job_pending_idx on queuert_job j_4
                                                          Index Cond: ((type_name = q.type_name) AND (priority = 3) AND (scheduled_at <= statement_timestamp()))
                                                          Filter: (status = 'pending'::text)
                                  ->  Subquery Scan on b_3
                                        ->  Limit
                                              ->  LockRows
                                                    ->  Index Scan using queuert_job_pending_idx on queuert_job j_5
                                                          Index Cond: ((type_name = q.type_name) AND (priority = 2) AND (scheduled_at <= statement_timestamp()))
                                                          Filter: (status = 'pending'::text)
                                  ->  Subquery Scan on b_4
                                        ->  Limit
                                              ->  LockRows
                                                    ->  Index Scan using queuert_job_pending_idx on queuert_job j_6
                                                          Index Cond: ((type_name = q.type_name) AND (priority = 1) AND (scheduled_at <= statement_timestamp()))
                                                          Filter: (status = 'pending'::text)
                                  ->  Subquery Scan on b_5
                                        ->  Limit
                                              ->  LockRows
                                                    ->  Index Scan using queuert_job_pending_idx on queuert_job j_7
                                                          Index Cond: ((type_name = q.type_name) AND (priority = 0) AND (scheduled_at <= statement_timestamp()))
                                                          Filter: (status = 'pending'::text)
                                  ->  Subquery Scan on b_6
                                        ->  Limit
                                              ->  LockRows
                                                    ->  Index Scan using queuert_job_pending_idx on queuert_job j_8
                                                          Index Cond: ((type_name = q.type_name) AND (priority = '-1'::integer) AND (scheduled_at <= statement_timestamp()))
                                                          Filter: (status = 'pending'::text)
                                  ->  Subquery Scan on b_7
                                        ->  Limit
                                              ->  LockRows
                                                    ->  Index Scan using queuert_job_pending_idx on queuert_job j_9
                                                          Index Cond: ((type_name = q.type_name) AND (priority = '-2'::integer) AND (scheduled_at <= statement_timestamp()))
                                                          Filter: (status = 'pending'::text)
                                  ->  Subquery Scan on b_8
                                        ->  Limit
                                              ->  LockRows
                                                    ->  Index Scan using queuert_job_pending_idx on queuert_job j_10
                                                          Index Cond: ((type_name = q.type_name) AND (priority = '-3'::integer) AND (scheduled_at <= statement_timestamp()))
                                                          Filter: (status = 'pending'::text)
                                  ->  Subquery Scan on b_9
                                        ->  Limit
                                              ->  LockRows
                                                    ->  Index Scan using queuert_job_pending_idx on queuert_job j_11
                                                          Index Cond: ((type_name = q.type_name) AND (priority = '-4'::integer) AND (scheduled_at <= statement_timestamp()))
                                                          Filter: (status = 'pending'::text)
                                  ->  Subquery Scan on b_10
                                        ->  Limit
                                              ->  LockRows
                                                    ->  Index Scan using queuert_job_pending_idx on queuert_job j_12
                                                          Index Cond: ((type_name = q.type_name) AND (priority = '-5'::integer) AND (scheduled_at <= statement_timestamp()))
                                                          Filter: (status = 'pending'::text)
  CTE claimed_types
    ->  HashAggregate
          Group Key: q_1.type_name, q_1.batch_limit, q_1.batches
          ->  Hash Right Join
                Hash Cond: (c.type_name = q_1.type_name)
                ->  CTE Scan on claimed_jobs c
                ->  Hash
                      ->  CTE Scan on type_quotas q_1
  CTE leftover_jobs
    ->  Limit
          InitPlan 15
            ->  CTE Scan on live_worker live_worker_1
          InitPlan 16
            ->  Aggregate
                  ->  CTE Scan on job_types job_types_1
          ->  Result
                One-Time Filter: (InitPlan 15).col1
                ->  Nested Loop
                      ->  GroupAggregate
                            Group Key: b_11.type_name, b_11.batch_limit
                            ->  Sort
                                  Sort Key: b_11.type_name, b_11.batch_limit
                                  ->  Subquery Scan on b_11
                                        ->  Limit
                                              InitPlan 17
                                                ->  CTE Scan on claim_args claim_args_1
                                              InitPlan 18
                                                ->  Aggregate
                                                      ->  CTE Scan on claimed_types
                                              ->  Sort
                                                    Sort Key: b_12.priority DESC, b_12.scheduled_at, b_12.type_name
                                                    ->  Hash Left Join
                                                          Hash Cond: (b_12.type_name = c_1.type_name)
                                                          Filter: ((NOT COALESCE(c_1.short, false)) AND (b_12.batch_index >= COALESCE(c_1.batches, '0'::bigint)))
                                                          ->  CTE Scan on batch_heads b_12
                                                          ->  Hash
                                                                ->  CTE Scan on claimed_types c_1
                      ->  Limit
                            ->  Append
                                  ->  Subquery Scan on b_13
                                        ->  Limit
                                              ->  LockRows
                                                    ->  Index Scan using queuert_job_pending_idx on queuert_job j_13
                                                          Index Cond: ((type_name = b_11.type_name) AND (priority = 5) AND (scheduled_at <= statement_timestamp()))
                                                          Filter: ((NOT (ANY (id = (hashed SubPlan 19).col1))) AND (status = 'pending'::text))
                                                          SubPlan 19
                                                            ->  CTE Scan on claimed_jobs
                                  ->  Subquery Scan on b_14
                                        ->  Limit
                                              ->  LockRows
                                                    ->  Index Scan using queuert_job_pending_idx on queuert_job j_14
                                                          Index Cond: ((type_name = b_11.type_name) AND (priority = 4) AND (scheduled_at <= statement_timestamp()))
                                                          Filter: ((NOT (ANY (id = (hashed SubPlan 20).col1))) AND (status = 'pending'::text))
                                                          SubPlan 20
                                                            ->  CTE Scan on claimed_jobs claimed_jobs_1
                                  ->  Subquery Scan on b_15
                                        ->  Limit
                                              ->  LockRows
                                                    ->  Index Scan using queuert_job_pending_idx on queuert_job j_15
                                                          Index Cond: ((type_name = b_11.type_name) AND (priority = 3) AND (scheduled_at <= statement_timestamp()))
                                                          Filter: ((NOT (ANY (id = (hashed SubPlan 21).col1))) AND (status = 'pending'::text))
                                                          SubPlan 21
                                                            ->  CTE Scan on claimed_jobs claimed_jobs_2
                                  ->  Subquery Scan on b_16
                                        ->  Limit
                                              ->  LockRows
                                                    ->  Index Scan using queuert_job_pending_idx on queuert_job j_16
                                                          Index Cond: ((type_name = b_11.type_name) AND (priority = 2) AND (scheduled_at <= statement_timestamp()))
                                                          Filter: ((NOT (ANY (id = (hashed SubPlan 22).col1))) AND (status = 'pending'::text))
                                                          SubPlan 22
                                                            ->  CTE Scan on claimed_jobs claimed_jobs_3
                                  ->  Subquery Scan on b_17
                                        ->  Limit
                                              ->  LockRows
                                                    ->  Index Scan using queuert_job_pending_idx on queuert_job j_17
                                                          Index Cond: ((type_name = b_11.type_name) AND (priority = 1) AND (scheduled_at <= statement_timestamp()))
                                                          Filter: ((NOT (ANY (id = (hashed SubPlan 23).col1))) AND (status = 'pending'::text))
                                                          SubPlan 23
                                                            ->  CTE Scan on claimed_jobs claimed_jobs_4
                                  ->  Subquery Scan on b_18
                                        ->  Limit
                                              ->  LockRows
                                                    ->  Index Scan using queuert_job_pending_idx on queuert_job j_18
                                                          Index Cond: ((type_name = b_11.type_name) AND (priority = 0) AND (scheduled_at <= statement_timestamp()))
                                                          Filter: ((NOT (ANY (id = (hashed SubPlan 24).col1))) AND (status = 'pending'::text))
                                                          SubPlan 24
                                                            ->  CTE Scan on claimed_jobs claimed_jobs_5
                                  ->  Subquery Scan on b_19
                                        ->  Limit
                                              ->  LockRows
                                                    ->  Index Scan using queuert_job_pending_idx on queuert_job j_19
                                                          Index Cond: ((type_name = b_11.type_name) AND (priority = '-1'::integer) AND (scheduled_at <= statement_timestamp()))
                                                          Filter: ((NOT (ANY (id = (hashed SubPlan 25).col1))) AND (status = 'pending'::text))
                                                          SubPlan 25
                                                            ->  CTE Scan on claimed_jobs claimed_jobs_6
                                  ->  Subquery Scan on b_20
                                        ->  Limit
                                              ->  LockRows
                                                    ->  Index Scan using queuert_job_pending_idx on queuert_job j_20
                                                          Index Cond: ((type_name = b_11.type_name) AND (priority = '-2'::integer) AND (scheduled_at <= statement_timestamp()))
                                                          Filter: ((NOT (ANY (id = (hashed SubPlan 26).col1))) AND (status = 'pending'::text))
                                                          SubPlan 26
                                                            ->  CTE Scan on claimed_jobs claimed_jobs_7
                                  ->  Subquery Scan on b_21
                                        ->  Limit
                                              ->  LockRows
                                                    ->  Index Scan using queuert_job_pending_idx on queuert_job j_21
                                                          Index Cond: ((type_name = b_11.type_name) AND (priority = '-3'::integer) AND (scheduled_at <= statement_timestamp()))
                                                          Filter: ((NOT (ANY (id = (hashed SubPlan 27).col1))) AND (status = 'pending'::text))
                                                          SubPlan 27
                                                            ->  CTE Scan on claimed_jobs claimed_jobs_8
                                  ->  Subquery Scan on b_22
                                        ->  Limit
                                              ->  LockRows
                                                    ->  Index Scan using queuert_job_pending_idx on queuert_job j_22
                                                          Index Cond: ((type_name = b_11.type_name) AND (priority = '-4'::integer) AND (scheduled_at <= statement_timestamp()))
                                                          Filter: ((NOT (ANY (id = (hashed SubPlan 28).col1))) AND (status = 'pending'::text))
                                                          SubPlan 28
                                                            ->  CTE Scan on claimed_jobs claimed_jobs_9
                                  ->  Subquery Scan on b_23
                                        ->  Limit
                                              ->  LockRows
                                                    ->  Index Scan using queuert_job_pending_idx on queuert_job j_23
                                                          Index Cond: ((type_name = b_11.type_name) AND (priority = '-5'::integer) AND (scheduled_at <= statement_timestamp()))
                                                          Filter: ((NOT (ANY (id = (hashed SubPlan 29).col1))) AND (status = 'pending'::text))
                                                          SubPlan 29
                                                            ->  CTE Scan on claimed_jobs claimed_jobs_10
  CTE updated
    ->  Update on queuert_job job
          InitPlan 31
            ->  Result
                  One-Time Filter: false
          ->  Result
                One-Time Filter: (NOT (InitPlan 31).col1)
                ->  Nested Loop
                      ->  Append
                            ->  CTE Scan on claimed_jobs claimed_jobs_11
                            ->  CTE Scan on leftover_jobs
                      ->  Index Scan using queuert_job_pkey on queuert_job job
                            Index Cond: (id = claimed_jobs_11.id)
  ->  CTE Scan on updated u
  ->  Memoize
        Cache Key: u.chain_id
        Cache Mode: logical
        ->  Index Scan using queuert_job_pkey on queuert_job h
              Index Cond: (id = u.chain_id)
  SubPlan 33
    ->  Index Only Scan using queuert_job_blocker_pkey on queuert_job_blocker jb
          Index Cond: (job_id = u.id)
```

## startJobAttempts/priorities

1. `startJobAttemptsOfType`

```
Nested Loop
  CTE live_worker
    ->  Update on queuert_worker w
          InitPlan 1
            ->  Result
                  One-Time Filter: false
          ->  Result
                One-Time Filter: (NOT (InitPlan 1).col1)
                ->  Index Scan using queuert_worker_pkey on queuert_worker w
                      Index Cond: (id = '<uuid>'::uuid)
                      Filter: ((token = '<uuid>'::uuid) AND (lease_until > statement_timestamp()))
  CTE claim_args
    ->  Result
  CTE job_types
    ->  Nested Loop
          ->  CTE Scan on claim_args a
          ->  Function Scan on u_1
  CTE claimed_jobs
    ->  Limit
          InitPlan 5
            ->  CTE Scan on live_worker
          InitPlan 6
            ->  Aggregate
                  ->  CTE Scan on job_types
          ->  Result
                One-Time Filter: (InitPlan 5).col1
                ->  Nested Loop
                      ->  CTE Scan on job_types job_types_1
                      ->  Limit
                            ->  Append
                                  ->  Subquery Scan on b
                                        ->  Limit
                                              ->  LockRows
                                                    ->  Index Scan using queuert_job_pending_idx on queuert_job j
                                                          Index Cond: ((type_name = job_types_1.type_name) AND (priority = 5) AND (scheduled_at <= statement_timestamp()))
                                                          Filter: (status = 'pending'::text)
                                  ->  Subquery Scan on b_1
                                        ->  Limit
                                              ->  LockRows
                                                    ->  Index Scan using queuert_job_pending_idx on queuert_job j_1
                                                          Index Cond: ((type_name = job_types_1.type_name) AND (priority = 4) AND (scheduled_at <= statement_timestamp()))
                                                          Filter: (status = 'pending'::text)
                                  ->  Subquery Scan on b_2
                                        ->  Limit
                                              ->  LockRows
                                                    ->  Index Scan using queuert_job_pending_idx on queuert_job j_2
                                                          Index Cond: ((type_name = job_types_1.type_name) AND (priority = 3) AND (scheduled_at <= statement_timestamp()))
                                                          Filter: (status = 'pending'::text)
                                  ->  Subquery Scan on b_3
                                        ->  Limit
                                              ->  LockRows
                                                    ->  Index Scan using queuert_job_pending_idx on queuert_job j_3
                                                          Index Cond: ((type_name = job_types_1.type_name) AND (priority = 2) AND (scheduled_at <= statement_timestamp()))
                                                          Filter: (status = 'pending'::text)
                                  ->  Subquery Scan on b_4
                                        ->  Limit
                                              ->  LockRows
                                                    ->  Index Scan using queuert_job_pending_idx on queuert_job j_4
                                                          Index Cond: ((type_name = job_types_1.type_name) AND (priority = 1) AND (scheduled_at <= statement_timestamp()))
                                                          Filter: (status = 'pending'::text)
                                  ->  Subquery Scan on b_5
                                        ->  Limit
                                              ->  LockRows
                                                    ->  Index Scan using queuert_job_pending_idx on queuert_job j_5
                                                          Index Cond: ((type_name = job_types_1.type_name) AND (priority = 0) AND (scheduled_at <= statement_timestamp()))
                                                          Filter: (status = 'pending'::text)
                                  ->  Subquery Scan on b_6
                                        ->  Limit
                                              ->  LockRows
                                                    ->  Index Scan using queuert_job_pending_idx on queuert_job j_6
                                                          Index Cond: ((type_name = job_types_1.type_name) AND (priority = '-1'::integer) AND (scheduled_at <= statement_timestamp()))
                                                          Filter: (status = 'pending'::text)
                                  ->  Subquery Scan on b_7
                                        ->  Limit
                                              ->  LockRows
                                                    ->  Index Scan using queuert_job_pending_idx on queuert_job j_7
                                                          Index Cond: ((type_name = job_types_1.type_name) AND (priority = '-2'::integer) AND (scheduled_at <= statement_timestamp()))
                                                          Filter: (status = 'pending'::text)
                                  ->  Subquery Scan on b_8
                                        ->  Limit
                                              ->  LockRows
                                                    ->  Index Scan using queuert_job_pending_idx on queuert_job j_8
                                                          Index Cond: ((type_name = job_types_1.type_name) AND (priority = '-3'::integer) AND (scheduled_at <= statement_timestamp()))
                                                          Filter: (status = 'pending'::text)
                                  ->  Subquery Scan on b_9
                                        ->  Limit
                                              ->  LockRows
                                                    ->  Index Scan using queuert_job_pending_idx on queuert_job j_9
                                                          Index Cond: ((type_name = job_types_1.type_name) AND (priority = '-4'::integer) AND (scheduled_at <= statement_timestamp()))
                                                          Filter: (status = 'pending'::text)
                                  ->  Subquery Scan on b_10
                                        ->  Limit
                                              ->  LockRows
                                                    ->  Index Scan using queuert_job_pending_idx on queuert_job j_10
                                                          Index Cond: ((type_name = job_types_1.type_name) AND (priority = '-5'::integer) AND (scheduled_at <= statement_timestamp()))
                                                          Filter: (status = 'pending'::text)
  CTE updated
    ->  Update on queuert_job job
          InitPlan 8
            ->  Result
                  One-Time Filter: false
          ->  Result
                One-Time Filter: (NOT (InitPlan 8).col1)
                ->  Nested Loop
                      ->  CTE Scan on claimed_jobs
                      ->  Index Scan using queuert_job_pkey on queuert_job job
                            Index Cond: (id = claimed_jobs.id)
  ->  CTE Scan on updated u
  ->  Memoize
        Cache Key: u.chain_id
        Cache Mode: logical
        ->  Index Scan using queuert_job_pkey on queuert_job h
              Index Cond: (id = u.chain_id)
  SubPlan 10
    ->  Index Only Scan using queuert_job_blocker_pkey on queuert_job_blocker jb
          Index Cond: (job_id = u.id)
```

## startJobAttempts/prioritiesLimit100

1. `startJobAttemptsOfType`

```
Nested Loop
  CTE live_worker
    ->  Update on queuert_worker w
          InitPlan 1
            ->  Result
                  One-Time Filter: false
          ->  Result
                One-Time Filter: (NOT (InitPlan 1).col1)
                ->  Index Scan using queuert_worker_pkey on queuert_worker w
                      Index Cond: (id = '<uuid>'::uuid)
                      Filter: ((token = '<uuid>'::uuid) AND (lease_until > statement_timestamp()))
  CTE claim_args
    ->  Result
  CTE job_types
    ->  Nested Loop
          ->  CTE Scan on claim_args a
          ->  Function Scan on u_1
  CTE claimed_jobs
    ->  Limit
          InitPlan 5
            ->  CTE Scan on live_worker
          InitPlan 6
            ->  Aggregate
                  ->  CTE Scan on job_types
          ->  Result
                One-Time Filter: (InitPlan 5).col1
                ->  Nested Loop
                      ->  CTE Scan on job_types job_types_1
                      ->  Limit
                            ->  Append
                                  ->  Subquery Scan on b
                                        ->  Limit
                                              ->  LockRows
                                                    ->  Index Scan using queuert_job_pending_idx on queuert_job j
                                                          Index Cond: ((type_name = job_types_1.type_name) AND (priority = 5) AND (scheduled_at <= statement_timestamp()))
                                                          Filter: (status = 'pending'::text)
                                  ->  Subquery Scan on b_1
                                        ->  Limit
                                              ->  LockRows
                                                    ->  Index Scan using queuert_job_pending_idx on queuert_job j_1
                                                          Index Cond: ((type_name = job_types_1.type_name) AND (priority = 4) AND (scheduled_at <= statement_timestamp()))
                                                          Filter: (status = 'pending'::text)
                                  ->  Subquery Scan on b_2
                                        ->  Limit
                                              ->  LockRows
                                                    ->  Index Scan using queuert_job_pending_idx on queuert_job j_2
                                                          Index Cond: ((type_name = job_types_1.type_name) AND (priority = 3) AND (scheduled_at <= statement_timestamp()))
                                                          Filter: (status = 'pending'::text)
                                  ->  Subquery Scan on b_3
                                        ->  Limit
                                              ->  LockRows
                                                    ->  Index Scan using queuert_job_pending_idx on queuert_job j_3
                                                          Index Cond: ((type_name = job_types_1.type_name) AND (priority = 2) AND (scheduled_at <= statement_timestamp()))
                                                          Filter: (status = 'pending'::text)
                                  ->  Subquery Scan on b_4
                                        ->  Limit
                                              ->  LockRows
                                                    ->  Index Scan using queuert_job_pending_idx on queuert_job j_4
                                                          Index Cond: ((type_name = job_types_1.type_name) AND (priority = 1) AND (scheduled_at <= statement_timestamp()))
                                                          Filter: (status = 'pending'::text)
                                  ->  Subquery Scan on b_5
                                        ->  Limit
                                              ->  LockRows
                                                    ->  Index Scan using queuert_job_pending_idx on queuert_job j_5
                                                          Index Cond: ((type_name = job_types_1.type_name) AND (priority = 0) AND (scheduled_at <= statement_timestamp()))
                                                          Filter: (status = 'pending'::text)
                                  ->  Subquery Scan on b_6
                                        ->  Limit
                                              ->  LockRows
                                                    ->  Index Scan using queuert_job_pending_idx on queuert_job j_6
                                                          Index Cond: ((type_name = job_types_1.type_name) AND (priority = '-1'::integer) AND (scheduled_at <= statement_timestamp()))
                                                          Filter: (status = 'pending'::text)
                                  ->  Subquery Scan on b_7
                                        ->  Limit
                                              ->  LockRows
                                                    ->  Index Scan using queuert_job_pending_idx on queuert_job j_7
                                                          Index Cond: ((type_name = job_types_1.type_name) AND (priority = '-2'::integer) AND (scheduled_at <= statement_timestamp()))
                                                          Filter: (status = 'pending'::text)
                                  ->  Subquery Scan on b_8
                                        ->  Limit
                                              ->  LockRows
                                                    ->  Index Scan using queuert_job_pending_idx on queuert_job j_8
                                                          Index Cond: ((type_name = job_types_1.type_name) AND (priority = '-3'::integer) AND (scheduled_at <= statement_timestamp()))
                                                          Filter: (status = 'pending'::text)
                                  ->  Subquery Scan on b_9
                                        ->  Limit
                                              ->  LockRows
                                                    ->  Index Scan using queuert_job_pending_idx on queuert_job j_9
                                                          Index Cond: ((type_name = job_types_1.type_name) AND (priority = '-4'::integer) AND (scheduled_at <= statement_timestamp()))
                                                          Filter: (status = 'pending'::text)
                                  ->  Subquery Scan on b_10
                                        ->  Limit
                                              ->  LockRows
                                                    ->  Index Scan using queuert_job_pending_idx on queuert_job j_10
                                                          Index Cond: ((type_name = job_types_1.type_name) AND (priority = '-5'::integer) AND (scheduled_at <= statement_timestamp()))
                                                          Filter: (status = 'pending'::text)
  CTE updated
    ->  Update on queuert_job job
          InitPlan 8
            ->  Result
                  One-Time Filter: false
          ->  Result
                One-Time Filter: (NOT (InitPlan 8).col1)
                ->  Nested Loop
                      ->  CTE Scan on claimed_jobs
                      ->  Index Scan using queuert_job_pkey on queuert_job job
                            Index Cond: (id = claimed_jobs.id)
  ->  CTE Scan on updated u
  ->  Memoize
        Cache Key: u.chain_id
        Cache Mode: logical
        ->  Index Scan using queuert_job_pkey on queuert_job h
              Index Cond: (id = u.chain_id)
  SubPlan 10
    ->  Index Only Scan using queuert_job_blocker_pkey on queuert_job_blocker jb
          Index Cond: (job_id = u.id)
```

## startJobAttempts/prioritiesBatchLimit10

1. `startJobAttemptsOfType`

```
Nested Loop
  CTE live_worker
    ->  Update on queuert_worker w
          InitPlan 1
            ->  Result
                  One-Time Filter: false
          ->  Result
                One-Time Filter: (NOT (InitPlan 1).col1)
                ->  Index Scan using queuert_worker_pkey on queuert_worker w
                      Index Cond: (id = '<uuid>'::uuid)
                      Filter: ((token = '<uuid>'::uuid) AND (lease_until > statement_timestamp()))
  CTE claim_args
    ->  Result
  CTE job_types
    ->  Nested Loop
          ->  CTE Scan on claim_args a
          ->  Function Scan on u_1
  CTE claimed_jobs
    ->  Limit
          InitPlan 5
            ->  CTE Scan on live_worker
          InitPlan 6
            ->  Aggregate
                  ->  CTE Scan on job_types
          ->  Result
                One-Time Filter: (InitPlan 5).col1
                ->  Nested Loop
                      ->  CTE Scan on job_types job_types_1
                      ->  Limit
                            ->  Append
                                  ->  Subquery Scan on b
                                        ->  Limit
                                              ->  LockRows
                                                    ->  Index Scan using queuert_job_pending_idx on queuert_job j
                                                          Index Cond: ((type_name = job_types_1.type_name) AND (priority = 5) AND (scheduled_at <= statement_timestamp()))
                                                          Filter: (status = 'pending'::text)
                                  ->  Subquery Scan on b_1
                                        ->  Limit
                                              ->  LockRows
                                                    ->  Index Scan using queuert_job_pending_idx on queuert_job j_1
                                                          Index Cond: ((type_name = job_types_1.type_name) AND (priority = 4) AND (scheduled_at <= statement_timestamp()))
                                                          Filter: (status = 'pending'::text)
                                  ->  Subquery Scan on b_2
                                        ->  Limit
                                              ->  LockRows
                                                    ->  Index Scan using queuert_job_pending_idx on queuert_job j_2
                                                          Index Cond: ((type_name = job_types_1.type_name) AND (priority = 3) AND (scheduled_at <= statement_timestamp()))
                                                          Filter: (status = 'pending'::text)
                                  ->  Subquery Scan on b_3
                                        ->  Limit
                                              ->  LockRows
                                                    ->  Index Scan using queuert_job_pending_idx on queuert_job j_3
                                                          Index Cond: ((type_name = job_types_1.type_name) AND (priority = 2) AND (scheduled_at <= statement_timestamp()))
                                                          Filter: (status = 'pending'::text)
                                  ->  Subquery Scan on b_4
                                        ->  Limit
                                              ->  LockRows
                                                    ->  Index Scan using queuert_job_pending_idx on queuert_job j_4
                                                          Index Cond: ((type_name = job_types_1.type_name) AND (priority = 1) AND (scheduled_at <= statement_timestamp()))
                                                          Filter: (status = 'pending'::text)
                                  ->  Subquery Scan on b_5
                                        ->  Limit
                                              ->  LockRows
                                                    ->  Index Scan using queuert_job_pending_idx on queuert_job j_5
                                                          Index Cond: ((type_name = job_types_1.type_name) AND (priority = 0) AND (scheduled_at <= statement_timestamp()))
                                                          Filter: (status = 'pending'::text)
                                  ->  Subquery Scan on b_6
                                        ->  Limit
                                              ->  LockRows
                                                    ->  Index Scan using queuert_job_pending_idx on queuert_job j_6
                                                          Index Cond: ((type_name = job_types_1.type_name) AND (priority = '-1'::integer) AND (scheduled_at <= statement_timestamp()))
                                                          Filter: (status = 'pending'::text)
                                  ->  Subquery Scan on b_7
                                        ->  Limit
                                              ->  LockRows
                                                    ->  Index Scan using queuert_job_pending_idx on queuert_job j_7
                                                          Index Cond: ((type_name = job_types_1.type_name) AND (priority = '-2'::integer) AND (scheduled_at <= statement_timestamp()))
                                                          Filter: (status = 'pending'::text)
                                  ->  Subquery Scan on b_8
                                        ->  Limit
                                              ->  LockRows
                                                    ->  Index Scan using queuert_job_pending_idx on queuert_job j_8
                                                          Index Cond: ((type_name = job_types_1.type_name) AND (priority = '-3'::integer) AND (scheduled_at <= statement_timestamp()))
                                                          Filter: (status = 'pending'::text)
                                  ->  Subquery Scan on b_9
                                        ->  Limit
                                              ->  LockRows
                                                    ->  Index Scan using queuert_job_pending_idx on queuert_job j_9
                                                          Index Cond: ((type_name = job_types_1.type_name) AND (priority = '-4'::integer) AND (scheduled_at <= statement_timestamp()))
                                                          Filter: (status = 'pending'::text)
                                  ->  Subquery Scan on b_10
                                        ->  Limit
                                              ->  LockRows
                                                    ->  Index Scan using queuert_job_pending_idx on queuert_job j_10
                                                          Index Cond: ((type_name = job_types_1.type_name) AND (priority = '-5'::integer) AND (scheduled_at <= statement_timestamp()))
                                                          Filter: (status = 'pending'::text)
  CTE updated
    ->  Update on queuert_job job
          InitPlan 8
            ->  Result
                  One-Time Filter: false
          ->  Result
                One-Time Filter: (NOT (InitPlan 8).col1)
                ->  Nested Loop
                      ->  CTE Scan on claimed_jobs
                      ->  Index Scan using queuert_job_pkey on queuert_job job
                            Index Cond: (id = claimed_jobs.id)
  ->  CTE Scan on updated u
  ->  Memoize
        Cache Key: u.chain_id
        Cache Mode: logical
        ->  Index Scan using queuert_job_pkey on queuert_job h
              Index Cond: (id = u.chain_id)
  SubPlan 10
    ->  Index Only Scan using queuert_job_blocker_pkey on queuert_job_blocker jb
          Index Cond: (job_id = u.id)
```

## startJobAttempts/prioritiesBatch100

1. `startJobAttempts`

```
Nested Loop
  CTE live_worker
    ->  Update on queuert_worker w
          InitPlan 1
            ->  Result
                  One-Time Filter: false
          ->  Result
                One-Time Filter: (NOT (InitPlan 1).col1)
                ->  Index Scan using queuert_worker_pkey on queuert_worker w
                      Index Cond: (id = '<uuid>'::uuid)
                      Filter: ((token = '<uuid>'::uuid) AND (lease_until > statement_timestamp()))
  CTE claim_args
    ->  Result
  CTE job_types
    ->  Nested Loop
          ->  CTE Scan on claim_args a
          ->  Function Scan on u_1
  CTE pending_levels
    ->  Recursive Union
          ->  CTE Scan on job_types t
                SubPlan 5
                  ->  Limit
                        ->  Index Only Scan Backward using queuert_job_pending_idx on queuert_job j
                              Index Cond: (type_name = t.type_name)
          ->  WorkTable Scan on pending_levels l
                Filter: (priority IS NOT NULL)
  CTE batch_heads
    ->  Subquery Scan on h_1
          Filter: ((h_1."position" < (h_1.claim_limit * h_1.batch_limit)) AND ((h_1."position" % (h_1.batch_limit)::bigint) = 0))
          ->  WindowAgg
                Window: w1 AS (PARTITION BY l_1.type_name ORDER BY j_1.priority, j_1.scheduled_at ROWS UNBOUNDED PRECEDING)
                ->  Sort
                      Sort Key: l_1.type_name, j_1.priority DESC, j_1.scheduled_at
                      ->  Nested Loop
                            ->  CTE Scan on pending_levels l_1
                                  Filter: (priority IS NOT NULL)
                            ->  Limit
                                  ->  Index Only Scan using queuert_job_pending_idx on queuert_job j_1
                                        Index Cond: ((type_name = l_1.type_name) AND (priority = l_1.priority) AND (scheduled_at <= statement_timestamp()))
  CTE type_quotas
    ->  HashAggregate
          Group Key: batch_heads.type_name, batch_heads.batch_limit
          ->  Limit
                InitPlan 9
                  ->  CTE Scan on claim_args
                ->  Sort
                      Sort Key: batch_heads.priority DESC, batch_heads.scheduled_at, batch_heads.type_name
                      ->  CTE Scan on batch_heads
  CTE claimed_jobs
    ->  Limit
          InitPlan 11
            ->  CTE Scan on live_worker
          InitPlan 12
            ->  Aggregate
                  ->  CTE Scan on job_types
          ->  Result
                One-Time Filter: (InitPlan 11).col1
                ->  Nested Loop
                      ->  CTE Scan on type_quotas q
                      ->  Limit
                            ->  Append
                                  ->  Subquery Scan on b
                                        ->  Limit
                                              ->  LockRows
                                                    ->  Index Scan using queuert_job_pending_idx on queuert_job j_2
                                                          Index Cond: ((type_name = q.type_name) AND (priority = 5) AND (scheduled_at <= statement_timestamp()))
                                                          Filter: (status = 'pending'::text)
                                  ->  Subquery Scan on b_1
                                        ->  Limit
                                              ->  LockRows
                                                    ->  Index Scan using queuert_job_pending_idx on queuert_job j_3
                                                          Index Cond: ((type_name = q.type_name) AND (priority = 4) AND (scheduled_at <= statement_timestamp()))
                                                          Filter: (status = 'pending'::text)
                                  ->  Subquery Scan on b_2
                                        ->  Limit
                                              ->  LockRows
                                                    ->  Index Scan using queuert_job_pending_idx on queuert_job j_4
                                                          Index Cond: ((type_name = q.type_name) AND (priority = 3) AND (scheduled_at <= statement_timestamp()))
                                                          Filter: (status = 'pending'::text)
                                  ->  Subquery Scan on b_3
                                        ->  Limit
                                              ->  LockRows
                                                    ->  Index Scan using queuert_job_pending_idx on queuert_job j_5
                                                          Index Cond: ((type_name = q.type_name) AND (priority = 2) AND (scheduled_at <= statement_timestamp()))
                                                          Filter: (status = 'pending'::text)
                                  ->  Subquery Scan on b_4
                                        ->  Limit
                                              ->  LockRows
                                                    ->  Index Scan using queuert_job_pending_idx on queuert_job j_6
                                                          Index Cond: ((type_name = q.type_name) AND (priority = 1) AND (scheduled_at <= statement_timestamp()))
                                                          Filter: (status = 'pending'::text)
                                  ->  Subquery Scan on b_5
                                        ->  Limit
                                              ->  LockRows
                                                    ->  Index Scan using queuert_job_pending_idx on queuert_job j_7
                                                          Index Cond: ((type_name = q.type_name) AND (priority = 0) AND (scheduled_at <= statement_timestamp()))
                                                          Filter: (status = 'pending'::text)
                                  ->  Subquery Scan on b_6
                                        ->  Limit
                                              ->  LockRows
                                                    ->  Index Scan using queuert_job_pending_idx on queuert_job j_8
                                                          Index Cond: ((type_name = q.type_name) AND (priority = '-1'::integer) AND (scheduled_at <= statement_timestamp()))
                                                          Filter: (status = 'pending'::text)
                                  ->  Subquery Scan on b_7
                                        ->  Limit
                                              ->  LockRows
                                                    ->  Index Scan using queuert_job_pending_idx on queuert_job j_9
                                                          Index Cond: ((type_name = q.type_name) AND (priority = '-2'::integer) AND (scheduled_at <= statement_timestamp()))
                                                          Filter: (status = 'pending'::text)
                                  ->  Subquery Scan on b_8
                                        ->  Limit
                                              ->  LockRows
                                                    ->  Index Scan using queuert_job_pending_idx on queuert_job j_10
                                                          Index Cond: ((type_name = q.type_name) AND (priority = '-3'::integer) AND (scheduled_at <= statement_timestamp()))
                                                          Filter: (status = 'pending'::text)
                                  ->  Subquery Scan on b_9
                                        ->  Limit
                                              ->  LockRows
                                                    ->  Index Scan using queuert_job_pending_idx on queuert_job j_11
                                                          Index Cond: ((type_name = q.type_name) AND (priority = '-4'::integer) AND (scheduled_at <= statement_timestamp()))
                                                          Filter: (status = 'pending'::text)
                                  ->  Subquery Scan on b_10
                                        ->  Limit
                                              ->  LockRows
                                                    ->  Index Scan using queuert_job_pending_idx on queuert_job j_12
                                                          Index Cond: ((type_name = q.type_name) AND (priority = '-5'::integer) AND (scheduled_at <= statement_timestamp()))
                                                          Filter: (status = 'pending'::text)
  CTE claimed_types
    ->  HashAggregate
          Group Key: q_1.type_name, q_1.batch_limit, q_1.batches
          ->  Hash Right Join
                Hash Cond: (c.type_name = q_1.type_name)
                ->  CTE Scan on claimed_jobs c
                ->  Hash
                      ->  CTE Scan on type_quotas q_1
  CTE leftover_jobs
    ->  Limit
          InitPlan 15
            ->  CTE Scan on live_worker live_worker_1
          InitPlan 16
            ->  Aggregate
                  ->  CTE Scan on job_types job_types_1
          ->  Result
                One-Time Filter: (InitPlan 15).col1
                ->  Nested Loop
                      ->  GroupAggregate
                            Group Key: b_11.type_name, b_11.batch_limit
                            ->  Sort
                                  Sort Key: b_11.type_name, b_11.batch_limit
                                  ->  Subquery Scan on b_11
                                        ->  Limit
                                              InitPlan 17
                                                ->  CTE Scan on claim_args claim_args_1
                                              InitPlan 18
                                                ->  Aggregate
                                                      ->  CTE Scan on claimed_types
                                              ->  Sort
                                                    Sort Key: b_12.priority DESC, b_12.scheduled_at, b_12.type_name
                                                    ->  Hash Left Join
                                                          Hash Cond: (b_12.type_name = c_1.type_name)
                                                          Filter: ((NOT COALESCE(c_1.short, false)) AND (b_12.batch_index >= COALESCE(c_1.batches, '0'::bigint)))
                                                          ->  CTE Scan on batch_heads b_12
                                                          ->  Hash
                                                                ->  CTE Scan on claimed_types c_1
                      ->  Limit
                            ->  Append
                                  ->  Subquery Scan on b_13
                                        ->  Limit
                                              ->  LockRows
                                                    ->  Index Scan using queuert_job_pending_idx on queuert_job j_13
                                                          Index Cond: ((type_name = b_11.type_name) AND (priority = 5) AND (scheduled_at <= statement_timestamp()))
                                                          Filter: ((NOT (ANY (id = (hashed SubPlan 19).col1))) AND (status = 'pending'::text))
                                                          SubPlan 19
                                                            ->  CTE Scan on claimed_jobs
                                  ->  Subquery Scan on b_14
                                        ->  Limit
                                              ->  LockRows
                                                    ->  Index Scan using queuert_job_pending_idx on queuert_job j_14
                                                          Index Cond: ((type_name = b_11.type_name) AND (priority = 4) AND (scheduled_at <= statement_timestamp()))
                                                          Filter: ((NOT (ANY (id = (hashed SubPlan 20).col1))) AND (status = 'pending'::text))
                                                          SubPlan 20
                                                            ->  CTE Scan on claimed_jobs claimed_jobs_1
                                  ->  Subquery Scan on b_15
                                        ->  Limit
                                              ->  LockRows
                                                    ->  Index Scan using queuert_job_pending_idx on queuert_job j_15
                                                          Index Cond: ((type_name = b_11.type_name) AND (priority = 3) AND (scheduled_at <= statement_timestamp()))
                                                          Filter: ((NOT (ANY (id = (hashed SubPlan 21).col1))) AND (status = 'pending'::text))
                                                          SubPlan 21
                                                            ->  CTE Scan on claimed_jobs claimed_jobs_2
                                  ->  Subquery Scan on b_16
                                        ->  Limit
                                              ->  LockRows
                                                    ->  Index Scan using queuert_job_pending_idx on queuert_job j_16
                                                          Index Cond: ((type_name = b_11.type_name) AND (priority = 2) AND (scheduled_at <= statement_timestamp()))
                                                          Filter: ((NOT (ANY (id = (hashed SubPlan 22).col1))) AND (status = 'pending'::text))
                                                          SubPlan 22
                                                            ->  CTE Scan on claimed_jobs claimed_jobs_3
                                  ->  Subquery Scan on b_17
                                        ->  Limit
                                              ->  LockRows
                                                    ->  Index Scan using queuert_job_pending_idx on queuert_job j_17
                                                          Index Cond: ((type_name = b_11.type_name) AND (priority = 1) AND (scheduled_at <= statement_timestamp()))
                                                          Filter: ((NOT (ANY (id = (hashed SubPlan 23).col1))) AND (status = 'pending'::text))
                                                          SubPlan 23
                                                            ->  CTE Scan on claimed_jobs claimed_jobs_4
                                  ->  Subquery Scan on b_18
                                        ->  Limit
                                              ->  LockRows
                                                    ->  Index Scan using queuert_job_pending_idx on queuert_job j_18
                                                          Index Cond: ((type_name = b_11.type_name) AND (priority = 0) AND (scheduled_at <= statement_timestamp()))
                                                          Filter: ((NOT (ANY (id = (hashed SubPlan 24).col1))) AND (status = 'pending'::text))
                                                          SubPlan 24
                                                            ->  CTE Scan on claimed_jobs claimed_jobs_5
                                  ->  Subquery Scan on b_19
                                        ->  Limit
                                              ->  LockRows
                                                    ->  Index Scan using queuert_job_pending_idx on queuert_job j_19
                                                          Index Cond: ((type_name = b_11.type_name) AND (priority = '-1'::integer) AND (scheduled_at <= statement_timestamp()))
                                                          Filter: ((NOT (ANY (id = (hashed SubPlan 25).col1))) AND (status = 'pending'::text))
                                                          SubPlan 25
                                                            ->  CTE Scan on claimed_jobs claimed_jobs_6
                                  ->  Subquery Scan on b_20
                                        ->  Limit
                                              ->  LockRows
                                                    ->  Index Scan using queuert_job_pending_idx on queuert_job j_20
                                                          Index Cond: ((type_name = b_11.type_name) AND (priority = '-2'::integer) AND (scheduled_at <= statement_timestamp()))
                                                          Filter: ((NOT (ANY (id = (hashed SubPlan 26).col1))) AND (status = 'pending'::text))
                                                          SubPlan 26
                                                            ->  CTE Scan on claimed_jobs claimed_jobs_7
                                  ->  Subquery Scan on b_21
                                        ->  Limit
                                              ->  LockRows
                                                    ->  Index Scan using queuert_job_pending_idx on queuert_job j_21
                                                          Index Cond: ((type_name = b_11.type_name) AND (priority = '-3'::integer) AND (scheduled_at <= statement_timestamp()))
                                                          Filter: ((NOT (ANY (id = (hashed SubPlan 27).col1))) AND (status = 'pending'::text))
                                                          SubPlan 27
                                                            ->  CTE Scan on claimed_jobs claimed_jobs_8
                                  ->  Subquery Scan on b_22
                                        ->  Limit
                                              ->  LockRows
                                                    ->  Index Scan using queuert_job_pending_idx on queuert_job j_22
                                                          Index Cond: ((type_name = b_11.type_name) AND (priority = '-4'::integer) AND (scheduled_at <= statement_timestamp()))
                                                          Filter: ((NOT (ANY (id = (hashed SubPlan 28).col1))) AND (status = 'pending'::text))
                                                          SubPlan 28
                                                            ->  CTE Scan on claimed_jobs claimed_jobs_9
                                  ->  Subquery Scan on b_23
                                        ->  Limit
                                              ->  LockRows
                                                    ->  Index Scan using queuert_job_pending_idx on queuert_job j_23
                                                          Index Cond: ((type_name = b_11.type_name) AND (priority = '-5'::integer) AND (scheduled_at <= statement_timestamp()))
                                                          Filter: ((NOT (ANY (id = (hashed SubPlan 29).col1))) AND (status = 'pending'::text))
                                                          SubPlan 29
                                                            ->  CTE Scan on claimed_jobs claimed_jobs_10
  CTE updated
    ->  Update on queuert_job job
          InitPlan 31
            ->  Result
                  One-Time Filter: false
          ->  Result
                One-Time Filter: (NOT (InitPlan 31).col1)
                ->  Nested Loop
                      ->  Append
                            ->  CTE Scan on claimed_jobs claimed_jobs_11
                            ->  CTE Scan on leftover_jobs
                      ->  Index Scan using queuert_job_pkey on queuert_job job
                            Index Cond: (id = claimed_jobs_11.id)
  ->  CTE Scan on updated u
  ->  Memoize
        Cache Key: u.chain_id
        Cache Mode: logical
        ->  Index Scan using queuert_job_pkey on queuert_job h
              Index Cond: (id = u.chain_id)
  SubPlan 33
    ->  Index Only Scan using queuert_job_blocker_pkey on queuert_job_blocker jb
          Index Cond: (job_id = u.id)
```

## completeJobs/default

1. `completeJobs`

```
Nested Loop Left Join
  Join Filter: (dh.id = d.chain_id)
  CTE input_data
    ->  Function Scan on t
  CTE locked_heads_ids
    ->  Unique
          ->  Sort
                Sort Key: c.chain_id
                ->  Nested Loop
                      ->  HashAggregate
                            Group Key: input_data.job_id
                            ->  CTE Scan on input_data
                      ->  Index Scan using queuert_job_pkey on queuert_job c
                            Index Cond: (id = input_data.job_id)
  CTE locked_heads_levels
    ->  Recursive Union
          ->  Result
                One-Time Filter: ((InitPlan 3).col1 > 1)
                InitPlan 3
                  ->  Aggregate
                        ->  CTE Scan on locked_heads_ids
                ->  CTE Scan on locked_heads_ids i
          ->  Nested Loop
                ->  WorkTable Scan on locked_heads_levels l
                      Filter: (level < 1000)
                ->  Append
                      ->  Subquery Scan on "*SELECT* 1"
                            Filter: ("*SELECT* 1".blocked_by_chain_id <> l.chain_id)
                            ->  Index Only Scan using queuert_job_blocker_pkey on queuert_job_blocker jb
                                  Index Cond: (job_id = l.chain_id)
                      ->  Subquery Scan on "*SELECT* 2"
                            Filter: ("*SELECT* 2".blocked_by_chain_id <> l.chain_id)
                            ->  Nested Loop
                                  ->  Index Scan using queuert_chain_index_idx on queuert_job m
                                        Index Cond: (chain_id = l.chain_id)
                                  ->  Index Only Scan using queuert_job_blocker_pkey on queuert_job_blocker jb_1
                                        Index Cond: (job_id = m.id)
  CTE locked_heads
    ->  LockRows
          ->  Sort
                Sort Key: (COALESCE(l_1.level, 0)), h.id
                ->  Hash Right Join
                      Hash Cond: (l_1.head_id = h.id)
                      ->  Subquery Scan on l_1
                            ->  HashAggregate
                                  Group Key: locked_heads_levels.head_id
                                  ->  CTE Scan on locked_heads_levels
                      ->  Hash
                            ->  Nested Loop
                                  ->  HashAggregate
                                        Group Key: locked_heads_ids_1.id
                                        ->  CTE Scan on locked_heads_ids locked_heads_ids_1
                                  ->  Index Scan using queuert_job_pkey on queuert_job h
                                        Index Cond: (id = locked_heads_ids_1.id)
                                        Filter: (chain_index = 0)
  CTE done
    ->  Update on queuert_job j
          InitPlan 6
            ->  Aggregate
                  ->  CTE Scan on locked_heads
          InitPlan 7
            ->  Result
                  One-Time Filter: false
          ->  Result
                One-Time Filter: (((InitPlan 6).col1 >= 0) AND (NOT (InitPlan 7).col1))
                ->  Nested Loop
                      ->  CTE Scan on input_data d_1
                      ->  Index Scan using queuert_job_pkey on queuert_job j
                            Index Cond: (id = d_1.job_id)
                            Filter: ((status <> 'completed'::text) AND ((d_1.attempt_token IS NULL) OR ((status = 'running'::text) AND (attempt_token = d_1.attempt_token))))
  CTE head_done
    ->  Update on queuert_job h_1
          InitPlan 9
            ->  Result
                  One-Time Filter: false
          ->  Result
                One-Time Filter: (NOT (InitPlan 9).col1)
                ->  Nested Loop
                      ->  HashAggregate
                            Group Key: done.chain_id
                            ->  CTE Scan on done
                                  Filter: (chain_id <> id)
                      ->  Index Scan using queuert_job_pkey on queuert_job h_1
                            Index Cond: (id = done.chain_id)
  ->  Nested Loop Left Join
        Join Filter: (hd.id = d.chain_id)
        ->  CTE Scan on done d
        ->  CTE Scan on head_done hd
  ->  CTE Scan on done dh
```

## completeJobs/batch100

1. `completeJobs`

```
Nested Loop Left Join
  Join Filter: (dh.id = d.chain_id)
  CTE input_data
    ->  Function Scan on t
  CTE locked_heads_ids
    ->  Unique
          ->  Sort
                Sort Key: c.chain_id
                ->  Nested Loop
                      ->  HashAggregate
                            Group Key: input_data.job_id
                            ->  CTE Scan on input_data
                      ->  Index Scan using queuert_job_pkey on queuert_job c
                            Index Cond: (id = input_data.job_id)
  CTE locked_heads_levels
    ->  Recursive Union
          ->  Result
                One-Time Filter: ((InitPlan 3).col1 > 1)
                InitPlan 3
                  ->  Aggregate
                        ->  CTE Scan on locked_heads_ids
                ->  CTE Scan on locked_heads_ids i
          ->  Nested Loop
                ->  WorkTable Scan on locked_heads_levels l
                      Filter: (level < 1000)
                ->  Append
                      ->  Subquery Scan on "*SELECT* 1"
                            Filter: ("*SELECT* 1".blocked_by_chain_id <> l.chain_id)
                            ->  Index Only Scan using queuert_job_blocker_pkey on queuert_job_blocker jb
                                  Index Cond: (job_id = l.chain_id)
                      ->  Subquery Scan on "*SELECT* 2"
                            Filter: ("*SELECT* 2".blocked_by_chain_id <> l.chain_id)
                            ->  Nested Loop
                                  ->  Index Scan using queuert_chain_index_idx on queuert_job m
                                        Index Cond: (chain_id = l.chain_id)
                                  ->  Index Only Scan using queuert_job_blocker_pkey on queuert_job_blocker jb_1
                                        Index Cond: (job_id = m.id)
  CTE locked_heads
    ->  LockRows
          ->  Sort
                Sort Key: (COALESCE(l_1.level, 0)), h.id
                ->  Hash Left Join
                      Hash Cond: (h.id = l_1.head_id)
                      ->  Nested Loop
                            ->  HashAggregate
                                  Group Key: locked_heads_ids_1.id
                                  ->  CTE Scan on locked_heads_ids locked_heads_ids_1
                            ->  Index Scan using queuert_job_pkey on queuert_job h
                                  Index Cond: (id = locked_heads_ids_1.id)
                                  Filter: (chain_index = 0)
                      ->  Hash
                            ->  Subquery Scan on l_1
                                  ->  HashAggregate
                                        Group Key: locked_heads_levels.head_id
                                        ->  CTE Scan on locked_heads_levels
  CTE done
    ->  Update on queuert_job j
          InitPlan 6
            ->  Aggregate
                  ->  CTE Scan on locked_heads
          InitPlan 7
            ->  Result
                  One-Time Filter: false
          ->  Result
                One-Time Filter: (((InitPlan 6).col1 >= 0) AND (NOT (InitPlan 7).col1))
                ->  Nested Loop
                      ->  CTE Scan on input_data d_1
                      ->  Index Scan using queuert_job_pkey on queuert_job j
                            Index Cond: (id = d_1.job_id)
                            Filter: ((status <> 'completed'::text) AND ((d_1.attempt_token IS NULL) OR ((status = 'running'::text) AND (attempt_token = d_1.attempt_token))))
  CTE head_done
    ->  Update on queuert_job h_1
          InitPlan 9
            ->  Result
                  One-Time Filter: false
          ->  Result
                One-Time Filter: (NOT (InitPlan 9).col1)
                ->  Nested Loop
                      ->  HashAggregate
                            Group Key: done.chain_id
                            ->  CTE Scan on done
                                  Filter: (chain_id <> id)
                      ->  Index Scan using queuert_job_pkey on queuert_job h_1
                            Index Cond: (id = done.chain_id)
  ->  Nested Loop Left Join
        Join Filter: (hd.id = d.chain_id)
        ->  CTE Scan on done d
        ->  CTE Scan on head_done hd
  ->  CTE Scan on done dh
```

## getStartAttemptDelayMs/default

1. `getStartAttemptDelayMs`

```
Result
  One-Time Filter: (COALESCE(((InitPlan 4).col1)::double precision, (InitPlan 5).col1) IS NOT NULL)
  CTE due
    ->  Limit
          ->  Nested Loop
                ->  Function Scan on unnest t
                ->  Nested Loop
                      ->  Function Scan on unnest l
                      ->  Subquery Scan on j
                            ->  Limit
                                  ->  LockRows
                                        ->  Index Scan using queuert_job_pending_idx on queuert_job j_1
                                              Index Cond: ((type_name = t.type_name) AND (priority = l.priority) AND (scheduled_at <= statement_timestamp()))
                                              Filter: (status = 'pending'::text)
  InitPlan 2
    ->  Limit
          ->  CTE Scan on due
  InitPlan 3
    ->  Subquery Scan on upcoming
          ->  Limit
                ->  Sort
                      Sort Key: queuert_job.scheduled_at
                      ->  Nested Loop
                            ->  Function Scan on unnest t_1
                            ->  Nested Loop
                                  ->  Function Scan on unnest l_1
                                  ->  Limit
                                        ->  Index Only Scan using queuert_job_pending_idx on queuert_job
                                              Index Cond: ((type_name = t_1.type_name) AND (priority = l_1.priority) AND (scheduled_at > statement_timestamp()))
  InitPlan 4
    ->  Limit
          ->  CTE Scan on due due_1
  InitPlan 5
    ->  Subquery Scan on upcoming_1
          ->  Limit
                ->  Sort
                      Sort Key: queuert_job_1.scheduled_at
                      ->  Nested Loop
                            ->  Function Scan on unnest t_2
                            ->  Nested Loop
                                  ->  Function Scan on unnest l_2
                                  ->  Limit
                                        ->  Index Only Scan using queuert_job_pending_idx on queuert_job queuert_job_1
                                              Index Cond: ((type_name = t_2.type_name) AND (priority = l_2.priority) AND (scheduled_at > statement_timestamp()))
```

## getStartAttemptDelayMs/batch100

1. `getStartAttemptDelayMs`

```
Result
  One-Time Filter: (COALESCE(((InitPlan 4).col1)::double precision, (InitPlan 5).col1) IS NOT NULL)
  CTE due
    ->  Limit
          ->  Nested Loop
                ->  Function Scan on unnest l
                ->  Nested Loop
                      ->  Function Scan on unnest t
                      ->  Subquery Scan on j
                            ->  Limit
                                  ->  LockRows
                                        ->  Index Scan using queuert_job_pending_idx on queuert_job j_1
                                              Index Cond: ((type_name = t.type_name) AND (priority = l.priority) AND (scheduled_at <= statement_timestamp()))
                                              Filter: (status = 'pending'::text)
  InitPlan 2
    ->  Limit
          ->  CTE Scan on due
  InitPlan 3
    ->  Subquery Scan on upcoming
          ->  Limit
                ->  Sort
                      Sort Key: queuert_job.scheduled_at
                      ->  Nested Loop
                            ->  Function Scan on unnest l_1
                            ->  Nested Loop
                                  ->  Function Scan on unnest t_1
                                  ->  Limit
                                        ->  Index Only Scan using queuert_job_pending_idx on queuert_job
                                              Index Cond: ((type_name = t_1.type_name) AND (priority = l_1.priority) AND (scheduled_at > statement_timestamp()))
  InitPlan 4
    ->  Limit
          ->  CTE Scan on due due_1
  InitPlan 5
    ->  Subquery Scan on upcoming_1
          ->  Limit
                ->  Sort
                      Sort Key: queuert_job_1.scheduled_at
                      ->  Nested Loop
                            ->  Function Scan on unnest l_2
                            ->  Nested Loop
                                  ->  Function Scan on unnest t_2
                                  ->  Limit
                                        ->  Index Only Scan using queuert_job_pending_idx on queuert_job queuert_job_1
                                              Index Cond: ((type_name = t_2.type_name) AND (priority = l_2.priority) AND (scheduled_at > statement_timestamp()))
```

## rescheduleJobs/default

1. `rescheduleJobs`

```
Nested Loop Left Join
  Join Filter: (hd.id = u.chain_id)
  CTE input_data
    ->  Function Scan on t
  CTE locked_heads_ids
    ->  Unique
          ->  Sort
                Sort Key: c.chain_id
                ->  Nested Loop
                      ->  HashAggregate
                            Group Key: input_data.job_id
                            ->  CTE Scan on input_data
                      ->  Index Scan using queuert_job_pkey on queuert_job c
                            Index Cond: (id = input_data.job_id)
  CTE locked_heads_levels
    ->  Recursive Union
          ->  Result
                One-Time Filter: ((InitPlan 3).col1 > 1)
                InitPlan 3
                  ->  Aggregate
                        ->  CTE Scan on locked_heads_ids
                ->  CTE Scan on locked_heads_ids i
          ->  Nested Loop
                ->  WorkTable Scan on locked_heads_levels l
                      Filter: (level < 1000)
                ->  Append
                      ->  Subquery Scan on "*SELECT* 1"
                            Filter: ("*SELECT* 1".blocked_by_chain_id <> l.chain_id)
                            ->  Index Only Scan using queuert_job_blocker_pkey on queuert_job_blocker jb
                                  Index Cond: (job_id = l.chain_id)
                      ->  Subquery Scan on "*SELECT* 2"
                            Filter: ("*SELECT* 2".blocked_by_chain_id <> l.chain_id)
                            ->  Nested Loop
                                  ->  Index Scan using queuert_chain_index_idx on queuert_job m
                                        Index Cond: (chain_id = l.chain_id)
                                  ->  Index Only Scan using queuert_job_blocker_pkey on queuert_job_blocker jb_1
                                        Index Cond: (job_id = m.id)
  CTE locked_heads
    ->  LockRows
          ->  Sort
                Sort Key: (COALESCE(l_1.level, 0)), h_1.id
                ->  Hash Right Join
                      Hash Cond: (l_1.head_id = h_1.id)
                      ->  Subquery Scan on l_1
                            ->  HashAggregate
                                  Group Key: locked_heads_levels.head_id
                                  ->  CTE Scan on locked_heads_levels
                      ->  Hash
                            ->  Nested Loop
                                  ->  HashAggregate
                                        Group Key: locked_heads_ids_1.id
                                        ->  CTE Scan on locked_heads_ids locked_heads_ids_1
                                  ->  Index Scan using queuert_job_pkey on queuert_job h_1
                                        Index Cond: (id = locked_heads_ids_1.id)
                                        Filter: (chain_index = 0)
  CTE updated
    ->  Update on queuert_job j
          InitPlan 6
            ->  Aggregate
                  ->  CTE Scan on locked_heads
          InitPlan 7
            ->  Result
                  One-Time Filter: false
          ->  Result
                One-Time Filter: (((InitPlan 6).col1 >= 0) AND (NOT (InitPlan 7).col1))
                ->  Nested Loop
                      ->  CTE Scan on input_data d
                      ->  Index Scan using queuert_job_pkey on queuert_job j
                            Index Cond: (id = d.job_id)
                            Filter: ((status <> 'completed'::text) AND ((d.attempt_token IS NULL) OR ((status = 'running'::text) AND (attempt_token = d.attempt_token))))
  CTE head_due
    ->  Update on queuert_job h_2
          InitPlan 9
            ->  Result
                  One-Time Filter: false
          ->  Result
                One-Time Filter: (NOT (InitPlan 9).col1)
                ->  Nested Loop
                      ->  CTE Scan on updated u_1
                            Filter: ((id <> chain_id) AND (consecutive_failures = 0))
                      ->  Index Scan using queuert_job_pkey on queuert_job h_2
                            Index Cond: (id = u_1.chain_id)
  ->  Nested Loop
        Join Filter: (u.chain_id = h.id)
        ->  CTE Scan on updated u
        ->  CTE Scan on locked_heads h
  ->  CTE Scan on head_due hd
```

## rescheduleJobs/batch100

1. `rescheduleJobs`

```
Nested Loop Left Join
  Join Filter: (hd.id = u.chain_id)
  CTE input_data
    ->  Function Scan on t
  CTE locked_heads_ids
    ->  Unique
          ->  Sort
                Sort Key: c.chain_id
                ->  Nested Loop
                      ->  HashAggregate
                            Group Key: input_data.job_id
                            ->  CTE Scan on input_data
                      ->  Index Scan using queuert_job_pkey on queuert_job c
                            Index Cond: (id = input_data.job_id)
  CTE locked_heads_levels
    ->  Recursive Union
          ->  Result
                One-Time Filter: ((InitPlan 3).col1 > 1)
                InitPlan 3
                  ->  Aggregate
                        ->  CTE Scan on locked_heads_ids
                ->  CTE Scan on locked_heads_ids i
          ->  Nested Loop
                ->  WorkTable Scan on locked_heads_levels l
                      Filter: (level < 1000)
                ->  Append
                      ->  Subquery Scan on "*SELECT* 1"
                            Filter: ("*SELECT* 1".blocked_by_chain_id <> l.chain_id)
                            ->  Index Only Scan using queuert_job_blocker_pkey on queuert_job_blocker jb
                                  Index Cond: (job_id = l.chain_id)
                      ->  Subquery Scan on "*SELECT* 2"
                            Filter: ("*SELECT* 2".blocked_by_chain_id <> l.chain_id)
                            ->  Nested Loop
                                  ->  Index Scan using queuert_chain_index_idx on queuert_job m
                                        Index Cond: (chain_id = l.chain_id)
                                  ->  Index Only Scan using queuert_job_blocker_pkey on queuert_job_blocker jb_1
                                        Index Cond: (job_id = m.id)
  CTE locked_heads
    ->  LockRows
          ->  Sort
                Sort Key: (COALESCE(l_1.level, 0)), h_1.id
                ->  Hash Left Join
                      Hash Cond: (h_1.id = l_1.head_id)
                      ->  Nested Loop
                            ->  HashAggregate
                                  Group Key: locked_heads_ids_1.id
                                  ->  CTE Scan on locked_heads_ids locked_heads_ids_1
                            ->  Index Scan using queuert_job_pkey on queuert_job h_1
                                  Index Cond: (id = locked_heads_ids_1.id)
                                  Filter: (chain_index = 0)
                      ->  Hash
                            ->  Subquery Scan on l_1
                                  ->  HashAggregate
                                        Group Key: locked_heads_levels.head_id
                                        ->  CTE Scan on locked_heads_levels
  CTE updated
    ->  Update on queuert_job j
          InitPlan 6
            ->  Aggregate
                  ->  CTE Scan on locked_heads
          InitPlan 7
            ->  Result
                  One-Time Filter: false
          ->  Result
                One-Time Filter: (((InitPlan 6).col1 >= 0) AND (NOT (InitPlan 7).col1))
                ->  Nested Loop
                      ->  CTE Scan on input_data d
                      ->  Index Scan using queuert_job_pkey on queuert_job j
                            Index Cond: (id = d.job_id)
                            Filter: ((status <> 'completed'::text) AND ((d.attempt_token IS NULL) OR ((status = 'running'::text) AND (attempt_token = d.attempt_token))))
  CTE head_due
    ->  Update on queuert_job h_2
          InitPlan 9
            ->  Result
                  One-Time Filter: false
          ->  Result
                One-Time Filter: (NOT (InitPlan 9).col1)
                ->  Nested Loop
                      ->  CTE Scan on updated u_1
                            Filter: ((id <> chain_id) AND (consecutive_failures = 0))
                      ->  Index Scan using queuert_job_pkey on queuert_job h_2
                            Index Cond: (id = u_1.chain_id)
  ->  Hash Join
        Hash Cond: (h.id = u.chain_id)
        ->  CTE Scan on locked_heads h
        ->  Hash
              ->  CTE Scan on updated u
  ->  CTE Scan on head_due hd
```

## setChainPriorities/default

1. `setChainPriorities`

```
Nested Loop Left Join
  CTE updated
    ->  Update on queuert_job j
          InitPlan 1
            ->  Result
                  One-Time Filter: false
          ->  Result
                One-Time Filter: (NOT (InitPlan 1).col1)
                ->  Nested Loop
                      ->  Function Scan on t
                      ->  Bitmap Heap Scan on queuert_job j
                            Recheck Cond: ((id = t.chain_id) OR ((chain_id = t.chain_id) AND (chain_index > 0)))
                            Filter: (((id = t.chain_id) AND (chain_index = 0)) OR ((chain_id = t.chain_id) AND (chain_index > 0)))
                            ->  BitmapOr
                                  ->  Bitmap Index Scan on queuert_job_pkey
                                        Index Cond: (id = t.chain_id)
                                  ->  Bitmap Index Scan on queuert_chain_index_idx
                                        Index Cond: ((chain_id = t.chain_id) AND (chain_index > 0))
  ->  CTE Scan on updated head_job
        Filter: (chain_index = 0)
  ->  Subquery Scan on tail_job
        ->  Limit
              ->  Sort
                    Sort Key: u.chain_index DESC
                    ->  CTE Scan on updated u
                          Filter: ((chain_index > 0) AND (chain_id = head_job.id))
```

## setChainPriorities/batch100

1. `setChainPriorities`

```
Nested Loop Left Join
  CTE updated
    ->  Update on queuert_job j
          InitPlan 1
            ->  Result
                  One-Time Filter: false
          ->  Result
                One-Time Filter: (NOT (InitPlan 1).col1)
                ->  Nested Loop
                      ->  Function Scan on t
                      ->  Bitmap Heap Scan on queuert_job j
                            Recheck Cond: ((id = t.chain_id) OR ((chain_id = t.chain_id) AND (chain_index > 0)))
                            Filter: (((id = t.chain_id) AND (chain_index = 0)) OR ((chain_id = t.chain_id) AND (chain_index > 0)))
                            ->  BitmapOr
                                  ->  Bitmap Index Scan on queuert_job_pkey
                                        Index Cond: (id = t.chain_id)
                                  ->  Bitmap Index Scan on queuert_chain_index_idx
                                        Index Cond: ((chain_id = t.chain_id) AND (chain_index > 0))
  ->  CTE Scan on updated head_job
        Filter: (chain_index = 0)
  ->  Subquery Scan on tail_job
        ->  Limit
              ->  Sort
                    Sort Key: u.chain_index DESC
                    ->  CTE Scan on updated u
                          Filter: ((chain_index > 0) AND (chain_id = head_job.id))
```

## deleteChains/default

1. `deleteChainsLockIdentityKeys`

```
Insert on queuert_identity_key
  Conflict Resolution: UPDATE
  Conflict Arbiter Indexes: queuert_identity_key_pkey
  ->  Unique
        InitPlan 1
          ->  Result
                One-Time Filter: false
        ->  Sort
              Sort Key: ((queuert_job.chain_identity_key)::text) COLLATE "C"
              ->  Result
                    One-Time Filter: (NOT (InitPlan 1).col1)
                    ->  Index Scan using queuert_job_pkey on queuert_job
                          Index Cond: (id = ANY ('{<uuid>}'::uuid[]))
                          Filter: ((chain_identity_key IS NOT NULL) AND (chain_index = 0))
```

2. `deleteChainsLock`

```
Result
  One-Time Filter: ((InitPlan 6).col1 > 0)
  CTE head_job_ids
    ->  HashAggregate
          Group Key: unnest('{<uuid>}'::uuid[])
          ->  ProjectSet
                ->  Result
  CTE head_job_levels
    ->  Recursive Union
          ->  Result
                One-Time Filter: ((InitPlan 2).col1 > 1)
                InitPlan 2
                  ->  Aggregate
                        ->  CTE Scan on head_job_ids
                ->  CTE Scan on head_job_ids i
          ->  Nested Loop
                ->  WorkTable Scan on head_job_levels l
                      Filter: (level < 1000)
                ->  Append
                      ->  Subquery Scan on "*SELECT* 1"
                            Filter: ("*SELECT* 1".blocked_by_chain_id <> l.chain_id)
                            ->  Index Only Scan using queuert_job_blocker_pkey on queuert_job_blocker jb
                                  Index Cond: (job_id = l.chain_id)
                      ->  Subquery Scan on "*SELECT* 2"
                            Filter: ("*SELECT* 2".blocked_by_chain_id <> l.chain_id)
                            ->  Nested Loop
                                  ->  Index Scan using queuert_chain_index_idx on queuert_job m
                                        Index Cond: (chain_id = l.chain_id)
                                  ->  Index Only Scan using queuert_job_blocker_pkey on queuert_job_blocker jb_1
                                        Index Cond: (job_id = m.id)
  CTE head_job
    ->  LockRows
          InitPlan 4
            ->  Result
                  One-Time Filter: false
          ->  Sort
                Sort Key: (COALESCE(l_1.level, 0)), h.id
                ->  Result
                      One-Time Filter: (NOT (InitPlan 4).col1)
                      ->  Hash Right Join
                            Hash Cond: (l_1.head_id = h.id)
                            ->  Subquery Scan on l_1
                                  ->  HashAggregate
                                        Group Key: head_job_levels.head_id
                                        ->  CTE Scan on head_job_levels
                            ->  Hash
                                  ->  Nested Loop
                                        ->  HashAggregate
                                              Group Key: head_job_ids_1.id
                                              ->  CTE Scan on head_job_ids head_job_ids_1
                                        ->  Index Scan using queuert_job_pkey on queuert_job h
                                              Index Cond: (id = head_job_ids_1.id)
                                              Filter: (chain_index = 0)
  InitPlan 6
    ->  Aggregate
          ->  CTE Scan on head_job head_job_1
  ->  Nested Loop Left Join
        ->  CTE Scan on head_job
        ->  Subquery Scan on tail_job
              ->  LockRows
                    InitPlan 7
                      ->  Limit
                            ->  Index Scan Backward using queuert_chain_index_idx on queuert_job x
                                  Index Cond: (chain_id = head_job.id)
                    ->  Index Scan using queuert_job_pkey on queuert_job
                          Index Cond: (id = COALESCE(head_job.chain_tail_id, (InitPlan 7).col1))
                          Filter: (chain_index > 0)
```

3. `deleteChains`

```
Result
  CTE _members
    ->  Bitmap Heap Scan on queuert_job
          Recheck Cond: ((id = ANY ('{<uuid>}'::uuid[])) OR ((chain_id = ANY ('{<uuid>}'::uuid[])) AND (chain_index > 0)))
          Filter: (((id = ANY ('{<uuid>}'::uuid[])) AND (chain_index = 0)) OR ((chain_id = ANY ('{<uuid>}'::uuid[])) AND (chain_index > 0)))
          ->  BitmapOr
                ->  Bitmap Index Scan on queuert_job_pkey
                      Index Cond: (id = ANY ('{<uuid>}'::uuid[]))
                ->  Bitmap Index Scan on queuert_chain_index_idx
                      Index Cond: ((chain_id = ANY ('{<uuid>}'::uuid[])) AND (chain_index > 0))
  CTE _referenced
    ->  Unique
          ->  Sort
                Sort Key: jb.blocked_by_chain_id
                ->  Bitmap Heap Scan on queuert_job_blocker jb
                      Recheck Cond: (blocked_by_chain_id = ANY ('{<uuid>}'::uuid[]))
                      Filter: (NOT (ANY (job_id = (hashed SubPlan 2).col1)))
                      ->  Bitmap Index Scan on queuert_job_blocker_chain_idx
                            Index Cond: (blocked_by_chain_id = ANY ('{<uuid>}'::uuid[]))
                      SubPlan 2
                        ->  CTE Scan on _members
  CTE _deleted_blockers
    ->  Delete on queuert_job_blocker
          InitPlan 4
            ->  CTE Scan on _referenced
          InitPlan 5
            ->  Result
                  One-Time Filter: false
          ->  Result
                One-Time Filter: ((NOT (InitPlan 4).col1) AND (NOT (InitPlan 5).col1))
                ->  Nested Loop
                      ->  HashAggregate
                            Group Key: _members_1.id
                            ->  CTE Scan on _members _members_1
                      ->  Bitmap Heap Scan on queuert_job_blocker
                            Recheck Cond: (job_id = _members_1.id)
                            ->  Bitmap Index Scan on queuert_job_blocker_pkey
                                  Index Cond: (job_id = _members_1.id)
  CTE _deleted_jobs
    ->  Delete on queuert_job queuert_job_1
          InitPlan 7
            ->  CTE Scan on _referenced _referenced_1
          InitPlan 8
            ->  Result
                  One-Time Filter: false
          ->  Result
                One-Time Filter: ((NOT (InitPlan 7).col1) AND (NOT (InitPlan 8).col1))
                ->  Nested Loop
                      ->  HashAggregate
                            Group Key: _members_2.id
                            ->  CTE Scan on _members _members_2
                      ->  Index Scan using queuert_job_pkey on queuert_job queuert_job_1
                            Index Cond: (id = _members_2.id)
  CTE _deleted_identity_keys
    ->  Delete on queuert_identity_key ik
          InitPlan 10
            ->  CTE Scan on _referenced _referenced_2
          InitPlan 11
            ->  Result
                  One-Time Filter: false
          ->  Result
                One-Time Filter: ((NOT (InitPlan 10).col1) AND (NOT (InitPlan 11).col1))
                ->  Nested Loop Anti Join
                      ->  Seq Scan on queuert_identity_key ik
                            Filter: (key = ANY ('{}'::text[]))
                      ->  Bitmap Heap Scan on queuert_job h
                            Recheck Cond: ((chain_identity_key = ik.key) AND (chain_index = 0))
                            Filter: (id <> ALL ('{<uuid>}'::uuid[]))
                            ->  Bitmap Index Scan on queuert_chain_identity_idx
                                  Index Cond: (chain_identity_key = ik.key)
  InitPlan 13
    ->  Aggregate
          ->  CTE Scan on _referenced _referenced_3
  InitPlan 14
    ->  Aggregate
          ->  CTE Scan on _deleted_jobs
```

## deleteChains/multiJob

1. `deleteChainsLockIdentityKeys`

```
Insert on queuert_identity_key
  Conflict Resolution: UPDATE
  Conflict Arbiter Indexes: queuert_identity_key_pkey
  ->  Unique
        InitPlan 1
          ->  Result
                One-Time Filter: false
        ->  Sort
              Sort Key: ((queuert_job.chain_identity_key)::text) COLLATE "C"
              ->  Result
                    One-Time Filter: (NOT (InitPlan 1).col1)
                    ->  Index Scan using queuert_job_pkey on queuert_job
                          Index Cond: (id = ANY ('{<uuid>}'::uuid[]))
                          Filter: ((chain_identity_key IS NOT NULL) AND (chain_index = 0))
```

2. `deleteChainsLock`

```
Result
  One-Time Filter: ((InitPlan 6).col1 > 0)
  CTE head_job_ids
    ->  HashAggregate
          Group Key: unnest('{<uuid>}'::uuid[])
          ->  ProjectSet
                ->  Result
  CTE head_job_levels
    ->  Recursive Union
          ->  Result
                One-Time Filter: ((InitPlan 2).col1 > 1)
                InitPlan 2
                  ->  Aggregate
                        ->  CTE Scan on head_job_ids
                ->  CTE Scan on head_job_ids i
          ->  Nested Loop
                ->  WorkTable Scan on head_job_levels l
                      Filter: (level < 1000)
                ->  Append
                      ->  Subquery Scan on "*SELECT* 1"
                            Filter: ("*SELECT* 1".blocked_by_chain_id <> l.chain_id)
                            ->  Index Only Scan using queuert_job_blocker_pkey on queuert_job_blocker jb
                                  Index Cond: (job_id = l.chain_id)
                      ->  Subquery Scan on "*SELECT* 2"
                            Filter: ("*SELECT* 2".blocked_by_chain_id <> l.chain_id)
                            ->  Nested Loop
                                  ->  Index Scan using queuert_chain_index_idx on queuert_job m
                                        Index Cond: (chain_id = l.chain_id)
                                  ->  Index Only Scan using queuert_job_blocker_pkey on queuert_job_blocker jb_1
                                        Index Cond: (job_id = m.id)
  CTE head_job
    ->  LockRows
          InitPlan 4
            ->  Result
                  One-Time Filter: false
          ->  Sort
                Sort Key: (COALESCE(l_1.level, 0)), h.id
                ->  Result
                      One-Time Filter: (NOT (InitPlan 4).col1)
                      ->  Hash Right Join
                            Hash Cond: (l_1.head_id = h.id)
                            ->  Subquery Scan on l_1
                                  ->  HashAggregate
                                        Group Key: head_job_levels.head_id
                                        ->  CTE Scan on head_job_levels
                            ->  Hash
                                  ->  Nested Loop
                                        ->  HashAggregate
                                              Group Key: head_job_ids_1.id
                                              ->  CTE Scan on head_job_ids head_job_ids_1
                                        ->  Index Scan using queuert_job_pkey on queuert_job h
                                              Index Cond: (id = head_job_ids_1.id)
                                              Filter: (chain_index = 0)
  InitPlan 6
    ->  Aggregate
          ->  CTE Scan on head_job head_job_1
  ->  Nested Loop Left Join
        ->  CTE Scan on head_job
        ->  Subquery Scan on tail_job
              ->  LockRows
                    InitPlan 7
                      ->  Limit
                            ->  Index Scan Backward using queuert_chain_index_idx on queuert_job x
                                  Index Cond: (chain_id = head_job.id)
                    ->  Index Scan using queuert_job_pkey on queuert_job
                          Index Cond: (id = COALESCE(head_job.chain_tail_id, (InitPlan 7).col1))
                          Filter: (chain_index > 0)
```

3. `deleteChains`

```
Result
  CTE _members
    ->  Bitmap Heap Scan on queuert_job
          Recheck Cond: ((id = ANY ('{<uuid>}'::uuid[])) OR ((chain_id = ANY ('{<uuid>}'::uuid[])) AND (chain_index > 0)))
          Filter: (((id = ANY ('{<uuid>}'::uuid[])) AND (chain_index = 0)) OR ((chain_id = ANY ('{<uuid>}'::uuid[])) AND (chain_index > 0)))
          ->  BitmapOr
                ->  Bitmap Index Scan on queuert_job_pkey
                      Index Cond: (id = ANY ('{<uuid>}'::uuid[]))
                ->  Bitmap Index Scan on queuert_chain_index_idx
                      Index Cond: ((chain_id = ANY ('{<uuid>}'::uuid[])) AND (chain_index > 0))
  CTE _referenced
    ->  Unique
          ->  Sort
                Sort Key: jb.blocked_by_chain_id
                ->  Bitmap Heap Scan on queuert_job_blocker jb
                      Recheck Cond: (blocked_by_chain_id = ANY ('{<uuid>}'::uuid[]))
                      Filter: (NOT (ANY (job_id = (hashed SubPlan 2).col1)))
                      ->  Bitmap Index Scan on queuert_job_blocker_chain_idx
                            Index Cond: (blocked_by_chain_id = ANY ('{<uuid>}'::uuid[]))
                      SubPlan 2
                        ->  CTE Scan on _members
  CTE _deleted_blockers
    ->  Delete on queuert_job_blocker
          InitPlan 4
            ->  CTE Scan on _referenced
          InitPlan 5
            ->  Result
                  One-Time Filter: false
          ->  Result
                One-Time Filter: ((NOT (InitPlan 4).col1) AND (NOT (InitPlan 5).col1))
                ->  Nested Loop
                      ->  HashAggregate
                            Group Key: _members_1.id
                            ->  CTE Scan on _members _members_1
                      ->  Bitmap Heap Scan on queuert_job_blocker
                            Recheck Cond: (job_id = _members_1.id)
                            ->  Bitmap Index Scan on queuert_job_blocker_pkey
                                  Index Cond: (job_id = _members_1.id)
  CTE _deleted_jobs
    ->  Delete on queuert_job queuert_job_1
          InitPlan 7
            ->  CTE Scan on _referenced _referenced_1
          InitPlan 8
            ->  Result
                  One-Time Filter: false
          ->  Result
                One-Time Filter: ((NOT (InitPlan 7).col1) AND (NOT (InitPlan 8).col1))
                ->  Nested Loop
                      ->  HashAggregate
                            Group Key: _members_2.id
                            ->  CTE Scan on _members _members_2
                      ->  Index Scan using queuert_job_pkey on queuert_job queuert_job_1
                            Index Cond: (id = _members_2.id)
  CTE _deleted_identity_keys
    ->  Delete on queuert_identity_key ik
          InitPlan 10
            ->  CTE Scan on _referenced _referenced_2
          InitPlan 11
            ->  Result
                  One-Time Filter: false
          ->  Result
                One-Time Filter: ((NOT (InitPlan 10).col1) AND (NOT (InitPlan 11).col1))
                ->  Nested Loop Anti Join
                      ->  Seq Scan on queuert_identity_key ik
                            Filter: (key = ANY ('{}'::text[]))
                      ->  Bitmap Heap Scan on queuert_job h
                            Recheck Cond: ((chain_identity_key = ik.key) AND (chain_index = 0))
                            Filter: (id <> ALL ('{<uuid>}'::uuid[]))
                            ->  Bitmap Index Scan on queuert_chain_identity_idx
                                  Index Cond: (chain_identity_key = ik.key)
  InitPlan 13
    ->  Aggregate
          ->  CTE Scan on _referenced _referenced_3
  InitPlan 14
    ->  Aggregate
          ->  CTE Scan on _deleted_jobs
```

## deleteChains/identityKey

1. `deleteChainsLockIdentityKeys`

```
Insert on queuert_identity_key
  Conflict Resolution: UPDATE
  Conflict Arbiter Indexes: queuert_identity_key_pkey
  ->  Unique
        InitPlan 1
          ->  Result
                One-Time Filter: false
        ->  Sort
              Sort Key: ((queuert_job.chain_identity_key)::text) COLLATE "C"
              ->  Result
                    One-Time Filter: (NOT (InitPlan 1).col1)
                    ->  Index Scan using queuert_job_pkey on queuert_job
                          Index Cond: (id = ANY ('{<uuid>}'::uuid[]))
                          Filter: ((chain_identity_key IS NOT NULL) AND (chain_index = 0))
```

2. `deleteChainsLock`

```
Result
  One-Time Filter: ((InitPlan 6).col1 > 0)
  CTE head_job_ids
    ->  HashAggregate
          Group Key: unnest('{<uuid>}'::uuid[])
          ->  ProjectSet
                ->  Result
  CTE head_job_levels
    ->  Recursive Union
          ->  Result
                One-Time Filter: ((InitPlan 2).col1 > 1)
                InitPlan 2
                  ->  Aggregate
                        ->  CTE Scan on head_job_ids
                ->  CTE Scan on head_job_ids i
          ->  Nested Loop
                ->  WorkTable Scan on head_job_levels l
                      Filter: (level < 1000)
                ->  Append
                      ->  Subquery Scan on "*SELECT* 1"
                            Filter: ("*SELECT* 1".blocked_by_chain_id <> l.chain_id)
                            ->  Index Only Scan using queuert_job_blocker_pkey on queuert_job_blocker jb
                                  Index Cond: (job_id = l.chain_id)
                      ->  Subquery Scan on "*SELECT* 2"
                            Filter: ("*SELECT* 2".blocked_by_chain_id <> l.chain_id)
                            ->  Nested Loop
                                  ->  Index Scan using queuert_chain_index_idx on queuert_job m
                                        Index Cond: (chain_id = l.chain_id)
                                  ->  Index Only Scan using queuert_job_blocker_pkey on queuert_job_blocker jb_1
                                        Index Cond: (job_id = m.id)
  CTE head_job
    ->  LockRows
          InitPlan 4
            ->  Result
                  One-Time Filter: false
          ->  Sort
                Sort Key: (COALESCE(l_1.level, 0)), h.id
                ->  Result
                      One-Time Filter: (NOT (InitPlan 4).col1)
                      ->  Hash Right Join
                            Hash Cond: (l_1.head_id = h.id)
                            ->  Subquery Scan on l_1
                                  ->  HashAggregate
                                        Group Key: head_job_levels.head_id
                                        ->  CTE Scan on head_job_levels
                            ->  Hash
                                  ->  Nested Loop
                                        ->  HashAggregate
                                              Group Key: head_job_ids_1.id
                                              ->  CTE Scan on head_job_ids head_job_ids_1
                                        ->  Index Scan using queuert_job_pkey on queuert_job h
                                              Index Cond: (id = head_job_ids_1.id)
                                              Filter: (chain_index = 0)
  InitPlan 6
    ->  Aggregate
          ->  CTE Scan on head_job head_job_1
  ->  Nested Loop Left Join
        ->  CTE Scan on head_job
        ->  Subquery Scan on tail_job
              ->  LockRows
                    InitPlan 7
                      ->  Limit
                            ->  Index Scan Backward using queuert_chain_index_idx on queuert_job x
                                  Index Cond: (chain_id = head_job.id)
                    ->  Index Scan using queuert_job_pkey on queuert_job
                          Index Cond: (id = COALESCE(head_job.chain_tail_id, (InitPlan 7).col1))
                          Filter: (chain_index > 0)
```

3. `deleteChains`

```
Result
  CTE _members
    ->  Bitmap Heap Scan on queuert_job
          Recheck Cond: ((id = ANY ('{<uuid>}'::uuid[])) OR ((chain_id = ANY ('{<uuid>}'::uuid[])) AND (chain_index > 0)))
          Filter: (((id = ANY ('{<uuid>}'::uuid[])) AND (chain_index = 0)) OR ((chain_id = ANY ('{<uuid>}'::uuid[])) AND (chain_index > 0)))
          ->  BitmapOr
                ->  Bitmap Index Scan on queuert_job_pkey
                      Index Cond: (id = ANY ('{<uuid>}'::uuid[]))
                ->  Bitmap Index Scan on queuert_chain_index_idx
                      Index Cond: ((chain_id = ANY ('{<uuid>}'::uuid[])) AND (chain_index > 0))
  CTE _referenced
    ->  Unique
          ->  Sort
                Sort Key: jb.blocked_by_chain_id
                ->  Bitmap Heap Scan on queuert_job_blocker jb
                      Recheck Cond: (blocked_by_chain_id = ANY ('{<uuid>}'::uuid[]))
                      Filter: (NOT (ANY (job_id = (hashed SubPlan 2).col1)))
                      ->  Bitmap Index Scan on queuert_job_blocker_chain_idx
                            Index Cond: (blocked_by_chain_id = ANY ('{<uuid>}'::uuid[]))
                      SubPlan 2
                        ->  CTE Scan on _members
  CTE _deleted_blockers
    ->  Delete on queuert_job_blocker
          InitPlan 4
            ->  CTE Scan on _referenced
          InitPlan 5
            ->  Result
                  One-Time Filter: false
          ->  Result
                One-Time Filter: ((NOT (InitPlan 4).col1) AND (NOT (InitPlan 5).col1))
                ->  Nested Loop
                      ->  HashAggregate
                            Group Key: _members_1.id
                            ->  CTE Scan on _members _members_1
                      ->  Bitmap Heap Scan on queuert_job_blocker
                            Recheck Cond: (job_id = _members_1.id)
                            ->  Bitmap Index Scan on queuert_job_blocker_pkey
                                  Index Cond: (job_id = _members_1.id)
  CTE _deleted_jobs
    ->  Delete on queuert_job queuert_job_1
          InitPlan 7
            ->  CTE Scan on _referenced _referenced_1
          InitPlan 8
            ->  Result
                  One-Time Filter: false
          ->  Result
                One-Time Filter: ((NOT (InitPlan 7).col1) AND (NOT (InitPlan 8).col1))
                ->  Nested Loop
                      ->  HashAggregate
                            Group Key: _members_2.id
                            ->  CTE Scan on _members _members_2
                      ->  Index Scan using queuert_job_pkey on queuert_job queuert_job_1
                            Index Cond: (id = _members_2.id)
  CTE _deleted_identity_keys
    ->  Delete on queuert_identity_key ik
          InitPlan 10
            ->  CTE Scan on _referenced _referenced_2
          InitPlan 11
            ->  Result
                  One-Time Filter: false
          ->  Result
                One-Time Filter: ((NOT (InitPlan 10).col1) AND (NOT (InitPlan 11).col1))
                ->  Nested Loop Anti Join
                      ->  Seq Scan on queuert_identity_key ik
                            Filter: (key = ANY ('{idx-delete-dedup-key}'::text[]))
                      ->  Bitmap Heap Scan on queuert_job h
                            Recheck Cond: ((chain_identity_key = ik.key) AND (chain_index = 0))
                            Filter: (id <> ALL ('{<uuid>}'::uuid[]))
                            ->  Bitmap Index Scan on queuert_chain_identity_idx
                                  Index Cond: (chain_identity_key = ik.key)
  InitPlan 13
    ->  Aggregate
          ->  CTE Scan on _referenced _referenced_3
  InitPlan 14
    ->  Aggregate
          ->  CTE Scan on _deleted_jobs
```

## deleteChains/batch100

1. `deleteChainsLockIdentityKeys`

```
Insert on queuert_identity_key
  Conflict Resolution: UPDATE
  Conflict Arbiter Indexes: queuert_identity_key_pkey
  ->  Unique
        InitPlan 1
          ->  Result
                One-Time Filter: false
        ->  Sort
              Sort Key: ((queuert_job.chain_identity_key)::text) COLLATE "C"
              ->  Result
                    One-Time Filter: (NOT (InitPlan 1).col1)
                    ->  Bitmap Heap Scan on queuert_job
                          Recheck Cond: ((chain_identity_key IS NOT NULL) AND (chain_index = 0) AND (id = ANY ('{<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>}'::uuid[])))
                          ->  BitmapAnd
                                ->  Bitmap Index Scan on queuert_chain_identity_idx
                                ->  Bitmap Index Scan on queuert_job_pkey
                                      Index Cond: (id = ANY ('{<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>}'::uuid[]))
```

2. `deleteChainsLock`

```
Result
  One-Time Filter: ((InitPlan 6).col1 > 0)
  CTE head_job_ids
    ->  HashAggregate
          Group Key: unnest('{<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>}'::uuid[])
          ->  ProjectSet
                ->  Result
  CTE head_job_levels
    ->  Recursive Union
          ->  Result
                One-Time Filter: ((InitPlan 2).col1 > 1)
                InitPlan 2
                  ->  Aggregate
                        ->  CTE Scan on head_job_ids
                ->  CTE Scan on head_job_ids i
          ->  Nested Loop
                ->  WorkTable Scan on head_job_levels l
                      Filter: (level < 1000)
                ->  Append
                      ->  Subquery Scan on "*SELECT* 1"
                            Filter: ("*SELECT* 1".blocked_by_chain_id <> l.chain_id)
                            ->  Index Only Scan using queuert_job_blocker_pkey on queuert_job_blocker jb
                                  Index Cond: (job_id = l.chain_id)
                      ->  Subquery Scan on "*SELECT* 2"
                            Filter: ("*SELECT* 2".blocked_by_chain_id <> l.chain_id)
                            ->  Nested Loop
                                  ->  Index Scan using queuert_chain_index_idx on queuert_job m
                                        Index Cond: (chain_id = l.chain_id)
                                  ->  Index Only Scan using queuert_job_blocker_pkey on queuert_job_blocker jb_1
                                        Index Cond: (job_id = m.id)
  CTE head_job
    ->  LockRows
          InitPlan 4
            ->  Result
                  One-Time Filter: false
          ->  Sort
                Sort Key: (COALESCE(l_1.level, 0)), h.id
                ->  Result
                      One-Time Filter: (NOT (InitPlan 4).col1)
                      ->  Hash Left Join
                            Hash Cond: (h.id = l_1.head_id)
                            ->  Nested Loop
                                  ->  HashAggregate
                                        Group Key: head_job_ids_1.id
                                        ->  CTE Scan on head_job_ids head_job_ids_1
                                  ->  Index Scan using queuert_job_pkey on queuert_job h
                                        Index Cond: (id = head_job_ids_1.id)
                                        Filter: (chain_index = 0)
                            ->  Hash
                                  ->  Subquery Scan on l_1
                                        ->  HashAggregate
                                              Group Key: head_job_levels.head_id
                                              ->  CTE Scan on head_job_levels
  InitPlan 6
    ->  Aggregate
          ->  CTE Scan on head_job head_job_1
  ->  Nested Loop Left Join
        ->  CTE Scan on head_job
        ->  Subquery Scan on tail_job
              ->  LockRows
                    InitPlan 7
                      ->  Limit
                            ->  Index Scan Backward using queuert_chain_index_idx on queuert_job x
                                  Index Cond: (chain_id = head_job.id)
                    ->  Index Scan using queuert_job_pkey on queuert_job
                          Index Cond: (id = COALESCE(head_job.chain_tail_id, (InitPlan 7).col1))
                          Filter: (chain_index > 0)
```

3. `deleteChains`

```
Result
  CTE _members
    ->  Bitmap Heap Scan on queuert_job
          Recheck Cond: ((id = ANY ('{<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>}'::uuid[])) OR ((chain_id = ANY ('{<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>}'::uuid[])) AND (chain_index > 0)))
          Filter: (((id = ANY ('{<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>}'::uuid[])) AND (chain_index = 0)) OR ((chain_id = ANY ('{<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>}'::uuid[])) AND (chain_index > 0)))
          ->  BitmapOr
                ->  Bitmap Index Scan on queuert_job_pkey
                      Index Cond: (id = ANY ('{<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>}'::uuid[]))
                ->  Bitmap Index Scan on queuert_chain_index_idx
                      Index Cond: ((chain_id = ANY ('{<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>}'::uuid[])) AND (chain_index > 0))
  CTE _referenced
    ->  HashAggregate
          Group Key: jb.blocked_by_chain_id
          ->  Bitmap Heap Scan on queuert_job_blocker jb
                Recheck Cond: (blocked_by_chain_id = ANY ('{<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>}'::uuid[]))
                Filter: (NOT (ANY (job_id = (hashed SubPlan 2).col1)))
                ->  Bitmap Index Scan on queuert_job_blocker_chain_idx
                      Index Cond: (blocked_by_chain_id = ANY ('{<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>}'::uuid[]))
                SubPlan 2
                  ->  CTE Scan on _members
  CTE _deleted_blockers
    ->  Delete on queuert_job_blocker
          InitPlan 4
            ->  CTE Scan on _referenced
          InitPlan 5
            ->  Result
                  One-Time Filter: false
          ->  Result
                One-Time Filter: ((NOT (InitPlan 4).col1) AND (NOT (InitPlan 5).col1))
                ->  Nested Loop
                      ->  HashAggregate
                            Group Key: _members_1.id
                            ->  CTE Scan on _members _members_1
                      ->  Index Scan using queuert_job_blocker_pkey on queuert_job_blocker
                            Index Cond: (job_id = _members_1.id)
  CTE _deleted_jobs
    ->  Delete on queuert_job queuert_job_1
          InitPlan 7
            ->  CTE Scan on _referenced _referenced_1
          InitPlan 8
            ->  Result
                  One-Time Filter: false
          ->  Result
                One-Time Filter: ((NOT (InitPlan 7).col1) AND (NOT (InitPlan 8).col1))
                ->  Nested Loop
                      ->  HashAggregate
                            Group Key: _members_2.id
                            ->  CTE Scan on _members _members_2
                      ->  Index Scan using queuert_job_pkey on queuert_job queuert_job_1
                            Index Cond: (id = _members_2.id)
  CTE _deleted_identity_keys
    ->  Delete on queuert_identity_key ik
          InitPlan 10
            ->  CTE Scan on _referenced _referenced_2
          InitPlan 11
            ->  Result
                  One-Time Filter: false
          ->  Result
                One-Time Filter: ((NOT (InitPlan 10).col1) AND (NOT (InitPlan 11).col1))
                ->  Nested Loop Anti Join
                      ->  Seq Scan on queuert_identity_key ik
                            Filter: (key = ANY ('{}'::text[]))
                      ->  Bitmap Heap Scan on queuert_job h
                            Recheck Cond: ((chain_identity_key = ik.key) AND (chain_index = 0))
                            Filter: (id <> ALL ('{<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>,<uuid>}'::uuid[]))
                            ->  Bitmap Index Scan on queuert_chain_identity_idx
                                  Index Cond: (chain_identity_key = ik.key)
  InitPlan 13
    ->  Aggregate
          ->  Sort
                Sort Key: _referenced_3.id
                ->  CTE Scan on _referenced _referenced_3
  InitPlan 14
    ->  Aggregate
          ->  CTE Scan on _deleted_jobs
```

## getChainTypeNames/default

1. `getChainTypeNames`

```
CTE Scan on types
  Filter: (type_name IS NOT NULL)
  CTE types
    ->  Recursive Union
          ->  Limit
                ->  Index Only Scan using queuert_chain_idx on queuert_job
          ->  WorkTable Scan on types types_1
                Filter: (type_name IS NOT NULL)
```

## getJobTypeNames/default

1. `getJobTypeNames`

```
CTE Scan on types
  Filter: (type_name IS NOT NULL)
  CTE types
    ->  Recursive Union
          ->  Limit
                ->  Index Only Scan using queuert_job_idx on queuert_job
          ->  WorkTable Scan on types types_1
                Filter: (type_name IS NOT NULL)
```

## countChains/default

1. `dynamic`

```
Result
  InitPlan 1
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_running_idx on queuert_job head_job
                      Index Cond: (type_name = 'seed:pending:order'::text)
  InitPlan 2
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_completed_idx on queuert_job head_job_1
                      Index Cond: (type_name = 'seed:pending:order'::text)
  InitPlan 3
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_running_idx on queuert_job head_job_2
                      Index Cond: (type_name = 'seed:pending:payment'::text)
  InitPlan 4
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_completed_idx on queuert_job head_job_3
                      Index Cond: (type_name = 'seed:pending:payment'::text)
  InitPlan 5
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_running_idx on queuert_job head_job_4
                      Index Cond: (type_name = 'seed:pending:notify'::text)
  InitPlan 6
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_completed_idx on queuert_job head_job_5
                      Index Cond: (type_name = 'seed:pending:notify'::text)
  InitPlan 7
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_running_idx on queuert_job head_job_6
                      Index Cond: (type_name = 'seed:blocked:fanin:1'::text)
  InitPlan 8
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_completed_idx on queuert_job head_job_7
                      Index Cond: (type_name = 'seed:blocked:fanin:1'::text)
```

## countChains/overdue

1. `dynamic`

```
Result
  InitPlan 1
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_due_idx on queuert_job head_job
                      Index Cond: ((type_name = 'seed:pending:order'::text) AND (chain_due_since < ('<timestamp>'::timestamp with time zone + '00:00:00.001'::interval)))
  InitPlan 2
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_due_idx on queuert_job head_job_1
                      Index Cond: ((type_name = 'seed:pending:payment'::text) AND (chain_due_since < ('<timestamp>'::timestamp with time zone + '00:00:00.001'::interval)))
  InitPlan 3
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_due_idx on queuert_job head_job_2
                      Index Cond: ((type_name = 'seed:pending:notify'::text) AND (chain_due_since < ('<timestamp>'::timestamp with time zone + '00:00:00.001'::interval)))
  InitPlan 4
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_due_idx on queuert_job head_job_3
                      Index Cond: ((type_name = 'seed:bg:0'::text) AND (chain_due_since < ('<timestamp>'::timestamp with time zone + '00:00:00.001'::interval)))
```

## countChains/batch100

1. `dynamic`

```
Result
  InitPlan 1
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_running_idx on queuert_job head_job
                      Index Cond: (type_name = 'seed:throwaway:pending'::text)
  InitPlan 2
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_running_idx on queuert_job head_job_1
                      Index Cond: (type_name = 'idx:type:0'::text)
  InitPlan 3
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_running_idx on queuert_job head_job_2
                      Index Cond: (type_name = 'idx:type:1'::text)
  InitPlan 4
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_running_idx on queuert_job head_job_3
                      Index Cond: (type_name = 'idx:type:2'::text)
  InitPlan 5
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_running_idx on queuert_job head_job_4
                      Index Cond: (type_name = 'idx:type:3'::text)
  InitPlan 6
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_running_idx on queuert_job head_job_5
                      Index Cond: (type_name = 'idx:type:4'::text)
  InitPlan 7
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_running_idx on queuert_job head_job_6
                      Index Cond: (type_name = 'idx:type:5'::text)
  InitPlan 8
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_running_idx on queuert_job head_job_7
                      Index Cond: (type_name = 'idx:type:6'::text)
  InitPlan 9
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_running_idx on queuert_job head_job_8
                      Index Cond: (type_name = 'idx:type:7'::text)
  InitPlan 10
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_running_idx on queuert_job head_job_9
                      Index Cond: (type_name = 'idx:type:8'::text)
  InitPlan 11
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_running_idx on queuert_job head_job_10
                      Index Cond: (type_name = 'idx:type:9'::text)
  InitPlan 12
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_running_idx on queuert_job head_job_11
                      Index Cond: (type_name = 'idx:type:10'::text)
  InitPlan 13
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_running_idx on queuert_job head_job_12
                      Index Cond: (type_name = 'idx:type:11'::text)
  InitPlan 14
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_running_idx on queuert_job head_job_13
                      Index Cond: (type_name = 'idx:type:12'::text)
  InitPlan 15
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_running_idx on queuert_job head_job_14
                      Index Cond: (type_name = 'idx:type:13'::text)
  InitPlan 16
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_running_idx on queuert_job head_job_15
                      Index Cond: (type_name = 'idx:type:14'::text)
  InitPlan 17
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_running_idx on queuert_job head_job_16
                      Index Cond: (type_name = 'idx:type:15'::text)
  InitPlan 18
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_running_idx on queuert_job head_job_17
                      Index Cond: (type_name = 'idx:type:16'::text)
  InitPlan 19
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_running_idx on queuert_job head_job_18
                      Index Cond: (type_name = 'idx:type:17'::text)
  InitPlan 20
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_running_idx on queuert_job head_job_19
                      Index Cond: (type_name = 'idx:type:18'::text)
  InitPlan 21
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_running_idx on queuert_job head_job_20
                      Index Cond: (type_name = 'idx:type:19'::text)
  InitPlan 22
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_running_idx on queuert_job head_job_21
                      Index Cond: (type_name = 'idx:type:20'::text)
  InitPlan 23
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_running_idx on queuert_job head_job_22
                      Index Cond: (type_name = 'idx:type:21'::text)
  InitPlan 24
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_running_idx on queuert_job head_job_23
                      Index Cond: (type_name = 'idx:type:22'::text)
  InitPlan 25
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_running_idx on queuert_job head_job_24
                      Index Cond: (type_name = 'idx:type:23'::text)
  InitPlan 26
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_running_idx on queuert_job head_job_25
                      Index Cond: (type_name = 'idx:type:24'::text)
  InitPlan 27
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_running_idx on queuert_job head_job_26
                      Index Cond: (type_name = 'idx:type:25'::text)
  InitPlan 28
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_running_idx on queuert_job head_job_27
                      Index Cond: (type_name = 'idx:type:26'::text)
  InitPlan 29
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_running_idx on queuert_job head_job_28
                      Index Cond: (type_name = 'idx:type:27'::text)
  InitPlan 30
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_running_idx on queuert_job head_job_29
                      Index Cond: (type_name = 'idx:type:28'::text)
  InitPlan 31
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_running_idx on queuert_job head_job_30
                      Index Cond: (type_name = 'idx:type:29'::text)
  InitPlan 32
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_running_idx on queuert_job head_job_31
                      Index Cond: (type_name = 'idx:type:30'::text)
  InitPlan 33
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_running_idx on queuert_job head_job_32
                      Index Cond: (type_name = 'idx:type:31'::text)
  InitPlan 34
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_running_idx on queuert_job head_job_33
                      Index Cond: (type_name = 'idx:type:32'::text)
  InitPlan 35
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_running_idx on queuert_job head_job_34
                      Index Cond: (type_name = 'idx:type:33'::text)
  InitPlan 36
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_running_idx on queuert_job head_job_35
                      Index Cond: (type_name = 'idx:type:34'::text)
  InitPlan 37
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_running_idx on queuert_job head_job_36
                      Index Cond: (type_name = 'idx:type:35'::text)
  InitPlan 38
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_running_idx on queuert_job head_job_37
                      Index Cond: (type_name = 'idx:type:36'::text)
  InitPlan 39
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_running_idx on queuert_job head_job_38
                      Index Cond: (type_name = 'idx:type:37'::text)
  InitPlan 40
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_running_idx on queuert_job head_job_39
                      Index Cond: (type_name = 'idx:type:38'::text)
  InitPlan 41
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_running_idx on queuert_job head_job_40
                      Index Cond: (type_name = 'idx:type:39'::text)
  InitPlan 42
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_running_idx on queuert_job head_job_41
                      Index Cond: (type_name = 'idx:type:40'::text)
  InitPlan 43
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_running_idx on queuert_job head_job_42
                      Index Cond: (type_name = 'idx:type:41'::text)
  InitPlan 44
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_running_idx on queuert_job head_job_43
                      Index Cond: (type_name = 'idx:type:42'::text)
  InitPlan 45
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_running_idx on queuert_job head_job_44
                      Index Cond: (type_name = 'idx:type:43'::text)
  InitPlan 46
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_running_idx on queuert_job head_job_45
                      Index Cond: (type_name = 'idx:type:44'::text)
  InitPlan 47
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_running_idx on queuert_job head_job_46
                      Index Cond: (type_name = 'idx:type:45'::text)
  InitPlan 48
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_running_idx on queuert_job head_job_47
                      Index Cond: (type_name = 'idx:type:46'::text)
  InitPlan 49
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_running_idx on queuert_job head_job_48
                      Index Cond: (type_name = 'idx:type:47'::text)
  InitPlan 50
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_running_idx on queuert_job head_job_49
                      Index Cond: (type_name = 'idx:type:48'::text)
  InitPlan 51
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_running_idx on queuert_job head_job_50
                      Index Cond: (type_name = 'idx:type:49'::text)
  InitPlan 52
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_running_idx on queuert_job head_job_51
                      Index Cond: (type_name = 'idx:type:50'::text)
  InitPlan 53
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_running_idx on queuert_job head_job_52
                      Index Cond: (type_name = 'idx:type:51'::text)
  InitPlan 54
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_running_idx on queuert_job head_job_53
                      Index Cond: (type_name = 'idx:type:52'::text)
  InitPlan 55
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_running_idx on queuert_job head_job_54
                      Index Cond: (type_name = 'idx:type:53'::text)
  InitPlan 56
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_running_idx on queuert_job head_job_55
                      Index Cond: (type_name = 'idx:type:54'::text)
  InitPlan 57
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_running_idx on queuert_job head_job_56
                      Index Cond: (type_name = 'idx:type:55'::text)
  InitPlan 58
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_running_idx on queuert_job head_job_57
                      Index Cond: (type_name = 'idx:type:56'::text)
  InitPlan 59
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_running_idx on queuert_job head_job_58
                      Index Cond: (type_name = 'idx:type:57'::text)
  InitPlan 60
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_running_idx on queuert_job head_job_59
                      Index Cond: (type_name = 'idx:type:58'::text)
  InitPlan 61
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_running_idx on queuert_job head_job_60
                      Index Cond: (type_name = 'idx:type:59'::text)
  InitPlan 62
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_running_idx on queuert_job head_job_61
                      Index Cond: (type_name = 'idx:type:60'::text)
  InitPlan 63
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_running_idx on queuert_job head_job_62
                      Index Cond: (type_name = 'idx:type:61'::text)
  InitPlan 64
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_running_idx on queuert_job head_job_63
                      Index Cond: (type_name = 'idx:type:62'::text)
  InitPlan 65
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_running_idx on queuert_job head_job_64
                      Index Cond: (type_name = 'idx:type:63'::text)
  InitPlan 66
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_running_idx on queuert_job head_job_65
                      Index Cond: (type_name = 'idx:type:64'::text)
  InitPlan 67
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_running_idx on queuert_job head_job_66
                      Index Cond: (type_name = 'idx:type:65'::text)
  InitPlan 68
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_running_idx on queuert_job head_job_67
                      Index Cond: (type_name = 'idx:type:66'::text)
  InitPlan 69
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_running_idx on queuert_job head_job_68
                      Index Cond: (type_name = 'idx:type:67'::text)
  InitPlan 70
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_running_idx on queuert_job head_job_69
                      Index Cond: (type_name = 'idx:type:68'::text)
  InitPlan 71
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_running_idx on queuert_job head_job_70
                      Index Cond: (type_name = 'idx:type:69'::text)
  InitPlan 72
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_running_idx on queuert_job head_job_71
                      Index Cond: (type_name = 'idx:type:70'::text)
  InitPlan 73
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_running_idx on queuert_job head_job_72
                      Index Cond: (type_name = 'idx:type:71'::text)
  InitPlan 74
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_running_idx on queuert_job head_job_73
                      Index Cond: (type_name = 'idx:type:72'::text)
  InitPlan 75
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_running_idx on queuert_job head_job_74
                      Index Cond: (type_name = 'idx:type:73'::text)
  InitPlan 76
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_running_idx on queuert_job head_job_75
                      Index Cond: (type_name = 'idx:type:74'::text)
  InitPlan 77
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_running_idx on queuert_job head_job_76
                      Index Cond: (type_name = 'idx:type:75'::text)
  InitPlan 78
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_running_idx on queuert_job head_job_77
                      Index Cond: (type_name = 'idx:type:76'::text)
  InitPlan 79
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_running_idx on queuert_job head_job_78
                      Index Cond: (type_name = 'idx:type:77'::text)
  InitPlan 80
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_running_idx on queuert_job head_job_79
                      Index Cond: (type_name = 'idx:type:78'::text)
  InitPlan 81
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_running_idx on queuert_job head_job_80
                      Index Cond: (type_name = 'idx:type:79'::text)
  InitPlan 82
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_running_idx on queuert_job head_job_81
                      Index Cond: (type_name = 'idx:type:80'::text)
  InitPlan 83
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_running_idx on queuert_job head_job_82
                      Index Cond: (type_name = 'idx:type:81'::text)
  InitPlan 84
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_running_idx on queuert_job head_job_83
                      Index Cond: (type_name = 'idx:type:82'::text)
  InitPlan 85
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_running_idx on queuert_job head_job_84
                      Index Cond: (type_name = 'idx:type:83'::text)
  InitPlan 86
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_running_idx on queuert_job head_job_85
                      Index Cond: (type_name = 'idx:type:84'::text)
  InitPlan 87
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_running_idx on queuert_job head_job_86
                      Index Cond: (type_name = 'idx:type:85'::text)
  InitPlan 88
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_running_idx on queuert_job head_job_87
                      Index Cond: (type_name = 'idx:type:86'::text)
  InitPlan 89
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_running_idx on queuert_job head_job_88
                      Index Cond: (type_name = 'idx:type:87'::text)
  InitPlan 90
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_running_idx on queuert_job head_job_89
                      Index Cond: (type_name = 'idx:type:88'::text)
  InitPlan 91
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_running_idx on queuert_job head_job_90
                      Index Cond: (type_name = 'idx:type:89'::text)
  InitPlan 92
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_running_idx on queuert_job head_job_91
                      Index Cond: (type_name = 'idx:type:90'::text)
  InitPlan 93
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_running_idx on queuert_job head_job_92
                      Index Cond: (type_name = 'idx:type:91'::text)
  InitPlan 94
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_running_idx on queuert_job head_job_93
                      Index Cond: (type_name = 'idx:type:92'::text)
  InitPlan 95
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_running_idx on queuert_job head_job_94
                      Index Cond: (type_name = 'idx:type:93'::text)
  InitPlan 96
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_running_idx on queuert_job head_job_95
                      Index Cond: (type_name = 'idx:type:94'::text)
  InitPlan 97
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_running_idx on queuert_job head_job_96
                      Index Cond: (type_name = 'idx:type:95'::text)
  InitPlan 98
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_running_idx on queuert_job head_job_97
                      Index Cond: (type_name = 'idx:type:96'::text)
  InitPlan 99
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_running_idx on queuert_job head_job_98
                      Index Cond: (type_name = 'idx:type:97'::text)
  InitPlan 100
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_running_idx on queuert_job head_job_99
                      Index Cond: (type_name = 'idx:type:98'::text)
```

## countChains/overdueBatch100

1. `dynamic`

```
Result
  InitPlan 1
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_due_idx on queuert_job head_job
                      Index Cond: ((type_name = 'seed:retried'::text) AND (chain_due_since < ('<timestamp>'::timestamp with time zone + '00:00:00.001'::interval)))
  InitPlan 2
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_due_idx on queuert_job head_job_1
                      Index Cond: ((type_name = 'seed:bg:0'::text) AND (chain_due_since < ('<timestamp>'::timestamp with time zone + '00:00:00.001'::interval)))
  InitPlan 3
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_due_idx on queuert_job head_job_2
                      Index Cond: ((type_name = 'seed:bg:1'::text) AND (chain_due_since < ('<timestamp>'::timestamp with time zone + '00:00:00.001'::interval)))
  InitPlan 4
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_due_idx on queuert_job head_job_3
                      Index Cond: ((type_name = 'seed:bg:2'::text) AND (chain_due_since < ('<timestamp>'::timestamp with time zone + '00:00:00.001'::interval)))
  InitPlan 5
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_due_idx on queuert_job head_job_4
                      Index Cond: ((type_name = 'seed:bg:3'::text) AND (chain_due_since < ('<timestamp>'::timestamp with time zone + '00:00:00.001'::interval)))
  InitPlan 6
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_due_idx on queuert_job head_job_5
                      Index Cond: ((type_name = 'seed:bg:4'::text) AND (chain_due_since < ('<timestamp>'::timestamp with time zone + '00:00:00.001'::interval)))
  InitPlan 7
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_due_idx on queuert_job head_job_6
                      Index Cond: ((type_name = 'seed:bg:5'::text) AND (chain_due_since < ('<timestamp>'::timestamp with time zone + '00:00:00.001'::interval)))
  InitPlan 8
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_due_idx on queuert_job head_job_7
                      Index Cond: ((type_name = 'seed:bg:6'::text) AND (chain_due_since < ('<timestamp>'::timestamp with time zone + '00:00:00.001'::interval)))
  InitPlan 9
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_due_idx on queuert_job head_job_8
                      Index Cond: ((type_name = 'seed:bg:7'::text) AND (chain_due_since < ('<timestamp>'::timestamp with time zone + '00:00:00.001'::interval)))
  InitPlan 10
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_due_idx on queuert_job head_job_9
                      Index Cond: ((type_name = 'seed:bg:8'::text) AND (chain_due_since < ('<timestamp>'::timestamp with time zone + '00:00:00.001'::interval)))
  InitPlan 11
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_due_idx on queuert_job head_job_10
                      Index Cond: ((type_name = 'seed:bg:9'::text) AND (chain_due_since < ('<timestamp>'::timestamp with time zone + '00:00:00.001'::interval)))
  InitPlan 12
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_due_idx on queuert_job head_job_11
                      Index Cond: ((type_name = 'seed:bg:10'::text) AND (chain_due_since < ('<timestamp>'::timestamp with time zone + '00:00:00.001'::interval)))
  InitPlan 13
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_due_idx on queuert_job head_job_12
                      Index Cond: ((type_name = 'seed:bg:11'::text) AND (chain_due_since < ('<timestamp>'::timestamp with time zone + '00:00:00.001'::interval)))
  InitPlan 14
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_due_idx on queuert_job head_job_13
                      Index Cond: ((type_name = 'seed:bg:12'::text) AND (chain_due_since < ('<timestamp>'::timestamp with time zone + '00:00:00.001'::interval)))
  InitPlan 15
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_due_idx on queuert_job head_job_14
                      Index Cond: ((type_name = 'seed:bg:13'::text) AND (chain_due_since < ('<timestamp>'::timestamp with time zone + '00:00:00.001'::interval)))
  InitPlan 16
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_due_idx on queuert_job head_job_15
                      Index Cond: ((type_name = 'seed:bg:14'::text) AND (chain_due_since < ('<timestamp>'::timestamp with time zone + '00:00:00.001'::interval)))
  InitPlan 17
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_due_idx on queuert_job head_job_16
                      Index Cond: ((type_name = 'seed:bg:15'::text) AND (chain_due_since < ('<timestamp>'::timestamp with time zone + '00:00:00.001'::interval)))
  InitPlan 18
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_due_idx on queuert_job head_job_17
                      Index Cond: ((type_name = 'seed:bg:16'::text) AND (chain_due_since < ('<timestamp>'::timestamp with time zone + '00:00:00.001'::interval)))
  InitPlan 19
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_due_idx on queuert_job head_job_18
                      Index Cond: ((type_name = 'seed:bg:17'::text) AND (chain_due_since < ('<timestamp>'::timestamp with time zone + '00:00:00.001'::interval)))
  InitPlan 20
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_due_idx on queuert_job head_job_19
                      Index Cond: ((type_name = 'seed:bg:18'::text) AND (chain_due_since < ('<timestamp>'::timestamp with time zone + '00:00:00.001'::interval)))
  InitPlan 21
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_due_idx on queuert_job head_job_20
                      Index Cond: ((type_name = 'seed:bg:19'::text) AND (chain_due_since < ('<timestamp>'::timestamp with time zone + '00:00:00.001'::interval)))
  InitPlan 22
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_due_idx on queuert_job head_job_21
                      Index Cond: ((type_name = 'idx:type:0'::text) AND (chain_due_since < ('<timestamp>'::timestamp with time zone + '00:00:00.001'::interval)))
  InitPlan 23
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_due_idx on queuert_job head_job_22
                      Index Cond: ((type_name = 'idx:type:1'::text) AND (chain_due_since < ('<timestamp>'::timestamp with time zone + '00:00:00.001'::interval)))
  InitPlan 24
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_due_idx on queuert_job head_job_23
                      Index Cond: ((type_name = 'idx:type:2'::text) AND (chain_due_since < ('<timestamp>'::timestamp with time zone + '00:00:00.001'::interval)))
  InitPlan 25
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_due_idx on queuert_job head_job_24
                      Index Cond: ((type_name = 'idx:type:3'::text) AND (chain_due_since < ('<timestamp>'::timestamp with time zone + '00:00:00.001'::interval)))
  InitPlan 26
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_due_idx on queuert_job head_job_25
                      Index Cond: ((type_name = 'idx:type:4'::text) AND (chain_due_since < ('<timestamp>'::timestamp with time zone + '00:00:00.001'::interval)))
  InitPlan 27
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_due_idx on queuert_job head_job_26
                      Index Cond: ((type_name = 'idx:type:5'::text) AND (chain_due_since < ('<timestamp>'::timestamp with time zone + '00:00:00.001'::interval)))
  InitPlan 28
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_due_idx on queuert_job head_job_27
                      Index Cond: ((type_name = 'idx:type:6'::text) AND (chain_due_since < ('<timestamp>'::timestamp with time zone + '00:00:00.001'::interval)))
  InitPlan 29
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_due_idx on queuert_job head_job_28
                      Index Cond: ((type_name = 'idx:type:7'::text) AND (chain_due_since < ('<timestamp>'::timestamp with time zone + '00:00:00.001'::interval)))
  InitPlan 30
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_due_idx on queuert_job head_job_29
                      Index Cond: ((type_name = 'idx:type:8'::text) AND (chain_due_since < ('<timestamp>'::timestamp with time zone + '00:00:00.001'::interval)))
  InitPlan 31
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_due_idx on queuert_job head_job_30
                      Index Cond: ((type_name = 'idx:type:9'::text) AND (chain_due_since < ('<timestamp>'::timestamp with time zone + '00:00:00.001'::interval)))
  InitPlan 32
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_due_idx on queuert_job head_job_31
                      Index Cond: ((type_name = 'idx:type:10'::text) AND (chain_due_since < ('<timestamp>'::timestamp with time zone + '00:00:00.001'::interval)))
  InitPlan 33
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_due_idx on queuert_job head_job_32
                      Index Cond: ((type_name = 'idx:type:11'::text) AND (chain_due_since < ('<timestamp>'::timestamp with time zone + '00:00:00.001'::interval)))
  InitPlan 34
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_due_idx on queuert_job head_job_33
                      Index Cond: ((type_name = 'idx:type:12'::text) AND (chain_due_since < ('<timestamp>'::timestamp with time zone + '00:00:00.001'::interval)))
  InitPlan 35
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_due_idx on queuert_job head_job_34
                      Index Cond: ((type_name = 'idx:type:13'::text) AND (chain_due_since < ('<timestamp>'::timestamp with time zone + '00:00:00.001'::interval)))
  InitPlan 36
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_due_idx on queuert_job head_job_35
                      Index Cond: ((type_name = 'idx:type:14'::text) AND (chain_due_since < ('<timestamp>'::timestamp with time zone + '00:00:00.001'::interval)))
  InitPlan 37
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_due_idx on queuert_job head_job_36
                      Index Cond: ((type_name = 'idx:type:15'::text) AND (chain_due_since < ('<timestamp>'::timestamp with time zone + '00:00:00.001'::interval)))
  InitPlan 38
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_due_idx on queuert_job head_job_37
                      Index Cond: ((type_name = 'idx:type:16'::text) AND (chain_due_since < ('<timestamp>'::timestamp with time zone + '00:00:00.001'::interval)))
  InitPlan 39
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_due_idx on queuert_job head_job_38
                      Index Cond: ((type_name = 'idx:type:17'::text) AND (chain_due_since < ('<timestamp>'::timestamp with time zone + '00:00:00.001'::interval)))
  InitPlan 40
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_due_idx on queuert_job head_job_39
                      Index Cond: ((type_name = 'idx:type:18'::text) AND (chain_due_since < ('<timestamp>'::timestamp with time zone + '00:00:00.001'::interval)))
  InitPlan 41
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_due_idx on queuert_job head_job_40
                      Index Cond: ((type_name = 'idx:type:19'::text) AND (chain_due_since < ('<timestamp>'::timestamp with time zone + '00:00:00.001'::interval)))
  InitPlan 42
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_due_idx on queuert_job head_job_41
                      Index Cond: ((type_name = 'idx:type:20'::text) AND (chain_due_since < ('<timestamp>'::timestamp with time zone + '00:00:00.001'::interval)))
  InitPlan 43
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_due_idx on queuert_job head_job_42
                      Index Cond: ((type_name = 'idx:type:21'::text) AND (chain_due_since < ('<timestamp>'::timestamp with time zone + '00:00:00.001'::interval)))
  InitPlan 44
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_due_idx on queuert_job head_job_43
                      Index Cond: ((type_name = 'idx:type:22'::text) AND (chain_due_since < ('<timestamp>'::timestamp with time zone + '00:00:00.001'::interval)))
  InitPlan 45
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_due_idx on queuert_job head_job_44
                      Index Cond: ((type_name = 'idx:type:23'::text) AND (chain_due_since < ('<timestamp>'::timestamp with time zone + '00:00:00.001'::interval)))
  InitPlan 46
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_due_idx on queuert_job head_job_45
                      Index Cond: ((type_name = 'idx:type:24'::text) AND (chain_due_since < ('<timestamp>'::timestamp with time zone + '00:00:00.001'::interval)))
  InitPlan 47
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_due_idx on queuert_job head_job_46
                      Index Cond: ((type_name = 'idx:type:25'::text) AND (chain_due_since < ('<timestamp>'::timestamp with time zone + '00:00:00.001'::interval)))
  InitPlan 48
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_due_idx on queuert_job head_job_47
                      Index Cond: ((type_name = 'idx:type:26'::text) AND (chain_due_since < ('<timestamp>'::timestamp with time zone + '00:00:00.001'::interval)))
  InitPlan 49
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_due_idx on queuert_job head_job_48
                      Index Cond: ((type_name = 'idx:type:27'::text) AND (chain_due_since < ('<timestamp>'::timestamp with time zone + '00:00:00.001'::interval)))
  InitPlan 50
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_due_idx on queuert_job head_job_49
                      Index Cond: ((type_name = 'idx:type:28'::text) AND (chain_due_since < ('<timestamp>'::timestamp with time zone + '00:00:00.001'::interval)))
  InitPlan 51
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_due_idx on queuert_job head_job_50
                      Index Cond: ((type_name = 'idx:type:29'::text) AND (chain_due_since < ('<timestamp>'::timestamp with time zone + '00:00:00.001'::interval)))
  InitPlan 52
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_due_idx on queuert_job head_job_51
                      Index Cond: ((type_name = 'idx:type:30'::text) AND (chain_due_since < ('<timestamp>'::timestamp with time zone + '00:00:00.001'::interval)))
  InitPlan 53
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_due_idx on queuert_job head_job_52
                      Index Cond: ((type_name = 'idx:type:31'::text) AND (chain_due_since < ('<timestamp>'::timestamp with time zone + '00:00:00.001'::interval)))
  InitPlan 54
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_due_idx on queuert_job head_job_53
                      Index Cond: ((type_name = 'idx:type:32'::text) AND (chain_due_since < ('<timestamp>'::timestamp with time zone + '00:00:00.001'::interval)))
  InitPlan 55
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_due_idx on queuert_job head_job_54
                      Index Cond: ((type_name = 'idx:type:33'::text) AND (chain_due_since < ('<timestamp>'::timestamp with time zone + '00:00:00.001'::interval)))
  InitPlan 56
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_due_idx on queuert_job head_job_55
                      Index Cond: ((type_name = 'idx:type:34'::text) AND (chain_due_since < ('<timestamp>'::timestamp with time zone + '00:00:00.001'::interval)))
  InitPlan 57
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_due_idx on queuert_job head_job_56
                      Index Cond: ((type_name = 'idx:type:35'::text) AND (chain_due_since < ('<timestamp>'::timestamp with time zone + '00:00:00.001'::interval)))
  InitPlan 58
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_due_idx on queuert_job head_job_57
                      Index Cond: ((type_name = 'idx:type:36'::text) AND (chain_due_since < ('<timestamp>'::timestamp with time zone + '00:00:00.001'::interval)))
  InitPlan 59
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_due_idx on queuert_job head_job_58
                      Index Cond: ((type_name = 'idx:type:37'::text) AND (chain_due_since < ('<timestamp>'::timestamp with time zone + '00:00:00.001'::interval)))
  InitPlan 60
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_due_idx on queuert_job head_job_59
                      Index Cond: ((type_name = 'idx:type:38'::text) AND (chain_due_since < ('<timestamp>'::timestamp with time zone + '00:00:00.001'::interval)))
  InitPlan 61
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_due_idx on queuert_job head_job_60
                      Index Cond: ((type_name = 'idx:type:39'::text) AND (chain_due_since < ('<timestamp>'::timestamp with time zone + '00:00:00.001'::interval)))
  InitPlan 62
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_due_idx on queuert_job head_job_61
                      Index Cond: ((type_name = 'idx:type:40'::text) AND (chain_due_since < ('<timestamp>'::timestamp with time zone + '00:00:00.001'::interval)))
  InitPlan 63
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_due_idx on queuert_job head_job_62
                      Index Cond: ((type_name = 'idx:type:41'::text) AND (chain_due_since < ('<timestamp>'::timestamp with time zone + '00:00:00.001'::interval)))
  InitPlan 64
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_due_idx on queuert_job head_job_63
                      Index Cond: ((type_name = 'idx:type:42'::text) AND (chain_due_since < ('<timestamp>'::timestamp with time zone + '00:00:00.001'::interval)))
  InitPlan 65
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_due_idx on queuert_job head_job_64
                      Index Cond: ((type_name = 'idx:type:43'::text) AND (chain_due_since < ('<timestamp>'::timestamp with time zone + '00:00:00.001'::interval)))
  InitPlan 66
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_due_idx on queuert_job head_job_65
                      Index Cond: ((type_name = 'idx:type:44'::text) AND (chain_due_since < ('<timestamp>'::timestamp with time zone + '00:00:00.001'::interval)))
  InitPlan 67
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_due_idx on queuert_job head_job_66
                      Index Cond: ((type_name = 'idx:type:45'::text) AND (chain_due_since < ('<timestamp>'::timestamp with time zone + '00:00:00.001'::interval)))
  InitPlan 68
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_due_idx on queuert_job head_job_67
                      Index Cond: ((type_name = 'idx:type:46'::text) AND (chain_due_since < ('<timestamp>'::timestamp with time zone + '00:00:00.001'::interval)))
  InitPlan 69
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_due_idx on queuert_job head_job_68
                      Index Cond: ((type_name = 'idx:type:47'::text) AND (chain_due_since < ('<timestamp>'::timestamp with time zone + '00:00:00.001'::interval)))
  InitPlan 70
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_due_idx on queuert_job head_job_69
                      Index Cond: ((type_name = 'idx:type:48'::text) AND (chain_due_since < ('<timestamp>'::timestamp with time zone + '00:00:00.001'::interval)))
  InitPlan 71
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_due_idx on queuert_job head_job_70
                      Index Cond: ((type_name = 'idx:type:49'::text) AND (chain_due_since < ('<timestamp>'::timestamp with time zone + '00:00:00.001'::interval)))
  InitPlan 72
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_due_idx on queuert_job head_job_71
                      Index Cond: ((type_name = 'idx:type:50'::text) AND (chain_due_since < ('<timestamp>'::timestamp with time zone + '00:00:00.001'::interval)))
  InitPlan 73
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_due_idx on queuert_job head_job_72
                      Index Cond: ((type_name = 'idx:type:51'::text) AND (chain_due_since < ('<timestamp>'::timestamp with time zone + '00:00:00.001'::interval)))
  InitPlan 74
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_due_idx on queuert_job head_job_73
                      Index Cond: ((type_name = 'idx:type:52'::text) AND (chain_due_since < ('<timestamp>'::timestamp with time zone + '00:00:00.001'::interval)))
  InitPlan 75
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_due_idx on queuert_job head_job_74
                      Index Cond: ((type_name = 'idx:type:53'::text) AND (chain_due_since < ('<timestamp>'::timestamp with time zone + '00:00:00.001'::interval)))
  InitPlan 76
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_due_idx on queuert_job head_job_75
                      Index Cond: ((type_name = 'idx:type:54'::text) AND (chain_due_since < ('<timestamp>'::timestamp with time zone + '00:00:00.001'::interval)))
  InitPlan 77
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_due_idx on queuert_job head_job_76
                      Index Cond: ((type_name = 'idx:type:55'::text) AND (chain_due_since < ('<timestamp>'::timestamp with time zone + '00:00:00.001'::interval)))
  InitPlan 78
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_due_idx on queuert_job head_job_77
                      Index Cond: ((type_name = 'idx:type:56'::text) AND (chain_due_since < ('<timestamp>'::timestamp with time zone + '00:00:00.001'::interval)))
  InitPlan 79
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_due_idx on queuert_job head_job_78
                      Index Cond: ((type_name = 'idx:type:57'::text) AND (chain_due_since < ('<timestamp>'::timestamp with time zone + '00:00:00.001'::interval)))
  InitPlan 80
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_due_idx on queuert_job head_job_79
                      Index Cond: ((type_name = 'idx:type:58'::text) AND (chain_due_since < ('<timestamp>'::timestamp with time zone + '00:00:00.001'::interval)))
  InitPlan 81
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_due_idx on queuert_job head_job_80
                      Index Cond: ((type_name = 'idx:type:59'::text) AND (chain_due_since < ('<timestamp>'::timestamp with time zone + '00:00:00.001'::interval)))
  InitPlan 82
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_due_idx on queuert_job head_job_81
                      Index Cond: ((type_name = 'idx:type:60'::text) AND (chain_due_since < ('<timestamp>'::timestamp with time zone + '00:00:00.001'::interval)))
  InitPlan 83
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_due_idx on queuert_job head_job_82
                      Index Cond: ((type_name = 'idx:type:61'::text) AND (chain_due_since < ('<timestamp>'::timestamp with time zone + '00:00:00.001'::interval)))
  InitPlan 84
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_due_idx on queuert_job head_job_83
                      Index Cond: ((type_name = 'idx:type:62'::text) AND (chain_due_since < ('<timestamp>'::timestamp with time zone + '00:00:00.001'::interval)))
  InitPlan 85
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_due_idx on queuert_job head_job_84
                      Index Cond: ((type_name = 'idx:type:63'::text) AND (chain_due_since < ('<timestamp>'::timestamp with time zone + '00:00:00.001'::interval)))
  InitPlan 86
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_due_idx on queuert_job head_job_85
                      Index Cond: ((type_name = 'idx:type:64'::text) AND (chain_due_since < ('<timestamp>'::timestamp with time zone + '00:00:00.001'::interval)))
  InitPlan 87
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_due_idx on queuert_job head_job_86
                      Index Cond: ((type_name = 'idx:type:65'::text) AND (chain_due_since < ('<timestamp>'::timestamp with time zone + '00:00:00.001'::interval)))
  InitPlan 88
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_due_idx on queuert_job head_job_87
                      Index Cond: ((type_name = 'idx:type:66'::text) AND (chain_due_since < ('<timestamp>'::timestamp with time zone + '00:00:00.001'::interval)))
  InitPlan 89
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_due_idx on queuert_job head_job_88
                      Index Cond: ((type_name = 'idx:type:67'::text) AND (chain_due_since < ('<timestamp>'::timestamp with time zone + '00:00:00.001'::interval)))
  InitPlan 90
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_due_idx on queuert_job head_job_89
                      Index Cond: ((type_name = 'idx:type:68'::text) AND (chain_due_since < ('<timestamp>'::timestamp with time zone + '00:00:00.001'::interval)))
  InitPlan 91
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_due_idx on queuert_job head_job_90
                      Index Cond: ((type_name = 'idx:type:69'::text) AND (chain_due_since < ('<timestamp>'::timestamp with time zone + '00:00:00.001'::interval)))
  InitPlan 92
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_due_idx on queuert_job head_job_91
                      Index Cond: ((type_name = 'idx:type:70'::text) AND (chain_due_since < ('<timestamp>'::timestamp with time zone + '00:00:00.001'::interval)))
  InitPlan 93
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_due_idx on queuert_job head_job_92
                      Index Cond: ((type_name = 'idx:type:71'::text) AND (chain_due_since < ('<timestamp>'::timestamp with time zone + '00:00:00.001'::interval)))
  InitPlan 94
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_due_idx on queuert_job head_job_93
                      Index Cond: ((type_name = 'idx:type:72'::text) AND (chain_due_since < ('<timestamp>'::timestamp with time zone + '00:00:00.001'::interval)))
  InitPlan 95
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_due_idx on queuert_job head_job_94
                      Index Cond: ((type_name = 'idx:type:73'::text) AND (chain_due_since < ('<timestamp>'::timestamp with time zone + '00:00:00.001'::interval)))
  InitPlan 96
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_due_idx on queuert_job head_job_95
                      Index Cond: ((type_name = 'idx:type:74'::text) AND (chain_due_since < ('<timestamp>'::timestamp with time zone + '00:00:00.001'::interval)))
  InitPlan 97
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_due_idx on queuert_job head_job_96
                      Index Cond: ((type_name = 'idx:type:75'::text) AND (chain_due_since < ('<timestamp>'::timestamp with time zone + '00:00:00.001'::interval)))
  InitPlan 98
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_due_idx on queuert_job head_job_97
                      Index Cond: ((type_name = 'idx:type:76'::text) AND (chain_due_since < ('<timestamp>'::timestamp with time zone + '00:00:00.001'::interval)))
  InitPlan 99
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_due_idx on queuert_job head_job_98
                      Index Cond: ((type_name = 'idx:type:77'::text) AND (chain_due_since < ('<timestamp>'::timestamp with time zone + '00:00:00.001'::interval)))
  InitPlan 100
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_chain_due_idx on queuert_job head_job_99
                      Index Cond: ((type_name = 'idx:type:78'::text) AND (chain_due_since < ('<timestamp>'::timestamp with time zone + '00:00:00.001'::interval)))
```

## countJobs/default

1. `dynamic`

```
Result
  InitPlan 1
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_blocked_idx on queuert_job j
                      Index Cond: (type_name = 'seed:pending:order'::text)
  InitPlan 2
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_pending_idx on queuert_job j_1
                      Index Cond: (type_name = 'seed:pending:order'::text)
  InitPlan 3
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_running_idx on queuert_job j_2
                      Index Cond: (type_name = 'seed:pending:order'::text)
  InitPlan 4
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_completed_idx on queuert_job j_3
                      Index Cond: (type_name = 'seed:pending:order'::text)
  InitPlan 5
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_blocked_idx on queuert_job j_4
                      Index Cond: (type_name = 'seed:pending:payment'::text)
  InitPlan 6
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_pending_idx on queuert_job j_5
                      Index Cond: (type_name = 'seed:pending:payment'::text)
  InitPlan 7
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_running_idx on queuert_job j_6
                      Index Cond: (type_name = 'seed:pending:payment'::text)
  InitPlan 8
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_completed_idx on queuert_job j_7
                      Index Cond: (type_name = 'seed:pending:payment'::text)
  InitPlan 9
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_blocked_idx on queuert_job j_8
                      Index Cond: (type_name = 'seed:pending:notify'::text)
  InitPlan 10
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_pending_idx on queuert_job j_9
                      Index Cond: (type_name = 'seed:pending:notify'::text)
  InitPlan 11
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_running_idx on queuert_job j_10
                      Index Cond: (type_name = 'seed:pending:notify'::text)
  InitPlan 12
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_completed_idx on queuert_job j_11
                      Index Cond: (type_name = 'seed:pending:notify'::text)
  InitPlan 13
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_blocked_idx on queuert_job j_12
                      Index Cond: (type_name = 'seed:blocked:fanin:1'::text)
  InitPlan 14
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_pending_idx on queuert_job j_13
                      Index Cond: (type_name = 'seed:blocked:fanin:1'::text)
  InitPlan 15
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_running_idx on queuert_job j_14
                      Index Cond: (type_name = 'seed:blocked:fanin:1'::text)
  InitPlan 16
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_completed_idx on queuert_job j_15
                      Index Cond: (type_name = 'seed:blocked:fanin:1'::text)
```

## countJobs/failing

1. `dynamic`

```
Result
  InitPlan 1
    ->  Aggregate
          ->  Limit
                ->  Bitmap Heap Scan on queuert_job j
                      Recheck Cond: ((type_name = 'seed:pending:order'::text) AND (consecutive_failures > 0))
                      Filter: (consecutive_failures >= 1)
                      ->  Bitmap Index Scan on queuert_job_failing_idx
                            Index Cond: (type_name = 'seed:pending:order'::text)
  InitPlan 2
    ->  Aggregate
          ->  Limit
                ->  Bitmap Heap Scan on queuert_job j_1
                      Recheck Cond: ((type_name = 'seed:pending:payment'::text) AND (consecutive_failures > 0))
                      Filter: (consecutive_failures >= 1)
                      ->  Bitmap Index Scan on queuert_job_failing_idx
                            Index Cond: (type_name = 'seed:pending:payment'::text)
  InitPlan 3
    ->  Aggregate
          ->  Limit
                ->  Bitmap Heap Scan on queuert_job j_2
                      Recheck Cond: ((type_name = 'seed:pending:notify'::text) AND (consecutive_failures > 0))
                      Filter: (consecutive_failures >= 1)
                      ->  Bitmap Index Scan on queuert_job_failing_idx
                            Index Cond: (type_name = 'seed:pending:notify'::text)
  InitPlan 4
    ->  Aggregate
          ->  Limit
                ->  Bitmap Heap Scan on queuert_job j_3
                      Recheck Cond: ((type_name = 'seed:retried'::text) AND (consecutive_failures > 0))
                      Filter: (consecutive_failures >= 1)
                      ->  Bitmap Index Scan on queuert_job_failing_idx
                            Index Cond: (type_name = 'seed:retried'::text)
```

## countJobs/due

1. `dynamic`

```
Result
  InitPlan 1
    ->  Aggregate
          ->  Limit
                ->  Append
                      ->  Limit
                            ->  Index Only Scan using queuert_job_pending_idx on queuert_job j
                                  Index Cond: ((type_name = 'seed:pending:order'::text) AND (priority = 5) AND (scheduled_at < ('<timestamp>'::timestamp with time zone + '00:00:00.001'::interval)))
                      ->  Limit
                            ->  Index Only Scan using queuert_job_pending_idx on queuert_job j_1
                                  Index Cond: ((type_name = 'seed:pending:order'::text) AND (priority = 4) AND (scheduled_at < ('<timestamp>'::timestamp with time zone + '00:00:00.001'::interval)))
                      ->  Limit
                            ->  Index Only Scan using queuert_job_pending_idx on queuert_job j_2
                                  Index Cond: ((type_name = 'seed:pending:order'::text) AND (priority = 3) AND (scheduled_at < ('<timestamp>'::timestamp with time zone + '00:00:00.001'::interval)))
                      ->  Limit
                            ->  Index Only Scan using queuert_job_pending_idx on queuert_job j_3
                                  Index Cond: ((type_name = 'seed:pending:order'::text) AND (priority = 2) AND (scheduled_at < ('<timestamp>'::timestamp with time zone + '00:00:00.001'::interval)))
                      ->  Limit
                            ->  Index Only Scan using queuert_job_pending_idx on queuert_job j_4
                                  Index Cond: ((type_name = 'seed:pending:order'::text) AND (priority = 1) AND (scheduled_at < ('<timestamp>'::timestamp with time zone + '00:00:00.001'::interval)))
                      ->  Limit
                            ->  Index Only Scan using queuert_job_pending_idx on queuert_job j_5
                                  Index Cond: ((type_name = 'seed:pending:order'::text) AND (priority = 0) AND (scheduled_at < ('<timestamp>'::timestamp with time zone + '00:00:00.001'::interval)))
                      ->  Limit
                            ->  Index Only Scan using queuert_job_pending_idx on queuert_job j_6
                                  Index Cond: ((type_name = 'seed:pending:order'::text) AND (priority = '-1'::integer) AND (scheduled_at < ('<timestamp>'::timestamp with time zone + '00:00:00.001'::interval)))
                      ->  Limit
                            ->  Index Only Scan using queuert_job_pending_idx on queuert_job j_7
                                  Index Cond: ((type_name = 'seed:pending:order'::text) AND (priority = '-2'::integer) AND (scheduled_at < ('<timestamp>'::timestamp with time zone + '00:00:00.001'::interval)))
                      ->  Limit
                            ->  Index Only Scan using queuert_job_pending_idx on queuert_job j_8
                                  Index Cond: ((type_name = 'seed:pending:order'::text) AND (priority = '-3'::integer) AND (scheduled_at < ('<timestamp>'::timestamp with time zone + '00:00:00.001'::interval)))
                      ->  Limit
                            ->  Index Only Scan using queuert_job_pending_idx on queuert_job j_9
                                  Index Cond: ((type_name = 'seed:pending:order'::text) AND (priority = '-4'::integer) AND (scheduled_at < ('<timestamp>'::timestamp with time zone + '00:00:00.001'::interval)))
                      ->  Limit
                            ->  Index Only Scan using queuert_job_pending_idx on queuert_job j_10
                                  Index Cond: ((type_name = 'seed:pending:order'::text) AND (priority = '-5'::integer) AND (scheduled_at < ('<timestamp>'::timestamp with time zone + '00:00:00.001'::interval)))
  InitPlan 2
    ->  Aggregate
          ->  Limit
                ->  Append
                      ->  Limit
                            ->  Index Only Scan using queuert_job_pending_idx on queuert_job j_11
                                  Index Cond: ((type_name = 'seed:pending:payment'::text) AND (priority = 5) AND (scheduled_at < ('<timestamp>'::timestamp with time zone + '00:00:00.001'::interval)))
                      ->  Limit
                            ->  Index Only Scan using queuert_job_pending_idx on queuert_job j_12
                                  Index Cond: ((type_name = 'seed:pending:payment'::text) AND (priority = 4) AND (scheduled_at < ('<timestamp>'::timestamp with time zone + '00:00:00.001'::interval)))
                      ->  Limit
                            ->  Index Only Scan using queuert_job_pending_idx on queuert_job j_13
                                  Index Cond: ((type_name = 'seed:pending:payment'::text) AND (priority = 3) AND (scheduled_at < ('<timestamp>'::timestamp with time zone + '00:00:00.001'::interval)))
                      ->  Limit
                            ->  Index Only Scan using queuert_job_pending_idx on queuert_job j_14
                                  Index Cond: ((type_name = 'seed:pending:payment'::text) AND (priority = 2) AND (scheduled_at < ('<timestamp>'::timestamp with time zone + '00:00:00.001'::interval)))
                      ->  Limit
                            ->  Index Only Scan using queuert_job_pending_idx on queuert_job j_15
                                  Index Cond: ((type_name = 'seed:pending:payment'::text) AND (priority = 1) AND (scheduled_at < ('<timestamp>'::timestamp with time zone + '00:00:00.001'::interval)))
                      ->  Limit
                            ->  Index Only Scan using queuert_job_pending_idx on queuert_job j_16
                                  Index Cond: ((type_name = 'seed:pending:payment'::text) AND (priority = 0) AND (scheduled_at < ('<timestamp>'::timestamp with time zone + '00:00:00.001'::interval)))
                      ->  Limit
                            ->  Index Only Scan using queuert_job_pending_idx on queuert_job j_17
                                  Index Cond: ((type_name = 'seed:pending:payment'::text) AND (priority = '-1'::integer) AND (scheduled_at < ('<timestamp>'::timestamp with time zone + '00:00:00.001'::interval)))
                      ->  Limit
                            ->  Index Only Scan using queuert_job_pending_idx on queuert_job j_18
                                  Index Cond: ((type_name = 'seed:pending:payment'::text) AND (priority = '-2'::integer) AND (scheduled_at < ('<timestamp>'::timestamp with time zone + '00:00:00.001'::interval)))
                      ->  Limit
                            ->  Index Only Scan using queuert_job_pending_idx on queuert_job j_19
                                  Index Cond: ((type_name = 'seed:pending:payment'::text) AND (priority = '-3'::integer) AND (scheduled_at < ('<timestamp>'::timestamp with time zone + '00:00:00.001'::interval)))
                      ->  Limit
                            ->  Index Only Scan using queuert_job_pending_idx on queuert_job j_20
                                  Index Cond: ((type_name = 'seed:pending:payment'::text) AND (priority = '-4'::integer) AND (scheduled_at < ('<timestamp>'::timestamp with time zone + '00:00:00.001'::interval)))
                      ->  Limit
                            ->  Index Only Scan using queuert_job_pending_idx on queuert_job j_21
                                  Index Cond: ((type_name = 'seed:pending:payment'::text) AND (priority = '-5'::integer) AND (scheduled_at < ('<timestamp>'::timestamp with time zone + '00:00:00.001'::interval)))
  InitPlan 3
    ->  Aggregate
          ->  Limit
                ->  Append
                      ->  Limit
                            ->  Index Only Scan using queuert_job_pending_idx on queuert_job j_22
                                  Index Cond: ((type_name = 'seed:pending:notify'::text) AND (priority = 5) AND (scheduled_at < ('<timestamp>'::timestamp with time zone + '00:00:00.001'::interval)))
                      ->  Limit
                            ->  Index Only Scan using queuert_job_pending_idx on queuert_job j_23
                                  Index Cond: ((type_name = 'seed:pending:notify'::text) AND (priority = 4) AND (scheduled_at < ('<timestamp>'::timestamp with time zone + '00:00:00.001'::interval)))
                      ->  Limit
                            ->  Index Only Scan using queuert_job_pending_idx on queuert_job j_24
                                  Index Cond: ((type_name = 'seed:pending:notify'::text) AND (priority = 3) AND (scheduled_at < ('<timestamp>'::timestamp with time zone + '00:00:00.001'::interval)))
                      ->  Limit
                            ->  Index Only Scan using queuert_job_pending_idx on queuert_job j_25
                                  Index Cond: ((type_name = 'seed:pending:notify'::text) AND (priority = 2) AND (scheduled_at < ('<timestamp>'::timestamp with time zone + '00:00:00.001'::interval)))
                      ->  Limit
                            ->  Index Only Scan using queuert_job_pending_idx on queuert_job j_26
                                  Index Cond: ((type_name = 'seed:pending:notify'::text) AND (priority = 1) AND (scheduled_at < ('<timestamp>'::timestamp with time zone + '00:00:00.001'::interval)))
                      ->  Limit
                            ->  Index Only Scan using queuert_job_pending_idx on queuert_job j_27
                                  Index Cond: ((type_name = 'seed:pending:notify'::text) AND (priority = 0) AND (scheduled_at < ('<timestamp>'::timestamp with time zone + '00:00:00.001'::interval)))
                      ->  Limit
                            ->  Index Only Scan using queuert_job_pending_idx on queuert_job j_28
                                  Index Cond: ((type_name = 'seed:pending:notify'::text) AND (priority = '-1'::integer) AND (scheduled_at < ('<timestamp>'::timestamp with time zone + '00:00:00.001'::interval)))
                      ->  Limit
                            ->  Index Only Scan using queuert_job_pending_idx on queuert_job j_29
                                  Index Cond: ((type_name = 'seed:pending:notify'::text) AND (priority = '-2'::integer) AND (scheduled_at < ('<timestamp>'::timestamp with time zone + '00:00:00.001'::interval)))
                      ->  Limit
                            ->  Index Only Scan using queuert_job_pending_idx on queuert_job j_30
                                  Index Cond: ((type_name = 'seed:pending:notify'::text) AND (priority = '-3'::integer) AND (scheduled_at < ('<timestamp>'::timestamp with time zone + '00:00:00.001'::interval)))
                      ->  Limit
                            ->  Index Only Scan using queuert_job_pending_idx on queuert_job j_31
                                  Index Cond: ((type_name = 'seed:pending:notify'::text) AND (priority = '-4'::integer) AND (scheduled_at < ('<timestamp>'::timestamp with time zone + '00:00:00.001'::interval)))
                      ->  Limit
                            ->  Index Only Scan using queuert_job_pending_idx on queuert_job j_32
                                  Index Cond: ((type_name = 'seed:pending:notify'::text) AND (priority = '-5'::integer) AND (scheduled_at < ('<timestamp>'::timestamp with time zone + '00:00:00.001'::interval)))
```

## countJobs/batch100

1. `dynamic`

```
Result
  InitPlan 1
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_pending_idx on queuert_job j
                      Index Cond: (type_name = 'seed:throwaway:pending'::text)
  InitPlan 2
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_pending_idx on queuert_job j_1
                      Index Cond: (type_name = 'idx:type:0'::text)
  InitPlan 3
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_pending_idx on queuert_job j_2
                      Index Cond: (type_name = 'idx:type:1'::text)
  InitPlan 4
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_pending_idx on queuert_job j_3
                      Index Cond: (type_name = 'idx:type:2'::text)
  InitPlan 5
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_pending_idx on queuert_job j_4
                      Index Cond: (type_name = 'idx:type:3'::text)
  InitPlan 6
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_pending_idx on queuert_job j_5
                      Index Cond: (type_name = 'idx:type:4'::text)
  InitPlan 7
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_pending_idx on queuert_job j_6
                      Index Cond: (type_name = 'idx:type:5'::text)
  InitPlan 8
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_pending_idx on queuert_job j_7
                      Index Cond: (type_name = 'idx:type:6'::text)
  InitPlan 9
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_pending_idx on queuert_job j_8
                      Index Cond: (type_name = 'idx:type:7'::text)
  InitPlan 10
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_pending_idx on queuert_job j_9
                      Index Cond: (type_name = 'idx:type:8'::text)
  InitPlan 11
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_pending_idx on queuert_job j_10
                      Index Cond: (type_name = 'idx:type:9'::text)
  InitPlan 12
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_pending_idx on queuert_job j_11
                      Index Cond: (type_name = 'idx:type:10'::text)
  InitPlan 13
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_pending_idx on queuert_job j_12
                      Index Cond: (type_name = 'idx:type:11'::text)
  InitPlan 14
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_pending_idx on queuert_job j_13
                      Index Cond: (type_name = 'idx:type:12'::text)
  InitPlan 15
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_pending_idx on queuert_job j_14
                      Index Cond: (type_name = 'idx:type:13'::text)
  InitPlan 16
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_pending_idx on queuert_job j_15
                      Index Cond: (type_name = 'idx:type:14'::text)
  InitPlan 17
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_pending_idx on queuert_job j_16
                      Index Cond: (type_name = 'idx:type:15'::text)
  InitPlan 18
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_pending_idx on queuert_job j_17
                      Index Cond: (type_name = 'idx:type:16'::text)
  InitPlan 19
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_pending_idx on queuert_job j_18
                      Index Cond: (type_name = 'idx:type:17'::text)
  InitPlan 20
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_pending_idx on queuert_job j_19
                      Index Cond: (type_name = 'idx:type:18'::text)
  InitPlan 21
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_pending_idx on queuert_job j_20
                      Index Cond: (type_name = 'idx:type:19'::text)
  InitPlan 22
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_pending_idx on queuert_job j_21
                      Index Cond: (type_name = 'idx:type:20'::text)
  InitPlan 23
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_pending_idx on queuert_job j_22
                      Index Cond: (type_name = 'idx:type:21'::text)
  InitPlan 24
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_pending_idx on queuert_job j_23
                      Index Cond: (type_name = 'idx:type:22'::text)
  InitPlan 25
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_pending_idx on queuert_job j_24
                      Index Cond: (type_name = 'idx:type:23'::text)
  InitPlan 26
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_pending_idx on queuert_job j_25
                      Index Cond: (type_name = 'idx:type:24'::text)
  InitPlan 27
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_pending_idx on queuert_job j_26
                      Index Cond: (type_name = 'idx:type:25'::text)
  InitPlan 28
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_pending_idx on queuert_job j_27
                      Index Cond: (type_name = 'idx:type:26'::text)
  InitPlan 29
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_pending_idx on queuert_job j_28
                      Index Cond: (type_name = 'idx:type:27'::text)
  InitPlan 30
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_pending_idx on queuert_job j_29
                      Index Cond: (type_name = 'idx:type:28'::text)
  InitPlan 31
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_pending_idx on queuert_job j_30
                      Index Cond: (type_name = 'idx:type:29'::text)
  InitPlan 32
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_pending_idx on queuert_job j_31
                      Index Cond: (type_name = 'idx:type:30'::text)
  InitPlan 33
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_pending_idx on queuert_job j_32
                      Index Cond: (type_name = 'idx:type:31'::text)
  InitPlan 34
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_pending_idx on queuert_job j_33
                      Index Cond: (type_name = 'idx:type:32'::text)
  InitPlan 35
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_pending_idx on queuert_job j_34
                      Index Cond: (type_name = 'idx:type:33'::text)
  InitPlan 36
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_pending_idx on queuert_job j_35
                      Index Cond: (type_name = 'idx:type:34'::text)
  InitPlan 37
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_pending_idx on queuert_job j_36
                      Index Cond: (type_name = 'idx:type:35'::text)
  InitPlan 38
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_pending_idx on queuert_job j_37
                      Index Cond: (type_name = 'idx:type:36'::text)
  InitPlan 39
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_pending_idx on queuert_job j_38
                      Index Cond: (type_name = 'idx:type:37'::text)
  InitPlan 40
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_pending_idx on queuert_job j_39
                      Index Cond: (type_name = 'idx:type:38'::text)
  InitPlan 41
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_pending_idx on queuert_job j_40
                      Index Cond: (type_name = 'idx:type:39'::text)
  InitPlan 42
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_pending_idx on queuert_job j_41
                      Index Cond: (type_name = 'idx:type:40'::text)
  InitPlan 43
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_pending_idx on queuert_job j_42
                      Index Cond: (type_name = 'idx:type:41'::text)
  InitPlan 44
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_pending_idx on queuert_job j_43
                      Index Cond: (type_name = 'idx:type:42'::text)
  InitPlan 45
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_pending_idx on queuert_job j_44
                      Index Cond: (type_name = 'idx:type:43'::text)
  InitPlan 46
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_pending_idx on queuert_job j_45
                      Index Cond: (type_name = 'idx:type:44'::text)
  InitPlan 47
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_pending_idx on queuert_job j_46
                      Index Cond: (type_name = 'idx:type:45'::text)
  InitPlan 48
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_pending_idx on queuert_job j_47
                      Index Cond: (type_name = 'idx:type:46'::text)
  InitPlan 49
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_pending_idx on queuert_job j_48
                      Index Cond: (type_name = 'idx:type:47'::text)
  InitPlan 50
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_pending_idx on queuert_job j_49
                      Index Cond: (type_name = 'idx:type:48'::text)
  InitPlan 51
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_pending_idx on queuert_job j_50
                      Index Cond: (type_name = 'idx:type:49'::text)
  InitPlan 52
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_pending_idx on queuert_job j_51
                      Index Cond: (type_name = 'idx:type:50'::text)
  InitPlan 53
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_pending_idx on queuert_job j_52
                      Index Cond: (type_name = 'idx:type:51'::text)
  InitPlan 54
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_pending_idx on queuert_job j_53
                      Index Cond: (type_name = 'idx:type:52'::text)
  InitPlan 55
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_pending_idx on queuert_job j_54
                      Index Cond: (type_name = 'idx:type:53'::text)
  InitPlan 56
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_pending_idx on queuert_job j_55
                      Index Cond: (type_name = 'idx:type:54'::text)
  InitPlan 57
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_pending_idx on queuert_job j_56
                      Index Cond: (type_name = 'idx:type:55'::text)
  InitPlan 58
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_pending_idx on queuert_job j_57
                      Index Cond: (type_name = 'idx:type:56'::text)
  InitPlan 59
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_pending_idx on queuert_job j_58
                      Index Cond: (type_name = 'idx:type:57'::text)
  InitPlan 60
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_pending_idx on queuert_job j_59
                      Index Cond: (type_name = 'idx:type:58'::text)
  InitPlan 61
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_pending_idx on queuert_job j_60
                      Index Cond: (type_name = 'idx:type:59'::text)
  InitPlan 62
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_pending_idx on queuert_job j_61
                      Index Cond: (type_name = 'idx:type:60'::text)
  InitPlan 63
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_pending_idx on queuert_job j_62
                      Index Cond: (type_name = 'idx:type:61'::text)
  InitPlan 64
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_pending_idx on queuert_job j_63
                      Index Cond: (type_name = 'idx:type:62'::text)
  InitPlan 65
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_pending_idx on queuert_job j_64
                      Index Cond: (type_name = 'idx:type:63'::text)
  InitPlan 66
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_pending_idx on queuert_job j_65
                      Index Cond: (type_name = 'idx:type:64'::text)
  InitPlan 67
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_pending_idx on queuert_job j_66
                      Index Cond: (type_name = 'idx:type:65'::text)
  InitPlan 68
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_pending_idx on queuert_job j_67
                      Index Cond: (type_name = 'idx:type:66'::text)
  InitPlan 69
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_pending_idx on queuert_job j_68
                      Index Cond: (type_name = 'idx:type:67'::text)
  InitPlan 70
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_pending_idx on queuert_job j_69
                      Index Cond: (type_name = 'idx:type:68'::text)
  InitPlan 71
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_pending_idx on queuert_job j_70
                      Index Cond: (type_name = 'idx:type:69'::text)
  InitPlan 72
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_pending_idx on queuert_job j_71
                      Index Cond: (type_name = 'idx:type:70'::text)
  InitPlan 73
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_pending_idx on queuert_job j_72
                      Index Cond: (type_name = 'idx:type:71'::text)
  InitPlan 74
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_pending_idx on queuert_job j_73
                      Index Cond: (type_name = 'idx:type:72'::text)
  InitPlan 75
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_pending_idx on queuert_job j_74
                      Index Cond: (type_name = 'idx:type:73'::text)
  InitPlan 76
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_pending_idx on queuert_job j_75
                      Index Cond: (type_name = 'idx:type:74'::text)
  InitPlan 77
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_pending_idx on queuert_job j_76
                      Index Cond: (type_name = 'idx:type:75'::text)
  InitPlan 78
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_pending_idx on queuert_job j_77
                      Index Cond: (type_name = 'idx:type:76'::text)
  InitPlan 79
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_pending_idx on queuert_job j_78
                      Index Cond: (type_name = 'idx:type:77'::text)
  InitPlan 80
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_pending_idx on queuert_job j_79
                      Index Cond: (type_name = 'idx:type:78'::text)
  InitPlan 81
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_pending_idx on queuert_job j_80
                      Index Cond: (type_name = 'idx:type:79'::text)
  InitPlan 82
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_pending_idx on queuert_job j_81
                      Index Cond: (type_name = 'idx:type:80'::text)
  InitPlan 83
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_pending_idx on queuert_job j_82
                      Index Cond: (type_name = 'idx:type:81'::text)
  InitPlan 84
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_pending_idx on queuert_job j_83
                      Index Cond: (type_name = 'idx:type:82'::text)
  InitPlan 85
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_pending_idx on queuert_job j_84
                      Index Cond: (type_name = 'idx:type:83'::text)
  InitPlan 86
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_pending_idx on queuert_job j_85
                      Index Cond: (type_name = 'idx:type:84'::text)
  InitPlan 87
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_pending_idx on queuert_job j_86
                      Index Cond: (type_name = 'idx:type:85'::text)
  InitPlan 88
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_pending_idx on queuert_job j_87
                      Index Cond: (type_name = 'idx:type:86'::text)
  InitPlan 89
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_pending_idx on queuert_job j_88
                      Index Cond: (type_name = 'idx:type:87'::text)
  InitPlan 90
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_pending_idx on queuert_job j_89
                      Index Cond: (type_name = 'idx:type:88'::text)
  InitPlan 91
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_pending_idx on queuert_job j_90
                      Index Cond: (type_name = 'idx:type:89'::text)
  InitPlan 92
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_pending_idx on queuert_job j_91
                      Index Cond: (type_name = 'idx:type:90'::text)
  InitPlan 93
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_pending_idx on queuert_job j_92
                      Index Cond: (type_name = 'idx:type:91'::text)
  InitPlan 94
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_pending_idx on queuert_job j_93
                      Index Cond: (type_name = 'idx:type:92'::text)
  InitPlan 95
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_pending_idx on queuert_job j_94
                      Index Cond: (type_name = 'idx:type:93'::text)
  InitPlan 96
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_pending_idx on queuert_job j_95
                      Index Cond: (type_name = 'idx:type:94'::text)
  InitPlan 97
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_pending_idx on queuert_job j_96
                      Index Cond: (type_name = 'idx:type:95'::text)
  InitPlan 98
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_pending_idx on queuert_job j_97
                      Index Cond: (type_name = 'idx:type:96'::text)
  InitPlan 99
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_pending_idx on queuert_job j_98
                      Index Cond: (type_name = 'idx:type:97'::text)
  InitPlan 100
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_pending_idx on queuert_job j_99
                      Index Cond: (type_name = 'idx:type:98'::text)
```

## countJobs/failingBatch100

1. `dynamic`

```
Result
  InitPlan 1
    ->  Aggregate
          ->  Limit
                ->  Bitmap Heap Scan on queuert_job j
                      Recheck Cond: ((type_name = 'seed:retried'::text) AND (consecutive_failures > 0))
                      Filter: (consecutive_failures >= 1)
                      ->  Bitmap Index Scan on queuert_job_failing_idx
                            Index Cond: (type_name = 'seed:retried'::text)
  InitPlan 2
    ->  Aggregate
          ->  Limit
                ->  Bitmap Heap Scan on queuert_job j_1
                      Recheck Cond: ((type_name = 'seed:bg:0'::text) AND (consecutive_failures > 0))
                      Filter: (consecutive_failures >= 2)
                      ->  Bitmap Index Scan on queuert_job_failing_idx
                            Index Cond: (type_name = 'seed:bg:0'::text)
  InitPlan 3
    ->  Aggregate
          ->  Limit
                ->  Bitmap Heap Scan on queuert_job j_2
                      Recheck Cond: ((type_name = 'seed:bg:1'::text) AND (consecutive_failures > 0))
                      Filter: (consecutive_failures >= 2)
                      ->  Bitmap Index Scan on queuert_job_failing_idx
                            Index Cond: (type_name = 'seed:bg:1'::text)
  InitPlan 4
    ->  Aggregate
          ->  Limit
                ->  Bitmap Heap Scan on queuert_job j_3
                      Recheck Cond: ((type_name = 'seed:bg:2'::text) AND (consecutive_failures > 0))
                      Filter: (consecutive_failures >= 2)
                      ->  Bitmap Index Scan on queuert_job_failing_idx
                            Index Cond: (type_name = 'seed:bg:2'::text)
  InitPlan 5
    ->  Aggregate
          ->  Limit
                ->  Bitmap Heap Scan on queuert_job j_4
                      Recheck Cond: ((type_name = 'seed:bg:3'::text) AND (consecutive_failures > 0))
                      Filter: (consecutive_failures >= 2)
                      ->  Bitmap Index Scan on queuert_job_failing_idx
                            Index Cond: (type_name = 'seed:bg:3'::text)
  InitPlan 6
    ->  Aggregate
          ->  Limit
                ->  Bitmap Heap Scan on queuert_job j_5
                      Recheck Cond: ((type_name = 'seed:bg:4'::text) AND (consecutive_failures > 0))
                      Filter: (consecutive_failures >= 2)
                      ->  Bitmap Index Scan on queuert_job_failing_idx
                            Index Cond: (type_name = 'seed:bg:4'::text)
  InitPlan 7
    ->  Aggregate
          ->  Limit
                ->  Bitmap Heap Scan on queuert_job j_6
                      Recheck Cond: ((type_name = 'seed:bg:5'::text) AND (consecutive_failures > 0))
                      Filter: (consecutive_failures >= 2)
                      ->  Bitmap Index Scan on queuert_job_failing_idx
                            Index Cond: (type_name = 'seed:bg:5'::text)
  InitPlan 8
    ->  Aggregate
          ->  Limit
                ->  Bitmap Heap Scan on queuert_job j_7
                      Recheck Cond: ((type_name = 'seed:bg:6'::text) AND (consecutive_failures > 0))
                      Filter: (consecutive_failures >= 2)
                      ->  Bitmap Index Scan on queuert_job_failing_idx
                            Index Cond: (type_name = 'seed:bg:6'::text)
  InitPlan 9
    ->  Aggregate
          ->  Limit
                ->  Bitmap Heap Scan on queuert_job j_8
                      Recheck Cond: ((type_name = 'seed:bg:7'::text) AND (consecutive_failures > 0))
                      Filter: (consecutive_failures >= 2)
                      ->  Bitmap Index Scan on queuert_job_failing_idx
                            Index Cond: (type_name = 'seed:bg:7'::text)
  InitPlan 10
    ->  Aggregate
          ->  Limit
                ->  Bitmap Heap Scan on queuert_job j_9
                      Recheck Cond: ((type_name = 'seed:bg:8'::text) AND (consecutive_failures > 0))
                      Filter: (consecutive_failures >= 2)
                      ->  Bitmap Index Scan on queuert_job_failing_idx
                            Index Cond: (type_name = 'seed:bg:8'::text)
  InitPlan 11
    ->  Aggregate
          ->  Limit
                ->  Bitmap Heap Scan on queuert_job j_10
                      Recheck Cond: ((type_name = 'seed:bg:9'::text) AND (consecutive_failures > 0))
                      Filter: (consecutive_failures >= 2)
                      ->  Bitmap Index Scan on queuert_job_failing_idx
                            Index Cond: (type_name = 'seed:bg:9'::text)
  InitPlan 12
    ->  Aggregate
          ->  Limit
                ->  Bitmap Heap Scan on queuert_job j_11
                      Recheck Cond: ((type_name = 'seed:bg:10'::text) AND (consecutive_failures > 0))
                      Filter: (consecutive_failures >= 2)
                      ->  Bitmap Index Scan on queuert_job_failing_idx
                            Index Cond: (type_name = 'seed:bg:10'::text)
  InitPlan 13
    ->  Aggregate
          ->  Limit
                ->  Bitmap Heap Scan on queuert_job j_12
                      Recheck Cond: ((type_name = 'seed:bg:11'::text) AND (consecutive_failures > 0))
                      Filter: (consecutive_failures >= 2)
                      ->  Bitmap Index Scan on queuert_job_failing_idx
                            Index Cond: (type_name = 'seed:bg:11'::text)
  InitPlan 14
    ->  Aggregate
          ->  Limit
                ->  Bitmap Heap Scan on queuert_job j_13
                      Recheck Cond: ((type_name = 'seed:bg:12'::text) AND (consecutive_failures > 0))
                      Filter: (consecutive_failures >= 2)
                      ->  Bitmap Index Scan on queuert_job_failing_idx
                            Index Cond: (type_name = 'seed:bg:12'::text)
  InitPlan 15
    ->  Aggregate
          ->  Limit
                ->  Bitmap Heap Scan on queuert_job j_14
                      Recheck Cond: ((type_name = 'seed:bg:13'::text) AND (consecutive_failures > 0))
                      Filter: (consecutive_failures >= 2)
                      ->  Bitmap Index Scan on queuert_job_failing_idx
                            Index Cond: (type_name = 'seed:bg:13'::text)
  InitPlan 16
    ->  Aggregate
          ->  Limit
                ->  Bitmap Heap Scan on queuert_job j_15
                      Recheck Cond: ((type_name = 'seed:bg:14'::text) AND (consecutive_failures > 0))
                      Filter: (consecutive_failures >= 2)
                      ->  Bitmap Index Scan on queuert_job_failing_idx
                            Index Cond: (type_name = 'seed:bg:14'::text)
  InitPlan 17
    ->  Aggregate
          ->  Limit
                ->  Index Scan using queuert_job_failing_idx on queuert_job j_16
                      Index Cond: (type_name = 'seed:bg:15'::text)
                      Filter: (consecutive_failures >= 2)
  InitPlan 18
    ->  Aggregate
          ->  Limit
                ->  Index Scan using queuert_job_failing_idx on queuert_job j_17
                      Index Cond: (type_name = 'seed:bg:16'::text)
                      Filter: (consecutive_failures >= 2)
  InitPlan 19
    ->  Aggregate
          ->  Limit
                ->  Index Scan using queuert_job_failing_idx on queuert_job j_18
                      Index Cond: (type_name = 'seed:bg:17'::text)
                      Filter: (consecutive_failures >= 2)
  InitPlan 20
    ->  Aggregate
          ->  Limit
                ->  Index Scan using queuert_job_failing_idx on queuert_job j_19
                      Index Cond: (type_name = 'seed:bg:18'::text)
                      Filter: (consecutive_failures >= 2)
  InitPlan 21
    ->  Aggregate
          ->  Limit
                ->  Index Scan using queuert_job_failing_idx on queuert_job j_20
                      Index Cond: (type_name = 'seed:bg:19'::text)
                      Filter: (consecutive_failures >= 2)
  InitPlan 22
    ->  Aggregate
          ->  Limit
                ->  Index Scan using queuert_job_failing_idx on queuert_job j_21
                      Index Cond: (type_name = 'idx:type:0'::text)
                      Filter: (consecutive_failures >= 1)
  InitPlan 23
    ->  Aggregate
          ->  Limit
                ->  Index Scan using queuert_job_failing_idx on queuert_job j_22
                      Index Cond: (type_name = 'idx:type:1'::text)
                      Filter: (consecutive_failures >= 1)
  InitPlan 24
    ->  Aggregate
          ->  Limit
                ->  Index Scan using queuert_job_failing_idx on queuert_job j_23
                      Index Cond: (type_name = 'idx:type:2'::text)
                      Filter: (consecutive_failures >= 1)
  InitPlan 25
    ->  Aggregate
          ->  Limit
                ->  Index Scan using queuert_job_failing_idx on queuert_job j_24
                      Index Cond: (type_name = 'idx:type:3'::text)
                      Filter: (consecutive_failures >= 1)
  InitPlan 26
    ->  Aggregate
          ->  Limit
                ->  Index Scan using queuert_job_failing_idx on queuert_job j_25
                      Index Cond: (type_name = 'idx:type:4'::text)
                      Filter: (consecutive_failures >= 1)
  InitPlan 27
    ->  Aggregate
          ->  Limit
                ->  Index Scan using queuert_job_failing_idx on queuert_job j_26
                      Index Cond: (type_name = 'idx:type:5'::text)
                      Filter: (consecutive_failures >= 1)
  InitPlan 28
    ->  Aggregate
          ->  Limit
                ->  Index Scan using queuert_job_failing_idx on queuert_job j_27
                      Index Cond: (type_name = 'idx:type:6'::text)
                      Filter: (consecutive_failures >= 1)
  InitPlan 29
    ->  Aggregate
          ->  Limit
                ->  Index Scan using queuert_job_failing_idx on queuert_job j_28
                      Index Cond: (type_name = 'idx:type:7'::text)
                      Filter: (consecutive_failures >= 1)
  InitPlan 30
    ->  Aggregate
          ->  Limit
                ->  Index Scan using queuert_job_failing_idx on queuert_job j_29
                      Index Cond: (type_name = 'idx:type:8'::text)
                      Filter: (consecutive_failures >= 1)
  InitPlan 31
    ->  Aggregate
          ->  Limit
                ->  Index Scan using queuert_job_failing_idx on queuert_job j_30
                      Index Cond: (type_name = 'idx:type:9'::text)
                      Filter: (consecutive_failures >= 1)
  InitPlan 32
    ->  Aggregate
          ->  Limit
                ->  Index Scan using queuert_job_failing_idx on queuert_job j_31
                      Index Cond: (type_name = 'idx:type:10'::text)
                      Filter: (consecutive_failures >= 1)
  InitPlan 33
    ->  Aggregate
          ->  Limit
                ->  Index Scan using queuert_job_failing_idx on queuert_job j_32
                      Index Cond: (type_name = 'idx:type:11'::text)
                      Filter: (consecutive_failures >= 1)
  InitPlan 34
    ->  Aggregate
          ->  Limit
                ->  Index Scan using queuert_job_failing_idx on queuert_job j_33
                      Index Cond: (type_name = 'idx:type:12'::text)
                      Filter: (consecutive_failures >= 1)
  InitPlan 35
    ->  Aggregate
          ->  Limit
                ->  Index Scan using queuert_job_failing_idx on queuert_job j_34
                      Index Cond: (type_name = 'idx:type:13'::text)
                      Filter: (consecutive_failures >= 1)
  InitPlan 36
    ->  Aggregate
          ->  Limit
                ->  Index Scan using queuert_job_failing_idx on queuert_job j_35
                      Index Cond: (type_name = 'idx:type:14'::text)
                      Filter: (consecutive_failures >= 1)
  InitPlan 37
    ->  Aggregate
          ->  Limit
                ->  Index Scan using queuert_job_failing_idx on queuert_job j_36
                      Index Cond: (type_name = 'idx:type:15'::text)
                      Filter: (consecutive_failures >= 1)
  InitPlan 38
    ->  Aggregate
          ->  Limit
                ->  Index Scan using queuert_job_failing_idx on queuert_job j_37
                      Index Cond: (type_name = 'idx:type:16'::text)
                      Filter: (consecutive_failures >= 1)
  InitPlan 39
    ->  Aggregate
          ->  Limit
                ->  Index Scan using queuert_job_failing_idx on queuert_job j_38
                      Index Cond: (type_name = 'idx:type:17'::text)
                      Filter: (consecutive_failures >= 1)
  InitPlan 40
    ->  Aggregate
          ->  Limit
                ->  Index Scan using queuert_job_failing_idx on queuert_job j_39
                      Index Cond: (type_name = 'idx:type:18'::text)
                      Filter: (consecutive_failures >= 1)
  InitPlan 41
    ->  Aggregate
          ->  Limit
                ->  Index Scan using queuert_job_failing_idx on queuert_job j_40
                      Index Cond: (type_name = 'idx:type:19'::text)
                      Filter: (consecutive_failures >= 1)
  InitPlan 42
    ->  Aggregate
          ->  Limit
                ->  Index Scan using queuert_job_failing_idx on queuert_job j_41
                      Index Cond: (type_name = 'idx:type:20'::text)
                      Filter: (consecutive_failures >= 1)
  InitPlan 43
    ->  Aggregate
          ->  Limit
                ->  Index Scan using queuert_job_failing_idx on queuert_job j_42
                      Index Cond: (type_name = 'idx:type:21'::text)
                      Filter: (consecutive_failures >= 1)
  InitPlan 44
    ->  Aggregate
          ->  Limit
                ->  Index Scan using queuert_job_failing_idx on queuert_job j_43
                      Index Cond: (type_name = 'idx:type:22'::text)
                      Filter: (consecutive_failures >= 1)
  InitPlan 45
    ->  Aggregate
          ->  Limit
                ->  Index Scan using queuert_job_failing_idx on queuert_job j_44
                      Index Cond: (type_name = 'idx:type:23'::text)
                      Filter: (consecutive_failures >= 1)
  InitPlan 46
    ->  Aggregate
          ->  Limit
                ->  Index Scan using queuert_job_failing_idx on queuert_job j_45
                      Index Cond: (type_name = 'idx:type:24'::text)
                      Filter: (consecutive_failures >= 1)
  InitPlan 47
    ->  Aggregate
          ->  Limit
                ->  Index Scan using queuert_job_failing_idx on queuert_job j_46
                      Index Cond: (type_name = 'idx:type:25'::text)
                      Filter: (consecutive_failures >= 1)
  InitPlan 48
    ->  Aggregate
          ->  Limit
                ->  Index Scan using queuert_job_failing_idx on queuert_job j_47
                      Index Cond: (type_name = 'idx:type:26'::text)
                      Filter: (consecutive_failures >= 1)
  InitPlan 49
    ->  Aggregate
          ->  Limit
                ->  Index Scan using queuert_job_failing_idx on queuert_job j_48
                      Index Cond: (type_name = 'idx:type:27'::text)
                      Filter: (consecutive_failures >= 1)
  InitPlan 50
    ->  Aggregate
          ->  Limit
                ->  Index Scan using queuert_job_failing_idx on queuert_job j_49
                      Index Cond: (type_name = 'idx:type:28'::text)
                      Filter: (consecutive_failures >= 1)
  InitPlan 51
    ->  Aggregate
          ->  Limit
                ->  Index Scan using queuert_job_failing_idx on queuert_job j_50
                      Index Cond: (type_name = 'idx:type:29'::text)
                      Filter: (consecutive_failures >= 1)
  InitPlan 52
    ->  Aggregate
          ->  Limit
                ->  Index Scan using queuert_job_failing_idx on queuert_job j_51
                      Index Cond: (type_name = 'idx:type:30'::text)
                      Filter: (consecutive_failures >= 1)
  InitPlan 53
    ->  Aggregate
          ->  Limit
                ->  Index Scan using queuert_job_failing_idx on queuert_job j_52
                      Index Cond: (type_name = 'idx:type:31'::text)
                      Filter: (consecutive_failures >= 1)
  InitPlan 54
    ->  Aggregate
          ->  Limit
                ->  Index Scan using queuert_job_failing_idx on queuert_job j_53
                      Index Cond: (type_name = 'idx:type:32'::text)
                      Filter: (consecutive_failures >= 1)
  InitPlan 55
    ->  Aggregate
          ->  Limit
                ->  Index Scan using queuert_job_failing_idx on queuert_job j_54
                      Index Cond: (type_name = 'idx:type:33'::text)
                      Filter: (consecutive_failures >= 1)
  InitPlan 56
    ->  Aggregate
          ->  Limit
                ->  Index Scan using queuert_job_failing_idx on queuert_job j_55
                      Index Cond: (type_name = 'idx:type:34'::text)
                      Filter: (consecutive_failures >= 1)
  InitPlan 57
    ->  Aggregate
          ->  Limit
                ->  Index Scan using queuert_job_failing_idx on queuert_job j_56
                      Index Cond: (type_name = 'idx:type:35'::text)
                      Filter: (consecutive_failures >= 1)
  InitPlan 58
    ->  Aggregate
          ->  Limit
                ->  Index Scan using queuert_job_failing_idx on queuert_job j_57
                      Index Cond: (type_name = 'idx:type:36'::text)
                      Filter: (consecutive_failures >= 1)
  InitPlan 59
    ->  Aggregate
          ->  Limit
                ->  Index Scan using queuert_job_failing_idx on queuert_job j_58
                      Index Cond: (type_name = 'idx:type:37'::text)
                      Filter: (consecutive_failures >= 1)
  InitPlan 60
    ->  Aggregate
          ->  Limit
                ->  Index Scan using queuert_job_failing_idx on queuert_job j_59
                      Index Cond: (type_name = 'idx:type:38'::text)
                      Filter: (consecutive_failures >= 1)
  InitPlan 61
    ->  Aggregate
          ->  Limit
                ->  Index Scan using queuert_job_failing_idx on queuert_job j_60
                      Index Cond: (type_name = 'idx:type:39'::text)
                      Filter: (consecutive_failures >= 1)
  InitPlan 62
    ->  Aggregate
          ->  Limit
                ->  Index Scan using queuert_job_failing_idx on queuert_job j_61
                      Index Cond: (type_name = 'idx:type:40'::text)
                      Filter: (consecutive_failures >= 1)
  InitPlan 63
    ->  Aggregate
          ->  Limit
                ->  Index Scan using queuert_job_failing_idx on queuert_job j_62
                      Index Cond: (type_name = 'idx:type:41'::text)
                      Filter: (consecutive_failures >= 1)
  InitPlan 64
    ->  Aggregate
          ->  Limit
                ->  Index Scan using queuert_job_failing_idx on queuert_job j_63
                      Index Cond: (type_name = 'idx:type:42'::text)
                      Filter: (consecutive_failures >= 1)
  InitPlan 65
    ->  Aggregate
          ->  Limit
                ->  Index Scan using queuert_job_failing_idx on queuert_job j_64
                      Index Cond: (type_name = 'idx:type:43'::text)
                      Filter: (consecutive_failures >= 1)
  InitPlan 66
    ->  Aggregate
          ->  Limit
                ->  Index Scan using queuert_job_failing_idx on queuert_job j_65
                      Index Cond: (type_name = 'idx:type:44'::text)
                      Filter: (consecutive_failures >= 1)
  InitPlan 67
    ->  Aggregate
          ->  Limit
                ->  Index Scan using queuert_job_failing_idx on queuert_job j_66
                      Index Cond: (type_name = 'idx:type:45'::text)
                      Filter: (consecutive_failures >= 1)
  InitPlan 68
    ->  Aggregate
          ->  Limit
                ->  Index Scan using queuert_job_failing_idx on queuert_job j_67
                      Index Cond: (type_name = 'idx:type:46'::text)
                      Filter: (consecutive_failures >= 1)
  InitPlan 69
    ->  Aggregate
          ->  Limit
                ->  Index Scan using queuert_job_failing_idx on queuert_job j_68
                      Index Cond: (type_name = 'idx:type:47'::text)
                      Filter: (consecutive_failures >= 1)
  InitPlan 70
    ->  Aggregate
          ->  Limit
                ->  Index Scan using queuert_job_failing_idx on queuert_job j_69
                      Index Cond: (type_name = 'idx:type:48'::text)
                      Filter: (consecutive_failures >= 1)
  InitPlan 71
    ->  Aggregate
          ->  Limit
                ->  Index Scan using queuert_job_failing_idx on queuert_job j_70
                      Index Cond: (type_name = 'idx:type:49'::text)
                      Filter: (consecutive_failures >= 1)
  InitPlan 72
    ->  Aggregate
          ->  Limit
                ->  Index Scan using queuert_job_failing_idx on queuert_job j_71
                      Index Cond: (type_name = 'idx:type:50'::text)
                      Filter: (consecutive_failures >= 1)
  InitPlan 73
    ->  Aggregate
          ->  Limit
                ->  Index Scan using queuert_job_failing_idx on queuert_job j_72
                      Index Cond: (type_name = 'idx:type:51'::text)
                      Filter: (consecutive_failures >= 1)
  InitPlan 74
    ->  Aggregate
          ->  Limit
                ->  Index Scan using queuert_job_failing_idx on queuert_job j_73
                      Index Cond: (type_name = 'idx:type:52'::text)
                      Filter: (consecutive_failures >= 1)
  InitPlan 75
    ->  Aggregate
          ->  Limit
                ->  Index Scan using queuert_job_failing_idx on queuert_job j_74
                      Index Cond: (type_name = 'idx:type:53'::text)
                      Filter: (consecutive_failures >= 1)
  InitPlan 76
    ->  Aggregate
          ->  Limit
                ->  Index Scan using queuert_job_failing_idx on queuert_job j_75
                      Index Cond: (type_name = 'idx:type:54'::text)
                      Filter: (consecutive_failures >= 1)
  InitPlan 77
    ->  Aggregate
          ->  Limit
                ->  Index Scan using queuert_job_failing_idx on queuert_job j_76
                      Index Cond: (type_name = 'idx:type:55'::text)
                      Filter: (consecutive_failures >= 1)
  InitPlan 78
    ->  Aggregate
          ->  Limit
                ->  Index Scan using queuert_job_failing_idx on queuert_job j_77
                      Index Cond: (type_name = 'idx:type:56'::text)
                      Filter: (consecutive_failures >= 1)
  InitPlan 79
    ->  Aggregate
          ->  Limit
                ->  Index Scan using queuert_job_failing_idx on queuert_job j_78
                      Index Cond: (type_name = 'idx:type:57'::text)
                      Filter: (consecutive_failures >= 1)
  InitPlan 80
    ->  Aggregate
          ->  Limit
                ->  Index Scan using queuert_job_failing_idx on queuert_job j_79
                      Index Cond: (type_name = 'idx:type:58'::text)
                      Filter: (consecutive_failures >= 1)
  InitPlan 81
    ->  Aggregate
          ->  Limit
                ->  Index Scan using queuert_job_failing_idx on queuert_job j_80
                      Index Cond: (type_name = 'idx:type:59'::text)
                      Filter: (consecutive_failures >= 1)
  InitPlan 82
    ->  Aggregate
          ->  Limit
                ->  Index Scan using queuert_job_failing_idx on queuert_job j_81
                      Index Cond: (type_name = 'idx:type:60'::text)
                      Filter: (consecutive_failures >= 1)
  InitPlan 83
    ->  Aggregate
          ->  Limit
                ->  Index Scan using queuert_job_failing_idx on queuert_job j_82
                      Index Cond: (type_name = 'idx:type:61'::text)
                      Filter: (consecutive_failures >= 1)
  InitPlan 84
    ->  Aggregate
          ->  Limit
                ->  Index Scan using queuert_job_failing_idx on queuert_job j_83
                      Index Cond: (type_name = 'idx:type:62'::text)
                      Filter: (consecutive_failures >= 1)
  InitPlan 85
    ->  Aggregate
          ->  Limit
                ->  Index Scan using queuert_job_failing_idx on queuert_job j_84
                      Index Cond: (type_name = 'idx:type:63'::text)
                      Filter: (consecutive_failures >= 1)
  InitPlan 86
    ->  Aggregate
          ->  Limit
                ->  Index Scan using queuert_job_failing_idx on queuert_job j_85
                      Index Cond: (type_name = 'idx:type:64'::text)
                      Filter: (consecutive_failures >= 1)
  InitPlan 87
    ->  Aggregate
          ->  Limit
                ->  Index Scan using queuert_job_failing_idx on queuert_job j_86
                      Index Cond: (type_name = 'idx:type:65'::text)
                      Filter: (consecutive_failures >= 1)
  InitPlan 88
    ->  Aggregate
          ->  Limit
                ->  Index Scan using queuert_job_failing_idx on queuert_job j_87
                      Index Cond: (type_name = 'idx:type:66'::text)
                      Filter: (consecutive_failures >= 1)
  InitPlan 89
    ->  Aggregate
          ->  Limit
                ->  Index Scan using queuert_job_failing_idx on queuert_job j_88
                      Index Cond: (type_name = 'idx:type:67'::text)
                      Filter: (consecutive_failures >= 1)
  InitPlan 90
    ->  Aggregate
          ->  Limit
                ->  Index Scan using queuert_job_failing_idx on queuert_job j_89
                      Index Cond: (type_name = 'idx:type:68'::text)
                      Filter: (consecutive_failures >= 1)
  InitPlan 91
    ->  Aggregate
          ->  Limit
                ->  Index Scan using queuert_job_failing_idx on queuert_job j_90
                      Index Cond: (type_name = 'idx:type:69'::text)
                      Filter: (consecutive_failures >= 1)
  InitPlan 92
    ->  Aggregate
          ->  Limit
                ->  Index Scan using queuert_job_failing_idx on queuert_job j_91
                      Index Cond: (type_name = 'idx:type:70'::text)
                      Filter: (consecutive_failures >= 1)
  InitPlan 93
    ->  Aggregate
          ->  Limit
                ->  Index Scan using queuert_job_failing_idx on queuert_job j_92
                      Index Cond: (type_name = 'idx:type:71'::text)
                      Filter: (consecutive_failures >= 1)
  InitPlan 94
    ->  Aggregate
          ->  Limit
                ->  Index Scan using queuert_job_failing_idx on queuert_job j_93
                      Index Cond: (type_name = 'idx:type:72'::text)
                      Filter: (consecutive_failures >= 1)
  InitPlan 95
    ->  Aggregate
          ->  Limit
                ->  Index Scan using queuert_job_failing_idx on queuert_job j_94
                      Index Cond: (type_name = 'idx:type:73'::text)
                      Filter: (consecutive_failures >= 1)
  InitPlan 96
    ->  Aggregate
          ->  Limit
                ->  Index Scan using queuert_job_failing_idx on queuert_job j_95
                      Index Cond: (type_name = 'idx:type:74'::text)
                      Filter: (consecutive_failures >= 1)
  InitPlan 97
    ->  Aggregate
          ->  Limit
                ->  Index Scan using queuert_job_failing_idx on queuert_job j_96
                      Index Cond: (type_name = 'idx:type:75'::text)
                      Filter: (consecutive_failures >= 1)
  InitPlan 98
    ->  Aggregate
          ->  Limit
                ->  Index Scan using queuert_job_failing_idx on queuert_job j_97
                      Index Cond: (type_name = 'idx:type:76'::text)
                      Filter: (consecutive_failures >= 1)
  InitPlan 99
    ->  Aggregate
          ->  Limit
                ->  Index Scan using queuert_job_failing_idx on queuert_job j_98
                      Index Cond: (type_name = 'idx:type:77'::text)
                      Filter: (consecutive_failures >= 1)
  InitPlan 100
    ->  Aggregate
          ->  Limit
                ->  Index Scan using queuert_job_failing_idx on queuert_job j_99
                      Index Cond: (type_name = 'idx:type:78'::text)
                      Filter: (consecutive_failures >= 1)
```

## countWorkers/default

1. `dynamic`

```
Result
  InitPlan 1
    ->  Aggregate
          ->  Limit
                ->  Seq Scan on queuert_worker w
                      Filter: (lease_until > statement_timestamp())
  InitPlan 2
    ->  Aggregate
          ->  Limit
                ->  Seq Scan on queuert_worker w_1
                      Filter: (lease_until <= statement_timestamp())
```

## countWorkers/typeName

1. `dynamic`

```
Result
  InitPlan 1
    ->  Aggregate
          ->  Limit
                ->  Seq Scan on queuert_worker w
                      Filter: (('seed:pending:order'::text = ANY (type_names)) AND (lease_until > statement_timestamp()))
  InitPlan 2
    ->  Aggregate
          ->  Limit
                ->  Seq Scan on queuert_worker w_1
                      Filter: (('seed:pending:order'::text = ANY (type_names)) AND (lease_until <= statement_timestamp()))
  InitPlan 3
    ->  Aggregate
          ->  Limit
                ->  Seq Scan on queuert_worker w_2
                      Filter: (('seed:pending:payment'::text = ANY (type_names)) AND (lease_until > statement_timestamp()))
  InitPlan 4
    ->  Aggregate
          ->  Limit
                ->  Seq Scan on queuert_worker w_3
                      Filter: (('seed:pending:payment'::text = ANY (type_names)) AND (lease_until <= statement_timestamp()))
  InitPlan 5
    ->  Aggregate
          ->  Limit
                ->  Seq Scan on queuert_worker w_4
                      Filter: (('seed:pending:notify'::text = ANY (type_names)) AND (lease_until > statement_timestamp()))
  InitPlan 6
    ->  Aggregate
          ->  Limit
                ->  Seq Scan on queuert_worker w_5
                      Filter: (('seed:pending:notify'::text = ANY (type_names)) AND (lease_until <= statement_timestamp()))
```

## countWorkers/batch100

1. `dynamic`

```
Result
  InitPlan 1
    ->  Aggregate
          ->  Limit
                ->  Seq Scan on queuert_worker w
                      Filter: (('seed:throwaway:pending'::text = ANY (type_names)) AND (lease_until > statement_timestamp()))
  InitPlan 2
    ->  Aggregate
          ->  Limit
                ->  Seq Scan on queuert_worker w_1
                      Filter: (('idx:type:0'::text = ANY (type_names)) AND (lease_until > statement_timestamp()))
  InitPlan 3
    ->  Aggregate
          ->  Limit
                ->  Seq Scan on queuert_worker w_2
                      Filter: (('idx:type:1'::text = ANY (type_names)) AND (lease_until > statement_timestamp()))
  InitPlan 4
    ->  Aggregate
          ->  Limit
                ->  Seq Scan on queuert_worker w_3
                      Filter: (('idx:type:2'::text = ANY (type_names)) AND (lease_until > statement_timestamp()))
  InitPlan 5
    ->  Aggregate
          ->  Limit
                ->  Seq Scan on queuert_worker w_4
                      Filter: (('idx:type:3'::text = ANY (type_names)) AND (lease_until > statement_timestamp()))
  InitPlan 6
    ->  Aggregate
          ->  Limit
                ->  Seq Scan on queuert_worker w_5
                      Filter: (('idx:type:4'::text = ANY (type_names)) AND (lease_until > statement_timestamp()))
  InitPlan 7
    ->  Aggregate
          ->  Limit
                ->  Seq Scan on queuert_worker w_6
                      Filter: (('idx:type:5'::text = ANY (type_names)) AND (lease_until > statement_timestamp()))
  InitPlan 8
    ->  Aggregate
          ->  Limit
                ->  Seq Scan on queuert_worker w_7
                      Filter: (('idx:type:6'::text = ANY (type_names)) AND (lease_until > statement_timestamp()))
  InitPlan 9
    ->  Aggregate
          ->  Limit
                ->  Seq Scan on queuert_worker w_8
                      Filter: (('idx:type:7'::text = ANY (type_names)) AND (lease_until > statement_timestamp()))
  InitPlan 10
    ->  Aggregate
          ->  Limit
                ->  Seq Scan on queuert_worker w_9
                      Filter: (('idx:type:8'::text = ANY (type_names)) AND (lease_until > statement_timestamp()))
  InitPlan 11
    ->  Aggregate
          ->  Limit
                ->  Seq Scan on queuert_worker w_10
                      Filter: (('idx:type:9'::text = ANY (type_names)) AND (lease_until > statement_timestamp()))
  InitPlan 12
    ->  Aggregate
          ->  Limit
                ->  Seq Scan on queuert_worker w_11
                      Filter: (('idx:type:10'::text = ANY (type_names)) AND (lease_until > statement_timestamp()))
  InitPlan 13
    ->  Aggregate
          ->  Limit
                ->  Seq Scan on queuert_worker w_12
                      Filter: (('idx:type:11'::text = ANY (type_names)) AND (lease_until > statement_timestamp()))
  InitPlan 14
    ->  Aggregate
          ->  Limit
                ->  Seq Scan on queuert_worker w_13
                      Filter: (('idx:type:12'::text = ANY (type_names)) AND (lease_until > statement_timestamp()))
  InitPlan 15
    ->  Aggregate
          ->  Limit
                ->  Seq Scan on queuert_worker w_14
                      Filter: (('idx:type:13'::text = ANY (type_names)) AND (lease_until > statement_timestamp()))
  InitPlan 16
    ->  Aggregate
          ->  Limit
                ->  Seq Scan on queuert_worker w_15
                      Filter: (('idx:type:14'::text = ANY (type_names)) AND (lease_until > statement_timestamp()))
  InitPlan 17
    ->  Aggregate
          ->  Limit
                ->  Seq Scan on queuert_worker w_16
                      Filter: (('idx:type:15'::text = ANY (type_names)) AND (lease_until > statement_timestamp()))
  InitPlan 18
    ->  Aggregate
          ->  Limit
                ->  Seq Scan on queuert_worker w_17
                      Filter: (('idx:type:16'::text = ANY (type_names)) AND (lease_until > statement_timestamp()))
  InitPlan 19
    ->  Aggregate
          ->  Limit
                ->  Seq Scan on queuert_worker w_18
                      Filter: (('idx:type:17'::text = ANY (type_names)) AND (lease_until > statement_timestamp()))
  InitPlan 20
    ->  Aggregate
          ->  Limit
                ->  Seq Scan on queuert_worker w_19
                      Filter: (('idx:type:18'::text = ANY (type_names)) AND (lease_until > statement_timestamp()))
  InitPlan 21
    ->  Aggregate
          ->  Limit
                ->  Seq Scan on queuert_worker w_20
                      Filter: (('idx:type:19'::text = ANY (type_names)) AND (lease_until > statement_timestamp()))
  InitPlan 22
    ->  Aggregate
          ->  Limit
                ->  Seq Scan on queuert_worker w_21
                      Filter: (('idx:type:20'::text = ANY (type_names)) AND (lease_until > statement_timestamp()))
  InitPlan 23
    ->  Aggregate
          ->  Limit
                ->  Seq Scan on queuert_worker w_22
                      Filter: (('idx:type:21'::text = ANY (type_names)) AND (lease_until > statement_timestamp()))
  InitPlan 24
    ->  Aggregate
          ->  Limit
                ->  Seq Scan on queuert_worker w_23
                      Filter: (('idx:type:22'::text = ANY (type_names)) AND (lease_until > statement_timestamp()))
  InitPlan 25
    ->  Aggregate
          ->  Limit
                ->  Seq Scan on queuert_worker w_24
                      Filter: (('idx:type:23'::text = ANY (type_names)) AND (lease_until > statement_timestamp()))
  InitPlan 26
    ->  Aggregate
          ->  Limit
                ->  Seq Scan on queuert_worker w_25
                      Filter: (('idx:type:24'::text = ANY (type_names)) AND (lease_until > statement_timestamp()))
  InitPlan 27
    ->  Aggregate
          ->  Limit
                ->  Seq Scan on queuert_worker w_26
                      Filter: (('idx:type:25'::text = ANY (type_names)) AND (lease_until > statement_timestamp()))
  InitPlan 28
    ->  Aggregate
          ->  Limit
                ->  Seq Scan on queuert_worker w_27
                      Filter: (('idx:type:26'::text = ANY (type_names)) AND (lease_until > statement_timestamp()))
  InitPlan 29
    ->  Aggregate
          ->  Limit
                ->  Seq Scan on queuert_worker w_28
                      Filter: (('idx:type:27'::text = ANY (type_names)) AND (lease_until > statement_timestamp()))
  InitPlan 30
    ->  Aggregate
          ->  Limit
                ->  Seq Scan on queuert_worker w_29
                      Filter: (('idx:type:28'::text = ANY (type_names)) AND (lease_until > statement_timestamp()))
  InitPlan 31
    ->  Aggregate
          ->  Limit
                ->  Seq Scan on queuert_worker w_30
                      Filter: (('idx:type:29'::text = ANY (type_names)) AND (lease_until > statement_timestamp()))
  InitPlan 32
    ->  Aggregate
          ->  Limit
                ->  Seq Scan on queuert_worker w_31
                      Filter: (('idx:type:30'::text = ANY (type_names)) AND (lease_until > statement_timestamp()))
  InitPlan 33
    ->  Aggregate
          ->  Limit
                ->  Seq Scan on queuert_worker w_32
                      Filter: (('idx:type:31'::text = ANY (type_names)) AND (lease_until > statement_timestamp()))
  InitPlan 34
    ->  Aggregate
          ->  Limit
                ->  Seq Scan on queuert_worker w_33
                      Filter: (('idx:type:32'::text = ANY (type_names)) AND (lease_until > statement_timestamp()))
  InitPlan 35
    ->  Aggregate
          ->  Limit
                ->  Seq Scan on queuert_worker w_34
                      Filter: (('idx:type:33'::text = ANY (type_names)) AND (lease_until > statement_timestamp()))
  InitPlan 36
    ->  Aggregate
          ->  Limit
                ->  Seq Scan on queuert_worker w_35
                      Filter: (('idx:type:34'::text = ANY (type_names)) AND (lease_until > statement_timestamp()))
  InitPlan 37
    ->  Aggregate
          ->  Limit
                ->  Seq Scan on queuert_worker w_36
                      Filter: (('idx:type:35'::text = ANY (type_names)) AND (lease_until > statement_timestamp()))
  InitPlan 38
    ->  Aggregate
          ->  Limit
                ->  Seq Scan on queuert_worker w_37
                      Filter: (('idx:type:36'::text = ANY (type_names)) AND (lease_until > statement_timestamp()))
  InitPlan 39
    ->  Aggregate
          ->  Limit
                ->  Seq Scan on queuert_worker w_38
                      Filter: (('idx:type:37'::text = ANY (type_names)) AND (lease_until > statement_timestamp()))
  InitPlan 40
    ->  Aggregate
          ->  Limit
                ->  Seq Scan on queuert_worker w_39
                      Filter: (('idx:type:38'::text = ANY (type_names)) AND (lease_until > statement_timestamp()))
  InitPlan 41
    ->  Aggregate
          ->  Limit
                ->  Seq Scan on queuert_worker w_40
                      Filter: (('idx:type:39'::text = ANY (type_names)) AND (lease_until > statement_timestamp()))
  InitPlan 42
    ->  Aggregate
          ->  Limit
                ->  Seq Scan on queuert_worker w_41
                      Filter: (('idx:type:40'::text = ANY (type_names)) AND (lease_until > statement_timestamp()))
  InitPlan 43
    ->  Aggregate
          ->  Limit
                ->  Seq Scan on queuert_worker w_42
                      Filter: (('idx:type:41'::text = ANY (type_names)) AND (lease_until > statement_timestamp()))
  InitPlan 44
    ->  Aggregate
          ->  Limit
                ->  Seq Scan on queuert_worker w_43
                      Filter: (('idx:type:42'::text = ANY (type_names)) AND (lease_until > statement_timestamp()))
  InitPlan 45
    ->  Aggregate
          ->  Limit
                ->  Seq Scan on queuert_worker w_44
                      Filter: (('idx:type:43'::text = ANY (type_names)) AND (lease_until > statement_timestamp()))
  InitPlan 46
    ->  Aggregate
          ->  Limit
                ->  Seq Scan on queuert_worker w_45
                      Filter: (('idx:type:44'::text = ANY (type_names)) AND (lease_until > statement_timestamp()))
  InitPlan 47
    ->  Aggregate
          ->  Limit
                ->  Seq Scan on queuert_worker w_46
                      Filter: (('idx:type:45'::text = ANY (type_names)) AND (lease_until > statement_timestamp()))
  InitPlan 48
    ->  Aggregate
          ->  Limit
                ->  Seq Scan on queuert_worker w_47
                      Filter: (('idx:type:46'::text = ANY (type_names)) AND (lease_until > statement_timestamp()))
  InitPlan 49
    ->  Aggregate
          ->  Limit
                ->  Seq Scan on queuert_worker w_48
                      Filter: (('idx:type:47'::text = ANY (type_names)) AND (lease_until > statement_timestamp()))
  InitPlan 50
    ->  Aggregate
          ->  Limit
                ->  Seq Scan on queuert_worker w_49
                      Filter: (('idx:type:48'::text = ANY (type_names)) AND (lease_until > statement_timestamp()))
  InitPlan 51
    ->  Aggregate
          ->  Limit
                ->  Seq Scan on queuert_worker w_50
                      Filter: (('idx:type:49'::text = ANY (type_names)) AND (lease_until > statement_timestamp()))
  InitPlan 52
    ->  Aggregate
          ->  Limit
                ->  Seq Scan on queuert_worker w_51
                      Filter: (('idx:type:50'::text = ANY (type_names)) AND (lease_until > statement_timestamp()))
  InitPlan 53
    ->  Aggregate
          ->  Limit
                ->  Seq Scan on queuert_worker w_52
                      Filter: (('idx:type:51'::text = ANY (type_names)) AND (lease_until > statement_timestamp()))
  InitPlan 54
    ->  Aggregate
          ->  Limit
                ->  Seq Scan on queuert_worker w_53
                      Filter: (('idx:type:52'::text = ANY (type_names)) AND (lease_until > statement_timestamp()))
  InitPlan 55
    ->  Aggregate
          ->  Limit
                ->  Seq Scan on queuert_worker w_54
                      Filter: (('idx:type:53'::text = ANY (type_names)) AND (lease_until > statement_timestamp()))
  InitPlan 56
    ->  Aggregate
          ->  Limit
                ->  Seq Scan on queuert_worker w_55
                      Filter: (('idx:type:54'::text = ANY (type_names)) AND (lease_until > statement_timestamp()))
  InitPlan 57
    ->  Aggregate
          ->  Limit
                ->  Seq Scan on queuert_worker w_56
                      Filter: (('idx:type:55'::text = ANY (type_names)) AND (lease_until > statement_timestamp()))
  InitPlan 58
    ->  Aggregate
          ->  Limit
                ->  Seq Scan on queuert_worker w_57
                      Filter: (('idx:type:56'::text = ANY (type_names)) AND (lease_until > statement_timestamp()))
  InitPlan 59
    ->  Aggregate
          ->  Limit
                ->  Seq Scan on queuert_worker w_58
                      Filter: (('idx:type:57'::text = ANY (type_names)) AND (lease_until > statement_timestamp()))
  InitPlan 60
    ->  Aggregate
          ->  Limit
                ->  Seq Scan on queuert_worker w_59
                      Filter: (('idx:type:58'::text = ANY (type_names)) AND (lease_until > statement_timestamp()))
  InitPlan 61
    ->  Aggregate
          ->  Limit
                ->  Seq Scan on queuert_worker w_60
                      Filter: (('idx:type:59'::text = ANY (type_names)) AND (lease_until > statement_timestamp()))
  InitPlan 62
    ->  Aggregate
          ->  Limit
                ->  Seq Scan on queuert_worker w_61
                      Filter: (('idx:type:60'::text = ANY (type_names)) AND (lease_until > statement_timestamp()))
  InitPlan 63
    ->  Aggregate
          ->  Limit
                ->  Seq Scan on queuert_worker w_62
                      Filter: (('idx:type:61'::text = ANY (type_names)) AND (lease_until > statement_timestamp()))
  InitPlan 64
    ->  Aggregate
          ->  Limit
                ->  Seq Scan on queuert_worker w_63
                      Filter: (('idx:type:62'::text = ANY (type_names)) AND (lease_until > statement_timestamp()))
  InitPlan 65
    ->  Aggregate
          ->  Limit
                ->  Seq Scan on queuert_worker w_64
                      Filter: (('idx:type:63'::text = ANY (type_names)) AND (lease_until > statement_timestamp()))
  InitPlan 66
    ->  Aggregate
          ->  Limit
                ->  Seq Scan on queuert_worker w_65
                      Filter: (('idx:type:64'::text = ANY (type_names)) AND (lease_until > statement_timestamp()))
  InitPlan 67
    ->  Aggregate
          ->  Limit
                ->  Seq Scan on queuert_worker w_66
                      Filter: (('idx:type:65'::text = ANY (type_names)) AND (lease_until > statement_timestamp()))
  InitPlan 68
    ->  Aggregate
          ->  Limit
                ->  Seq Scan on queuert_worker w_67
                      Filter: (('idx:type:66'::text = ANY (type_names)) AND (lease_until > statement_timestamp()))
  InitPlan 69
    ->  Aggregate
          ->  Limit
                ->  Seq Scan on queuert_worker w_68
                      Filter: (('idx:type:67'::text = ANY (type_names)) AND (lease_until > statement_timestamp()))
  InitPlan 70
    ->  Aggregate
          ->  Limit
                ->  Seq Scan on queuert_worker w_69
                      Filter: (('idx:type:68'::text = ANY (type_names)) AND (lease_until > statement_timestamp()))
  InitPlan 71
    ->  Aggregate
          ->  Limit
                ->  Seq Scan on queuert_worker w_70
                      Filter: (('idx:type:69'::text = ANY (type_names)) AND (lease_until > statement_timestamp()))
  InitPlan 72
    ->  Aggregate
          ->  Limit
                ->  Seq Scan on queuert_worker w_71
                      Filter: (('idx:type:70'::text = ANY (type_names)) AND (lease_until > statement_timestamp()))
  InitPlan 73
    ->  Aggregate
          ->  Limit
                ->  Seq Scan on queuert_worker w_72
                      Filter: (('idx:type:71'::text = ANY (type_names)) AND (lease_until > statement_timestamp()))
  InitPlan 74
    ->  Aggregate
          ->  Limit
                ->  Seq Scan on queuert_worker w_73
                      Filter: (('idx:type:72'::text = ANY (type_names)) AND (lease_until > statement_timestamp()))
  InitPlan 75
    ->  Aggregate
          ->  Limit
                ->  Seq Scan on queuert_worker w_74
                      Filter: (('idx:type:73'::text = ANY (type_names)) AND (lease_until > statement_timestamp()))
  InitPlan 76
    ->  Aggregate
          ->  Limit
                ->  Seq Scan on queuert_worker w_75
                      Filter: (('idx:type:74'::text = ANY (type_names)) AND (lease_until > statement_timestamp()))
  InitPlan 77
    ->  Aggregate
          ->  Limit
                ->  Seq Scan on queuert_worker w_76
                      Filter: (('idx:type:75'::text = ANY (type_names)) AND (lease_until > statement_timestamp()))
  InitPlan 78
    ->  Aggregate
          ->  Limit
                ->  Seq Scan on queuert_worker w_77
                      Filter: (('idx:type:76'::text = ANY (type_names)) AND (lease_until > statement_timestamp()))
  InitPlan 79
    ->  Aggregate
          ->  Limit
                ->  Seq Scan on queuert_worker w_78
                      Filter: (('idx:type:77'::text = ANY (type_names)) AND (lease_until > statement_timestamp()))
  InitPlan 80
    ->  Aggregate
          ->  Limit
                ->  Seq Scan on queuert_worker w_79
                      Filter: (('idx:type:78'::text = ANY (type_names)) AND (lease_until > statement_timestamp()))
  InitPlan 81
    ->  Aggregate
          ->  Limit
                ->  Seq Scan on queuert_worker w_80
                      Filter: (('idx:type:79'::text = ANY (type_names)) AND (lease_until > statement_timestamp()))
  InitPlan 82
    ->  Aggregate
          ->  Limit
                ->  Seq Scan on queuert_worker w_81
                      Filter: (('idx:type:80'::text = ANY (type_names)) AND (lease_until > statement_timestamp()))
  InitPlan 83
    ->  Aggregate
          ->  Limit
                ->  Seq Scan on queuert_worker w_82
                      Filter: (('idx:type:81'::text = ANY (type_names)) AND (lease_until > statement_timestamp()))
  InitPlan 84
    ->  Aggregate
          ->  Limit
                ->  Seq Scan on queuert_worker w_83
                      Filter: (('idx:type:82'::text = ANY (type_names)) AND (lease_until > statement_timestamp()))
  InitPlan 85
    ->  Aggregate
          ->  Limit
                ->  Seq Scan on queuert_worker w_84
                      Filter: (('idx:type:83'::text = ANY (type_names)) AND (lease_until > statement_timestamp()))
  InitPlan 86
    ->  Aggregate
          ->  Limit
                ->  Seq Scan on queuert_worker w_85
                      Filter: (('idx:type:84'::text = ANY (type_names)) AND (lease_until > statement_timestamp()))
  InitPlan 87
    ->  Aggregate
          ->  Limit
                ->  Seq Scan on queuert_worker w_86
                      Filter: (('idx:type:85'::text = ANY (type_names)) AND (lease_until > statement_timestamp()))
  InitPlan 88
    ->  Aggregate
          ->  Limit
                ->  Seq Scan on queuert_worker w_87
                      Filter: (('idx:type:86'::text = ANY (type_names)) AND (lease_until > statement_timestamp()))
  InitPlan 89
    ->  Aggregate
          ->  Limit
                ->  Seq Scan on queuert_worker w_88
                      Filter: (('idx:type:87'::text = ANY (type_names)) AND (lease_until > statement_timestamp()))
  InitPlan 90
    ->  Aggregate
          ->  Limit
                ->  Seq Scan on queuert_worker w_89
                      Filter: (('idx:type:88'::text = ANY (type_names)) AND (lease_until > statement_timestamp()))
  InitPlan 91
    ->  Aggregate
          ->  Limit
                ->  Seq Scan on queuert_worker w_90
                      Filter: (('idx:type:89'::text = ANY (type_names)) AND (lease_until > statement_timestamp()))
  InitPlan 92
    ->  Aggregate
          ->  Limit
                ->  Seq Scan on queuert_worker w_91
                      Filter: (('idx:type:90'::text = ANY (type_names)) AND (lease_until > statement_timestamp()))
  InitPlan 93
    ->  Aggregate
          ->  Limit
                ->  Seq Scan on queuert_worker w_92
                      Filter: (('idx:type:91'::text = ANY (type_names)) AND (lease_until > statement_timestamp()))
  InitPlan 94
    ->  Aggregate
          ->  Limit
                ->  Seq Scan on queuert_worker w_93
                      Filter: (('idx:type:92'::text = ANY (type_names)) AND (lease_until > statement_timestamp()))
  InitPlan 95
    ->  Aggregate
          ->  Limit
                ->  Seq Scan on queuert_worker w_94
                      Filter: (('idx:type:93'::text = ANY (type_names)) AND (lease_until > statement_timestamp()))
  InitPlan 96
    ->  Aggregate
          ->  Limit
                ->  Seq Scan on queuert_worker w_95
                      Filter: (('idx:type:94'::text = ANY (type_names)) AND (lease_until > statement_timestamp()))
  InitPlan 97
    ->  Aggregate
          ->  Limit
                ->  Seq Scan on queuert_worker w_96
                      Filter: (('idx:type:95'::text = ANY (type_names)) AND (lease_until > statement_timestamp()))
  InitPlan 98
    ->  Aggregate
          ->  Limit
                ->  Seq Scan on queuert_worker w_97
                      Filter: (('idx:type:96'::text = ANY (type_names)) AND (lease_until > statement_timestamp()))
  InitPlan 99
    ->  Aggregate
          ->  Limit
                ->  Seq Scan on queuert_worker w_98
                      Filter: (('idx:type:97'::text = ANY (type_names)) AND (lease_until > statement_timestamp()))
  InitPlan 100
    ->  Aggregate
          ->  Limit
                ->  Seq Scan on queuert_worker w_99
                      Filter: (('idx:type:98'::text = ANY (type_names)) AND (lease_until > statement_timestamp()))
```

## countWorkerJobs/default

1. `dynamic`

```
Result
  InitPlan 1
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_attempt_by_idx on queuert_job j
                      Index Cond: (attempt_by = '<uuid>'::uuid)
  InitPlan 2
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_attempt_by_idx on queuert_job j_1
                      Index Cond: (attempt_by = '<uuid>'::uuid)
  InitPlan 3
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_attempt_by_idx on queuert_job j_2
                      Index Cond: (attempt_by = '<uuid>'::uuid)
  InitPlan 4
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_attempt_by_idx on queuert_job j_3
                      Index Cond: (attempt_by = '<uuid>'::uuid)
```

## countWorkerJobs/batch100

1. `dynamic`

```
Result
  InitPlan 1
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_attempt_by_idx on queuert_job j
                      Index Cond: (attempt_by = '<uuid>'::uuid)
  InitPlan 2
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_attempt_by_idx on queuert_job j_1
                      Index Cond: (attempt_by = '<uuid>'::uuid)
  InitPlan 3
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_attempt_by_idx on queuert_job j_2
                      Index Cond: (attempt_by = '<uuid>'::uuid)
  InitPlan 4
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_attempt_by_idx on queuert_job j_3
                      Index Cond: (attempt_by = '<uuid>'::uuid)
  InitPlan 5
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_attempt_by_idx on queuert_job j_4
                      Index Cond: (attempt_by = '<uuid>'::uuid)
  InitPlan 6
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_attempt_by_idx on queuert_job j_5
                      Index Cond: (attempt_by = '<uuid>'::uuid)
  InitPlan 7
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_attempt_by_idx on queuert_job j_6
                      Index Cond: (attempt_by = '<uuid>'::uuid)
  InitPlan 8
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_attempt_by_idx on queuert_job j_7
                      Index Cond: (attempt_by = '<uuid>'::uuid)
  InitPlan 9
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_attempt_by_idx on queuert_job j_8
                      Index Cond: (attempt_by = '<uuid>'::uuid)
  InitPlan 10
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_attempt_by_idx on queuert_job j_9
                      Index Cond: (attempt_by = '<uuid>'::uuid)
  InitPlan 11
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_attempt_by_idx on queuert_job j_10
                      Index Cond: (attempt_by = '<uuid>'::uuid)
  InitPlan 12
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_attempt_by_idx on queuert_job j_11
                      Index Cond: (attempt_by = '<uuid>'::uuid)
  InitPlan 13
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_attempt_by_idx on queuert_job j_12
                      Index Cond: (attempt_by = '<uuid>'::uuid)
  InitPlan 14
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_attempt_by_idx on queuert_job j_13
                      Index Cond: (attempt_by = '<uuid>'::uuid)
  InitPlan 15
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_attempt_by_idx on queuert_job j_14
                      Index Cond: (attempt_by = '<uuid>'::uuid)
  InitPlan 16
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_attempt_by_idx on queuert_job j_15
                      Index Cond: (attempt_by = '<uuid>'::uuid)
  InitPlan 17
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_attempt_by_idx on queuert_job j_16
                      Index Cond: (attempt_by = '<uuid>'::uuid)
  InitPlan 18
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_attempt_by_idx on queuert_job j_17
                      Index Cond: (attempt_by = '<uuid>'::uuid)
  InitPlan 19
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_attempt_by_idx on queuert_job j_18
                      Index Cond: (attempt_by = '<uuid>'::uuid)
  InitPlan 20
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_attempt_by_idx on queuert_job j_19
                      Index Cond: (attempt_by = '<uuid>'::uuid)
  InitPlan 21
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_attempt_by_idx on queuert_job j_20
                      Index Cond: (attempt_by = '<uuid>'::uuid)
  InitPlan 22
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_attempt_by_idx on queuert_job j_21
                      Index Cond: (attempt_by = '<uuid>'::uuid)
  InitPlan 23
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_attempt_by_idx on queuert_job j_22
                      Index Cond: (attempt_by = '<uuid>'::uuid)
  InitPlan 24
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_attempt_by_idx on queuert_job j_23
                      Index Cond: (attempt_by = '<uuid>'::uuid)
  InitPlan 25
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_attempt_by_idx on queuert_job j_24
                      Index Cond: (attempt_by = '<uuid>'::uuid)
  InitPlan 26
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_attempt_by_idx on queuert_job j_25
                      Index Cond: (attempt_by = '<uuid>'::uuid)
  InitPlan 27
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_attempt_by_idx on queuert_job j_26
                      Index Cond: (attempt_by = '<uuid>'::uuid)
  InitPlan 28
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_attempt_by_idx on queuert_job j_27
                      Index Cond: (attempt_by = '<uuid>'::uuid)
  InitPlan 29
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_attempt_by_idx on queuert_job j_28
                      Index Cond: (attempt_by = '<uuid>'::uuid)
  InitPlan 30
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_attempt_by_idx on queuert_job j_29
                      Index Cond: (attempt_by = '<uuid>'::uuid)
  InitPlan 31
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_attempt_by_idx on queuert_job j_30
                      Index Cond: (attempt_by = '<uuid>'::uuid)
  InitPlan 32
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_attempt_by_idx on queuert_job j_31
                      Index Cond: (attempt_by = '<uuid>'::uuid)
  InitPlan 33
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_attempt_by_idx on queuert_job j_32
                      Index Cond: (attempt_by = '<uuid>'::uuid)
  InitPlan 34
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_attempt_by_idx on queuert_job j_33
                      Index Cond: (attempt_by = '<uuid>'::uuid)
  InitPlan 35
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_attempt_by_idx on queuert_job j_34
                      Index Cond: (attempt_by = '<uuid>'::uuid)
  InitPlan 36
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_attempt_by_idx on queuert_job j_35
                      Index Cond: (attempt_by = '<uuid>'::uuid)
  InitPlan 37
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_attempt_by_idx on queuert_job j_36
                      Index Cond: (attempt_by = '<uuid>'::uuid)
  InitPlan 38
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_attempt_by_idx on queuert_job j_37
                      Index Cond: (attempt_by = '<uuid>'::uuid)
  InitPlan 39
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_attempt_by_idx on queuert_job j_38
                      Index Cond: (attempt_by = '<uuid>'::uuid)
  InitPlan 40
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_attempt_by_idx on queuert_job j_39
                      Index Cond: (attempt_by = '<uuid>'::uuid)
  InitPlan 41
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_attempt_by_idx on queuert_job j_40
                      Index Cond: (attempt_by = '<uuid>'::uuid)
  InitPlan 42
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_attempt_by_idx on queuert_job j_41
                      Index Cond: (attempt_by = '<uuid>'::uuid)
  InitPlan 43
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_attempt_by_idx on queuert_job j_42
                      Index Cond: (attempt_by = '<uuid>'::uuid)
  InitPlan 44
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_attempt_by_idx on queuert_job j_43
                      Index Cond: (attempt_by = '<uuid>'::uuid)
  InitPlan 45
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_attempt_by_idx on queuert_job j_44
                      Index Cond: (attempt_by = '<uuid>'::uuid)
  InitPlan 46
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_attempt_by_idx on queuert_job j_45
                      Index Cond: (attempt_by = '<uuid>'::uuid)
  InitPlan 47
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_attempt_by_idx on queuert_job j_46
                      Index Cond: (attempt_by = '<uuid>'::uuid)
  InitPlan 48
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_attempt_by_idx on queuert_job j_47
                      Index Cond: (attempt_by = '<uuid>'::uuid)
  InitPlan 49
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_attempt_by_idx on queuert_job j_48
                      Index Cond: (attempt_by = '<uuid>'::uuid)
  InitPlan 50
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_attempt_by_idx on queuert_job j_49
                      Index Cond: (attempt_by = '<uuid>'::uuid)
  InitPlan 51
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_attempt_by_idx on queuert_job j_50
                      Index Cond: (attempt_by = '<uuid>'::uuid)
  InitPlan 52
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_attempt_by_idx on queuert_job j_51
                      Index Cond: (attempt_by = '<uuid>'::uuid)
  InitPlan 53
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_attempt_by_idx on queuert_job j_52
                      Index Cond: (attempt_by = '<uuid>'::uuid)
  InitPlan 54
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_attempt_by_idx on queuert_job j_53
                      Index Cond: (attempt_by = '<uuid>'::uuid)
  InitPlan 55
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_attempt_by_idx on queuert_job j_54
                      Index Cond: (attempt_by = '<uuid>'::uuid)
  InitPlan 56
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_attempt_by_idx on queuert_job j_55
                      Index Cond: (attempt_by = '<uuid>'::uuid)
  InitPlan 57
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_attempt_by_idx on queuert_job j_56
                      Index Cond: (attempt_by = '<uuid>'::uuid)
  InitPlan 58
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_attempt_by_idx on queuert_job j_57
                      Index Cond: (attempt_by = '<uuid>'::uuid)
  InitPlan 59
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_attempt_by_idx on queuert_job j_58
                      Index Cond: (attempt_by = '<uuid>'::uuid)
  InitPlan 60
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_attempt_by_idx on queuert_job j_59
                      Index Cond: (attempt_by = '<uuid>'::uuid)
  InitPlan 61
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_attempt_by_idx on queuert_job j_60
                      Index Cond: (attempt_by = '<uuid>'::uuid)
  InitPlan 62
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_attempt_by_idx on queuert_job j_61
                      Index Cond: (attempt_by = '<uuid>'::uuid)
  InitPlan 63
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_attempt_by_idx on queuert_job j_62
                      Index Cond: (attempt_by = '<uuid>'::uuid)
  InitPlan 64
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_attempt_by_idx on queuert_job j_63
                      Index Cond: (attempt_by = '<uuid>'::uuid)
  InitPlan 65
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_attempt_by_idx on queuert_job j_64
                      Index Cond: (attempt_by = '<uuid>'::uuid)
  InitPlan 66
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_attempt_by_idx on queuert_job j_65
                      Index Cond: (attempt_by = '<uuid>'::uuid)
  InitPlan 67
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_attempt_by_idx on queuert_job j_66
                      Index Cond: (attempt_by = '<uuid>'::uuid)
  InitPlan 68
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_attempt_by_idx on queuert_job j_67
                      Index Cond: (attempt_by = '<uuid>'::uuid)
  InitPlan 69
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_attempt_by_idx on queuert_job j_68
                      Index Cond: (attempt_by = '<uuid>'::uuid)
  InitPlan 70
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_attempt_by_idx on queuert_job j_69
                      Index Cond: (attempt_by = '<uuid>'::uuid)
  InitPlan 71
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_attempt_by_idx on queuert_job j_70
                      Index Cond: (attempt_by = '<uuid>'::uuid)
  InitPlan 72
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_attempt_by_idx on queuert_job j_71
                      Index Cond: (attempt_by = '<uuid>'::uuid)
  InitPlan 73
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_attempt_by_idx on queuert_job j_72
                      Index Cond: (attempt_by = '<uuid>'::uuid)
  InitPlan 74
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_attempt_by_idx on queuert_job j_73
                      Index Cond: (attempt_by = '<uuid>'::uuid)
  InitPlan 75
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_attempt_by_idx on queuert_job j_74
                      Index Cond: (attempt_by = '<uuid>'::uuid)
  InitPlan 76
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_attempt_by_idx on queuert_job j_75
                      Index Cond: (attempt_by = '<uuid>'::uuid)
  InitPlan 77
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_attempt_by_idx on queuert_job j_76
                      Index Cond: (attempt_by = '<uuid>'::uuid)
  InitPlan 78
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_attempt_by_idx on queuert_job j_77
                      Index Cond: (attempt_by = '<uuid>'::uuid)
  InitPlan 79
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_attempt_by_idx on queuert_job j_78
                      Index Cond: (attempt_by = '<uuid>'::uuid)
  InitPlan 80
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_attempt_by_idx on queuert_job j_79
                      Index Cond: (attempt_by = '<uuid>'::uuid)
  InitPlan 81
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_attempt_by_idx on queuert_job j_80
                      Index Cond: (attempt_by = '<uuid>'::uuid)
  InitPlan 82
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_attempt_by_idx on queuert_job j_81
                      Index Cond: (attempt_by = '<uuid>'::uuid)
  InitPlan 83
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_attempt_by_idx on queuert_job j_82
                      Index Cond: (attempt_by = '<uuid>'::uuid)
  InitPlan 84
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_attempt_by_idx on queuert_job j_83
                      Index Cond: (attempt_by = '<uuid>'::uuid)
  InitPlan 85
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_attempt_by_idx on queuert_job j_84
                      Index Cond: (attempt_by = '<uuid>'::uuid)
  InitPlan 86
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_attempt_by_idx on queuert_job j_85
                      Index Cond: (attempt_by = '<uuid>'::uuid)
  InitPlan 87
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_attempt_by_idx on queuert_job j_86
                      Index Cond: (attempt_by = '<uuid>'::uuid)
  InitPlan 88
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_attempt_by_idx on queuert_job j_87
                      Index Cond: (attempt_by = '<uuid>'::uuid)
  InitPlan 89
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_attempt_by_idx on queuert_job j_88
                      Index Cond: (attempt_by = '<uuid>'::uuid)
  InitPlan 90
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_attempt_by_idx on queuert_job j_89
                      Index Cond: (attempt_by = '<uuid>'::uuid)
  InitPlan 91
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_attempt_by_idx on queuert_job j_90
                      Index Cond: (attempt_by = '<uuid>'::uuid)
  InitPlan 92
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_attempt_by_idx on queuert_job j_91
                      Index Cond: (attempt_by = '<uuid>'::uuid)
  InitPlan 93
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_attempt_by_idx on queuert_job j_92
                      Index Cond: (attempt_by = '<uuid>'::uuid)
  InitPlan 94
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_attempt_by_idx on queuert_job j_93
                      Index Cond: (attempt_by = '<uuid>'::uuid)
  InitPlan 95
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_attempt_by_idx on queuert_job j_94
                      Index Cond: (attempt_by = '<uuid>'::uuid)
  InitPlan 96
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_attempt_by_idx on queuert_job j_95
                      Index Cond: (attempt_by = '<uuid>'::uuid)
  InitPlan 97
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_attempt_by_idx on queuert_job j_96
                      Index Cond: (attempt_by = '<uuid>'::uuid)
  InitPlan 98
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_attempt_by_idx on queuert_job j_97
                      Index Cond: (attempt_by = '<uuid>'::uuid)
  InitPlan 99
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_attempt_by_idx on queuert_job j_98
                      Index Cond: (attempt_by = '<uuid>'::uuid)
  InitPlan 100
    ->  Aggregate
          ->  Limit
                ->  Index Only Scan using queuert_job_attempt_by_idx on queuert_job j_99
                      Index Cond: (attempt_by = '<uuid>'::uuid)
```

## listJobs/noStatus/default

1. `dynamic`

```
Nested Loop
  ->  Subquery Scan on j
        ->  Limit
              ->  Incremental Sort
                    Sort Key: j_1.created_at DESC, j_1.id DESC
                    Presorted Key: j_1.created_at
                    ->  Index Scan Backward using queuert_job_idx on queuert_job j_1
                          Index Cond: (type_name = 'seed:pending:order'::text)
  ->  Memoize
        Cache Key: j.chain_id
        Cache Mode: logical
        ->  Index Scan using queuert_job_pkey on queuert_job h
              Index Cond: (id = j.chain_id)
```

## listJobs/noStatus/fromTo

1. `dynamic`

```
Nested Loop
  ->  Subquery Scan on j
        ->  Limit
              ->  Incremental Sort
                    Sort Key: j_1.created_at DESC, j_1.id DESC
                    Presorted Key: j_1.created_at
                    ->  Index Scan Backward using queuert_job_idx on queuert_job j_1
                          Index Cond: ((type_name = 'seed:pending:order'::text) AND (created_at >= '<timestamp>'::timestamp with time zone) AND (created_at < ('<timestamp>'::timestamp with time zone + '00:00:00.001'::interval)))
  ->  Memoize
        Cache Key: j.chain_id
        Cache Mode: logical
        ->  Index Scan using queuert_job_pkey on queuert_job h
              Index Cond: (id = j.chain_id)
```

## listJobs/noStatus/cursor

1. `dynamic`

```
Nested Loop
  ->  Subquery Scan on j
        ->  Limit
              ->  Incremental Sort
                    Sort Key: j_1.created_at DESC, j_1.id DESC
                    Presorted Key: j_1.created_at
                    ->  Index Scan Backward using queuert_job_idx on queuert_job j_1
                          Index Cond: (type_name = 'seed:pending:order'::text)
  ->  Memoize
        Cache Key: j.chain_id
        Cache Mode: logical
        ->  Index Scan using queuert_job_pkey on queuert_job h
              Index Cond: (id = j.chain_id)
```

2. `dynamic`

```
Nested Loop
  ->  Subquery Scan on j
        ->  Limit
              ->  Incremental Sort
                    Sort Key: j_1.created_at DESC, j_1.id DESC
                    Presorted Key: j_1.created_at
                    ->  Index Scan Backward using queuert_job_idx on queuert_job j_1
                          Index Cond: (type_name = 'seed:pending:order'::text)
                          Filter: ((created_at < '<timestamp>'::timestamp with time zone) OR ((created_at = '<timestamp>'::timestamp with time zone) AND (id < '<uuid>'::uuid)))
  ->  Memoize
        Cache Key: j.chain_id
        Cache Mode: logical
        ->  Index Scan using queuert_job_pkey on queuert_job h
              Index Cond: (id = j.chain_id)
```

## listJobs/pending/default

1. `dynamic`

```
Nested Loop
  ->  Subquery Scan on j
        ->  Limit
              ->  Merge Append
                    Sort Key: j_2.scheduled_at DESC, j_2.id DESC
                    ->  Limit
                          ->  Incremental Sort
                                Sort Key: j_2.scheduled_at DESC, j_2.id DESC
                                Presorted Key: j_2.scheduled_at
                                ->  Index Scan Backward using queuert_job_pending_idx on queuert_job j_2
                                      Index Cond: ((type_name = 'seed:pending:order'::text) AND (priority = 5))
                    ->  Limit
                          ->  Incremental Sort
                                Sort Key: j_3.scheduled_at DESC, j_3.id DESC
                                Presorted Key: j_3.scheduled_at
                                ->  Index Scan Backward using queuert_job_pending_idx on queuert_job j_3
                                      Index Cond: ((type_name = 'seed:pending:order'::text) AND (priority = 4))
                    ->  Limit
                          ->  Incremental Sort
                                Sort Key: j_4.scheduled_at DESC, j_4.id DESC
                                Presorted Key: j_4.scheduled_at
                                ->  Index Scan Backward using queuert_job_pending_idx on queuert_job j_4
                                      Index Cond: ((type_name = 'seed:pending:order'::text) AND (priority = 3))
                    ->  Limit
                          ->  Incremental Sort
                                Sort Key: j_5.scheduled_at DESC, j_5.id DESC
                                Presorted Key: j_5.scheduled_at
                                ->  Index Scan Backward using queuert_job_pending_idx on queuert_job j_5
                                      Index Cond: ((type_name = 'seed:pending:order'::text) AND (priority = 2))
                    ->  Limit
                          ->  Incremental Sort
                                Sort Key: j_6.scheduled_at DESC, j_6.id DESC
                                Presorted Key: j_6.scheduled_at
                                ->  Index Scan Backward using queuert_job_pending_idx on queuert_job j_6
                                      Index Cond: ((type_name = 'seed:pending:order'::text) AND (priority = 1))
                    ->  Limit
                          ->  Incremental Sort
                                Sort Key: j_7.scheduled_at DESC, j_7.id DESC
                                Presorted Key: j_7.scheduled_at
                                ->  Index Scan Backward using queuert_job_pending_idx on queuert_job j_7
                                      Index Cond: ((type_name = 'seed:pending:order'::text) AND (priority = 0))
                    ->  Limit
                          ->  Incremental Sort
                                Sort Key: j_8.scheduled_at DESC, j_8.id DESC
                                Presorted Key: j_8.scheduled_at
                                ->  Index Scan Backward using queuert_job_pending_idx on queuert_job j_8
                                      Index Cond: ((type_name = 'seed:pending:order'::text) AND (priority = '-1'::integer))
                    ->  Limit
                          ->  Incremental Sort
                                Sort Key: j_9.scheduled_at DESC, j_9.id DESC
                                Presorted Key: j_9.scheduled_at
                                ->  Index Scan Backward using queuert_job_pending_idx on queuert_job j_9
                                      Index Cond: ((type_name = 'seed:pending:order'::text) AND (priority = '-2'::integer))
                    ->  Limit
                          ->  Incremental Sort
                                Sort Key: j_10.scheduled_at DESC, j_10.id DESC
                                Presorted Key: j_10.scheduled_at
                                ->  Index Scan Backward using queuert_job_pending_idx on queuert_job j_10
                                      Index Cond: ((type_name = 'seed:pending:order'::text) AND (priority = '-3'::integer))
                    ->  Limit
                          ->  Incremental Sort
                                Sort Key: j_11.scheduled_at DESC, j_11.id DESC
                                Presorted Key: j_11.scheduled_at
                                ->  Index Scan Backward using queuert_job_pending_idx on queuert_job j_11
                                      Index Cond: ((type_name = 'seed:pending:order'::text) AND (priority = '-4'::integer))
                    ->  Limit
                          ->  Incremental Sort
                                Sort Key: j_12.scheduled_at DESC, j_12.id DESC
                                Presorted Key: j_12.scheduled_at
                                ->  Index Scan Backward using queuert_job_pending_idx on queuert_job j_12
                                      Index Cond: ((type_name = 'seed:pending:order'::text) AND (priority = '-5'::integer))
  ->  Index Scan using queuert_job_pkey on queuert_job h
        Index Cond: (id = j.chain_id)
```

## listJobs/pending/fromTo

1. `dynamic`

```
Nested Loop
  ->  Subquery Scan on j
        ->  Limit
              ->  Merge Append
                    Sort Key: j_2.scheduled_at DESC, j_2.id DESC
                    ->  Limit
                          ->  Incremental Sort
                                Sort Key: j_2.scheduled_at DESC, j_2.id DESC
                                Presorted Key: j_2.scheduled_at
                                ->  Index Scan Backward using queuert_job_pending_idx on queuert_job j_2
                                      Index Cond: ((type_name = 'seed:pending:order'::text) AND (priority = 5) AND (scheduled_at >= '<timestamp>'::timestamp with time zone) AND (scheduled_at < ('<timestamp>'::timestamp with time zone + '00:00:00.001'::interval)))
                    ->  Limit
                          ->  Incremental Sort
                                Sort Key: j_3.scheduled_at DESC, j_3.id DESC
                                Presorted Key: j_3.scheduled_at
                                ->  Index Scan Backward using queuert_job_pending_idx on queuert_job j_3
                                      Index Cond: ((type_name = 'seed:pending:order'::text) AND (priority = 4) AND (scheduled_at >= '<timestamp>'::timestamp with time zone) AND (scheduled_at < ('<timestamp>'::timestamp with time zone + '00:00:00.001'::interval)))
                    ->  Limit
                          ->  Incremental Sort
                                Sort Key: j_4.scheduled_at DESC, j_4.id DESC
                                Presorted Key: j_4.scheduled_at
                                ->  Index Scan Backward using queuert_job_pending_idx on queuert_job j_4
                                      Index Cond: ((type_name = 'seed:pending:order'::text) AND (priority = 3) AND (scheduled_at >= '<timestamp>'::timestamp with time zone) AND (scheduled_at < ('<timestamp>'::timestamp with time zone + '00:00:00.001'::interval)))
                    ->  Limit
                          ->  Incremental Sort
                                Sort Key: j_5.scheduled_at DESC, j_5.id DESC
                                Presorted Key: j_5.scheduled_at
                                ->  Index Scan Backward using queuert_job_pending_idx on queuert_job j_5
                                      Index Cond: ((type_name = 'seed:pending:order'::text) AND (priority = 2) AND (scheduled_at >= '<timestamp>'::timestamp with time zone) AND (scheduled_at < ('<timestamp>'::timestamp with time zone + '00:00:00.001'::interval)))
                    ->  Limit
                          ->  Incremental Sort
                                Sort Key: j_6.scheduled_at DESC, j_6.id DESC
                                Presorted Key: j_6.scheduled_at
                                ->  Index Scan Backward using queuert_job_pending_idx on queuert_job j_6
                                      Index Cond: ((type_name = 'seed:pending:order'::text) AND (priority = 1) AND (scheduled_at >= '<timestamp>'::timestamp with time zone) AND (scheduled_at < ('<timestamp>'::timestamp with time zone + '00:00:00.001'::interval)))
                    ->  Limit
                          ->  Incremental Sort
                                Sort Key: j_7.scheduled_at DESC, j_7.id DESC
                                Presorted Key: j_7.scheduled_at
                                ->  Index Scan Backward using queuert_job_pending_idx on queuert_job j_7
                                      Index Cond: ((type_name = 'seed:pending:order'::text) AND (priority = 0) AND (scheduled_at >= '<timestamp>'::timestamp with time zone) AND (scheduled_at < ('<timestamp>'::timestamp with time zone + '00:00:00.001'::interval)))
                    ->  Limit
                          ->  Incremental Sort
                                Sort Key: j_8.scheduled_at DESC, j_8.id DESC
                                Presorted Key: j_8.scheduled_at
                                ->  Index Scan Backward using queuert_job_pending_idx on queuert_job j_8
                                      Index Cond: ((type_name = 'seed:pending:order'::text) AND (priority = '-1'::integer) AND (scheduled_at >= '<timestamp>'::timestamp with time zone) AND (scheduled_at < ('<timestamp>'::timestamp with time zone + '00:00:00.001'::interval)))
                    ->  Limit
                          ->  Incremental Sort
                                Sort Key: j_9.scheduled_at DESC, j_9.id DESC
                                Presorted Key: j_9.scheduled_at
                                ->  Index Scan Backward using queuert_job_pending_idx on queuert_job j_9
                                      Index Cond: ((type_name = 'seed:pending:order'::text) AND (priority = '-2'::integer) AND (scheduled_at >= '<timestamp>'::timestamp with time zone) AND (scheduled_at < ('<timestamp>'::timestamp with time zone + '00:00:00.001'::interval)))
                    ->  Limit
                          ->  Incremental Sort
                                Sort Key: j_10.scheduled_at DESC, j_10.id DESC
                                Presorted Key: j_10.scheduled_at
                                ->  Index Scan Backward using queuert_job_pending_idx on queuert_job j_10
                                      Index Cond: ((type_name = 'seed:pending:order'::text) AND (priority = '-3'::integer) AND (scheduled_at >= '<timestamp>'::timestamp with time zone) AND (scheduled_at < ('<timestamp>'::timestamp with time zone + '00:00:00.001'::interval)))
                    ->  Limit
                          ->  Incremental Sort
                                Sort Key: j_11.scheduled_at DESC, j_11.id DESC
                                Presorted Key: j_11.scheduled_at
                                ->  Index Scan Backward using queuert_job_pending_idx on queuert_job j_11
                                      Index Cond: ((type_name = 'seed:pending:order'::text) AND (priority = '-4'::integer) AND (scheduled_at >= '<timestamp>'::timestamp with time zone) AND (scheduled_at < ('<timestamp>'::timestamp with time zone + '00:00:00.001'::interval)))
                    ->  Limit
                          ->  Incremental Sort
                                Sort Key: j_12.scheduled_at DESC, j_12.id DESC
                                Presorted Key: j_12.scheduled_at
                                ->  Index Scan Backward using queuert_job_pending_idx on queuert_job j_12
                                      Index Cond: ((type_name = 'seed:pending:order'::text) AND (priority = '-5'::integer) AND (scheduled_at >= '<timestamp>'::timestamp with time zone) AND (scheduled_at < ('<timestamp>'::timestamp with time zone + '00:00:00.001'::interval)))
  ->  Index Scan using queuert_job_pkey on queuert_job h
        Index Cond: (id = j.chain_id)
```

## listJobs/pending/orderByCreatedAt

1. `dynamic`

```
Nested Loop
  ->  Subquery Scan on j
        ->  Limit
              ->  Incremental Sort
                    Sort Key: j_1.created_at DESC, j_1.id DESC
                    Presorted Key: j_1.created_at
                    ->  Index Scan Backward using queuert_job_idx on queuert_job j_1
                          Index Cond: (type_name = 'seed:pending:order'::text)
                          Filter: (status = 'pending'::text)
  ->  Memoize
        Cache Key: j.chain_id
        Cache Mode: logical
        ->  Index Scan using queuert_job_pkey on queuert_job h
              Index Cond: (id = j.chain_id)
```

## listJobs/pending/cursor

1. `dynamic`

```
Nested Loop
  ->  Subquery Scan on j
        ->  Limit
              ->  Merge Append
                    Sort Key: j_2.scheduled_at DESC, j_2.id DESC
                    ->  Limit
                          ->  Incremental Sort
                                Sort Key: j_2.scheduled_at DESC, j_2.id DESC
                                Presorted Key: j_2.scheduled_at
                                ->  Index Scan Backward using queuert_job_pending_idx on queuert_job j_2
                                      Index Cond: ((type_name = 'seed:pending:order'::text) AND (priority = 5))
                    ->  Limit
                          ->  Incremental Sort
                                Sort Key: j_3.scheduled_at DESC, j_3.id DESC
                                Presorted Key: j_3.scheduled_at
                                ->  Index Scan Backward using queuert_job_pending_idx on queuert_job j_3
                                      Index Cond: ((type_name = 'seed:pending:order'::text) AND (priority = 4))
                    ->  Limit
                          ->  Incremental Sort
                                Sort Key: j_4.scheduled_at DESC, j_4.id DESC
                                Presorted Key: j_4.scheduled_at
                                ->  Index Scan Backward using queuert_job_pending_idx on queuert_job j_4
                                      Index Cond: ((type_name = 'seed:pending:order'::text) AND (priority = 3))
                    ->  Limit
                          ->  Incremental Sort
                                Sort Key: j_5.scheduled_at DESC, j_5.id DESC
                                Presorted Key: j_5.scheduled_at
                                ->  Index Scan Backward using queuert_job_pending_idx on queuert_job j_5
                                      Index Cond: ((type_name = 'seed:pending:order'::text) AND (priority = 2))
                    ->  Limit
                          ->  Incremental Sort
                                Sort Key: j_6.scheduled_at DESC, j_6.id DESC
                                Presorted Key: j_6.scheduled_at
                                ->  Index Scan Backward using queuert_job_pending_idx on queuert_job j_6
                                      Index Cond: ((type_name = 'seed:pending:order'::text) AND (priority = 1))
                    ->  Limit
                          ->  Incremental Sort
                                Sort Key: j_7.scheduled_at DESC, j_7.id DESC
                                Presorted Key: j_7.scheduled_at
                                ->  Index Scan Backward using queuert_job_pending_idx on queuert_job j_7
                                      Index Cond: ((type_name = 'seed:pending:order'::text) AND (priority = 0))
                    ->  Limit
                          ->  Incremental Sort
                                Sort Key: j_8.scheduled_at DESC, j_8.id DESC
                                Presorted Key: j_8.scheduled_at
                                ->  Index Scan Backward using queuert_job_pending_idx on queuert_job j_8
                                      Index Cond: ((type_name = 'seed:pending:order'::text) AND (priority = '-1'::integer))
                    ->  Limit
                          ->  Incremental Sort
                                Sort Key: j_9.scheduled_at DESC, j_9.id DESC
                                Presorted Key: j_9.scheduled_at
                                ->  Index Scan Backward using queuert_job_pending_idx on queuert_job j_9
                                      Index Cond: ((type_name = 'seed:pending:order'::text) AND (priority = '-2'::integer))
                    ->  Limit
                          ->  Incremental Sort
                                Sort Key: j_10.scheduled_at DESC, j_10.id DESC
                                Presorted Key: j_10.scheduled_at
                                ->  Index Scan Backward using queuert_job_pending_idx on queuert_job j_10
                                      Index Cond: ((type_name = 'seed:pending:order'::text) AND (priority = '-3'::integer))
                    ->  Limit
                          ->  Incremental Sort
                                Sort Key: j_11.scheduled_at DESC, j_11.id DESC
                                Presorted Key: j_11.scheduled_at
                                ->  Index Scan Backward using queuert_job_pending_idx on queuert_job j_11
                                      Index Cond: ((type_name = 'seed:pending:order'::text) AND (priority = '-4'::integer))
                    ->  Limit
                          ->  Incremental Sort
                                Sort Key: j_12.scheduled_at DESC, j_12.id DESC
                                Presorted Key: j_12.scheduled_at
                                ->  Index Scan Backward using queuert_job_pending_idx on queuert_job j_12
                                      Index Cond: ((type_name = 'seed:pending:order'::text) AND (priority = '-5'::integer))
  ->  Index Scan using queuert_job_pkey on queuert_job h
        Index Cond: (id = j.chain_id)
```

2. `dynamic`

```
Nested Loop
  ->  Subquery Scan on j
        ->  Limit
              ->  Merge Append
                    Sort Key: j_2.scheduled_at DESC, j_2.id DESC
                    ->  Limit
                          ->  Incremental Sort
                                Sort Key: j_2.scheduled_at DESC, j_2.id DESC
                                Presorted Key: j_2.scheduled_at
                                ->  Index Scan Backward using queuert_job_pending_idx on queuert_job j_2
                                      Index Cond: ((type_name = 'seed:pending:order'::text) AND (priority = 5))
                                      Filter: ((scheduled_at < '<timestamp>'::timestamp with time zone) OR ((scheduled_at = '<timestamp>'::timestamp with time zone) AND (id < '<uuid>'::uuid)))
                    ->  Limit
                          ->  Incremental Sort
                                Sort Key: j_3.scheduled_at DESC, j_3.id DESC
                                Presorted Key: j_3.scheduled_at
                                ->  Index Scan Backward using queuert_job_pending_idx on queuert_job j_3
                                      Index Cond: ((type_name = 'seed:pending:order'::text) AND (priority = 4))
                                      Filter: ((scheduled_at < '<timestamp>'::timestamp with time zone) OR ((scheduled_at = '<timestamp>'::timestamp with time zone) AND (id < '<uuid>'::uuid)))
                    ->  Limit
                          ->  Incremental Sort
                                Sort Key: j_4.scheduled_at DESC, j_4.id DESC
                                Presorted Key: j_4.scheduled_at
                                ->  Index Scan Backward using queuert_job_pending_idx on queuert_job j_4
                                      Index Cond: ((type_name = 'seed:pending:order'::text) AND (priority = 3))
                                      Filter: ((scheduled_at < '<timestamp>'::timestamp with time zone) OR ((scheduled_at = '<timestamp>'::timestamp with time zone) AND (id < '<uuid>'::uuid)))
                    ->  Limit
                          ->  Incremental Sort
                                Sort Key: j_5.scheduled_at DESC, j_5.id DESC
                                Presorted Key: j_5.scheduled_at
                                ->  Index Scan Backward using queuert_job_pending_idx on queuert_job j_5
                                      Index Cond: ((type_name = 'seed:pending:order'::text) AND (priority = 2))
                                      Filter: ((scheduled_at < '<timestamp>'::timestamp with time zone) OR ((scheduled_at = '<timestamp>'::timestamp with time zone) AND (id < '<uuid>'::uuid)))
                    ->  Limit
                          ->  Incremental Sort
                                Sort Key: j_6.scheduled_at DESC, j_6.id DESC
                                Presorted Key: j_6.scheduled_at
                                ->  Index Scan Backward using queuert_job_pending_idx on queuert_job j_6
                                      Index Cond: ((type_name = 'seed:pending:order'::text) AND (priority = 1))
                                      Filter: ((scheduled_at < '<timestamp>'::timestamp with time zone) OR ((scheduled_at = '<timestamp>'::timestamp with time zone) AND (id < '<uuid>'::uuid)))
                    ->  Limit
                          ->  Incremental Sort
                                Sort Key: j_7.scheduled_at DESC, j_7.id DESC
                                Presorted Key: j_7.scheduled_at
                                ->  Index Scan Backward using queuert_job_pending_idx on queuert_job j_7
                                      Index Cond: ((type_name = 'seed:pending:order'::text) AND (priority = 0))
                                      Filter: ((scheduled_at < '<timestamp>'::timestamp with time zone) OR ((scheduled_at = '<timestamp>'::timestamp with time zone) AND (id < '<uuid>'::uuid)))
                    ->  Limit
                          ->  Incremental Sort
                                Sort Key: j_8.scheduled_at DESC, j_8.id DESC
                                Presorted Key: j_8.scheduled_at
                                ->  Index Scan Backward using queuert_job_pending_idx on queuert_job j_8
                                      Index Cond: ((type_name = 'seed:pending:order'::text) AND (priority = '-1'::integer))
                                      Filter: ((scheduled_at < '<timestamp>'::timestamp with time zone) OR ((scheduled_at = '<timestamp>'::timestamp with time zone) AND (id < '<uuid>'::uuid)))
                    ->  Limit
                          ->  Incremental Sort
                                Sort Key: j_9.scheduled_at DESC, j_9.id DESC
                                Presorted Key: j_9.scheduled_at
                                ->  Index Scan Backward using queuert_job_pending_idx on queuert_job j_9
                                      Index Cond: ((type_name = 'seed:pending:order'::text) AND (priority = '-2'::integer))
                                      Filter: ((scheduled_at < '<timestamp>'::timestamp with time zone) OR ((scheduled_at = '<timestamp>'::timestamp with time zone) AND (id < '<uuid>'::uuid)))
                    ->  Limit
                          ->  Incremental Sort
                                Sort Key: j_10.scheduled_at DESC, j_10.id DESC
                                Presorted Key: j_10.scheduled_at
                                ->  Index Scan Backward using queuert_job_pending_idx on queuert_job j_10
                                      Index Cond: ((type_name = 'seed:pending:order'::text) AND (priority = '-3'::integer))
                                      Filter: ((scheduled_at < '<timestamp>'::timestamp with time zone) OR ((scheduled_at = '<timestamp>'::timestamp with time zone) AND (id < '<uuid>'::uuid)))
                    ->  Limit
                          ->  Incremental Sort
                                Sort Key: j_11.scheduled_at DESC, j_11.id DESC
                                Presorted Key: j_11.scheduled_at
                                ->  Index Scan Backward using queuert_job_pending_idx on queuert_job j_11
                                      Index Cond: ((type_name = 'seed:pending:order'::text) AND (priority = '-4'::integer))
                                      Filter: ((scheduled_at < '<timestamp>'::timestamp with time zone) OR ((scheduled_at = '<timestamp>'::timestamp with time zone) AND (id < '<uuid>'::uuid)))
                    ->  Limit
                          ->  Incremental Sort
                                Sort Key: j_12.scheduled_at DESC, j_12.id DESC
                                Presorted Key: j_12.scheduled_at
                                ->  Index Scan Backward using queuert_job_pending_idx on queuert_job j_12
                                      Index Cond: ((type_name = 'seed:pending:order'::text) AND (priority = '-5'::integer))
                                      Filter: ((scheduled_at < '<timestamp>'::timestamp with time zone) OR ((scheduled_at = '<timestamp>'::timestamp with time zone) AND (id < '<uuid>'::uuid)))
  ->  Index Scan using queuert_job_pkey on queuert_job h
        Index Cond: (id = j.chain_id)
```

## listJobs/blocked/default

1. `dynamic`

```
Nested Loop
  ->  Subquery Scan on j
        ->  Limit
              ->  Incremental Sort
                    Sort Key: j_1.scheduled_at DESC, j_1.id DESC
                    Presorted Key: j_1.scheduled_at
                    ->  Index Scan Backward using queuert_job_blocked_idx on queuert_job j_1
                          Index Cond: (type_name = 'seed:blocked:fanin:1'::text)
  ->  Memoize
        Cache Key: j.chain_id
        Cache Mode: logical
        ->  Index Scan using queuert_job_pkey on queuert_job h
              Index Cond: (id = j.chain_id)
```

## listJobs/blocked/fromTo

1. `dynamic`

```
Nested Loop
  ->  Subquery Scan on j
        ->  Limit
              ->  Incremental Sort
                    Sort Key: j_1.scheduled_at DESC, j_1.id DESC
                    Presorted Key: j_1.scheduled_at
                    ->  Index Scan Backward using queuert_job_blocked_idx on queuert_job j_1
                          Index Cond: ((type_name = 'seed:blocked:fanin:1'::text) AND (scheduled_at >= '<timestamp>'::timestamp with time zone) AND (scheduled_at < ('<timestamp>'::timestamp with time zone + '00:00:00.001'::interval)))
  ->  Memoize
        Cache Key: j.chain_id
        Cache Mode: logical
        ->  Index Scan using queuert_job_pkey on queuert_job h
              Index Cond: (id = j.chain_id)
```

## listJobs/blocked/orderByCreatedAt

1. `dynamic`

```
Nested Loop
  ->  Subquery Scan on j
        ->  Limit
              ->  Incremental Sort
                    Sort Key: j_1.created_at DESC, j_1.id DESC
                    Presorted Key: j_1.created_at
                    ->  Index Scan Backward using queuert_job_idx on queuert_job j_1
                          Index Cond: (type_name = 'seed:blocked:fanin:1'::text)
                          Filter: (status = 'blocked'::text)
  ->  Memoize
        Cache Key: j.chain_id
        Cache Mode: logical
        ->  Index Scan using queuert_job_pkey on queuert_job h
              Index Cond: (id = j.chain_id)
```

## listJobs/blocked/cursor

1. `dynamic`

```
Nested Loop
  ->  Subquery Scan on j
        ->  Limit
              ->  Incremental Sort
                    Sort Key: j_1.scheduled_at DESC, j_1.id DESC
                    Presorted Key: j_1.scheduled_at
                    ->  Index Scan Backward using queuert_job_blocked_idx on queuert_job j_1
                          Index Cond: (type_name = 'seed:blocked:fanin:1'::text)
  ->  Memoize
        Cache Key: j.chain_id
        Cache Mode: logical
        ->  Index Scan using queuert_job_pkey on queuert_job h
              Index Cond: (id = j.chain_id)
```

2. `dynamic`

```
Nested Loop
  ->  Subquery Scan on j
        ->  Limit
              ->  Incremental Sort
                    Sort Key: j_1.scheduled_at DESC, j_1.id DESC
                    Presorted Key: j_1.scheduled_at
                    ->  Index Scan Backward using queuert_job_blocked_idx on queuert_job j_1
                          Index Cond: (type_name = 'seed:blocked:fanin:1'::text)
                          Filter: ((scheduled_at < '<timestamp>'::timestamp with time zone) OR ((scheduled_at = '<timestamp>'::timestamp with time zone) AND (id < '<uuid>'::uuid)))
  ->  Memoize
        Cache Key: j.chain_id
        Cache Mode: logical
        ->  Index Scan using queuert_job_pkey on queuert_job h
              Index Cond: (id = j.chain_id)
```

## listJobs/running/default

1. `dynamic`

```
Nested Loop
  ->  Subquery Scan on j
        ->  Limit
              ->  Incremental Sort
                    Sort Key: j_1.attempt_at DESC, j_1.id DESC
                    Presorted Key: j_1.attempt_at
                    ->  Index Scan Backward using queuert_job_running_idx on queuert_job j_1
                          Index Cond: (type_name = 'seed:running:order'::text)
  ->  Memoize
        Cache Key: j.chain_id
        Cache Mode: logical
        ->  Index Scan using queuert_job_pkey on queuert_job h
              Index Cond: (id = j.chain_id)
```

## listJobs/running/orderByCreatedAt

1. `dynamic`

```
Nested Loop
  ->  Subquery Scan on j
        ->  Limit
              ->  Incremental Sort
                    Sort Key: j_1.created_at DESC, j_1.id DESC
                    Presorted Key: j_1.created_at
                    ->  Index Scan Backward using queuert_job_idx on queuert_job j_1
                          Index Cond: (type_name = 'seed:running:order'::text)
                          Filter: (status = 'running'::text)
  ->  Memoize
        Cache Key: j.chain_id
        Cache Mode: logical
        ->  Index Scan using queuert_job_pkey on queuert_job h
              Index Cond: (id = j.chain_id)
```

## listJobs/running/cursor

1. `dynamic`

```
Nested Loop
  ->  Subquery Scan on j
        ->  Limit
              ->  Incremental Sort
                    Sort Key: j_1.attempt_at DESC, j_1.id DESC
                    Presorted Key: j_1.attempt_at
                    ->  Index Scan Backward using queuert_job_running_idx on queuert_job j_1
                          Index Cond: (type_name = 'seed:running:order'::text)
  ->  Memoize
        Cache Key: j.chain_id
        Cache Mode: logical
        ->  Index Scan using queuert_job_pkey on queuert_job h
              Index Cond: (id = j.chain_id)
```

2. `dynamic`

```
Nested Loop
  ->  Subquery Scan on j
        ->  Limit
              ->  Sort
                    Sort Key: j_1.attempt_at DESC, j_1.id DESC
                    ->  Bitmap Heap Scan on queuert_job j_1
                          Recheck Cond: (((type_name = 'seed:running:order'::text) AND (attempt_at < '<timestamp>'::timestamp with time zone) AND (status = 'running'::text)) OR ((type_name = 'seed:running:order'::text) AND (attempt_at = '<timestamp>'::timestamp with time zone) AND (status = 'running'::text)))
                          Filter: ((attempt_at < '<timestamp>'::timestamp with time zone) OR ((attempt_at = '<timestamp>'::timestamp with time zone) AND (id < '<uuid>'::uuid)))
                          ->  BitmapOr
                                ->  Bitmap Index Scan on queuert_job_running_idx
                                      Index Cond: ((type_name = 'seed:running:order'::text) AND (attempt_at < '<timestamp>'::timestamp with time zone))
                                ->  Bitmap Index Scan on queuert_job_running_idx
                                      Index Cond: ((type_name = 'seed:running:order'::text) AND (attempt_at = '<timestamp>'::timestamp with time zone))
  ->  Memoize
        Cache Key: j.chain_id
        Cache Mode: logical
        ->  Index Scan using queuert_job_pkey on queuert_job h
              Index Cond: (id = j.chain_id)
```

## listJobs/completed/default

1. `dynamic`

```
Nested Loop
  ->  Subquery Scan on j
        ->  Limit
              ->  Incremental Sort
                    Sort Key: j_1.completed_at DESC, j_1.id DESC
                    Presorted Key: j_1.completed_at
                    ->  Index Scan Backward using queuert_job_completed_idx on queuert_job j_1
                          Index Cond: (type_name = 'seed:completed:order'::text)
  ->  Memoize
        Cache Key: j.chain_id
        Cache Mode: logical
        ->  Index Scan using queuert_job_pkey on queuert_job h
              Index Cond: (id = j.chain_id)
```

## listJobs/completed/orderByCreatedAt

1. `dynamic`

```
Nested Loop
  ->  Subquery Scan on j
        ->  Limit
              ->  Incremental Sort
                    Sort Key: j_1.created_at DESC, j_1.id DESC
                    Presorted Key: j_1.created_at
                    ->  Index Scan Backward using queuert_job_idx on queuert_job j_1
                          Index Cond: (type_name = 'seed:completed:order'::text)
                          Filter: (status = 'completed'::text)
  ->  Memoize
        Cache Key: j.chain_id
        Cache Mode: logical
        ->  Index Scan using queuert_job_pkey on queuert_job h
              Index Cond: (id = j.chain_id)
```

## listJobs/completed/cursor

1. `dynamic`

```
Nested Loop
  ->  Subquery Scan on j
        ->  Limit
              ->  Incremental Sort
                    Sort Key: j_1.completed_at DESC, j_1.id DESC
                    Presorted Key: j_1.completed_at
                    ->  Index Scan Backward using queuert_job_completed_idx on queuert_job j_1
                          Index Cond: (type_name = 'seed:completed:order'::text)
  ->  Memoize
        Cache Key: j.chain_id
        Cache Mode: logical
        ->  Index Scan using queuert_job_pkey on queuert_job h
              Index Cond: (id = j.chain_id)
```

2. `dynamic`

```
Nested Loop
  ->  Subquery Scan on j
        ->  Limit
              ->  Incremental Sort
                    Sort Key: j_1.completed_at DESC, j_1.id DESC
                    Presorted Key: j_1.completed_at
                    ->  Index Scan Backward using queuert_job_completed_idx on queuert_job j_1
                          Index Cond: (type_name = 'seed:completed:order'::text)
                          Filter: ((completed_at < '<timestamp>'::timestamp with time zone) OR ((completed_at = '<timestamp>'::timestamp with time zone) AND (id < '<uuid>'::uuid)))
  ->  Memoize
        Cache Key: j.chain_id
        Cache Mode: logical
        ->  Index Scan using queuert_job_pkey on queuert_job h
              Index Cond: (id = j.chain_id)
```

## listJobs/failing/default

1. `dynamic`

```
Nested Loop
  ->  Subquery Scan on j
        ->  Limit
              ->  Incremental Sort
                    Sort Key: j_1.created_at DESC, j_1.id DESC
                    Presorted Key: j_1.created_at
                    ->  Index Scan Backward using queuert_job_failing_idx on queuert_job j_1
                          Index Cond: (type_name = 'seed:retried'::text)
                          Filter: (consecutive_failures >= 1)
  ->  Memoize
        Cache Key: j.chain_id
        Cache Mode: logical
        ->  Index Scan using queuert_job_pkey on queuert_job h
              Index Cond: (id = j.chain_id)
```

## listJobs/failing/sparse

1. `dynamic`

```
Nested Loop
  ->  Subquery Scan on j
        ->  Limit
              ->  Sort
                    Sort Key: j_1.created_at DESC, j_1.id DESC
                    ->  Bitmap Heap Scan on queuert_job j_1
                          Recheck Cond: ((type_name = 'seed:bg:0'::text) AND (consecutive_failures > 0))
                          Filter: (consecutive_failures >= 2)
                          ->  Bitmap Index Scan on queuert_job_failing_idx
                                Index Cond: (type_name = 'seed:bg:0'::text)
  ->  Index Scan using queuert_job_pkey on queuert_job h
        Index Cond: (id = j.chain_id)
```

## listJobs/failing/pending

1. `dynamic`

```
Nested Loop
  ->  Subquery Scan on j
        ->  Limit
              ->  Incremental Sort
                    Sort Key: j_1.created_at DESC, j_1.id DESC
                    Presorted Key: j_1.created_at
                    ->  Index Scan Backward using queuert_job_failing_idx on queuert_job j_1
                          Index Cond: (type_name = 'seed:retried'::text)
                          Filter: ((consecutive_failures >= 1) AND (status = 'pending'::text))
  ->  Memoize
        Cache Key: j.chain_id
        Cache Mode: logical
        ->  Index Scan using queuert_job_pkey on queuert_job h
              Index Cond: (id = j.chain_id)
```

## listJobs/failing/running

1. `dynamic`

```
Nested Loop
  ->  Subquery Scan on j
        ->  Limit
              ->  Sort
                    Sort Key: j_1.created_at DESC, j_1.id DESC
                    ->  Bitmap Heap Scan on queuert_job j_1
                          Recheck Cond: ((type_name = 'seed:bg:0'::text) AND (consecutive_failures > 0) AND (status = 'running'::text))
                          Filter: (consecutive_failures >= 1)
                          ->  BitmapAnd
                                ->  Bitmap Index Scan on queuert_job_failing_idx
                                      Index Cond: (type_name = 'seed:bg:0'::text)
                                ->  Bitmap Index Scan on queuert_job_attempt_by_idx
  ->  Memoize
        Cache Key: j.chain_id
        Cache Mode: logical
        ->  Index Scan using queuert_job_pkey on queuert_job h
              Index Cond: (id = j.chain_id)
```

## listChains/noStatus/default

1. `dynamic`

```
Nested Loop Left Join
  ->  Subquery Scan on head_job
        ->  Limit
              ->  Incremental Sort
                    Sort Key: head_job_1.created_at DESC, head_job_1.id DESC
                    Presorted Key: head_job_1.created_at
                    ->  Index Scan Backward using queuert_chain_idx on queuert_job head_job_1
                          Index Cond: (type_name = 'seed:pending:order'::text)
  ->  Index Scan using queuert_job_pkey on queuert_job
        Index Cond: (id = COALESCE(head_job.chain_tail_id, (SubPlan 1)))
        Filter: (chain_index > 0)
        SubPlan 1
          ->  Limit
                ->  Index Scan Backward using queuert_chain_index_idx on queuert_job x
                      Index Cond: (chain_id = head_job.id)
```

## listChains/noStatus/nonBlocking

1. `dynamic`

```
Limit
  ->  Incremental Sort
        Sort Key: head_job.created_at DESC, head_job.id DESC
        Presorted Key: head_job.created_at
        ->  Nested Loop Left Join
              ->  Index Scan Backward using queuert_chain_idx on queuert_job head_job
                    Index Cond: (type_name = 'seed:pending:order'::text)
                    Filter: ((NOT blocking) OR (NOT EXISTS(SubPlan 2)))
                    SubPlan 2
                      ->  Index Only Scan using queuert_job_blocker_chain_idx on queuert_job_blocker jb
                            Index Cond: (blocked_by_chain_id = head_job.id)
              ->  Index Scan using queuert_job_pkey on queuert_job
                    Index Cond: (id = COALESCE(head_job.chain_tail_id, (SubPlan 1)))
                    Filter: (chain_index > 0)
                    SubPlan 1
                      ->  Limit
                            ->  Index Scan Backward using queuert_chain_index_idx on queuert_job x
                                  Index Cond: (chain_id = head_job.id)
```

## listChains/noStatus/blocking

1. `dynamic`

```
Nested Loop Left Join
  ->  Subquery Scan on head_job
        ->  Limit
              ->  Sort
                    Sort Key: head_job_1.created_at DESC, head_job_1.id DESC
                    ->  Nested Loop Semi Join
                          ->  Bitmap Heap Scan on queuert_job head_job_1
                                Recheck Cond: ((type_name = 'seed:pending:order'::text) AND (chain_index = 0) AND blocking)
                                ->  Bitmap Index Scan on queuert_chain_blocking_idx
                                      Index Cond: (type_name = 'seed:pending:order'::text)
                          ->  Index Only Scan using queuert_job_blocker_chain_idx on queuert_job_blocker jb
                                Index Cond: (blocked_by_chain_id = head_job_1.id)
  ->  Index Scan using queuert_job_pkey on queuert_job
        Index Cond: (id = COALESCE(head_job.chain_tail_id, (SubPlan 1)))
        Filter: (chain_index > 0)
        SubPlan 1
          ->  Limit
                ->  Index Scan Backward using queuert_chain_index_idx on queuert_job x
                      Index Cond: (chain_id = head_job.id)
```

## listChains/noStatus/fromTo

1. `dynamic`

```
Nested Loop Left Join
  ->  Subquery Scan on head_job
        ->  Limit
              ->  Incremental Sort
                    Sort Key: head_job_1.created_at DESC, head_job_1.id DESC
                    Presorted Key: head_job_1.created_at
                    ->  Index Scan Backward using queuert_chain_idx on queuert_job head_job_1
                          Index Cond: ((type_name = 'seed:pending:order'::text) AND (created_at >= '<timestamp>'::timestamp with time zone) AND (created_at < ('<timestamp>'::timestamp with time zone + '00:00:00.001'::interval)))
  ->  Index Scan using queuert_job_pkey on queuert_job
        Index Cond: (id = COALESCE(head_job.chain_tail_id, (SubPlan 1)))
        Filter: (chain_index > 0)
        SubPlan 1
          ->  Limit
                ->  Index Scan Backward using queuert_chain_index_idx on queuert_job x
                      Index Cond: (chain_id = head_job.id)
```

## listChains/noStatus/cursor

1. `dynamic`

```
Nested Loop Left Join
  ->  Subquery Scan on head_job
        ->  Limit
              ->  Incremental Sort
                    Sort Key: head_job_1.created_at DESC, head_job_1.id DESC
                    Presorted Key: head_job_1.created_at
                    ->  Index Scan Backward using queuert_chain_idx on queuert_job head_job_1
                          Index Cond: (type_name = 'seed:pending:order'::text)
  ->  Index Scan using queuert_job_pkey on queuert_job
        Index Cond: (id = COALESCE(head_job.chain_tail_id, (SubPlan 1)))
        Filter: (chain_index > 0)
        SubPlan 1
          ->  Limit
                ->  Index Scan Backward using queuert_chain_index_idx on queuert_job x
                      Index Cond: (chain_id = head_job.id)
```

2. `dynamic`

```
Nested Loop Left Join
  ->  Subquery Scan on head_job
        ->  Limit
              ->  Incremental Sort
                    Sort Key: head_job_1.created_at DESC, head_job_1.id DESC
                    Presorted Key: head_job_1.created_at
                    ->  Index Scan Backward using queuert_chain_idx on queuert_job head_job_1
                          Index Cond: (type_name = 'seed:pending:order'::text)
                          Filter: ((created_at < '<timestamp>'::timestamp with time zone) OR ((created_at = '<timestamp>'::timestamp with time zone) AND (id < '<uuid>'::uuid)))
  ->  Index Scan using queuert_job_pkey on queuert_job
        Index Cond: (id = COALESCE(head_job.chain_tail_id, (SubPlan 1)))
        Filter: (chain_index > 0)
        SubPlan 1
          ->  Limit
                ->  Index Scan Backward using queuert_chain_index_idx on queuert_job x
                      Index Cond: (chain_id = head_job.id)
```

## listChains/pending/default

1. `dynamic`

```
Nested Loop Left Join
  ->  Subquery Scan on head_job
        ->  Limit
              ->  Incremental Sort
                    Sort Key: head_job_1.created_at DESC, head_job_1.id DESC
                    Presorted Key: head_job_1.created_at
                    ->  Index Scan Backward using queuert_chain_pending_idx on queuert_job head_job_1
                          Index Cond: (type_name = 'seed:pending:order'::text)
  ->  Index Scan using queuert_job_pkey on queuert_job
        Index Cond: (id = COALESCE(head_job.chain_tail_id, (SubPlan 1)))
        Filter: (chain_index > 0)
        SubPlan 1
          ->  Limit
                ->  Index Scan Backward using queuert_chain_index_idx on queuert_job x
                      Index Cond: (chain_id = head_job.id)
```

## listChains/pending/nonBlocking

1. `dynamic`

```
Limit
  ->  Incremental Sort
        Sort Key: head_job.created_at DESC, head_job.id DESC
        Presorted Key: head_job.created_at
        ->  Nested Loop Left Join
              ->  Index Scan Backward using queuert_chain_pending_idx on queuert_job head_job
                    Index Cond: (type_name = 'seed:pending:order'::text)
                    Filter: ((NOT blocking) OR (NOT EXISTS(SubPlan 2)))
                    SubPlan 2
                      ->  Index Only Scan using queuert_job_blocker_chain_idx on queuert_job_blocker jb
                            Index Cond: (blocked_by_chain_id = head_job.id)
              ->  Index Scan using queuert_job_pkey on queuert_job
                    Index Cond: (id = COALESCE(head_job.chain_tail_id, (SubPlan 1)))
                    Filter: (chain_index > 0)
                    SubPlan 1
                      ->  Limit
                            ->  Index Scan Backward using queuert_chain_index_idx on queuert_job x
                                  Index Cond: (chain_id = head_job.id)
```

## listChains/pending/blocking

1. `dynamic`

```
Nested Loop Left Join
  ->  Subquery Scan on head_job
        ->  Limit
              ->  Sort
                    Sort Key: head_job_1.created_at DESC, head_job_1.id DESC
                    ->  Nested Loop Semi Join
                          ->  Bitmap Heap Scan on queuert_job head_job_1
                                Recheck Cond: ((type_name = 'seed:pending:order'::text) AND (chain_index = 0) AND blocking)
                                Filter: (chain_status = 'pending'::text)
                                ->  Bitmap Index Scan on queuert_chain_blocking_idx
                                      Index Cond: (type_name = 'seed:pending:order'::text)
                          ->  Index Only Scan using queuert_job_blocker_chain_idx on queuert_job_blocker jb
                                Index Cond: (blocked_by_chain_id = head_job_1.id)
  ->  Index Scan using queuert_job_pkey on queuert_job
        Index Cond: (id = COALESCE(head_job.chain_tail_id, (SubPlan 1)))
        Filter: (chain_index > 0)
        SubPlan 1
          ->  Limit
                ->  Index Scan Backward using queuert_chain_index_idx on queuert_job x
                      Index Cond: (chain_id = head_job.id)
```

## listChains/pending/cursor

1. `dynamic`

```
Nested Loop Left Join
  ->  Subquery Scan on head_job
        ->  Limit
              ->  Incremental Sort
                    Sort Key: head_job_1.created_at DESC, head_job_1.id DESC
                    Presorted Key: head_job_1.created_at
                    ->  Index Scan Backward using queuert_chain_pending_idx on queuert_job head_job_1
                          Index Cond: (type_name = 'seed:pending:order'::text)
  ->  Index Scan using queuert_job_pkey on queuert_job
        Index Cond: (id = COALESCE(head_job.chain_tail_id, (SubPlan 1)))
        Filter: (chain_index > 0)
        SubPlan 1
          ->  Limit
                ->  Index Scan Backward using queuert_chain_index_idx on queuert_job x
                      Index Cond: (chain_id = head_job.id)
```

2. `dynamic`

```
Nested Loop Left Join
  ->  Subquery Scan on head_job
        ->  Limit
              ->  Incremental Sort
                    Sort Key: head_job_1.created_at DESC, head_job_1.id DESC
                    Presorted Key: head_job_1.created_at
                    ->  Index Scan Backward using queuert_chain_pending_idx on queuert_job head_job_1
                          Index Cond: (type_name = 'seed:pending:order'::text)
                          Filter: ((created_at < '<timestamp>'::timestamp with time zone) OR ((created_at = '<timestamp>'::timestamp with time zone) AND (id < '<uuid>'::uuid)))
  ->  Index Scan using queuert_job_pkey on queuert_job
        Index Cond: (id = COALESCE(head_job.chain_tail_id, (SubPlan 1)))
        Filter: (chain_index > 0)
        SubPlan 1
          ->  Limit
                ->  Index Scan Backward using queuert_chain_index_idx on queuert_job x
                      Index Cond: (chain_id = head_job.id)
```

## listChains/running/default

1. `dynamic`

```
Nested Loop Left Join
  ->  Subquery Scan on head_job
        ->  Limit
              ->  Incremental Sort
                    Sort Key: head_job_1.created_at DESC, head_job_1.id DESC
                    Presorted Key: head_job_1.created_at
                    ->  Index Scan Backward using queuert_chain_running_idx on queuert_job head_job_1
                          Index Cond: (type_name = 'seed:running:order'::text)
  ->  Index Scan using queuert_job_pkey on queuert_job
        Index Cond: (id = COALESCE(head_job.chain_tail_id, (SubPlan 1)))
        Filter: (chain_index > 0)
        SubPlan 1
          ->  Limit
                ->  Index Scan Backward using queuert_chain_index_idx on queuert_job x
                      Index Cond: (chain_id = head_job.id)
```

## listChains/running/nonBlocking

1. `dynamic`

```
Limit
  ->  Incremental Sort
        Sort Key: head_job.created_at DESC, head_job.id DESC
        Presorted Key: head_job.created_at
        ->  Nested Loop Left Join
              ->  Index Scan Backward using queuert_chain_running_idx on queuert_job head_job
                    Index Cond: (type_name = 'seed:running:order'::text)
                    Filter: ((NOT blocking) OR (NOT EXISTS(SubPlan 2)))
                    SubPlan 2
                      ->  Index Only Scan using queuert_job_blocker_chain_idx on queuert_job_blocker jb
                            Index Cond: (blocked_by_chain_id = head_job.id)
              ->  Index Scan using queuert_job_pkey on queuert_job
                    Index Cond: (id = COALESCE(head_job.chain_tail_id, (SubPlan 1)))
                    Filter: (chain_index > 0)
                    SubPlan 1
                      ->  Limit
                            ->  Index Scan Backward using queuert_chain_index_idx on queuert_job x
                                  Index Cond: (chain_id = head_job.id)
```

## listChains/running/blocking

1. `dynamic`

```
Nested Loop Left Join
  ->  Subquery Scan on head_job
        ->  Limit
              ->  Sort
                    Sort Key: head_job_1.created_at DESC, head_job_1.id DESC
                    ->  Nested Loop Semi Join
                          ->  Bitmap Heap Scan on queuert_job head_job_1
                                Recheck Cond: ((type_name = 'seed:running:order'::text) AND (chain_index = 0) AND blocking)
                                Filter: (chain_status = 'running'::text)
                                ->  Bitmap Index Scan on queuert_chain_blocking_idx
                                      Index Cond: (type_name = 'seed:running:order'::text)
                          ->  Index Only Scan using queuert_job_blocker_chain_idx on queuert_job_blocker jb
                                Index Cond: (blocked_by_chain_id = head_job_1.id)
  ->  Index Scan using queuert_job_pkey on queuert_job
        Index Cond: (id = COALESCE(head_job.chain_tail_id, (SubPlan 1)))
        Filter: (chain_index > 0)
        SubPlan 1
          ->  Limit
                ->  Index Scan Backward using queuert_chain_index_idx on queuert_job x
                      Index Cond: (chain_id = head_job.id)
```

## listChains/running/cursor

1. `dynamic`

```
Nested Loop Left Join
  ->  Subquery Scan on head_job
        ->  Limit
              ->  Incremental Sort
                    Sort Key: head_job_1.created_at DESC, head_job_1.id DESC
                    Presorted Key: head_job_1.created_at
                    ->  Index Scan Backward using queuert_chain_running_idx on queuert_job head_job_1
                          Index Cond: (type_name = 'seed:running:order'::text)
  ->  Index Scan using queuert_job_pkey on queuert_job
        Index Cond: (id = COALESCE(head_job.chain_tail_id, (SubPlan 1)))
        Filter: (chain_index > 0)
        SubPlan 1
          ->  Limit
                ->  Index Scan Backward using queuert_chain_index_idx on queuert_job x
                      Index Cond: (chain_id = head_job.id)
```

2. `dynamic`

```
Nested Loop Left Join
  ->  Subquery Scan on head_job
        ->  Limit
              ->  Incremental Sort
                    Sort Key: head_job_1.created_at DESC, head_job_1.id DESC
                    Presorted Key: head_job_1.created_at
                    ->  Index Scan Backward using queuert_chain_running_idx on queuert_job head_job_1
                          Index Cond: (type_name = 'seed:running:order'::text)
                          Filter: ((created_at < '<timestamp>'::timestamp with time zone) OR ((created_at = '<timestamp>'::timestamp with time zone) AND (id < '<uuid>'::uuid)))
  ->  Index Scan using queuert_job_pkey on queuert_job
        Index Cond: (id = COALESCE(head_job.chain_tail_id, (SubPlan 1)))
        Filter: (chain_index > 0)
        SubPlan 1
          ->  Limit
                ->  Index Scan Backward using queuert_chain_index_idx on queuert_job x
                      Index Cond: (chain_id = head_job.id)
```

## listChains/noStatus/overdue

1. `dynamic`

```
Nested Loop Left Join
  ->  Subquery Scan on head_job
        ->  Limit
              ->  Incremental Sort
                    Sort Key: head_job_1.chain_due_since DESC, head_job_1.id DESC
                    Presorted Key: head_job_1.chain_due_since
                    ->  Index Scan Backward using queuert_chain_due_idx on queuert_job head_job_1
                          Index Cond: ((type_name = 'seed:bg:0'::text) AND (chain_due_since < ('<timestamp>'::timestamp with time zone + '00:00:00.001'::interval)))
  ->  Index Scan using queuert_job_pkey on queuert_job
        Index Cond: (id = COALESCE(head_job.chain_tail_id, (SubPlan 1)))
        Filter: (chain_index > 0)
        SubPlan 1
          ->  Limit
                ->  Index Scan Backward using queuert_chain_index_idx on queuert_job x
                      Index Cond: (chain_id = head_job.id)
```

## listChains/noStatus/overdueBlocking

1. `dynamic`

```
Nested Loop Left Join
  ->  Subquery Scan on head_job
        ->  Limit
              ->  Sort
                    Sort Key: head_job_1.chain_due_since DESC, head_job_1.id DESC
                    ->  Nested Loop Semi Join
                          ->  Bitmap Heap Scan on queuert_job head_job_1
                                Recheck Cond: ((type_name = 'seed:bg:0'::text) AND (chain_index = 0) AND blocking)
                                Filter: ((chain_status <> 'completed'::text) AND (chain_due_since < ('<timestamp>'::timestamp with time zone + '00:00:00.001'::interval)))
                                ->  Bitmap Index Scan on queuert_chain_blocking_idx
                                      Index Cond: (type_name = 'seed:bg:0'::text)
                          ->  Index Only Scan using queuert_job_blocker_chain_idx on queuert_job_blocker jb
                                Index Cond: (blocked_by_chain_id = head_job_1.id)
  ->  Index Scan using queuert_job_pkey on queuert_job
        Index Cond: (id = COALESCE(head_job.chain_tail_id, (SubPlan 1)))
        Filter: (chain_index > 0)
        SubPlan 1
          ->  Limit
                ->  Index Scan Backward using queuert_chain_index_idx on queuert_job x
                      Index Cond: (chain_id = head_job.id)
```

## listChains/completed/default

1. `dynamic`

```
Nested Loop Left Join
  ->  Subquery Scan on head_job
        ->  Limit
              ->  Incremental Sort
                    Sort Key: head_job_1.chain_completed_at DESC, head_job_1.id DESC
                    Presorted Key: head_job_1.chain_completed_at
                    ->  Index Scan Backward using queuert_chain_completed_idx on queuert_job head_job_1
                          Index Cond: (type_name = 'seed:completed:order'::text)
  ->  Index Scan using queuert_job_pkey on queuert_job
        Index Cond: (id = COALESCE(head_job.chain_tail_id, (SubPlan 1)))
        Filter: (chain_index > 0)
        SubPlan 1
          ->  Limit
                ->  Index Scan Backward using queuert_chain_index_idx on queuert_job x
                      Index Cond: (chain_id = head_job.id)
```

## listChains/completed/nonBlocking

1. `dynamic`

```
Limit
  ->  Incremental Sort
        Sort Key: head_job.chain_completed_at DESC, head_job.id DESC
        Presorted Key: head_job.chain_completed_at
        ->  Nested Loop Left Join
              ->  Index Scan Backward using queuert_chain_completed_idx on queuert_job head_job
                    Index Cond: (type_name = 'seed:completed:order'::text)
                    Filter: ((NOT blocking) OR (NOT EXISTS(SubPlan 2)))
                    SubPlan 2
                      ->  Index Only Scan using queuert_job_blocker_chain_idx on queuert_job_blocker jb
                            Index Cond: (blocked_by_chain_id = head_job.id)
              ->  Index Scan using queuert_job_pkey on queuert_job
                    Index Cond: (id = COALESCE(head_job.chain_tail_id, (SubPlan 1)))
                    Filter: (chain_index > 0)
                    SubPlan 1
                      ->  Limit
                            ->  Index Scan Backward using queuert_chain_index_idx on queuert_job x
                                  Index Cond: (chain_id = head_job.id)
```

## listChains/completed/blocking

1. `dynamic`

```
Nested Loop Left Join
  ->  Subquery Scan on head_job
        ->  Limit
              ->  Sort
                    Sort Key: head_job_1.chain_completed_at DESC, head_job_1.id DESC
                    ->  Nested Loop Semi Join
                          ->  Bitmap Heap Scan on queuert_job head_job_1
                                Recheck Cond: ((type_name = 'seed:completed:order'::text) AND (chain_index = 0) AND blocking)
                                Filter: (chain_status = 'completed'::text)
                                ->  Bitmap Index Scan on queuert_chain_blocking_idx
                                      Index Cond: (type_name = 'seed:completed:order'::text)
                          ->  Index Only Scan using queuert_job_blocker_chain_idx on queuert_job_blocker jb
                                Index Cond: (blocked_by_chain_id = head_job_1.id)
  ->  Index Scan using queuert_job_pkey on queuert_job
        Index Cond: (id = COALESCE(head_job.chain_tail_id, (SubPlan 1)))
        Filter: (chain_index > 0)
        SubPlan 1
          ->  Limit
                ->  Index Scan Backward using queuert_chain_index_idx on queuert_job x
                      Index Cond: (chain_id = head_job.id)
```

## listChains/completed/cursor

1. `dynamic`

```
Nested Loop Left Join
  ->  Subquery Scan on head_job
        ->  Limit
              ->  Incremental Sort
                    Sort Key: head_job_1.chain_completed_at DESC, head_job_1.id DESC
                    Presorted Key: head_job_1.chain_completed_at
                    ->  Index Scan Backward using queuert_chain_completed_idx on queuert_job head_job_1
                          Index Cond: (type_name = 'seed:completed:order'::text)
  ->  Index Scan using queuert_job_pkey on queuert_job
        Index Cond: (id = COALESCE(head_job.chain_tail_id, (SubPlan 1)))
        Filter: (chain_index > 0)
        SubPlan 1
          ->  Limit
                ->  Index Scan Backward using queuert_chain_index_idx on queuert_job x
                      Index Cond: (chain_id = head_job.id)
```

2. `dynamic`

```
Nested Loop Left Join
  ->  Subquery Scan on head_job
        ->  Limit
              ->  Incremental Sort
                    Sort Key: head_job_1.chain_completed_at DESC, head_job_1.id DESC
                    Presorted Key: head_job_1.chain_completed_at
                    ->  Index Scan Backward using queuert_chain_completed_idx on queuert_job head_job_1
                          Index Cond: (type_name = 'seed:completed:order'::text)
                          Filter: ((chain_completed_at < '<timestamp>'::timestamp with time zone) OR ((chain_completed_at = '<timestamp>'::timestamp with time zone) AND (id < '<uuid>'::uuid)))
  ->  Index Scan using queuert_job_pkey on queuert_job
        Index Cond: (id = COALESCE(head_job.chain_tail_id, (SubPlan 1)))
        Filter: (chain_index > 0)
        SubPlan 1
          ->  Limit
                ->  Index Scan Backward using queuert_chain_index_idx on queuert_job x
                      Index Cond: (chain_id = head_job.id)
```

## listChainJobs/default

1. `dynamic`

```
Limit
  ->  Sort
        Sort Key: j.chain_index, j.id
        ->  Nested Loop
              ->  Index Scan using queuert_job_pkey on queuert_job h
                    Index Cond: (id = '<uuid>'::uuid)
              ->  Bitmap Heap Scan on queuert_job j
                    Recheck Cond: ((id = '<uuid>'::uuid) OR ((chain_id = '<uuid>'::uuid) AND (chain_index > 0)))
                    Filter: (((id = '<uuid>'::uuid) AND (chain_index = 0)) OR ((chain_id = '<uuid>'::uuid) AND (chain_index > 0)))
                    ->  BitmapOr
                          ->  Bitmap Index Scan on queuert_job_pkey
                                Index Cond: (id = '<uuid>'::uuid)
                          ->  Bitmap Index Scan on queuert_chain_index_idx
                                Index Cond: ((chain_id = '<uuid>'::uuid) AND (chain_index > 0))
```

## listChainJobs/cursor

1. `dynamic`

```
Limit
  ->  Sort
        Sort Key: j.chain_index, j.id
        ->  Nested Loop
              ->  Index Scan using queuert_job_pkey on queuert_job h
                    Index Cond: (id = '<uuid>'::uuid)
              ->  Bitmap Heap Scan on queuert_job j
                    Recheck Cond: ((id = '<uuid>'::uuid) OR ((chain_id = '<uuid>'::uuid) AND (chain_index > 0)))
                    Filter: (((id = '<uuid>'::uuid) AND (chain_index = 0)) OR ((chain_id = '<uuid>'::uuid) AND (chain_index > 0)))
                    ->  BitmapOr
                          ->  Bitmap Index Scan on queuert_job_pkey
                                Index Cond: (id = '<uuid>'::uuid)
                          ->  Bitmap Index Scan on queuert_chain_index_idx
                                Index Cond: ((chain_id = '<uuid>'::uuid) AND (chain_index > 0))
```

2. `dynamic`

```
Limit
  ->  Sort
        Sort Key: j.chain_index, j.id
        ->  Nested Loop
              Join Filter: (j.chain_index > c.chain_index)
              ->  Nested Loop
                    ->  Index Scan using queuert_job_pkey on queuert_job c
                          Index Cond: (id = '<uuid>'::uuid)
                          Filter: (chain_id = '<uuid>'::uuid)
                    ->  Index Scan using queuert_job_pkey on queuert_job h
                          Index Cond: (id = '<uuid>'::uuid)
              ->  Bitmap Heap Scan on queuert_job j
                    Recheck Cond: ((id = '<uuid>'::uuid) OR ((chain_id = '<uuid>'::uuid) AND (chain_index > 0)))
                    Filter: (((id = '<uuid>'::uuid) AND (chain_index = 0)) OR ((chain_id = '<uuid>'::uuid) AND (chain_index > 0)))
                    ->  BitmapOr
                          ->  Bitmap Index Scan on queuert_job_pkey
                                Index Cond: (id = '<uuid>'::uuid)
                          ->  Bitmap Index Scan on queuert_chain_index_idx
                                Index Cond: ((chain_id = '<uuid>'::uuid) AND (chain_index > 0))
```

## listBlockedJobs/default

1. `dynamic`

```
Nested Loop
  ->  Subquery Scan on j
        ->  Limit
              ->  Gather Merge
                    Workers Planned: 2
                    ->  Sort
                          Sort Key: j_1.created_at DESC, j_1.id DESC
                          ->  Hash Join
                                Hash Cond: (j_1.id = jb.job_id)
                                ->  Parallel Seq Scan on queuert_job j_1
                                ->  Hash
                                      ->  HashAggregate
                                            Group Key: jb.job_id
                                            ->  Bitmap Heap Scan on queuert_job_blocker jb
                                                  Recheck Cond: (blocked_by_chain_id = '<uuid>'::uuid)
                                                  ->  Bitmap Index Scan on queuert_job_blocker_chain_idx
                                                        Index Cond: (blocked_by_chain_id = '<uuid>'::uuid)
  ->  Memoize
        Cache Key: j.chain_id
        Cache Mode: logical
        ->  Index Scan using queuert_job_pkey on queuert_job h
              Index Cond: (id = j.chain_id)
```

## listBlockedJobs/cursor

1. `dynamic`

```
Nested Loop
  ->  Subquery Scan on j
        ->  Limit
              ->  Gather Merge
                    Workers Planned: 2
                    ->  Sort
                          Sort Key: j_1.created_at DESC, j_1.id DESC
                          ->  Hash Join
                                Hash Cond: (j_1.id = jb.job_id)
                                ->  Parallel Seq Scan on queuert_job j_1
                                ->  Hash
                                      ->  HashAggregate
                                            Group Key: jb.job_id
                                            ->  Bitmap Heap Scan on queuert_job_blocker jb
                                                  Recheck Cond: (blocked_by_chain_id = '<uuid>'::uuid)
                                                  ->  Bitmap Index Scan on queuert_job_blocker_chain_idx
                                                        Index Cond: (blocked_by_chain_id = '<uuid>'::uuid)
  ->  Memoize
        Cache Key: j.chain_id
        Cache Mode: logical
        ->  Index Scan using queuert_job_pkey on queuert_job h
              Index Cond: (id = j.chain_id)
```

2. `dynamic`

```
Nested Loop
  ->  Subquery Scan on j
        ->  Limit
              ->  Gather Merge
                    Workers Planned: 2
                    ->  Sort
                          Sort Key: j_1.created_at DESC, j_1.id DESC
                          ->  Hash Join
                                Hash Cond: (j_1.id = jb.job_id)
                                ->  Parallel Seq Scan on queuert_job j_1
                                      Filter: ((created_at < '<timestamp>'::timestamp with time zone) OR ((created_at = '<timestamp>'::timestamp with time zone) AND (id < '<uuid>'::uuid)))
                                ->  Hash
                                      ->  HashAggregate
                                            Group Key: jb.job_id
                                            ->  Bitmap Heap Scan on queuert_job_blocker jb
                                                  Recheck Cond: (blocked_by_chain_id = '<uuid>'::uuid)
                                                  ->  Bitmap Index Scan on queuert_job_blocker_chain_idx
                                                        Index Cond: (blocked_by_chain_id = '<uuid>'::uuid)
  ->  Memoize
        Cache Key: j.chain_id
        Cache Mode: logical
        ->  Index Scan using queuert_job_pkey on queuert_job h
              Index Cond: (id = j.chain_id)
```

## listWorkers/default

1. `dynamic`

```
Limit
  ->  Incremental Sort
        Sort Key: started_at, id
        Presorted Key: started_at
        ->  Index Scan using queuert_worker_idx on queuert_worker w
```

## listWorkers/typeName

1. `dynamic`

```
Limit
  ->  Incremental Sort
        Sort Key: started_at, id
        Presorted Key: started_at
        ->  Index Scan using queuert_worker_idx on queuert_worker w
              Filter: ('seed:pending:order'::text = ANY (type_names))
```

## listWorkers/expired

1. `dynamic`

```
Limit
  ->  Sort
        Sort Key: started_at, id
        ->  Seq Scan on queuert_worker w
              Filter: (lease_until <= statement_timestamp())
```

## listWorkers/cursor

1. `dynamic`

```
Limit
  ->  Incremental Sort
        Sort Key: started_at, id
        Presorted Key: started_at
        ->  Index Scan using queuert_worker_idx on queuert_worker w
```

2. `dynamic`

```
Limit
  ->  Incremental Sort
        Sort Key: started_at, id
        Presorted Key: started_at
        ->  Index Scan using queuert_worker_idx on queuert_worker w
              Filter: ((started_at > '<timestamp>'::timestamp with time zone) OR ((started_at = '<timestamp>'::timestamp with time zone) AND (id > '<uuid>'::uuid)))
```

## listWorkerJobs/default

1. `dynamic`

```
Nested Loop
  ->  Subquery Scan on j
        ->  Limit
              ->  Incremental Sort
                    Sort Key: j_1.attempt_at, j_1.id
                    Presorted Key: j_1.attempt_at
                    ->  Index Scan using queuert_job_attempt_by_idx on queuert_job j_1
                          Index Cond: (attempt_by = '<uuid>'::uuid)
  ->  Index Scan using queuert_job_pkey on queuert_job h
        Index Cond: (id = j.chain_id)
```

## listWorkerJobs/cursor

1. `dynamic`

```
Nested Loop
  ->  Subquery Scan on j
        ->  Limit
              ->  Incremental Sort
                    Sort Key: j_1.attempt_at, j_1.id
                    Presorted Key: j_1.attempt_at
                    ->  Index Scan using queuert_job_attempt_by_idx on queuert_job j_1
                          Index Cond: (attempt_by = '<uuid>'::uuid)
  ->  Index Scan using queuert_job_pkey on queuert_job h
        Index Cond: (id = j.chain_id)
```

2. `dynamic`

```
Nested Loop
  ->  Subquery Scan on j
        ->  Limit
              ->  Incremental Sort
                    Sort Key: j_1.attempt_at, j_1.id
                    Presorted Key: j_1.attempt_at
                    ->  Index Scan using queuert_job_attempt_by_idx on queuert_job j_1
                          Index Cond: (attempt_by = '<uuid>'::uuid)
                          Filter: ((attempt_at > '<timestamp>'::timestamp with time zone) OR ((attempt_at = '<timestamp>'::timestamp with time zone) AND (id > '<uuid>'::uuid)))
  ->  Index Scan using queuert_job_pkey on queuert_job h
        Index Cond: (id = j.chain_id)
```

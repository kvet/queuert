# MySQL query plans

Plans of every statement each query-performance case runs, at scale 100, without cost and row estimates, and with IDs and timestamps replaced by placeholders. Rerun `pnpm start` after a query or index change and review the diff.

## getChains/default

1. `getChains`

```
-> Nested loop left join
    -> Nested loop inner join
        -> Filter: (d.id is not null)
            -> Materialize table function
        -> Filter: (h.chain_index = 0)
            -> Single-row index lookup on h using PRIMARY (id = d.id)
    -> Filter: (t.id = (select #2))
        -> Single-row index lookup on t using PRIMARY (id = (select #2))
        -> Select #2 (subquery in condition; dependent)
            -> Limit: 1 row(s)
                -> Sort: tail_lookup.chain_index DESC, limit input to 1 row(s) per chunk
                    -> Filter: (tail_lookup.chain_index > 0)
                        -> Covering index lookup on tail_lookup using queuert_chain_index_idx (chain_id = h.id)
```

## getChains/lock

1. `getChainsLocked`

```
-> Nested loop left join
    -> Nested loop inner join
        -> Filter: (d.id is not null)
            -> Materialize table function
        -> Filter: (h.chain_index = 0)
            -> Single-row index lookup on h using PRIMARY (id = d.id)
    -> Filter: (t.id = (select #2))
        -> Single-row index lookup on t using PRIMARY (id = (select #2))
        -> Select #2 (subquery in condition; dependent)
            -> Limit: 1 row(s)
                -> Sort: tail_lookup.chain_index DESC, limit input to 1 row(s) per chunk
                    -> Filter: (tail_lookup.chain_index > 0)
                        -> Covering index lookup on tail_lookup using queuert_chain_index_idx (chain_id = h.id)
```

## getChains/batch100

1. `getChains`

```
-> Nested loop left join
    -> Nested loop inner join
        -> Filter: (d.id is not null)
            -> Materialize table function
        -> Filter: (h.chain_index = 0)
            -> Single-row index lookup on h using PRIMARY (id = d.id)
    -> Filter: (t.id = (select #2))
        -> Single-row index lookup on t using PRIMARY (id = (select #2))
        -> Select #2 (subquery in condition; dependent)
            -> Limit: 1 row(s)
                -> Sort: tail_lookup.chain_index DESC, limit input to 1 row(s) per chunk
                    -> Filter: (tail_lookup.chain_index > 0)
                        -> Covering index lookup on tail_lookup using queuert_chain_index_idx (chain_id = h.id)
```

## getChains/lockBatch100

1. `getChainsLocked`

```
-> Nested loop left join
    -> Nested loop inner join
        -> Filter: (d.id is not null)
            -> Materialize table function
        -> Filter: (h.chain_index = 0)
            -> Single-row index lookup on h using PRIMARY (id = d.id)
    -> Filter: (t.id = (select #2))
        -> Single-row index lookup on t using PRIMARY (id = (select #2))
        -> Select #2 (subquery in condition; dependent)
            -> Limit: 1 row(s)
                -> Sort: tail_lookup.chain_index DESC, limit input to 1 row(s) per chunk
                    -> Filter: (tail_lookup.chain_index > 0)
                        -> Covering index lookup on tail_lookup using queuert_chain_index_idx (chain_id = h.id)
```

## getChainTails/default

1. `getChainTails`

```
-> Nested loop inner join
    -> Nested loop inner join
        -> Filter: (d.id is not null)
            -> Materialize table function
        -> Filter: (h.chain_index = 0)
            -> Single-row index lookup on h using PRIMARY (id = d.id)
    -> Filter: (j.id = coalesce((select #2),h.id))
        -> Single-row index lookup on j using PRIMARY (id = coalesce((select #2),h.id))
        -> Select #2 (subquery in condition; dependent)
            -> Limit: 1 row(s)
                -> Sort: tail_lookup.chain_index DESC, limit input to 1 row(s) per chunk
                    -> Filter: (tail_lookup.chain_index > 0)
                        -> Covering index lookup on tail_lookup using queuert_chain_index_idx (chain_id = h.id)
```

## getChainTails/lock

1. `lockChainHeads`

```
-> Nested loop inner join
    -> Filter: (d.id is not null)
        -> Materialize table function
    -> Filter: (h.chain_index = 0)
        -> Single-row index lookup on h using PRIMARY (id = d.id)
```

2. `getChainTailsLocked`

```
-> Nested loop inner join
    -> Nested loop inner join
        -> Filter: (d.id is not null)
            -> Materialize table function
        -> Filter: (h.chain_index = 0)
            -> Single-row index lookup on h using PRIMARY (id = d.id)
    -> Filter: (j.id = coalesce((select #2),h.id))
        -> Single-row index lookup on j using PRIMARY (id = coalesce((select #2),h.id))
        -> Select #2 (subquery in condition; dependent)
            -> Limit: 1 row(s)
                -> Sort: tail_lookup.chain_index DESC, limit input to 1 row(s) per chunk
                    -> Filter: (tail_lookup.chain_index > 0)
                        -> Covering index lookup on tail_lookup using queuert_chain_index_idx (chain_id = h.id)
```

## getChainTails/batch100

1. `getChainTails`

```
-> Nested loop inner join
    -> Nested loop inner join
        -> Filter: (d.id is not null)
            -> Materialize table function
        -> Filter: (h.chain_index = 0)
            -> Single-row index lookup on h using PRIMARY (id = d.id)
    -> Filter: (j.id = coalesce((select #2),h.id))
        -> Single-row index lookup on j using PRIMARY (id = coalesce((select #2),h.id))
        -> Select #2 (subquery in condition; dependent)
            -> Limit: 1 row(s)
                -> Sort: tail_lookup.chain_index DESC, limit input to 1 row(s) per chunk
                    -> Filter: (tail_lookup.chain_index > 0)
                        -> Covering index lookup on tail_lookup using queuert_chain_index_idx (chain_id = h.id)
```

## getChainTails/lockBatch100

1. `lockChainHeads`

```
-> Nested loop inner join
    -> Filter: (d.id is not null)
        -> Materialize table function
    -> Filter: (h.chain_index = 0)
        -> Single-row index lookup on h using PRIMARY (id = d.id)
```

2. `getChainTailsLocked`

```
-> Nested loop inner join
    -> Nested loop inner join
        -> Filter: (d.id is not null)
            -> Materialize table function
        -> Filter: (h.chain_index = 0)
            -> Single-row index lookup on h using PRIMARY (id = d.id)
    -> Filter: (j.id = coalesce((select #2),h.id))
        -> Single-row index lookup on j using PRIMARY (id = coalesce((select #2),h.id))
        -> Select #2 (subquery in condition; dependent)
            -> Limit: 1 row(s)
                -> Sort: tail_lookup.chain_index DESC, limit input to 1 row(s) per chunk
                    -> Filter: (tail_lookup.chain_index > 0)
                        -> Covering index lookup on tail_lookup using queuert_chain_index_idx (chain_id = h.id)
```

## getChainTails/lockBlockers

1. `readChainBlockerEdges`

```
-> Nested loop left join
    -> Nested loop left join
        -> Table scan on h
            -> Materialize union CTE locked_heads if needed with deduplication
                -> Materialize table function
                -> Nested loop inner join
                    -> Nested loop inner join
                        -> Filter: (d.id is not null)
                            -> Materialize table function
                        -> Covering index lookup on m using queuert_chain_index_idx (chain_id = d.id)
                    -> Covering index lookup on jb using PRIMARY (job_id = m.id)
        -> Covering index lookup on j using queuert_chain_index_idx (chain_id = h.id)
    -> Nested loop inner join
        -> Covering index lookup on jb using PRIMARY (job_id = j.id)
        -> Single-row covering index lookup on locked_heads using <auto_distinct_key> (id = jb.blocked_by_chain_id)
            -> Materialize union CTE locked_heads if needed (query plan printed elsewhere) with deduplication
```

2. `lockChainHeads`

```
-> Nested loop inner join
    -> Filter: (d.id is not null)
        -> Materialize table function
    -> Filter: (h.chain_index = 0)
        -> Single-row index lookup on h using PRIMARY (id = d.id)
```

3. `readChainBlockerEdges`

```
-> Nested loop left join
    -> Nested loop left join
        -> Table scan on h
            -> Materialize union CTE locked_heads if needed with deduplication
                -> Materialize table function
                -> Nested loop inner join
                    -> Nested loop inner join
                        -> Filter: (d.id is not null)
                            -> Materialize table function
                        -> Covering index lookup on m using queuert_chain_index_idx (chain_id = d.id)
                    -> Covering index lookup on jb using PRIMARY (job_id = m.id)
        -> Covering index lookup on j using queuert_chain_index_idx (chain_id = h.id)
    -> Nested loop inner join
        -> Covering index lookup on jb using PRIMARY (job_id = j.id)
        -> Single-row covering index lookup on locked_heads using <auto_distinct_key> (id = jb.blocked_by_chain_id)
            -> Materialize union CTE locked_heads if needed (query plan printed elsewhere) with deduplication
```

4. `lockChainHeads`

```
-> Nested loop inner join
    -> Filter: (d.id is not null)
        -> Materialize table function
    -> Filter: (h.chain_index = 0)
        -> Single-row index lookup on h using PRIMARY (id = d.id)
```

5. `lockChainHeads`

```
-> Nested loop inner join
    -> Filter: (d.id is not null)
        -> Materialize table function
    -> Filter: (h.chain_index = 0)
        -> Single-row index lookup on h using PRIMARY (id = d.id)
```

6. `getChainTailsLocked`

```
-> Nested loop inner join
    -> Nested loop inner join
        -> Filter: (d.id is not null)
            -> Materialize table function
        -> Filter: (h.chain_index = 0)
            -> Single-row index lookup on h using PRIMARY (id = d.id)
    -> Filter: (j.id = coalesce((select #2),h.id))
        -> Single-row index lookup on j using PRIMARY (id = coalesce((select #2),h.id))
        -> Select #2 (subquery in condition; dependent)
            -> Limit: 1 row(s)
                -> Sort: tail_lookup.chain_index DESC, limit input to 1 row(s) per chunk
                    -> Filter: (tail_lookup.chain_index > 0)
                        -> Covering index lookup on tail_lookup using queuert_chain_index_idx (chain_id = h.id)
```

## getChainTails/lockBlockersBatch100

1. `readChainBlockerEdges`

```
-> Nested loop left join
    -> Nested loop left join
        -> Table scan on h
            -> Materialize union CTE locked_heads if needed with deduplication
                -> Materialize table function
                -> Nested loop inner join
                    -> Nested loop inner join
                        -> Filter: (d.id is not null)
                            -> Materialize table function
                        -> Covering index lookup on m using queuert_chain_index_idx (chain_id = d.id)
                    -> Covering index lookup on jb using PRIMARY (job_id = m.id)
        -> Covering index lookup on j using queuert_chain_index_idx (chain_id = h.id)
    -> Nested loop inner join
        -> Covering index lookup on jb using PRIMARY (job_id = j.id)
        -> Single-row covering index lookup on locked_heads using <auto_distinct_key> (id = jb.blocked_by_chain_id)
            -> Materialize union CTE locked_heads if needed (query plan printed elsewhere) with deduplication
```

2. `lockChainHeads`

```
-> Nested loop inner join
    -> Filter: (d.id is not null)
        -> Materialize table function
    -> Filter: (h.chain_index = 0)
        -> Single-row index lookup on h using PRIMARY (id = d.id)
```

3. `readChainBlockerEdges`

```
-> Nested loop left join
    -> Nested loop left join
        -> Table scan on h
            -> Materialize union CTE locked_heads if needed with deduplication
                -> Materialize table function
                -> Nested loop inner join
                    -> Nested loop inner join
                        -> Filter: (d.id is not null)
                            -> Materialize table function
                        -> Covering index lookup on m using queuert_chain_index_idx (chain_id = d.id)
                    -> Covering index lookup on jb using PRIMARY (job_id = m.id)
        -> Covering index lookup on j using queuert_chain_index_idx (chain_id = h.id)
    -> Nested loop inner join
        -> Covering index lookup on jb using PRIMARY (job_id = j.id)
        -> Single-row covering index lookup on locked_heads using <auto_distinct_key> (id = jb.blocked_by_chain_id)
            -> Materialize union CTE locked_heads if needed (query plan printed elsewhere) with deduplication
```

4. `lockChainHeads`

```
-> Nested loop inner join
    -> Filter: (d.id is not null)
        -> Materialize table function
    -> Filter: (h.chain_index = 0)
        -> Single-row index lookup on h using PRIMARY (id = d.id)
```

5. `lockChainHeads`

```
-> Nested loop inner join
    -> Filter: (d.id is not null)
        -> Materialize table function
    -> Filter: (h.chain_index = 0)
        -> Single-row index lookup on h using PRIMARY (id = d.id)
```

6. `getChainTailsLocked`

```
-> Nested loop inner join
    -> Nested loop inner join
        -> Filter: (d.id is not null)
            -> Materialize table function
        -> Filter: (h.chain_index = 0)
            -> Single-row index lookup on h using PRIMARY (id = d.id)
    -> Filter: (j.id = coalesce((select #2),h.id))
        -> Single-row index lookup on j using PRIMARY (id = coalesce((select #2),h.id))
        -> Select #2 (subquery in condition; dependent)
            -> Limit: 1 row(s)
                -> Sort: tail_lookup.chain_index DESC, limit input to 1 row(s) per chunk
                    -> Filter: (tail_lookup.chain_index > 0)
                        -> Covering index lookup on tail_lookup using queuert_chain_index_idx (chain_id = h.id)
```

## getJobs/default

1. `getJobs`

```
-> Nested loop inner join
    -> Nested loop inner join
        -> Filter: (d.id is not null)
            -> Materialize table function
        -> Single-row index lookup on j using PRIMARY (id = d.id)
    -> Single-row index lookup on h using PRIMARY (id = j.chain_id)
```

## getJobs/lock

1. `getJobChainIds`

```
-> Nested loop inner join
    -> Filter: (d.id is not null)
        -> Materialize table function
    -> Single-row index lookup on j using PRIMARY (id = d.id)
```

2. `lockChainHeads`

```
-> Nested loop inner join
    -> Filter: (d.id is not null)
        -> Materialize table function
    -> Filter: (h.chain_index = 0)
        -> Single-row index lookup on h using PRIMARY (id = d.id)
```

3. `getJobsLocked`

```
-> Nested loop inner join
    -> Nested loop inner join
        -> Filter: (d.id is not null)
            -> Materialize table function
        -> Single-row index lookup on j using PRIMARY (id = d.id)
    -> Single-row index lookup on h using PRIMARY (id = j.chain_id)
```

## getJobs/batch100

1. `getJobs`

```
-> Nested loop inner join
    -> Nested loop inner join
        -> Filter: (d.id is not null)
            -> Materialize table function
        -> Single-row index lookup on j using PRIMARY (id = d.id)
    -> Single-row index lookup on h using PRIMARY (id = j.chain_id)
```

## getJobs/lockBatch100

1. `getJobChainIds`

```
-> Nested loop inner join
    -> Filter: (d.id is not null)
        -> Materialize table function
    -> Single-row index lookup on j using PRIMARY (id = d.id)
```

2. `lockChainHeads`

```
-> Nested loop inner join
    -> Filter: (d.id is not null)
        -> Materialize table function
    -> Filter: (h.chain_index = 0)
        -> Single-row index lookup on h using PRIMARY (id = d.id)
```

3. `getJobsLocked`

```
-> Nested loop inner join
    -> Nested loop inner join
        -> Filter: (d.id is not null)
            -> Materialize table function
        -> Single-row index lookup on j using PRIMARY (id = d.id)
    -> Single-row index lookup on h using PRIMARY (id = j.chain_id)
```

## getWorkers/default

1. `getWorkers`

```
-> Nested loop inner join
    -> Filter: (d.id is not null)
        -> Materialize table function
    -> Single-row index lookup on w using PRIMARY (id = d.id)
```

## getWorkers/lock

1. `getWorkersLocked`

```
-> Nested loop inner join
    -> Filter: (d.id is not null)
        -> Materialize table function
    -> Single-row index lookup on w using PRIMARY (id = d.id)
```

## getWorkers/batch100

1. `getWorkers`

```
-> Nested loop inner join
    -> Filter: (d.id is not null)
        -> Materialize table function
    -> Single-row index lookup on w using PRIMARY (id = d.id)
```

## getWorkers/lockBatch100

1. `getWorkersLocked`

```
-> Nested loop inner join
    -> Filter: (d.id is not null)
        -> Materialize table function
    -> Single-row index lookup on w using PRIMARY (id = d.id)
```

## createJobs/default

1. `createJobs`

```
-> Insert into queuert_job
    -> Materialize table function
```

2. `readCreatedJobs`

```
-> Nested loop inner join
    -> Filter: (d.id is not null)
        -> Materialize table function
    -> Single-row index lookup on h using PRIMARY (id = d.id)
```

## createJobs/deduplication

1. `findDeduplicatedChains`

```
-> Nested loop left join
    -> Nested loop inner join
        -> Materialize table function
        -> Filter: (h.id = (select #2))
            -> Single-row index lookup on h using PRIMARY (id = (select #2))
            -> Select #2 (subquery in condition; dependent)
                -> Limit: 1 row(s)
                    -> Sort: e.created_at DESC, e.id DESC, limit input to 1 row(s) per chunk
                        -> Filter: (((e.chain_status = 'running') and (d.scope = 'running')) or (d.scope = 'any'))
                            -> Index lookup on e using queuert_chain_deduplication_idx (chain_deduplication_key = d.deduplication_key, type_name = d.type_name, chain_index = 0)
    -> Filter: (t.id = (select #4))
        -> Single-row index lookup on t using PRIMARY (id = (select #4))
        -> Select #4 (subquery in condition; dependent)
            -> Limit: 1 row(s)
                -> Sort: tail_lookup.chain_index DESC, limit input to 1 row(s) per chunk
                    -> Filter: (tail_lookup.chain_index > 0)
                        -> Covering index lookup on tail_lookup using queuert_chain_index_idx (chain_id = h.id)
```

2. `createJobs`

```
-> Insert into queuert_job
    -> Materialize table function
```

3. `readCreatedJobs`

```
-> Nested loop inner join
    -> Filter: (d.id is not null)
        -> Materialize table function
    -> Single-row index lookup on h using PRIMARY (id = d.id)
```

## createJobs/batch100

1. `createJobs`

```
-> Insert into queuert_job
    -> Materialize table function
```

2. `readCreatedJobs`

```
-> Nested loop inner join
    -> Filter: (d.id is not null)
        -> Materialize table function
    -> Single-row index lookup on h using PRIMARY (id = d.id)
```

## createJobs/deduplicationBatch100

1. `findDeduplicatedChains`

```
-> Nested loop left join
    -> Nested loop inner join
        -> Materialize table function
        -> Filter: (h.id = (select #2))
            -> Single-row index lookup on h using PRIMARY (id = (select #2))
            -> Select #2 (subquery in condition; dependent)
                -> Limit: 1 row(s)
                    -> Sort: e.created_at DESC, e.id DESC, limit input to 1 row(s) per chunk
                        -> Filter: (((e.chain_status = 'running') and (d.scope = 'running')) or (d.scope = 'any'))
                            -> Index lookup on e using queuert_chain_deduplication_idx (chain_deduplication_key = d.deduplication_key, type_name = d.type_name, chain_index = 0)
    -> Filter: (t.id = (select #4))
        -> Single-row index lookup on t using PRIMARY (id = (select #4))
        -> Select #4 (subquery in condition; dependent)
            -> Limit: 1 row(s)
                -> Sort: tail_lookup.chain_index DESC, limit input to 1 row(s) per chunk
                    -> Filter: (tail_lookup.chain_index > 0)
                        -> Covering index lookup on tail_lookup using queuert_chain_index_idx (chain_id = h.id)
```

2. `createJobs`

```
-> Insert into queuert_job
    -> Materialize table function
```

3. `readCreatedJobs`

```
-> Nested loop inner join
    -> Filter: (d.id is not null)
        -> Materialize table function
    -> Single-row index lookup on h using PRIMARY (id = d.id)
```

## continueJobs/default

1. `completeContinuedJobs`

```
-> Update j (buffered)
    -> Nested loop inner join
        -> Filter: (d.continue_from_id is not null)
            -> Materialize table function
        -> Filter: ((j.`status` <> 'completed') and ((d.attempt_token is null) or ((j.attempt_token = d.attempt_token) and (j.`status` = 'running'))))
            -> Single-row index lookup on j using PRIMARY (id = d.continue_from_id)
```

2. `insertContinuations`

```
-> Insert into queuert_job
    -> Table scan on <temporary>
        -> Temporary table
            -> Nested loop inner join
                -> Filter: (d.continue_from_id is not null)
                    -> Materialize table function
                -> Filter: (c.continued_to_id = d.new_id)
                    -> Single-row index lookup on c using PRIMARY (id = d.continue_from_id)
```

3. `readContinuedJobs`

```
-> Nested loop inner join
    -> Nested loop inner join
        -> Nested loop inner join
            -> Filter: ((d.continue_from_id is not null) and (d.new_id is not null))
                -> Materialize table function
            -> Filter: (j.continued_to_id = d.new_id)
                -> Single-row index lookup on j using PRIMARY (id = d.continue_from_id)
        -> Single-row index lookup on n using PRIMARY (id = d.new_id)
    -> Single-row index lookup on h using PRIMARY (id = j.chain_id)
```

## continueJobs/batch100

1. `completeContinuedJobs`

```
-> Update j (buffered)
    -> Nested loop inner join
        -> Filter: (d.continue_from_id is not null)
            -> Materialize table function
        -> Filter: ((j.`status` <> 'completed') and ((d.attempt_token is null) or ((j.attempt_token = d.attempt_token) and (j.`status` = 'running'))))
            -> Single-row index lookup on j using PRIMARY (id = d.continue_from_id)
```

2. `insertContinuations`

```
-> Insert into queuert_job
    -> Table scan on <temporary>
        -> Temporary table
            -> Nested loop inner join
                -> Filter: (d.continue_from_id is not null)
                    -> Materialize table function
                -> Filter: (c.continued_to_id = d.new_id)
                    -> Single-row index lookup on c using PRIMARY (id = d.continue_from_id)
```

3. `readContinuedJobs`

```
-> Nested loop inner join
    -> Nested loop inner join
        -> Nested loop inner join
            -> Filter: ((d.continue_from_id is not null) and (d.new_id is not null))
                -> Materialize table function
            -> Filter: (j.continued_to_id = d.new_id)
                -> Single-row index lookup on j using PRIMARY (id = d.continue_from_id)
        -> Single-row index lookup on n using PRIMARY (id = d.new_id)
    -> Single-row index lookup on h using PRIMARY (id = j.chain_id)
```

## addJobsBlockers/default

1. `lockBlockerHeads`

```
-> Nested loop inner join
    -> Filter: (d.id is not null)
        -> Materialize table function
    -> Filter: (h.chain_index = 0)
        -> Single-row index lookup on h using PRIMARY (id = d.id)
```

2. `flagBlockerHeads`

```
-> Update h (buffered)
    -> Nested loop inner join
        -> Filter: (d.id is not null)
            -> Materialize table function
        -> Single-row index lookup on h using PRIMARY (id = d.id)
```

3. `insertJobBlockers`

```
-> Insert into queuert_job_blocker
    -> Materialize table function
```

4. `blockDependents`

```
-> Update j (buffered)
    -> Nested loop inner join
        -> Filter: (d.id is not null)
            -> Materialize table function
        -> Filter: (j.`status` in ('pending','blocked'))
            -> Single-row index lookup on j using PRIMARY (id = d.id)
```

5. `getJobs`

```
-> Nested loop inner join
    -> Nested loop inner join
        -> Filter: (d.id is not null)
            -> Materialize table function
        -> Single-row index lookup on j using PRIMARY (id = d.id)
    -> Single-row index lookup on h using PRIMARY (id = j.chain_id)
```

## addJobsBlockers/batch100

1. `lockBlockerHeads`

```
-> Nested loop inner join
    -> Filter: (d.id is not null)
        -> Materialize table function
    -> Filter: (h.chain_index = 0)
        -> Single-row index lookup on h using PRIMARY (id = d.id)
```

2. `insertJobBlockers`

```
-> Insert into queuert_job_blocker
    -> Materialize table function
```

3. `blockDependents`

```
-> Update j (buffered)
    -> Nested loop inner join
        -> Filter: (d.id is not null)
            -> Materialize table function
        -> Filter: (j.`status` in ('pending','blocked'))
            -> Single-row index lookup on j using PRIMARY (id = d.id)
```

4. `getJobs`

```
-> Nested loop inner join
    -> Nested loop inner join
        -> Filter: (d.id is not null)
            -> Materialize table function
        -> Single-row index lookup on j using PRIMARY (id = d.id)
    -> Single-row index lookup on h using PRIMARY (id = j.chain_id)
```

## getJobsBlockers/default

1. `getJobsBlockers`

```
-> Sort row IDs: b.job_id, b.`index`
    -> Table scan on <temporary>
        -> Temporary table
            -> Nested loop left join
                -> Nested loop inner join
                    -> Nested loop inner join
                        -> Filter: (d.id is not null)
                            -> Materialize table function
                        -> Covering index lookup on b using PRIMARY (job_id = d.id)
                    -> Single-row index lookup on h using PRIMARY (id = b.blocked_by_chain_id)
                -> Filter: (t.id = (select #2))
                    -> Single-row index lookup on t using PRIMARY (id = (select #2))
                    -> Select #2 (subquery in condition; dependent)
                        -> Limit: 1 row(s)
                            -> Sort: tail_lookup.chain_index DESC, limit input to 1 row(s) per chunk
                                -> Filter: (tail_lookup.chain_index > 0)
                                    -> Covering index lookup on tail_lookup using queuert_chain_index_idx (chain_id = h.id)
```

## getJobsBlockers/manyBlockers

1. `getJobsBlockers`

```
-> Sort row IDs: b.job_id, b.`index`
    -> Table scan on <temporary>
        -> Temporary table
            -> Nested loop left join
                -> Nested loop inner join
                    -> Nested loop inner join
                        -> Filter: (d.id is not null)
                            -> Materialize table function
                        -> Covering index lookup on b using PRIMARY (job_id = d.id)
                    -> Single-row index lookup on h using PRIMARY (id = b.blocked_by_chain_id)
                -> Filter: (t.id = (select #2))
                    -> Single-row index lookup on t using PRIMARY (id = (select #2))
                    -> Select #2 (subquery in condition; dependent)
                        -> Limit: 1 row(s)
                            -> Sort: tail_lookup.chain_index DESC, limit input to 1 row(s) per chunk
                                -> Filter: (tail_lookup.chain_index > 0)
                                    -> Covering index lookup on tail_lookup using queuert_chain_index_idx (chain_id = h.id)
```

## getJobsBlockers/batch100

1. `getJobsBlockers`

```
-> Sort row IDs: b.job_id, b.`index`
    -> Table scan on <temporary>
        -> Temporary table
            -> Nested loop left join
                -> Nested loop inner join
                    -> Nested loop inner join
                        -> Filter: (d.id is not null)
                            -> Materialize table function
                        -> Covering index lookup on b using PRIMARY (job_id = d.id)
                    -> Single-row index lookup on h using PRIMARY (id = b.blocked_by_chain_id)
                -> Filter: (t.id = (select #2))
                    -> Single-row index lookup on t using PRIMARY (id = (select #2))
                    -> Select #2 (subquery in condition; dependent)
                        -> Limit: 1 row(s)
                            -> Sort: tail_lookup.chain_index DESC, limit input to 1 row(s) per chunk
                                -> Filter: (tail_lookup.chain_index > 0)
                                    -> Covering index lookup on tail_lookup using queuert_chain_index_idx (chain_id = h.id)
```

## unblockJobs/default

1. `lockDependentBlockers`

```
-> Index lookup on jb using queuert_job_blocker_chain_idx (blocked_by_chain_id = '<uuid>')
```

2. `countDownDependents`

```
-> Update j (buffered)
    -> Nested loop inner join
        -> Filter: (d.id is not null)
            -> Materialize table function
        -> Filter: (j.`status` = 'blocked')
            -> Single-row index lookup on j using PRIMARY (id = d.id)
```

3. `getJobs`

```
-> Nested loop inner join
    -> Nested loop inner join
        -> Filter: (d.id is not null)
            -> Materialize table function
        -> Single-row index lookup on j using PRIMARY (id = d.id)
    -> Single-row index lookup on h using PRIMARY (id = j.chain_id)
```

## unblockJobs/batch100

1. `lockDependentBlockers`

```
-> Index lookup on jb using queuert_job_blocker_chain_idx (blocked_by_chain_id = '<uuid>')
```

2. `countDownDependents`

```
-> Update j (buffered)
    -> Nested loop inner join
        -> Filter: (d.id is not null)
            -> Materialize table function
        -> Filter: (j.`status` = 'blocked')
            -> Single-row index lookup on j using PRIMARY (id = d.id)
```

3. `getJobs`

```
-> Nested loop inner join
    -> Nested loop inner join
        -> Filter: (d.id is not null)
            -> Materialize table function
        -> Single-row index lookup on j using PRIMARY (id = d.id)
    -> Single-row index lookup on h using PRIMARY (id = j.chain_id)
```

## startWorker/default

1. `startWorker`

```
-> Insert into queuert_worker
    -> Rows fetched before execution
```

2. `getWorker`

```
-> Rows fetched before execution
```

## startWorker/batch100

1. `startWorker`

```
-> Insert into queuert_worker
    -> Rows fetched before execution
```

2. `getWorker`

```
-> Rows fetched before execution
```

## extendWorkerLease/default

1. `lockLiveWorkerForUpdate`

```
-> Rows fetched before execution
```

2. `extendWorkerLease`

```
-> Update queuert_worker (immediate)
    -> Rows fetched before execution
```

3. `getWorker`

```
-> Rows fetched before execution
```

## stopWorker/default

1. `lockStoppedWorker`

```
-> Rows fetched before execution
```

2. `stopWorker`

```
-> Delete from queuert_worker (immediate)
    -> Rows fetched before execution
```

## startJobAttempts/default

1. `lockLiveWorker`

```
-> Rows fetched before execution
```

2. `lockPendingJobsOfType`

```
-> Limit: 1 row(s)
    -> Append
        -> Stream results
            -> Limit: 1 row(s)
                -> Filter: ((queuert_job.priority = 5) and (queuert_job.`status` = 'pending') and (queuert_job.type_name = 'seed:throwaway:pending') and (queuert_job.status_ts <= <cache>(utc_timestamp(6))))
                    -> Covering index range scan on queuert_job using queuert_job_status_idx over (type_name = 'seed:throwaway:pending' AND status = 'pending' AND priority = 5 AND NULL < status_ts <= '<timestamp>')
        -> Stream results
            -> Limit: 1 row(s)
                -> Filter: ((queuert_job.priority = 4) and (queuert_job.`status` = 'pending') and (queuert_job.type_name = 'seed:throwaway:pending') and (queuert_job.status_ts <= <cache>(utc_timestamp(6))))
                    -> Covering index range scan on queuert_job using queuert_job_status_idx over (type_name = 'seed:throwaway:pending' AND status = 'pending' AND priority = 4 AND NULL < status_ts <= '<timestamp>')
        -> Stream results
            -> Limit: 1 row(s)
                -> Filter: ((queuert_job.priority = 3) and (queuert_job.`status` = 'pending') and (queuert_job.type_name = 'seed:throwaway:pending') and (queuert_job.status_ts <= <cache>(utc_timestamp(6))))
                    -> Covering index range scan on queuert_job using queuert_job_status_idx over (type_name = 'seed:throwaway:pending' AND status = 'pending' AND priority = 3 AND NULL < status_ts <= '<timestamp>')
        -> Stream results
            -> Limit: 1 row(s)
                -> Filter: ((queuert_job.priority = 2) and (queuert_job.`status` = 'pending') and (queuert_job.type_name = 'seed:throwaway:pending') and (queuert_job.status_ts <= <cache>(utc_timestamp(6))))
                    -> Covering index range scan on queuert_job using queuert_job_status_idx over (type_name = 'seed:throwaway:pending' AND status = 'pending' AND priority = 2 AND NULL < status_ts <= '<timestamp>')
        -> Stream results
            -> Limit: 1 row(s)
                -> Filter: ((queuert_job.priority = 1) and (queuert_job.`status` = 'pending') and (queuert_job.type_name = 'seed:throwaway:pending') and (queuert_job.status_ts <= <cache>(utc_timestamp(6))))
                    -> Covering index range scan on queuert_job using queuert_job_status_idx over (type_name = 'seed:throwaway:pending' AND status = 'pending' AND priority = 1 AND NULL < status_ts <= '<timestamp>')
        -> Stream results
            -> Limit: 1 row(s)
                -> Filter: ((queuert_job.priority = 0) and (queuert_job.`status` = 'pending') and (queuert_job.type_name = 'seed:throwaway:pending') and (queuert_job.status_ts <= <cache>(utc_timestamp(6))))
                    -> Covering index range scan on queuert_job using queuert_job_status_idx over (type_name = 'seed:throwaway:pending' AND status = 'pending' AND priority = 0 AND NULL < status_ts <= '<timestamp>')
        -> Stream results
            -> Limit: 1 row(s)
                -> Filter: ((queuert_job.priority = <cache>(-(1))) and (queuert_job.`status` = 'pending') and (queuert_job.type_name = 'seed:throwaway:pending') and (queuert_job.status_ts <= <cache>(utc_timestamp(6))))
                    -> Covering index range scan on queuert_job using queuert_job_status_idx over (type_name = 'seed:throwaway:pending' AND status = 'pending' AND priority = -1 AND NULL < status_ts <= '<timestamp>')
        -> Stream results
            -> Limit: 1 row(s)
                -> Filter: ((queuert_job.priority = <cache>(-(2))) and (queuert_job.`status` = 'pending') and (queuert_job.type_name = 'seed:throwaway:pending') and (queuert_job.status_ts <= <cache>(utc_timestamp(6))))
                    -> Covering index range scan on queuert_job using queuert_job_status_idx over (type_name = 'seed:throwaway:pending' AND status = 'pending' AND priority = -2 AND NULL < status_ts <= '<timestamp>')
        -> Stream results
            -> Limit: 1 row(s)
                -> Filter: ((queuert_job.priority = <cache>(-(3))) and (queuert_job.`status` = 'pending') and (queuert_job.type_name = 'seed:throwaway:pending') and (queuert_job.status_ts <= <cache>(utc_timestamp(6))))
                    -> Covering index range scan on queuert_job using queuert_job_status_idx over (type_name = 'seed:throwaway:pending' AND status = 'pending' AND priority = -3 AND NULL < status_ts <= '<timestamp>')
        -> Stream results
            -> Limit: 1 row(s)
                -> Filter: ((queuert_job.priority = <cache>(-(4))) and (queuert_job.`status` = 'pending') and (queuert_job.type_name = 'seed:throwaway:pending') and (queuert_job.status_ts <= <cache>(utc_timestamp(6))))
                    -> Covering index range scan on queuert_job using queuert_job_status_idx over (type_name = 'seed:throwaway:pending' AND status = 'pending' AND priority = -4 AND NULL < status_ts <= '<timestamp>')
        -> Stream results
            -> Limit: 1 row(s)
                -> Filter: ((queuert_job.priority = <cache>(-(5))) and (queuert_job.`status` = 'pending') and (queuert_job.type_name = 'seed:throwaway:pending') and (queuert_job.status_ts <= <cache>(utc_timestamp(6))))
                    -> Covering index range scan on queuert_job using queuert_job_status_idx over (type_name = 'seed:throwaway:pending' AND status = 'pending' AND priority = -5 AND NULL < status_ts <= '<timestamp>')
```

3. `claimJobs`

```
-> Update j (buffered)
    -> Nested loop inner join
        -> Filter: (d.id is not null)
            -> Materialize table function
        -> Single-row index lookup on j using PRIMARY (id = d.id)
```

4. `readClaimedJobs`

```
-> Nested loop inner join
    -> Nested loop inner join
        -> Filter: (d.id is not null)
            -> Materialize table function
        -> Single-row index lookup on j using PRIMARY (id = d.id)
    -> Single-row index lookup on h using PRIMARY (id = j.chain_id)
-> Select #2 (subquery in projection; dependent)
    -> Limit: 1 row(s)
        -> Covering index lookup on jb using PRIMARY (job_id = j.id)
```

## startJobAttempts/limit100

1. `lockLiveWorker`

```
-> Rows fetched before execution
```

2. `lockPendingJobsOfType`

```
-> Limit: 100 row(s)
    -> Append
        -> Stream results
            -> Limit: 100 row(s)
                -> Filter: ((queuert_job.priority = 5) and (queuert_job.`status` = 'pending') and (queuert_job.type_name = 'idx:batch:start') and (queuert_job.status_ts <= <cache>(utc_timestamp(6))))
                    -> Covering index range scan on queuert_job using queuert_job_status_idx over (type_name = 'idx:batch:start' AND status = 'pending' AND priority = 5 AND NULL < status_ts <= '<timestamp>')
        -> Stream results
            -> Limit: 100 row(s)
                -> Filter: ((queuert_job.priority = 4) and (queuert_job.`status` = 'pending') and (queuert_job.type_name = 'idx:batch:start') and (queuert_job.status_ts <= <cache>(utc_timestamp(6))))
                    -> Covering index range scan on queuert_job using queuert_job_status_idx over (type_name = 'idx:batch:start' AND status = 'pending' AND priority = 4 AND NULL < status_ts <= '<timestamp>')
        -> Stream results
            -> Limit: 100 row(s)
                -> Filter: ((queuert_job.priority = 3) and (queuert_job.`status` = 'pending') and (queuert_job.type_name = 'idx:batch:start') and (queuert_job.status_ts <= <cache>(utc_timestamp(6))))
                    -> Covering index range scan on queuert_job using queuert_job_status_idx over (type_name = 'idx:batch:start' AND status = 'pending' AND priority = 3 AND NULL < status_ts <= '<timestamp>')
        -> Stream results
            -> Limit: 100 row(s)
                -> Filter: ((queuert_job.priority = 2) and (queuert_job.`status` = 'pending') and (queuert_job.type_name = 'idx:batch:start') and (queuert_job.status_ts <= <cache>(utc_timestamp(6))))
                    -> Covering index range scan on queuert_job using queuert_job_status_idx over (type_name = 'idx:batch:start' AND status = 'pending' AND priority = 2 AND NULL < status_ts <= '<timestamp>')
        -> Stream results
            -> Limit: 100 row(s)
                -> Filter: ((queuert_job.priority = 1) and (queuert_job.`status` = 'pending') and (queuert_job.type_name = 'idx:batch:start') and (queuert_job.status_ts <= <cache>(utc_timestamp(6))))
                    -> Covering index range scan on queuert_job using queuert_job_status_idx over (type_name = 'idx:batch:start' AND status = 'pending' AND priority = 1 AND NULL < status_ts <= '<timestamp>')
        -> Stream results
            -> Limit: 100 row(s)
                -> Filter: ((queuert_job.priority = 0) and (queuert_job.`status` = 'pending') and (queuert_job.type_name = 'idx:batch:start') and (queuert_job.status_ts <= <cache>(utc_timestamp(6))))
                    -> Covering index range scan on queuert_job using queuert_job_status_idx over (type_name = 'idx:batch:start' AND status = 'pending' AND priority = 0 AND NULL < status_ts <= '<timestamp>')
        -> Stream results
            -> Limit: 100 row(s)
                -> Filter: ((queuert_job.priority = <cache>(-(1))) and (queuert_job.`status` = 'pending') and (queuert_job.type_name = 'idx:batch:start') and (queuert_job.status_ts <= <cache>(utc_timestamp(6))))
                    -> Covering index range scan on queuert_job using queuert_job_status_idx over (type_name = 'idx:batch:start' AND status = 'pending' AND priority = -1 AND NULL < status_ts <= '<timestamp>')
        -> Stream results
            -> Limit: 100 row(s)
                -> Filter: ((queuert_job.priority = <cache>(-(2))) and (queuert_job.`status` = 'pending') and (queuert_job.type_name = 'idx:batch:start') and (queuert_job.status_ts <= <cache>(utc_timestamp(6))))
                    -> Covering index range scan on queuert_job using queuert_job_status_idx over (type_name = 'idx:batch:start' AND status = 'pending' AND priority = -2 AND NULL < status_ts <= '<timestamp>')
        -> Stream results
            -> Limit: 100 row(s)
                -> Filter: ((queuert_job.priority = <cache>(-(3))) and (queuert_job.`status` = 'pending') and (queuert_job.type_name = 'idx:batch:start') and (queuert_job.status_ts <= <cache>(utc_timestamp(6))))
                    -> Covering index range scan on queuert_job using queuert_job_status_idx over (type_name = 'idx:batch:start' AND status = 'pending' AND priority = -3 AND NULL < status_ts <= '<timestamp>')
        -> Stream results
            -> Limit: 100 row(s)
                -> Filter: ((queuert_job.priority = <cache>(-(4))) and (queuert_job.`status` = 'pending') and (queuert_job.type_name = 'idx:batch:start') and (queuert_job.status_ts <= <cache>(utc_timestamp(6))))
                    -> Covering index range scan on queuert_job using queuert_job_status_idx over (type_name = 'idx:batch:start' AND status = 'pending' AND priority = -4 AND NULL < status_ts <= '<timestamp>')
        -> Stream results
            -> Limit: 100 row(s)
                -> Filter: ((queuert_job.priority = <cache>(-(5))) and (queuert_job.`status` = 'pending') and (queuert_job.type_name = 'idx:batch:start') and (queuert_job.status_ts <= <cache>(utc_timestamp(6))))
                    -> Covering index range scan on queuert_job using queuert_job_status_idx over (type_name = 'idx:batch:start' AND status = 'pending' AND priority = -5 AND NULL < status_ts <= '<timestamp>')
```

3. `claimJobs`

```
-> Update j (buffered)
    -> Nested loop inner join
        -> Filter: (d.id is not null)
            -> Materialize table function
        -> Single-row index lookup on j using PRIMARY (id = d.id)
```

4. `readClaimedJobs`

```
-> Nested loop inner join
    -> Nested loop inner join
        -> Filter: (d.id is not null)
            -> Materialize table function
        -> Single-row index lookup on j using PRIMARY (id = d.id)
    -> Single-row index lookup on h using PRIMARY (id = j.chain_id)
-> Select #2 (subquery in projection; dependent)
    -> Limit: 1 row(s)
        -> Covering index lookup on jb using PRIMARY (job_id = j.id)
```

## startJobAttempts/batchLimit10

1. `lockLiveWorker`

```
-> Rows fetched before execution
```

2. `lockPendingJobsOfType`

```
-> Limit: 100 row(s)
    -> Append
        -> Stream results
            -> Limit: 100 row(s)
                -> Filter: ((queuert_job.priority = 5) and (queuert_job.`status` = 'pending') and (queuert_job.type_name = 'idx:batch:start-batches') and (queuert_job.status_ts <= <cache>(utc_timestamp(6))))
                    -> Covering index range scan on queuert_job using queuert_job_status_idx over (type_name = 'idx:batch:start-batches' AND status = 'pending' AND priority = 5 AND NULL < status_ts <= '<timestamp>')
        -> Stream results
            -> Limit: 100 row(s)
                -> Filter: ((queuert_job.priority = 4) and (queuert_job.`status` = 'pending') and (queuert_job.type_name = 'idx:batch:start-batches') and (queuert_job.status_ts <= <cache>(utc_timestamp(6))))
                    -> Covering index range scan on queuert_job using queuert_job_status_idx over (type_name = 'idx:batch:start-batches' AND status = 'pending' AND priority = 4 AND NULL < status_ts <= '<timestamp>')
        -> Stream results
            -> Limit: 100 row(s)
                -> Filter: ((queuert_job.priority = 3) and (queuert_job.`status` = 'pending') and (queuert_job.type_name = 'idx:batch:start-batches') and (queuert_job.status_ts <= <cache>(utc_timestamp(6))))
                    -> Covering index range scan on queuert_job using queuert_job_status_idx over (type_name = 'idx:batch:start-batches' AND status = 'pending' AND priority = 3 AND NULL < status_ts <= '<timestamp>')
        -> Stream results
            -> Limit: 100 row(s)
                -> Filter: ((queuert_job.priority = 2) and (queuert_job.`status` = 'pending') and (queuert_job.type_name = 'idx:batch:start-batches') and (queuert_job.status_ts <= <cache>(utc_timestamp(6))))
                    -> Covering index range scan on queuert_job using queuert_job_status_idx over (type_name = 'idx:batch:start-batches' AND status = 'pending' AND priority = 2 AND NULL < status_ts <= '<timestamp>')
        -> Stream results
            -> Limit: 100 row(s)
                -> Filter: ((queuert_job.priority = 1) and (queuert_job.`status` = 'pending') and (queuert_job.type_name = 'idx:batch:start-batches') and (queuert_job.status_ts <= <cache>(utc_timestamp(6))))
                    -> Covering index range scan on queuert_job using queuert_job_status_idx over (type_name = 'idx:batch:start-batches' AND status = 'pending' AND priority = 1 AND NULL < status_ts <= '<timestamp>')
        -> Stream results
            -> Limit: 100 row(s)
                -> Filter: ((queuert_job.priority = 0) and (queuert_job.`status` = 'pending') and (queuert_job.type_name = 'idx:batch:start-batches') and (queuert_job.status_ts <= <cache>(utc_timestamp(6))))
                    -> Covering index range scan on queuert_job using queuert_job_status_idx over (type_name = 'idx:batch:start-batches' AND status = 'pending' AND priority = 0 AND NULL < status_ts <= '<timestamp>')
        -> Stream results
            -> Limit: 100 row(s)
                -> Filter: ((queuert_job.priority = <cache>(-(1))) and (queuert_job.`status` = 'pending') and (queuert_job.type_name = 'idx:batch:start-batches') and (queuert_job.status_ts <= <cache>(utc_timestamp(6))))
                    -> Covering index range scan on queuert_job using queuert_job_status_idx over (type_name = 'idx:batch:start-batches' AND status = 'pending' AND priority = -1 AND NULL < status_ts <= '<timestamp>')
        -> Stream results
            -> Limit: 100 row(s)
                -> Filter: ((queuert_job.priority = <cache>(-(2))) and (queuert_job.`status` = 'pending') and (queuert_job.type_name = 'idx:batch:start-batches') and (queuert_job.status_ts <= <cache>(utc_timestamp(6))))
                    -> Covering index range scan on queuert_job using queuert_job_status_idx over (type_name = 'idx:batch:start-batches' AND status = 'pending' AND priority = -2 AND NULL < status_ts <= '<timestamp>')
        -> Stream results
            -> Limit: 100 row(s)
                -> Filter: ((queuert_job.priority = <cache>(-(3))) and (queuert_job.`status` = 'pending') and (queuert_job.type_name = 'idx:batch:start-batches') and (queuert_job.status_ts <= <cache>(utc_timestamp(6))))
                    -> Covering index range scan on queuert_job using queuert_job_status_idx over (type_name = 'idx:batch:start-batches' AND status = 'pending' AND priority = -3 AND NULL < status_ts <= '<timestamp>')
        -> Stream results
            -> Limit: 100 row(s)
                -> Filter: ((queuert_job.priority = <cache>(-(4))) and (queuert_job.`status` = 'pending') and (queuert_job.type_name = 'idx:batch:start-batches') and (queuert_job.status_ts <= <cache>(utc_timestamp(6))))
                    -> Covering index range scan on queuert_job using queuert_job_status_idx over (type_name = 'idx:batch:start-batches' AND status = 'pending' AND priority = -4 AND NULL < status_ts <= '<timestamp>')
        -> Stream results
            -> Limit: 100 row(s)
                -> Filter: ((queuert_job.priority = <cache>(-(5))) and (queuert_job.`status` = 'pending') and (queuert_job.type_name = 'idx:batch:start-batches') and (queuert_job.status_ts <= <cache>(utc_timestamp(6))))
                    -> Covering index range scan on queuert_job using queuert_job_status_idx over (type_name = 'idx:batch:start-batches' AND status = 'pending' AND priority = -5 AND NULL < status_ts <= '<timestamp>')
```

3. `claimJobs`

```
-> Update j (buffered)
    -> Nested loop inner join
        -> Filter: (d.id is not null)
            -> Materialize table function
        -> Single-row index lookup on j using PRIMARY (id = d.id)
```

4. `readClaimedJobs`

```
-> Nested loop inner join
    -> Nested loop inner join
        -> Filter: (d.id is not null)
            -> Materialize table function
        -> Single-row index lookup on j using PRIMARY (id = d.id)
    -> Single-row index lookup on h using PRIMARY (id = j.chain_id)
-> Select #2 (subquery in projection; dependent)
    -> Limit: 1 row(s)
        -> Covering index lookup on jb using PRIMARY (job_id = j.id)
```

## startJobAttempts/batch100

1. `lockLiveWorker`

```
-> Rows fetched before execution
```

2. `readPresentLevels`

```
-> Nested loop semijoin (FirstMatch)
    -> Filter: ((l.type_name is not null) and (l.priority is not null))
        -> Materialize table function
    -> Filter: (l.priority = p.priority)
        -> Covering index lookup on p using queuert_job_status_idx (type_name = l.type_name, status = 'pending', priority = l.priority)
```

3. `planPendingJobBatches:7`

```
-> Sort: n.priority DESC, n.type_name
    -> Table scan on <temporary>
        -> Aggregate using temporary table
            -> Filter: (n.position < p.picked_jobs)
                -> Inner hash join (n.type_name = p.type_name)
                    -> Table scan on n
                        -> Materialize CTE numbered_jobs if needed
                            -> Window aggregate: row_number() OVER (PARTITION BY due_jobs.type_name ORDER BY due_jobs.priority desc,due_jobs.picked_ts )
                                -> Sort: due_jobs.type_name, due_jobs.priority DESC, due_jobs.picked_ts
                                    -> Table scan on due_jobs
                                        -> Materialize union CTE due_jobs if needed
                                            -> Limit: 10 row(s)
                                                -> Filter: ((queuert_job.priority = 0) and (queuert_job.`status` = 'pending') and (queuert_job.type_name = 'seed:throwaway:pending') and (queuert_job.status_ts <= <cache>(utc_timestamp(6))))
                                                    -> Covering index range scan on queuert_job using queuert_job_status_idx over (type_name = 'seed:throwaway:pending' AND status = 'pending' AND priority = 0 AND NULL < status_ts <= '<timestamp>')
                                            -> Limit: 10 row(s)
                                                -> Filter: ((queuert_job.priority = 3) and (queuert_job.`status` = 'pending') and (queuert_job.type_name = 'seed:pending:order') and (queuert_job.status_ts <= <cache>(utc_timestamp(6))))
                                                    -> Covering index range scan on queuert_job using queuert_job_status_idx over (type_name = 'seed:pending:order' AND status = 'pending' AND priority = 3 AND NULL < status_ts <= '<timestamp>')
                                            -> Limit: 10 row(s)
                                                -> Filter: ((queuert_job.priority = 0) and (queuert_job.`status` = 'pending') and (queuert_job.type_name = 'seed:pending:order') and (queuert_job.status_ts <= <cache>(utc_timestamp(6))))
                                                    -> Covering index range scan on queuert_job using queuert_job_status_idx over (type_name = 'seed:pending:order' AND status = 'pending' AND priority = 0 AND NULL < status_ts <= '<timestamp>')
                                            -> Limit: 10 row(s)
                                                -> Filter: ((queuert_job.priority = 3) and (queuert_job.`status` = 'pending') and (queuert_job.type_name = 'seed:pending:payment') and (queuert_job.status_ts <= <cache>(utc_timestamp(6))))
                                                    -> Covering index range scan on queuert_job using queuert_job_status_idx over (type_name = 'seed:pending:payment' AND status = 'pending' AND priority = 3 AND NULL < status_ts <= '<timestamp>')
                                            -> Limit: 10 row(s)
                                                -> Filter: ((queuert_job.priority = 0) and (queuert_job.`status` = 'pending') and (queuert_job.type_name = 'seed:pending:payment') and (queuert_job.status_ts <= <cache>(utc_timestamp(6))))
                                                    -> Covering index range scan on queuert_job using queuert_job_status_idx over (type_name = 'seed:pending:payment' AND status = 'pending' AND priority = 0 AND NULL < status_ts <= '<timestamp>')
                                            -> Limit: 10 row(s)
                                                -> Filter: ((queuert_job.priority = 3) and (queuert_job.`status` = 'pending') and (queuert_job.type_name = 'seed:pending:notify') and (queuert_job.status_ts <= <cache>(utc_timestamp(6))))
                                                    -> Covering index range scan on queuert_job using queuert_job_status_idx over (type_name = 'seed:pending:notify' AND status = 'pending' AND priority = 3 AND NULL < status_ts <= '<timestamp>')
                                            -> Limit: 10 row(s)
                                                -> Filter: ((queuert_job.priority = 0) and (queuert_job.`status` = 'pending') and (queuert_job.type_name = 'seed:pending:notify') and (queuert_job.status_ts <= <cache>(utc_timestamp(6))))
                                                    -> Covering index range scan on queuert_job using queuert_job_status_idx over (type_name = 'seed:pending:notify' AND status = 'pending' AND priority = 0 AND NULL < status_ts <= '<timestamp>')
                    -> Hash
                        -> Table scan on p
                            -> Materialize CTE picked_types
                                -> Table scan on <temporary>
                                    -> Aggregate using temporary table
                                        -> Table scan on batch_heads
                                            -> Materialize
                                                -> Limit: 10 row(s)
                                                    -> Sort: numbered_jobs.priority DESC, numbered_jobs.picked_ts, numbered_jobs.type_name, limit input to 10 row(s) per chunk
                                                        -> Filter: ((numbered_jobs.position % numbered_jobs.batch_limit) = 0)
                                                            -> Table scan on numbered_jobs
                                                                -> Materialize CTE numbered_jobs if needed (query plan printed elsewhere)
```

4. `lockPendingJobs:1`

```
-> Limit: 10 row(s)
    -> Filter: ((queuert_job.priority = 3) and (queuert_job.`status` = 'pending') and (queuert_job.type_name = 'seed:pending:order') and (queuert_job.status_ts <= <cache>(utc_timestamp(6))))
        -> Covering index range scan on queuert_job using queuert_job_status_idx over (type_name = 'seed:pending:order' AND status = 'pending' AND priority = 3 AND NULL < status_ts <= '<timestamp>')
```

5. `claimJobs`

```
-> Update j (buffered)
    -> Nested loop inner join
        -> Filter: (d.id is not null)
            -> Materialize table function
        -> Single-row index lookup on j using PRIMARY (id = d.id)
```

6. `readClaimedJobs`

```
-> Nested loop inner join
    -> Nested loop inner join
        -> Filter: (d.id is not null)
            -> Materialize table function
        -> Single-row index lookup on j using PRIMARY (id = d.id)
    -> Single-row index lookup on h using PRIMARY (id = j.chain_id)
-> Select #2 (subquery in projection; dependent)
    -> Limit: 1 row(s)
        -> Covering index lookup on jb using PRIMARY (job_id = j.id)
```

## startJobAttempts/priorities

1. `lockLiveWorker`

```
-> Rows fetched before execution
```

2. `lockPendingJobsOfType`

```
-> Limit: 1 row(s)
    -> Append
        -> Stream results
            -> Limit: 1 row(s)
                -> Filter: ((queuert_job.priority = 5) and (queuert_job.`status` = 'pending') and (queuert_job.type_name = 'seed:pending:priority') and (queuert_job.status_ts <= <cache>(utc_timestamp(6))))
                    -> Covering index range scan on queuert_job using queuert_job_status_idx over (type_name = 'seed:pending:priority' AND status = 'pending' AND priority = 5 AND NULL < status_ts <= '<timestamp>')
        -> Stream results
            -> Limit: 1 row(s)
                -> Filter: ((queuert_job.priority = 4) and (queuert_job.`status` = 'pending') and (queuert_job.type_name = 'seed:pending:priority') and (queuert_job.status_ts <= <cache>(utc_timestamp(6))))
                    -> Covering index range scan on queuert_job using queuert_job_status_idx over (type_name = 'seed:pending:priority' AND status = 'pending' AND priority = 4 AND NULL < status_ts <= '<timestamp>')
        -> Stream results
            -> Limit: 1 row(s)
                -> Filter: ((queuert_job.priority = 3) and (queuert_job.`status` = 'pending') and (queuert_job.type_name = 'seed:pending:priority') and (queuert_job.status_ts <= <cache>(utc_timestamp(6))))
                    -> Covering index range scan on queuert_job using queuert_job_status_idx over (type_name = 'seed:pending:priority' AND status = 'pending' AND priority = 3 AND NULL < status_ts <= '<timestamp>')
        -> Stream results
            -> Limit: 1 row(s)
                -> Filter: ((queuert_job.priority = 2) and (queuert_job.`status` = 'pending') and (queuert_job.type_name = 'seed:pending:priority') and (queuert_job.status_ts <= <cache>(utc_timestamp(6))))
                    -> Covering index range scan on queuert_job using queuert_job_status_idx over (type_name = 'seed:pending:priority' AND status = 'pending' AND priority = 2 AND NULL < status_ts <= '<timestamp>')
        -> Stream results
            -> Limit: 1 row(s)
                -> Filter: ((queuert_job.priority = 1) and (queuert_job.`status` = 'pending') and (queuert_job.type_name = 'seed:pending:priority') and (queuert_job.status_ts <= <cache>(utc_timestamp(6))))
                    -> Covering index range scan on queuert_job using queuert_job_status_idx over (type_name = 'seed:pending:priority' AND status = 'pending' AND priority = 1 AND NULL < status_ts <= '<timestamp>')
        -> Stream results
            -> Limit: 1 row(s)
                -> Filter: ((queuert_job.priority = 0) and (queuert_job.`status` = 'pending') and (queuert_job.type_name = 'seed:pending:priority') and (queuert_job.status_ts <= <cache>(utc_timestamp(6))))
                    -> Covering index range scan on queuert_job using queuert_job_status_idx over (type_name = 'seed:pending:priority' AND status = 'pending' AND priority = 0 AND NULL < status_ts <= '<timestamp>')
        -> Stream results
            -> Limit: 1 row(s)
                -> Filter: ((queuert_job.priority = <cache>(-(1))) and (queuert_job.`status` = 'pending') and (queuert_job.type_name = 'seed:pending:priority') and (queuert_job.status_ts <= <cache>(utc_timestamp(6))))
                    -> Covering index range scan on queuert_job using queuert_job_status_idx over (type_name = 'seed:pending:priority' AND status = 'pending' AND priority = -1 AND NULL < status_ts <= '<timestamp>')
        -> Stream results
            -> Limit: 1 row(s)
                -> Filter: ((queuert_job.priority = <cache>(-(2))) and (queuert_job.`status` = 'pending') and (queuert_job.type_name = 'seed:pending:priority') and (queuert_job.status_ts <= <cache>(utc_timestamp(6))))
                    -> Covering index range scan on queuert_job using queuert_job_status_idx over (type_name = 'seed:pending:priority' AND status = 'pending' AND priority = -2 AND NULL < status_ts <= '<timestamp>')
        -> Stream results
            -> Limit: 1 row(s)
                -> Filter: ((queuert_job.priority = <cache>(-(3))) and (queuert_job.`status` = 'pending') and (queuert_job.type_name = 'seed:pending:priority') and (queuert_job.status_ts <= <cache>(utc_timestamp(6))))
                    -> Covering index range scan on queuert_job using queuert_job_status_idx over (type_name = 'seed:pending:priority' AND status = 'pending' AND priority = -3 AND NULL < status_ts <= '<timestamp>')
        -> Stream results
            -> Limit: 1 row(s)
                -> Filter: ((queuert_job.priority = <cache>(-(4))) and (queuert_job.`status` = 'pending') and (queuert_job.type_name = 'seed:pending:priority') and (queuert_job.status_ts <= <cache>(utc_timestamp(6))))
                    -> Covering index range scan on queuert_job using queuert_job_status_idx over (type_name = 'seed:pending:priority' AND status = 'pending' AND priority = -4 AND NULL < status_ts <= '<timestamp>')
        -> Stream results
            -> Limit: 1 row(s)
                -> Filter: ((queuert_job.priority = <cache>(-(5))) and (queuert_job.`status` = 'pending') and (queuert_job.type_name = 'seed:pending:priority') and (queuert_job.status_ts <= <cache>(utc_timestamp(6))))
                    -> Covering index range scan on queuert_job using queuert_job_status_idx over (type_name = 'seed:pending:priority' AND status = 'pending' AND priority = -5 AND NULL < status_ts <= '<timestamp>')
```

3. `claimJobs`

```
-> Update j (buffered)
    -> Nested loop inner join
        -> Filter: (d.id is not null)
            -> Materialize table function
        -> Single-row index lookup on j using PRIMARY (id = d.id)
```

4. `readClaimedJobs`

```
-> Nested loop inner join
    -> Nested loop inner join
        -> Filter: (d.id is not null)
            -> Materialize table function
        -> Single-row index lookup on j using PRIMARY (id = d.id)
    -> Single-row index lookup on h using PRIMARY (id = j.chain_id)
-> Select #2 (subquery in projection; dependent)
    -> Limit: 1 row(s)
        -> Covering index lookup on jb using PRIMARY (job_id = j.id)
```

## startJobAttempts/prioritiesLimit100

1. `lockLiveWorker`

```
-> Rows fetched before execution
```

2. `lockPendingJobsOfType`

```
-> Limit: 100 row(s)
    -> Append
        -> Stream results
            -> Limit: 100 row(s)
                -> Filter: ((queuert_job.priority = 5) and (queuert_job.`status` = 'pending') and (queuert_job.type_name = 'seed:pending:priority') and (queuert_job.status_ts <= <cache>(utc_timestamp(6))))
                    -> Covering index range scan on queuert_job using queuert_job_status_idx over (type_name = 'seed:pending:priority' AND status = 'pending' AND priority = 5 AND NULL < status_ts <= '<timestamp>')
        -> Stream results
            -> Limit: 100 row(s)
                -> Filter: ((queuert_job.priority = 4) and (queuert_job.`status` = 'pending') and (queuert_job.type_name = 'seed:pending:priority') and (queuert_job.status_ts <= <cache>(utc_timestamp(6))))
                    -> Covering index range scan on queuert_job using queuert_job_status_idx over (type_name = 'seed:pending:priority' AND status = 'pending' AND priority = 4 AND NULL < status_ts <= '<timestamp>')
        -> Stream results
            -> Limit: 100 row(s)
                -> Filter: ((queuert_job.priority = 3) and (queuert_job.`status` = 'pending') and (queuert_job.type_name = 'seed:pending:priority') and (queuert_job.status_ts <= <cache>(utc_timestamp(6))))
                    -> Covering index range scan on queuert_job using queuert_job_status_idx over (type_name = 'seed:pending:priority' AND status = 'pending' AND priority = 3 AND NULL < status_ts <= '<timestamp>')
        -> Stream results
            -> Limit: 100 row(s)
                -> Filter: ((queuert_job.priority = 2) and (queuert_job.`status` = 'pending') and (queuert_job.type_name = 'seed:pending:priority') and (queuert_job.status_ts <= <cache>(utc_timestamp(6))))
                    -> Covering index range scan on queuert_job using queuert_job_status_idx over (type_name = 'seed:pending:priority' AND status = 'pending' AND priority = 2 AND NULL < status_ts <= '<timestamp>')
        -> Stream results
            -> Limit: 100 row(s)
                -> Filter: ((queuert_job.priority = 1) and (queuert_job.`status` = 'pending') and (queuert_job.type_name = 'seed:pending:priority') and (queuert_job.status_ts <= <cache>(utc_timestamp(6))))
                    -> Covering index range scan on queuert_job using queuert_job_status_idx over (type_name = 'seed:pending:priority' AND status = 'pending' AND priority = 1 AND NULL < status_ts <= '<timestamp>')
        -> Stream results
            -> Limit: 100 row(s)
                -> Filter: ((queuert_job.priority = 0) and (queuert_job.`status` = 'pending') and (queuert_job.type_name = 'seed:pending:priority') and (queuert_job.status_ts <= <cache>(utc_timestamp(6))))
                    -> Covering index range scan on queuert_job using queuert_job_status_idx over (type_name = 'seed:pending:priority' AND status = 'pending' AND priority = 0 AND NULL < status_ts <= '<timestamp>')
        -> Stream results
            -> Limit: 100 row(s)
                -> Filter: ((queuert_job.priority = <cache>(-(1))) and (queuert_job.`status` = 'pending') and (queuert_job.type_name = 'seed:pending:priority') and (queuert_job.status_ts <= <cache>(utc_timestamp(6))))
                    -> Covering index range scan on queuert_job using queuert_job_status_idx over (type_name = 'seed:pending:priority' AND status = 'pending' AND priority = -1 AND NULL < status_ts <= '<timestamp>')
        -> Stream results
            -> Limit: 100 row(s)
                -> Filter: ((queuert_job.priority = <cache>(-(2))) and (queuert_job.`status` = 'pending') and (queuert_job.type_name = 'seed:pending:priority') and (queuert_job.status_ts <= <cache>(utc_timestamp(6))))
                    -> Covering index range scan on queuert_job using queuert_job_status_idx over (type_name = 'seed:pending:priority' AND status = 'pending' AND priority = -2 AND NULL < status_ts <= '<timestamp>')
        -> Stream results
            -> Limit: 100 row(s)
                -> Filter: ((queuert_job.priority = <cache>(-(3))) and (queuert_job.`status` = 'pending') and (queuert_job.type_name = 'seed:pending:priority') and (queuert_job.status_ts <= <cache>(utc_timestamp(6))))
                    -> Covering index range scan on queuert_job using queuert_job_status_idx over (type_name = 'seed:pending:priority' AND status = 'pending' AND priority = -3 AND NULL < status_ts <= '<timestamp>')
        -> Stream results
            -> Limit: 100 row(s)
                -> Filter: ((queuert_job.priority = <cache>(-(4))) and (queuert_job.`status` = 'pending') and (queuert_job.type_name = 'seed:pending:priority') and (queuert_job.status_ts <= <cache>(utc_timestamp(6))))
                    -> Covering index range scan on queuert_job using queuert_job_status_idx over (type_name = 'seed:pending:priority' AND status = 'pending' AND priority = -4 AND NULL < status_ts <= '<timestamp>')
        -> Stream results
            -> Limit: 100 row(s)
                -> Filter: ((queuert_job.priority = <cache>(-(5))) and (queuert_job.`status` = 'pending') and (queuert_job.type_name = 'seed:pending:priority') and (queuert_job.status_ts <= <cache>(utc_timestamp(6))))
                    -> Covering index range scan on queuert_job using queuert_job_status_idx over (type_name = 'seed:pending:priority' AND status = 'pending' AND priority = -5 AND NULL < status_ts <= '<timestamp>')
```

3. `claimJobs`

```
-> Update j (buffered)
    -> Nested loop inner join
        -> Filter: (d.id is not null)
            -> Materialize table function
        -> Single-row index lookup on j using PRIMARY (id = d.id)
```

4. `readClaimedJobs`

```
-> Nested loop inner join
    -> Nested loop inner join
        -> Filter: (d.id is not null)
            -> Materialize table function
        -> Single-row index lookup on j using PRIMARY (id = d.id)
    -> Single-row index lookup on h using PRIMARY (id = j.chain_id)
-> Select #2 (subquery in projection; dependent)
    -> Limit: 1 row(s)
        -> Covering index lookup on jb using PRIMARY (job_id = j.id)
```

## startJobAttempts/prioritiesBatchLimit10

1. `lockLiveWorker`

```
-> Rows fetched before execution
```

2. `lockPendingJobsOfType`

```
-> Limit: 100 row(s)
    -> Append
        -> Stream results
            -> Limit: 100 row(s)
                -> Filter: ((queuert_job.priority = 5) and (queuert_job.`status` = 'pending') and (queuert_job.type_name = 'seed:pending:priority') and (queuert_job.status_ts <= <cache>(utc_timestamp(6))))
                    -> Covering index range scan on queuert_job using queuert_job_status_idx over (type_name = 'seed:pending:priority' AND status = 'pending' AND priority = 5 AND NULL < status_ts <= '<timestamp>')
        -> Stream results
            -> Limit: 100 row(s)
                -> Filter: ((queuert_job.priority = 4) and (queuert_job.`status` = 'pending') and (queuert_job.type_name = 'seed:pending:priority') and (queuert_job.status_ts <= <cache>(utc_timestamp(6))))
                    -> Covering index range scan on queuert_job using queuert_job_status_idx over (type_name = 'seed:pending:priority' AND status = 'pending' AND priority = 4 AND NULL < status_ts <= '<timestamp>')
        -> Stream results
            -> Limit: 100 row(s)
                -> Filter: ((queuert_job.priority = 3) and (queuert_job.`status` = 'pending') and (queuert_job.type_name = 'seed:pending:priority') and (queuert_job.status_ts <= <cache>(utc_timestamp(6))))
                    -> Covering index range scan on queuert_job using queuert_job_status_idx over (type_name = 'seed:pending:priority' AND status = 'pending' AND priority = 3 AND NULL < status_ts <= '<timestamp>')
        -> Stream results
            -> Limit: 100 row(s)
                -> Filter: ((queuert_job.priority = 2) and (queuert_job.`status` = 'pending') and (queuert_job.type_name = 'seed:pending:priority') and (queuert_job.status_ts <= <cache>(utc_timestamp(6))))
                    -> Covering index range scan on queuert_job using queuert_job_status_idx over (type_name = 'seed:pending:priority' AND status = 'pending' AND priority = 2 AND NULL < status_ts <= '<timestamp>')
        -> Stream results
            -> Limit: 100 row(s)
                -> Filter: ((queuert_job.priority = 1) and (queuert_job.`status` = 'pending') and (queuert_job.type_name = 'seed:pending:priority') and (queuert_job.status_ts <= <cache>(utc_timestamp(6))))
                    -> Covering index range scan on queuert_job using queuert_job_status_idx over (type_name = 'seed:pending:priority' AND status = 'pending' AND priority = 1 AND NULL < status_ts <= '<timestamp>')
        -> Stream results
            -> Limit: 100 row(s)
                -> Filter: ((queuert_job.priority = 0) and (queuert_job.`status` = 'pending') and (queuert_job.type_name = 'seed:pending:priority') and (queuert_job.status_ts <= <cache>(utc_timestamp(6))))
                    -> Covering index range scan on queuert_job using queuert_job_status_idx over (type_name = 'seed:pending:priority' AND status = 'pending' AND priority = 0 AND NULL < status_ts <= '<timestamp>')
        -> Stream results
            -> Limit: 100 row(s)
                -> Filter: ((queuert_job.priority = <cache>(-(1))) and (queuert_job.`status` = 'pending') and (queuert_job.type_name = 'seed:pending:priority') and (queuert_job.status_ts <= <cache>(utc_timestamp(6))))
                    -> Covering index range scan on queuert_job using queuert_job_status_idx over (type_name = 'seed:pending:priority' AND status = 'pending' AND priority = -1 AND NULL < status_ts <= '<timestamp>')
        -> Stream results
            -> Limit: 100 row(s)
                -> Filter: ((queuert_job.priority = <cache>(-(2))) and (queuert_job.`status` = 'pending') and (queuert_job.type_name = 'seed:pending:priority') and (queuert_job.status_ts <= <cache>(utc_timestamp(6))))
                    -> Covering index range scan on queuert_job using queuert_job_status_idx over (type_name = 'seed:pending:priority' AND status = 'pending' AND priority = -2 AND NULL < status_ts <= '<timestamp>')
        -> Stream results
            -> Limit: 100 row(s)
                -> Filter: ((queuert_job.priority = <cache>(-(3))) and (queuert_job.`status` = 'pending') and (queuert_job.type_name = 'seed:pending:priority') and (queuert_job.status_ts <= <cache>(utc_timestamp(6))))
                    -> Covering index range scan on queuert_job using queuert_job_status_idx over (type_name = 'seed:pending:priority' AND status = 'pending' AND priority = -3 AND NULL < status_ts <= '<timestamp>')
        -> Stream results
            -> Limit: 100 row(s)
                -> Filter: ((queuert_job.priority = <cache>(-(4))) and (queuert_job.`status` = 'pending') and (queuert_job.type_name = 'seed:pending:priority') and (queuert_job.status_ts <= <cache>(utc_timestamp(6))))
                    -> Covering index range scan on queuert_job using queuert_job_status_idx over (type_name = 'seed:pending:priority' AND status = 'pending' AND priority = -4 AND NULL < status_ts <= '<timestamp>')
        -> Stream results
            -> Limit: 100 row(s)
                -> Filter: ((queuert_job.priority = <cache>(-(5))) and (queuert_job.`status` = 'pending') and (queuert_job.type_name = 'seed:pending:priority') and (queuert_job.status_ts <= <cache>(utc_timestamp(6))))
                    -> Covering index range scan on queuert_job using queuert_job_status_idx over (type_name = 'seed:pending:priority' AND status = 'pending' AND priority = -5 AND NULL < status_ts <= '<timestamp>')
```

3. `claimJobs`

```
-> Update j (buffered)
    -> Nested loop inner join
        -> Filter: (d.id is not null)
            -> Materialize table function
        -> Single-row index lookup on j using PRIMARY (id = d.id)
```

4. `readClaimedJobs`

```
-> Nested loop inner join
    -> Nested loop inner join
        -> Filter: (d.id is not null)
            -> Materialize table function
        -> Single-row index lookup on j using PRIMARY (id = d.id)
    -> Single-row index lookup on h using PRIMARY (id = j.chain_id)
-> Select #2 (subquery in projection; dependent)
    -> Limit: 1 row(s)
        -> Covering index lookup on jb using PRIMARY (job_id = j.id)
```

## startJobAttempts/prioritiesBatch100

1. `lockLiveWorker`

```
-> Rows fetched before execution
```

2. `readPresentLevels`

```
-> Nested loop semijoin (FirstMatch)
    -> Filter: ((l.type_name is not null) and (l.priority is not null))
        -> Materialize table function
    -> Filter: (l.priority = p.priority)
        -> Covering index lookup on p using queuert_job_status_idx (type_name = l.type_name, status = 'pending', priority = l.priority)
```

3. `planPendingJobBatches:10`

```
-> Sort: n.priority DESC, n.type_name
    -> Table scan on <temporary>
        -> Aggregate using temporary table
            -> Filter: (n.position < p.picked_jobs)
                -> Inner hash join (n.type_name = p.type_name)
                    -> Table scan on n
                        -> Materialize CTE numbered_jobs if needed
                            -> Window aggregate: row_number() OVER (PARTITION BY due_jobs.type_name ORDER BY due_jobs.priority desc,due_jobs.picked_ts )
                                -> Sort: due_jobs.type_name, due_jobs.priority DESC, due_jobs.picked_ts
                                    -> Table scan on due_jobs
                                        -> Materialize union CTE due_jobs if needed
                                            -> Limit: 10 row(s)
                                                -> Filter: ((queuert_job.priority = 5) and (queuert_job.`status` = 'pending') and (queuert_job.type_name = 'seed:pending:priority') and (queuert_job.status_ts <= <cache>(utc_timestamp(6))))
                                                    -> Covering index range scan on queuert_job using queuert_job_status_idx over (type_name = 'seed:pending:priority' AND status = 'pending' AND priority = 5 AND NULL < status_ts <= '<timestamp>')
                                            -> Limit: 10 row(s)
                                                -> Filter: ((queuert_job.priority = 3) and (queuert_job.`status` = 'pending') and (queuert_job.type_name = 'seed:pending:priority') and (queuert_job.status_ts <= <cache>(utc_timestamp(6))))
                                                    -> Covering index range scan on queuert_job using queuert_job_status_idx over (type_name = 'seed:pending:priority' AND status = 'pending' AND priority = 3 AND NULL < status_ts <= '<timestamp>')
                                            -> Limit: 10 row(s)
                                                -> Filter: ((queuert_job.priority = 0) and (queuert_job.`status` = 'pending') and (queuert_job.type_name = 'seed:pending:priority') and (queuert_job.status_ts <= <cache>(utc_timestamp(6))))
                                                    -> Covering index range scan on queuert_job using queuert_job_status_idx over (type_name = 'seed:pending:priority' AND status = 'pending' AND priority = 0 AND NULL < status_ts <= '<timestamp>')
                                            -> Limit: 10 row(s)
                                                -> Filter: ((queuert_job.priority = <cache>(-(5))) and (queuert_job.`status` = 'pending') and (queuert_job.type_name = 'seed:pending:priority') and (queuert_job.status_ts <= <cache>(utc_timestamp(6))))
                                                    -> Covering index range scan on queuert_job using queuert_job_status_idx over (type_name = 'seed:pending:priority' AND status = 'pending' AND priority = -5 AND NULL < status_ts <= '<timestamp>')
                                            -> Limit: 10 row(s)
                                                -> Filter: ((queuert_job.priority = 3) and (queuert_job.`status` = 'pending') and (queuert_job.type_name = 'seed:pending:order') and (queuert_job.status_ts <= <cache>(utc_timestamp(6))))
                                                    -> Covering index range scan on queuert_job using queuert_job_status_idx over (type_name = 'seed:pending:order' AND status = 'pending' AND priority = 3 AND NULL < status_ts <= '<timestamp>')
                                            -> Limit: 10 row(s)
                                                -> Filter: ((queuert_job.priority = 0) and (queuert_job.`status` = 'pending') and (queuert_job.type_name = 'seed:pending:order') and (queuert_job.status_ts <= <cache>(utc_timestamp(6))))
                                                    -> Covering index range scan on queuert_job using queuert_job_status_idx over (type_name = 'seed:pending:order' AND status = 'pending' AND priority = 0 AND NULL < status_ts <= '<timestamp>')
                                            -> Limit: 10 row(s)
                                                -> Filter: ((queuert_job.priority = 3) and (queuert_job.`status` = 'pending') and (queuert_job.type_name = 'seed:pending:payment') and (queuert_job.status_ts <= <cache>(utc_timestamp(6))))
                                                    -> Covering index range scan on queuert_job using queuert_job_status_idx over (type_name = 'seed:pending:payment' AND status = 'pending' AND priority = 3 AND NULL < status_ts <= '<timestamp>')
                                            -> Limit: 10 row(s)
                                                -> Filter: ((queuert_job.priority = 0) and (queuert_job.`status` = 'pending') and (queuert_job.type_name = 'seed:pending:payment') and (queuert_job.status_ts <= <cache>(utc_timestamp(6))))
                                                    -> Covering index range scan on queuert_job using queuert_job_status_idx over (type_name = 'seed:pending:payment' AND status = 'pending' AND priority = 0 AND NULL < status_ts <= '<timestamp>')
                                            -> Limit: 10 row(s)
                                                -> Filter: ((queuert_job.priority = 3) and (queuert_job.`status` = 'pending') and (queuert_job.type_name = 'seed:pending:notify') and (queuert_job.status_ts <= <cache>(utc_timestamp(6))))
                                                    -> Covering index range scan on queuert_job using queuert_job_status_idx over (type_name = 'seed:pending:notify' AND status = 'pending' AND priority = 3 AND NULL < status_ts <= '<timestamp>')
                                            -> Limit: 10 row(s)
                                                -> Filter: ((queuert_job.priority = 0) and (queuert_job.`status` = 'pending') and (queuert_job.type_name = 'seed:pending:notify') and (queuert_job.status_ts <= <cache>(utc_timestamp(6))))
                                                    -> Covering index range scan on queuert_job using queuert_job_status_idx over (type_name = 'seed:pending:notify' AND status = 'pending' AND priority = 0 AND NULL < status_ts <= '<timestamp>')
                    -> Hash
                        -> Table scan on p
                            -> Materialize CTE picked_types
                                -> Table scan on <temporary>
                                    -> Aggregate using temporary table
                                        -> Table scan on batch_heads
                                            -> Materialize
                                                -> Limit: 10 row(s)
                                                    -> Sort: numbered_jobs.priority DESC, numbered_jobs.picked_ts, numbered_jobs.type_name, limit input to 10 row(s) per chunk
                                                        -> Filter: ((numbered_jobs.position % numbered_jobs.batch_limit) = 0)
                                                            -> Table scan on numbered_jobs
                                                                -> Materialize CTE numbered_jobs if needed (query plan printed elsewhere)
```

4. `lockPendingJobs:1`

```
-> Limit: 10 row(s)
    -> Filter: ((queuert_job.priority = 3) and (queuert_job.`status` = 'pending') and (queuert_job.type_name = 'seed:pending:order') and (queuert_job.status_ts <= <cache>(utc_timestamp(6))))
        -> Covering index range scan on queuert_job using queuert_job_status_idx over (type_name = 'seed:pending:order' AND status = 'pending' AND priority = 3 AND NULL < status_ts <= '<timestamp>')
```

5. `claimJobs`

```
-> Update j (buffered)
    -> Nested loop inner join
        -> Filter: (d.id is not null)
            -> Materialize table function
        -> Single-row index lookup on j using PRIMARY (id = d.id)
```

6. `readClaimedJobs`

```
-> Nested loop inner join
    -> Nested loop inner join
        -> Filter: (d.id is not null)
            -> Materialize table function
        -> Single-row index lookup on j using PRIMARY (id = d.id)
    -> Single-row index lookup on h using PRIMARY (id = j.chain_id)
-> Select #2 (subquery in projection; dependent)
    -> Limit: 1 row(s)
        -> Covering index lookup on jb using PRIMARY (job_id = j.id)
```

## completeJobs/default

1. `lockCompletedJobs`

```
-> Nested loop inner join
    -> Nested loop inner join
        -> Filter: (d.id is not null)
            -> Materialize table function
        -> Single-row index lookup on j using PRIMARY (id = d.id)
    -> Single-row index lookup on h using PRIMARY (id = j.chain_id)
```

2. `completeJobs`

```
-> Update j (buffered), h (buffered)
    -> Nested loop left join
        -> Nested loop inner join
            -> Filter: (d.job_id is not null)
                -> Materialize table function
            -> Single-row index lookup on j using PRIMARY (id = d.job_id)
        -> Filter: (j.chain_id <> d.job_id)
            -> Single-row index lookup on h using PRIMARY (id = j.chain_id)
```

## completeJobs/batch100

1. `lockCompletedJobs`

```
-> Nested loop inner join
    -> Nested loop inner join
        -> Filter: (d.id is not null)
            -> Materialize table function
        -> Single-row index lookup on j using PRIMARY (id = d.id)
    -> Single-row index lookup on h using PRIMARY (id = j.chain_id)
```

2. `completeJobs`

```
-> Update j (buffered), h (buffered)
    -> Nested loop left join
        -> Nested loop inner join
            -> Filter: (d.job_id is not null)
                -> Materialize table function
            -> Single-row index lookup on j using PRIMARY (id = d.job_id)
        -> Filter: (j.chain_id <> d.job_id)
            -> Single-row index lookup on h using PRIMARY (id = j.chain_id)
```

## getStartAttemptDelayMs/default

1. `getStartAttemptDelayMs:11`

```
-> Limit: 1 row(s)
    -> Sort: delay_ms, limit input to 1 row(s) per chunk
        -> Table scan on <union temporary>
            -> Union all materialize
                -> Limit: 1 row(s)
                    -> Filter: ((queuert_job.priority = 5) and (queuert_job.`status` = 'pending') and (queuert_job.type_name = 'seed:throwaway:pending') and (queuert_job.status_ts <= <cache>(utc_timestamp(6))))
                        -> Covering index range scan on queuert_job using queuert_job_status_idx over (type_name = 'seed:throwaway:pending' AND status = 'pending' AND priority = 5 AND NULL < status_ts <= '<timestamp>')
                -> Limit: 1 row(s)
                    -> Filter: ((queuert_job.priority = 4) and (queuert_job.`status` = 'pending') and (queuert_job.type_name = 'seed:throwaway:pending') and (queuert_job.status_ts <= <cache>(utc_timestamp(6))))
                        -> Covering index range scan on queuert_job using queuert_job_status_idx over (type_name = 'seed:throwaway:pending' AND status = 'pending' AND priority = 4 AND NULL < status_ts <= '<timestamp>')
                -> Limit: 1 row(s)
                    -> Filter: ((queuert_job.priority = 3) and (queuert_job.`status` = 'pending') and (queuert_job.type_name = 'seed:throwaway:pending') and (queuert_job.status_ts <= <cache>(utc_timestamp(6))))
                        -> Covering index range scan on queuert_job using queuert_job_status_idx over (type_name = 'seed:throwaway:pending' AND status = 'pending' AND priority = 3 AND NULL < status_ts <= '<timestamp>')
                -> Limit: 1 row(s)
                    -> Filter: ((queuert_job.priority = 2) and (queuert_job.`status` = 'pending') and (queuert_job.type_name = 'seed:throwaway:pending') and (queuert_job.status_ts <= <cache>(utc_timestamp(6))))
                        -> Covering index range scan on queuert_job using queuert_job_status_idx over (type_name = 'seed:throwaway:pending' AND status = 'pending' AND priority = 2 AND NULL < status_ts <= '<timestamp>')
                -> Limit: 1 row(s)
                    -> Filter: ((queuert_job.priority = 1) and (queuert_job.`status` = 'pending') and (queuert_job.type_name = 'seed:throwaway:pending') and (queuert_job.status_ts <= <cache>(utc_timestamp(6))))
                        -> Covering index range scan on queuert_job using queuert_job_status_idx over (type_name = 'seed:throwaway:pending' AND status = 'pending' AND priority = 1 AND NULL < status_ts <= '<timestamp>')
                -> Limit: 1 row(s)
                    -> Filter: ((queuert_job.priority = 0) and (queuert_job.`status` = 'pending') and (queuert_job.type_name = 'seed:throwaway:pending') and (queuert_job.status_ts <= <cache>(utc_timestamp(6))))
                        -> Covering index range scan on queuert_job using queuert_job_status_idx over (type_name = 'seed:throwaway:pending' AND status = 'pending' AND priority = 0 AND NULL < status_ts <= '<timestamp>')
                -> Limit: 1 row(s)
                    -> Filter: ((queuert_job.priority = <cache>(-(1))) and (queuert_job.`status` = 'pending') and (queuert_job.type_name = 'seed:throwaway:pending') and (queuert_job.status_ts <= <cache>(utc_timestamp(6))))
                        -> Covering index range scan on queuert_job using queuert_job_status_idx over (type_name = 'seed:throwaway:pending' AND status = 'pending' AND priority = -1 AND NULL < status_ts <= '<timestamp>')
                -> Limit: 1 row(s)
                    -> Filter: ((queuert_job.priority = <cache>(-(2))) and (queuert_job.`status` = 'pending') and (queuert_job.type_name = 'seed:throwaway:pending') and (queuert_job.status_ts <= <cache>(utc_timestamp(6))))
                        -> Covering index range scan on queuert_job using queuert_job_status_idx over (type_name = 'seed:throwaway:pending' AND status = 'pending' AND priority = -2 AND NULL < status_ts <= '<timestamp>')
                -> Limit: 1 row(s)
                    -> Filter: ((queuert_job.priority = <cache>(-(3))) and (queuert_job.`status` = 'pending') and (queuert_job.type_name = 'seed:throwaway:pending') and (queuert_job.status_ts <= <cache>(utc_timestamp(6))))
                        -> Covering index range scan on queuert_job using queuert_job_status_idx over (type_name = 'seed:throwaway:pending' AND status = 'pending' AND priority = -3 AND NULL < status_ts <= '<timestamp>')
                -> Limit: 1 row(s)
                    -> Filter: ((queuert_job.priority = <cache>(-(4))) and (queuert_job.`status` = 'pending') and (queuert_job.type_name = 'seed:throwaway:pending') and (queuert_job.status_ts <= <cache>(utc_timestamp(6))))
                        -> Covering index range scan on queuert_job using queuert_job_status_idx over (type_name = 'seed:throwaway:pending' AND status = 'pending' AND priority = -4 AND NULL < status_ts <= '<timestamp>')
                -> Limit: 1 row(s)
                    -> Filter: ((queuert_job.priority = <cache>(-(5))) and (queuert_job.`status` = 'pending') and (queuert_job.type_name = 'seed:throwaway:pending') and (queuert_job.status_ts <= <cache>(utc_timestamp(6))))
                        -> Covering index range scan on queuert_job using queuert_job_status_idx over (type_name = 'seed:throwaway:pending' AND status = 'pending' AND priority = -5 AND NULL < status_ts <= '<timestamp>')
                -> Limit: 1 row(s)
                    -> Filter: ((queuert_job.priority = 5) and (queuert_job.`status` = 'pending') and (queuert_job.type_name = 'seed:throwaway:pending') and (queuert_job.status_ts > <cache>(utc_timestamp(6))))
                        -> Covering index range scan on queuert_job using queuert_job_status_idx over (type_name = 'seed:throwaway:pending' AND status = 'pending' AND priority = 5 AND '<timestamp>' < status_ts)
                -> Limit: 1 row(s)
                    -> Filter: ((queuert_job.priority = 4) and (queuert_job.`status` = 'pending') and (queuert_job.type_name = 'seed:throwaway:pending') and (queuert_job.status_ts > <cache>(utc_timestamp(6))))
                        -> Covering index range scan on queuert_job using queuert_job_status_idx over (type_name = 'seed:throwaway:pending' AND status = 'pending' AND priority = 4 AND '<timestamp>' < status_ts)
                -> Limit: 1 row(s)
                    -> Filter: ((queuert_job.priority = 3) and (queuert_job.`status` = 'pending') and (queuert_job.type_name = 'seed:throwaway:pending') and (queuert_job.status_ts > <cache>(utc_timestamp(6))))
                        -> Covering index range scan on queuert_job using queuert_job_status_idx over (type_name = 'seed:throwaway:pending' AND status = 'pending' AND priority = 3 AND '<timestamp>' < status_ts)
                -> Limit: 1 row(s)
                    -> Filter: ((queuert_job.priority = 2) and (queuert_job.`status` = 'pending') and (queuert_job.type_name = 'seed:throwaway:pending') and (queuert_job.status_ts > <cache>(utc_timestamp(6))))
                        -> Covering index range scan on queuert_job using queuert_job_status_idx over (type_name = 'seed:throwaway:pending' AND status = 'pending' AND priority = 2 AND '<timestamp>' < status_ts)
                -> Limit: 1 row(s)
                    -> Filter: ((queuert_job.priority = 1) and (queuert_job.`status` = 'pending') and (queuert_job.type_name = 'seed:throwaway:pending') and (queuert_job.status_ts > <cache>(utc_timestamp(6))))
                        -> Covering index range scan on queuert_job using queuert_job_status_idx over (type_name = 'seed:throwaway:pending' AND status = 'pending' AND priority = 1 AND '<timestamp>' < status_ts)
                -> Limit: 1 row(s)
                    -> Filter: ((queuert_job.priority = 0) and (queuert_job.`status` = 'pending') and (queuert_job.type_name = 'seed:throwaway:pending') and (queuert_job.status_ts > <cache>(utc_timestamp(6))))
                        -> Covering index range scan on queuert_job using queuert_job_status_idx over (type_name = 'seed:throwaway:pending' AND status = 'pending' AND priority = 0 AND '<timestamp>' < status_ts)
                -> Limit: 1 row(s)
                    -> Filter: ((queuert_job.priority = <cache>(-(1))) and (queuert_job.`status` = 'pending') and (queuert_job.type_name = 'seed:throwaway:pending') and (queuert_job.status_ts > <cache>(utc_timestamp(6))))
                        -> Covering index range scan on queuert_job using queuert_job_status_idx over (type_name = 'seed:throwaway:pending' AND status = 'pending' AND priority = -1 AND '<timestamp>' < status_ts)
                -> Limit: 1 row(s)
                    -> Filter: ((queuert_job.priority = <cache>(-(2))) and (queuert_job.`status` = 'pending') and (queuert_job.type_name = 'seed:throwaway:pending') and (queuert_job.status_ts > <cache>(utc_timestamp(6))))
                        -> Covering index range scan on queuert_job using queuert_job_status_idx over (type_name = 'seed:throwaway:pending' AND status = 'pending' AND priority = -2 AND '<timestamp>' < status_ts)
                -> Limit: 1 row(s)
                    -> Filter: ((queuert_job.priority = <cache>(-(3))) and (queuert_job.`status` = 'pending') and (queuert_job.type_name = 'seed:throwaway:pending') and (queuert_job.status_ts > <cache>(utc_timestamp(6))))
                        -> Covering index range scan on queuert_job using queuert_job_status_idx over (type_name = 'seed:throwaway:pending' AND status = 'pending' AND priority = -3 AND '<timestamp>' < status_ts)
                -> Limit: 1 row(s)
                    -> Filter: ((queuert_job.priority = <cache>(-(4))) and (queuert_job.`status` = 'pending') and (queuert_job.type_name = 'seed:throwaway:pending') and (queuert_job.status_ts > <cache>(utc_timestamp(6))))
                        -> Covering index range scan on queuert_job using queuert_job_status_idx over (type_name = 'seed:throwaway:pending' AND status = 'pending' AND priority = -4 AND '<timestamp>' < status_ts)
                -> Limit: 1 row(s)
                    -> Filter: ((queuert_job.priority = <cache>(-(5))) and (queuert_job.`status` = 'pending') and (queuert_job.type_name = 'seed:throwaway:pending') and (queuert_job.status_ts > <cache>(utc_timestamp(6))))
                        -> Covering index range scan on queuert_job using queuert_job_status_idx over (type_name = 'seed:throwaway:pending' AND status = 'pending' AND priority = -5 AND '<timestamp>' < status_ts)
```

## getStartAttemptDelayMs/batch100

1. `readPresentLevels`

```
-> Nested loop semijoin (FirstMatch)
    -> Filter: ((l.type_name is not null) and (l.priority is not null))
        -> Materialize table function
    -> Filter: (l.priority = p.priority)
        -> Covering index lookup on p using queuert_job_status_idx (type_name = l.type_name, status = 'pending', priority = l.priority)
```

2. `getStartAttemptDelayMs:1`

```
-> Limit: 1 row(s)
    -> Sort: delay_ms, limit input to 1 row(s) per chunk
        -> Table scan on <union temporary>
            -> Union all materialize
                -> Limit: 1 row(s)
                    -> Filter: ((queuert_job.priority = 0) and (queuert_job.`status` = 'pending') and (queuert_job.type_name = 'seed:throwaway:pending') and (queuert_job.status_ts <= <cache>(utc_timestamp(6))))
                        -> Covering index range scan on queuert_job using queuert_job_status_idx over (type_name = 'seed:throwaway:pending' AND status = 'pending' AND priority = 0 AND NULL < status_ts <= '<timestamp>')
                -> Limit: 1 row(s)
                    -> Filter: ((queuert_job.priority = 0) and (queuert_job.`status` = 'pending') and (queuert_job.type_name = 'seed:throwaway:pending') and (queuert_job.status_ts > <cache>(utc_timestamp(6))))
                        -> Covering index range scan on queuert_job using queuert_job_status_idx over (type_name = 'seed:throwaway:pending' AND status = 'pending' AND priority = 0 AND '<timestamp>' < status_ts)
```

## rescheduleJobs/default

1. `lockJobsForWrite`

```
-> Nested loop inner join
    -> Filter: (d.id is not null)
        -> Materialize table function
    -> Single-row index lookup on j using PRIMARY (id = d.id)
```

2. `rescheduleJobs`

```
-> Update j (buffered)
    -> Nested loop inner join
        -> Filter: (d.job_id is not null)
            -> Materialize table function
        -> Single-row index lookup on j using PRIMARY (id = d.job_id)
```

3. `moveRescheduledChainsDueSince`

```
-> Update h (buffered)
    -> Nested loop inner join
        -> Nested loop inner join
            -> Filter: (d.id is not null)
                -> Materialize table function
            -> Single-row index lookup on j using PRIMARY (id = d.id)
        -> Single-row index lookup on h using PRIMARY (id = j.chain_id)
```

4. `getJobs`

```
-> Nested loop inner join
    -> Nested loop inner join
        -> Filter: (d.id is not null)
            -> Materialize table function
        -> Single-row index lookup on j using PRIMARY (id = d.id)
    -> Single-row index lookup on h using PRIMARY (id = j.chain_id)
```

## rescheduleJobs/batch100

1. `lockJobsForWrite`

```
-> Nested loop inner join
    -> Filter: (d.id is not null)
        -> Materialize table function
    -> Single-row index lookup on j using PRIMARY (id = d.id)
```

2. `rescheduleJobs`

```
-> Update j (buffered)
    -> Nested loop inner join
        -> Filter: (d.job_id is not null)
            -> Materialize table function
        -> Single-row index lookup on j using PRIMARY (id = d.job_id)
```

3. `moveRescheduledChainsDueSince`

```
-> Update h (buffered)
    -> Nested loop inner join
        -> Nested loop inner join
            -> Filter: (d.id is not null)
                -> Materialize table function
            -> Single-row index lookup on j using PRIMARY (id = d.id)
        -> Single-row index lookup on h using PRIMARY (id = j.chain_id)
```

4. `getJobs`

```
-> Nested loop inner join
    -> Nested loop inner join
        -> Filter: (d.id is not null)
            -> Materialize table function
        -> Single-row index lookup on j using PRIMARY (id = d.id)
    -> Single-row index lookup on h using PRIMARY (id = j.chain_id)
```

## setChainPriorities/default

1. `setChainPriorities`

```
-> Update j (buffered)
    -> Nested loop inner join
        -> Filter: (d.chain_id is not null)
            -> Materialize table function
        -> Index lookup on j using queuert_chain_index_idx (chain_id = d.chain_id)
```

2. `getChains`

```
-> Nested loop left join
    -> Nested loop inner join
        -> Filter: (d.id is not null)
            -> Materialize table function
        -> Filter: (h.chain_index = 0)
            -> Single-row index lookup on h using PRIMARY (id = d.id)
    -> Filter: (t.id = (select #2))
        -> Single-row index lookup on t using PRIMARY (id = (select #2))
        -> Select #2 (subquery in condition; dependent)
            -> Limit: 1 row(s)
                -> Sort: tail_lookup.chain_index DESC, limit input to 1 row(s) per chunk
                    -> Filter: (tail_lookup.chain_index > 0)
                        -> Covering index lookup on tail_lookup using queuert_chain_index_idx (chain_id = h.id)
```

## setChainPriorities/batch100

1. `setChainPriorities`

```
-> Update j (buffered)
    -> Nested loop inner join
        -> Filter: (d.chain_id is not null)
            -> Materialize table function
        -> Index lookup on j using queuert_chain_index_idx (chain_id = d.chain_id)
```

2. `getChains`

```
-> Nested loop left join
    -> Nested loop inner join
        -> Filter: (d.id is not null)
            -> Materialize table function
        -> Filter: (h.chain_index = 0)
            -> Single-row index lookup on h using PRIMARY (id = d.id)
    -> Filter: (t.id = (select #2))
        -> Single-row index lookup on t using PRIMARY (id = (select #2))
        -> Select #2 (subquery in condition; dependent)
            -> Limit: 1 row(s)
                -> Sort: tail_lookup.chain_index DESC, limit input to 1 row(s) per chunk
                    -> Filter: (tail_lookup.chain_index > 0)
                        -> Covering index lookup on tail_lookup using queuert_chain_index_idx (chain_id = h.id)
```

## deleteChains/default

1. `lockDeletedChains`

```
-> Nested loop left join
    -> Nested loop inner join
        -> Filter: (d.id is not null)
            -> Materialize table function
        -> Index lookup on m using queuert_chain_index_idx (chain_id = d.id)
    -> Covering index lookup on jb using PRIMARY (job_id = m.id)
```

2. `deleteChainJobs`

```
-> Delete from j (buffered), jb (buffered)
    -> Nested loop left join
        -> Nested loop inner join
            -> Filter: (d.id is not null)
                -> Materialize table function
            -> Single-row index lookup on j using PRIMARY (id = d.id)
        -> Index lookup on jb using PRIMARY (job_id = d.id)
```

## deleteChains/multiJob

1. `lockDeletedChains`

```
-> Nested loop left join
    -> Nested loop inner join
        -> Filter: (d.id is not null)
            -> Materialize table function
        -> Index lookup on m using queuert_chain_index_idx (chain_id = d.id)
    -> Covering index lookup on jb using PRIMARY (job_id = m.id)
```

2. `deleteChainJobs`

```
-> Delete from j (buffered), jb (buffered)
    -> Nested loop left join
        -> Nested loop inner join
            -> Filter: (d.id is not null)
                -> Materialize table function
            -> Single-row index lookup on j using PRIMARY (id = d.id)
        -> Index lookup on jb using PRIMARY (job_id = d.id)
```

## deleteChains/batch100

1. `lockDeletedChains`

```
-> Nested loop left join
    -> Nested loop inner join
        -> Filter: (d.id is not null)
            -> Materialize table function
        -> Index lookup on m using queuert_chain_index_idx (chain_id = d.id)
    -> Covering index lookup on jb using PRIMARY (job_id = m.id)
```

2. `deleteChainJobs`

```
-> Delete from j (buffered), jb (buffered)
    -> Nested loop left join
        -> Nested loop inner join
            -> Filter: (d.id is not null)
                -> Materialize table function
            -> Single-row index lookup on j using PRIMARY (id = d.id)
        -> Index lookup on jb using PRIMARY (job_id = d.id)
```

## getChainTypeNames/default

1. `getChainTypeNames`

```
-> Filter: (queuert_job.chain_index = 0)
    -> Covering index skip scan for deduplication on queuert_job using queuert_chain_idx
```

## getJobTypeNames/default

1. `getJobTypeNames`

```
-> Covering index skip scan for deduplication on queuert_job using queuert_job_failing_idx
```

## countChains/default

1. `dynamic`

```
-> Rows fetched before execution
-> Select #2 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on h using queuert_chain_running_idx (type_name = 'seed:pending:order', chain_status = 'running')
-> Select #4 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on h using queuert_chain_running_idx (type_name = 'seed:pending:order', chain_status = 'completed')
-> Select #6 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on h using queuert_chain_running_idx (type_name = 'seed:pending:payment', chain_status = 'running')
-> Select #8 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on h using queuert_chain_running_idx (type_name = 'seed:pending:payment', chain_status = 'completed')
-> Select #10 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on h using queuert_chain_running_idx (type_name = 'seed:pending:notify', chain_status = 'running')
-> Select #12 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on h using queuert_chain_running_idx (type_name = 'seed:pending:notify', chain_status = 'completed')
-> Select #14 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on h using queuert_chain_running_idx (type_name = 'seed:blocked:fanin:1', chain_status = 'running')
-> Select #16 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on h using queuert_chain_running_idx (type_name = 'seed:blocked:fanin:1', chain_status = 'completed')
```

## countChains/overdue

1. `dynamic`

```
-> Rows fetched before execution
-> Select #2 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((h.chain_status = 'running') and (h.type_name = 'seed:pending:order') and (h.chain_due_since < TIMESTAMP'<timestamp>'))
                        -> Covering index range scan on h using queuert_chain_due_idx over (type_name = 'seed:pending:order' AND chain_status = 'running' AND NULL < chain_due_since < '<timestamp>')
-> Select #4 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((h.chain_status = 'running') and (h.type_name = 'seed:pending:payment') and (h.chain_due_since < TIMESTAMP'<timestamp>'))
                        -> Covering index range scan on h using queuert_chain_due_idx over (type_name = 'seed:pending:payment' AND chain_status = 'running' AND NULL < chain_due_since < '<timestamp>')
-> Select #6 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((h.chain_status = 'running') and (h.type_name = 'seed:pending:notify') and (h.chain_due_since < TIMESTAMP'<timestamp>'))
                        -> Covering index range scan on h using queuert_chain_due_idx over (type_name = 'seed:pending:notify' AND chain_status = 'running' AND NULL < chain_due_since < '<timestamp>')
-> Select #8 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((h.chain_status = 'running') and (h.type_name = 'seed:bg:0') and (h.chain_due_since < TIMESTAMP'<timestamp>'))
                        -> Covering index range scan on h using queuert_chain_due_idx over (type_name = 'seed:bg:0' AND chain_status = 'running' AND NULL < chain_due_since < '<timestamp>')
```

## countChains/batch100

1. `dynamic`

```
-> Rows fetched before execution
-> Select #2 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on h using queuert_chain_running_idx (type_name = 'seed:throwaway:pending', chain_status = 'running')
-> Select #4 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on h using queuert_chain_running_idx (type_name = 'idx:type:0', chain_status = 'running')
-> Select #6 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on h using queuert_chain_running_idx (type_name = 'idx:type:1', chain_status = 'running')
-> Select #8 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on h using queuert_chain_running_idx (type_name = 'idx:type:2', chain_status = 'running')
-> Select #10 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on h using queuert_chain_running_idx (type_name = 'idx:type:3', chain_status = 'running')
-> Select #12 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on h using queuert_chain_running_idx (type_name = 'idx:type:4', chain_status = 'running')
-> Select #14 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on h using queuert_chain_running_idx (type_name = 'idx:type:5', chain_status = 'running')
-> Select #16 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on h using queuert_chain_running_idx (type_name = 'idx:type:6', chain_status = 'running')
-> Select #18 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on h using queuert_chain_running_idx (type_name = 'idx:type:7', chain_status = 'running')
-> Select #20 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on h using queuert_chain_running_idx (type_name = 'idx:type:8', chain_status = 'running')
-> Select #22 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on h using queuert_chain_running_idx (type_name = 'idx:type:9', chain_status = 'running')
-> Select #24 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on h using queuert_chain_running_idx (type_name = 'idx:type:10', chain_status = 'running')
-> Select #26 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on h using queuert_chain_running_idx (type_name = 'idx:type:11', chain_status = 'running')
-> Select #28 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on h using queuert_chain_running_idx (type_name = 'idx:type:12', chain_status = 'running')
-> Select #30 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on h using queuert_chain_running_idx (type_name = 'idx:type:13', chain_status = 'running')
-> Select #32 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on h using queuert_chain_running_idx (type_name = 'idx:type:14', chain_status = 'running')
-> Select #34 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on h using queuert_chain_running_idx (type_name = 'idx:type:15', chain_status = 'running')
-> Select #36 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on h using queuert_chain_running_idx (type_name = 'idx:type:16', chain_status = 'running')
-> Select #38 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on h using queuert_chain_running_idx (type_name = 'idx:type:17', chain_status = 'running')
-> Select #40 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on h using queuert_chain_running_idx (type_name = 'idx:type:18', chain_status = 'running')
-> Select #42 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on h using queuert_chain_running_idx (type_name = 'idx:type:19', chain_status = 'running')
-> Select #44 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on h using queuert_chain_running_idx (type_name = 'idx:type:20', chain_status = 'running')
-> Select #46 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on h using queuert_chain_running_idx (type_name = 'idx:type:21', chain_status = 'running')
-> Select #48 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on h using queuert_chain_running_idx (type_name = 'idx:type:22', chain_status = 'running')
-> Select #50 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on h using queuert_chain_running_idx (type_name = 'idx:type:23', chain_status = 'running')
-> Select #52 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on h using queuert_chain_running_idx (type_name = 'idx:type:24', chain_status = 'running')
-> Select #54 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on h using queuert_chain_running_idx (type_name = 'idx:type:25', chain_status = 'running')
-> Select #56 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on h using queuert_chain_running_idx (type_name = 'idx:type:26', chain_status = 'running')
-> Select #58 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on h using queuert_chain_running_idx (type_name = 'idx:type:27', chain_status = 'running')
-> Select #60 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on h using queuert_chain_running_idx (type_name = 'idx:type:28', chain_status = 'running')
-> Select #62 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on h using queuert_chain_running_idx (type_name = 'idx:type:29', chain_status = 'running')
-> Select #64 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on h using queuert_chain_running_idx (type_name = 'idx:type:30', chain_status = 'running')
-> Select #66 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on h using queuert_chain_running_idx (type_name = 'idx:type:31', chain_status = 'running')
-> Select #68 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on h using queuert_chain_running_idx (type_name = 'idx:type:32', chain_status = 'running')
-> Select #70 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on h using queuert_chain_running_idx (type_name = 'idx:type:33', chain_status = 'running')
-> Select #72 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on h using queuert_chain_running_idx (type_name = 'idx:type:34', chain_status = 'running')
-> Select #74 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on h using queuert_chain_running_idx (type_name = 'idx:type:35', chain_status = 'running')
-> Select #76 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on h using queuert_chain_running_idx (type_name = 'idx:type:36', chain_status = 'running')
-> Select #78 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on h using queuert_chain_running_idx (type_name = 'idx:type:37', chain_status = 'running')
-> Select #80 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on h using queuert_chain_running_idx (type_name = 'idx:type:38', chain_status = 'running')
-> Select #82 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on h using queuert_chain_running_idx (type_name = 'idx:type:39', chain_status = 'running')
-> Select #84 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on h using queuert_chain_running_idx (type_name = 'idx:type:40', chain_status = 'running')
-> Select #86 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on h using queuert_chain_running_idx (type_name = 'idx:type:41', chain_status = 'running')
-> Select #88 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on h using queuert_chain_running_idx (type_name = 'idx:type:42', chain_status = 'running')
-> Select #90 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on h using queuert_chain_running_idx (type_name = 'idx:type:43', chain_status = 'running')
-> Select #92 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on h using queuert_chain_running_idx (type_name = 'idx:type:44', chain_status = 'running')
-> Select #94 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on h using queuert_chain_running_idx (type_name = 'idx:type:45', chain_status = 'running')
-> Select #96 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on h using queuert_chain_running_idx (type_name = 'idx:type:46', chain_status = 'running')
-> Select #98 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on h using queuert_chain_running_idx (type_name = 'idx:type:47', chain_status = 'running')
-> Select #100 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on h using queuert_chain_running_idx (type_name = 'idx:type:48', chain_status = 'running')
-> Select #102 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on h using queuert_chain_running_idx (type_name = 'idx:type:49', chain_status = 'running')
-> Select #104 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on h using queuert_chain_running_idx (type_name = 'idx:type:50', chain_status = 'running')
-> Select #106 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on h using queuert_chain_running_idx (type_name = 'idx:type:51', chain_status = 'running')
-> Select #108 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on h using queuert_chain_running_idx (type_name = 'idx:type:52', chain_status = 'running')
-> Select #110 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on h using queuert_chain_running_idx (type_name = 'idx:type:53', chain_status = 'running')
-> Select #112 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on h using queuert_chain_running_idx (type_name = 'idx:type:54', chain_status = 'running')
-> Select #114 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on h using queuert_chain_running_idx (type_name = 'idx:type:55', chain_status = 'running')
-> Select #116 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on h using queuert_chain_running_idx (type_name = 'idx:type:56', chain_status = 'running')
-> Select #118 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on h using queuert_chain_running_idx (type_name = 'idx:type:57', chain_status = 'running')
-> Select #120 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on h using queuert_chain_running_idx (type_name = 'idx:type:58', chain_status = 'running')
-> Select #122 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on h using queuert_chain_running_idx (type_name = 'idx:type:59', chain_status = 'running')
-> Select #124 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on h using queuert_chain_running_idx (type_name = 'idx:type:60', chain_status = 'running')
-> Select #126 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on h using queuert_chain_running_idx (type_name = 'idx:type:61', chain_status = 'running')
-> Select #128 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on h using queuert_chain_running_idx (type_name = 'idx:type:62', chain_status = 'running')
-> Select #130 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on h using queuert_chain_running_idx (type_name = 'idx:type:63', chain_status = 'running')
-> Select #132 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on h using queuert_chain_running_idx (type_name = 'idx:type:64', chain_status = 'running')
-> Select #134 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on h using queuert_chain_running_idx (type_name = 'idx:type:65', chain_status = 'running')
-> Select #136 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on h using queuert_chain_running_idx (type_name = 'idx:type:66', chain_status = 'running')
-> Select #138 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on h using queuert_chain_running_idx (type_name = 'idx:type:67', chain_status = 'running')
-> Select #140 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on h using queuert_chain_running_idx (type_name = 'idx:type:68', chain_status = 'running')
-> Select #142 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on h using queuert_chain_running_idx (type_name = 'idx:type:69', chain_status = 'running')
-> Select #144 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on h using queuert_chain_running_idx (type_name = 'idx:type:70', chain_status = 'running')
-> Select #146 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on h using queuert_chain_running_idx (type_name = 'idx:type:71', chain_status = 'running')
-> Select #148 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on h using queuert_chain_running_idx (type_name = 'idx:type:72', chain_status = 'running')
-> Select #150 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on h using queuert_chain_running_idx (type_name = 'idx:type:73', chain_status = 'running')
-> Select #152 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on h using queuert_chain_running_idx (type_name = 'idx:type:74', chain_status = 'running')
-> Select #154 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on h using queuert_chain_running_idx (type_name = 'idx:type:75', chain_status = 'running')
-> Select #156 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on h using queuert_chain_running_idx (type_name = 'idx:type:76', chain_status = 'running')
-> Select #158 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on h using queuert_chain_running_idx (type_name = 'idx:type:77', chain_status = 'running')
-> Select #160 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on h using queuert_chain_running_idx (type_name = 'idx:type:78', chain_status = 'running')
-> Select #162 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on h using queuert_chain_running_idx (type_name = 'idx:type:79', chain_status = 'running')
-> Select #164 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on h using queuert_chain_running_idx (type_name = 'idx:type:80', chain_status = 'running')
-> Select #166 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on h using queuert_chain_running_idx (type_name = 'idx:type:81', chain_status = 'running')
-> Select #168 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on h using queuert_chain_running_idx (type_name = 'idx:type:82', chain_status = 'running')
-> Select #170 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on h using queuert_chain_running_idx (type_name = 'idx:type:83', chain_status = 'running')
-> Select #172 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on h using queuert_chain_running_idx (type_name = 'idx:type:84', chain_status = 'running')
-> Select #174 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on h using queuert_chain_running_idx (type_name = 'idx:type:85', chain_status = 'running')
-> Select #176 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on h using queuert_chain_running_idx (type_name = 'idx:type:86', chain_status = 'running')
-> Select #178 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on h using queuert_chain_running_idx (type_name = 'idx:type:87', chain_status = 'running')
-> Select #180 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on h using queuert_chain_running_idx (type_name = 'idx:type:88', chain_status = 'running')
-> Select #182 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on h using queuert_chain_running_idx (type_name = 'idx:type:89', chain_status = 'running')
-> Select #184 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on h using queuert_chain_running_idx (type_name = 'idx:type:90', chain_status = 'running')
-> Select #186 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on h using queuert_chain_running_idx (type_name = 'idx:type:91', chain_status = 'running')
-> Select #188 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on h using queuert_chain_running_idx (type_name = 'idx:type:92', chain_status = 'running')
-> Select #190 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on h using queuert_chain_running_idx (type_name = 'idx:type:93', chain_status = 'running')
-> Select #192 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on h using queuert_chain_running_idx (type_name = 'idx:type:94', chain_status = 'running')
-> Select #194 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on h using queuert_chain_running_idx (type_name = 'idx:type:95', chain_status = 'running')
-> Select #196 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on h using queuert_chain_running_idx (type_name = 'idx:type:96', chain_status = 'running')
-> Select #198 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on h using queuert_chain_running_idx (type_name = 'idx:type:97', chain_status = 'running')
-> Select #200 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on h using queuert_chain_running_idx (type_name = 'idx:type:98', chain_status = 'running')
```

## countChains/overdueBatch100

1. `dynamic`

```
-> Rows fetched before execution
-> Select #2 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((h.chain_status = 'running') and (h.type_name = 'seed:retried') and (h.chain_due_since < TIMESTAMP'<timestamp>'))
                        -> Covering index range scan on h using queuert_chain_due_idx over (type_name = 'seed:retried' AND chain_status = 'running' AND NULL < chain_due_since < '<timestamp>')
-> Select #4 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((h.chain_status = 'running') and (h.type_name = 'seed:bg:0') and (h.chain_due_since < TIMESTAMP'<timestamp>'))
                        -> Covering index range scan on h using queuert_chain_due_idx over (type_name = 'seed:bg:0' AND chain_status = 'running' AND NULL < chain_due_since < '<timestamp>')
-> Select #6 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((h.chain_status = 'running') and (h.type_name = 'seed:bg:1') and (h.chain_due_since < TIMESTAMP'<timestamp>'))
                        -> Covering index range scan on h using queuert_chain_due_idx over (type_name = 'seed:bg:1' AND chain_status = 'running' AND NULL < chain_due_since < '<timestamp>')
-> Select #8 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((h.chain_status = 'running') and (h.type_name = 'seed:bg:2') and (h.chain_due_since < TIMESTAMP'<timestamp>'))
                        -> Covering index range scan on h using queuert_chain_due_idx over (type_name = 'seed:bg:2' AND chain_status = 'running' AND NULL < chain_due_since < '<timestamp>')
-> Select #10 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((h.chain_status = 'running') and (h.type_name = 'seed:bg:3') and (h.chain_due_since < TIMESTAMP'<timestamp>'))
                        -> Covering index range scan on h using queuert_chain_due_idx over (type_name = 'seed:bg:3' AND chain_status = 'running' AND NULL < chain_due_since < '<timestamp>')
-> Select #12 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((h.chain_status = 'running') and (h.type_name = 'seed:bg:4') and (h.chain_due_since < TIMESTAMP'<timestamp>'))
                        -> Covering index range scan on h using queuert_chain_due_idx over (type_name = 'seed:bg:4' AND chain_status = 'running' AND NULL < chain_due_since < '<timestamp>')
-> Select #14 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((h.chain_status = 'running') and (h.type_name = 'seed:bg:5') and (h.chain_due_since < TIMESTAMP'<timestamp>'))
                        -> Covering index range scan on h using queuert_chain_due_idx over (type_name = 'seed:bg:5' AND chain_status = 'running' AND NULL < chain_due_since < '<timestamp>')
-> Select #16 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((h.chain_status = 'running') and (h.type_name = 'seed:bg:6') and (h.chain_due_since < TIMESTAMP'<timestamp>'))
                        -> Covering index range scan on h using queuert_chain_due_idx over (type_name = 'seed:bg:6' AND chain_status = 'running' AND NULL < chain_due_since < '<timestamp>')
-> Select #18 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((h.chain_status = 'running') and (h.type_name = 'seed:bg:7') and (h.chain_due_since < TIMESTAMP'<timestamp>'))
                        -> Covering index range scan on h using queuert_chain_due_idx over (type_name = 'seed:bg:7' AND chain_status = 'running' AND NULL < chain_due_since < '<timestamp>')
-> Select #20 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((h.chain_status = 'running') and (h.type_name = 'seed:bg:8') and (h.chain_due_since < TIMESTAMP'<timestamp>'))
                        -> Covering index range scan on h using queuert_chain_due_idx over (type_name = 'seed:bg:8' AND chain_status = 'running' AND NULL < chain_due_since < '<timestamp>')
-> Select #22 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((h.chain_status = 'running') and (h.type_name = 'seed:bg:9') and (h.chain_due_since < TIMESTAMP'<timestamp>'))
                        -> Covering index range scan on h using queuert_chain_due_idx over (type_name = 'seed:bg:9' AND chain_status = 'running' AND NULL < chain_due_since < '<timestamp>')
-> Select #24 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((h.chain_status = 'running') and (h.type_name = 'seed:bg:10') and (h.chain_due_since < TIMESTAMP'<timestamp>'))
                        -> Covering index range scan on h using queuert_chain_due_idx over (type_name = 'seed:bg:10' AND chain_status = 'running' AND NULL < chain_due_since < '<timestamp>')
-> Select #26 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((h.chain_status = 'running') and (h.type_name = 'seed:bg:11') and (h.chain_due_since < TIMESTAMP'<timestamp>'))
                        -> Covering index range scan on h using queuert_chain_due_idx over (type_name = 'seed:bg:11' AND chain_status = 'running' AND NULL < chain_due_since < '<timestamp>')
-> Select #28 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((h.chain_status = 'running') and (h.type_name = 'seed:bg:12') and (h.chain_due_since < TIMESTAMP'<timestamp>'))
                        -> Covering index range scan on h using queuert_chain_due_idx over (type_name = 'seed:bg:12' AND chain_status = 'running' AND NULL < chain_due_since < '<timestamp>')
-> Select #30 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((h.chain_status = 'running') and (h.type_name = 'seed:bg:13') and (h.chain_due_since < TIMESTAMP'<timestamp>'))
                        -> Covering index range scan on h using queuert_chain_due_idx over (type_name = 'seed:bg:13' AND chain_status = 'running' AND NULL < chain_due_since < '<timestamp>')
-> Select #32 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((h.chain_status = 'running') and (h.type_name = 'seed:bg:14') and (h.chain_due_since < TIMESTAMP'<timestamp>'))
                        -> Covering index range scan on h using queuert_chain_due_idx over (type_name = 'seed:bg:14' AND chain_status = 'running' AND NULL < chain_due_since < '<timestamp>')
-> Select #34 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((h.chain_status = 'running') and (h.type_name = 'seed:bg:15') and (h.chain_due_since < TIMESTAMP'<timestamp>'))
                        -> Covering index range scan on h using queuert_chain_due_idx over (type_name = 'seed:bg:15' AND chain_status = 'running' AND NULL < chain_due_since < '<timestamp>')
-> Select #36 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((h.chain_status = 'running') and (h.type_name = 'seed:bg:16') and (h.chain_due_since < TIMESTAMP'<timestamp>'))
                        -> Covering index range scan on h using queuert_chain_due_idx over (type_name = 'seed:bg:16' AND chain_status = 'running' AND NULL < chain_due_since < '<timestamp>')
-> Select #38 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((h.chain_status = 'running') and (h.type_name = 'seed:bg:17') and (h.chain_due_since < TIMESTAMP'<timestamp>'))
                        -> Covering index range scan on h using queuert_chain_due_idx over (type_name = 'seed:bg:17' AND chain_status = 'running' AND NULL < chain_due_since < '<timestamp>')
-> Select #40 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((h.chain_status = 'running') and (h.type_name = 'seed:bg:18') and (h.chain_due_since < TIMESTAMP'<timestamp>'))
                        -> Covering index range scan on h using queuert_chain_due_idx over (type_name = 'seed:bg:18' AND chain_status = 'running' AND NULL < chain_due_since < '<timestamp>')
-> Select #42 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((h.chain_status = 'running') and (h.type_name = 'seed:bg:19') and (h.chain_due_since < TIMESTAMP'<timestamp>'))
                        -> Covering index range scan on h using queuert_chain_due_idx over (type_name = 'seed:bg:19' AND chain_status = 'running' AND NULL < chain_due_since < '<timestamp>')
-> Select #44 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((h.chain_status = 'running') and (h.type_name = 'idx:type:0') and (h.chain_due_since < TIMESTAMP'<timestamp>'))
                        -> Covering index range scan on h using queuert_chain_due_idx over (type_name = 'idx:type:0' AND chain_status = 'running' AND NULL < chain_due_since < '<timestamp>')
-> Select #46 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((h.chain_status = 'running') and (h.type_name = 'idx:type:1') and (h.chain_due_since < TIMESTAMP'<timestamp>'))
                        -> Covering index range scan on h using queuert_chain_due_idx over (type_name = 'idx:type:1' AND chain_status = 'running' AND NULL < chain_due_since < '<timestamp>')
-> Select #48 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((h.chain_status = 'running') and (h.type_name = 'idx:type:2') and (h.chain_due_since < TIMESTAMP'<timestamp>'))
                        -> Covering index range scan on h using queuert_chain_due_idx over (type_name = 'idx:type:2' AND chain_status = 'running' AND NULL < chain_due_since < '<timestamp>')
-> Select #50 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((h.chain_status = 'running') and (h.type_name = 'idx:type:3') and (h.chain_due_since < TIMESTAMP'<timestamp>'))
                        -> Covering index range scan on h using queuert_chain_due_idx over (type_name = 'idx:type:3' AND chain_status = 'running' AND NULL < chain_due_since < '<timestamp>')
-> Select #52 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((h.chain_status = 'running') and (h.type_name = 'idx:type:4') and (h.chain_due_since < TIMESTAMP'<timestamp>'))
                        -> Covering index range scan on h using queuert_chain_due_idx over (type_name = 'idx:type:4' AND chain_status = 'running' AND NULL < chain_due_since < '<timestamp>')
-> Select #54 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((h.chain_status = 'running') and (h.type_name = 'idx:type:5') and (h.chain_due_since < TIMESTAMP'<timestamp>'))
                        -> Covering index range scan on h using queuert_chain_due_idx over (type_name = 'idx:type:5' AND chain_status = 'running' AND NULL < chain_due_since < '<timestamp>')
-> Select #56 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((h.chain_status = 'running') and (h.type_name = 'idx:type:6') and (h.chain_due_since < TIMESTAMP'<timestamp>'))
                        -> Covering index range scan on h using queuert_chain_due_idx over (type_name = 'idx:type:6' AND chain_status = 'running' AND NULL < chain_due_since < '<timestamp>')
-> Select #58 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((h.chain_status = 'running') and (h.type_name = 'idx:type:7') and (h.chain_due_since < TIMESTAMP'<timestamp>'))
                        -> Covering index range scan on h using queuert_chain_due_idx over (type_name = 'idx:type:7' AND chain_status = 'running' AND NULL < chain_due_since < '<timestamp>')
-> Select #60 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((h.chain_status = 'running') and (h.type_name = 'idx:type:8') and (h.chain_due_since < TIMESTAMP'<timestamp>'))
                        -> Covering index range scan on h using queuert_chain_due_idx over (type_name = 'idx:type:8' AND chain_status = 'running' AND NULL < chain_due_since < '<timestamp>')
-> Select #62 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((h.chain_status = 'running') and (h.type_name = 'idx:type:9') and (h.chain_due_since < TIMESTAMP'<timestamp>'))
                        -> Covering index range scan on h using queuert_chain_due_idx over (type_name = 'idx:type:9' AND chain_status = 'running' AND NULL < chain_due_since < '<timestamp>')
-> Select #64 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((h.chain_status = 'running') and (h.type_name = 'idx:type:10') and (h.chain_due_since < TIMESTAMP'<timestamp>'))
                        -> Covering index range scan on h using queuert_chain_due_idx over (type_name = 'idx:type:10' AND chain_status = 'running' AND NULL < chain_due_since < '<timestamp>')
-> Select #66 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((h.chain_status = 'running') and (h.type_name = 'idx:type:11') and (h.chain_due_since < TIMESTAMP'<timestamp>'))
                        -> Covering index range scan on h using queuert_chain_due_idx over (type_name = 'idx:type:11' AND chain_status = 'running' AND NULL < chain_due_since < '<timestamp>')
-> Select #68 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((h.chain_status = 'running') and (h.type_name = 'idx:type:12') and (h.chain_due_since < TIMESTAMP'<timestamp>'))
                        -> Covering index range scan on h using queuert_chain_due_idx over (type_name = 'idx:type:12' AND chain_status = 'running' AND NULL < chain_due_since < '<timestamp>')
-> Select #70 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((h.chain_status = 'running') and (h.type_name = 'idx:type:13') and (h.chain_due_since < TIMESTAMP'<timestamp>'))
                        -> Covering index range scan on h using queuert_chain_due_idx over (type_name = 'idx:type:13' AND chain_status = 'running' AND NULL < chain_due_since < '<timestamp>')
-> Select #72 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((h.chain_status = 'running') and (h.type_name = 'idx:type:14') and (h.chain_due_since < TIMESTAMP'<timestamp>'))
                        -> Covering index range scan on h using queuert_chain_due_idx over (type_name = 'idx:type:14' AND chain_status = 'running' AND NULL < chain_due_since < '<timestamp>')
-> Select #74 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((h.chain_status = 'running') and (h.type_name = 'idx:type:15') and (h.chain_due_since < TIMESTAMP'<timestamp>'))
                        -> Covering index range scan on h using queuert_chain_due_idx over (type_name = 'idx:type:15' AND chain_status = 'running' AND NULL < chain_due_since < '<timestamp>')
-> Select #76 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((h.chain_status = 'running') and (h.type_name = 'idx:type:16') and (h.chain_due_since < TIMESTAMP'<timestamp>'))
                        -> Covering index range scan on h using queuert_chain_due_idx over (type_name = 'idx:type:16' AND chain_status = 'running' AND NULL < chain_due_since < '<timestamp>')
-> Select #78 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((h.chain_status = 'running') and (h.type_name = 'idx:type:17') and (h.chain_due_since < TIMESTAMP'<timestamp>'))
                        -> Covering index range scan on h using queuert_chain_due_idx over (type_name = 'idx:type:17' AND chain_status = 'running' AND NULL < chain_due_since < '<timestamp>')
-> Select #80 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((h.chain_status = 'running') and (h.type_name = 'idx:type:18') and (h.chain_due_since < TIMESTAMP'<timestamp>'))
                        -> Covering index range scan on h using queuert_chain_due_idx over (type_name = 'idx:type:18' AND chain_status = 'running' AND NULL < chain_due_since < '<timestamp>')
-> Select #82 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((h.chain_status = 'running') and (h.type_name = 'idx:type:19') and (h.chain_due_since < TIMESTAMP'<timestamp>'))
                        -> Covering index range scan on h using queuert_chain_due_idx over (type_name = 'idx:type:19' AND chain_status = 'running' AND NULL < chain_due_since < '<timestamp>')
-> Select #84 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((h.chain_status = 'running') and (h.type_name = 'idx:type:20') and (h.chain_due_since < TIMESTAMP'<timestamp>'))
                        -> Covering index range scan on h using queuert_chain_due_idx over (type_name = 'idx:type:20' AND chain_status = 'running' AND NULL < chain_due_since < '<timestamp>')
-> Select #86 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((h.chain_status = 'running') and (h.type_name = 'idx:type:21') and (h.chain_due_since < TIMESTAMP'<timestamp>'))
                        -> Covering index range scan on h using queuert_chain_due_idx over (type_name = 'idx:type:21' AND chain_status = 'running' AND NULL < chain_due_since < '<timestamp>')
-> Select #88 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((h.chain_status = 'running') and (h.type_name = 'idx:type:22') and (h.chain_due_since < TIMESTAMP'<timestamp>'))
                        -> Covering index range scan on h using queuert_chain_due_idx over (type_name = 'idx:type:22' AND chain_status = 'running' AND NULL < chain_due_since < '<timestamp>')
-> Select #90 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((h.chain_status = 'running') and (h.type_name = 'idx:type:23') and (h.chain_due_since < TIMESTAMP'<timestamp>'))
                        -> Covering index range scan on h using queuert_chain_due_idx over (type_name = 'idx:type:23' AND chain_status = 'running' AND NULL < chain_due_since < '<timestamp>')
-> Select #92 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((h.chain_status = 'running') and (h.type_name = 'idx:type:24') and (h.chain_due_since < TIMESTAMP'<timestamp>'))
                        -> Covering index range scan on h using queuert_chain_due_idx over (type_name = 'idx:type:24' AND chain_status = 'running' AND NULL < chain_due_since < '<timestamp>')
-> Select #94 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((h.chain_status = 'running') and (h.type_name = 'idx:type:25') and (h.chain_due_since < TIMESTAMP'<timestamp>'))
                        -> Covering index range scan on h using queuert_chain_due_idx over (type_name = 'idx:type:25' AND chain_status = 'running' AND NULL < chain_due_since < '<timestamp>')
-> Select #96 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((h.chain_status = 'running') and (h.type_name = 'idx:type:26') and (h.chain_due_since < TIMESTAMP'<timestamp>'))
                        -> Covering index range scan on h using queuert_chain_due_idx over (type_name = 'idx:type:26' AND chain_status = 'running' AND NULL < chain_due_since < '<timestamp>')
-> Select #98 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((h.chain_status = 'running') and (h.type_name = 'idx:type:27') and (h.chain_due_since < TIMESTAMP'<timestamp>'))
                        -> Covering index range scan on h using queuert_chain_due_idx over (type_name = 'idx:type:27' AND chain_status = 'running' AND NULL < chain_due_since < '<timestamp>')
-> Select #100 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((h.chain_status = 'running') and (h.type_name = 'idx:type:28') and (h.chain_due_since < TIMESTAMP'<timestamp>'))
                        -> Covering index range scan on h using queuert_chain_due_idx over (type_name = 'idx:type:28' AND chain_status = 'running' AND NULL < chain_due_since < '<timestamp>')
-> Select #102 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((h.chain_status = 'running') and (h.type_name = 'idx:type:29') and (h.chain_due_since < TIMESTAMP'<timestamp>'))
                        -> Covering index range scan on h using queuert_chain_due_idx over (type_name = 'idx:type:29' AND chain_status = 'running' AND NULL < chain_due_since < '<timestamp>')
-> Select #104 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((h.chain_status = 'running') and (h.type_name = 'idx:type:30') and (h.chain_due_since < TIMESTAMP'<timestamp>'))
                        -> Covering index range scan on h using queuert_chain_due_idx over (type_name = 'idx:type:30' AND chain_status = 'running' AND NULL < chain_due_since < '<timestamp>')
-> Select #106 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((h.chain_status = 'running') and (h.type_name = 'idx:type:31') and (h.chain_due_since < TIMESTAMP'<timestamp>'))
                        -> Covering index range scan on h using queuert_chain_due_idx over (type_name = 'idx:type:31' AND chain_status = 'running' AND NULL < chain_due_since < '<timestamp>')
-> Select #108 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((h.chain_status = 'running') and (h.type_name = 'idx:type:32') and (h.chain_due_since < TIMESTAMP'<timestamp>'))
                        -> Covering index range scan on h using queuert_chain_due_idx over (type_name = 'idx:type:32' AND chain_status = 'running' AND NULL < chain_due_since < '<timestamp>')
-> Select #110 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((h.chain_status = 'running') and (h.type_name = 'idx:type:33') and (h.chain_due_since < TIMESTAMP'<timestamp>'))
                        -> Covering index range scan on h using queuert_chain_due_idx over (type_name = 'idx:type:33' AND chain_status = 'running' AND NULL < chain_due_since < '<timestamp>')
-> Select #112 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((h.chain_status = 'running') and (h.type_name = 'idx:type:34') and (h.chain_due_since < TIMESTAMP'<timestamp>'))
                        -> Covering index range scan on h using queuert_chain_due_idx over (type_name = 'idx:type:34' AND chain_status = 'running' AND NULL < chain_due_since < '<timestamp>')
-> Select #114 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((h.chain_status = 'running') and (h.type_name = 'idx:type:35') and (h.chain_due_since < TIMESTAMP'<timestamp>'))
                        -> Covering index range scan on h using queuert_chain_due_idx over (type_name = 'idx:type:35' AND chain_status = 'running' AND NULL < chain_due_since < '<timestamp>')
-> Select #116 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((h.chain_status = 'running') and (h.type_name = 'idx:type:36') and (h.chain_due_since < TIMESTAMP'<timestamp>'))
                        -> Covering index range scan on h using queuert_chain_due_idx over (type_name = 'idx:type:36' AND chain_status = 'running' AND NULL < chain_due_since < '<timestamp>')
-> Select #118 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((h.chain_status = 'running') and (h.type_name = 'idx:type:37') and (h.chain_due_since < TIMESTAMP'<timestamp>'))
                        -> Covering index range scan on h using queuert_chain_due_idx over (type_name = 'idx:type:37' AND chain_status = 'running' AND NULL < chain_due_since < '<timestamp>')
-> Select #120 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((h.chain_status = 'running') and (h.type_name = 'idx:type:38') and (h.chain_due_since < TIMESTAMP'<timestamp>'))
                        -> Covering index range scan on h using queuert_chain_due_idx over (type_name = 'idx:type:38' AND chain_status = 'running' AND NULL < chain_due_since < '<timestamp>')
-> Select #122 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((h.chain_status = 'running') and (h.type_name = 'idx:type:39') and (h.chain_due_since < TIMESTAMP'<timestamp>'))
                        -> Covering index range scan on h using queuert_chain_due_idx over (type_name = 'idx:type:39' AND chain_status = 'running' AND NULL < chain_due_since < '<timestamp>')
-> Select #124 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((h.chain_status = 'running') and (h.type_name = 'idx:type:40') and (h.chain_due_since < TIMESTAMP'<timestamp>'))
                        -> Covering index range scan on h using queuert_chain_due_idx over (type_name = 'idx:type:40' AND chain_status = 'running' AND NULL < chain_due_since < '<timestamp>')
-> Select #126 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((h.chain_status = 'running') and (h.type_name = 'idx:type:41') and (h.chain_due_since < TIMESTAMP'<timestamp>'))
                        -> Covering index range scan on h using queuert_chain_due_idx over (type_name = 'idx:type:41' AND chain_status = 'running' AND NULL < chain_due_since < '<timestamp>')
-> Select #128 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((h.chain_status = 'running') and (h.type_name = 'idx:type:42') and (h.chain_due_since < TIMESTAMP'<timestamp>'))
                        -> Covering index range scan on h using queuert_chain_due_idx over (type_name = 'idx:type:42' AND chain_status = 'running' AND NULL < chain_due_since < '<timestamp>')
-> Select #130 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((h.chain_status = 'running') and (h.type_name = 'idx:type:43') and (h.chain_due_since < TIMESTAMP'<timestamp>'))
                        -> Covering index range scan on h using queuert_chain_due_idx over (type_name = 'idx:type:43' AND chain_status = 'running' AND NULL < chain_due_since < '<timestamp>')
-> Select #132 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((h.chain_status = 'running') and (h.type_name = 'idx:type:44') and (h.chain_due_since < TIMESTAMP'<timestamp>'))
                        -> Covering index range scan on h using queuert_chain_due_idx over (type_name = 'idx:type:44' AND chain_status = 'running' AND NULL < chain_due_since < '<timestamp>')
-> Select #134 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((h.chain_status = 'running') and (h.type_name = 'idx:type:45') and (h.chain_due_since < TIMESTAMP'<timestamp>'))
                        -> Covering index range scan on h using queuert_chain_due_idx over (type_name = 'idx:type:45' AND chain_status = 'running' AND NULL < chain_due_since < '<timestamp>')
-> Select #136 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((h.chain_status = 'running') and (h.type_name = 'idx:type:46') and (h.chain_due_since < TIMESTAMP'<timestamp>'))
                        -> Covering index range scan on h using queuert_chain_due_idx over (type_name = 'idx:type:46' AND chain_status = 'running' AND NULL < chain_due_since < '<timestamp>')
-> Select #138 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((h.chain_status = 'running') and (h.type_name = 'idx:type:47') and (h.chain_due_since < TIMESTAMP'<timestamp>'))
                        -> Covering index range scan on h using queuert_chain_due_idx over (type_name = 'idx:type:47' AND chain_status = 'running' AND NULL < chain_due_since < '<timestamp>')
-> Select #140 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((h.chain_status = 'running') and (h.type_name = 'idx:type:48') and (h.chain_due_since < TIMESTAMP'<timestamp>'))
                        -> Covering index range scan on h using queuert_chain_due_idx over (type_name = 'idx:type:48' AND chain_status = 'running' AND NULL < chain_due_since < '<timestamp>')
-> Select #142 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((h.chain_status = 'running') and (h.type_name = 'idx:type:49') and (h.chain_due_since < TIMESTAMP'<timestamp>'))
                        -> Covering index range scan on h using queuert_chain_due_idx over (type_name = 'idx:type:49' AND chain_status = 'running' AND NULL < chain_due_since < '<timestamp>')
-> Select #144 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((h.chain_status = 'running') and (h.type_name = 'idx:type:50') and (h.chain_due_since < TIMESTAMP'<timestamp>'))
                        -> Covering index range scan on h using queuert_chain_due_idx over (type_name = 'idx:type:50' AND chain_status = 'running' AND NULL < chain_due_since < '<timestamp>')
-> Select #146 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((h.chain_status = 'running') and (h.type_name = 'idx:type:51') and (h.chain_due_since < TIMESTAMP'<timestamp>'))
                        -> Covering index range scan on h using queuert_chain_due_idx over (type_name = 'idx:type:51' AND chain_status = 'running' AND NULL < chain_due_since < '<timestamp>')
-> Select #148 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((h.chain_status = 'running') and (h.type_name = 'idx:type:52') and (h.chain_due_since < TIMESTAMP'<timestamp>'))
                        -> Covering index range scan on h using queuert_chain_due_idx over (type_name = 'idx:type:52' AND chain_status = 'running' AND NULL < chain_due_since < '<timestamp>')
-> Select #150 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((h.chain_status = 'running') and (h.type_name = 'idx:type:53') and (h.chain_due_since < TIMESTAMP'<timestamp>'))
                        -> Covering index range scan on h using queuert_chain_due_idx over (type_name = 'idx:type:53' AND chain_status = 'running' AND NULL < chain_due_since < '<timestamp>')
-> Select #152 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((h.chain_status = 'running') and (h.type_name = 'idx:type:54') and (h.chain_due_since < TIMESTAMP'<timestamp>'))
                        -> Covering index range scan on h using queuert_chain_due_idx over (type_name = 'idx:type:54' AND chain_status = 'running' AND NULL < chain_due_since < '<timestamp>')
-> Select #154 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((h.chain_status = 'running') and (h.type_name = 'idx:type:55') and (h.chain_due_since < TIMESTAMP'<timestamp>'))
                        -> Covering index range scan on h using queuert_chain_due_idx over (type_name = 'idx:type:55' AND chain_status = 'running' AND NULL < chain_due_since < '<timestamp>')
-> Select #156 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((h.chain_status = 'running') and (h.type_name = 'idx:type:56') and (h.chain_due_since < TIMESTAMP'<timestamp>'))
                        -> Covering index range scan on h using queuert_chain_due_idx over (type_name = 'idx:type:56' AND chain_status = 'running' AND NULL < chain_due_since < '<timestamp>')
-> Select #158 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((h.chain_status = 'running') and (h.type_name = 'idx:type:57') and (h.chain_due_since < TIMESTAMP'<timestamp>'))
                        -> Covering index range scan on h using queuert_chain_due_idx over (type_name = 'idx:type:57' AND chain_status = 'running' AND NULL < chain_due_since < '<timestamp>')
-> Select #160 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((h.chain_status = 'running') and (h.type_name = 'idx:type:58') and (h.chain_due_since < TIMESTAMP'<timestamp>'))
                        -> Covering index range scan on h using queuert_chain_due_idx over (type_name = 'idx:type:58' AND chain_status = 'running' AND NULL < chain_due_since < '<timestamp>')
-> Select #162 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((h.chain_status = 'running') and (h.type_name = 'idx:type:59') and (h.chain_due_since < TIMESTAMP'<timestamp>'))
                        -> Covering index range scan on h using queuert_chain_due_idx over (type_name = 'idx:type:59' AND chain_status = 'running' AND NULL < chain_due_since < '<timestamp>')
-> Select #164 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((h.chain_status = 'running') and (h.type_name = 'idx:type:60') and (h.chain_due_since < TIMESTAMP'<timestamp>'))
                        -> Covering index range scan on h using queuert_chain_due_idx over (type_name = 'idx:type:60' AND chain_status = 'running' AND NULL < chain_due_since < '<timestamp>')
-> Select #166 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((h.chain_status = 'running') and (h.type_name = 'idx:type:61') and (h.chain_due_since < TIMESTAMP'<timestamp>'))
                        -> Covering index range scan on h using queuert_chain_due_idx over (type_name = 'idx:type:61' AND chain_status = 'running' AND NULL < chain_due_since < '<timestamp>')
-> Select #168 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((h.chain_status = 'running') and (h.type_name = 'idx:type:62') and (h.chain_due_since < TIMESTAMP'<timestamp>'))
                        -> Covering index range scan on h using queuert_chain_due_idx over (type_name = 'idx:type:62' AND chain_status = 'running' AND NULL < chain_due_since < '<timestamp>')
-> Select #170 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((h.chain_status = 'running') and (h.type_name = 'idx:type:63') and (h.chain_due_since < TIMESTAMP'<timestamp>'))
                        -> Covering index range scan on h using queuert_chain_due_idx over (type_name = 'idx:type:63' AND chain_status = 'running' AND NULL < chain_due_since < '<timestamp>')
-> Select #172 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((h.chain_status = 'running') and (h.type_name = 'idx:type:64') and (h.chain_due_since < TIMESTAMP'<timestamp>'))
                        -> Covering index range scan on h using queuert_chain_due_idx over (type_name = 'idx:type:64' AND chain_status = 'running' AND NULL < chain_due_since < '<timestamp>')
-> Select #174 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((h.chain_status = 'running') and (h.type_name = 'idx:type:65') and (h.chain_due_since < TIMESTAMP'<timestamp>'))
                        -> Covering index range scan on h using queuert_chain_due_idx over (type_name = 'idx:type:65' AND chain_status = 'running' AND NULL < chain_due_since < '<timestamp>')
-> Select #176 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((h.chain_status = 'running') and (h.type_name = 'idx:type:66') and (h.chain_due_since < TIMESTAMP'<timestamp>'))
                        -> Covering index range scan on h using queuert_chain_due_idx over (type_name = 'idx:type:66' AND chain_status = 'running' AND NULL < chain_due_since < '<timestamp>')
-> Select #178 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((h.chain_status = 'running') and (h.type_name = 'idx:type:67') and (h.chain_due_since < TIMESTAMP'<timestamp>'))
                        -> Covering index range scan on h using queuert_chain_due_idx over (type_name = 'idx:type:67' AND chain_status = 'running' AND NULL < chain_due_since < '<timestamp>')
-> Select #180 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((h.chain_status = 'running') and (h.type_name = 'idx:type:68') and (h.chain_due_since < TIMESTAMP'<timestamp>'))
                        -> Covering index range scan on h using queuert_chain_due_idx over (type_name = 'idx:type:68' AND chain_status = 'running' AND NULL < chain_due_since < '<timestamp>')
-> Select #182 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((h.chain_status = 'running') and (h.type_name = 'idx:type:69') and (h.chain_due_since < TIMESTAMP'<timestamp>'))
                        -> Covering index range scan on h using queuert_chain_due_idx over (type_name = 'idx:type:69' AND chain_status = 'running' AND NULL < chain_due_since < '<timestamp>')
-> Select #184 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((h.chain_status = 'running') and (h.type_name = 'idx:type:70') and (h.chain_due_since < TIMESTAMP'<timestamp>'))
                        -> Covering index range scan on h using queuert_chain_due_idx over (type_name = 'idx:type:70' AND chain_status = 'running' AND NULL < chain_due_since < '<timestamp>')
-> Select #186 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((h.chain_status = 'running') and (h.type_name = 'idx:type:71') and (h.chain_due_since < TIMESTAMP'<timestamp>'))
                        -> Covering index range scan on h using queuert_chain_due_idx over (type_name = 'idx:type:71' AND chain_status = 'running' AND NULL < chain_due_since < '<timestamp>')
-> Select #188 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((h.chain_status = 'running') and (h.type_name = 'idx:type:72') and (h.chain_due_since < TIMESTAMP'<timestamp>'))
                        -> Covering index range scan on h using queuert_chain_due_idx over (type_name = 'idx:type:72' AND chain_status = 'running' AND NULL < chain_due_since < '<timestamp>')
-> Select #190 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((h.chain_status = 'running') and (h.type_name = 'idx:type:73') and (h.chain_due_since < TIMESTAMP'<timestamp>'))
                        -> Covering index range scan on h using queuert_chain_due_idx over (type_name = 'idx:type:73' AND chain_status = 'running' AND NULL < chain_due_since < '<timestamp>')
-> Select #192 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((h.chain_status = 'running') and (h.type_name = 'idx:type:74') and (h.chain_due_since < TIMESTAMP'<timestamp>'))
                        -> Covering index range scan on h using queuert_chain_due_idx over (type_name = 'idx:type:74' AND chain_status = 'running' AND NULL < chain_due_since < '<timestamp>')
-> Select #194 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((h.chain_status = 'running') and (h.type_name = 'idx:type:75') and (h.chain_due_since < TIMESTAMP'<timestamp>'))
                        -> Covering index range scan on h using queuert_chain_due_idx over (type_name = 'idx:type:75' AND chain_status = 'running' AND NULL < chain_due_since < '<timestamp>')
-> Select #196 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((h.chain_status = 'running') and (h.type_name = 'idx:type:76') and (h.chain_due_since < TIMESTAMP'<timestamp>'))
                        -> Covering index range scan on h using queuert_chain_due_idx over (type_name = 'idx:type:76' AND chain_status = 'running' AND NULL < chain_due_since < '<timestamp>')
-> Select #198 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((h.chain_status = 'running') and (h.type_name = 'idx:type:77') and (h.chain_due_since < TIMESTAMP'<timestamp>'))
                        -> Covering index range scan on h using queuert_chain_due_idx over (type_name = 'idx:type:77' AND chain_status = 'running' AND NULL < chain_due_since < '<timestamp>')
-> Select #200 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((h.chain_status = 'running') and (h.type_name = 'idx:type:78') and (h.chain_due_since < TIMESTAMP'<timestamp>'))
                        -> Covering index range scan on h using queuert_chain_due_idx over (type_name = 'idx:type:78' AND chain_status = 'running' AND NULL < chain_due_since < '<timestamp>')
```

## countJobs/default

1. `dynamic`

```
-> Rows fetched before execution
-> Select #2 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_status_idx (type_name = 'seed:pending:order', status = 'blocked')
-> Select #4 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_status_idx (type_name = 'seed:pending:order', status = 'pending')
-> Select #6 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_status_idx (type_name = 'seed:pending:order', status = 'running')
-> Select #8 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_status_idx (type_name = 'seed:pending:order', status = 'completed')
-> Select #10 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_status_idx (type_name = 'seed:pending:payment', status = 'blocked')
-> Select #12 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_status_idx (type_name = 'seed:pending:payment', status = 'pending')
-> Select #14 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_status_idx (type_name = 'seed:pending:payment', status = 'running')
-> Select #16 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_status_idx (type_name = 'seed:pending:payment', status = 'completed')
-> Select #18 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_status_idx (type_name = 'seed:pending:notify', status = 'blocked')
-> Select #20 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_status_idx (type_name = 'seed:pending:notify', status = 'pending')
-> Select #22 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_status_idx (type_name = 'seed:pending:notify', status = 'running')
-> Select #24 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_status_idx (type_name = 'seed:pending:notify', status = 'completed')
-> Select #26 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_status_idx (type_name = 'seed:blocked:fanin:1', status = 'blocked')
-> Select #28 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_status_idx (type_name = 'seed:blocked:fanin:1', status = 'pending')
-> Select #30 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_status_idx (type_name = 'seed:blocked:fanin:1', status = 'running')
-> Select #32 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_status_idx (type_name = 'seed:blocked:fanin:1', status = 'completed')
```

## countJobs/failing

1. `dynamic`

```
-> Rows fetched before execution
-> Select #2 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((j.type_name = 'seed:pending:order') and (j.consecutive_failures >= 1))
                        -> Covering index range scan on j using queuert_job_failing_idx over (type_name = 'seed:pending:order' AND 1 <= consecutive_failures)
-> Select #4 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((j.type_name = 'seed:pending:payment') and (j.consecutive_failures >= 1))
                        -> Covering index range scan on j using queuert_job_failing_idx over (type_name = 'seed:pending:payment' AND 1 <= consecutive_failures)
-> Select #6 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((j.type_name = 'seed:pending:notify') and (j.consecutive_failures >= 1))
                        -> Covering index range scan on j using queuert_job_failing_idx over (type_name = 'seed:pending:notify' AND 1 <= consecutive_failures)
-> Select #8 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((j.type_name = 'seed:retried') and (j.consecutive_failures >= 1))
                        -> Covering index range scan on j using queuert_job_failing_idx over (type_name = 'seed:retried' AND 1 <= consecutive_failures)
```

## countJobs/due

1. `dynamic`

```
-> Rows fetched before execution
-> Select #2 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Union all materialize
                -> Limit table size: 10001 row(s)
                    -> Limit: 10001 row(s)
                        -> Filter: ((j.priority = 5) and (j.`status` = 'pending') and (j.type_name = 'seed:pending:order') and (j.status_ts < TIMESTAMP'<timestamp>'))
                            -> Covering index range scan on j using queuert_job_status_idx over (type_name = 'seed:pending:order' AND status = 'pending' AND priority = 5 AND NULL < status_ts < '<timestamp>')
                -> Limit table size: 10001 row(s)
                    -> Limit: 10001 row(s)
                        -> Filter: ((j.priority = 4) and (j.`status` = 'pending') and (j.type_name = 'seed:pending:order') and (j.status_ts < TIMESTAMP'<timestamp>'))
                            -> Covering index range scan on j using queuert_job_status_idx over (type_name = 'seed:pending:order' AND status = 'pending' AND priority = 4 AND NULL < status_ts < '<timestamp>')
                -> Limit table size: 10001 row(s)
                    -> Limit: 10001 row(s)
                        -> Filter: ((j.priority = 3) and (j.`status` = 'pending') and (j.type_name = 'seed:pending:order') and (j.status_ts < TIMESTAMP'<timestamp>'))
                            -> Covering index range scan on j using queuert_job_status_idx over (type_name = 'seed:pending:order' AND status = 'pending' AND priority = 3 AND NULL < status_ts < '<timestamp>')
                -> Limit table size: 10001 row(s)
                    -> Limit: 10001 row(s)
                        -> Filter: ((j.priority = 2) and (j.`status` = 'pending') and (j.type_name = 'seed:pending:order') and (j.status_ts < TIMESTAMP'<timestamp>'))
                            -> Covering index range scan on j using queuert_job_status_idx over (type_name = 'seed:pending:order' AND status = 'pending' AND priority = 2 AND NULL < status_ts < '<timestamp>')
                -> Limit table size: 10001 row(s)
                    -> Limit: 10001 row(s)
                        -> Filter: ((j.priority = 1) and (j.`status` = 'pending') and (j.type_name = 'seed:pending:order') and (j.status_ts < TIMESTAMP'<timestamp>'))
                            -> Covering index range scan on j using queuert_job_status_idx over (type_name = 'seed:pending:order' AND status = 'pending' AND priority = 1 AND NULL < status_ts < '<timestamp>')
                -> Limit table size: 10001 row(s)
                    -> Limit: 10001 row(s)
                        -> Filter: ((j.priority = 0) and (j.`status` = 'pending') and (j.type_name = 'seed:pending:order') and (j.status_ts < TIMESTAMP'<timestamp>'))
                            -> Covering index range scan on j using queuert_job_status_idx over (type_name = 'seed:pending:order' AND status = 'pending' AND priority = 0 AND NULL < status_ts < '<timestamp>')
                -> Limit table size: 10001 row(s)
                    -> Limit: 10001 row(s)
                        -> Filter: ((j.priority = <cache>(-(1))) and (j.`status` = 'pending') and (j.type_name = 'seed:pending:order') and (j.status_ts < TIMESTAMP'<timestamp>'))
                            -> Covering index range scan on j using queuert_job_status_idx over (type_name = 'seed:pending:order' AND status = 'pending' AND priority = -1 AND NULL < status_ts < '<timestamp>')
                -> Limit table size: 10001 row(s)
                    -> Limit: 10001 row(s)
                        -> Filter: ((j.priority = <cache>(-(2))) and (j.`status` = 'pending') and (j.type_name = 'seed:pending:order') and (j.status_ts < TIMESTAMP'<timestamp>'))
                            -> Covering index range scan on j using queuert_job_status_idx over (type_name = 'seed:pending:order' AND status = 'pending' AND priority = -2 AND NULL < status_ts < '<timestamp>')
                -> Limit table size: 10001 row(s)
                    -> Limit: 10001 row(s)
                        -> Filter: ((j.priority = <cache>(-(3))) and (j.`status` = 'pending') and (j.type_name = 'seed:pending:order') and (j.status_ts < TIMESTAMP'<timestamp>'))
                            -> Covering index range scan on j using queuert_job_status_idx over (type_name = 'seed:pending:order' AND status = 'pending' AND priority = -3 AND NULL < status_ts < '<timestamp>')
                -> Limit table size: 10001 row(s)
                    -> Limit: 10001 row(s)
                        -> Filter: ((j.priority = <cache>(-(4))) and (j.`status` = 'pending') and (j.type_name = 'seed:pending:order') and (j.status_ts < TIMESTAMP'<timestamp>'))
                            -> Covering index range scan on j using queuert_job_status_idx over (type_name = 'seed:pending:order' AND status = 'pending' AND priority = -4 AND NULL < status_ts < '<timestamp>')
                -> Limit table size: 10001 row(s)
                    -> Limit: 10001 row(s)
                        -> Filter: ((j.priority = <cache>(-(5))) and (j.`status` = 'pending') and (j.type_name = 'seed:pending:order') and (j.status_ts < TIMESTAMP'<timestamp>'))
                            -> Covering index range scan on j using queuert_job_status_idx over (type_name = 'seed:pending:order' AND status = 'pending' AND priority = -5 AND NULL < status_ts < '<timestamp>')
-> Select #15 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Union all materialize
                -> Limit table size: 10001 row(s)
                    -> Limit: 10001 row(s)
                        -> Filter: ((j.priority = 5) and (j.`status` = 'pending') and (j.type_name = 'seed:pending:payment') and (j.status_ts < TIMESTAMP'<timestamp>'))
                            -> Covering index range scan on j using queuert_job_status_idx over (type_name = 'seed:pending:payment' AND status = 'pending' AND priority = 5 AND NULL < status_ts < '<timestamp>')
                -> Limit table size: 10001 row(s)
                    -> Limit: 10001 row(s)
                        -> Filter: ((j.priority = 4) and (j.`status` = 'pending') and (j.type_name = 'seed:pending:payment') and (j.status_ts < TIMESTAMP'<timestamp>'))
                            -> Covering index range scan on j using queuert_job_status_idx over (type_name = 'seed:pending:payment' AND status = 'pending' AND priority = 4 AND NULL < status_ts < '<timestamp>')
                -> Limit table size: 10001 row(s)
                    -> Limit: 10001 row(s)
                        -> Filter: ((j.priority = 3) and (j.`status` = 'pending') and (j.type_name = 'seed:pending:payment') and (j.status_ts < TIMESTAMP'<timestamp>'))
                            -> Covering index range scan on j using queuert_job_status_idx over (type_name = 'seed:pending:payment' AND status = 'pending' AND priority = 3 AND NULL < status_ts < '<timestamp>')
                -> Limit table size: 10001 row(s)
                    -> Limit: 10001 row(s)
                        -> Filter: ((j.priority = 2) and (j.`status` = 'pending') and (j.type_name = 'seed:pending:payment') and (j.status_ts < TIMESTAMP'<timestamp>'))
                            -> Covering index range scan on j using queuert_job_status_idx over (type_name = 'seed:pending:payment' AND status = 'pending' AND priority = 2 AND NULL < status_ts < '<timestamp>')
                -> Limit table size: 10001 row(s)
                    -> Limit: 10001 row(s)
                        -> Filter: ((j.priority = 1) and (j.`status` = 'pending') and (j.type_name = 'seed:pending:payment') and (j.status_ts < TIMESTAMP'<timestamp>'))
                            -> Covering index range scan on j using queuert_job_status_idx over (type_name = 'seed:pending:payment' AND status = 'pending' AND priority = 1 AND NULL < status_ts < '<timestamp>')
                -> Limit table size: 10001 row(s)
                    -> Limit: 10001 row(s)
                        -> Filter: ((j.priority = 0) and (j.`status` = 'pending') and (j.type_name = 'seed:pending:payment') and (j.status_ts < TIMESTAMP'<timestamp>'))
                            -> Covering index range scan on j using queuert_job_status_idx over (type_name = 'seed:pending:payment' AND status = 'pending' AND priority = 0 AND NULL < status_ts < '<timestamp>')
                -> Limit table size: 10001 row(s)
                    -> Limit: 10001 row(s)
                        -> Filter: ((j.priority = <cache>(-(1))) and (j.`status` = 'pending') and (j.type_name = 'seed:pending:payment') and (j.status_ts < TIMESTAMP'<timestamp>'))
                            -> Covering index range scan on j using queuert_job_status_idx over (type_name = 'seed:pending:payment' AND status = 'pending' AND priority = -1 AND NULL < status_ts < '<timestamp>')
                -> Limit table size: 10001 row(s)
                    -> Limit: 10001 row(s)
                        -> Filter: ((j.priority = <cache>(-(2))) and (j.`status` = 'pending') and (j.type_name = 'seed:pending:payment') and (j.status_ts < TIMESTAMP'<timestamp>'))
                            -> Covering index range scan on j using queuert_job_status_idx over (type_name = 'seed:pending:payment' AND status = 'pending' AND priority = -2 AND NULL < status_ts < '<timestamp>')
                -> Limit table size: 10001 row(s)
                    -> Limit: 10001 row(s)
                        -> Filter: ((j.priority = <cache>(-(3))) and (j.`status` = 'pending') and (j.type_name = 'seed:pending:payment') and (j.status_ts < TIMESTAMP'<timestamp>'))
                            -> Covering index range scan on j using queuert_job_status_idx over (type_name = 'seed:pending:payment' AND status = 'pending' AND priority = -3 AND NULL < status_ts < '<timestamp>')
                -> Limit table size: 10001 row(s)
                    -> Limit: 10001 row(s)
                        -> Filter: ((j.priority = <cache>(-(4))) and (j.`status` = 'pending') and (j.type_name = 'seed:pending:payment') and (j.status_ts < TIMESTAMP'<timestamp>'))
                            -> Covering index range scan on j using queuert_job_status_idx over (type_name = 'seed:pending:payment' AND status = 'pending' AND priority = -4 AND NULL < status_ts < '<timestamp>')
                -> Limit table size: 10001 row(s)
                    -> Limit: 10001 row(s)
                        -> Filter: ((j.priority = <cache>(-(5))) and (j.`status` = 'pending') and (j.type_name = 'seed:pending:payment') and (j.status_ts < TIMESTAMP'<timestamp>'))
                            -> Covering index range scan on j using queuert_job_status_idx over (type_name = 'seed:pending:payment' AND status = 'pending' AND priority = -5 AND NULL < status_ts < '<timestamp>')
-> Select #28 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Union all materialize
                -> Limit table size: 10001 row(s)
                    -> Limit: 10001 row(s)
                        -> Filter: ((j.priority = 5) and (j.`status` = 'pending') and (j.type_name = 'seed:pending:notify') and (j.status_ts < TIMESTAMP'<timestamp>'))
                            -> Covering index range scan on j using queuert_job_status_idx over (type_name = 'seed:pending:notify' AND status = 'pending' AND priority = 5 AND NULL < status_ts < '<timestamp>')
                -> Limit table size: 10001 row(s)
                    -> Limit: 10001 row(s)
                        -> Filter: ((j.priority = 4) and (j.`status` = 'pending') and (j.type_name = 'seed:pending:notify') and (j.status_ts < TIMESTAMP'<timestamp>'))
                            -> Covering index range scan on j using queuert_job_status_idx over (type_name = 'seed:pending:notify' AND status = 'pending' AND priority = 4 AND NULL < status_ts < '<timestamp>')
                -> Limit table size: 10001 row(s)
                    -> Limit: 10001 row(s)
                        -> Filter: ((j.priority = 3) and (j.`status` = 'pending') and (j.type_name = 'seed:pending:notify') and (j.status_ts < TIMESTAMP'<timestamp>'))
                            -> Covering index range scan on j using queuert_job_status_idx over (type_name = 'seed:pending:notify' AND status = 'pending' AND priority = 3 AND NULL < status_ts < '<timestamp>')
                -> Limit table size: 10001 row(s)
                    -> Limit: 10001 row(s)
                        -> Filter: ((j.priority = 2) and (j.`status` = 'pending') and (j.type_name = 'seed:pending:notify') and (j.status_ts < TIMESTAMP'<timestamp>'))
                            -> Covering index range scan on j using queuert_job_status_idx over (type_name = 'seed:pending:notify' AND status = 'pending' AND priority = 2 AND NULL < status_ts < '<timestamp>')
                -> Limit table size: 10001 row(s)
                    -> Limit: 10001 row(s)
                        -> Filter: ((j.priority = 1) and (j.`status` = 'pending') and (j.type_name = 'seed:pending:notify') and (j.status_ts < TIMESTAMP'<timestamp>'))
                            -> Covering index range scan on j using queuert_job_status_idx over (type_name = 'seed:pending:notify' AND status = 'pending' AND priority = 1 AND NULL < status_ts < '<timestamp>')
                -> Limit table size: 10001 row(s)
                    -> Limit: 10001 row(s)
                        -> Filter: ((j.priority = 0) and (j.`status` = 'pending') and (j.type_name = 'seed:pending:notify') and (j.status_ts < TIMESTAMP'<timestamp>'))
                            -> Covering index range scan on j using queuert_job_status_idx over (type_name = 'seed:pending:notify' AND status = 'pending' AND priority = 0 AND NULL < status_ts < '<timestamp>')
                -> Limit table size: 10001 row(s)
                    -> Limit: 10001 row(s)
                        -> Filter: ((j.priority = <cache>(-(1))) and (j.`status` = 'pending') and (j.type_name = 'seed:pending:notify') and (j.status_ts < TIMESTAMP'<timestamp>'))
                            -> Covering index range scan on j using queuert_job_status_idx over (type_name = 'seed:pending:notify' AND status = 'pending' AND priority = -1 AND NULL < status_ts < '<timestamp>')
                -> Limit table size: 10001 row(s)
                    -> Limit: 10001 row(s)
                        -> Filter: ((j.priority = <cache>(-(2))) and (j.`status` = 'pending') and (j.type_name = 'seed:pending:notify') and (j.status_ts < TIMESTAMP'<timestamp>'))
                            -> Covering index range scan on j using queuert_job_status_idx over (type_name = 'seed:pending:notify' AND status = 'pending' AND priority = -2 AND NULL < status_ts < '<timestamp>')
                -> Limit table size: 10001 row(s)
                    -> Limit: 10001 row(s)
                        -> Filter: ((j.priority = <cache>(-(3))) and (j.`status` = 'pending') and (j.type_name = 'seed:pending:notify') and (j.status_ts < TIMESTAMP'<timestamp>'))
                            -> Covering index range scan on j using queuert_job_status_idx over (type_name = 'seed:pending:notify' AND status = 'pending' AND priority = -3 AND NULL < status_ts < '<timestamp>')
                -> Limit table size: 10001 row(s)
                    -> Limit: 10001 row(s)
                        -> Filter: ((j.priority = <cache>(-(4))) and (j.`status` = 'pending') and (j.type_name = 'seed:pending:notify') and (j.status_ts < TIMESTAMP'<timestamp>'))
                            -> Covering index range scan on j using queuert_job_status_idx over (type_name = 'seed:pending:notify' AND status = 'pending' AND priority = -4 AND NULL < status_ts < '<timestamp>')
                -> Limit table size: 10001 row(s)
                    -> Limit: 10001 row(s)
                        -> Filter: ((j.priority = <cache>(-(5))) and (j.`status` = 'pending') and (j.type_name = 'seed:pending:notify') and (j.status_ts < TIMESTAMP'<timestamp>'))
                            -> Covering index range scan on j using queuert_job_status_idx over (type_name = 'seed:pending:notify' AND status = 'pending' AND priority = -5 AND NULL < status_ts < '<timestamp>')
```

## countJobs/batch100

1. `dynamic`

```
-> Rows fetched before execution
-> Select #2 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_status_idx (type_name = 'seed:throwaway:pending', status = 'pending')
-> Select #4 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_status_idx (type_name = 'idx:type:0', status = 'pending')
-> Select #6 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_status_idx (type_name = 'idx:type:1', status = 'pending')
-> Select #8 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_status_idx (type_name = 'idx:type:2', status = 'pending')
-> Select #10 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_status_idx (type_name = 'idx:type:3', status = 'pending')
-> Select #12 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_status_idx (type_name = 'idx:type:4', status = 'pending')
-> Select #14 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_status_idx (type_name = 'idx:type:5', status = 'pending')
-> Select #16 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_status_idx (type_name = 'idx:type:6', status = 'pending')
-> Select #18 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_status_idx (type_name = 'idx:type:7', status = 'pending')
-> Select #20 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_status_idx (type_name = 'idx:type:8', status = 'pending')
-> Select #22 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_status_idx (type_name = 'idx:type:9', status = 'pending')
-> Select #24 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_status_idx (type_name = 'idx:type:10', status = 'pending')
-> Select #26 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_status_idx (type_name = 'idx:type:11', status = 'pending')
-> Select #28 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_status_idx (type_name = 'idx:type:12', status = 'pending')
-> Select #30 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_status_idx (type_name = 'idx:type:13', status = 'pending')
-> Select #32 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_status_idx (type_name = 'idx:type:14', status = 'pending')
-> Select #34 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_status_idx (type_name = 'idx:type:15', status = 'pending')
-> Select #36 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_status_idx (type_name = 'idx:type:16', status = 'pending')
-> Select #38 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_status_idx (type_name = 'idx:type:17', status = 'pending')
-> Select #40 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_status_idx (type_name = 'idx:type:18', status = 'pending')
-> Select #42 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_status_idx (type_name = 'idx:type:19', status = 'pending')
-> Select #44 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_status_idx (type_name = 'idx:type:20', status = 'pending')
-> Select #46 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_status_idx (type_name = 'idx:type:21', status = 'pending')
-> Select #48 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_status_idx (type_name = 'idx:type:22', status = 'pending')
-> Select #50 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_status_idx (type_name = 'idx:type:23', status = 'pending')
-> Select #52 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_status_idx (type_name = 'idx:type:24', status = 'pending')
-> Select #54 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_status_idx (type_name = 'idx:type:25', status = 'pending')
-> Select #56 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_status_idx (type_name = 'idx:type:26', status = 'pending')
-> Select #58 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_status_idx (type_name = 'idx:type:27', status = 'pending')
-> Select #60 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_status_idx (type_name = 'idx:type:28', status = 'pending')
-> Select #62 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_status_idx (type_name = 'idx:type:29', status = 'pending')
-> Select #64 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_status_idx (type_name = 'idx:type:30', status = 'pending')
-> Select #66 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_status_idx (type_name = 'idx:type:31', status = 'pending')
-> Select #68 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_status_idx (type_name = 'idx:type:32', status = 'pending')
-> Select #70 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_status_idx (type_name = 'idx:type:33', status = 'pending')
-> Select #72 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_status_idx (type_name = 'idx:type:34', status = 'pending')
-> Select #74 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_status_idx (type_name = 'idx:type:35', status = 'pending')
-> Select #76 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_status_idx (type_name = 'idx:type:36', status = 'pending')
-> Select #78 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_status_idx (type_name = 'idx:type:37', status = 'pending')
-> Select #80 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_status_idx (type_name = 'idx:type:38', status = 'pending')
-> Select #82 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_status_idx (type_name = 'idx:type:39', status = 'pending')
-> Select #84 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_status_idx (type_name = 'idx:type:40', status = 'pending')
-> Select #86 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_status_idx (type_name = 'idx:type:41', status = 'pending')
-> Select #88 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_status_idx (type_name = 'idx:type:42', status = 'pending')
-> Select #90 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_status_idx (type_name = 'idx:type:43', status = 'pending')
-> Select #92 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_status_idx (type_name = 'idx:type:44', status = 'pending')
-> Select #94 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_status_idx (type_name = 'idx:type:45', status = 'pending')
-> Select #96 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_status_idx (type_name = 'idx:type:46', status = 'pending')
-> Select #98 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_status_idx (type_name = 'idx:type:47', status = 'pending')
-> Select #100 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_status_idx (type_name = 'idx:type:48', status = 'pending')
-> Select #102 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_status_idx (type_name = 'idx:type:49', status = 'pending')
-> Select #104 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_status_idx (type_name = 'idx:type:50', status = 'pending')
-> Select #106 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_status_idx (type_name = 'idx:type:51', status = 'pending')
-> Select #108 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_status_idx (type_name = 'idx:type:52', status = 'pending')
-> Select #110 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_status_idx (type_name = 'idx:type:53', status = 'pending')
-> Select #112 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_status_idx (type_name = 'idx:type:54', status = 'pending')
-> Select #114 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_status_idx (type_name = 'idx:type:55', status = 'pending')
-> Select #116 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_status_idx (type_name = 'idx:type:56', status = 'pending')
-> Select #118 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_status_idx (type_name = 'idx:type:57', status = 'pending')
-> Select #120 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_status_idx (type_name = 'idx:type:58', status = 'pending')
-> Select #122 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_status_idx (type_name = 'idx:type:59', status = 'pending')
-> Select #124 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_status_idx (type_name = 'idx:type:60', status = 'pending')
-> Select #126 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_status_idx (type_name = 'idx:type:61', status = 'pending')
-> Select #128 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_status_idx (type_name = 'idx:type:62', status = 'pending')
-> Select #130 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_status_idx (type_name = 'idx:type:63', status = 'pending')
-> Select #132 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_status_idx (type_name = 'idx:type:64', status = 'pending')
-> Select #134 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_status_idx (type_name = 'idx:type:65', status = 'pending')
-> Select #136 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_status_idx (type_name = 'idx:type:66', status = 'pending')
-> Select #138 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_status_idx (type_name = 'idx:type:67', status = 'pending')
-> Select #140 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_status_idx (type_name = 'idx:type:68', status = 'pending')
-> Select #142 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_status_idx (type_name = 'idx:type:69', status = 'pending')
-> Select #144 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_status_idx (type_name = 'idx:type:70', status = 'pending')
-> Select #146 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_status_idx (type_name = 'idx:type:71', status = 'pending')
-> Select #148 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_status_idx (type_name = 'idx:type:72', status = 'pending')
-> Select #150 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_status_idx (type_name = 'idx:type:73', status = 'pending')
-> Select #152 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_status_idx (type_name = 'idx:type:74', status = 'pending')
-> Select #154 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_status_idx (type_name = 'idx:type:75', status = 'pending')
-> Select #156 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_status_idx (type_name = 'idx:type:76', status = 'pending')
-> Select #158 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_status_idx (type_name = 'idx:type:77', status = 'pending')
-> Select #160 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_status_idx (type_name = 'idx:type:78', status = 'pending')
-> Select #162 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_status_idx (type_name = 'idx:type:79', status = 'pending')
-> Select #164 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_status_idx (type_name = 'idx:type:80', status = 'pending')
-> Select #166 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_status_idx (type_name = 'idx:type:81', status = 'pending')
-> Select #168 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_status_idx (type_name = 'idx:type:82', status = 'pending')
-> Select #170 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_status_idx (type_name = 'idx:type:83', status = 'pending')
-> Select #172 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_status_idx (type_name = 'idx:type:84', status = 'pending')
-> Select #174 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_status_idx (type_name = 'idx:type:85', status = 'pending')
-> Select #176 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_status_idx (type_name = 'idx:type:86', status = 'pending')
-> Select #178 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_status_idx (type_name = 'idx:type:87', status = 'pending')
-> Select #180 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_status_idx (type_name = 'idx:type:88', status = 'pending')
-> Select #182 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_status_idx (type_name = 'idx:type:89', status = 'pending')
-> Select #184 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_status_idx (type_name = 'idx:type:90', status = 'pending')
-> Select #186 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_status_idx (type_name = 'idx:type:91', status = 'pending')
-> Select #188 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_status_idx (type_name = 'idx:type:92', status = 'pending')
-> Select #190 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_status_idx (type_name = 'idx:type:93', status = 'pending')
-> Select #192 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_status_idx (type_name = 'idx:type:94', status = 'pending')
-> Select #194 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_status_idx (type_name = 'idx:type:95', status = 'pending')
-> Select #196 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_status_idx (type_name = 'idx:type:96', status = 'pending')
-> Select #198 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_status_idx (type_name = 'idx:type:97', status = 'pending')
-> Select #200 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_status_idx (type_name = 'idx:type:98', status = 'pending')
```

## countJobs/failingBatch100

1. `dynamic`

```
-> Rows fetched before execution
-> Select #2 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((j.type_name = 'seed:retried') and (j.consecutive_failures >= 1))
                        -> Covering index range scan on j using queuert_job_failing_idx over (type_name = 'seed:retried' AND 1 <= consecutive_failures)
-> Select #4 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((j.type_name = 'seed:bg:0') and (j.consecutive_failures >= 2))
                        -> Covering index range scan on j using queuert_job_failing_idx over (type_name = 'seed:bg:0' AND 2 <= consecutive_failures)
-> Select #6 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((j.type_name = 'seed:bg:1') and (j.consecutive_failures >= 2))
                        -> Covering index range scan on j using queuert_job_failing_idx over (type_name = 'seed:bg:1' AND 2 <= consecutive_failures)
-> Select #8 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((j.type_name = 'seed:bg:2') and (j.consecutive_failures >= 2))
                        -> Covering index range scan on j using queuert_job_failing_idx over (type_name = 'seed:bg:2' AND 2 <= consecutive_failures)
-> Select #10 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((j.type_name = 'seed:bg:3') and (j.consecutive_failures >= 2))
                        -> Covering index range scan on j using queuert_job_failing_idx over (type_name = 'seed:bg:3' AND 2 <= consecutive_failures)
-> Select #12 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((j.type_name = 'seed:bg:4') and (j.consecutive_failures >= 2))
                        -> Covering index range scan on j using queuert_job_failing_idx over (type_name = 'seed:bg:4' AND 2 <= consecutive_failures)
-> Select #14 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((j.type_name = 'seed:bg:5') and (j.consecutive_failures >= 2))
                        -> Covering index range scan on j using queuert_job_failing_idx over (type_name = 'seed:bg:5' AND 2 <= consecutive_failures)
-> Select #16 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((j.type_name = 'seed:bg:6') and (j.consecutive_failures >= 2))
                        -> Covering index range scan on j using queuert_job_failing_idx over (type_name = 'seed:bg:6' AND 2 <= consecutive_failures)
-> Select #18 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((j.type_name = 'seed:bg:7') and (j.consecutive_failures >= 2))
                        -> Covering index range scan on j using queuert_job_failing_idx over (type_name = 'seed:bg:7' AND 2 <= consecutive_failures)
-> Select #20 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((j.type_name = 'seed:bg:8') and (j.consecutive_failures >= 2))
                        -> Covering index range scan on j using queuert_job_failing_idx over (type_name = 'seed:bg:8' AND 2 <= consecutive_failures)
-> Select #22 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((j.type_name = 'seed:bg:9') and (j.consecutive_failures >= 2))
                        -> Covering index range scan on j using queuert_job_failing_idx over (type_name = 'seed:bg:9' AND 2 <= consecutive_failures)
-> Select #24 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((j.type_name = 'seed:bg:10') and (j.consecutive_failures >= 2))
                        -> Covering index range scan on j using queuert_job_failing_idx over (type_name = 'seed:bg:10' AND 2 <= consecutive_failures)
-> Select #26 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((j.type_name = 'seed:bg:11') and (j.consecutive_failures >= 2))
                        -> Covering index range scan on j using queuert_job_failing_idx over (type_name = 'seed:bg:11' AND 2 <= consecutive_failures)
-> Select #28 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((j.type_name = 'seed:bg:12') and (j.consecutive_failures >= 2))
                        -> Covering index range scan on j using queuert_job_failing_idx over (type_name = 'seed:bg:12' AND 2 <= consecutive_failures)
-> Select #30 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((j.type_name = 'seed:bg:13') and (j.consecutive_failures >= 2))
                        -> Covering index range scan on j using queuert_job_failing_idx over (type_name = 'seed:bg:13' AND 2 <= consecutive_failures)
-> Select #32 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((j.type_name = 'seed:bg:14') and (j.consecutive_failures >= 2))
                        -> Covering index range scan on j using queuert_job_failing_idx over (type_name = 'seed:bg:14' AND 2 <= consecutive_failures)
-> Select #34 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((j.type_name = 'seed:bg:15') and (j.consecutive_failures >= 2))
                        -> Covering index range scan on j using queuert_job_failing_idx over (type_name = 'seed:bg:15' AND 2 <= consecutive_failures)
-> Select #36 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((j.type_name = 'seed:bg:16') and (j.consecutive_failures >= 2))
                        -> Covering index range scan on j using queuert_job_failing_idx over (type_name = 'seed:bg:16' AND 2 <= consecutive_failures)
-> Select #38 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((j.type_name = 'seed:bg:17') and (j.consecutive_failures >= 2))
                        -> Covering index range scan on j using queuert_job_failing_idx over (type_name = 'seed:bg:17' AND 2 <= consecutive_failures)
-> Select #40 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((j.type_name = 'seed:bg:18') and (j.consecutive_failures >= 2))
                        -> Covering index range scan on j using queuert_job_failing_idx over (type_name = 'seed:bg:18' AND 2 <= consecutive_failures)
-> Select #42 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((j.type_name = 'seed:bg:19') and (j.consecutive_failures >= 2))
                        -> Covering index range scan on j using queuert_job_failing_idx over (type_name = 'seed:bg:19' AND 2 <= consecutive_failures)
-> Select #44 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((j.type_name = 'idx:type:0') and (j.consecutive_failures >= 1))
                        -> Covering index range scan on j using queuert_job_failing_idx over (type_name = 'idx:type:0' AND 1 <= consecutive_failures)
-> Select #46 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((j.type_name = 'idx:type:1') and (j.consecutive_failures >= 1))
                        -> Covering index range scan on j using queuert_job_failing_idx over (type_name = 'idx:type:1' AND 1 <= consecutive_failures)
-> Select #48 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((j.type_name = 'idx:type:2') and (j.consecutive_failures >= 1))
                        -> Covering index range scan on j using queuert_job_failing_idx over (type_name = 'idx:type:2' AND 1 <= consecutive_failures)
-> Select #50 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((j.type_name = 'idx:type:3') and (j.consecutive_failures >= 1))
                        -> Covering index range scan on j using queuert_job_failing_idx over (type_name = 'idx:type:3' AND 1 <= consecutive_failures)
-> Select #52 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((j.type_name = 'idx:type:4') and (j.consecutive_failures >= 1))
                        -> Covering index range scan on j using queuert_job_failing_idx over (type_name = 'idx:type:4' AND 1 <= consecutive_failures)
-> Select #54 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((j.type_name = 'idx:type:5') and (j.consecutive_failures >= 1))
                        -> Covering index range scan on j using queuert_job_failing_idx over (type_name = 'idx:type:5' AND 1 <= consecutive_failures)
-> Select #56 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((j.type_name = 'idx:type:6') and (j.consecutive_failures >= 1))
                        -> Covering index range scan on j using queuert_job_failing_idx over (type_name = 'idx:type:6' AND 1 <= consecutive_failures)
-> Select #58 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((j.type_name = 'idx:type:7') and (j.consecutive_failures >= 1))
                        -> Covering index range scan on j using queuert_job_failing_idx over (type_name = 'idx:type:7' AND 1 <= consecutive_failures)
-> Select #60 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((j.type_name = 'idx:type:8') and (j.consecutive_failures >= 1))
                        -> Covering index range scan on j using queuert_job_failing_idx over (type_name = 'idx:type:8' AND 1 <= consecutive_failures)
-> Select #62 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((j.type_name = 'idx:type:9') and (j.consecutive_failures >= 1))
                        -> Covering index range scan on j using queuert_job_failing_idx over (type_name = 'idx:type:9' AND 1 <= consecutive_failures)
-> Select #64 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((j.type_name = 'idx:type:10') and (j.consecutive_failures >= 1))
                        -> Covering index range scan on j using queuert_job_failing_idx over (type_name = 'idx:type:10' AND 1 <= consecutive_failures)
-> Select #66 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((j.type_name = 'idx:type:11') and (j.consecutive_failures >= 1))
                        -> Covering index range scan on j using queuert_job_failing_idx over (type_name = 'idx:type:11' AND 1 <= consecutive_failures)
-> Select #68 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((j.type_name = 'idx:type:12') and (j.consecutive_failures >= 1))
                        -> Covering index range scan on j using queuert_job_failing_idx over (type_name = 'idx:type:12' AND 1 <= consecutive_failures)
-> Select #70 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((j.type_name = 'idx:type:13') and (j.consecutive_failures >= 1))
                        -> Covering index range scan on j using queuert_job_failing_idx over (type_name = 'idx:type:13' AND 1 <= consecutive_failures)
-> Select #72 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((j.type_name = 'idx:type:14') and (j.consecutive_failures >= 1))
                        -> Covering index range scan on j using queuert_job_failing_idx over (type_name = 'idx:type:14' AND 1 <= consecutive_failures)
-> Select #74 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((j.type_name = 'idx:type:15') and (j.consecutive_failures >= 1))
                        -> Covering index range scan on j using queuert_job_failing_idx over (type_name = 'idx:type:15' AND 1 <= consecutive_failures)
-> Select #76 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((j.type_name = 'idx:type:16') and (j.consecutive_failures >= 1))
                        -> Covering index range scan on j using queuert_job_failing_idx over (type_name = 'idx:type:16' AND 1 <= consecutive_failures)
-> Select #78 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((j.type_name = 'idx:type:17') and (j.consecutive_failures >= 1))
                        -> Covering index range scan on j using queuert_job_failing_idx over (type_name = 'idx:type:17' AND 1 <= consecutive_failures)
-> Select #80 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((j.type_name = 'idx:type:18') and (j.consecutive_failures >= 1))
                        -> Covering index range scan on j using queuert_job_failing_idx over (type_name = 'idx:type:18' AND 1 <= consecutive_failures)
-> Select #82 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((j.type_name = 'idx:type:19') and (j.consecutive_failures >= 1))
                        -> Covering index range scan on j using queuert_job_failing_idx over (type_name = 'idx:type:19' AND 1 <= consecutive_failures)
-> Select #84 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((j.type_name = 'idx:type:20') and (j.consecutive_failures >= 1))
                        -> Covering index range scan on j using queuert_job_failing_idx over (type_name = 'idx:type:20' AND 1 <= consecutive_failures)
-> Select #86 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((j.type_name = 'idx:type:21') and (j.consecutive_failures >= 1))
                        -> Covering index range scan on j using queuert_job_failing_idx over (type_name = 'idx:type:21' AND 1 <= consecutive_failures)
-> Select #88 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((j.type_name = 'idx:type:22') and (j.consecutive_failures >= 1))
                        -> Covering index range scan on j using queuert_job_failing_idx over (type_name = 'idx:type:22' AND 1 <= consecutive_failures)
-> Select #90 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((j.type_name = 'idx:type:23') and (j.consecutive_failures >= 1))
                        -> Covering index range scan on j using queuert_job_failing_idx over (type_name = 'idx:type:23' AND 1 <= consecutive_failures)
-> Select #92 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((j.type_name = 'idx:type:24') and (j.consecutive_failures >= 1))
                        -> Covering index range scan on j using queuert_job_failing_idx over (type_name = 'idx:type:24' AND 1 <= consecutive_failures)
-> Select #94 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((j.type_name = 'idx:type:25') and (j.consecutive_failures >= 1))
                        -> Covering index range scan on j using queuert_job_failing_idx over (type_name = 'idx:type:25' AND 1 <= consecutive_failures)
-> Select #96 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((j.type_name = 'idx:type:26') and (j.consecutive_failures >= 1))
                        -> Covering index range scan on j using queuert_job_failing_idx over (type_name = 'idx:type:26' AND 1 <= consecutive_failures)
-> Select #98 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((j.type_name = 'idx:type:27') and (j.consecutive_failures >= 1))
                        -> Covering index range scan on j using queuert_job_failing_idx over (type_name = 'idx:type:27' AND 1 <= consecutive_failures)
-> Select #100 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((j.type_name = 'idx:type:28') and (j.consecutive_failures >= 1))
                        -> Covering index range scan on j using queuert_job_failing_idx over (type_name = 'idx:type:28' AND 1 <= consecutive_failures)
-> Select #102 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((j.type_name = 'idx:type:29') and (j.consecutive_failures >= 1))
                        -> Covering index range scan on j using queuert_job_failing_idx over (type_name = 'idx:type:29' AND 1 <= consecutive_failures)
-> Select #104 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((j.type_name = 'idx:type:30') and (j.consecutive_failures >= 1))
                        -> Covering index range scan on j using queuert_job_failing_idx over (type_name = 'idx:type:30' AND 1 <= consecutive_failures)
-> Select #106 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((j.type_name = 'idx:type:31') and (j.consecutive_failures >= 1))
                        -> Covering index range scan on j using queuert_job_failing_idx over (type_name = 'idx:type:31' AND 1 <= consecutive_failures)
-> Select #108 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((j.type_name = 'idx:type:32') and (j.consecutive_failures >= 1))
                        -> Covering index range scan on j using queuert_job_failing_idx over (type_name = 'idx:type:32' AND 1 <= consecutive_failures)
-> Select #110 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((j.type_name = 'idx:type:33') and (j.consecutive_failures >= 1))
                        -> Covering index range scan on j using queuert_job_failing_idx over (type_name = 'idx:type:33' AND 1 <= consecutive_failures)
-> Select #112 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((j.type_name = 'idx:type:34') and (j.consecutive_failures >= 1))
                        -> Covering index range scan on j using queuert_job_failing_idx over (type_name = 'idx:type:34' AND 1 <= consecutive_failures)
-> Select #114 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((j.type_name = 'idx:type:35') and (j.consecutive_failures >= 1))
                        -> Covering index range scan on j using queuert_job_failing_idx over (type_name = 'idx:type:35' AND 1 <= consecutive_failures)
-> Select #116 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((j.type_name = 'idx:type:36') and (j.consecutive_failures >= 1))
                        -> Covering index range scan on j using queuert_job_failing_idx over (type_name = 'idx:type:36' AND 1 <= consecutive_failures)
-> Select #118 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((j.type_name = 'idx:type:37') and (j.consecutive_failures >= 1))
                        -> Covering index range scan on j using queuert_job_failing_idx over (type_name = 'idx:type:37' AND 1 <= consecutive_failures)
-> Select #120 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((j.type_name = 'idx:type:38') and (j.consecutive_failures >= 1))
                        -> Covering index range scan on j using queuert_job_failing_idx over (type_name = 'idx:type:38' AND 1 <= consecutive_failures)
-> Select #122 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((j.type_name = 'idx:type:39') and (j.consecutive_failures >= 1))
                        -> Covering index range scan on j using queuert_job_failing_idx over (type_name = 'idx:type:39' AND 1 <= consecutive_failures)
-> Select #124 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((j.type_name = 'idx:type:40') and (j.consecutive_failures >= 1))
                        -> Covering index range scan on j using queuert_job_failing_idx over (type_name = 'idx:type:40' AND 1 <= consecutive_failures)
-> Select #126 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((j.type_name = 'idx:type:41') and (j.consecutive_failures >= 1))
                        -> Covering index range scan on j using queuert_job_failing_idx over (type_name = 'idx:type:41' AND 1 <= consecutive_failures)
-> Select #128 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((j.type_name = 'idx:type:42') and (j.consecutive_failures >= 1))
                        -> Covering index range scan on j using queuert_job_failing_idx over (type_name = 'idx:type:42' AND 1 <= consecutive_failures)
-> Select #130 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((j.type_name = 'idx:type:43') and (j.consecutive_failures >= 1))
                        -> Covering index range scan on j using queuert_job_failing_idx over (type_name = 'idx:type:43' AND 1 <= consecutive_failures)
-> Select #132 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((j.type_name = 'idx:type:44') and (j.consecutive_failures >= 1))
                        -> Covering index range scan on j using queuert_job_failing_idx over (type_name = 'idx:type:44' AND 1 <= consecutive_failures)
-> Select #134 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((j.type_name = 'idx:type:45') and (j.consecutive_failures >= 1))
                        -> Covering index range scan on j using queuert_job_failing_idx over (type_name = 'idx:type:45' AND 1 <= consecutive_failures)
-> Select #136 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((j.type_name = 'idx:type:46') and (j.consecutive_failures >= 1))
                        -> Covering index range scan on j using queuert_job_failing_idx over (type_name = 'idx:type:46' AND 1 <= consecutive_failures)
-> Select #138 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((j.type_name = 'idx:type:47') and (j.consecutive_failures >= 1))
                        -> Covering index range scan on j using queuert_job_failing_idx over (type_name = 'idx:type:47' AND 1 <= consecutive_failures)
-> Select #140 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((j.type_name = 'idx:type:48') and (j.consecutive_failures >= 1))
                        -> Covering index range scan on j using queuert_job_failing_idx over (type_name = 'idx:type:48' AND 1 <= consecutive_failures)
-> Select #142 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((j.type_name = 'idx:type:49') and (j.consecutive_failures >= 1))
                        -> Covering index range scan on j using queuert_job_failing_idx over (type_name = 'idx:type:49' AND 1 <= consecutive_failures)
-> Select #144 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((j.type_name = 'idx:type:50') and (j.consecutive_failures >= 1))
                        -> Covering index range scan on j using queuert_job_failing_idx over (type_name = 'idx:type:50' AND 1 <= consecutive_failures)
-> Select #146 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((j.type_name = 'idx:type:51') and (j.consecutive_failures >= 1))
                        -> Covering index range scan on j using queuert_job_failing_idx over (type_name = 'idx:type:51' AND 1 <= consecutive_failures)
-> Select #148 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((j.type_name = 'idx:type:52') and (j.consecutive_failures >= 1))
                        -> Covering index range scan on j using queuert_job_failing_idx over (type_name = 'idx:type:52' AND 1 <= consecutive_failures)
-> Select #150 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((j.type_name = 'idx:type:53') and (j.consecutive_failures >= 1))
                        -> Covering index range scan on j using queuert_job_failing_idx over (type_name = 'idx:type:53' AND 1 <= consecutive_failures)
-> Select #152 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((j.type_name = 'idx:type:54') and (j.consecutive_failures >= 1))
                        -> Covering index range scan on j using queuert_job_failing_idx over (type_name = 'idx:type:54' AND 1 <= consecutive_failures)
-> Select #154 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((j.type_name = 'idx:type:55') and (j.consecutive_failures >= 1))
                        -> Covering index range scan on j using queuert_job_failing_idx over (type_name = 'idx:type:55' AND 1 <= consecutive_failures)
-> Select #156 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((j.type_name = 'idx:type:56') and (j.consecutive_failures >= 1))
                        -> Covering index range scan on j using queuert_job_failing_idx over (type_name = 'idx:type:56' AND 1 <= consecutive_failures)
-> Select #158 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((j.type_name = 'idx:type:57') and (j.consecutive_failures >= 1))
                        -> Covering index range scan on j using queuert_job_failing_idx over (type_name = 'idx:type:57' AND 1 <= consecutive_failures)
-> Select #160 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((j.type_name = 'idx:type:58') and (j.consecutive_failures >= 1))
                        -> Covering index range scan on j using queuert_job_failing_idx over (type_name = 'idx:type:58' AND 1 <= consecutive_failures)
-> Select #162 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((j.type_name = 'idx:type:59') and (j.consecutive_failures >= 1))
                        -> Covering index range scan on j using queuert_job_failing_idx over (type_name = 'idx:type:59' AND 1 <= consecutive_failures)
-> Select #164 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((j.type_name = 'idx:type:60') and (j.consecutive_failures >= 1))
                        -> Covering index range scan on j using queuert_job_failing_idx over (type_name = 'idx:type:60' AND 1 <= consecutive_failures)
-> Select #166 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((j.type_name = 'idx:type:61') and (j.consecutive_failures >= 1))
                        -> Covering index range scan on j using queuert_job_failing_idx over (type_name = 'idx:type:61' AND 1 <= consecutive_failures)
-> Select #168 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((j.type_name = 'idx:type:62') and (j.consecutive_failures >= 1))
                        -> Covering index range scan on j using queuert_job_failing_idx over (type_name = 'idx:type:62' AND 1 <= consecutive_failures)
-> Select #170 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((j.type_name = 'idx:type:63') and (j.consecutive_failures >= 1))
                        -> Covering index range scan on j using queuert_job_failing_idx over (type_name = 'idx:type:63' AND 1 <= consecutive_failures)
-> Select #172 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((j.type_name = 'idx:type:64') and (j.consecutive_failures >= 1))
                        -> Covering index range scan on j using queuert_job_failing_idx over (type_name = 'idx:type:64' AND 1 <= consecutive_failures)
-> Select #174 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((j.type_name = 'idx:type:65') and (j.consecutive_failures >= 1))
                        -> Covering index range scan on j using queuert_job_failing_idx over (type_name = 'idx:type:65' AND 1 <= consecutive_failures)
-> Select #176 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((j.type_name = 'idx:type:66') and (j.consecutive_failures >= 1))
                        -> Covering index range scan on j using queuert_job_failing_idx over (type_name = 'idx:type:66' AND 1 <= consecutive_failures)
-> Select #178 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((j.type_name = 'idx:type:67') and (j.consecutive_failures >= 1))
                        -> Covering index range scan on j using queuert_job_failing_idx over (type_name = 'idx:type:67' AND 1 <= consecutive_failures)
-> Select #180 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((j.type_name = 'idx:type:68') and (j.consecutive_failures >= 1))
                        -> Covering index range scan on j using queuert_job_failing_idx over (type_name = 'idx:type:68' AND 1 <= consecutive_failures)
-> Select #182 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((j.type_name = 'idx:type:69') and (j.consecutive_failures >= 1))
                        -> Covering index range scan on j using queuert_job_failing_idx over (type_name = 'idx:type:69' AND 1 <= consecutive_failures)
-> Select #184 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((j.type_name = 'idx:type:70') and (j.consecutive_failures >= 1))
                        -> Covering index range scan on j using queuert_job_failing_idx over (type_name = 'idx:type:70' AND 1 <= consecutive_failures)
-> Select #186 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((j.type_name = 'idx:type:71') and (j.consecutive_failures >= 1))
                        -> Covering index range scan on j using queuert_job_failing_idx over (type_name = 'idx:type:71' AND 1 <= consecutive_failures)
-> Select #188 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((j.type_name = 'idx:type:72') and (j.consecutive_failures >= 1))
                        -> Covering index range scan on j using queuert_job_failing_idx over (type_name = 'idx:type:72' AND 1 <= consecutive_failures)
-> Select #190 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((j.type_name = 'idx:type:73') and (j.consecutive_failures >= 1))
                        -> Covering index range scan on j using queuert_job_failing_idx over (type_name = 'idx:type:73' AND 1 <= consecutive_failures)
-> Select #192 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((j.type_name = 'idx:type:74') and (j.consecutive_failures >= 1))
                        -> Covering index range scan on j using queuert_job_failing_idx over (type_name = 'idx:type:74' AND 1 <= consecutive_failures)
-> Select #194 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((j.type_name = 'idx:type:75') and (j.consecutive_failures >= 1))
                        -> Covering index range scan on j using queuert_job_failing_idx over (type_name = 'idx:type:75' AND 1 <= consecutive_failures)
-> Select #196 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((j.type_name = 'idx:type:76') and (j.consecutive_failures >= 1))
                        -> Covering index range scan on j using queuert_job_failing_idx over (type_name = 'idx:type:76' AND 1 <= consecutive_failures)
-> Select #198 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((j.type_name = 'idx:type:77') and (j.consecutive_failures >= 1))
                        -> Covering index range scan on j using queuert_job_failing_idx over (type_name = 'idx:type:77' AND 1 <= consecutive_failures)
-> Select #200 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: ((j.type_name = 'idx:type:78') and (j.consecutive_failures >= 1))
                        -> Covering index range scan on j using queuert_job_failing_idx over (type_name = 'idx:type:78' AND 1 <= consecutive_failures)
```

## countWorkers/default

1. `dynamic`

```
-> Rows fetched before execution
-> Select #2 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: (w.lease_until > <cache>(utc_timestamp(6)))
                        -> Table scan on w
-> Select #4 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Filter: (w.lease_until <= <cache>(utc_timestamp(6)))
                        -> Table scan on w
```

## countWorkers/typeName

1. `dynamic`

```
-> Rows fetched before execution
-> Select #2 (subquery in projection; run only once)
    -> Aggregate: json_objectagg(grouped.type_name,json_array(grouped.live,grouped.expired))
        -> Table scan on grouped
            -> Materialize
                -> Group aggregate: count(distinct tmp_field), count(distinct tmp_field)
                    -> Sort: wt.type_name
                        -> Stream results
                            -> Nested loop inner join
                                -> Table scan on w
                                -> Materialize table function
```

## countWorkers/batch100

1. `dynamic`

```
-> Rows fetched before execution
-> Select #2 (subquery in projection; run only once)
    -> Aggregate: json_objectagg(grouped.type_name,json_array(grouped.live,grouped.expired))
        -> Table scan on grouped
            -> Materialize
                -> Group aggregate: count(distinct tmp_field), count(distinct tmp_field)
                    -> Sort: wt.type_name
                        -> Stream results
                            -> Nested loop inner join
                                -> Table scan on w
                                -> Materialize table function
```

## countWorkerJobs/default

1. `dynamic`

```
-> Rows fetched before execution
-> Select #2 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_attempt_by_idx (attempt_by = '<uuid>', status = 'running')
-> Select #4 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_attempt_by_idx (attempt_by = '<uuid>', status = 'running')
-> Select #6 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_attempt_by_idx (attempt_by = '<uuid>', status = 'running')
-> Select #8 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_attempt_by_idx (attempt_by = '<uuid>', status = 'running')
```

## countWorkerJobs/batch100

1. `dynamic`

```
-> Rows fetched before execution
-> Select #2 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_attempt_by_idx (attempt_by = '<uuid>', status = 'running')
-> Select #4 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_attempt_by_idx (attempt_by = '<uuid>', status = 'running')
-> Select #6 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_attempt_by_idx (attempt_by = '<uuid>', status = 'running')
-> Select #8 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_attempt_by_idx (attempt_by = '<uuid>', status = 'running')
-> Select #10 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_attempt_by_idx (attempt_by = '<uuid>', status = 'running')
-> Select #12 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_attempt_by_idx (attempt_by = '<uuid>', status = 'running')
-> Select #14 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_attempt_by_idx (attempt_by = '<uuid>', status = 'running')
-> Select #16 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_attempt_by_idx (attempt_by = '<uuid>', status = 'running')
-> Select #18 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_attempt_by_idx (attempt_by = '<uuid>', status = 'running')
-> Select #20 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_attempt_by_idx (attempt_by = '<uuid>', status = 'running')
-> Select #22 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_attempt_by_idx (attempt_by = '<uuid>', status = 'running')
-> Select #24 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_attempt_by_idx (attempt_by = '<uuid>', status = 'running')
-> Select #26 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_attempt_by_idx (attempt_by = '<uuid>', status = 'running')
-> Select #28 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_attempt_by_idx (attempt_by = '<uuid>', status = 'running')
-> Select #30 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_attempt_by_idx (attempt_by = '<uuid>', status = 'running')
-> Select #32 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_attempt_by_idx (attempt_by = '<uuid>', status = 'running')
-> Select #34 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_attempt_by_idx (attempt_by = '<uuid>', status = 'running')
-> Select #36 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_attempt_by_idx (attempt_by = '<uuid>', status = 'running')
-> Select #38 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_attempt_by_idx (attempt_by = '<uuid>', status = 'running')
-> Select #40 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_attempt_by_idx (attempt_by = '<uuid>', status = 'running')
-> Select #42 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_attempt_by_idx (attempt_by = '<uuid>', status = 'running')
-> Select #44 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_attempt_by_idx (attempt_by = '<uuid>', status = 'running')
-> Select #46 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_attempt_by_idx (attempt_by = '<uuid>', status = 'running')
-> Select #48 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_attempt_by_idx (attempt_by = '<uuid>', status = 'running')
-> Select #50 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_attempt_by_idx (attempt_by = '<uuid>', status = 'running')
-> Select #52 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_attempt_by_idx (attempt_by = '<uuid>', status = 'running')
-> Select #54 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_attempt_by_idx (attempt_by = '<uuid>', status = 'running')
-> Select #56 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_attempt_by_idx (attempt_by = '<uuid>', status = 'running')
-> Select #58 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_attempt_by_idx (attempt_by = '<uuid>', status = 'running')
-> Select #60 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_attempt_by_idx (attempt_by = '<uuid>', status = 'running')
-> Select #62 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_attempt_by_idx (attempt_by = '<uuid>', status = 'running')
-> Select #64 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_attempt_by_idx (attempt_by = '<uuid>', status = 'running')
-> Select #66 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_attempt_by_idx (attempt_by = '<uuid>', status = 'running')
-> Select #68 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_attempt_by_idx (attempt_by = '<uuid>', status = 'running')
-> Select #70 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_attempt_by_idx (attempt_by = '<uuid>', status = 'running')
-> Select #72 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_attempt_by_idx (attempt_by = '<uuid>', status = 'running')
-> Select #74 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_attempt_by_idx (attempt_by = '<uuid>', status = 'running')
-> Select #76 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_attempt_by_idx (attempt_by = '<uuid>', status = 'running')
-> Select #78 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_attempt_by_idx (attempt_by = '<uuid>', status = 'running')
-> Select #80 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_attempt_by_idx (attempt_by = '<uuid>', status = 'running')
-> Select #82 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_attempt_by_idx (attempt_by = '<uuid>', status = 'running')
-> Select #84 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_attempt_by_idx (attempt_by = '<uuid>', status = 'running')
-> Select #86 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_attempt_by_idx (attempt_by = '<uuid>', status = 'running')
-> Select #88 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_attempt_by_idx (attempt_by = '<uuid>', status = 'running')
-> Select #90 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_attempt_by_idx (attempt_by = '<uuid>', status = 'running')
-> Select #92 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_attempt_by_idx (attempt_by = '<uuid>', status = 'running')
-> Select #94 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_attempt_by_idx (attempt_by = '<uuid>', status = 'running')
-> Select #96 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_attempt_by_idx (attempt_by = '<uuid>', status = 'running')
-> Select #98 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_attempt_by_idx (attempt_by = '<uuid>', status = 'running')
-> Select #100 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_attempt_by_idx (attempt_by = '<uuid>', status = 'running')
-> Select #102 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_attempt_by_idx (attempt_by = '<uuid>', status = 'running')
-> Select #104 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_attempt_by_idx (attempt_by = '<uuid>', status = 'running')
-> Select #106 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_attempt_by_idx (attempt_by = '<uuid>', status = 'running')
-> Select #108 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_attempt_by_idx (attempt_by = '<uuid>', status = 'running')
-> Select #110 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_attempt_by_idx (attempt_by = '<uuid>', status = 'running')
-> Select #112 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_attempt_by_idx (attempt_by = '<uuid>', status = 'running')
-> Select #114 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_attempt_by_idx (attempt_by = '<uuid>', status = 'running')
-> Select #116 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_attempt_by_idx (attempt_by = '<uuid>', status = 'running')
-> Select #118 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_attempt_by_idx (attempt_by = '<uuid>', status = 'running')
-> Select #120 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_attempt_by_idx (attempt_by = '<uuid>', status = 'running')
-> Select #122 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_attempt_by_idx (attempt_by = '<uuid>', status = 'running')
-> Select #124 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_attempt_by_idx (attempt_by = '<uuid>', status = 'running')
-> Select #126 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_attempt_by_idx (attempt_by = '<uuid>', status = 'running')
-> Select #128 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_attempt_by_idx (attempt_by = '<uuid>', status = 'running')
-> Select #130 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_attempt_by_idx (attempt_by = '<uuid>', status = 'running')
-> Select #132 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_attempt_by_idx (attempt_by = '<uuid>', status = 'running')
-> Select #134 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_attempt_by_idx (attempt_by = '<uuid>', status = 'running')
-> Select #136 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_attempt_by_idx (attempt_by = '<uuid>', status = 'running')
-> Select #138 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_attempt_by_idx (attempt_by = '<uuid>', status = 'running')
-> Select #140 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_attempt_by_idx (attempt_by = '<uuid>', status = 'running')
-> Select #142 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_attempt_by_idx (attempt_by = '<uuid>', status = 'running')
-> Select #144 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_attempt_by_idx (attempt_by = '<uuid>', status = 'running')
-> Select #146 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_attempt_by_idx (attempt_by = '<uuid>', status = 'running')
-> Select #148 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_attempt_by_idx (attempt_by = '<uuid>', status = 'running')
-> Select #150 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_attempt_by_idx (attempt_by = '<uuid>', status = 'running')
-> Select #152 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_attempt_by_idx (attempt_by = '<uuid>', status = 'running')
-> Select #154 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_attempt_by_idx (attempt_by = '<uuid>', status = 'running')
-> Select #156 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_attempt_by_idx (attempt_by = '<uuid>', status = 'running')
-> Select #158 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_attempt_by_idx (attempt_by = '<uuid>', status = 'running')
-> Select #160 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_attempt_by_idx (attempt_by = '<uuid>', status = 'running')
-> Select #162 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_attempt_by_idx (attempt_by = '<uuid>', status = 'running')
-> Select #164 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_attempt_by_idx (attempt_by = '<uuid>', status = 'running')
-> Select #166 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_attempt_by_idx (attempt_by = '<uuid>', status = 'running')
-> Select #168 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_attempt_by_idx (attempt_by = '<uuid>', status = 'running')
-> Select #170 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_attempt_by_idx (attempt_by = '<uuid>', status = 'running')
-> Select #172 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_attempt_by_idx (attempt_by = '<uuid>', status = 'running')
-> Select #174 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_attempt_by_idx (attempt_by = '<uuid>', status = 'running')
-> Select #176 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_attempt_by_idx (attempt_by = '<uuid>', status = 'running')
-> Select #178 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_attempt_by_idx (attempt_by = '<uuid>', status = 'running')
-> Select #180 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_attempt_by_idx (attempt_by = '<uuid>', status = 'running')
-> Select #182 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_attempt_by_idx (attempt_by = '<uuid>', status = 'running')
-> Select #184 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_attempt_by_idx (attempt_by = '<uuid>', status = 'running')
-> Select #186 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_attempt_by_idx (attempt_by = '<uuid>', status = 'running')
-> Select #188 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_attempt_by_idx (attempt_by = '<uuid>', status = 'running')
-> Select #190 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_attempt_by_idx (attempt_by = '<uuid>', status = 'running')
-> Select #192 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_attempt_by_idx (attempt_by = '<uuid>', status = 'running')
-> Select #194 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_attempt_by_idx (attempt_by = '<uuid>', status = 'running')
-> Select #196 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_attempt_by_idx (attempt_by = '<uuid>', status = 'running')
-> Select #198 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_attempt_by_idx (attempt_by = '<uuid>', status = 'running')
-> Select #200 (subquery in projection; run only once)
    -> Aggregate: count(0)
        -> Table scan on capped
            -> Materialize
                -> Limit: 10001 row(s)
                    -> Covering index lookup on j using queuert_job_attempt_by_idx (attempt_by = '<uuid>', status = 'running')
```

## listJobs/noStatus/default

1. `dynamic`

```
-> Limit: 21 row(s)
    -> Nested loop inner join
        -> Index range scan on j using queuert_job_idx over (type_name = 'seed:pending:order') (reverse), with index condition: (j.type_name = 'seed:pending:order')
        -> Single-row index lookup on h using PRIMARY (id = j.chain_id)
```

## listJobs/noStatus/fromTo

1. `dynamic`

```
-> Limit: 21 row(s)
    -> Nested loop inner join
        -> Index range scan on j using queuert_job_idx over (type_name = 'seed:pending:order' AND '<timestamp>' <= created_at < '<timestamp>') (reverse), with index condition: ((j.type_name = 'seed:pending:order') and (j.created_at >= TIMESTAMP'<timestamp>') and (j.created_at < TIMESTAMP'<timestamp>'))
        -> Single-row index lookup on h using PRIMARY (id = j.chain_id)
```

## listJobs/noStatus/cursor

1. `dynamic`

```
-> Limit: 3 row(s)
    -> Nested loop inner join
        -> Index range scan on j using queuert_job_idx over (type_name = 'seed:pending:order') (reverse), with index condition: (j.type_name = 'seed:pending:order')
        -> Single-row index lookup on h using PRIMARY (id = j.chain_id)
```

2. `dynamic`

```
-> Limit: 21 row(s)
    -> Nested loop inner join
        -> Index range scan on j using queuert_job_idx over (type_name = 'seed:pending:order' AND created_at < '<timestamp>') OR (type_name = 'seed:pending:order' AND created_at = '<timestamp>' AND id < '<uuid>') (reverse), with index condition: ((j.type_name = 'seed:pending:order') and ((j.created_at < TIMESTAMP'<timestamp>') or ((j.created_at = TIMESTAMP'<timestamp>') and (j.id < '<uuid>'))))
        -> Single-row index lookup on h using PRIMARY (id = j.chain_id)
```

## listJobs/pending/default

1. `dynamic`

```
-> Nested loop inner join
    -> Nested loop inner join
        -> Sort: d.status_ts DESC, d.id DESC
            -> Table scan on d
                -> Materialize
                    -> Limit: 21 row(s)
                        -> Sort: status_ts DESC, id DESC, limit input to 21 row(s) per chunk
                            -> Table scan on <union temporary>
                                -> Union all materialize
                                    -> Limit: 21 row(s)
                                        -> Covering index lookup on j using queuert_job_status_idx (type_name = 'seed:pending:order', status = 'pending', priority = 5) (reverse)
                                    -> Limit: 21 row(s)
                                        -> Covering index lookup on j using queuert_job_status_idx (type_name = 'seed:pending:order', status = 'pending', priority = 4) (reverse)
                                    -> Limit: 21 row(s)
                                        -> Covering index lookup on j using queuert_job_status_idx (type_name = 'seed:pending:order', status = 'pending', priority = 3) (reverse)
                                    -> Limit: 21 row(s)
                                        -> Covering index lookup on j using queuert_job_status_idx (type_name = 'seed:pending:order', status = 'pending', priority = 2) (reverse)
                                    -> Limit: 21 row(s)
                                        -> Covering index lookup on j using queuert_job_status_idx (type_name = 'seed:pending:order', status = 'pending', priority = 1) (reverse)
                                    -> Limit: 21 row(s)
                                        -> Covering index lookup on j using queuert_job_status_idx (type_name = 'seed:pending:order', status = 'pending', priority = 0) (reverse)
                                    -> Limit: 21 row(s)
                                        -> Covering index lookup on j using queuert_job_status_idx (type_name = 'seed:pending:order', status = 'pending', priority = -(1)) (reverse)
                                    -> Limit: 21 row(s)
                                        -> Covering index lookup on j using queuert_job_status_idx (type_name = 'seed:pending:order', status = 'pending', priority = -(2)) (reverse)
                                    -> Limit: 21 row(s)
                                        -> Covering index lookup on j using queuert_job_status_idx (type_name = 'seed:pending:order', status = 'pending', priority = -(3)) (reverse)
                                    -> Limit: 21 row(s)
                                        -> Covering index lookup on j using queuert_job_status_idx (type_name = 'seed:pending:order', status = 'pending', priority = -(4)) (reverse)
                                    -> Limit: 21 row(s)
                                        -> Covering index lookup on j using queuert_job_status_idx (type_name = 'seed:pending:order', status = 'pending', priority = -(5)) (reverse)
        -> Single-row index lookup on j using PRIMARY (id = d.id)
    -> Single-row index lookup on h using PRIMARY (id = j.chain_id)
```

## listJobs/pending/fromTo

1. `dynamic`

```
-> Nested loop inner join
    -> Nested loop inner join
        -> Sort: d.status_ts DESC, d.id DESC
            -> Table scan on d
                -> Materialize
                    -> Limit: 21 row(s)
                        -> Sort: status_ts DESC, id DESC, limit input to 21 row(s) per chunk
                            -> Table scan on <union temporary>
                                -> Union all materialize
                                    -> Limit: 21 row(s)
                                        -> Filter: ((j.priority = 5) and (j.`status` = 'pending') and (j.type_name = 'seed:pending:order') and (j.status_ts >= TIMESTAMP'<timestamp>') and (j.status_ts < TIMESTAMP'<timestamp>'))
                                            -> Covering index range scan on j using queuert_job_status_idx over (type_name = 'seed:pending:order' AND status = 'pending' AND priority = 5 AND '<timestamp>' <= status_ts < '<timestamp>') (reverse)
                                    -> Limit: 21 row(s)
                                        -> Filter: ((j.priority = 4) and (j.`status` = 'pending') and (j.type_name = 'seed:pending:order') and (j.status_ts >= TIMESTAMP'<timestamp>') and (j.status_ts < TIMESTAMP'<timestamp>'))
                                            -> Covering index range scan on j using queuert_job_status_idx over (type_name = 'seed:pending:order' AND status = 'pending' AND priority = 4 AND '<timestamp>' <= status_ts < '<timestamp>') (reverse)
                                    -> Limit: 21 row(s)
                                        -> Filter: ((j.priority = 3) and (j.`status` = 'pending') and (j.type_name = 'seed:pending:order') and (j.status_ts >= TIMESTAMP'<timestamp>') and (j.status_ts < TIMESTAMP'<timestamp>'))
                                            -> Covering index range scan on j using queuert_job_status_idx over (type_name = 'seed:pending:order' AND status = 'pending' AND priority = 3 AND '<timestamp>' <= status_ts < '<timestamp>') (reverse)
                                    -> Limit: 21 row(s)
                                        -> Filter: ((j.priority = 2) and (j.`status` = 'pending') and (j.type_name = 'seed:pending:order') and (j.status_ts >= TIMESTAMP'<timestamp>') and (j.status_ts < TIMESTAMP'<timestamp>'))
                                            -> Covering index range scan on j using queuert_job_status_idx over (type_name = 'seed:pending:order' AND status = 'pending' AND priority = 2 AND '<timestamp>' <= status_ts < '<timestamp>') (reverse)
                                    -> Limit: 21 row(s)
                                        -> Filter: ((j.priority = 1) and (j.`status` = 'pending') and (j.type_name = 'seed:pending:order') and (j.status_ts >= TIMESTAMP'<timestamp>') and (j.status_ts < TIMESTAMP'<timestamp>'))
                                            -> Covering index range scan on j using queuert_job_status_idx over (type_name = 'seed:pending:order' AND status = 'pending' AND priority = 1 AND '<timestamp>' <= status_ts < '<timestamp>') (reverse)
                                    -> Limit: 21 row(s)
                                        -> Filter: ((j.priority = 0) and (j.`status` = 'pending') and (j.type_name = 'seed:pending:order') and (j.status_ts >= TIMESTAMP'<timestamp>') and (j.status_ts < TIMESTAMP'<timestamp>'))
                                            -> Covering index range scan on j using queuert_job_status_idx over (type_name = 'seed:pending:order' AND status = 'pending' AND priority = 0 AND '<timestamp>' <= status_ts < '<timestamp>') (reverse)
                                    -> Limit: 21 row(s)
                                        -> Filter: ((j.priority = <cache>(-(1))) and (j.`status` = 'pending') and (j.type_name = 'seed:pending:order') and (j.status_ts >= TIMESTAMP'<timestamp>') and (j.status_ts < TIMESTAMP'<timestamp>'))
                                            -> Covering index range scan on j using queuert_job_status_idx over (type_name = 'seed:pending:order' AND status = 'pending' AND priority = -1 AND '<timestamp>' <= status_ts < '<timestamp>') (reverse)
                                    -> Limit: 21 row(s)
                                        -> Filter: ((j.priority = <cache>(-(2))) and (j.`status` = 'pending') and (j.type_name = 'seed:pending:order') and (j.status_ts >= TIMESTAMP'<timestamp>') and (j.status_ts < TIMESTAMP'<timestamp>'))
                                            -> Covering index range scan on j using queuert_job_status_idx over (type_name = 'seed:pending:order' AND status = 'pending' AND priority = -2 AND '<timestamp>' <= status_ts < '<timestamp>') (reverse)
                                    -> Limit: 21 row(s)
                                        -> Filter: ((j.priority = <cache>(-(3))) and (j.`status` = 'pending') and (j.type_name = 'seed:pending:order') and (j.status_ts >= TIMESTAMP'<timestamp>') and (j.status_ts < TIMESTAMP'<timestamp>'))
                                            -> Covering index range scan on j using queuert_job_status_idx over (type_name = 'seed:pending:order' AND status = 'pending' AND priority = -3 AND '<timestamp>' <= status_ts < '<timestamp>') (reverse)
                                    -> Limit: 21 row(s)
                                        -> Filter: ((j.priority = <cache>(-(4))) and (j.`status` = 'pending') and (j.type_name = 'seed:pending:order') and (j.status_ts >= TIMESTAMP'<timestamp>') and (j.status_ts < TIMESTAMP'<timestamp>'))
                                            -> Covering index range scan on j using queuert_job_status_idx over (type_name = 'seed:pending:order' AND status = 'pending' AND priority = -4 AND '<timestamp>' <= status_ts < '<timestamp>') (reverse)
                                    -> Limit: 21 row(s)
                                        -> Filter: ((j.priority = <cache>(-(5))) and (j.`status` = 'pending') and (j.type_name = 'seed:pending:order') and (j.status_ts >= TIMESTAMP'<timestamp>') and (j.status_ts < TIMESTAMP'<timestamp>'))
                                            -> Covering index range scan on j using queuert_job_status_idx over (type_name = 'seed:pending:order' AND status = 'pending' AND priority = -5 AND '<timestamp>' <= status_ts < '<timestamp>') (reverse)
        -> Single-row index lookup on j using PRIMARY (id = d.id)
    -> Single-row index lookup on h using PRIMARY (id = j.chain_id)
```

## listJobs/pending/orderByCreatedAt

1. `dynamic`

```
-> Limit: 21 row(s)
    -> Nested loop inner join
        -> Filter: (j.`status` = 'pending')
            -> Index range scan on j using queuert_job_idx over (type_name = 'seed:pending:order') (reverse), with index condition: (j.type_name = 'seed:pending:order')
        -> Single-row index lookup on h using PRIMARY (id = j.chain_id)
```

## listJobs/pending/cursor

1. `dynamic`

```
-> Nested loop inner join
    -> Nested loop inner join
        -> Sort: d.status_ts DESC, d.id DESC
            -> Table scan on d
                -> Materialize
                    -> Limit: 3 row(s)
                        -> Sort: status_ts DESC, id DESC, limit input to 3 row(s) per chunk
                            -> Table scan on <union temporary>
                                -> Union all materialize
                                    -> Limit: 3 row(s)
                                        -> Covering index lookup on j using queuert_job_status_idx (type_name = 'seed:pending:order', status = 'pending', priority = 5) (reverse)
                                    -> Limit: 3 row(s)
                                        -> Covering index lookup on j using queuert_job_status_idx (type_name = 'seed:pending:order', status = 'pending', priority = 4) (reverse)
                                    -> Limit: 3 row(s)
                                        -> Covering index lookup on j using queuert_job_status_idx (type_name = 'seed:pending:order', status = 'pending', priority = 3) (reverse)
                                    -> Limit: 3 row(s)
                                        -> Covering index lookup on j using queuert_job_status_idx (type_name = 'seed:pending:order', status = 'pending', priority = 2) (reverse)
                                    -> Limit: 3 row(s)
                                        -> Covering index lookup on j using queuert_job_status_idx (type_name = 'seed:pending:order', status = 'pending', priority = 1) (reverse)
                                    -> Limit: 3 row(s)
                                        -> Covering index lookup on j using queuert_job_status_idx (type_name = 'seed:pending:order', status = 'pending', priority = 0) (reverse)
                                    -> Limit: 3 row(s)
                                        -> Covering index lookup on j using queuert_job_status_idx (type_name = 'seed:pending:order', status = 'pending', priority = -(1)) (reverse)
                                    -> Limit: 3 row(s)
                                        -> Covering index lookup on j using queuert_job_status_idx (type_name = 'seed:pending:order', status = 'pending', priority = -(2)) (reverse)
                                    -> Limit: 3 row(s)
                                        -> Covering index lookup on j using queuert_job_status_idx (type_name = 'seed:pending:order', status = 'pending', priority = -(3)) (reverse)
                                    -> Limit: 3 row(s)
                                        -> Covering index lookup on j using queuert_job_status_idx (type_name = 'seed:pending:order', status = 'pending', priority = -(4)) (reverse)
                                    -> Limit: 3 row(s)
                                        -> Covering index lookup on j using queuert_job_status_idx (type_name = 'seed:pending:order', status = 'pending', priority = -(5)) (reverse)
        -> Single-row index lookup on j using PRIMARY (id = d.id)
    -> Single-row index lookup on h using PRIMARY (id = j.chain_id)
```

2. `dynamic`

```
-> Nested loop inner join
    -> Nested loop inner join
        -> Sort: d.status_ts DESC, d.id DESC
            -> Table scan on d
                -> Materialize
                    -> Limit: 21 row(s)
                        -> Sort: status_ts DESC, id DESC, limit input to 21 row(s) per chunk
                            -> Table scan on <union temporary>
                                -> Union all materialize
                                    -> Limit: 21 row(s)
                                        -> Filter: ((j.priority = 5) and (j.`status` = 'pending') and (j.type_name = 'seed:pending:order') and ((j.status_ts < TIMESTAMP'<timestamp>') or ((j.status_ts = TIMESTAMP'<timestamp>') and (j.id < '<uuid>'))))
                                            -> Covering index range scan on j using queuert_job_status_idx over (type_name = 'seed:pending:order' AND status = 'pending' AND priority = 5 AND NULL < status_ts < '<timestamp>') OR (type_name = 'seed:pending:order' AND status = 'pending' AND priority = 5 AND status_ts = '<timestamp>' AND id < '<uuid>') (reverse)
                                    -> Limit: 21 row(s)
                                        -> Filter: ((j.priority = 4) and (j.`status` = 'pending') and (j.type_name = 'seed:pending:order') and ((j.status_ts < TIMESTAMP'<timestamp>') or ((j.status_ts = TIMESTAMP'<timestamp>') and (j.id < '<uuid>'))))
                                            -> Covering index range scan on j using queuert_job_status_idx over (type_name = 'seed:pending:order' AND status = 'pending' AND priority = 4 AND NULL < status_ts < '<timestamp>') OR (type_name = 'seed:pending:order' AND status = 'pending' AND priority = 4 AND status_ts = '<timestamp>' AND id < '<uuid>') (reverse)
                                    -> Limit: 21 row(s)
                                        -> Filter: ((j.priority = 3) and (j.`status` = 'pending') and (j.type_name = 'seed:pending:order') and ((j.status_ts < TIMESTAMP'<timestamp>') or ((j.status_ts = TIMESTAMP'<timestamp>') and (j.id < '<uuid>'))))
                                            -> Covering index range scan on j using queuert_job_status_idx over (type_name = 'seed:pending:order' AND status = 'pending' AND priority = 3 AND NULL < status_ts < '<timestamp>') OR (type_name = 'seed:pending:order' AND status = 'pending' AND priority = 3 AND status_ts = '<timestamp>' AND id < '<uuid>') (reverse)
                                    -> Limit: 21 row(s)
                                        -> Filter: ((j.priority = 2) and (j.`status` = 'pending') and (j.type_name = 'seed:pending:order') and ((j.status_ts < TIMESTAMP'<timestamp>') or ((j.status_ts = TIMESTAMP'<timestamp>') and (j.id < '<uuid>'))))
                                            -> Covering index range scan on j using queuert_job_status_idx over (type_name = 'seed:pending:order' AND status = 'pending' AND priority = 2 AND NULL < status_ts < '<timestamp>') OR (type_name = 'seed:pending:order' AND status = 'pending' AND priority = 2 AND status_ts = '<timestamp>' AND id < '<uuid>') (reverse)
                                    -> Limit: 21 row(s)
                                        -> Filter: ((j.priority = 1) and (j.`status` = 'pending') and (j.type_name = 'seed:pending:order') and ((j.status_ts < TIMESTAMP'<timestamp>') or ((j.status_ts = TIMESTAMP'<timestamp>') and (j.id < '<uuid>'))))
                                            -> Covering index range scan on j using queuert_job_status_idx over (type_name = 'seed:pending:order' AND status = 'pending' AND priority = 1 AND NULL < status_ts < '<timestamp>') OR (type_name = 'seed:pending:order' AND status = 'pending' AND priority = 1 AND status_ts = '<timestamp>' AND id < '<uuid>') (reverse)
                                    -> Limit: 21 row(s)
                                        -> Filter: ((j.priority = 0) and (j.`status` = 'pending') and (j.type_name = 'seed:pending:order') and ((j.status_ts < TIMESTAMP'<timestamp>') or ((j.status_ts = TIMESTAMP'<timestamp>') and (j.id < '<uuid>'))))
                                            -> Covering index range scan on j using queuert_job_status_idx over (type_name = 'seed:pending:order' AND status = 'pending' AND priority = 0 AND NULL < status_ts < '<timestamp>') OR (type_name = 'seed:pending:order' AND status = 'pending' AND priority = 0 AND status_ts = '<timestamp>' AND id < '<uuid>') (reverse)
                                    -> Limit: 21 row(s)
                                        -> Filter: ((j.priority = <cache>(-(1))) and (j.`status` = 'pending') and (j.type_name = 'seed:pending:order') and ((j.status_ts < TIMESTAMP'<timestamp>') or ((j.status_ts = TIMESTAMP'<timestamp>') and (j.id < '<uuid>'))))
                                            -> Covering index range scan on j using queuert_job_status_idx over (type_name = 'seed:pending:order' AND status = 'pending' AND priority = -1 AND NULL < status_ts < '<timestamp>') OR (type_name = 'seed:pending:order' AND status = 'pending' AND priority = -1 AND status_ts = '<timestamp>' AND id < '<uuid>') (reverse)
                                    -> Limit: 21 row(s)
                                        -> Filter: ((j.priority = <cache>(-(2))) and (j.`status` = 'pending') and (j.type_name = 'seed:pending:order') and ((j.status_ts < TIMESTAMP'<timestamp>') or ((j.status_ts = TIMESTAMP'<timestamp>') and (j.id < '<uuid>'))))
                                            -> Covering index range scan on j using queuert_job_status_idx over (type_name = 'seed:pending:order' AND status = 'pending' AND priority = -2 AND NULL < status_ts < '<timestamp>') OR (type_name = 'seed:pending:order' AND status = 'pending' AND priority = -2 AND status_ts = '<timestamp>' AND id < '<uuid>') (reverse)
                                    -> Limit: 21 row(s)
                                        -> Filter: ((j.priority = <cache>(-(3))) and (j.`status` = 'pending') and (j.type_name = 'seed:pending:order') and ((j.status_ts < TIMESTAMP'<timestamp>') or ((j.status_ts = TIMESTAMP'<timestamp>') and (j.id < '<uuid>'))))
                                            -> Covering index range scan on j using queuert_job_status_idx over (type_name = 'seed:pending:order' AND status = 'pending' AND priority = -3 AND NULL < status_ts < '<timestamp>') OR (type_name = 'seed:pending:order' AND status = 'pending' AND priority = -3 AND status_ts = '<timestamp>' AND id < '<uuid>') (reverse)
                                    -> Limit: 21 row(s)
                                        -> Filter: ((j.priority = <cache>(-(4))) and (j.`status` = 'pending') and (j.type_name = 'seed:pending:order') and ((j.status_ts < TIMESTAMP'<timestamp>') or ((j.status_ts = TIMESTAMP'<timestamp>') and (j.id < '<uuid>'))))
                                            -> Covering index range scan on j using queuert_job_status_idx over (type_name = 'seed:pending:order' AND status = 'pending' AND priority = -4 AND NULL < status_ts < '<timestamp>') OR (type_name = 'seed:pending:order' AND status = 'pending' AND priority = -4 AND status_ts = '<timestamp>' AND id < '<uuid>') (reverse)
                                    -> Limit: 21 row(s)
                                        -> Filter: ((j.priority = <cache>(-(5))) and (j.`status` = 'pending') and (j.type_name = 'seed:pending:order') and ((j.status_ts < TIMESTAMP'<timestamp>') or ((j.status_ts = TIMESTAMP'<timestamp>') and (j.id < '<uuid>'))))
                                            -> Covering index range scan on j using queuert_job_status_idx over (type_name = 'seed:pending:order' AND status = 'pending' AND priority = -5 AND NULL < status_ts < '<timestamp>') OR (type_name = 'seed:pending:order' AND status = 'pending' AND priority = -5 AND status_ts = '<timestamp>' AND id < '<uuid>') (reverse)
        -> Single-row index lookup on j using PRIMARY (id = d.id)
    -> Single-row index lookup on h using PRIMARY (id = j.chain_id)
```

## listJobs/blocked/default

1. `dynamic`

```
-> Nested loop inner join
    -> Nested loop inner join
        -> Sort: d.status_ts DESC, d.id DESC
            -> Table scan on d
                -> Materialize
                    -> Limit: 21 row(s)
                        -> Sort: status_ts DESC, id DESC, limit input to 21 row(s) per chunk
                            -> Table scan on <union temporary>
                                -> Union all materialize
                                    -> Limit: 21 row(s)
                                        -> Covering index lookup on j using queuert_job_status_idx (type_name = 'seed:blocked:fanin:1', status = 'blocked', priority = 5) (reverse)
                                    -> Limit: 21 row(s)
                                        -> Covering index lookup on j using queuert_job_status_idx (type_name = 'seed:blocked:fanin:1', status = 'blocked', priority = 4) (reverse)
                                    -> Limit: 21 row(s)
                                        -> Covering index lookup on j using queuert_job_status_idx (type_name = 'seed:blocked:fanin:1', status = 'blocked', priority = 3) (reverse)
                                    -> Limit: 21 row(s)
                                        -> Covering index lookup on j using queuert_job_status_idx (type_name = 'seed:blocked:fanin:1', status = 'blocked', priority = 2) (reverse)
                                    -> Limit: 21 row(s)
                                        -> Covering index lookup on j using queuert_job_status_idx (type_name = 'seed:blocked:fanin:1', status = 'blocked', priority = 1) (reverse)
                                    -> Limit: 21 row(s)
                                        -> Covering index lookup on j using queuert_job_status_idx (type_name = 'seed:blocked:fanin:1', status = 'blocked', priority = 0) (reverse)
                                    -> Limit: 21 row(s)
                                        -> Covering index lookup on j using queuert_job_status_idx (type_name = 'seed:blocked:fanin:1', status = 'blocked', priority = -(1)) (reverse)
                                    -> Limit: 21 row(s)
                                        -> Covering index lookup on j using queuert_job_status_idx (type_name = 'seed:blocked:fanin:1', status = 'blocked', priority = -(2)) (reverse)
                                    -> Limit: 21 row(s)
                                        -> Covering index lookup on j using queuert_job_status_idx (type_name = 'seed:blocked:fanin:1', status = 'blocked', priority = -(3)) (reverse)
                                    -> Limit: 21 row(s)
                                        -> Covering index lookup on j using queuert_job_status_idx (type_name = 'seed:blocked:fanin:1', status = 'blocked', priority = -(4)) (reverse)
                                    -> Limit: 21 row(s)
                                        -> Covering index lookup on j using queuert_job_status_idx (type_name = 'seed:blocked:fanin:1', status = 'blocked', priority = -(5)) (reverse)
        -> Single-row index lookup on j using PRIMARY (id = d.id)
    -> Single-row index lookup on h using PRIMARY (id = j.chain_id)
```

## listJobs/blocked/fromTo

1. `dynamic`

```
-> Nested loop inner join
    -> Nested loop inner join
        -> Sort: d.status_ts DESC, d.id DESC
            -> Table scan on d
                -> Materialize
                    -> Limit: 21 row(s)
                        -> Sort: status_ts DESC, id DESC, limit input to 21 row(s) per chunk
                            -> Table scan on <union temporary>
                                -> Union all materialize
                                    -> Limit: 21 row(s)
                                        -> Filter: ((j.priority = 5) and (j.`status` = 'blocked') and (j.type_name = 'seed:blocked:fanin:1') and (j.status_ts >= TIMESTAMP'<timestamp>') and (j.status_ts < TIMESTAMP'<timestamp>'))
                                            -> Covering index range scan on j using queuert_job_status_idx over (type_name = 'seed:blocked:fanin:1' AND status = 'blocked' AND priority = 5 AND '<timestamp>' <= status_ts < '<timestamp>') (reverse)
                                    -> Limit: 21 row(s)
                                        -> Filter: ((j.priority = 4) and (j.`status` = 'blocked') and (j.type_name = 'seed:blocked:fanin:1') and (j.status_ts >= TIMESTAMP'<timestamp>') and (j.status_ts < TIMESTAMP'<timestamp>'))
                                            -> Covering index range scan on j using queuert_job_status_idx over (type_name = 'seed:blocked:fanin:1' AND status = 'blocked' AND priority = 4 AND '<timestamp>' <= status_ts < '<timestamp>') (reverse)
                                    -> Limit: 21 row(s)
                                        -> Filter: ((j.priority = 3) and (j.`status` = 'blocked') and (j.type_name = 'seed:blocked:fanin:1') and (j.status_ts >= TIMESTAMP'<timestamp>') and (j.status_ts < TIMESTAMP'<timestamp>'))
                                            -> Covering index range scan on j using queuert_job_status_idx over (type_name = 'seed:blocked:fanin:1' AND status = 'blocked' AND priority = 3 AND '<timestamp>' <= status_ts < '<timestamp>') (reverse)
                                    -> Limit: 21 row(s)
                                        -> Filter: ((j.priority = 2) and (j.`status` = 'blocked') and (j.type_name = 'seed:blocked:fanin:1') and (j.status_ts >= TIMESTAMP'<timestamp>') and (j.status_ts < TIMESTAMP'<timestamp>'))
                                            -> Covering index range scan on j using queuert_job_status_idx over (type_name = 'seed:blocked:fanin:1' AND status = 'blocked' AND priority = 2 AND '<timestamp>' <= status_ts < '<timestamp>') (reverse)
                                    -> Limit: 21 row(s)
                                        -> Filter: ((j.priority = 1) and (j.`status` = 'blocked') and (j.type_name = 'seed:blocked:fanin:1') and (j.status_ts >= TIMESTAMP'<timestamp>') and (j.status_ts < TIMESTAMP'<timestamp>'))
                                            -> Covering index range scan on j using queuert_job_status_idx over (type_name = 'seed:blocked:fanin:1' AND status = 'blocked' AND priority = 1 AND '<timestamp>' <= status_ts < '<timestamp>') (reverse)
                                    -> Limit: 21 row(s)
                                        -> Filter: ((j.priority = 0) and (j.`status` = 'blocked') and (j.type_name = 'seed:blocked:fanin:1') and (j.status_ts >= TIMESTAMP'<timestamp>') and (j.status_ts < TIMESTAMP'<timestamp>'))
                                            -> Covering index range scan on j using queuert_job_status_idx over (type_name = 'seed:blocked:fanin:1' AND status = 'blocked' AND priority = 0 AND '<timestamp>' <= status_ts < '<timestamp>') (reverse)
                                    -> Limit: 21 row(s)
                                        -> Filter: ((j.priority = <cache>(-(1))) and (j.`status` = 'blocked') and (j.type_name = 'seed:blocked:fanin:1') and (j.status_ts >= TIMESTAMP'<timestamp>') and (j.status_ts < TIMESTAMP'<timestamp>'))
                                            -> Covering index range scan on j using queuert_job_status_idx over (type_name = 'seed:blocked:fanin:1' AND status = 'blocked' AND priority = -1 AND '<timestamp>' <= status_ts < '<timestamp>') (reverse)
                                    -> Limit: 21 row(s)
                                        -> Filter: ((j.priority = <cache>(-(2))) and (j.`status` = 'blocked') and (j.type_name = 'seed:blocked:fanin:1') and (j.status_ts >= TIMESTAMP'<timestamp>') and (j.status_ts < TIMESTAMP'<timestamp>'))
                                            -> Covering index range scan on j using queuert_job_status_idx over (type_name = 'seed:blocked:fanin:1' AND status = 'blocked' AND priority = -2 AND '<timestamp>' <= status_ts < '<timestamp>') (reverse)
                                    -> Limit: 21 row(s)
                                        -> Filter: ((j.priority = <cache>(-(3))) and (j.`status` = 'blocked') and (j.type_name = 'seed:blocked:fanin:1') and (j.status_ts >= TIMESTAMP'<timestamp>') and (j.status_ts < TIMESTAMP'<timestamp>'))
                                            -> Covering index range scan on j using queuert_job_status_idx over (type_name = 'seed:blocked:fanin:1' AND status = 'blocked' AND priority = -3 AND '<timestamp>' <= status_ts < '<timestamp>') (reverse)
                                    -> Limit: 21 row(s)
                                        -> Filter: ((j.priority = <cache>(-(4))) and (j.`status` = 'blocked') and (j.type_name = 'seed:blocked:fanin:1') and (j.status_ts >= TIMESTAMP'<timestamp>') and (j.status_ts < TIMESTAMP'<timestamp>'))
                                            -> Covering index range scan on j using queuert_job_status_idx over (type_name = 'seed:blocked:fanin:1' AND status = 'blocked' AND priority = -4 AND '<timestamp>' <= status_ts < '<timestamp>') (reverse)
                                    -> Limit: 21 row(s)
                                        -> Filter: ((j.priority = <cache>(-(5))) and (j.`status` = 'blocked') and (j.type_name = 'seed:blocked:fanin:1') and (j.status_ts >= TIMESTAMP'<timestamp>') and (j.status_ts < TIMESTAMP'<timestamp>'))
                                            -> Covering index range scan on j using queuert_job_status_idx over (type_name = 'seed:blocked:fanin:1' AND status = 'blocked' AND priority = -5 AND '<timestamp>' <= status_ts < '<timestamp>') (reverse)
        -> Single-row index lookup on j using PRIMARY (id = d.id)
    -> Single-row index lookup on h using PRIMARY (id = j.chain_id)
```

## listJobs/blocked/orderByCreatedAt

1. `dynamic`

```
-> Limit: 21 row(s)
    -> Nested loop inner join
        -> Filter: (j.`status` = 'blocked')
            -> Index range scan on j using queuert_job_idx over (type_name = 'seed:blocked:fanin:1') (reverse), with index condition: (j.type_name = 'seed:blocked:fanin:1')
        -> Single-row index lookup on h using PRIMARY (id = j.chain_id)
```

## listJobs/blocked/cursor

1. `dynamic`

```
-> Nested loop inner join
    -> Nested loop inner join
        -> Sort: d.status_ts DESC, d.id DESC
            -> Table scan on d
                -> Materialize
                    -> Limit: 3 row(s)
                        -> Sort: status_ts DESC, id DESC, limit input to 3 row(s) per chunk
                            -> Table scan on <union temporary>
                                -> Union all materialize
                                    -> Limit: 3 row(s)
                                        -> Covering index lookup on j using queuert_job_status_idx (type_name = 'seed:blocked:fanin:1', status = 'blocked', priority = 5) (reverse)
                                    -> Limit: 3 row(s)
                                        -> Covering index lookup on j using queuert_job_status_idx (type_name = 'seed:blocked:fanin:1', status = 'blocked', priority = 4) (reverse)
                                    -> Limit: 3 row(s)
                                        -> Covering index lookup on j using queuert_job_status_idx (type_name = 'seed:blocked:fanin:1', status = 'blocked', priority = 3) (reverse)
                                    -> Limit: 3 row(s)
                                        -> Covering index lookup on j using queuert_job_status_idx (type_name = 'seed:blocked:fanin:1', status = 'blocked', priority = 2) (reverse)
                                    -> Limit: 3 row(s)
                                        -> Covering index lookup on j using queuert_job_status_idx (type_name = 'seed:blocked:fanin:1', status = 'blocked', priority = 1) (reverse)
                                    -> Limit: 3 row(s)
                                        -> Covering index lookup on j using queuert_job_status_idx (type_name = 'seed:blocked:fanin:1', status = 'blocked', priority = 0) (reverse)
                                    -> Limit: 3 row(s)
                                        -> Covering index lookup on j using queuert_job_status_idx (type_name = 'seed:blocked:fanin:1', status = 'blocked', priority = -(1)) (reverse)
                                    -> Limit: 3 row(s)
                                        -> Covering index lookup on j using queuert_job_status_idx (type_name = 'seed:blocked:fanin:1', status = 'blocked', priority = -(2)) (reverse)
                                    -> Limit: 3 row(s)
                                        -> Covering index lookup on j using queuert_job_status_idx (type_name = 'seed:blocked:fanin:1', status = 'blocked', priority = -(3)) (reverse)
                                    -> Limit: 3 row(s)
                                        -> Covering index lookup on j using queuert_job_status_idx (type_name = 'seed:blocked:fanin:1', status = 'blocked', priority = -(4)) (reverse)
                                    -> Limit: 3 row(s)
                                        -> Covering index lookup on j using queuert_job_status_idx (type_name = 'seed:blocked:fanin:1', status = 'blocked', priority = -(5)) (reverse)
        -> Single-row index lookup on j using PRIMARY (id = d.id)
    -> Single-row index lookup on h using PRIMARY (id = j.chain_id)
```

2. `dynamic`

```
-> Nested loop inner join
    -> Nested loop inner join
        -> Sort: d.status_ts DESC, d.id DESC
            -> Table scan on d
                -> Materialize
                    -> Limit: 21 row(s)
                        -> Sort: status_ts DESC, id DESC, limit input to 21 row(s) per chunk
                            -> Table scan on <union temporary>
                                -> Union all materialize
                                    -> Limit: 21 row(s)
                                        -> Filter: ((j.priority = 5) and (j.`status` = 'blocked') and (j.type_name = 'seed:blocked:fanin:1') and ((j.status_ts < TIMESTAMP'<timestamp>') or ((j.status_ts = TIMESTAMP'<timestamp>') and (j.id < '<uuid>'))))
                                            -> Covering index range scan on j using queuert_job_status_idx over (type_name = 'seed:blocked:fanin:1' AND status = 'blocked' AND priority = 5 AND NULL < status_ts < '<timestamp>') OR (type_name = 'seed:blocked:fanin:1' AND status = 'blocked' AND priority = 5 AND status_ts = '<timestamp>' AND id < '<uuid>') (reverse)
                                    -> Limit: 21 row(s)
                                        -> Filter: ((j.priority = 4) and (j.`status` = 'blocked') and (j.type_name = 'seed:blocked:fanin:1') and ((j.status_ts < TIMESTAMP'<timestamp>') or ((j.status_ts = TIMESTAMP'<timestamp>') and (j.id < '<uuid>'))))
                                            -> Covering index range scan on j using queuert_job_status_idx over (type_name = 'seed:blocked:fanin:1' AND status = 'blocked' AND priority = 4 AND NULL < status_ts < '<timestamp>') OR (type_name = 'seed:blocked:fanin:1' AND status = 'blocked' AND priority = 4 AND status_ts = '<timestamp>' AND id < '<uuid>') (reverse)
                                    -> Limit: 21 row(s)
                                        -> Filter: ((j.priority = 3) and (j.`status` = 'blocked') and (j.type_name = 'seed:blocked:fanin:1') and ((j.status_ts < TIMESTAMP'<timestamp>') or ((j.status_ts = TIMESTAMP'<timestamp>') and (j.id < '<uuid>'))))
                                            -> Covering index range scan on j using queuert_job_status_idx over (type_name = 'seed:blocked:fanin:1' AND status = 'blocked' AND priority = 3 AND NULL < status_ts < '<timestamp>') OR (type_name = 'seed:blocked:fanin:1' AND status = 'blocked' AND priority = 3 AND status_ts = '<timestamp>' AND id < '<uuid>') (reverse)
                                    -> Limit: 21 row(s)
                                        -> Filter: ((j.priority = 2) and (j.`status` = 'blocked') and (j.type_name = 'seed:blocked:fanin:1') and ((j.status_ts < TIMESTAMP'<timestamp>') or ((j.status_ts = TIMESTAMP'<timestamp>') and (j.id < '<uuid>'))))
                                            -> Covering index range scan on j using queuert_job_status_idx over (type_name = 'seed:blocked:fanin:1' AND status = 'blocked' AND priority = 2 AND NULL < status_ts < '<timestamp>') OR (type_name = 'seed:blocked:fanin:1' AND status = 'blocked' AND priority = 2 AND status_ts = '<timestamp>' AND id < '<uuid>') (reverse)
                                    -> Limit: 21 row(s)
                                        -> Filter: ((j.priority = 1) and (j.`status` = 'blocked') and (j.type_name = 'seed:blocked:fanin:1') and ((j.status_ts < TIMESTAMP'<timestamp>') or ((j.status_ts = TIMESTAMP'<timestamp>') and (j.id < '<uuid>'))))
                                            -> Covering index range scan on j using queuert_job_status_idx over (type_name = 'seed:blocked:fanin:1' AND status = 'blocked' AND priority = 1 AND NULL < status_ts < '<timestamp>') OR (type_name = 'seed:blocked:fanin:1' AND status = 'blocked' AND priority = 1 AND status_ts = '<timestamp>' AND id < '<uuid>') (reverse)
                                    -> Limit: 21 row(s)
                                        -> Filter: ((j.priority = 0) and (j.`status` = 'blocked') and (j.type_name = 'seed:blocked:fanin:1') and ((j.status_ts < TIMESTAMP'<timestamp>') or ((j.status_ts = TIMESTAMP'<timestamp>') and (j.id < '<uuid>'))))
                                            -> Covering index range scan on j using queuert_job_status_idx over (type_name = 'seed:blocked:fanin:1' AND status = 'blocked' AND priority = 0 AND NULL < status_ts < '<timestamp>') OR (type_name = 'seed:blocked:fanin:1' AND status = 'blocked' AND priority = 0 AND status_ts = '<timestamp>' AND id < '<uuid>') (reverse)
                                    -> Limit: 21 row(s)
                                        -> Filter: ((j.priority = <cache>(-(1))) and (j.`status` = 'blocked') and (j.type_name = 'seed:blocked:fanin:1') and ((j.status_ts < TIMESTAMP'<timestamp>') or ((j.status_ts = TIMESTAMP'<timestamp>') and (j.id < '<uuid>'))))
                                            -> Covering index range scan on j using queuert_job_status_idx over (type_name = 'seed:blocked:fanin:1' AND status = 'blocked' AND priority = -1 AND NULL < status_ts < '<timestamp>') OR (type_name = 'seed:blocked:fanin:1' AND status = 'blocked' AND priority = -1 AND status_ts = '<timestamp>' AND id < '<uuid>') (reverse)
                                    -> Limit: 21 row(s)
                                        -> Filter: ((j.priority = <cache>(-(2))) and (j.`status` = 'blocked') and (j.type_name = 'seed:blocked:fanin:1') and ((j.status_ts < TIMESTAMP'<timestamp>') or ((j.status_ts = TIMESTAMP'<timestamp>') and (j.id < '<uuid>'))))
                                            -> Covering index range scan on j using queuert_job_status_idx over (type_name = 'seed:blocked:fanin:1' AND status = 'blocked' AND priority = -2 AND NULL < status_ts < '<timestamp>') OR (type_name = 'seed:blocked:fanin:1' AND status = 'blocked' AND priority = -2 AND status_ts = '<timestamp>' AND id < '<uuid>') (reverse)
                                    -> Limit: 21 row(s)
                                        -> Filter: ((j.priority = <cache>(-(3))) and (j.`status` = 'blocked') and (j.type_name = 'seed:blocked:fanin:1') and ((j.status_ts < TIMESTAMP'<timestamp>') or ((j.status_ts = TIMESTAMP'<timestamp>') and (j.id < '<uuid>'))))
                                            -> Covering index range scan on j using queuert_job_status_idx over (type_name = 'seed:blocked:fanin:1' AND status = 'blocked' AND priority = -3 AND NULL < status_ts < '<timestamp>') OR (type_name = 'seed:blocked:fanin:1' AND status = 'blocked' AND priority = -3 AND status_ts = '<timestamp>' AND id < '<uuid>') (reverse)
                                    -> Limit: 21 row(s)
                                        -> Filter: ((j.priority = <cache>(-(4))) and (j.`status` = 'blocked') and (j.type_name = 'seed:blocked:fanin:1') and ((j.status_ts < TIMESTAMP'<timestamp>') or ((j.status_ts = TIMESTAMP'<timestamp>') and (j.id < '<uuid>'))))
                                            -> Covering index range scan on j using queuert_job_status_idx over (type_name = 'seed:blocked:fanin:1' AND status = 'blocked' AND priority = -4 AND NULL < status_ts < '<timestamp>') OR (type_name = 'seed:blocked:fanin:1' AND status = 'blocked' AND priority = -4 AND status_ts = '<timestamp>' AND id < '<uuid>') (reverse)
                                    -> Limit: 21 row(s)
                                        -> Filter: ((j.priority = <cache>(-(5))) and (j.`status` = 'blocked') and (j.type_name = 'seed:blocked:fanin:1') and ((j.status_ts < TIMESTAMP'<timestamp>') or ((j.status_ts = TIMESTAMP'<timestamp>') and (j.id < '<uuid>'))))
                                            -> Covering index range scan on j using queuert_job_status_idx over (type_name = 'seed:blocked:fanin:1' AND status = 'blocked' AND priority = -5 AND NULL < status_ts < '<timestamp>') OR (type_name = 'seed:blocked:fanin:1' AND status = 'blocked' AND priority = -5 AND status_ts = '<timestamp>' AND id < '<uuid>') (reverse)
        -> Single-row index lookup on j using PRIMARY (id = d.id)
    -> Single-row index lookup on h using PRIMARY (id = j.chain_id)
```

## listJobs/running/default

1. `dynamic`

```
-> Nested loop inner join
    -> Nested loop inner join
        -> Sort: d.status_ts DESC, d.id DESC
            -> Table scan on d
                -> Materialize
                    -> Limit: 21 row(s)
                        -> Sort: status_ts DESC, id DESC, limit input to 21 row(s) per chunk
                            -> Table scan on <union temporary>
                                -> Union all materialize
                                    -> Limit: 21 row(s)
                                        -> Covering index lookup on j using queuert_job_status_idx (type_name = 'seed:running:order', status = 'running', priority = 5) (reverse)
                                    -> Limit: 21 row(s)
                                        -> Covering index lookup on j using queuert_job_status_idx (type_name = 'seed:running:order', status = 'running', priority = 4) (reverse)
                                    -> Limit: 21 row(s)
                                        -> Covering index lookup on j using queuert_job_status_idx (type_name = 'seed:running:order', status = 'running', priority = 3) (reverse)
                                    -> Limit: 21 row(s)
                                        -> Covering index lookup on j using queuert_job_status_idx (type_name = 'seed:running:order', status = 'running', priority = 2) (reverse)
                                    -> Limit: 21 row(s)
                                        -> Covering index lookup on j using queuert_job_status_idx (type_name = 'seed:running:order', status = 'running', priority = 1) (reverse)
                                    -> Limit: 21 row(s)
                                        -> Covering index lookup on j using queuert_job_status_idx (type_name = 'seed:running:order', status = 'running', priority = 0) (reverse)
                                    -> Limit: 21 row(s)
                                        -> Covering index lookup on j using queuert_job_status_idx (type_name = 'seed:running:order', status = 'running', priority = -(1)) (reverse)
                                    -> Limit: 21 row(s)
                                        -> Covering index lookup on j using queuert_job_status_idx (type_name = 'seed:running:order', status = 'running', priority = -(2)) (reverse)
                                    -> Limit: 21 row(s)
                                        -> Covering index lookup on j using queuert_job_status_idx (type_name = 'seed:running:order', status = 'running', priority = -(3)) (reverse)
                                    -> Limit: 21 row(s)
                                        -> Covering index lookup on j using queuert_job_status_idx (type_name = 'seed:running:order', status = 'running', priority = -(4)) (reverse)
                                    -> Limit: 21 row(s)
                                        -> Covering index lookup on j using queuert_job_status_idx (type_name = 'seed:running:order', status = 'running', priority = -(5)) (reverse)
        -> Single-row index lookup on j using PRIMARY (id = d.id)
    -> Single-row index lookup on h using PRIMARY (id = j.chain_id)
```

## listJobs/running/orderByCreatedAt

1. `dynamic`

```
-> Limit: 21 row(s)
    -> Nested loop inner join
        -> Filter: (j.`status` = 'running')
            -> Index lookup on j using queuert_job_idx (type_name = 'seed:running:order') (reverse)
        -> Single-row index lookup on h using PRIMARY (id = j.chain_id)
```

## listJobs/running/cursor

1. `dynamic`

```
-> Nested loop inner join
    -> Nested loop inner join
        -> Sort: d.status_ts DESC, d.id DESC
            -> Table scan on d
                -> Materialize
                    -> Limit: 3 row(s)
                        -> Sort: status_ts DESC, id DESC, limit input to 3 row(s) per chunk
                            -> Table scan on <union temporary>
                                -> Union all materialize
                                    -> Limit: 3 row(s)
                                        -> Covering index lookup on j using queuert_job_status_idx (type_name = 'seed:running:order', status = 'running', priority = 5) (reverse)
                                    -> Limit: 3 row(s)
                                        -> Covering index lookup on j using queuert_job_status_idx (type_name = 'seed:running:order', status = 'running', priority = 4) (reverse)
                                    -> Limit: 3 row(s)
                                        -> Covering index lookup on j using queuert_job_status_idx (type_name = 'seed:running:order', status = 'running', priority = 3) (reverse)
                                    -> Limit: 3 row(s)
                                        -> Covering index lookup on j using queuert_job_status_idx (type_name = 'seed:running:order', status = 'running', priority = 2) (reverse)
                                    -> Limit: 3 row(s)
                                        -> Covering index lookup on j using queuert_job_status_idx (type_name = 'seed:running:order', status = 'running', priority = 1) (reverse)
                                    -> Limit: 3 row(s)
                                        -> Covering index lookup on j using queuert_job_status_idx (type_name = 'seed:running:order', status = 'running', priority = 0) (reverse)
                                    -> Limit: 3 row(s)
                                        -> Covering index lookup on j using queuert_job_status_idx (type_name = 'seed:running:order', status = 'running', priority = -(1)) (reverse)
                                    -> Limit: 3 row(s)
                                        -> Covering index lookup on j using queuert_job_status_idx (type_name = 'seed:running:order', status = 'running', priority = -(2)) (reverse)
                                    -> Limit: 3 row(s)
                                        -> Covering index lookup on j using queuert_job_status_idx (type_name = 'seed:running:order', status = 'running', priority = -(3)) (reverse)
                                    -> Limit: 3 row(s)
                                        -> Covering index lookup on j using queuert_job_status_idx (type_name = 'seed:running:order', status = 'running', priority = -(4)) (reverse)
                                    -> Limit: 3 row(s)
                                        -> Covering index lookup on j using queuert_job_status_idx (type_name = 'seed:running:order', status = 'running', priority = -(5)) (reverse)
        -> Single-row index lookup on j using PRIMARY (id = d.id)
    -> Single-row index lookup on h using PRIMARY (id = j.chain_id)
```

2. `dynamic`

```
-> Nested loop inner join
    -> Nested loop inner join
        -> Sort: d.status_ts DESC, d.id DESC
            -> Table scan on d
                -> Materialize
                    -> Limit: 21 row(s)
                        -> Sort: status_ts DESC, id DESC, limit input to 21 row(s) per chunk
                            -> Table scan on <union temporary>
                                -> Union all materialize
                                    -> Limit: 21 row(s)
                                        -> Filter: ((j.priority = 5) and (j.`status` = 'running') and (j.type_name = 'seed:running:order') and ((j.status_ts < TIMESTAMP'<timestamp>') or ((j.status_ts = TIMESTAMP'<timestamp>') and (j.id < '<uuid>'))))
                                            -> Covering index range scan on j using queuert_job_status_idx over (type_name = 'seed:running:order' AND status = 'running' AND priority = 5 AND NULL < status_ts < '<timestamp>') OR (type_name = 'seed:running:order' AND status = 'running' AND priority = 5 AND status_ts = '<timestamp>' AND id < '<uuid>') (reverse)
                                    -> Limit: 21 row(s)
                                        -> Filter: ((j.priority = 4) and (j.`status` = 'running') and (j.type_name = 'seed:running:order') and ((j.status_ts < TIMESTAMP'<timestamp>') or ((j.status_ts = TIMESTAMP'<timestamp>') and (j.id < '<uuid>'))))
                                            -> Covering index range scan on j using queuert_job_status_idx over (type_name = 'seed:running:order' AND status = 'running' AND priority = 4 AND NULL < status_ts < '<timestamp>') OR (type_name = 'seed:running:order' AND status = 'running' AND priority = 4 AND status_ts = '<timestamp>' AND id < '<uuid>') (reverse)
                                    -> Limit: 21 row(s)
                                        -> Filter: ((j.priority = 3) and (j.`status` = 'running') and (j.type_name = 'seed:running:order') and ((j.status_ts < TIMESTAMP'<timestamp>') or ((j.status_ts = TIMESTAMP'<timestamp>') and (j.id < '<uuid>'))))
                                            -> Covering index range scan on j using queuert_job_status_idx over (type_name = 'seed:running:order' AND status = 'running' AND priority = 3 AND NULL < status_ts < '<timestamp>') OR (type_name = 'seed:running:order' AND status = 'running' AND priority = 3 AND status_ts = '<timestamp>' AND id < '<uuid>') (reverse)
                                    -> Limit: 21 row(s)
                                        -> Filter: ((j.priority = 2) and (j.`status` = 'running') and (j.type_name = 'seed:running:order') and ((j.status_ts < TIMESTAMP'<timestamp>') or ((j.status_ts = TIMESTAMP'<timestamp>') and (j.id < '<uuid>'))))
                                            -> Covering index range scan on j using queuert_job_status_idx over (type_name = 'seed:running:order' AND status = 'running' AND priority = 2 AND NULL < status_ts < '<timestamp>') OR (type_name = 'seed:running:order' AND status = 'running' AND priority = 2 AND status_ts = '<timestamp>' AND id < '<uuid>') (reverse)
                                    -> Limit: 21 row(s)
                                        -> Filter: ((j.priority = 1) and (j.`status` = 'running') and (j.type_name = 'seed:running:order') and ((j.status_ts < TIMESTAMP'<timestamp>') or ((j.status_ts = TIMESTAMP'<timestamp>') and (j.id < '<uuid>'))))
                                            -> Covering index range scan on j using queuert_job_status_idx over (type_name = 'seed:running:order' AND status = 'running' AND priority = 1 AND NULL < status_ts < '<timestamp>') OR (type_name = 'seed:running:order' AND status = 'running' AND priority = 1 AND status_ts = '<timestamp>' AND id < '<uuid>') (reverse)
                                    -> Limit: 21 row(s)
                                        -> Filter: ((j.priority = 0) and (j.`status` = 'running') and (j.type_name = 'seed:running:order') and ((j.status_ts < TIMESTAMP'<timestamp>') or ((j.status_ts = TIMESTAMP'<timestamp>') and (j.id < '<uuid>'))))
                                            -> Covering index range scan on j using queuert_job_status_idx over (type_name = 'seed:running:order' AND status = 'running' AND priority = 0 AND NULL < status_ts < '<timestamp>') OR (type_name = 'seed:running:order' AND status = 'running' AND priority = 0 AND status_ts = '<timestamp>' AND id < '<uuid>') (reverse)
                                    -> Limit: 21 row(s)
                                        -> Filter: ((j.priority = <cache>(-(1))) and (j.`status` = 'running') and (j.type_name = 'seed:running:order') and ((j.status_ts < TIMESTAMP'<timestamp>') or ((j.status_ts = TIMESTAMP'<timestamp>') and (j.id < '<uuid>'))))
                                            -> Covering index range scan on j using queuert_job_status_idx over (type_name = 'seed:running:order' AND status = 'running' AND priority = -1 AND NULL < status_ts < '<timestamp>') OR (type_name = 'seed:running:order' AND status = 'running' AND priority = -1 AND status_ts = '<timestamp>' AND id < '<uuid>') (reverse)
                                    -> Limit: 21 row(s)
                                        -> Filter: ((j.priority = <cache>(-(2))) and (j.`status` = 'running') and (j.type_name = 'seed:running:order') and ((j.status_ts < TIMESTAMP'<timestamp>') or ((j.status_ts = TIMESTAMP'<timestamp>') and (j.id < '<uuid>'))))
                                            -> Covering index range scan on j using queuert_job_status_idx over (type_name = 'seed:running:order' AND status = 'running' AND priority = -2 AND NULL < status_ts < '<timestamp>') OR (type_name = 'seed:running:order' AND status = 'running' AND priority = -2 AND status_ts = '<timestamp>' AND id < '<uuid>') (reverse)
                                    -> Limit: 21 row(s)
                                        -> Filter: ((j.priority = <cache>(-(3))) and (j.`status` = 'running') and (j.type_name = 'seed:running:order') and ((j.status_ts < TIMESTAMP'<timestamp>') or ((j.status_ts = TIMESTAMP'<timestamp>') and (j.id < '<uuid>'))))
                                            -> Covering index range scan on j using queuert_job_status_idx over (type_name = 'seed:running:order' AND status = 'running' AND priority = -3 AND NULL < status_ts < '<timestamp>') OR (type_name = 'seed:running:order' AND status = 'running' AND priority = -3 AND status_ts = '<timestamp>' AND id < '<uuid>') (reverse)
                                    -> Limit: 21 row(s)
                                        -> Filter: ((j.priority = <cache>(-(4))) and (j.`status` = 'running') and (j.type_name = 'seed:running:order') and ((j.status_ts < TIMESTAMP'<timestamp>') or ((j.status_ts = TIMESTAMP'<timestamp>') and (j.id < '<uuid>'))))
                                            -> Covering index range scan on j using queuert_job_status_idx over (type_name = 'seed:running:order' AND status = 'running' AND priority = -4 AND NULL < status_ts < '<timestamp>') OR (type_name = 'seed:running:order' AND status = 'running' AND priority = -4 AND status_ts = '<timestamp>' AND id < '<uuid>') (reverse)
                                    -> Limit: 21 row(s)
                                        -> Filter: ((j.priority = <cache>(-(5))) and (j.`status` = 'running') and (j.type_name = 'seed:running:order') and ((j.status_ts < TIMESTAMP'<timestamp>') or ((j.status_ts = TIMESTAMP'<timestamp>') and (j.id < '<uuid>'))))
                                            -> Covering index range scan on j using queuert_job_status_idx over (type_name = 'seed:running:order' AND status = 'running' AND priority = -5 AND NULL < status_ts < '<timestamp>') OR (type_name = 'seed:running:order' AND status = 'running' AND priority = -5 AND status_ts = '<timestamp>' AND id < '<uuid>') (reverse)
        -> Single-row index lookup on j using PRIMARY (id = d.id)
    -> Single-row index lookup on h using PRIMARY (id = j.chain_id)
```

## listJobs/completed/default

1. `dynamic`

```
-> Nested loop inner join
    -> Nested loop inner join
        -> Sort: d.status_ts DESC, d.id DESC
            -> Table scan on d
                -> Materialize
                    -> Limit: 21 row(s)
                        -> Sort: status_ts DESC, id DESC, limit input to 21 row(s) per chunk
                            -> Table scan on <union temporary>
                                -> Union all materialize
                                    -> Limit: 21 row(s)
                                        -> Covering index lookup on j using queuert_job_status_idx (type_name = 'seed:completed:order', status = 'completed', priority = 5) (reverse)
                                    -> Limit: 21 row(s)
                                        -> Covering index lookup on j using queuert_job_status_idx (type_name = 'seed:completed:order', status = 'completed', priority = 4) (reverse)
                                    -> Limit: 21 row(s)
                                        -> Covering index lookup on j using queuert_job_status_idx (type_name = 'seed:completed:order', status = 'completed', priority = 3) (reverse)
                                    -> Limit: 21 row(s)
                                        -> Covering index lookup on j using queuert_job_status_idx (type_name = 'seed:completed:order', status = 'completed', priority = 2) (reverse)
                                    -> Limit: 21 row(s)
                                        -> Covering index lookup on j using queuert_job_status_idx (type_name = 'seed:completed:order', status = 'completed', priority = 1) (reverse)
                                    -> Limit: 21 row(s)
                                        -> Covering index lookup on j using queuert_job_status_idx (type_name = 'seed:completed:order', status = 'completed', priority = 0) (reverse)
                                    -> Limit: 21 row(s)
                                        -> Covering index lookup on j using queuert_job_status_idx (type_name = 'seed:completed:order', status = 'completed', priority = -(1)) (reverse)
                                    -> Limit: 21 row(s)
                                        -> Covering index lookup on j using queuert_job_status_idx (type_name = 'seed:completed:order', status = 'completed', priority = -(2)) (reverse)
                                    -> Limit: 21 row(s)
                                        -> Covering index lookup on j using queuert_job_status_idx (type_name = 'seed:completed:order', status = 'completed', priority = -(3)) (reverse)
                                    -> Limit: 21 row(s)
                                        -> Covering index lookup on j using queuert_job_status_idx (type_name = 'seed:completed:order', status = 'completed', priority = -(4)) (reverse)
                                    -> Limit: 21 row(s)
                                        -> Covering index lookup on j using queuert_job_status_idx (type_name = 'seed:completed:order', status = 'completed', priority = -(5)) (reverse)
        -> Single-row index lookup on j using PRIMARY (id = d.id)
    -> Single-row index lookup on h using PRIMARY (id = j.chain_id)
```

## listJobs/completed/orderByCreatedAt

1. `dynamic`

```
-> Limit: 21 row(s)
    -> Nested loop inner join
        -> Filter: (j.`status` = 'completed')
            -> Index lookup on j using queuert_job_idx (type_name = 'seed:completed:order') (reverse)
        -> Single-row index lookup on h using PRIMARY (id = j.chain_id)
```

## listJobs/completed/cursor

1. `dynamic`

```
-> Nested loop inner join
    -> Nested loop inner join
        -> Sort: d.status_ts DESC, d.id DESC
            -> Table scan on d
                -> Materialize
                    -> Limit: 3 row(s)
                        -> Sort: status_ts DESC, id DESC, limit input to 3 row(s) per chunk
                            -> Table scan on <union temporary>
                                -> Union all materialize
                                    -> Limit: 3 row(s)
                                        -> Covering index lookup on j using queuert_job_status_idx (type_name = 'seed:completed:order', status = 'completed', priority = 5) (reverse)
                                    -> Limit: 3 row(s)
                                        -> Covering index lookup on j using queuert_job_status_idx (type_name = 'seed:completed:order', status = 'completed', priority = 4) (reverse)
                                    -> Limit: 3 row(s)
                                        -> Covering index lookup on j using queuert_job_status_idx (type_name = 'seed:completed:order', status = 'completed', priority = 3) (reverse)
                                    -> Limit: 3 row(s)
                                        -> Covering index lookup on j using queuert_job_status_idx (type_name = 'seed:completed:order', status = 'completed', priority = 2) (reverse)
                                    -> Limit: 3 row(s)
                                        -> Covering index lookup on j using queuert_job_status_idx (type_name = 'seed:completed:order', status = 'completed', priority = 1) (reverse)
                                    -> Limit: 3 row(s)
                                        -> Covering index lookup on j using queuert_job_status_idx (type_name = 'seed:completed:order', status = 'completed', priority = 0) (reverse)
                                    -> Limit: 3 row(s)
                                        -> Covering index lookup on j using queuert_job_status_idx (type_name = 'seed:completed:order', status = 'completed', priority = -(1)) (reverse)
                                    -> Limit: 3 row(s)
                                        -> Covering index lookup on j using queuert_job_status_idx (type_name = 'seed:completed:order', status = 'completed', priority = -(2)) (reverse)
                                    -> Limit: 3 row(s)
                                        -> Covering index lookup on j using queuert_job_status_idx (type_name = 'seed:completed:order', status = 'completed', priority = -(3)) (reverse)
                                    -> Limit: 3 row(s)
                                        -> Covering index lookup on j using queuert_job_status_idx (type_name = 'seed:completed:order', status = 'completed', priority = -(4)) (reverse)
                                    -> Limit: 3 row(s)
                                        -> Covering index lookup on j using queuert_job_status_idx (type_name = 'seed:completed:order', status = 'completed', priority = -(5)) (reverse)
        -> Single-row index lookup on j using PRIMARY (id = d.id)
    -> Single-row index lookup on h using PRIMARY (id = j.chain_id)
```

2. `dynamic`

```
-> Nested loop inner join
    -> Nested loop inner join
        -> Sort: d.status_ts DESC, d.id DESC
            -> Table scan on d
                -> Materialize
                    -> Limit: 21 row(s)
                        -> Sort: status_ts DESC, id DESC, limit input to 21 row(s) per chunk
                            -> Table scan on <union temporary>
                                -> Union all materialize
                                    -> Limit: 21 row(s)
                                        -> Filter: ((j.priority = 5) and (j.`status` = 'completed') and (j.type_name = 'seed:completed:order') and ((j.status_ts < TIMESTAMP'<timestamp>') or ((j.status_ts = TIMESTAMP'<timestamp>') and (j.id < '<uuid>'))))
                                            -> Covering index range scan on j using queuert_job_status_idx over (type_name = 'seed:completed:order' AND status = 'completed' AND priority = 5 AND NULL < status_ts < '<timestamp>') OR (type_name = 'seed:completed:order' AND status = 'completed' AND priority = 5 AND status_ts = '<timestamp>' AND id < '<uuid>') (reverse)
                                    -> Limit: 21 row(s)
                                        -> Filter: ((j.priority = 4) and (j.`status` = 'completed') and (j.type_name = 'seed:completed:order') and ((j.status_ts < TIMESTAMP'<timestamp>') or ((j.status_ts = TIMESTAMP'<timestamp>') and (j.id < '<uuid>'))))
                                            -> Covering index range scan on j using queuert_job_status_idx over (type_name = 'seed:completed:order' AND status = 'completed' AND priority = 4 AND NULL < status_ts < '<timestamp>') OR (type_name = 'seed:completed:order' AND status = 'completed' AND priority = 4 AND status_ts = '<timestamp>' AND id < '<uuid>') (reverse)
                                    -> Limit: 21 row(s)
                                        -> Filter: ((j.priority = 3) and (j.`status` = 'completed') and (j.type_name = 'seed:completed:order') and ((j.status_ts < TIMESTAMP'<timestamp>') or ((j.status_ts = TIMESTAMP'<timestamp>') and (j.id < '<uuid>'))))
                                            -> Covering index range scan on j using queuert_job_status_idx over (type_name = 'seed:completed:order' AND status = 'completed' AND priority = 3 AND NULL < status_ts < '<timestamp>') OR (type_name = 'seed:completed:order' AND status = 'completed' AND priority = 3 AND status_ts = '<timestamp>' AND id < '<uuid>') (reverse)
                                    -> Limit: 21 row(s)
                                        -> Filter: ((j.priority = 2) and (j.`status` = 'completed') and (j.type_name = 'seed:completed:order') and ((j.status_ts < TIMESTAMP'<timestamp>') or ((j.status_ts = TIMESTAMP'<timestamp>') and (j.id < '<uuid>'))))
                                            -> Covering index range scan on j using queuert_job_status_idx over (type_name = 'seed:completed:order' AND status = 'completed' AND priority = 2 AND NULL < status_ts < '<timestamp>') OR (type_name = 'seed:completed:order' AND status = 'completed' AND priority = 2 AND status_ts = '<timestamp>' AND id < '<uuid>') (reverse)
                                    -> Limit: 21 row(s)
                                        -> Filter: ((j.priority = 1) and (j.`status` = 'completed') and (j.type_name = 'seed:completed:order') and ((j.status_ts < TIMESTAMP'<timestamp>') or ((j.status_ts = TIMESTAMP'<timestamp>') and (j.id < '<uuid>'))))
                                            -> Covering index range scan on j using queuert_job_status_idx over (type_name = 'seed:completed:order' AND status = 'completed' AND priority = 1 AND NULL < status_ts < '<timestamp>') OR (type_name = 'seed:completed:order' AND status = 'completed' AND priority = 1 AND status_ts = '<timestamp>' AND id < '<uuid>') (reverse)
                                    -> Limit: 21 row(s)
                                        -> Filter: ((j.priority = 0) and (j.`status` = 'completed') and (j.type_name = 'seed:completed:order') and ((j.status_ts < TIMESTAMP'<timestamp>') or ((j.status_ts = TIMESTAMP'<timestamp>') and (j.id < '<uuid>'))))
                                            -> Covering index range scan on j using queuert_job_status_idx over (type_name = 'seed:completed:order' AND status = 'completed' AND priority = 0 AND NULL < status_ts < '<timestamp>') OR (type_name = 'seed:completed:order' AND status = 'completed' AND priority = 0 AND status_ts = '<timestamp>' AND id < '<uuid>') (reverse)
                                    -> Limit: 21 row(s)
                                        -> Filter: ((j.priority = <cache>(-(1))) and (j.`status` = 'completed') and (j.type_name = 'seed:completed:order') and ((j.status_ts < TIMESTAMP'<timestamp>') or ((j.status_ts = TIMESTAMP'<timestamp>') and (j.id < '<uuid>'))))
                                            -> Covering index range scan on j using queuert_job_status_idx over (type_name = 'seed:completed:order' AND status = 'completed' AND priority = -1 AND NULL < status_ts < '<timestamp>') OR (type_name = 'seed:completed:order' AND status = 'completed' AND priority = -1 AND status_ts = '<timestamp>' AND id < '<uuid>') (reverse)
                                    -> Limit: 21 row(s)
                                        -> Filter: ((j.priority = <cache>(-(2))) and (j.`status` = 'completed') and (j.type_name = 'seed:completed:order') and ((j.status_ts < TIMESTAMP'<timestamp>') or ((j.status_ts = TIMESTAMP'<timestamp>') and (j.id < '<uuid>'))))
                                            -> Covering index range scan on j using queuert_job_status_idx over (type_name = 'seed:completed:order' AND status = 'completed' AND priority = -2 AND NULL < status_ts < '<timestamp>') OR (type_name = 'seed:completed:order' AND status = 'completed' AND priority = -2 AND status_ts = '<timestamp>' AND id < '<uuid>') (reverse)
                                    -> Limit: 21 row(s)
                                        -> Filter: ((j.priority = <cache>(-(3))) and (j.`status` = 'completed') and (j.type_name = 'seed:completed:order') and ((j.status_ts < TIMESTAMP'<timestamp>') or ((j.status_ts = TIMESTAMP'<timestamp>') and (j.id < '<uuid>'))))
                                            -> Covering index range scan on j using queuert_job_status_idx over (type_name = 'seed:completed:order' AND status = 'completed' AND priority = -3 AND NULL < status_ts < '<timestamp>') OR (type_name = 'seed:completed:order' AND status = 'completed' AND priority = -3 AND status_ts = '<timestamp>' AND id < '<uuid>') (reverse)
                                    -> Limit: 21 row(s)
                                        -> Filter: ((j.priority = <cache>(-(4))) and (j.`status` = 'completed') and (j.type_name = 'seed:completed:order') and ((j.status_ts < TIMESTAMP'<timestamp>') or ((j.status_ts = TIMESTAMP'<timestamp>') and (j.id < '<uuid>'))))
                                            -> Covering index range scan on j using queuert_job_status_idx over (type_name = 'seed:completed:order' AND status = 'completed' AND priority = -4 AND NULL < status_ts < '<timestamp>') OR (type_name = 'seed:completed:order' AND status = 'completed' AND priority = -4 AND status_ts = '<timestamp>' AND id < '<uuid>') (reverse)
                                    -> Limit: 21 row(s)
                                        -> Filter: ((j.priority = <cache>(-(5))) and (j.`status` = 'completed') and (j.type_name = 'seed:completed:order') and ((j.status_ts < TIMESTAMP'<timestamp>') or ((j.status_ts = TIMESTAMP'<timestamp>') and (j.id < '<uuid>'))))
                                            -> Covering index range scan on j using queuert_job_status_idx over (type_name = 'seed:completed:order' AND status = 'completed' AND priority = -5 AND NULL < status_ts < '<timestamp>') OR (type_name = 'seed:completed:order' AND status = 'completed' AND priority = -5 AND status_ts = '<timestamp>' AND id < '<uuid>') (reverse)
        -> Single-row index lookup on j using PRIMARY (id = d.id)
    -> Single-row index lookup on h using PRIMARY (id = j.chain_id)
```

## listJobs/failing/default

1. `dynamic`

```
-> Limit: 21 row(s)
    -> Nested loop inner join
        -> Filter: (j.consecutive_failures >= 1)
            -> Index lookup on j using queuert_job_idx (type_name = 'seed:retried') (reverse)
        -> Single-row index lookup on h using PRIMARY (id = j.chain_id)
```

## listJobs/failing/sparse

1. `dynamic`

```
-> Limit: 21 row(s)
    -> Nested loop inner join
        -> Sort row IDs: j.created_at DESC, j.id DESC
            -> Index range scan on j using queuert_job_failing_idx over (type_name = 'seed:bg:0' AND 2 <= consecutive_failures), with index condition: ((j.type_name = 'seed:bg:0') and (j.consecutive_failures >= 2))
        -> Single-row index lookup on h using PRIMARY (id = j.chain_id)
```

## listJobs/failing/pending

1. `dynamic`

```
-> Limit: 21 row(s)
    -> Nested loop inner join
        -> Filter: ((j.`status` = 'pending') and (j.consecutive_failures >= 1))
            -> Index lookup on j using queuert_job_idx (type_name = 'seed:retried') (reverse)
        -> Single-row index lookup on h using PRIMARY (id = j.chain_id)
```

## listJobs/failing/running

1. `dynamic`

```
-> Limit: 21 row(s)
    -> Nested loop inner join
        -> Sort row IDs: j.created_at DESC, j.id DESC
            -> Filter: (j.consecutive_failures >= 1)
                -> Index lookup on j using queuert_job_status_idx (type_name = 'seed:bg:0', status = 'running')
        -> Single-row index lookup on h using PRIMARY (id = j.chain_id)
```

## listChains/noStatus/default

1. `dynamic`

```
-> Sort row IDs: h.created_at DESC, h.id DESC
    -> Table scan on <temporary>
        -> Temporary table
            -> Nested loop left join
                -> Nested loop inner join
                    -> Table scan on page
                        -> Materialize
                            -> Limit: 21 row(s)
                                -> Covering index lookup on h using queuert_chain_idx (type_name = 'seed:pending:order', chain_index = 0) (reverse)
                    -> Single-row index lookup on h using PRIMARY (id = `page`.id)
                -> Filter: (t.id = (select #3))
                    -> Single-row index lookup on t using PRIMARY (id = (select #3))
                    -> Select #3 (subquery in condition; dependent)
                        -> Limit: 1 row(s)
                            -> Sort: tail_lookup.chain_index DESC, limit input to 1 row(s) per chunk
                                -> Filter: (tail_lookup.chain_index > 0)
                                    -> Covering index lookup on tail_lookup using queuert_chain_index_idx (chain_id = h.id)
```

## listChains/noStatus/nonBlocking

1. `dynamic`

```
-> Sort row IDs: h.created_at DESC, h.id DESC
    -> Table scan on <temporary>
        -> Temporary table
            -> Nested loop left join
                -> Nested loop inner join
                    -> Table scan on page
                        -> Materialize
                            -> Limit: 21 row(s)
                                -> Filter: (h.blocking = false)
                                    -> Index lookup on h using queuert_chain_idx (type_name = 'seed:pending:order', chain_index = 0) (reverse)
                    -> Single-row index lookup on h using PRIMARY (id = `page`.id)
                -> Filter: (t.id = (select #3))
                    -> Single-row index lookup on t using PRIMARY (id = (select #3))
                    -> Select #3 (subquery in condition; dependent)
                        -> Limit: 1 row(s)
                            -> Sort: tail_lookup.chain_index DESC, limit input to 1 row(s) per chunk
                                -> Filter: (tail_lookup.chain_index > 0)
                                    -> Covering index lookup on tail_lookup using queuert_chain_index_idx (chain_id = h.id)
```

## listChains/noStatus/blocking

1. `dynamic`

```
-> Sort row IDs: h.created_at DESC, h.id DESC
    -> Table scan on <temporary>
        -> Temporary table
            -> Nested loop left join
                -> Nested loop inner join
                    -> Table scan on page
                        -> Materialize
                            -> Limit: 21 row(s)
                                -> Covering index lookup on h using queuert_chain_blocking_idx (type_name = 'seed:pending:order', blocking = true, chain_index = 0) (reverse)
                    -> Single-row index lookup on h using PRIMARY (id = `page`.id)
                -> Filter: (t.id = (select #3))
                    -> Single-row index lookup on t using PRIMARY (id = (select #3))
                    -> Select #3 (subquery in condition; dependent)
                        -> Limit: 1 row(s)
                            -> Sort: tail_lookup.chain_index DESC, limit input to 1 row(s) per chunk
                                -> Filter: (tail_lookup.chain_index > 0)
                                    -> Covering index lookup on tail_lookup using queuert_chain_index_idx (chain_id = h.id)
```

## listChains/noStatus/fromTo

1. `dynamic`

```
-> Sort row IDs: h.created_at DESC, h.id DESC
    -> Table scan on <temporary>
        -> Temporary table
            -> Nested loop left join
                -> Nested loop inner join
                    -> Table scan on page
                        -> Materialize
                            -> Limit: 21 row(s)
                                -> Filter: ((h.chain_index = 0) and (h.type_name = 'seed:pending:order') and (h.created_at >= TIMESTAMP'<timestamp>') and (h.created_at < TIMESTAMP'<timestamp>'))
                                    -> Covering index range scan on h using queuert_chain_idx over (type_name = 'seed:pending:order' AND chain_index = 0 AND '<timestamp>' <= created_at < '<timestamp>') (reverse)
                    -> Single-row index lookup on h using PRIMARY (id = `page`.id)
                -> Filter: (t.id = (select #3))
                    -> Single-row index lookup on t using PRIMARY (id = (select #3))
                    -> Select #3 (subquery in condition; dependent)
                        -> Limit: 1 row(s)
                            -> Sort: tail_lookup.chain_index DESC, limit input to 1 row(s) per chunk
                                -> Filter: (tail_lookup.chain_index > 0)
                                    -> Covering index lookup on tail_lookup using queuert_chain_index_idx (chain_id = h.id)
```

## listChains/noStatus/cursor

1. `dynamic`

```
-> Sort row IDs: h.created_at DESC, h.id DESC
    -> Table scan on <temporary>
        -> Temporary table
            -> Nested loop left join
                -> Nested loop inner join
                    -> Table scan on page
                        -> Materialize
                            -> Limit: 3 row(s)
                                -> Covering index lookup on h using queuert_chain_idx (type_name = 'seed:pending:order', chain_index = 0) (reverse)
                    -> Single-row index lookup on h using PRIMARY (id = `page`.id)
                -> Filter: (t.id = (select #3))
                    -> Single-row index lookup on t using PRIMARY (id = (select #3))
                    -> Select #3 (subquery in condition; dependent)
                        -> Limit: 1 row(s)
                            -> Sort: tail_lookup.chain_index DESC, limit input to 1 row(s) per chunk
                                -> Filter: (tail_lookup.chain_index > 0)
                                    -> Covering index lookup on tail_lookup using queuert_chain_index_idx (chain_id = h.id)
```

2. `dynamic`

```
-> Sort row IDs: h.created_at DESC, h.id DESC
    -> Table scan on <temporary>
        -> Temporary table
            -> Nested loop left join
                -> Nested loop inner join
                    -> Table scan on page
                        -> Materialize
                            -> Limit: 21 row(s)
                                -> Filter: ((h.chain_index = 0) and (h.type_name = 'seed:pending:order') and ((h.created_at < TIMESTAMP'<timestamp>') or ((h.created_at = TIMESTAMP'<timestamp>') and (h.id < '<uuid>'))))
                                    -> Covering index range scan on h using queuert_chain_idx over (type_name = 'seed:pending:order' AND chain_index = 0 AND created_at < '<timestamp>') OR (type_name = 'seed:pending:order' AND chain_index = 0 AND created_at = '<timestamp>' AND id < '<uuid>') (reverse)
                    -> Single-row index lookup on h using PRIMARY (id = `page`.id)
                -> Filter: (t.id = (select #3))
                    -> Single-row index lookup on t using PRIMARY (id = (select #3))
                    -> Select #3 (subquery in condition; dependent)
                        -> Limit: 1 row(s)
                            -> Sort: tail_lookup.chain_index DESC, limit input to 1 row(s) per chunk
                                -> Filter: (tail_lookup.chain_index > 0)
                                    -> Covering index lookup on tail_lookup using queuert_chain_index_idx (chain_id = h.id)
```

## listChains/running/default

1. `dynamic`

```
-> Sort row IDs: h.created_at DESC, h.id DESC
    -> Table scan on <temporary>
        -> Temporary table
            -> Nested loop left join
                -> Nested loop inner join
                    -> Table scan on page
                        -> Materialize
                            -> Limit: 21 row(s)
                                -> Covering index lookup on h using queuert_chain_running_idx (type_name = 'seed:running:order', chain_status = 'running') (reverse)
                    -> Single-row index lookup on h using PRIMARY (id = `page`.id)
                -> Filter: (t.id = (select #3))
                    -> Single-row index lookup on t using PRIMARY (id = (select #3))
                    -> Select #3 (subquery in condition; dependent)
                        -> Limit: 1 row(s)
                            -> Sort: tail_lookup.chain_index DESC, limit input to 1 row(s) per chunk
                                -> Filter: (tail_lookup.chain_index > 0)
                                    -> Covering index lookup on tail_lookup using queuert_chain_index_idx (chain_id = h.id)
```

## listChains/running/nonBlocking

1. `dynamic`

```
-> Sort row IDs: h.created_at DESC, h.id DESC
    -> Table scan on <temporary>
        -> Temporary table
            -> Nested loop left join
                -> Nested loop inner join
                    -> Table scan on page
                        -> Materialize
                            -> Limit: 21 row(s)
                                -> Filter: (h.blocking = false)
                                    -> Index lookup on h using queuert_chain_running_idx (type_name = 'seed:running:order', chain_status = 'running') (reverse)
                    -> Single-row index lookup on h using PRIMARY (id = `page`.id)
                -> Filter: (t.id = (select #3))
                    -> Single-row index lookup on t using PRIMARY (id = (select #3))
                    -> Select #3 (subquery in condition; dependent)
                        -> Limit: 1 row(s)
                            -> Sort: tail_lookup.chain_index DESC, limit input to 1 row(s) per chunk
                                -> Filter: (tail_lookup.chain_index > 0)
                                    -> Covering index lookup on tail_lookup using queuert_chain_index_idx (chain_id = h.id)
```

## listChains/running/blocking

1. `dynamic`

```
-> Sort row IDs: h.created_at DESC, h.id DESC
    -> Table scan on <temporary>
        -> Temporary table
            -> Nested loop left join
                -> Nested loop inner join
                    -> Table scan on page
                        -> Materialize
                            -> Limit: 21 row(s)
                                -> Sort: h.created_at DESC, h.id DESC, limit input to 21 row(s) per chunk
                                    -> Filter: (h.chain_status = 'running')
                                        -> Index lookup on h using queuert_chain_blocking_idx (type_name = 'seed:running:order', blocking = true)
                    -> Single-row index lookup on h using PRIMARY (id = `page`.id)
                -> Filter: (t.id = (select #3))
                    -> Single-row index lookup on t using PRIMARY (id = (select #3))
                    -> Select #3 (subquery in condition; dependent)
                        -> Limit: 1 row(s)
                            -> Sort: tail_lookup.chain_index DESC, limit input to 1 row(s) per chunk
                                -> Filter: (tail_lookup.chain_index > 0)
                                    -> Covering index lookup on tail_lookup using queuert_chain_index_idx (chain_id = h.id)
```

## listChains/running/cursor

1. `dynamic`

```
-> Sort row IDs: h.created_at DESC, h.id DESC
    -> Table scan on <temporary>
        -> Temporary table
            -> Nested loop left join
                -> Nested loop inner join
                    -> Table scan on page
                        -> Materialize
                            -> Limit: 3 row(s)
                                -> Covering index lookup on h using queuert_chain_running_idx (type_name = 'seed:running:order', chain_status = 'running') (reverse)
                    -> Single-row index lookup on h using PRIMARY (id = `page`.id)
                -> Filter: (t.id = (select #3))
                    -> Single-row index lookup on t using PRIMARY (id = (select #3))
                    -> Select #3 (subquery in condition; dependent)
                        -> Limit: 1 row(s)
                            -> Sort: tail_lookup.chain_index DESC, limit input to 1 row(s) per chunk
                                -> Filter: (tail_lookup.chain_index > 0)
                                    -> Covering index lookup on tail_lookup using queuert_chain_index_idx (chain_id = h.id)
```

2. `dynamic`

```
-> Sort row IDs: h.created_at DESC, h.id DESC
    -> Table scan on <temporary>
        -> Temporary table
            -> Nested loop left join
                -> Nested loop inner join
                    -> Table scan on page
                        -> Materialize
                            -> Limit: 21 row(s)
                                -> Filter: ((h.chain_status = 'running') and (h.type_name = 'seed:running:order') and ((h.created_at < TIMESTAMP'<timestamp>') or ((h.created_at = TIMESTAMP'<timestamp>') and (h.id < '<uuid>'))))
                                    -> Covering index range scan on h using queuert_chain_running_idx over (type_name = 'seed:running:order' AND chain_status = 'running' AND created_at < '<timestamp>') OR (type_name = 'seed:running:order' AND chain_status = 'running' AND created_at = '<timestamp>' AND id < '<uuid>') (reverse)
                    -> Single-row index lookup on h using PRIMARY (id = `page`.id)
                -> Filter: (t.id = (select #3))
                    -> Single-row index lookup on t using PRIMARY (id = (select #3))
                    -> Select #3 (subquery in condition; dependent)
                        -> Limit: 1 row(s)
                            -> Sort: tail_lookup.chain_index DESC, limit input to 1 row(s) per chunk
                                -> Filter: (tail_lookup.chain_index > 0)
                                    -> Covering index lookup on tail_lookup using queuert_chain_index_idx (chain_id = h.id)
```

## listChains/running/overdue

1. `dynamic`

```
-> Sort row IDs: h.chain_due_since DESC, h.id DESC
    -> Table scan on <temporary>
        -> Temporary table
            -> Nested loop left join
                -> Nested loop inner join
                    -> Table scan on page
                        -> Materialize
                            -> Limit: 21 row(s)
                                -> Filter: ((h.chain_status = 'running') and (h.type_name = 'seed:bg:0') and (h.chain_due_since < TIMESTAMP'<timestamp>'))
                                    -> Covering index range scan on h using queuert_chain_due_idx over (type_name = 'seed:bg:0' AND chain_status = 'running' AND NULL < chain_due_since < '<timestamp>') (reverse)
                    -> Single-row index lookup on h using PRIMARY (id = `page`.id)
                -> Filter: (t.id = (select #3))
                    -> Single-row index lookup on t using PRIMARY (id = (select #3))
                    -> Select #3 (subquery in condition; dependent)
                        -> Limit: 1 row(s)
                            -> Sort: tail_lookup.chain_index DESC, limit input to 1 row(s) per chunk
                                -> Filter: (tail_lookup.chain_index > 0)
                                    -> Covering index lookup on tail_lookup using queuert_chain_index_idx (chain_id = h.id)
```

## listChains/running/overdueBlocking

1. `dynamic`

```
-> Sort row IDs: h.chain_due_since DESC, h.id DESC
    -> Table scan on <temporary>
        -> Temporary table
            -> Nested loop left join
                -> Nested loop inner join
                    -> Table scan on page
                        -> Materialize
                            -> Limit: 21 row(s)
                                -> Filter: (h.blocking = true)
                                    -> Index range scan on h using queuert_chain_due_idx over (type_name = 'seed:bg:0' AND chain_status = 'running' AND NULL < chain_due_since < '<timestamp>') (reverse), with index condition: ((h.chain_status = 'running') and (h.type_name = 'seed:bg:0') and (h.chain_due_since < TIMESTAMP'<timestamp>'))
                    -> Single-row index lookup on h using PRIMARY (id = `page`.id)
                -> Filter: (t.id = (select #3))
                    -> Single-row index lookup on t using PRIMARY (id = (select #3))
                    -> Select #3 (subquery in condition; dependent)
                        -> Limit: 1 row(s)
                            -> Sort: tail_lookup.chain_index DESC, limit input to 1 row(s) per chunk
                                -> Filter: (tail_lookup.chain_index > 0)
                                    -> Covering index lookup on tail_lookup using queuert_chain_index_idx (chain_id = h.id)
```

## listChains/completed/default

1. `dynamic`

```
-> Sort row IDs: h.chain_completed_at DESC, h.id DESC
    -> Table scan on <temporary>
        -> Temporary table
            -> Nested loop left join
                -> Nested loop inner join
                    -> Table scan on page
                        -> Materialize
                            -> Limit: 21 row(s)
                                -> Covering index lookup on h using queuert_chain_completed_idx (type_name = 'seed:completed:order', chain_status = 'completed') (reverse)
                    -> Single-row index lookup on h using PRIMARY (id = `page`.id)
                -> Filter: (t.id = (select #3))
                    -> Single-row index lookup on t using PRIMARY (id = (select #3))
                    -> Select #3 (subquery in condition; dependent)
                        -> Limit: 1 row(s)
                            -> Sort: tail_lookup.chain_index DESC, limit input to 1 row(s) per chunk
                                -> Filter: (tail_lookup.chain_index > 0)
                                    -> Covering index lookup on tail_lookup using queuert_chain_index_idx (chain_id = h.id)
```

## listChains/completed/nonBlocking

1. `dynamic`

```
-> Sort row IDs: h.chain_completed_at DESC, h.id DESC
    -> Table scan on <temporary>
        -> Temporary table
            -> Nested loop left join
                -> Nested loop inner join
                    -> Table scan on page
                        -> Materialize
                            -> Limit: 21 row(s)
                                -> Filter: (h.blocking = false)
                                    -> Index lookup on h using queuert_chain_completed_idx (type_name = 'seed:completed:order', chain_status = 'completed') (reverse)
                    -> Single-row index lookup on h using PRIMARY (id = `page`.id)
                -> Filter: (t.id = (select #3))
                    -> Single-row index lookup on t using PRIMARY (id = (select #3))
                    -> Select #3 (subquery in condition; dependent)
                        -> Limit: 1 row(s)
                            -> Sort: tail_lookup.chain_index DESC, limit input to 1 row(s) per chunk
                                -> Filter: (tail_lookup.chain_index > 0)
                                    -> Covering index lookup on tail_lookup using queuert_chain_index_idx (chain_id = h.id)
```

## listChains/completed/blocking

1. `dynamic`

```
-> Sort row IDs: h.chain_completed_at DESC, h.id DESC
    -> Table scan on <temporary>
        -> Temporary table
            -> Nested loop left join
                -> Nested loop inner join
                    -> Table scan on page
                        -> Materialize
                            -> Limit: 21 row(s)
                                -> Sort: h.chain_completed_at DESC, h.id DESC, limit input to 21 row(s) per chunk
                                    -> Filter: (h.chain_status = 'completed')
                                        -> Index lookup on h using queuert_chain_blocking_idx (type_name = 'seed:completed:order', blocking = true)
                    -> Single-row index lookup on h using PRIMARY (id = `page`.id)
                -> Filter: (t.id = (select #3))
                    -> Single-row index lookup on t using PRIMARY (id = (select #3))
                    -> Select #3 (subquery in condition; dependent)
                        -> Limit: 1 row(s)
                            -> Sort: tail_lookup.chain_index DESC, limit input to 1 row(s) per chunk
                                -> Filter: (tail_lookup.chain_index > 0)
                                    -> Covering index lookup on tail_lookup using queuert_chain_index_idx (chain_id = h.id)
```

## listChains/completed/orderByCreatedAt

1. `dynamic`

```
-> Sort row IDs: h.created_at DESC, h.id DESC
    -> Table scan on <temporary>
        -> Temporary table
            -> Nested loop left join
                -> Nested loop inner join
                    -> Table scan on page
                        -> Materialize
                            -> Limit: 21 row(s)
                                -> Covering index lookup on h using queuert_chain_running_idx (type_name = 'seed:completed:order', chain_status = 'completed') (reverse)
                    -> Single-row index lookup on h using PRIMARY (id = `page`.id)
                -> Filter: (t.id = (select #3))
                    -> Single-row index lookup on t using PRIMARY (id = (select #3))
                    -> Select #3 (subquery in condition; dependent)
                        -> Limit: 1 row(s)
                            -> Sort: tail_lookup.chain_index DESC, limit input to 1 row(s) per chunk
                                -> Filter: (tail_lookup.chain_index > 0)
                                    -> Covering index lookup on tail_lookup using queuert_chain_index_idx (chain_id = h.id)
```

## listChains/completed/orderByCompletedAt

1. `dynamic`

```
-> Sort row IDs: h.chain_completed_at DESC, h.id DESC
    -> Table scan on <temporary>
        -> Temporary table
            -> Nested loop left join
                -> Nested loop inner join
                    -> Table scan on page
                        -> Materialize
                            -> Limit: 21 row(s)
                                -> Covering index lookup on h using queuert_chain_completed_idx (type_name = 'seed:completed:order', chain_status = 'completed') (reverse)
                    -> Single-row index lookup on h using PRIMARY (id = `page`.id)
                -> Filter: (t.id = (select #3))
                    -> Single-row index lookup on t using PRIMARY (id = (select #3))
                    -> Select #3 (subquery in condition; dependent)
                        -> Limit: 1 row(s)
                            -> Sort: tail_lookup.chain_index DESC, limit input to 1 row(s) per chunk
                                -> Filter: (tail_lookup.chain_index > 0)
                                    -> Covering index lookup on tail_lookup using queuert_chain_index_idx (chain_id = h.id)
```

## listChains/completed/cursor

1. `dynamic`

```
-> Sort row IDs: h.chain_completed_at DESC, h.id DESC
    -> Table scan on <temporary>
        -> Temporary table
            -> Nested loop left join
                -> Nested loop inner join
                    -> Table scan on page
                        -> Materialize
                            -> Limit: 3 row(s)
                                -> Covering index lookup on h using queuert_chain_completed_idx (type_name = 'seed:completed:order', chain_status = 'completed') (reverse)
                    -> Single-row index lookup on h using PRIMARY (id = `page`.id)
                -> Filter: (t.id = (select #3))
                    -> Single-row index lookup on t using PRIMARY (id = (select #3))
                    -> Select #3 (subquery in condition; dependent)
                        -> Limit: 1 row(s)
                            -> Sort: tail_lookup.chain_index DESC, limit input to 1 row(s) per chunk
                                -> Filter: (tail_lookup.chain_index > 0)
                                    -> Covering index lookup on tail_lookup using queuert_chain_index_idx (chain_id = h.id)
```

2. `dynamic`

```
-> Sort row IDs: h.chain_completed_at DESC, h.id DESC
    -> Table scan on <temporary>
        -> Temporary table
            -> Nested loop left join
                -> Nested loop inner join
                    -> Table scan on page
                        -> Materialize
                            -> Limit: 21 row(s)
                                -> Filter: ((h.chain_status = 'completed') and (h.type_name = 'seed:completed:order') and ((h.chain_completed_at < TIMESTAMP'<timestamp>') or ((h.chain_completed_at = TIMESTAMP'<timestamp>') and (h.id < '<uuid>'))))
                                    -> Covering index range scan on h using queuert_chain_completed_idx over (type_name = 'seed:completed:order' AND chain_status = 'completed' AND NULL < chain_completed_at < '<timestamp>') OR (type_name = 'seed:completed:order' AND chain_status = 'completed' AND chain_completed_at = '<timestamp>' AND id < '<uuid>') (reverse)
                    -> Single-row index lookup on h using PRIMARY (id = `page`.id)
                -> Filter: (t.id = (select #3))
                    -> Single-row index lookup on t using PRIMARY (id = (select #3))
                    -> Select #3 (subquery in condition; dependent)
                        -> Limit: 1 row(s)
                            -> Sort: tail_lookup.chain_index DESC, limit input to 1 row(s) per chunk
                                -> Filter: (tail_lookup.chain_index > 0)
                                    -> Covering index lookup on tail_lookup using queuert_chain_index_idx (chain_id = h.id)
```

## listChains/completed/orderByCreatedAtCursor

1. `dynamic`

```
-> Sort row IDs: h.created_at DESC, h.id DESC
    -> Table scan on <temporary>
        -> Temporary table
            -> Nested loop left join
                -> Nested loop inner join
                    -> Table scan on page
                        -> Materialize
                            -> Limit: 3 row(s)
                                -> Covering index lookup on h using queuert_chain_running_idx (type_name = 'seed:completed:order', chain_status = 'completed') (reverse)
                    -> Single-row index lookup on h using PRIMARY (id = `page`.id)
                -> Filter: (t.id = (select #3))
                    -> Single-row index lookup on t using PRIMARY (id = (select #3))
                    -> Select #3 (subquery in condition; dependent)
                        -> Limit: 1 row(s)
                            -> Sort: tail_lookup.chain_index DESC, limit input to 1 row(s) per chunk
                                -> Filter: (tail_lookup.chain_index > 0)
                                    -> Covering index lookup on tail_lookup using queuert_chain_index_idx (chain_id = h.id)
```

2. `dynamic`

```
-> Sort row IDs: h.created_at DESC, h.id DESC
    -> Table scan on <temporary>
        -> Temporary table
            -> Nested loop left join
                -> Nested loop inner join
                    -> Table scan on page
                        -> Materialize
                            -> Limit: 21 row(s)
                                -> Filter: ((h.chain_status = 'completed') and (h.type_name = 'seed:completed:order') and ((h.created_at < TIMESTAMP'<timestamp>') or ((h.created_at = TIMESTAMP'<timestamp>') and (h.id < '<uuid>'))))
                                    -> Covering index range scan on h using queuert_chain_running_idx over (type_name = 'seed:completed:order' AND chain_status = 'completed' AND created_at < '<timestamp>') OR (type_name = 'seed:completed:order' AND chain_status = 'completed' AND created_at = '<timestamp>' AND id < '<uuid>') (reverse)
                    -> Single-row index lookup on h using PRIMARY (id = `page`.id)
                -> Filter: (t.id = (select #3))
                    -> Single-row index lookup on t using PRIMARY (id = (select #3))
                    -> Select #3 (subquery in condition; dependent)
                        -> Limit: 1 row(s)
                            -> Sort: tail_lookup.chain_index DESC, limit input to 1 row(s) per chunk
                                -> Filter: (tail_lookup.chain_index > 0)
                                    -> Covering index lookup on tail_lookup using queuert_chain_index_idx (chain_id = h.id)
```

## listChains/completed/orderByCompletedAtCursor

1. `dynamic`

```
-> Sort row IDs: h.chain_completed_at DESC, h.id DESC
    -> Table scan on <temporary>
        -> Temporary table
            -> Nested loop left join
                -> Nested loop inner join
                    -> Table scan on page
                        -> Materialize
                            -> Limit: 3 row(s)
                                -> Covering index lookup on h using queuert_chain_completed_idx (type_name = 'seed:completed:order', chain_status = 'completed') (reverse)
                    -> Single-row index lookup on h using PRIMARY (id = `page`.id)
                -> Filter: (t.id = (select #3))
                    -> Single-row index lookup on t using PRIMARY (id = (select #3))
                    -> Select #3 (subquery in condition; dependent)
                        -> Limit: 1 row(s)
                            -> Sort: tail_lookup.chain_index DESC, limit input to 1 row(s) per chunk
                                -> Filter: (tail_lookup.chain_index > 0)
                                    -> Covering index lookup on tail_lookup using queuert_chain_index_idx (chain_id = h.id)
```

2. `dynamic`

```
-> Sort row IDs: h.chain_completed_at DESC, h.id DESC
    -> Table scan on <temporary>
        -> Temporary table
            -> Nested loop left join
                -> Nested loop inner join
                    -> Table scan on page
                        -> Materialize
                            -> Limit: 21 row(s)
                                -> Filter: ((h.chain_status = 'completed') and (h.type_name = 'seed:completed:order') and ((h.chain_completed_at < TIMESTAMP'<timestamp>') or ((h.chain_completed_at = TIMESTAMP'<timestamp>') and (h.id < '<uuid>'))))
                                    -> Covering index range scan on h using queuert_chain_completed_idx over (type_name = 'seed:completed:order' AND chain_status = 'completed' AND NULL < chain_completed_at < '<timestamp>') OR (type_name = 'seed:completed:order' AND chain_status = 'completed' AND chain_completed_at = '<timestamp>' AND id < '<uuid>') (reverse)
                    -> Single-row index lookup on h using PRIMARY (id = `page`.id)
                -> Filter: (t.id = (select #3))
                    -> Single-row index lookup on t using PRIMARY (id = (select #3))
                    -> Select #3 (subquery in condition; dependent)
                        -> Limit: 1 row(s)
                            -> Sort: tail_lookup.chain_index DESC, limit input to 1 row(s) per chunk
                                -> Filter: (tail_lookup.chain_index > 0)
                                    -> Covering index lookup on tail_lookup using queuert_chain_index_idx (chain_id = h.id)
```

## listChainJobs/default

1. `dynamic`

```
-> Limit: 21 row(s)
    -> Index lookup on j using queuert_chain_index_idx (chain_id = '<uuid>')
```

## listChainJobs/cursor

1. `dynamic`

```
-> Limit: 3 row(s)
    -> Index lookup on j using queuert_chain_index_idx (chain_id = '<uuid>')
```

2. `dynamic`

```
-> Limit: 21 row(s)
    -> Filter: (j.chain_index > (select #2))
        -> Index range scan on j using queuert_chain_index_idx over (chain_id = '<uuid>' AND 1 < chain_index), with index condition: (j.chain_id = '<uuid>')
        -> Select #2 (subquery in condition; run only once)
            -> Rows fetched before execution
```

## listBlockedJobs/default

1. `dynamic`

```
-> Sort row IDs: j.created_at DESC, j.id DESC
    -> Table scan on <temporary>
        -> Temporary table
            -> Nested loop inner join
                -> Nested loop inner join
                    -> Table scan on page
                        -> Materialize
                            -> Limit: 21 row(s)
                                -> Sort: j.created_at DESC, j.id DESC, limit input to 21 row(s) per chunk
                                    -> Table scan on <temporary>
                                        -> Temporary table with deduplication
                                            -> Nested loop inner join
                                                -> Covering index lookup on jb using queuert_job_blocker_chain_idx (blocked_by_chain_id = '<uuid>')
                                                -> Single-row index lookup on j using PRIMARY (id = jb.job_id)
                    -> Single-row index lookup on j using PRIMARY (id = `page`.id)
                -> Single-row index lookup on h using PRIMARY (id = j.chain_id)
```

## listBlockedJobs/cursor

1. `dynamic`

```
-> Sort row IDs: j.created_at DESC, j.id DESC
    -> Table scan on <temporary>
        -> Temporary table
            -> Nested loop inner join
                -> Nested loop inner join
                    -> Table scan on page
                        -> Materialize
                            -> Limit: 3 row(s)
                                -> Sort: j.created_at DESC, j.id DESC, limit input to 3 row(s) per chunk
                                    -> Table scan on <temporary>
                                        -> Temporary table with deduplication
                                            -> Nested loop inner join
                                                -> Covering index lookup on jb using queuert_job_blocker_chain_idx (blocked_by_chain_id = '<uuid>')
                                                -> Single-row index lookup on j using PRIMARY (id = jb.job_id)
                    -> Single-row index lookup on j using PRIMARY (id = `page`.id)
                -> Single-row index lookup on h using PRIMARY (id = j.chain_id)
```

2. `dynamic`

```
-> Sort row IDs: j.created_at DESC, j.id DESC
    -> Table scan on <temporary>
        -> Temporary table
            -> Nested loop inner join
                -> Nested loop inner join
                    -> Table scan on page
                        -> Materialize
                            -> Limit: 21 row(s)
                                -> Sort: j.created_at DESC, j.id DESC, limit input to 21 row(s) per chunk
                                    -> Table scan on <temporary>
                                        -> Temporary table with deduplication
                                            -> Nested loop inner join
                                                -> Covering index lookup on jb using queuert_job_blocker_chain_idx (blocked_by_chain_id = '<uuid>')
                                                -> Filter: ((j.created_at < TIMESTAMP'<timestamp>') or ((j.created_at = TIMESTAMP'<timestamp>') and (jb.job_id < '<uuid>')))
                                                    -> Single-row index lookup on j using PRIMARY (id = jb.job_id)
                    -> Single-row index lookup on j using PRIMARY (id = `page`.id)
                -> Single-row index lookup on h using PRIMARY (id = j.chain_id)
```

## listWorkers/default

1. `dynamic`

```
-> Limit: 21 row(s)
    -> Index scan on w using queuert_worker_idx
```

## listWorkers/typeName

1. `dynamic`

```
-> Limit: 21 row(s)
    -> Filter: json_contains(w.type_names,<cache>(json_quote('seed:pending:order')))
        -> Index scan on w using queuert_worker_idx
```

## listWorkers/expired

1. `dynamic`

```
-> Limit: 21 row(s)
    -> Filter: (w.lease_until <= <cache>(utc_timestamp(6)))
        -> Index scan on w using queuert_worker_idx
```

## listWorkers/cursor

1. `dynamic`

```
-> Limit: 3 row(s)
    -> Index scan on w using queuert_worker_idx
```

2. `dynamic`

```
-> Limit: 21 row(s)
    -> Index range scan on w using queuert_worker_idx over (started_at = '<timestamp>' AND '<uuid>' < id) OR ('<timestamp>' < started_at), with index condition: ((w.started_at > TIMESTAMP'<timestamp>') or ((w.started_at = TIMESTAMP'<timestamp>') and (w.id > '<uuid>')))
```

## listWorkerJobs/default

1. `dynamic`

```
-> Limit: 21 row(s)
    -> Nested loop inner join
        -> Index lookup on j using queuert_job_attempt_by_idx (attempt_by = '<uuid>', status = 'running')
        -> Single-row index lookup on h using PRIMARY (id = j.chain_id)
```

## listWorkerJobs/cursor

1. `dynamic`

```
-> Limit: 3 row(s)
    -> Nested loop inner join
        -> Index lookup on j using queuert_job_attempt_by_idx (attempt_by = '<uuid>', status = 'running')
        -> Single-row index lookup on h using PRIMARY (id = j.chain_id)
```

2. `dynamic`

```
-> Limit: 21 row(s)
    -> Nested loop inner join
        -> Index range scan on j using queuert_job_attempt_by_idx over (attempt_by = '<uuid>' AND status = 'running' AND attempt_at = '<timestamp>' AND '<uuid>' < id) OR (attempt_by = '<uuid>' AND status = 'running' AND '<timestamp>' < attempt_at), with index condition: ((j.attempt_by = '<uuid>') and (j.`status` = 'running') and ((j.attempt_at > TIMESTAMP'<timestamp>') or ((j.attempt_at = TIMESTAMP'<timestamp>') and (j.id > '<uuid>'))))
        -> Single-row index lookup on h using PRIMARY (id = j.chain_id)
```

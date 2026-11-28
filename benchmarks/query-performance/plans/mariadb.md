# MariaDB query plans

Plans of every statement each query-performance case runs, at scale 100, without cost and row estimates, and with IDs and timestamps replaced by placeholders. Rerun `pnpm start` after a query or index change and review the diff.

## getChains/default

1. `getChains`

```
id=1  select_type=PRIMARY  table=d  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Table function: json_table; Using where
id=1  select_type=PRIMARY  table=h  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=*any*.d.id  Extra=Using where
id=1  select_type=PRIMARY  table=t  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=func  Extra=Using where
id=2  select_type=DEPENDENT SUBQUERY  table=tail_lookup  type=ref  possible_keys=queuert_chain_index_idx  key=queuert_chain_index_idx  key_len=36  ref=queuert_bench.h.id  Extra=Using where; Using index
```

## getChains/lock

1. `lockChainHeads`

```
id=1  select_type=SIMPLE  table=d  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Table function: json_table; Using where
id=1  select_type=SIMPLE  table=h  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=*any*.d.id  Extra=Using where
```

2. `getChains`

```
id=1  select_type=PRIMARY  table=d  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Table function: json_table; Using where
id=1  select_type=PRIMARY  table=h  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=*any*.d.id  Extra=Using where
id=1  select_type=PRIMARY  table=t  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=func  Extra=Using where
id=2  select_type=DEPENDENT SUBQUERY  table=tail_lookup  type=ref  possible_keys=queuert_chain_index_idx  key=queuert_chain_index_idx  key_len=36  ref=queuert_bench.h.id  Extra=Using where; Using index
```

## getChains/batch100

1. `getChains`

```
id=1  select_type=PRIMARY  table=d  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Table function: json_table; Using where
id=1  select_type=PRIMARY  table=h  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=*any*.d.id  Extra=Using where
id=1  select_type=PRIMARY  table=t  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=func  Extra=Using where
id=2  select_type=DEPENDENT SUBQUERY  table=tail_lookup  type=ref  possible_keys=queuert_chain_index_idx  key=queuert_chain_index_idx  key_len=36  ref=queuert_bench.h.id  Extra=Using where; Using index
```

## getChains/lockBatch100

1. `lockChainHeads`

```
id=1  select_type=SIMPLE  table=d  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Table function: json_table; Using where
id=1  select_type=SIMPLE  table=h  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=*any*.d.id  Extra=Using where
```

2. `getChains`

```
id=1  select_type=PRIMARY  table=d  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Table function: json_table; Using where
id=1  select_type=PRIMARY  table=h  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=*any*.d.id  Extra=Using where
id=1  select_type=PRIMARY  table=t  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=func  Extra=Using where
id=2  select_type=DEPENDENT SUBQUERY  table=tail_lookup  type=ref  possible_keys=queuert_chain_index_idx  key=queuert_chain_index_idx  key_len=36  ref=queuert_bench.h.id  Extra=Using where; Using index
```

## getChainTails/default

1. `getChainTails`

```
id=1  select_type=PRIMARY  table=d  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Table function: json_table; Using where
id=1  select_type=PRIMARY  table=h  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=*any*.d.id  Extra=Using where
id=1  select_type=PRIMARY  table=j  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=func  Extra=Using where
id=2  select_type=DEPENDENT SUBQUERY  table=tail_lookup  type=ref  possible_keys=queuert_chain_index_idx  key=queuert_chain_index_idx  key_len=36  ref=queuert_bench.h.id  Extra=Using where; Using index
```

## getChainTails/lock

1. `lockChainHeads`

```
id=1  select_type=SIMPLE  table=d  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Table function: json_table; Using where
id=1  select_type=SIMPLE  table=h  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=*any*.d.id  Extra=Using where
```

2. `getChainTailsLocked`

```
id=1  select_type=PRIMARY  table=d  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Table function: json_table; Using where
id=1  select_type=PRIMARY  table=h  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=*any*.d.id  Extra=Using where
id=1  select_type=PRIMARY  table=j  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=func  Extra=Using where
id=2  select_type=DEPENDENT SUBQUERY  table=tail_lookup  type=ref  possible_keys=queuert_chain_index_idx  key=queuert_chain_index_idx  key_len=36  ref=queuert_bench.h.id  Extra=Using where; Using index
```

## getChainTails/batch100

1. `getChainTails`

```
id=1  select_type=PRIMARY  table=d  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Table function: json_table; Using where
id=1  select_type=PRIMARY  table=h  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=*any*.d.id  Extra=Using where
id=1  select_type=PRIMARY  table=j  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=func  Extra=Using where
id=2  select_type=DEPENDENT SUBQUERY  table=tail_lookup  type=ref  possible_keys=queuert_chain_index_idx  key=queuert_chain_index_idx  key_len=36  ref=queuert_bench.h.id  Extra=Using where; Using index
```

## getChainTails/lockBatch100

1. `lockChainHeads`

```
id=1  select_type=SIMPLE  table=d  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Table function: json_table; Using where
id=1  select_type=SIMPLE  table=h  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=*any*.d.id  Extra=Using where
```

2. `getChainTailsLocked`

```
id=1  select_type=PRIMARY  table=d  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Table function: json_table; Using where
id=1  select_type=PRIMARY  table=h  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=*any*.d.id  Extra=Using where
id=1  select_type=PRIMARY  table=j  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=func  Extra=Using where
id=2  select_type=DEPENDENT SUBQUERY  table=tail_lookup  type=ref  possible_keys=queuert_chain_index_idx  key=queuert_chain_index_idx  key_len=36  ref=queuert_bench.h.id  Extra=Using where; Using index
```

## getChainTails/lockBlockers

1. `lockChainHeads`

```
id=1  select_type=SIMPLE  table=d  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Table function: json_table; Using where
id=1  select_type=SIMPLE  table=h  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=*any*.d.id  Extra=Using where
```

2. `lockChainHeads`

```
id=1  select_type=SIMPLE  table=d  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Table function: json_table; Using where
id=1  select_type=SIMPLE  table=h  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=*any*.d.id  Extra=Using where
```

3. `lockChainHeads`

```
id=1  select_type=SIMPLE  table=d  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Table function: json_table; Using where
id=1  select_type=SIMPLE  table=h  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=*any*.d.id  Extra=Using where
```

4. `getChainTailsLocked`

```
id=1  select_type=PRIMARY  table=d  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Table function: json_table; Using where
id=1  select_type=PRIMARY  table=h  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=*any*.d.id  Extra=Using where
id=1  select_type=PRIMARY  table=j  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=func  Extra=Using where
id=2  select_type=DEPENDENT SUBQUERY  table=tail_lookup  type=ref  possible_keys=queuert_chain_index_idx  key=queuert_chain_index_idx  key_len=36  ref=queuert_bench.h.id  Extra=Using where; Using index
```

## getChainTails/lockBlockersBatch100

1. `lockChainHeads`

```
id=1  select_type=SIMPLE  table=d  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Table function: json_table; Using where
id=1  select_type=SIMPLE  table=h  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=*any*.d.id  Extra=Using where
```

2. `lockChainHeads`

```
id=1  select_type=SIMPLE  table=d  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Table function: json_table; Using where
id=1  select_type=SIMPLE  table=h  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=*any*.d.id  Extra=Using where
```

3. `lockChainHeads`

```
id=1  select_type=SIMPLE  table=d  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Table function: json_table; Using where
id=1  select_type=SIMPLE  table=h  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=*any*.d.id  Extra=Using where
```

4. `getChainTailsLocked`

```
id=1  select_type=PRIMARY  table=d  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Table function: json_table; Using where
id=1  select_type=PRIMARY  table=h  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=*any*.d.id  Extra=Using where
id=1  select_type=PRIMARY  table=j  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=func  Extra=Using where
id=2  select_type=DEPENDENT SUBQUERY  table=tail_lookup  type=ref  possible_keys=queuert_chain_index_idx  key=queuert_chain_index_idx  key_len=36  ref=queuert_bench.h.id  Extra=Using where; Using index
```

## getJobs/default

1. `getJobs`

```
id=1  select_type=SIMPLE  table=d  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Table function: json_table; Using where
id=1  select_type=SIMPLE  table=j  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=*any*.d.id  Extra=
id=1  select_type=SIMPLE  table=h  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=queuert_bench.j.chain_id  Extra=
```

## getJobs/lock

1. `getJobChainIds`

```
id=1  select_type=SIMPLE  table=d  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Table function: json_table; Using where
id=1  select_type=SIMPLE  table=j  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=*any*.d.id  Extra=
```

2. `lockChainHeads`

```
id=1  select_type=SIMPLE  table=d  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Table function: json_table; Using where
id=1  select_type=SIMPLE  table=h  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=*any*.d.id  Extra=Using where
```

3. `getJobsLocked`

```
id=1  select_type=SIMPLE  table=d  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Table function: json_table; Using where
id=1  select_type=SIMPLE  table=j  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=*any*.d.id  Extra=
id=1  select_type=SIMPLE  table=h  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=queuert_bench.j.chain_id  Extra=
```

## getJobs/batch100

1. `getJobs`

```
id=1  select_type=SIMPLE  table=d  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Table function: json_table; Using where
id=1  select_type=SIMPLE  table=j  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=*any*.d.id  Extra=
id=1  select_type=SIMPLE  table=h  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=queuert_bench.j.chain_id  Extra=
```

## getJobs/lockBatch100

1. `getJobChainIds`

```
id=1  select_type=SIMPLE  table=d  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Table function: json_table; Using where
id=1  select_type=SIMPLE  table=j  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=*any*.d.id  Extra=
```

2. `lockChainHeads`

```
id=1  select_type=SIMPLE  table=d  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Table function: json_table; Using where
id=1  select_type=SIMPLE  table=h  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=*any*.d.id  Extra=Using where
```

3. `getJobsLocked`

```
id=1  select_type=SIMPLE  table=d  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Table function: json_table; Using where
id=1  select_type=SIMPLE  table=j  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=*any*.d.id  Extra=
id=1  select_type=SIMPLE  table=h  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=queuert_bench.j.chain_id  Extra=
```

## getWorkers/default

1. `getWorkers`

```
id=1  select_type=SIMPLE  table=d  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Table function: json_table; Using where
id=1  select_type=SIMPLE  table=w  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=*any*.d.id  Extra=
```

## getWorkers/lock

1. `getWorkersLocked`

```
id=1  select_type=SIMPLE  table=d  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Table function: json_table; Using where
id=1  select_type=SIMPLE  table=w  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=*any*.d.id  Extra=
```

## getWorkers/batch100

1. `getWorkers`

```
id=1  select_type=SIMPLE  table=d  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Table function: json_table; Using where
id=1  select_type=SIMPLE  table=w  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=*any*.d.id  Extra=
```

## getWorkers/lockBatch100

1. `getWorkersLocked`

```
id=1  select_type=SIMPLE  table=d  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Table function: json_table; Using where
id=1  select_type=SIMPLE  table=w  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=*any*.d.id  Extra=
```

## createJobs/default

1. `createJobs`

```
id=1  select_type=PRIMARY  table=d  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Table function: json_table
id=2  select_type=SUBQUERY  table=null  type=null  possible_keys=null  key=null  key_len=null  ref=null  Extra=Impossible WHERE
```

2. `readCreatedJobs`

```
id=1  select_type=SIMPLE  table=d  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Table function: json_table; Using where
id=1  select_type=SIMPLE  table=h  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=*any*.d.id  Extra=
```

## createJobs/deduplication

1. `findDeduplicatedChains`

```
id=1  select_type=PRIMARY  table=d  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Table function: json_table
id=1  select_type=PRIMARY  table=h  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=func  Extra=Using where
id=1  select_type=PRIMARY  table=t  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=func  Extra=Using where
id=4  select_type=DEPENDENT SUBQUERY  table=tail_lookup  type=ref  possible_keys=queuert_chain_index_idx  key=queuert_chain_index_idx  key_len=36  ref=queuert_bench.h.id  Extra=Using where; Using index
id=2  select_type=DEPENDENT SUBQUERY  table=e  type=ref  possible_keys=queuert_chain_deduplication_idx  key=queuert_chain_deduplication_idx  key_len=2049  ref=*any*.d.deduplication_key,*any*.d.type_name,const  Extra=Using index condition; Using where
id=3  select_type=SUBQUERY  table=null  type=null  possible_keys=null  key=null  key_len=null  ref=null  Extra=Impossible WHERE
```

2. `createJobs`

```
id=1  select_type=PRIMARY  table=d  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Table function: json_table
id=2  select_type=SUBQUERY  table=null  type=null  possible_keys=null  key=null  key_len=null  ref=null  Extra=Impossible WHERE
```

3. `readCreatedJobs`

```
id=1  select_type=SIMPLE  table=d  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Table function: json_table; Using where
id=1  select_type=SIMPLE  table=h  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=*any*.d.id  Extra=
```

## createJobs/batch100

1. `createJobs`

```
id=1  select_type=PRIMARY  table=d  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Table function: json_table
id=2  select_type=SUBQUERY  table=null  type=null  possible_keys=null  key=null  key_len=null  ref=null  Extra=Impossible WHERE
```

2. `readCreatedJobs`

```
id=1  select_type=SIMPLE  table=d  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Table function: json_table; Using where
id=1  select_type=SIMPLE  table=h  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=*any*.d.id  Extra=
```

## createJobs/deduplicationBatch100

1. `findDeduplicatedChains`

```
id=1  select_type=PRIMARY  table=d  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Table function: json_table
id=1  select_type=PRIMARY  table=h  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=func  Extra=Using where
id=1  select_type=PRIMARY  table=t  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=func  Extra=Using where
id=4  select_type=DEPENDENT SUBQUERY  table=tail_lookup  type=ref  possible_keys=queuert_chain_index_idx  key=queuert_chain_index_idx  key_len=36  ref=queuert_bench.h.id  Extra=Using where; Using index
id=2  select_type=DEPENDENT SUBQUERY  table=e  type=ref  possible_keys=queuert_chain_deduplication_idx  key=queuert_chain_deduplication_idx  key_len=2049  ref=*any*.d.deduplication_key,*any*.d.type_name,const  Extra=Using index condition; Using where
id=3  select_type=SUBQUERY  table=null  type=null  possible_keys=null  key=null  key_len=null  ref=null  Extra=Impossible WHERE
```

2. `createJobs`

```
id=1  select_type=PRIMARY  table=d  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Table function: json_table
id=2  select_type=SUBQUERY  table=null  type=null  possible_keys=null  key=null  key_len=null  ref=null  Extra=Impossible WHERE
```

3. `readCreatedJobs`

```
id=1  select_type=SIMPLE  table=d  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Table function: json_table; Using where
id=1  select_type=SIMPLE  table=h  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=*any*.d.id  Extra=
```

## continueJobs/default

1. `completeContinuedJobs`

```
id=1  select_type=PRIMARY  table=d  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Table function: json_table; Using where
id=1  select_type=PRIMARY  table=j  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=*any*.d.continue_from_id  Extra=Using where
id=2  select_type=SUBQUERY  table=null  type=null  possible_keys=null  key=null  key_len=null  ref=null  Extra=Impossible WHERE
```

2. `insertContinuations`

```
id=1  select_type=PRIMARY  table=d  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Table function: json_table; Using where; Using temporary
id=1  select_type=PRIMARY  table=c  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=*any*.d.continue_from_id  Extra=Using where
id=2  select_type=SUBQUERY  table=null  type=null  possible_keys=null  key=null  key_len=null  ref=null  Extra=Impossible WHERE
```

3. `readContinuedJobs`

```
id=1  select_type=SIMPLE  table=d  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Table function: json_table; Using where
id=1  select_type=SIMPLE  table=j  type=eq_ref  possible_keys=PRIMARY,queuert_chain_index_idx  key=PRIMARY  key_len=36  ref=*any*.d.continue_from_id  Extra=Using where
id=1  select_type=SIMPLE  table=n  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=*any*.d.new_id  Extra=
id=1  select_type=SIMPLE  table=h  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=queuert_bench.j.chain_id  Extra=
```

## continueJobs/batch100

1. `completeContinuedJobs`

```
id=1  select_type=PRIMARY  table=d  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Table function: json_table; Using where
id=1  select_type=PRIMARY  table=j  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=*any*.d.continue_from_id  Extra=Using where
id=2  select_type=SUBQUERY  table=null  type=null  possible_keys=null  key=null  key_len=null  ref=null  Extra=Impossible WHERE
```

2. `insertContinuations`

```
id=1  select_type=PRIMARY  table=d  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Table function: json_table; Using where; Using temporary
id=1  select_type=PRIMARY  table=c  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=*any*.d.continue_from_id  Extra=Using where
id=2  select_type=SUBQUERY  table=null  type=null  possible_keys=null  key=null  key_len=null  ref=null  Extra=Impossible WHERE
```

3. `readContinuedJobs`

```
id=1  select_type=SIMPLE  table=d  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Table function: json_table; Using where
id=1  select_type=SIMPLE  table=j  type=eq_ref  possible_keys=PRIMARY,queuert_chain_index_idx  key=PRIMARY  key_len=36  ref=*any*.d.continue_from_id  Extra=Using where
id=1  select_type=SIMPLE  table=n  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=*any*.d.new_id  Extra=
id=1  select_type=SIMPLE  table=h  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=queuert_bench.j.chain_id  Extra=
```

## addJobsBlockers/default

1. `lockBlockerHeads`

```
id=1  select_type=PRIMARY  table=d  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Table function: json_table; Using where
id=1  select_type=PRIMARY  table=h  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=*any*.d.id  Extra=Using where
id=2  select_type=SUBQUERY  table=null  type=null  possible_keys=null  key=null  key_len=null  ref=null  Extra=Impossible WHERE
```

2. `flagBlockerHeads`

```
id=1  select_type=PRIMARY  table=d  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Table function: json_table; Using where
id=1  select_type=PRIMARY  table=h  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=*any*.d.id  Extra=
id=2  select_type=SUBQUERY  table=null  type=null  possible_keys=null  key=null  key_len=null  ref=null  Extra=Impossible WHERE
```

3. `insertJobBlockers`

```
id=1  select_type=PRIMARY  table=d  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Table function: json_table
id=2  select_type=SUBQUERY  table=null  type=null  possible_keys=null  key=null  key_len=null  ref=null  Extra=Impossible WHERE
```

4. `blockDependents`

```
id=1  select_type=PRIMARY  table=d  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Table function: json_table; Using where
id=1  select_type=PRIMARY  table=j  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=*any*.d.id  Extra=Using where
id=2  select_type=SUBQUERY  table=null  type=null  possible_keys=null  key=null  key_len=null  ref=null  Extra=Impossible WHERE
```

5. `getJobs`

```
id=1  select_type=SIMPLE  table=d  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Table function: json_table; Using where
id=1  select_type=SIMPLE  table=j  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=*any*.d.id  Extra=
id=1  select_type=SIMPLE  table=h  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=queuert_bench.j.chain_id  Extra=
```

## addJobsBlockers/batch100

1. `lockBlockerHeads`

```
id=1  select_type=PRIMARY  table=d  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Table function: json_table; Using where
id=1  select_type=PRIMARY  table=h  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=*any*.d.id  Extra=Using where
id=2  select_type=SUBQUERY  table=null  type=null  possible_keys=null  key=null  key_len=null  ref=null  Extra=Impossible WHERE
```

2. `insertJobBlockers`

```
id=1  select_type=PRIMARY  table=d  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Table function: json_table
id=2  select_type=SUBQUERY  table=null  type=null  possible_keys=null  key=null  key_len=null  ref=null  Extra=Impossible WHERE
```

3. `blockDependents`

```
id=1  select_type=PRIMARY  table=d  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Table function: json_table; Using where
id=1  select_type=PRIMARY  table=j  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=*any*.d.id  Extra=Using where
id=2  select_type=SUBQUERY  table=null  type=null  possible_keys=null  key=null  key_len=null  ref=null  Extra=Impossible WHERE
```

4. `getJobs`

```
id=1  select_type=SIMPLE  table=d  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Table function: json_table; Using where
id=1  select_type=SIMPLE  table=j  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=*any*.d.id  Extra=
id=1  select_type=SIMPLE  table=h  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=queuert_bench.j.chain_id  Extra=
```

## getJobsBlockers/default

1. `getJobsBlockers`

```
id=1  select_type=PRIMARY  table=d  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Table function: json_table; Using where; Using temporary; Using filesort
id=1  select_type=PRIMARY  table=b  type=ref  possible_keys=PRIMARY,queuert_job_blocker_chain_idx  key=PRIMARY  key_len=36  ref=*any*.d.id  Extra=
id=1  select_type=PRIMARY  table=h  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=queuert_bench.b.blocked_by_chain_id  Extra=
id=1  select_type=PRIMARY  table=t  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=func  Extra=Using where
id=2  select_type=DEPENDENT SUBQUERY  table=tail_lookup  type=ref  possible_keys=queuert_chain_index_idx  key=queuert_chain_index_idx  key_len=36  ref=queuert_bench.h.id  Extra=Using where; Using index
```

## getJobsBlockers/manyBlockers

1. `getJobsBlockers`

```
id=1  select_type=PRIMARY  table=d  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Table function: json_table; Using where; Using temporary; Using filesort
id=1  select_type=PRIMARY  table=b  type=ref  possible_keys=PRIMARY,queuert_job_blocker_chain_idx  key=PRIMARY  key_len=36  ref=*any*.d.id  Extra=
id=1  select_type=PRIMARY  table=h  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=queuert_bench.b.blocked_by_chain_id  Extra=
id=1  select_type=PRIMARY  table=t  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=func  Extra=Using where
id=2  select_type=DEPENDENT SUBQUERY  table=tail_lookup  type=ref  possible_keys=queuert_chain_index_idx  key=queuert_chain_index_idx  key_len=36  ref=queuert_bench.h.id  Extra=Using where; Using index
```

## getJobsBlockers/batch100

1. `getJobsBlockers`

```
id=1  select_type=PRIMARY  table=d  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Table function: json_table; Using where; Using temporary; Using filesort
id=1  select_type=PRIMARY  table=b  type=ref  possible_keys=PRIMARY,queuert_job_blocker_chain_idx  key=PRIMARY  key_len=36  ref=*any*.d.id  Extra=
id=1  select_type=PRIMARY  table=h  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=queuert_bench.b.blocked_by_chain_id  Extra=
id=1  select_type=PRIMARY  table=t  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=func  Extra=Using where
id=2  select_type=DEPENDENT SUBQUERY  table=tail_lookup  type=ref  possible_keys=queuert_chain_index_idx  key=queuert_chain_index_idx  key_len=36  ref=queuert_bench.h.id  Extra=Using where; Using index
```

## unblockJobs/default

1. `lockDependentBlockers`

```
id=1  select_type=PRIMARY  table=jb  type=ref  possible_keys=queuert_job_blocker_chain_idx  key=queuert_job_blocker_chain_idx  key_len=36  ref=const  Extra=Using index condition; Using where
id=2  select_type=SUBQUERY  table=null  type=null  possible_keys=null  key=null  key_len=null  ref=null  Extra=Impossible WHERE
```

2. `countDownDependents`

```
id=1  select_type=PRIMARY  table=d  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Table function: json_table; Using where
id=1  select_type=PRIMARY  table=j  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=*any*.d.id  Extra=Using where
id=2  select_type=SUBQUERY  table=null  type=null  possible_keys=null  key=null  key_len=null  ref=null  Extra=Impossible WHERE
```

3. `getJobs`

```
id=1  select_type=SIMPLE  table=d  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Table function: json_table; Using where
id=1  select_type=SIMPLE  table=j  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=*any*.d.id  Extra=
id=1  select_type=SIMPLE  table=h  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=queuert_bench.j.chain_id  Extra=
```

## unblockJobs/batch100

1. `lockDependentBlockers`

```
id=1  select_type=PRIMARY  table=jb  type=ref  possible_keys=queuert_job_blocker_chain_idx  key=queuert_job_blocker_chain_idx  key_len=36  ref=const  Extra=Using index condition; Using where
id=2  select_type=SUBQUERY  table=null  type=null  possible_keys=null  key=null  key_len=null  ref=null  Extra=Impossible WHERE
```

2. `countDownDependents`

```
id=1  select_type=PRIMARY  table=d  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Table function: json_table; Using where
id=1  select_type=PRIMARY  table=j  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=*any*.d.id  Extra=Using where
id=2  select_type=SUBQUERY  table=null  type=null  possible_keys=null  key=null  key_len=null  ref=null  Extra=Impossible WHERE
```

3. `getJobs`

```
id=1  select_type=SIMPLE  table=d  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Table function: json_table; Using where
id=1  select_type=SIMPLE  table=j  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=*any*.d.id  Extra=
id=1  select_type=SIMPLE  table=h  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=queuert_bench.j.chain_id  Extra=
```

## startWorker/default

1. `startWorker`

```
id=1  select_type=PRIMARY  table=null  type=null  possible_keys=null  key=null  key_len=null  ref=null  Extra=No tables used
id=2  select_type=SUBQUERY  table=null  type=null  possible_keys=null  key=null  key_len=null  ref=null  Extra=Impossible WHERE
```

2. `getWorker`

```
id=1  select_type=SIMPLE  table=w  type=const  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=const  Extra=
```

## startWorker/batch100

1. `startWorker`

```
id=1  select_type=PRIMARY  table=null  type=null  possible_keys=null  key=null  key_len=null  ref=null  Extra=No tables used
id=2  select_type=SUBQUERY  table=null  type=null  possible_keys=null  key=null  key_len=null  ref=null  Extra=Impossible WHERE
```

2. `getWorker`

```
id=1  select_type=SIMPLE  table=w  type=const  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=const  Extra=
```

## extendWorkerLease/default

1. `lockLiveWorkerForUpdate`

```
id=1  select_type=PRIMARY  table=queuert_worker  type=const  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=const  Extra=
id=2  select_type=SUBQUERY  table=null  type=null  possible_keys=null  key=null  key_len=null  ref=null  Extra=Impossible WHERE
```

2. `extendWorkerLease`

```
id=1  select_type=PRIMARY  table=queuert_worker  type=range  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=null  Extra=Using where
id=2  select_type=SUBQUERY  table=null  type=null  possible_keys=null  key=null  key_len=null  ref=null  Extra=Impossible WHERE
```

3. `getWorker`

```
id=1  select_type=SIMPLE  table=w  type=const  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=const  Extra=
```

## stopWorker/default

1. `lockStoppedWorker`

```
id=1  select_type=SIMPLE  table=w  type=const  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=const  Extra=
```

2. `stopWorker`

```
id=1  select_type=PRIMARY  table=queuert_worker  type=range  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=null  Extra=Using where
id=2  select_type=SUBQUERY  table=null  type=null  possible_keys=null  key=null  key_len=null  ref=null  Extra=Impossible WHERE
```

## startJobAttempts/default

1. `lockLiveWorker`

```
id=1  select_type=PRIMARY  table=queuert_worker  type=const  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=const  Extra=
id=2  select_type=SUBQUERY  table=null  type=null  possible_keys=null  key=null  key_len=null  ref=null  Extra=Impossible WHERE
```

2. `claimJobs`

```
id=1  select_type=PRIMARY  table=d  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Table function: json_table; Using where
id=1  select_type=PRIMARY  table=j  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=*any*.d.id  Extra=
id=2  select_type=SUBQUERY  table=null  type=null  possible_keys=null  key=null  key_len=null  ref=null  Extra=Impossible WHERE
```

3. `readClaimedJobs`

```
id=1  select_type=PRIMARY  table=d  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Table function: json_table; Using where
id=1  select_type=PRIMARY  table=j  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=*any*.d.id  Extra=
id=1  select_type=PRIMARY  table=h  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=queuert_bench.j.chain_id  Extra=
id=2  select_type=DEPENDENT SUBQUERY  table=jb  type=ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=queuert_bench.j.id  Extra=
```

## startJobAttempts/limit100

1. `lockLiveWorker`

```
id=1  select_type=PRIMARY  table=queuert_worker  type=const  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=const  Extra=
id=2  select_type=SUBQUERY  table=null  type=null  possible_keys=null  key=null  key_len=null  ref=null  Extra=Impossible WHERE
```

2. `claimJobs`

```
id=1  select_type=PRIMARY  table=d  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Table function: json_table; Using where
id=1  select_type=PRIMARY  table=j  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=*any*.d.id  Extra=
id=2  select_type=SUBQUERY  table=null  type=null  possible_keys=null  key=null  key_len=null  ref=null  Extra=Impossible WHERE
```

3. `readClaimedJobs`

```
id=1  select_type=PRIMARY  table=d  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Table function: json_table; Using where
id=1  select_type=PRIMARY  table=j  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=*any*.d.id  Extra=
id=1  select_type=PRIMARY  table=h  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=queuert_bench.j.chain_id  Extra=
id=2  select_type=DEPENDENT SUBQUERY  table=jb  type=ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=queuert_bench.j.id  Extra=
```

## startJobAttempts/batchLimit10

1. `lockLiveWorker`

```
id=1  select_type=PRIMARY  table=queuert_worker  type=const  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=const  Extra=
id=2  select_type=SUBQUERY  table=null  type=null  possible_keys=null  key=null  key_len=null  ref=null  Extra=Impossible WHERE
```

2. `claimJobs`

```
id=1  select_type=PRIMARY  table=d  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Table function: json_table; Using where
id=1  select_type=PRIMARY  table=j  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=*any*.d.id  Extra=
id=2  select_type=SUBQUERY  table=null  type=null  possible_keys=null  key=null  key_len=null  ref=null  Extra=Impossible WHERE
```

3. `readClaimedJobs`

```
id=1  select_type=PRIMARY  table=d  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Table function: json_table; Using where
id=1  select_type=PRIMARY  table=j  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=*any*.d.id  Extra=
id=1  select_type=PRIMARY  table=h  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=queuert_bench.j.chain_id  Extra=
id=2  select_type=DEPENDENT SUBQUERY  table=jb  type=ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=queuert_bench.j.id  Extra=
```

## startJobAttempts/batch100

1. `lockLiveWorker`

```
id=1  select_type=PRIMARY  table=queuert_worker  type=const  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=const  Extra=
id=2  select_type=SUBQUERY  table=null  type=null  possible_keys=null  key=null  key_len=null  ref=null  Extra=Impossible WHERE
```

2. `planPendingJobBatches:100`

```
id=1  select_type=PRIMARY  table=<derived2>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Using temporary; Using filesort
id=2  select_type=DERIVED  table=<derived3>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Using where; Using filesort
id=3  select_type=DERIVED  table=<derived4>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Using temporary
id=4  select_type=DERIVED  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=5  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=6  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=7  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=8  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=9  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=10  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=11  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=12  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=13  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=14  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=15  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=16  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=17  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=18  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=19  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=20  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=21  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=22  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=23  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=24  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=25  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=26  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=27  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=28  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=29  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=30  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=31  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=32  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=33  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=34  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=35  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=36  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=37  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=38  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=39  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=40  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=41  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=42  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=43  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=44  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=45  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=46  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=47  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=48  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=49  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=50  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=51  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=52  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=53  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=54  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=55  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=56  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=57  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=58  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=59  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=60  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=61  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=62  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=63  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=64  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=65  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=66  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=67  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=68  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=69  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=70  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=71  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=72  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=73  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=74  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=75  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=76  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=77  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=78  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=79  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=80  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=81  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=82  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=83  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=84  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=85  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=86  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=87  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=88  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=89  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=90  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=91  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=92  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=93  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=94  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=95  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=96  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=97  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=98  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=99  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=100  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=101  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=102  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=103  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1049  ref=null  Extra=Using where; Using index
```

3. `claimJobs`

```
id=1  select_type=PRIMARY  table=d  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Table function: json_table; Using where
id=1  select_type=PRIMARY  table=j  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=*any*.d.id  Extra=
id=2  select_type=SUBQUERY  table=null  type=null  possible_keys=null  key=null  key_len=null  ref=null  Extra=Impossible WHERE
```

4. `readClaimedJobs`

```
id=1  select_type=PRIMARY  table=d  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Table function: json_table; Using where
id=1  select_type=PRIMARY  table=j  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=*any*.d.id  Extra=
id=1  select_type=PRIMARY  table=h  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=queuert_bench.j.chain_id  Extra=
id=2  select_type=DEPENDENT SUBQUERY  table=jb  type=ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=queuert_bench.j.id  Extra=
```

## completeJobs/default

1. `lockCompletedJobs`

```
id=1  select_type=PRIMARY  table=d  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Table function: json_table; Using where
id=1  select_type=PRIMARY  table=j  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=*any*.d.id  Extra=
id=1  select_type=PRIMARY  table=h  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=queuert_bench.j.chain_id  Extra=
id=2  select_type=SUBQUERY  table=null  type=null  possible_keys=null  key=null  key_len=null  ref=null  Extra=Impossible WHERE
```

2. `completeJobs`

```
id=1  select_type=PRIMARY  table=d  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Table function: json_table; Using where
id=1  select_type=PRIMARY  table=j  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=*any*.d.job_id  Extra=
id=1  select_type=PRIMARY  table=h  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=queuert_bench.j.chain_id  Extra=Using where
id=2  select_type=SUBQUERY  table=null  type=null  possible_keys=null  key=null  key_len=null  ref=null  Extra=Impossible WHERE
```

## completeJobs/batch100

1. `lockCompletedJobs`

```
id=1  select_type=PRIMARY  table=d  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Table function: json_table; Using where
id=1  select_type=PRIMARY  table=j  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=*any*.d.id  Extra=
id=1  select_type=PRIMARY  table=h  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=queuert_bench.j.chain_id  Extra=
id=2  select_type=SUBQUERY  table=null  type=null  possible_keys=null  key=null  key_len=null  ref=null  Extra=Impossible WHERE
```

2. `completeJobs`

```
id=1  select_type=PRIMARY  table=d  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Table function: json_table; Using where
id=1  select_type=PRIMARY  table=j  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=*any*.d.job_id  Extra=
id=1  select_type=PRIMARY  table=h  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=queuert_bench.j.chain_id  Extra=Using where
id=2  select_type=SUBQUERY  table=null  type=null  possible_keys=null  key=null  key_len=null  ref=null  Extra=Impossible WHERE
```

## getStartAttemptDelayMs/default

No query plans.

## getStartAttemptDelayMs/batch100

No query plans.

## rescheduleJobs/default

1. `lockJobsForWrite`

```
id=1  select_type=PRIMARY  table=d  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Table function: json_table; Using where
id=1  select_type=PRIMARY  table=j  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=*any*.d.id  Extra=
id=2  select_type=SUBQUERY  table=null  type=null  possible_keys=null  key=null  key_len=null  ref=null  Extra=Impossible WHERE
```

2. `rescheduleJobs`

```
id=1  select_type=PRIMARY  table=d  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Table function: json_table; Using where
id=1  select_type=PRIMARY  table=j  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=*any*.d.job_id  Extra=
id=2  select_type=SUBQUERY  table=null  type=null  possible_keys=null  key=null  key_len=null  ref=null  Extra=Impossible WHERE
```

3. `getJobs`

```
id=1  select_type=SIMPLE  table=d  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Table function: json_table; Using where
id=1  select_type=SIMPLE  table=j  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=*any*.d.id  Extra=
id=1  select_type=SIMPLE  table=h  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=queuert_bench.j.chain_id  Extra=
```

## rescheduleJobs/batch100

1. `lockJobsForWrite`

```
id=1  select_type=PRIMARY  table=d  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Table function: json_table; Using where
id=1  select_type=PRIMARY  table=j  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=*any*.d.id  Extra=
id=2  select_type=SUBQUERY  table=null  type=null  possible_keys=null  key=null  key_len=null  ref=null  Extra=Impossible WHERE
```

2. `rescheduleJobs`

```
id=1  select_type=PRIMARY  table=d  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Table function: json_table; Using where
id=1  select_type=PRIMARY  table=j  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=*any*.d.job_id  Extra=
id=2  select_type=SUBQUERY  table=null  type=null  possible_keys=null  key=null  key_len=null  ref=null  Extra=Impossible WHERE
```

3. `getJobs`

```
id=1  select_type=SIMPLE  table=d  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Table function: json_table; Using where
id=1  select_type=SIMPLE  table=j  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=*any*.d.id  Extra=
id=1  select_type=SIMPLE  table=h  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=queuert_bench.j.chain_id  Extra=
```

## deleteChains/default

1. `lockDeletedChains`

```
id=1  select_type=SIMPLE  table=d  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Table function: json_table; Using where
id=1  select_type=SIMPLE  table=m  type=ref  possible_keys=queuert_chain_index_idx  key=queuert_chain_index_idx  key_len=36  ref=*any*.d.id  Extra=
id=1  select_type=SIMPLE  table=jb  type=ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=queuert_bench.m.id  Extra=
```

2. `deleteChainJobs`

```
id=1  select_type=PRIMARY  table=d  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Table function: json_table; Using where
id=1  select_type=PRIMARY  table=j  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=*any*.d.id  Extra=
id=1  select_type=PRIMARY  table=jb  type=ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=*any*.d.id  Extra=
id=2  select_type=SUBQUERY  table=null  type=null  possible_keys=null  key=null  key_len=null  ref=null  Extra=Impossible WHERE
```

## deleteChains/multiJob

1. `lockDeletedChains`

```
id=1  select_type=SIMPLE  table=d  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Table function: json_table; Using where
id=1  select_type=SIMPLE  table=m  type=ref  possible_keys=queuert_chain_index_idx  key=queuert_chain_index_idx  key_len=36  ref=*any*.d.id  Extra=
id=1  select_type=SIMPLE  table=jb  type=ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=queuert_bench.m.id  Extra=
```

2. `deleteChainJobs`

```
id=1  select_type=PRIMARY  table=d  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Table function: json_table; Using where
id=1  select_type=PRIMARY  table=j  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=*any*.d.id  Extra=
id=1  select_type=PRIMARY  table=jb  type=ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=*any*.d.id  Extra=
id=2  select_type=SUBQUERY  table=null  type=null  possible_keys=null  key=null  key_len=null  ref=null  Extra=Impossible WHERE
```

## deleteChains/batch100

1. `lockDeletedChains`

```
id=1  select_type=SIMPLE  table=d  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Table function: json_table; Using where
id=1  select_type=SIMPLE  table=m  type=ref  possible_keys=queuert_chain_index_idx  key=queuert_chain_index_idx  key_len=36  ref=*any*.d.id  Extra=
id=1  select_type=SIMPLE  table=jb  type=ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=queuert_bench.m.id  Extra=
```

2. `deleteChainJobs`

```
id=1  select_type=PRIMARY  table=d  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Table function: json_table; Using where
id=1  select_type=PRIMARY  table=j  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=*any*.d.id  Extra=
id=1  select_type=PRIMARY  table=jb  type=ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=*any*.d.id  Extra=
id=2  select_type=SUBQUERY  table=null  type=null  possible_keys=null  key=null  key_len=null  ref=null  Extra=Impossible WHERE
```

## getChainTypeNames/default

1. `getChainTypeNames`

```
id=1  select_type=SIMPLE  table=queuert_job  type=range  possible_keys=null  key=queuert_chain_idx  key_len=1026  ref=null  Extra=Using where; Using index for group-by
```

## getJobTypeNames/default

1. `getJobTypeNames`

```
id=1  select_type=SIMPLE  table=queuert_job  type=range  possible_keys=null  key=queuert_job_failing_idx  key_len=1022  ref=null  Extra=Using index for group-by
```

## countChains/default

1. `dynamic`

```
id=1  select_type=PRIMARY  table=null  type=null  possible_keys=null  key=null  key_len=null  ref=null  Extra=No tables used
id=16  select_type=SUBQUERY  table=<derived17>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=17  select_type=DERIVED  table=h  type=ref  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1041  ref=const,const  Extra=Using where; Using index
id=14  select_type=SUBQUERY  table=<derived15>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=15  select_type=DERIVED  table=h  type=ref  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1041  ref=const,const  Extra=Using where; Using index
id=12  select_type=SUBQUERY  table=<derived13>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=13  select_type=DERIVED  table=h  type=ref  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1041  ref=const,const  Extra=Using where; Using index
id=10  select_type=SUBQUERY  table=<derived11>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=11  select_type=DERIVED  table=h  type=ref  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1041  ref=const,const  Extra=Using where; Using index
id=8  select_type=SUBQUERY  table=<derived9>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=9  select_type=DERIVED  table=h  type=ref  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1041  ref=const,const  Extra=Using where; Using index
id=6  select_type=SUBQUERY  table=<derived7>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=7  select_type=DERIVED  table=h  type=ref  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1041  ref=const,const  Extra=Using where; Using index
id=4  select_type=SUBQUERY  table=<derived5>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=5  select_type=DERIVED  table=h  type=ref  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1041  ref=const,const  Extra=Using where; Using index
id=2  select_type=SUBQUERY  table=<derived3>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=3  select_type=DERIVED  table=h  type=ref  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1041  ref=const,const  Extra=Using where; Using index
```

## countChains/overdue

1. `dynamic`

```
id=1  select_type=PRIMARY  table=null  type=null  possible_keys=null  key=null  key_len=null  ref=null  Extra=No tables used
id=8  select_type=SUBQUERY  table=<derived9>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=9  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=6  select_type=SUBQUERY  table=<derived7>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=7  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=4  select_type=SUBQUERY  table=<derived5>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=5  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=2  select_type=SUBQUERY  table=<derived3>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=3  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1049  ref=null  Extra=Using where; Using index
```

## countChains/batch100

1. `dynamic`

```
id=1  select_type=PRIMARY  table=null  type=null  possible_keys=null  key=null  key_len=null  ref=null  Extra=No tables used
id=200  select_type=SUBQUERY  table=<derived201>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=201  select_type=DERIVED  table=h  type=ref  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1041  ref=const,const  Extra=Using where; Using index
id=198  select_type=SUBQUERY  table=<derived199>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=199  select_type=DERIVED  table=h  type=ref  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1041  ref=const,const  Extra=Using where; Using index
id=196  select_type=SUBQUERY  table=<derived197>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=197  select_type=DERIVED  table=h  type=ref  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1041  ref=const,const  Extra=Using where; Using index
id=194  select_type=SUBQUERY  table=<derived195>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=195  select_type=DERIVED  table=h  type=ref  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1041  ref=const,const  Extra=Using where; Using index
id=192  select_type=SUBQUERY  table=<derived193>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=193  select_type=DERIVED  table=h  type=ref  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1041  ref=const,const  Extra=Using where; Using index
id=190  select_type=SUBQUERY  table=<derived191>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=191  select_type=DERIVED  table=h  type=ref  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1041  ref=const,const  Extra=Using where; Using index
id=188  select_type=SUBQUERY  table=<derived189>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=189  select_type=DERIVED  table=h  type=ref  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1041  ref=const,const  Extra=Using where; Using index
id=186  select_type=SUBQUERY  table=<derived187>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=187  select_type=DERIVED  table=h  type=ref  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1041  ref=const,const  Extra=Using where; Using index
id=184  select_type=SUBQUERY  table=<derived185>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=185  select_type=DERIVED  table=h  type=ref  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1041  ref=const,const  Extra=Using where; Using index
id=182  select_type=SUBQUERY  table=<derived183>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=183  select_type=DERIVED  table=h  type=ref  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1041  ref=const,const  Extra=Using where; Using index
id=180  select_type=SUBQUERY  table=<derived181>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=181  select_type=DERIVED  table=h  type=ref  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1041  ref=const,const  Extra=Using where; Using index
id=178  select_type=SUBQUERY  table=<derived179>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=179  select_type=DERIVED  table=h  type=ref  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1041  ref=const,const  Extra=Using where; Using index
id=176  select_type=SUBQUERY  table=<derived177>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=177  select_type=DERIVED  table=h  type=ref  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1041  ref=const,const  Extra=Using where; Using index
id=174  select_type=SUBQUERY  table=<derived175>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=175  select_type=DERIVED  table=h  type=ref  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1041  ref=const,const  Extra=Using where; Using index
id=172  select_type=SUBQUERY  table=<derived173>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=173  select_type=DERIVED  table=h  type=ref  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1041  ref=const,const  Extra=Using where; Using index
id=170  select_type=SUBQUERY  table=<derived171>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=171  select_type=DERIVED  table=h  type=ref  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1041  ref=const,const  Extra=Using where; Using index
id=168  select_type=SUBQUERY  table=<derived169>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=169  select_type=DERIVED  table=h  type=ref  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1041  ref=const,const  Extra=Using where; Using index
id=166  select_type=SUBQUERY  table=<derived167>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=167  select_type=DERIVED  table=h  type=ref  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1041  ref=const,const  Extra=Using where; Using index
id=164  select_type=SUBQUERY  table=<derived165>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=165  select_type=DERIVED  table=h  type=ref  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1041  ref=const,const  Extra=Using where; Using index
id=162  select_type=SUBQUERY  table=<derived163>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=163  select_type=DERIVED  table=h  type=ref  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1041  ref=const,const  Extra=Using where; Using index
id=160  select_type=SUBQUERY  table=<derived161>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=161  select_type=DERIVED  table=h  type=ref  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1041  ref=const,const  Extra=Using where; Using index
id=158  select_type=SUBQUERY  table=<derived159>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=159  select_type=DERIVED  table=h  type=ref  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1041  ref=const,const  Extra=Using where; Using index
id=156  select_type=SUBQUERY  table=<derived157>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=157  select_type=DERIVED  table=h  type=ref  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1041  ref=const,const  Extra=Using where; Using index
id=154  select_type=SUBQUERY  table=<derived155>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=155  select_type=DERIVED  table=h  type=ref  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1041  ref=const,const  Extra=Using where; Using index
id=152  select_type=SUBQUERY  table=<derived153>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=153  select_type=DERIVED  table=h  type=ref  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1041  ref=const,const  Extra=Using where; Using index
id=150  select_type=SUBQUERY  table=<derived151>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=151  select_type=DERIVED  table=h  type=ref  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1041  ref=const,const  Extra=Using where; Using index
id=148  select_type=SUBQUERY  table=<derived149>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=149  select_type=DERIVED  table=h  type=ref  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1041  ref=const,const  Extra=Using where; Using index
id=146  select_type=SUBQUERY  table=<derived147>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=147  select_type=DERIVED  table=h  type=ref  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1041  ref=const,const  Extra=Using where; Using index
id=144  select_type=SUBQUERY  table=<derived145>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=145  select_type=DERIVED  table=h  type=ref  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1041  ref=const,const  Extra=Using where; Using index
id=142  select_type=SUBQUERY  table=<derived143>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=143  select_type=DERIVED  table=h  type=ref  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1041  ref=const,const  Extra=Using where; Using index
id=140  select_type=SUBQUERY  table=<derived141>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=141  select_type=DERIVED  table=h  type=ref  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1041  ref=const,const  Extra=Using where; Using index
id=138  select_type=SUBQUERY  table=<derived139>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=139  select_type=DERIVED  table=h  type=ref  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1041  ref=const,const  Extra=Using where; Using index
id=136  select_type=SUBQUERY  table=<derived137>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=137  select_type=DERIVED  table=h  type=ref  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1041  ref=const,const  Extra=Using where; Using index
id=134  select_type=SUBQUERY  table=<derived135>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=135  select_type=DERIVED  table=h  type=ref  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1041  ref=const,const  Extra=Using where; Using index
id=132  select_type=SUBQUERY  table=<derived133>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=133  select_type=DERIVED  table=h  type=ref  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1041  ref=const,const  Extra=Using where; Using index
id=130  select_type=SUBQUERY  table=<derived131>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=131  select_type=DERIVED  table=h  type=ref  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1041  ref=const,const  Extra=Using where; Using index
id=128  select_type=SUBQUERY  table=<derived129>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=129  select_type=DERIVED  table=h  type=ref  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1041  ref=const,const  Extra=Using where; Using index
id=126  select_type=SUBQUERY  table=<derived127>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=127  select_type=DERIVED  table=h  type=ref  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1041  ref=const,const  Extra=Using where; Using index
id=124  select_type=SUBQUERY  table=<derived125>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=125  select_type=DERIVED  table=h  type=ref  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1041  ref=const,const  Extra=Using where; Using index
id=122  select_type=SUBQUERY  table=<derived123>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=123  select_type=DERIVED  table=h  type=ref  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1041  ref=const,const  Extra=Using where; Using index
id=120  select_type=SUBQUERY  table=<derived121>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=121  select_type=DERIVED  table=h  type=ref  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1041  ref=const,const  Extra=Using where; Using index
id=118  select_type=SUBQUERY  table=<derived119>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=119  select_type=DERIVED  table=h  type=ref  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1041  ref=const,const  Extra=Using where; Using index
id=116  select_type=SUBQUERY  table=<derived117>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=117  select_type=DERIVED  table=h  type=ref  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1041  ref=const,const  Extra=Using where; Using index
id=114  select_type=SUBQUERY  table=<derived115>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=115  select_type=DERIVED  table=h  type=ref  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1041  ref=const,const  Extra=Using where; Using index
id=112  select_type=SUBQUERY  table=<derived113>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=113  select_type=DERIVED  table=h  type=ref  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1041  ref=const,const  Extra=Using where; Using index
id=110  select_type=SUBQUERY  table=<derived111>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=111  select_type=DERIVED  table=h  type=ref  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1041  ref=const,const  Extra=Using where; Using index
id=108  select_type=SUBQUERY  table=<derived109>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=109  select_type=DERIVED  table=h  type=ref  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1041  ref=const,const  Extra=Using where; Using index
id=106  select_type=SUBQUERY  table=<derived107>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=107  select_type=DERIVED  table=h  type=ref  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1041  ref=const,const  Extra=Using where; Using index
id=104  select_type=SUBQUERY  table=<derived105>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=105  select_type=DERIVED  table=h  type=ref  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1041  ref=const,const  Extra=Using where; Using index
id=102  select_type=SUBQUERY  table=<derived103>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=103  select_type=DERIVED  table=h  type=ref  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1041  ref=const,const  Extra=Using where; Using index
id=100  select_type=SUBQUERY  table=<derived101>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=101  select_type=DERIVED  table=h  type=ref  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1041  ref=const,const  Extra=Using where; Using index
id=98  select_type=SUBQUERY  table=<derived99>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=99  select_type=DERIVED  table=h  type=ref  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1041  ref=const,const  Extra=Using where; Using index
id=96  select_type=SUBQUERY  table=<derived97>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=97  select_type=DERIVED  table=h  type=ref  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1041  ref=const,const  Extra=Using where; Using index
id=94  select_type=SUBQUERY  table=<derived95>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=95  select_type=DERIVED  table=h  type=ref  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1041  ref=const,const  Extra=Using where; Using index
id=92  select_type=SUBQUERY  table=<derived93>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=93  select_type=DERIVED  table=h  type=ref  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1041  ref=const,const  Extra=Using where; Using index
id=90  select_type=SUBQUERY  table=<derived91>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=91  select_type=DERIVED  table=h  type=ref  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1041  ref=const,const  Extra=Using where; Using index
id=88  select_type=SUBQUERY  table=<derived89>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=89  select_type=DERIVED  table=h  type=ref  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1041  ref=const,const  Extra=Using where; Using index
id=86  select_type=SUBQUERY  table=<derived87>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=87  select_type=DERIVED  table=h  type=ref  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1041  ref=const,const  Extra=Using where; Using index
id=84  select_type=SUBQUERY  table=<derived85>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=85  select_type=DERIVED  table=h  type=ref  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1041  ref=const,const  Extra=Using where; Using index
id=82  select_type=SUBQUERY  table=<derived83>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=83  select_type=DERIVED  table=h  type=ref  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1041  ref=const,const  Extra=Using where; Using index
id=80  select_type=SUBQUERY  table=<derived81>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=81  select_type=DERIVED  table=h  type=ref  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1041  ref=const,const  Extra=Using where; Using index
id=78  select_type=SUBQUERY  table=<derived79>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=79  select_type=DERIVED  table=h  type=ref  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1041  ref=const,const  Extra=Using where; Using index
id=76  select_type=SUBQUERY  table=<derived77>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=77  select_type=DERIVED  table=h  type=ref  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1041  ref=const,const  Extra=Using where; Using index
id=74  select_type=SUBQUERY  table=<derived75>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=75  select_type=DERIVED  table=h  type=ref  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1041  ref=const,const  Extra=Using where; Using index
id=72  select_type=SUBQUERY  table=<derived73>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=73  select_type=DERIVED  table=h  type=ref  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1041  ref=const,const  Extra=Using where; Using index
id=70  select_type=SUBQUERY  table=<derived71>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=71  select_type=DERIVED  table=h  type=ref  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1041  ref=const,const  Extra=Using where; Using index
id=68  select_type=SUBQUERY  table=<derived69>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=69  select_type=DERIVED  table=h  type=ref  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1041  ref=const,const  Extra=Using where; Using index
id=66  select_type=SUBQUERY  table=<derived67>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=67  select_type=DERIVED  table=h  type=ref  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1041  ref=const,const  Extra=Using where; Using index
id=64  select_type=SUBQUERY  table=<derived65>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=65  select_type=DERIVED  table=h  type=ref  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1041  ref=const,const  Extra=Using where; Using index
id=62  select_type=SUBQUERY  table=<derived63>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=63  select_type=DERIVED  table=h  type=ref  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1041  ref=const,const  Extra=Using where; Using index
id=60  select_type=SUBQUERY  table=<derived61>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=61  select_type=DERIVED  table=h  type=ref  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1041  ref=const,const  Extra=Using where; Using index
id=58  select_type=SUBQUERY  table=<derived59>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=59  select_type=DERIVED  table=h  type=ref  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1041  ref=const,const  Extra=Using where; Using index
id=56  select_type=SUBQUERY  table=<derived57>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=57  select_type=DERIVED  table=h  type=ref  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1041  ref=const,const  Extra=Using where; Using index
id=54  select_type=SUBQUERY  table=<derived55>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=55  select_type=DERIVED  table=h  type=ref  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1041  ref=const,const  Extra=Using where; Using index
id=52  select_type=SUBQUERY  table=<derived53>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=53  select_type=DERIVED  table=h  type=ref  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1041  ref=const,const  Extra=Using where; Using index
id=50  select_type=SUBQUERY  table=<derived51>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=51  select_type=DERIVED  table=h  type=ref  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1041  ref=const,const  Extra=Using where; Using index
id=48  select_type=SUBQUERY  table=<derived49>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=49  select_type=DERIVED  table=h  type=ref  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1041  ref=const,const  Extra=Using where; Using index
id=46  select_type=SUBQUERY  table=<derived47>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=47  select_type=DERIVED  table=h  type=ref  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1041  ref=const,const  Extra=Using where; Using index
id=44  select_type=SUBQUERY  table=<derived45>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=45  select_type=DERIVED  table=h  type=ref  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1041  ref=const,const  Extra=Using where; Using index
id=42  select_type=SUBQUERY  table=<derived43>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=43  select_type=DERIVED  table=h  type=ref  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1041  ref=const,const  Extra=Using where; Using index
id=40  select_type=SUBQUERY  table=<derived41>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=41  select_type=DERIVED  table=h  type=ref  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1041  ref=const,const  Extra=Using where; Using index
id=38  select_type=SUBQUERY  table=<derived39>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=39  select_type=DERIVED  table=h  type=ref  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1041  ref=const,const  Extra=Using where; Using index
id=36  select_type=SUBQUERY  table=<derived37>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=37  select_type=DERIVED  table=h  type=ref  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1041  ref=const,const  Extra=Using where; Using index
id=34  select_type=SUBQUERY  table=<derived35>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=35  select_type=DERIVED  table=h  type=ref  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1041  ref=const,const  Extra=Using where; Using index
id=32  select_type=SUBQUERY  table=<derived33>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=33  select_type=DERIVED  table=h  type=ref  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1041  ref=const,const  Extra=Using where; Using index
id=30  select_type=SUBQUERY  table=<derived31>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=31  select_type=DERIVED  table=h  type=ref  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1041  ref=const,const  Extra=Using where; Using index
id=28  select_type=SUBQUERY  table=<derived29>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=29  select_type=DERIVED  table=h  type=ref  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1041  ref=const,const  Extra=Using where; Using index
id=26  select_type=SUBQUERY  table=<derived27>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=27  select_type=DERIVED  table=h  type=ref  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1041  ref=const,const  Extra=Using where; Using index
id=24  select_type=SUBQUERY  table=<derived25>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=25  select_type=DERIVED  table=h  type=ref  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1041  ref=const,const  Extra=Using where; Using index
id=22  select_type=SUBQUERY  table=<derived23>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=23  select_type=DERIVED  table=h  type=ref  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1041  ref=const,const  Extra=Using where; Using index
id=20  select_type=SUBQUERY  table=<derived21>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=21  select_type=DERIVED  table=h  type=ref  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1041  ref=const,const  Extra=Using where; Using index
id=18  select_type=SUBQUERY  table=<derived19>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=19  select_type=DERIVED  table=h  type=ref  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1041  ref=const,const  Extra=Using where; Using index
id=16  select_type=SUBQUERY  table=<derived17>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=17  select_type=DERIVED  table=h  type=ref  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1041  ref=const,const  Extra=Using where; Using index
id=14  select_type=SUBQUERY  table=<derived15>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=15  select_type=DERIVED  table=h  type=ref  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1041  ref=const,const  Extra=Using where; Using index
id=12  select_type=SUBQUERY  table=<derived13>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=13  select_type=DERIVED  table=h  type=ref  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1041  ref=const,const  Extra=Using where; Using index
id=10  select_type=SUBQUERY  table=<derived11>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=11  select_type=DERIVED  table=h  type=ref  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1041  ref=const,const  Extra=Using where; Using index
id=8  select_type=SUBQUERY  table=<derived9>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=9  select_type=DERIVED  table=h  type=ref  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1041  ref=const,const  Extra=Using where; Using index
id=6  select_type=SUBQUERY  table=<derived7>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=7  select_type=DERIVED  table=h  type=ref  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1041  ref=const,const  Extra=Using where; Using index
id=4  select_type=SUBQUERY  table=<derived5>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=5  select_type=DERIVED  table=h  type=ref  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1041  ref=const,const  Extra=Using where; Using index
id=2  select_type=SUBQUERY  table=<derived3>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=3  select_type=DERIVED  table=h  type=ref  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1041  ref=const,const  Extra=Using where; Using index
```

## countChains/overdueBatch100

1. `dynamic`

```
id=1  select_type=PRIMARY  table=null  type=null  possible_keys=null  key=null  key_len=null  ref=null  Extra=No tables used
id=200  select_type=SUBQUERY  table=<derived201>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=201  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=198  select_type=SUBQUERY  table=<derived199>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=199  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=196  select_type=SUBQUERY  table=<derived197>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=197  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=194  select_type=SUBQUERY  table=<derived195>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=195  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=192  select_type=SUBQUERY  table=<derived193>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=193  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=190  select_type=SUBQUERY  table=<derived191>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=191  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=188  select_type=SUBQUERY  table=<derived189>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=189  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=186  select_type=SUBQUERY  table=<derived187>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=187  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=184  select_type=SUBQUERY  table=<derived185>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=185  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=182  select_type=SUBQUERY  table=<derived183>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=183  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=180  select_type=SUBQUERY  table=<derived181>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=181  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=178  select_type=SUBQUERY  table=<derived179>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=179  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=176  select_type=SUBQUERY  table=<derived177>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=177  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=174  select_type=SUBQUERY  table=<derived175>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=175  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=172  select_type=SUBQUERY  table=<derived173>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=173  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=170  select_type=SUBQUERY  table=<derived171>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=171  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=168  select_type=SUBQUERY  table=<derived169>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=169  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=166  select_type=SUBQUERY  table=<derived167>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=167  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=164  select_type=SUBQUERY  table=<derived165>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=165  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=162  select_type=SUBQUERY  table=<derived163>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=163  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=160  select_type=SUBQUERY  table=<derived161>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=161  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=158  select_type=SUBQUERY  table=<derived159>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=159  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=156  select_type=SUBQUERY  table=<derived157>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=157  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=154  select_type=SUBQUERY  table=<derived155>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=155  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=152  select_type=SUBQUERY  table=<derived153>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=153  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=150  select_type=SUBQUERY  table=<derived151>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=151  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=148  select_type=SUBQUERY  table=<derived149>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=149  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=146  select_type=SUBQUERY  table=<derived147>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=147  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=144  select_type=SUBQUERY  table=<derived145>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=145  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=142  select_type=SUBQUERY  table=<derived143>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=143  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=140  select_type=SUBQUERY  table=<derived141>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=141  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=138  select_type=SUBQUERY  table=<derived139>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=139  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=136  select_type=SUBQUERY  table=<derived137>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=137  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=134  select_type=SUBQUERY  table=<derived135>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=135  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=132  select_type=SUBQUERY  table=<derived133>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=133  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=130  select_type=SUBQUERY  table=<derived131>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=131  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=128  select_type=SUBQUERY  table=<derived129>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=129  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=126  select_type=SUBQUERY  table=<derived127>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=127  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=124  select_type=SUBQUERY  table=<derived125>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=125  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=122  select_type=SUBQUERY  table=<derived123>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=123  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=120  select_type=SUBQUERY  table=<derived121>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=121  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=118  select_type=SUBQUERY  table=<derived119>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=119  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=116  select_type=SUBQUERY  table=<derived117>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=117  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=114  select_type=SUBQUERY  table=<derived115>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=115  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=112  select_type=SUBQUERY  table=<derived113>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=113  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=110  select_type=SUBQUERY  table=<derived111>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=111  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=108  select_type=SUBQUERY  table=<derived109>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=109  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=106  select_type=SUBQUERY  table=<derived107>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=107  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=104  select_type=SUBQUERY  table=<derived105>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=105  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=102  select_type=SUBQUERY  table=<derived103>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=103  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=100  select_type=SUBQUERY  table=<derived101>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=101  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=98  select_type=SUBQUERY  table=<derived99>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=99  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=96  select_type=SUBQUERY  table=<derived97>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=97  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=94  select_type=SUBQUERY  table=<derived95>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=95  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=92  select_type=SUBQUERY  table=<derived93>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=93  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=90  select_type=SUBQUERY  table=<derived91>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=91  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=88  select_type=SUBQUERY  table=<derived89>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=89  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=86  select_type=SUBQUERY  table=<derived87>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=87  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=84  select_type=SUBQUERY  table=<derived85>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=85  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=82  select_type=SUBQUERY  table=<derived83>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=83  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=80  select_type=SUBQUERY  table=<derived81>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=81  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=78  select_type=SUBQUERY  table=<derived79>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=79  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=76  select_type=SUBQUERY  table=<derived77>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=77  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=74  select_type=SUBQUERY  table=<derived75>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=75  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=72  select_type=SUBQUERY  table=<derived73>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=73  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=70  select_type=SUBQUERY  table=<derived71>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=71  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=68  select_type=SUBQUERY  table=<derived69>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=69  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=66  select_type=SUBQUERY  table=<derived67>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=67  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=64  select_type=SUBQUERY  table=<derived65>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=65  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=62  select_type=SUBQUERY  table=<derived63>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=63  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=60  select_type=SUBQUERY  table=<derived61>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=61  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=58  select_type=SUBQUERY  table=<derived59>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=59  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=56  select_type=SUBQUERY  table=<derived57>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=57  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=54  select_type=SUBQUERY  table=<derived55>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=55  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=52  select_type=SUBQUERY  table=<derived53>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=53  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=50  select_type=SUBQUERY  table=<derived51>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=51  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=48  select_type=SUBQUERY  table=<derived49>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=49  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=46  select_type=SUBQUERY  table=<derived47>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=47  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=44  select_type=SUBQUERY  table=<derived45>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=45  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=42  select_type=SUBQUERY  table=<derived43>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=43  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=40  select_type=SUBQUERY  table=<derived41>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=41  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=38  select_type=SUBQUERY  table=<derived39>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=39  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=36  select_type=SUBQUERY  table=<derived37>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=37  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=34  select_type=SUBQUERY  table=<derived35>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=35  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=32  select_type=SUBQUERY  table=<derived33>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=33  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=30  select_type=SUBQUERY  table=<derived31>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=31  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=28  select_type=SUBQUERY  table=<derived29>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=29  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=26  select_type=SUBQUERY  table=<derived27>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=27  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=24  select_type=SUBQUERY  table=<derived25>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=25  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=22  select_type=SUBQUERY  table=<derived23>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=23  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=20  select_type=SUBQUERY  table=<derived21>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=21  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=18  select_type=SUBQUERY  table=<derived19>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=19  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=16  select_type=SUBQUERY  table=<derived17>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=17  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=14  select_type=SUBQUERY  table=<derived15>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=15  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=12  select_type=SUBQUERY  table=<derived13>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=13  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=10  select_type=SUBQUERY  table=<derived11>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=11  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=8  select_type=SUBQUERY  table=<derived9>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=9  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=6  select_type=SUBQUERY  table=<derived7>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=7  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=4  select_type=SUBQUERY  table=<derived5>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=5  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=2  select_type=SUBQUERY  table=<derived3>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=3  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1049  ref=null  Extra=Using where; Using index
```

## countJobs/default

1. `dynamic`

```
id=1  select_type=PRIMARY  table=null  type=null  possible_keys=null  key=null  key_len=null  ref=null  Extra=No tables used
id=32  select_type=SUBQUERY  table=<derived33>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=33  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=30  select_type=SUBQUERY  table=<derived31>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=31  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=28  select_type=SUBQUERY  table=<derived29>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=29  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=26  select_type=SUBQUERY  table=<derived27>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=27  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=24  select_type=SUBQUERY  table=<derived25>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=25  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=22  select_type=SUBQUERY  table=<derived23>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=23  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=20  select_type=SUBQUERY  table=<derived21>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=21  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=18  select_type=SUBQUERY  table=<derived19>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=19  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=16  select_type=SUBQUERY  table=<derived17>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=17  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=14  select_type=SUBQUERY  table=<derived15>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=15  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=12  select_type=SUBQUERY  table=<derived13>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=13  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=10  select_type=SUBQUERY  table=<derived11>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=11  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=8  select_type=SUBQUERY  table=<derived9>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=9  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=6  select_type=SUBQUERY  table=<derived7>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=7  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=4  select_type=SUBQUERY  table=<derived5>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=5  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=2  select_type=SUBQUERY  table=<derived3>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=3  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
```

## countJobs/failing

1. `dynamic`

```
id=1  select_type=PRIMARY  table=null  type=null  possible_keys=null  key=null  key_len=null  ref=null  Extra=No tables used
id=8  select_type=SUBQUERY  table=<derived9>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=9  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=6  select_type=SUBQUERY  table=<derived7>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=7  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=4  select_type=SUBQUERY  table=<derived5>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=5  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=2  select_type=SUBQUERY  table=<derived3>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=3  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
```

## countJobs/due

1. `dynamic`

```
id=1  select_type=PRIMARY  table=null  type=null  possible_keys=null  key=null  key_len=null  ref=null  Extra=No tables used
id=6  select_type=SUBQUERY  table=<derived7>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=7  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=4  select_type=SUBQUERY  table=<derived5>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=5  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1049  ref=null  Extra=Using where; Using index
id=2  select_type=SUBQUERY  table=<derived3>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=3  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1049  ref=null  Extra=Using where; Using index
```

## countJobs/batch100

1. `dynamic`

```
id=1  select_type=PRIMARY  table=null  type=null  possible_keys=null  key=null  key_len=null  ref=null  Extra=No tables used
id=200  select_type=SUBQUERY  table=<derived201>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=201  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=198  select_type=SUBQUERY  table=<derived199>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=199  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=196  select_type=SUBQUERY  table=<derived197>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=197  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=194  select_type=SUBQUERY  table=<derived195>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=195  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=192  select_type=SUBQUERY  table=<derived193>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=193  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=190  select_type=SUBQUERY  table=<derived191>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=191  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=188  select_type=SUBQUERY  table=<derived189>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=189  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=186  select_type=SUBQUERY  table=<derived187>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=187  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=184  select_type=SUBQUERY  table=<derived185>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=185  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=182  select_type=SUBQUERY  table=<derived183>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=183  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=180  select_type=SUBQUERY  table=<derived181>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=181  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=178  select_type=SUBQUERY  table=<derived179>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=179  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=176  select_type=SUBQUERY  table=<derived177>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=177  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=174  select_type=SUBQUERY  table=<derived175>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=175  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=172  select_type=SUBQUERY  table=<derived173>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=173  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=170  select_type=SUBQUERY  table=<derived171>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=171  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=168  select_type=SUBQUERY  table=<derived169>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=169  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=166  select_type=SUBQUERY  table=<derived167>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=167  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=164  select_type=SUBQUERY  table=<derived165>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=165  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=162  select_type=SUBQUERY  table=<derived163>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=163  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=160  select_type=SUBQUERY  table=<derived161>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=161  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=158  select_type=SUBQUERY  table=<derived159>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=159  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=156  select_type=SUBQUERY  table=<derived157>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=157  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=154  select_type=SUBQUERY  table=<derived155>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=155  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=152  select_type=SUBQUERY  table=<derived153>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=153  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=150  select_type=SUBQUERY  table=<derived151>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=151  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=148  select_type=SUBQUERY  table=<derived149>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=149  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=146  select_type=SUBQUERY  table=<derived147>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=147  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=144  select_type=SUBQUERY  table=<derived145>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=145  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=142  select_type=SUBQUERY  table=<derived143>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=143  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=140  select_type=SUBQUERY  table=<derived141>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=141  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=138  select_type=SUBQUERY  table=<derived139>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=139  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=136  select_type=SUBQUERY  table=<derived137>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=137  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=134  select_type=SUBQUERY  table=<derived135>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=135  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=132  select_type=SUBQUERY  table=<derived133>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=133  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=130  select_type=SUBQUERY  table=<derived131>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=131  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=128  select_type=SUBQUERY  table=<derived129>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=129  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=126  select_type=SUBQUERY  table=<derived127>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=127  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=124  select_type=SUBQUERY  table=<derived125>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=125  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=122  select_type=SUBQUERY  table=<derived123>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=123  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=120  select_type=SUBQUERY  table=<derived121>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=121  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=118  select_type=SUBQUERY  table=<derived119>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=119  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=116  select_type=SUBQUERY  table=<derived117>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=117  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=114  select_type=SUBQUERY  table=<derived115>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=115  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=112  select_type=SUBQUERY  table=<derived113>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=113  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=110  select_type=SUBQUERY  table=<derived111>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=111  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=108  select_type=SUBQUERY  table=<derived109>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=109  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=106  select_type=SUBQUERY  table=<derived107>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=107  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=104  select_type=SUBQUERY  table=<derived105>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=105  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=102  select_type=SUBQUERY  table=<derived103>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=103  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=100  select_type=SUBQUERY  table=<derived101>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=101  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=98  select_type=SUBQUERY  table=<derived99>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=99  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=96  select_type=SUBQUERY  table=<derived97>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=97  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=94  select_type=SUBQUERY  table=<derived95>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=95  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=92  select_type=SUBQUERY  table=<derived93>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=93  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=90  select_type=SUBQUERY  table=<derived91>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=91  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=88  select_type=SUBQUERY  table=<derived89>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=89  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=86  select_type=SUBQUERY  table=<derived87>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=87  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=84  select_type=SUBQUERY  table=<derived85>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=85  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=82  select_type=SUBQUERY  table=<derived83>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=83  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=80  select_type=SUBQUERY  table=<derived81>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=81  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=78  select_type=SUBQUERY  table=<derived79>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=79  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=76  select_type=SUBQUERY  table=<derived77>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=77  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=74  select_type=SUBQUERY  table=<derived75>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=75  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=72  select_type=SUBQUERY  table=<derived73>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=73  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=70  select_type=SUBQUERY  table=<derived71>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=71  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=68  select_type=SUBQUERY  table=<derived69>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=69  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=66  select_type=SUBQUERY  table=<derived67>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=67  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=64  select_type=SUBQUERY  table=<derived65>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=65  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=62  select_type=SUBQUERY  table=<derived63>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=63  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=60  select_type=SUBQUERY  table=<derived61>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=61  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=58  select_type=SUBQUERY  table=<derived59>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=59  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=56  select_type=SUBQUERY  table=<derived57>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=57  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=54  select_type=SUBQUERY  table=<derived55>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=55  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=52  select_type=SUBQUERY  table=<derived53>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=53  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=50  select_type=SUBQUERY  table=<derived51>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=51  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=48  select_type=SUBQUERY  table=<derived49>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=49  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=46  select_type=SUBQUERY  table=<derived47>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=47  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=44  select_type=SUBQUERY  table=<derived45>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=45  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=42  select_type=SUBQUERY  table=<derived43>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=43  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=40  select_type=SUBQUERY  table=<derived41>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=41  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=38  select_type=SUBQUERY  table=<derived39>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=39  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=36  select_type=SUBQUERY  table=<derived37>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=37  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=34  select_type=SUBQUERY  table=<derived35>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=35  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=32  select_type=SUBQUERY  table=<derived33>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=33  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=30  select_type=SUBQUERY  table=<derived31>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=31  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=28  select_type=SUBQUERY  table=<derived29>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=29  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=26  select_type=SUBQUERY  table=<derived27>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=27  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=24  select_type=SUBQUERY  table=<derived25>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=25  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=22  select_type=SUBQUERY  table=<derived23>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=23  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=20  select_type=SUBQUERY  table=<derived21>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=21  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=18  select_type=SUBQUERY  table=<derived19>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=19  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=16  select_type=SUBQUERY  table=<derived17>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=17  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=14  select_type=SUBQUERY  table=<derived15>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=15  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=12  select_type=SUBQUERY  table=<derived13>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=13  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=10  select_type=SUBQUERY  table=<derived11>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=11  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=8  select_type=SUBQUERY  table=<derived9>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=9  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=6  select_type=SUBQUERY  table=<derived7>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=7  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=4  select_type=SUBQUERY  table=<derived5>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=5  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=2  select_type=SUBQUERY  table=<derived3>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=3  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
```

## countJobs/failingBatch100

1. `dynamic`

```
id=1  select_type=PRIMARY  table=null  type=null  possible_keys=null  key=null  key_len=null  ref=null  Extra=No tables used
id=200  select_type=SUBQUERY  table=<derived201>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=201  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=198  select_type=SUBQUERY  table=<derived199>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=199  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=196  select_type=SUBQUERY  table=<derived197>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=197  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=194  select_type=SUBQUERY  table=<derived195>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=195  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=192  select_type=SUBQUERY  table=<derived193>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=193  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=190  select_type=SUBQUERY  table=<derived191>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=191  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=188  select_type=SUBQUERY  table=<derived189>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=189  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=186  select_type=SUBQUERY  table=<derived187>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=187  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=184  select_type=SUBQUERY  table=<derived185>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=185  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=182  select_type=SUBQUERY  table=<derived183>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=183  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=180  select_type=SUBQUERY  table=<derived181>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=181  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=178  select_type=SUBQUERY  table=<derived179>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=179  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=176  select_type=SUBQUERY  table=<derived177>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=177  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=174  select_type=SUBQUERY  table=<derived175>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=175  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=172  select_type=SUBQUERY  table=<derived173>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=173  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=170  select_type=SUBQUERY  table=<derived171>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=171  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=168  select_type=SUBQUERY  table=<derived169>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=169  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=166  select_type=SUBQUERY  table=<derived167>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=167  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=164  select_type=SUBQUERY  table=<derived165>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=165  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=162  select_type=SUBQUERY  table=<derived163>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=163  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=160  select_type=SUBQUERY  table=<derived161>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=161  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=158  select_type=SUBQUERY  table=<derived159>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=159  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=156  select_type=SUBQUERY  table=<derived157>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=157  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=154  select_type=SUBQUERY  table=<derived155>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=155  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=152  select_type=SUBQUERY  table=<derived153>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=153  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=150  select_type=SUBQUERY  table=<derived151>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=151  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=148  select_type=SUBQUERY  table=<derived149>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=149  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=146  select_type=SUBQUERY  table=<derived147>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=147  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=144  select_type=SUBQUERY  table=<derived145>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=145  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=142  select_type=SUBQUERY  table=<derived143>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=143  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=140  select_type=SUBQUERY  table=<derived141>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=141  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=138  select_type=SUBQUERY  table=<derived139>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=139  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=136  select_type=SUBQUERY  table=<derived137>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=137  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=134  select_type=SUBQUERY  table=<derived135>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=135  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=132  select_type=SUBQUERY  table=<derived133>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=133  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=130  select_type=SUBQUERY  table=<derived131>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=131  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=128  select_type=SUBQUERY  table=<derived129>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=129  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=126  select_type=SUBQUERY  table=<derived127>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=127  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=124  select_type=SUBQUERY  table=<derived125>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=125  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=122  select_type=SUBQUERY  table=<derived123>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=123  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=120  select_type=SUBQUERY  table=<derived121>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=121  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=118  select_type=SUBQUERY  table=<derived119>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=119  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=116  select_type=SUBQUERY  table=<derived117>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=117  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=114  select_type=SUBQUERY  table=<derived115>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=115  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=112  select_type=SUBQUERY  table=<derived113>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=113  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=110  select_type=SUBQUERY  table=<derived111>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=111  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=108  select_type=SUBQUERY  table=<derived109>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=109  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=106  select_type=SUBQUERY  table=<derived107>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=107  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=104  select_type=SUBQUERY  table=<derived105>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=105  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=102  select_type=SUBQUERY  table=<derived103>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=103  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=100  select_type=SUBQUERY  table=<derived101>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=101  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=98  select_type=SUBQUERY  table=<derived99>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=99  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=96  select_type=SUBQUERY  table=<derived97>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=97  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=94  select_type=SUBQUERY  table=<derived95>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=95  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=92  select_type=SUBQUERY  table=<derived93>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=93  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=90  select_type=SUBQUERY  table=<derived91>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=91  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=88  select_type=SUBQUERY  table=<derived89>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=89  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=86  select_type=SUBQUERY  table=<derived87>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=87  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=84  select_type=SUBQUERY  table=<derived85>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=85  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=82  select_type=SUBQUERY  table=<derived83>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=83  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=80  select_type=SUBQUERY  table=<derived81>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=81  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=78  select_type=SUBQUERY  table=<derived79>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=79  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=76  select_type=SUBQUERY  table=<derived77>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=77  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=74  select_type=SUBQUERY  table=<derived75>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=75  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=72  select_type=SUBQUERY  table=<derived73>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=73  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=70  select_type=SUBQUERY  table=<derived71>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=71  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=68  select_type=SUBQUERY  table=<derived69>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=69  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=66  select_type=SUBQUERY  table=<derived67>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=67  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=64  select_type=SUBQUERY  table=<derived65>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=65  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=62  select_type=SUBQUERY  table=<derived63>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=63  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=60  select_type=SUBQUERY  table=<derived61>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=61  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=58  select_type=SUBQUERY  table=<derived59>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=59  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=56  select_type=SUBQUERY  table=<derived57>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=57  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=54  select_type=SUBQUERY  table=<derived55>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=55  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=52  select_type=SUBQUERY  table=<derived53>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=53  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=50  select_type=SUBQUERY  table=<derived51>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=51  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=48  select_type=SUBQUERY  table=<derived49>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=49  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=46  select_type=SUBQUERY  table=<derived47>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=47  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=44  select_type=SUBQUERY  table=<derived45>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=45  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=42  select_type=SUBQUERY  table=<derived43>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=43  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=40  select_type=SUBQUERY  table=<derived41>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=41  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=38  select_type=SUBQUERY  table=<derived39>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=39  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=36  select_type=SUBQUERY  table=<derived37>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=37  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=34  select_type=SUBQUERY  table=<derived35>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=35  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=32  select_type=SUBQUERY  table=<derived33>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=33  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=30  select_type=SUBQUERY  table=<derived31>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=31  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=28  select_type=SUBQUERY  table=<derived29>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=29  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=26  select_type=SUBQUERY  table=<derived27>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=27  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=24  select_type=SUBQUERY  table=<derived25>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=25  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=22  select_type=SUBQUERY  table=<derived23>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=23  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=20  select_type=SUBQUERY  table=<derived21>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=21  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=18  select_type=SUBQUERY  table=<derived19>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=19  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=16  select_type=SUBQUERY  table=<derived17>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=17  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=14  select_type=SUBQUERY  table=<derived15>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=15  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=12  select_type=SUBQUERY  table=<derived13>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=13  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=10  select_type=SUBQUERY  table=<derived11>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=11  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=8  select_type=SUBQUERY  table=<derived9>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=9  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=6  select_type=SUBQUERY  table=<derived7>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=7  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=4  select_type=SUBQUERY  table=<derived5>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=5  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=2  select_type=SUBQUERY  table=<derived3>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=3  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
```

## countWorkers/default

1. `dynamic`

```
id=1  select_type=PRIMARY  table=null  type=null  possible_keys=null  key=null  key_len=null  ref=null  Extra=No tables used
id=4  select_type=SUBQUERY  table=<derived5>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=5  select_type=DERIVED  table=w  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Using where
id=2  select_type=SUBQUERY  table=<derived3>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=3  select_type=DERIVED  table=w  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Using where
```

## countWorkers/typeName

1. `dynamic`

```
id=1  select_type=PRIMARY  table=null  type=null  possible_keys=null  key=null  key_len=null  ref=null  Extra=No tables used
id=2  select_type=SUBQUERY  table=<derived3>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=3  select_type=DERIVED  table=w  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Using temporary; Using filesort
id=3  select_type=DERIVED  table=wt  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Table function: json_table
```

## countWorkers/batch100

1. `dynamic`

```
id=1  select_type=PRIMARY  table=null  type=null  possible_keys=null  key=null  key_len=null  ref=null  Extra=No tables used
id=2  select_type=SUBQUERY  table=<derived3>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=3  select_type=DERIVED  table=w  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Using temporary; Using filesort
id=3  select_type=DERIVED  table=wt  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Table function: json_table
```

## countWorkerJobs/default

1. `dynamic`

```
id=1  select_type=PRIMARY  table=null  type=null  possible_keys=null  key=null  key_len=null  ref=null  Extra=No tables used
id=8  select_type=SUBQUERY  table=<derived9>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=9  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_attempt_by_idx  key=queuert_job_attempt_by_idx  key_len=55  ref=const,const  Extra=Using where; Using index
id=6  select_type=SUBQUERY  table=<derived7>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=7  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_attempt_by_idx  key=queuert_job_attempt_by_idx  key_len=55  ref=const,const  Extra=Using where; Using index
id=4  select_type=SUBQUERY  table=<derived5>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=5  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_attempt_by_idx  key=queuert_job_attempt_by_idx  key_len=55  ref=const,const  Extra=Using where; Using index
id=2  select_type=SUBQUERY  table=<derived3>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=3  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_attempt_by_idx  key=queuert_job_attempt_by_idx  key_len=55  ref=const,const  Extra=Using where; Using index
```

## countWorkerJobs/batch100

1. `dynamic`

```
id=1  select_type=PRIMARY  table=null  type=null  possible_keys=null  key=null  key_len=null  ref=null  Extra=No tables used
id=200  select_type=SUBQUERY  table=<derived201>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=201  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_attempt_by_idx  key=queuert_job_attempt_by_idx  key_len=55  ref=const,const  Extra=Using where; Using index
id=198  select_type=SUBQUERY  table=<derived199>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=199  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_attempt_by_idx  key=queuert_job_attempt_by_idx  key_len=55  ref=const,const  Extra=Using where; Using index
id=196  select_type=SUBQUERY  table=<derived197>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=197  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_attempt_by_idx  key=queuert_job_attempt_by_idx  key_len=55  ref=const,const  Extra=Using where; Using index
id=194  select_type=SUBQUERY  table=<derived195>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=195  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_attempt_by_idx  key=queuert_job_attempt_by_idx  key_len=55  ref=const,const  Extra=Using where; Using index
id=192  select_type=SUBQUERY  table=<derived193>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=193  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_attempt_by_idx  key=queuert_job_attempt_by_idx  key_len=55  ref=const,const  Extra=Using where; Using index
id=190  select_type=SUBQUERY  table=<derived191>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=191  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_attempt_by_idx  key=queuert_job_attempt_by_idx  key_len=55  ref=const,const  Extra=Using where; Using index
id=188  select_type=SUBQUERY  table=<derived189>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=189  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_attempt_by_idx  key=queuert_job_attempt_by_idx  key_len=55  ref=const,const  Extra=Using where; Using index
id=186  select_type=SUBQUERY  table=<derived187>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=187  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_attempt_by_idx  key=queuert_job_attempt_by_idx  key_len=55  ref=const,const  Extra=Using where; Using index
id=184  select_type=SUBQUERY  table=<derived185>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=185  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_attempt_by_idx  key=queuert_job_attempt_by_idx  key_len=55  ref=const,const  Extra=Using where; Using index
id=182  select_type=SUBQUERY  table=<derived183>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=183  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_attempt_by_idx  key=queuert_job_attempt_by_idx  key_len=55  ref=const,const  Extra=Using where; Using index
id=180  select_type=SUBQUERY  table=<derived181>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=181  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_attempt_by_idx  key=queuert_job_attempt_by_idx  key_len=55  ref=const,const  Extra=Using where; Using index
id=178  select_type=SUBQUERY  table=<derived179>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=179  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_attempt_by_idx  key=queuert_job_attempt_by_idx  key_len=55  ref=const,const  Extra=Using where; Using index
id=176  select_type=SUBQUERY  table=<derived177>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=177  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_attempt_by_idx  key=queuert_job_attempt_by_idx  key_len=55  ref=const,const  Extra=Using where; Using index
id=174  select_type=SUBQUERY  table=<derived175>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=175  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_attempt_by_idx  key=queuert_job_attempt_by_idx  key_len=55  ref=const,const  Extra=Using where; Using index
id=172  select_type=SUBQUERY  table=<derived173>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=173  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_attempt_by_idx  key=queuert_job_attempt_by_idx  key_len=55  ref=const,const  Extra=Using where; Using index
id=170  select_type=SUBQUERY  table=<derived171>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=171  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_attempt_by_idx  key=queuert_job_attempt_by_idx  key_len=55  ref=const,const  Extra=Using where; Using index
id=168  select_type=SUBQUERY  table=<derived169>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=169  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_attempt_by_idx  key=queuert_job_attempt_by_idx  key_len=55  ref=const,const  Extra=Using where; Using index
id=166  select_type=SUBQUERY  table=<derived167>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=167  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_attempt_by_idx  key=queuert_job_attempt_by_idx  key_len=55  ref=const,const  Extra=Using where; Using index
id=164  select_type=SUBQUERY  table=<derived165>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=165  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_attempt_by_idx  key=queuert_job_attempt_by_idx  key_len=55  ref=const,const  Extra=Using where; Using index
id=162  select_type=SUBQUERY  table=<derived163>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=163  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_attempt_by_idx  key=queuert_job_attempt_by_idx  key_len=55  ref=const,const  Extra=Using where; Using index
id=160  select_type=SUBQUERY  table=<derived161>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=161  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_attempt_by_idx  key=queuert_job_attempt_by_idx  key_len=55  ref=const,const  Extra=Using where; Using index
id=158  select_type=SUBQUERY  table=<derived159>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=159  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_attempt_by_idx  key=queuert_job_attempt_by_idx  key_len=55  ref=const,const  Extra=Using where; Using index
id=156  select_type=SUBQUERY  table=<derived157>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=157  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_attempt_by_idx  key=queuert_job_attempt_by_idx  key_len=55  ref=const,const  Extra=Using where; Using index
id=154  select_type=SUBQUERY  table=<derived155>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=155  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_attempt_by_idx  key=queuert_job_attempt_by_idx  key_len=55  ref=const,const  Extra=Using where; Using index
id=152  select_type=SUBQUERY  table=<derived153>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=153  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_attempt_by_idx  key=queuert_job_attempt_by_idx  key_len=55  ref=const,const  Extra=Using where; Using index
id=150  select_type=SUBQUERY  table=<derived151>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=151  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_attempt_by_idx  key=queuert_job_attempt_by_idx  key_len=55  ref=const,const  Extra=Using where; Using index
id=148  select_type=SUBQUERY  table=<derived149>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=149  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_attempt_by_idx  key=queuert_job_attempt_by_idx  key_len=55  ref=const,const  Extra=Using where; Using index
id=146  select_type=SUBQUERY  table=<derived147>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=147  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_attempt_by_idx  key=queuert_job_attempt_by_idx  key_len=55  ref=const,const  Extra=Using where; Using index
id=144  select_type=SUBQUERY  table=<derived145>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=145  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_attempt_by_idx  key=queuert_job_attempt_by_idx  key_len=55  ref=const,const  Extra=Using where; Using index
id=142  select_type=SUBQUERY  table=<derived143>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=143  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_attempt_by_idx  key=queuert_job_attempt_by_idx  key_len=55  ref=const,const  Extra=Using where; Using index
id=140  select_type=SUBQUERY  table=<derived141>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=141  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_attempt_by_idx  key=queuert_job_attempt_by_idx  key_len=55  ref=const,const  Extra=Using where; Using index
id=138  select_type=SUBQUERY  table=<derived139>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=139  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_attempt_by_idx  key=queuert_job_attempt_by_idx  key_len=55  ref=const,const  Extra=Using where; Using index
id=136  select_type=SUBQUERY  table=<derived137>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=137  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_attempt_by_idx  key=queuert_job_attempt_by_idx  key_len=55  ref=const,const  Extra=Using where; Using index
id=134  select_type=SUBQUERY  table=<derived135>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=135  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_attempt_by_idx  key=queuert_job_attempt_by_idx  key_len=55  ref=const,const  Extra=Using where; Using index
id=132  select_type=SUBQUERY  table=<derived133>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=133  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_attempt_by_idx  key=queuert_job_attempt_by_idx  key_len=55  ref=const,const  Extra=Using where; Using index
id=130  select_type=SUBQUERY  table=<derived131>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=131  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_attempt_by_idx  key=queuert_job_attempt_by_idx  key_len=55  ref=const,const  Extra=Using where; Using index
id=128  select_type=SUBQUERY  table=<derived129>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=129  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_attempt_by_idx  key=queuert_job_attempt_by_idx  key_len=55  ref=const,const  Extra=Using where; Using index
id=126  select_type=SUBQUERY  table=<derived127>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=127  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_attempt_by_idx  key=queuert_job_attempt_by_idx  key_len=55  ref=const,const  Extra=Using where; Using index
id=124  select_type=SUBQUERY  table=<derived125>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=125  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_attempt_by_idx  key=queuert_job_attempt_by_idx  key_len=55  ref=const,const  Extra=Using where; Using index
id=122  select_type=SUBQUERY  table=<derived123>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=123  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_attempt_by_idx  key=queuert_job_attempt_by_idx  key_len=55  ref=const,const  Extra=Using where; Using index
id=120  select_type=SUBQUERY  table=<derived121>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=121  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_attempt_by_idx  key=queuert_job_attempt_by_idx  key_len=55  ref=const,const  Extra=Using where; Using index
id=118  select_type=SUBQUERY  table=<derived119>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=119  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_attempt_by_idx  key=queuert_job_attempt_by_idx  key_len=55  ref=const,const  Extra=Using where; Using index
id=116  select_type=SUBQUERY  table=<derived117>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=117  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_attempt_by_idx  key=queuert_job_attempt_by_idx  key_len=55  ref=const,const  Extra=Using where; Using index
id=114  select_type=SUBQUERY  table=<derived115>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=115  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_attempt_by_idx  key=queuert_job_attempt_by_idx  key_len=55  ref=const,const  Extra=Using where; Using index
id=112  select_type=SUBQUERY  table=<derived113>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=113  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_attempt_by_idx  key=queuert_job_attempt_by_idx  key_len=55  ref=const,const  Extra=Using where; Using index
id=110  select_type=SUBQUERY  table=<derived111>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=111  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_attempt_by_idx  key=queuert_job_attempt_by_idx  key_len=55  ref=const,const  Extra=Using where; Using index
id=108  select_type=SUBQUERY  table=<derived109>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=109  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_attempt_by_idx  key=queuert_job_attempt_by_idx  key_len=55  ref=const,const  Extra=Using where; Using index
id=106  select_type=SUBQUERY  table=<derived107>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=107  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_attempt_by_idx  key=queuert_job_attempt_by_idx  key_len=55  ref=const,const  Extra=Using where; Using index
id=104  select_type=SUBQUERY  table=<derived105>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=105  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_attempt_by_idx  key=queuert_job_attempt_by_idx  key_len=55  ref=const,const  Extra=Using where; Using index
id=102  select_type=SUBQUERY  table=<derived103>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=103  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_attempt_by_idx  key=queuert_job_attempt_by_idx  key_len=55  ref=const,const  Extra=Using where; Using index
id=100  select_type=SUBQUERY  table=<derived101>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=101  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_attempt_by_idx  key=queuert_job_attempt_by_idx  key_len=55  ref=const,const  Extra=Using where; Using index
id=98  select_type=SUBQUERY  table=<derived99>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=99  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_attempt_by_idx  key=queuert_job_attempt_by_idx  key_len=55  ref=const,const  Extra=Using where; Using index
id=96  select_type=SUBQUERY  table=<derived97>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=97  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_attempt_by_idx  key=queuert_job_attempt_by_idx  key_len=55  ref=const,const  Extra=Using where; Using index
id=94  select_type=SUBQUERY  table=<derived95>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=95  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_attempt_by_idx  key=queuert_job_attempt_by_idx  key_len=55  ref=const,const  Extra=Using where; Using index
id=92  select_type=SUBQUERY  table=<derived93>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=93  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_attempt_by_idx  key=queuert_job_attempt_by_idx  key_len=55  ref=const,const  Extra=Using where; Using index
id=90  select_type=SUBQUERY  table=<derived91>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=91  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_attempt_by_idx  key=queuert_job_attempt_by_idx  key_len=55  ref=const,const  Extra=Using where; Using index
id=88  select_type=SUBQUERY  table=<derived89>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=89  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_attempt_by_idx  key=queuert_job_attempt_by_idx  key_len=55  ref=const,const  Extra=Using where; Using index
id=86  select_type=SUBQUERY  table=<derived87>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=87  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_attempt_by_idx  key=queuert_job_attempt_by_idx  key_len=55  ref=const,const  Extra=Using where; Using index
id=84  select_type=SUBQUERY  table=<derived85>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=85  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_attempt_by_idx  key=queuert_job_attempt_by_idx  key_len=55  ref=const,const  Extra=Using where; Using index
id=82  select_type=SUBQUERY  table=<derived83>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=83  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_attempt_by_idx  key=queuert_job_attempt_by_idx  key_len=55  ref=const,const  Extra=Using where; Using index
id=80  select_type=SUBQUERY  table=<derived81>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=81  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_attempt_by_idx  key=queuert_job_attempt_by_idx  key_len=55  ref=const,const  Extra=Using where; Using index
id=78  select_type=SUBQUERY  table=<derived79>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=79  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_attempt_by_idx  key=queuert_job_attempt_by_idx  key_len=55  ref=const,const  Extra=Using where; Using index
id=76  select_type=SUBQUERY  table=<derived77>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=77  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_attempt_by_idx  key=queuert_job_attempt_by_idx  key_len=55  ref=const,const  Extra=Using where; Using index
id=74  select_type=SUBQUERY  table=<derived75>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=75  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_attempt_by_idx  key=queuert_job_attempt_by_idx  key_len=55  ref=const,const  Extra=Using where; Using index
id=72  select_type=SUBQUERY  table=<derived73>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=73  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_attempt_by_idx  key=queuert_job_attempt_by_idx  key_len=55  ref=const,const  Extra=Using where; Using index
id=70  select_type=SUBQUERY  table=<derived71>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=71  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_attempt_by_idx  key=queuert_job_attempt_by_idx  key_len=55  ref=const,const  Extra=Using where; Using index
id=68  select_type=SUBQUERY  table=<derived69>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=69  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_attempt_by_idx  key=queuert_job_attempt_by_idx  key_len=55  ref=const,const  Extra=Using where; Using index
id=66  select_type=SUBQUERY  table=<derived67>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=67  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_attempt_by_idx  key=queuert_job_attempt_by_idx  key_len=55  ref=const,const  Extra=Using where; Using index
id=64  select_type=SUBQUERY  table=<derived65>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=65  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_attempt_by_idx  key=queuert_job_attempt_by_idx  key_len=55  ref=const,const  Extra=Using where; Using index
id=62  select_type=SUBQUERY  table=<derived63>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=63  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_attempt_by_idx  key=queuert_job_attempt_by_idx  key_len=55  ref=const,const  Extra=Using where; Using index
id=60  select_type=SUBQUERY  table=<derived61>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=61  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_attempt_by_idx  key=queuert_job_attempt_by_idx  key_len=55  ref=const,const  Extra=Using where; Using index
id=58  select_type=SUBQUERY  table=<derived59>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=59  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_attempt_by_idx  key=queuert_job_attempt_by_idx  key_len=55  ref=const,const  Extra=Using where; Using index
id=56  select_type=SUBQUERY  table=<derived57>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=57  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_attempt_by_idx  key=queuert_job_attempt_by_idx  key_len=55  ref=const,const  Extra=Using where; Using index
id=54  select_type=SUBQUERY  table=<derived55>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=55  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_attempt_by_idx  key=queuert_job_attempt_by_idx  key_len=55  ref=const,const  Extra=Using where; Using index
id=52  select_type=SUBQUERY  table=<derived53>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=53  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_attempt_by_idx  key=queuert_job_attempt_by_idx  key_len=55  ref=const,const  Extra=Using where; Using index
id=50  select_type=SUBQUERY  table=<derived51>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=51  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_attempt_by_idx  key=queuert_job_attempt_by_idx  key_len=55  ref=const,const  Extra=Using where; Using index
id=48  select_type=SUBQUERY  table=<derived49>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=49  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_attempt_by_idx  key=queuert_job_attempt_by_idx  key_len=55  ref=const,const  Extra=Using where; Using index
id=46  select_type=SUBQUERY  table=<derived47>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=47  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_attempt_by_idx  key=queuert_job_attempt_by_idx  key_len=55  ref=const,const  Extra=Using where; Using index
id=44  select_type=SUBQUERY  table=<derived45>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=45  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_attempt_by_idx  key=queuert_job_attempt_by_idx  key_len=55  ref=const,const  Extra=Using where; Using index
id=42  select_type=SUBQUERY  table=<derived43>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=43  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_attempt_by_idx  key=queuert_job_attempt_by_idx  key_len=55  ref=const,const  Extra=Using where; Using index
id=40  select_type=SUBQUERY  table=<derived41>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=41  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_attempt_by_idx  key=queuert_job_attempt_by_idx  key_len=55  ref=const,const  Extra=Using where; Using index
id=38  select_type=SUBQUERY  table=<derived39>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=39  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_attempt_by_idx  key=queuert_job_attempt_by_idx  key_len=55  ref=const,const  Extra=Using where; Using index
id=36  select_type=SUBQUERY  table=<derived37>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=37  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_attempt_by_idx  key=queuert_job_attempt_by_idx  key_len=55  ref=const,const  Extra=Using where; Using index
id=34  select_type=SUBQUERY  table=<derived35>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=35  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_attempt_by_idx  key=queuert_job_attempt_by_idx  key_len=55  ref=const,const  Extra=Using where; Using index
id=32  select_type=SUBQUERY  table=<derived33>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=33  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_attempt_by_idx  key=queuert_job_attempt_by_idx  key_len=55  ref=const,const  Extra=Using where; Using index
id=30  select_type=SUBQUERY  table=<derived31>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=31  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_attempt_by_idx  key=queuert_job_attempt_by_idx  key_len=55  ref=const,const  Extra=Using where; Using index
id=28  select_type=SUBQUERY  table=<derived29>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=29  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_attempt_by_idx  key=queuert_job_attempt_by_idx  key_len=55  ref=const,const  Extra=Using where; Using index
id=26  select_type=SUBQUERY  table=<derived27>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=27  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_attempt_by_idx  key=queuert_job_attempt_by_idx  key_len=55  ref=const,const  Extra=Using where; Using index
id=24  select_type=SUBQUERY  table=<derived25>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=25  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_attempt_by_idx  key=queuert_job_attempt_by_idx  key_len=55  ref=const,const  Extra=Using where; Using index
id=22  select_type=SUBQUERY  table=<derived23>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=23  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_attempt_by_idx  key=queuert_job_attempt_by_idx  key_len=55  ref=const,const  Extra=Using where; Using index
id=20  select_type=SUBQUERY  table=<derived21>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=21  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_attempt_by_idx  key=queuert_job_attempt_by_idx  key_len=55  ref=const,const  Extra=Using where; Using index
id=18  select_type=SUBQUERY  table=<derived19>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=19  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_attempt_by_idx  key=queuert_job_attempt_by_idx  key_len=55  ref=const,const  Extra=Using where; Using index
id=16  select_type=SUBQUERY  table=<derived17>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=17  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_attempt_by_idx  key=queuert_job_attempt_by_idx  key_len=55  ref=const,const  Extra=Using where; Using index
id=14  select_type=SUBQUERY  table=<derived15>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=15  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_attempt_by_idx  key=queuert_job_attempt_by_idx  key_len=55  ref=const,const  Extra=Using where; Using index
id=12  select_type=SUBQUERY  table=<derived13>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=13  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_attempt_by_idx  key=queuert_job_attempt_by_idx  key_len=55  ref=const,const  Extra=Using where; Using index
id=10  select_type=SUBQUERY  table=<derived11>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=11  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_attempt_by_idx  key=queuert_job_attempt_by_idx  key_len=55  ref=const,const  Extra=Using where; Using index
id=8  select_type=SUBQUERY  table=<derived9>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=9  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_attempt_by_idx  key=queuert_job_attempt_by_idx  key_len=55  ref=const,const  Extra=Using where; Using index
id=6  select_type=SUBQUERY  table=<derived7>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=7  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_attempt_by_idx  key=queuert_job_attempt_by_idx  key_len=55  ref=const,const  Extra=Using where; Using index
id=4  select_type=SUBQUERY  table=<derived5>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=5  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_attempt_by_idx  key=queuert_job_attempt_by_idx  key_len=55  ref=const,const  Extra=Using where; Using index
id=2  select_type=SUBQUERY  table=<derived3>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=3  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_attempt_by_idx  key=queuert_job_attempt_by_idx  key_len=55  ref=const,const  Extra=Using where; Using index
```

## listJobs/noStatus/default

1. `dynamic`

```
id=1  select_type=SIMPLE  table=j  type=range  possible_keys=queuert_chain_index_idx,queuert_job_status_idx,queuert_job_idx,queuert_chain_idx,queuert_chain_running_idx,queuert_chain_completed_idx,queuert_chain_blocking_idx,queuert_job_failing_idx  key=queuert_job_idx  key_len=1022  ref=null  Extra=Using where
id=1  select_type=SIMPLE  table=h  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=queuert_bench.j.chain_id  Extra=
```

## listJobs/noStatus/fromTo

1. `dynamic`

```
id=1  select_type=SIMPLE  table=j  type=range  possible_keys=queuert_chain_index_idx,queuert_job_status_idx,queuert_job_idx,queuert_chain_idx,queuert_chain_running_idx,queuert_chain_completed_idx,queuert_chain_blocking_idx,queuert_job_failing_idx  key=queuert_job_idx  key_len=1030  ref=null  Extra=Using index condition
id=1  select_type=SIMPLE  table=h  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=queuert_bench.j.chain_id  Extra=
```

## listJobs/noStatus/cursor

1. `dynamic`

```
id=1  select_type=SIMPLE  table=j  type=range  possible_keys=queuert_chain_index_idx,queuert_job_status_idx,queuert_job_idx,queuert_chain_idx,queuert_chain_running_idx,queuert_chain_completed_idx,queuert_chain_blocking_idx,queuert_job_failing_idx  key=queuert_job_idx  key_len=1022  ref=null  Extra=Using where
id=1  select_type=SIMPLE  table=h  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=queuert_bench.j.chain_id  Extra=
```

2. `dynamic`

```
id=1  select_type=SIMPLE  table=j  type=range  possible_keys=PRIMARY,queuert_chain_index_idx,queuert_job_status_idx,queuert_job_idx,queuert_chain_idx,queuert_chain_running_idx,queuert_chain_completed_idx,queuert_chain_blocking_idx,queuert_job_failing_idx  key=queuert_job_idx  key_len=1066  ref=null  Extra=Using where
id=1  select_type=SIMPLE  table=h  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=queuert_bench.j.chain_id  Extra=
```

## listJobs/pending/default

1. `dynamic`

```
id=1  select_type=SIMPLE  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using index condition; Using where
id=1  select_type=SIMPLE  table=h  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=queuert_bench.j.chain_id  Extra=
```

## listJobs/pending/fromTo

1. `dynamic`

```
id=1  select_type=SIMPLE  table=j  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1049  ref=null  Extra=Using index condition
id=1  select_type=SIMPLE  table=h  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=queuert_bench.j.chain_id  Extra=
```

## listJobs/pending/orderByCreatedAt

1. `dynamic`

```
id=1  select_type=SIMPLE  table=j  type=range  possible_keys=queuert_chain_index_idx,queuert_job_status_idx,queuert_job_idx,queuert_chain_idx,queuert_chain_running_idx,queuert_chain_completed_idx,queuert_chain_blocking_idx,queuert_job_failing_idx  key=queuert_job_idx  key_len=1022  ref=null  Extra=Using where
id=1  select_type=SIMPLE  table=h  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=queuert_bench.j.chain_id  Extra=
```

## listJobs/pending/cursor

1. `dynamic`

```
id=1  select_type=SIMPLE  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using index condition; Using where
id=1  select_type=SIMPLE  table=h  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=queuert_bench.j.chain_id  Extra=
```

2. `dynamic`

```
id=1  select_type=SIMPLE  table=j  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1085  ref=null  Extra=Using index condition
id=1  select_type=SIMPLE  table=h  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=queuert_bench.j.chain_id  Extra=
```

## listJobs/blocked/default

1. `dynamic`

```
id=1  select_type=SIMPLE  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using index condition; Using where
id=1  select_type=SIMPLE  table=h  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=queuert_bench.j.chain_id  Extra=
```

## listJobs/blocked/fromTo

1. `dynamic`

```
id=1  select_type=SIMPLE  table=j  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1049  ref=null  Extra=Using index condition
id=1  select_type=SIMPLE  table=h  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=queuert_bench.j.chain_id  Extra=
```

## listJobs/blocked/orderByCreatedAt

1. `dynamic`

```
id=1  select_type=SIMPLE  table=j  type=ref  possible_keys=queuert_chain_index_idx,queuert_job_status_idx,queuert_job_idx,queuert_chain_idx,queuert_chain_running_idx,queuert_chain_completed_idx,queuert_chain_blocking_idx,queuert_job_failing_idx  key=queuert_job_idx  key_len=1022  ref=const  Extra=Using index condition; Using where
id=1  select_type=SIMPLE  table=h  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=queuert_bench.j.chain_id  Extra=
```

## listJobs/blocked/cursor

1. `dynamic`

```
id=1  select_type=SIMPLE  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using index condition; Using where
id=1  select_type=SIMPLE  table=h  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=queuert_bench.j.chain_id  Extra=
```

2. `dynamic`

```
id=1  select_type=SIMPLE  table=j  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1085  ref=null  Extra=Using index condition
id=1  select_type=SIMPLE  table=h  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=queuert_bench.j.chain_id  Extra=
```

## listJobs/running/default

1. `dynamic`

```
id=1  select_type=SIMPLE  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using index condition; Using where
id=1  select_type=SIMPLE  table=h  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=queuert_bench.j.chain_id  Extra=
```

## listJobs/running/orderByCreatedAt

1. `dynamic`

```
id=1  select_type=SIMPLE  table=j  type=range  possible_keys=queuert_chain_index_idx,queuert_job_status_idx,queuert_job_idx,queuert_chain_idx,queuert_chain_running_idx,queuert_chain_completed_idx,queuert_chain_blocking_idx,queuert_job_failing_idx  key=queuert_job_idx  key_len=1022  ref=null  Extra=Using where
id=1  select_type=SIMPLE  table=h  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=queuert_bench.j.chain_id  Extra=
```

## listJobs/running/cursor

1. `dynamic`

```
id=1  select_type=SIMPLE  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using index condition; Using where
id=1  select_type=SIMPLE  table=h  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=queuert_bench.j.chain_id  Extra=
```

2. `dynamic`

```
id=1  select_type=SIMPLE  table=j  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1085  ref=null  Extra=Using index condition
id=1  select_type=SIMPLE  table=h  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=queuert_bench.j.chain_id  Extra=
```

## listJobs/completed/default

1. `dynamic`

```
id=1  select_type=SIMPLE  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using index condition; Using where
id=1  select_type=SIMPLE  table=h  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=queuert_bench.j.chain_id  Extra=
```

## listJobs/completed/orderByCreatedAt

1. `dynamic`

```
id=1  select_type=SIMPLE  table=j  type=range  possible_keys=queuert_chain_index_idx,queuert_job_status_idx,queuert_job_idx,queuert_chain_idx,queuert_chain_running_idx,queuert_chain_completed_idx,queuert_chain_blocking_idx,queuert_job_failing_idx  key=queuert_job_idx  key_len=1022  ref=null  Extra=Using where
id=1  select_type=SIMPLE  table=h  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=queuert_bench.j.chain_id  Extra=
```

## listJobs/completed/cursor

1. `dynamic`

```
id=1  select_type=SIMPLE  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using index condition; Using where
id=1  select_type=SIMPLE  table=h  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=queuert_bench.j.chain_id  Extra=
```

2. `dynamic`

```
id=1  select_type=SIMPLE  table=j  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1085  ref=null  Extra=Using index condition
id=1  select_type=SIMPLE  table=h  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=queuert_bench.j.chain_id  Extra=
```

## listJobs/failing/default

1. `dynamic`

```
id=1  select_type=SIMPLE  table=j  type=ref  possible_keys=queuert_chain_index_idx,queuert_job_status_idx,queuert_job_idx,queuert_chain_idx,queuert_chain_running_idx,queuert_chain_completed_idx,queuert_chain_blocking_idx,queuert_job_failing_idx  key=queuert_job_idx  key_len=1022  ref=const  Extra=Using where
id=1  select_type=SIMPLE  table=h  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=queuert_bench.j.chain_id  Extra=
```

## listJobs/failing/sparse

1. `dynamic`

```
id=1  select_type=SIMPLE  table=j  type=range  possible_keys=queuert_chain_index_idx,queuert_job_status_idx,queuert_job_idx,queuert_chain_idx,queuert_chain_running_idx,queuert_chain_completed_idx,queuert_chain_blocking_idx,queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using index condition; Using filesort
id=1  select_type=SIMPLE  table=h  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=queuert_bench.j.chain_id  Extra=
```

## listJobs/failing/pending

1. `dynamic`

```
id=1  select_type=SIMPLE  table=j  type=range  possible_keys=queuert_chain_index_idx,queuert_job_status_idx,queuert_job_idx,queuert_chain_idx,queuert_chain_running_idx,queuert_chain_completed_idx,queuert_chain_blocking_idx,queuert_job_failing_idx  key=queuert_job_idx  key_len=1022  ref=null  Extra=Using where
id=1  select_type=SIMPLE  table=h  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=queuert_bench.j.chain_id  Extra=
```

## listJobs/failing/running

1. `dynamic`

```
id=1  select_type=SIMPLE  table=j  type=ref  possible_keys=queuert_chain_index_idx,queuert_job_status_idx,queuert_job_idx,queuert_chain_idx,queuert_chain_running_idx,queuert_chain_completed_idx,queuert_chain_blocking_idx,queuert_job_failing_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using index condition; Using where; Using filesort
id=1  select_type=SIMPLE  table=h  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=queuert_bench.j.chain_id  Extra=
```

## listChains/noStatus/default

1. `dynamic`

```
id=1  select_type=PRIMARY  table=<derived2>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Using temporary; Using filesort
id=1  select_type=PRIMARY  table=h  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=page.id  Extra=
id=1  select_type=PRIMARY  table=t  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=func  Extra=Using where
id=3  select_type=DEPENDENT SUBQUERY  table=tail_lookup  type=ref  possible_keys=queuert_chain_index_idx  key=queuert_chain_index_idx  key_len=36  ref=queuert_bench.h.id  Extra=Using where; Using index
id=2  select_type=DERIVED  table=h  type=ref  possible_keys=queuert_chain_idx  key=queuert_chain_idx  key_len=1026  ref=const,const  Extra=Using where; Using index
```

## listChains/noStatus/nonBlocking

1. `dynamic`

```
id=1  select_type=PRIMARY  table=<derived2>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Using temporary; Using filesort
id=1  select_type=PRIMARY  table=h  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=page.id  Extra=
id=1  select_type=PRIMARY  table=t  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=func  Extra=Using where
id=3  select_type=DEPENDENT SUBQUERY  table=tail_lookup  type=ref  possible_keys=queuert_chain_index_idx  key=queuert_chain_index_idx  key_len=36  ref=queuert_bench.h.id  Extra=Using where; Using index
id=2  select_type=DERIVED  table=h  type=ref  possible_keys=queuert_chain_idx  key=queuert_chain_idx  key_len=1026  ref=const,const  Extra=Using index condition; Using where
```

## listChains/noStatus/blocking

1. `dynamic`

```
id=1  select_type=PRIMARY  table=<derived2>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Using temporary; Using filesort
id=1  select_type=PRIMARY  table=h  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=page.id  Extra=
id=1  select_type=PRIMARY  table=t  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=func  Extra=Using where
id=3  select_type=DEPENDENT SUBQUERY  table=tail_lookup  type=ref  possible_keys=queuert_chain_index_idx  key=queuert_chain_index_idx  key_len=36  ref=queuert_bench.h.id  Extra=Using where; Using index
id=2  select_type=DERIVED  table=h  type=ref  possible_keys=queuert_chain_blocking_idx  key=queuert_chain_blocking_idx  key_len=1027  ref=const,const,const  Extra=Using where; Using index
```

## listChains/noStatus/fromTo

1. `dynamic`

```
id=1  select_type=PRIMARY  table=<derived2>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Using temporary; Using filesort
id=1  select_type=PRIMARY  table=h  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=page.id  Extra=
id=1  select_type=PRIMARY  table=t  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=func  Extra=Using where
id=3  select_type=DEPENDENT SUBQUERY  table=tail_lookup  type=ref  possible_keys=queuert_chain_index_idx  key=queuert_chain_index_idx  key_len=36  ref=queuert_bench.h.id  Extra=Using where; Using index
id=2  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_idx  key=queuert_chain_idx  key_len=1034  ref=null  Extra=Using where; Using index
```

## listChains/noStatus/cursor

1. `dynamic`

```
id=1  select_type=PRIMARY  table=<derived2>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Using temporary; Using filesort
id=1  select_type=PRIMARY  table=h  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=page.id  Extra=
id=1  select_type=PRIMARY  table=t  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=func  Extra=Using where
id=3  select_type=DEPENDENT SUBQUERY  table=tail_lookup  type=ref  possible_keys=queuert_chain_index_idx  key=queuert_chain_index_idx  key_len=36  ref=queuert_bench.h.id  Extra=Using where; Using index
id=2  select_type=DERIVED  table=h  type=ref  possible_keys=queuert_chain_idx  key=queuert_chain_idx  key_len=1026  ref=const,const  Extra=Using where; Using index
```

2. `dynamic`

```
id=1  select_type=PRIMARY  table=<derived2>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Using temporary; Using filesort
id=1  select_type=PRIMARY  table=h  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=page.id  Extra=
id=1  select_type=PRIMARY  table=t  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=func  Extra=Using where
id=3  select_type=DEPENDENT SUBQUERY  table=tail_lookup  type=ref  possible_keys=queuert_chain_index_idx  key=queuert_chain_index_idx  key_len=36  ref=queuert_bench.h.id  Extra=Using where; Using index
id=2  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_idx  key=queuert_chain_idx  key_len=1070  ref=null  Extra=Using where; Using index
```

## listChains/running/default

1. `dynamic`

```
id=1  select_type=PRIMARY  table=<derived2>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Using temporary; Using filesort
id=1  select_type=PRIMARY  table=h  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=page.id  Extra=
id=1  select_type=PRIMARY  table=t  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=func  Extra=Using where
id=3  select_type=DEPENDENT SUBQUERY  table=tail_lookup  type=ref  possible_keys=queuert_chain_index_idx  key=queuert_chain_index_idx  key_len=36  ref=queuert_bench.h.id  Extra=Using where; Using index
id=2  select_type=DERIVED  table=h  type=ref  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1041  ref=const,const  Extra=Using where; Using index
```

## listChains/running/nonBlocking

1. `dynamic`

```
id=1  select_type=PRIMARY  table=<derived2>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Using temporary; Using filesort
id=1  select_type=PRIMARY  table=h  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=page.id  Extra=
id=1  select_type=PRIMARY  table=t  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=func  Extra=Using where
id=3  select_type=DEPENDENT SUBQUERY  table=tail_lookup  type=ref  possible_keys=queuert_chain_index_idx  key=queuert_chain_index_idx  key_len=36  ref=queuert_bench.h.id  Extra=Using where; Using index
id=2  select_type=DERIVED  table=h  type=ref  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1041  ref=const,const  Extra=Using index condition; Using where
```

## listChains/running/blocking

1. `dynamic`

```
id=1  select_type=PRIMARY  table=<derived2>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Using temporary; Using filesort
id=1  select_type=PRIMARY  table=h  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=page.id  Extra=
id=1  select_type=PRIMARY  table=t  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=func  Extra=Using where
id=3  select_type=DEPENDENT SUBQUERY  table=tail_lookup  type=ref  possible_keys=queuert_chain_index_idx  key=queuert_chain_index_idx  key_len=36  ref=queuert_bench.h.id  Extra=Using where; Using index
id=2  select_type=DERIVED  table=h  type=ref  possible_keys=queuert_chain_blocking_idx  key=queuert_chain_blocking_idx  key_len=1023  ref=const,const  Extra=Using index condition; Using where; Using filesort
```

## listChains/running/cursor

1. `dynamic`

```
id=1  select_type=PRIMARY  table=<derived2>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Using temporary; Using filesort
id=1  select_type=PRIMARY  table=h  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=page.id  Extra=
id=1  select_type=PRIMARY  table=t  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=func  Extra=Using where
id=3  select_type=DEPENDENT SUBQUERY  table=tail_lookup  type=ref  possible_keys=queuert_chain_index_idx  key=queuert_chain_index_idx  key_len=36  ref=queuert_bench.h.id  Extra=Using where; Using index
id=2  select_type=DERIVED  table=h  type=ref  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1041  ref=const,const  Extra=Using where; Using index
```

2. `dynamic`

```
id=1  select_type=PRIMARY  table=<derived2>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Using temporary; Using filesort
id=1  select_type=PRIMARY  table=h  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=page.id  Extra=
id=1  select_type=PRIMARY  table=t  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=func  Extra=Using where
id=3  select_type=DEPENDENT SUBQUERY  table=tail_lookup  type=ref  possible_keys=queuert_chain_index_idx  key=queuert_chain_index_idx  key_len=36  ref=queuert_bench.h.id  Extra=Using where; Using index
id=2  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1085  ref=null  Extra=Using where; Using index
```

## listChains/running/overdue

1. `dynamic`

```
id=1  select_type=PRIMARY  table=<derived2>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Using temporary; Using filesort
id=1  select_type=PRIMARY  table=h  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=page.id  Extra=
id=1  select_type=PRIMARY  table=t  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=func  Extra=Using where
id=3  select_type=DEPENDENT SUBQUERY  table=tail_lookup  type=ref  possible_keys=queuert_chain_index_idx  key=queuert_chain_index_idx  key_len=36  ref=queuert_bench.h.id  Extra=Using where; Using index
id=2  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1049  ref=null  Extra=Using where; Using index
```

## listChains/completed/default

1. `dynamic`

```
id=1  select_type=PRIMARY  table=<derived2>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Using temporary; Using filesort
id=1  select_type=PRIMARY  table=h  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=page.id  Extra=
id=1  select_type=PRIMARY  table=t  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=func  Extra=Using where
id=3  select_type=DEPENDENT SUBQUERY  table=tail_lookup  type=ref  possible_keys=queuert_chain_index_idx  key=queuert_chain_index_idx  key_len=36  ref=queuert_bench.h.id  Extra=Using where; Using index
id=2  select_type=DERIVED  table=h  type=ref  possible_keys=queuert_chain_completed_idx  key=queuert_chain_completed_idx  key_len=1041  ref=const,const  Extra=Using where; Using index
```

## listChains/completed/nonBlocking

1. `dynamic`

```
id=1  select_type=PRIMARY  table=<derived2>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Using temporary; Using filesort
id=1  select_type=PRIMARY  table=h  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=page.id  Extra=
id=1  select_type=PRIMARY  table=t  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=func  Extra=Using where
id=3  select_type=DEPENDENT SUBQUERY  table=tail_lookup  type=ref  possible_keys=queuert_chain_index_idx  key=queuert_chain_index_idx  key_len=36  ref=queuert_bench.h.id  Extra=Using where; Using index
id=2  select_type=DERIVED  table=h  type=ref  possible_keys=queuert_chain_completed_idx  key=queuert_chain_completed_idx  key_len=1041  ref=const,const  Extra=Using index condition; Using where
```

## listChains/completed/blocking

1. `dynamic`

```
id=1  select_type=PRIMARY  table=<derived2>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Using temporary; Using filesort
id=1  select_type=PRIMARY  table=h  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=page.id  Extra=
id=1  select_type=PRIMARY  table=t  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=func  Extra=Using where
id=3  select_type=DEPENDENT SUBQUERY  table=tail_lookup  type=ref  possible_keys=queuert_chain_index_idx  key=queuert_chain_index_idx  key_len=36  ref=queuert_bench.h.id  Extra=Using where; Using index
id=2  select_type=DERIVED  table=h  type=ref  possible_keys=queuert_chain_blocking_idx  key=queuert_chain_blocking_idx  key_len=1023  ref=const,const  Extra=Using index condition; Using where; Using filesort
```

## listChains/completed/orderByCreatedAt

1. `dynamic`

```
id=1  select_type=PRIMARY  table=<derived2>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Using temporary; Using filesort
id=1  select_type=PRIMARY  table=h  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=page.id  Extra=
id=1  select_type=PRIMARY  table=t  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=func  Extra=Using where
id=3  select_type=DEPENDENT SUBQUERY  table=tail_lookup  type=ref  possible_keys=queuert_chain_index_idx  key=queuert_chain_index_idx  key_len=36  ref=queuert_bench.h.id  Extra=Using where; Using index
id=2  select_type=DERIVED  table=h  type=ref  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1041  ref=const,const  Extra=Using where; Using index
```

## listChains/completed/orderByCompletedAt

1. `dynamic`

```
id=1  select_type=PRIMARY  table=<derived2>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Using temporary; Using filesort
id=1  select_type=PRIMARY  table=h  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=page.id  Extra=
id=1  select_type=PRIMARY  table=t  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=func  Extra=Using where
id=3  select_type=DEPENDENT SUBQUERY  table=tail_lookup  type=ref  possible_keys=queuert_chain_index_idx  key=queuert_chain_index_idx  key_len=36  ref=queuert_bench.h.id  Extra=Using where; Using index
id=2  select_type=DERIVED  table=h  type=ref  possible_keys=queuert_chain_completed_idx  key=queuert_chain_completed_idx  key_len=1041  ref=const,const  Extra=Using where; Using index
```

## listChains/completed/cursor

1. `dynamic`

```
id=1  select_type=PRIMARY  table=<derived2>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Using temporary; Using filesort
id=1  select_type=PRIMARY  table=h  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=page.id  Extra=
id=1  select_type=PRIMARY  table=t  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=func  Extra=Using where
id=3  select_type=DEPENDENT SUBQUERY  table=tail_lookup  type=ref  possible_keys=queuert_chain_index_idx  key=queuert_chain_index_idx  key_len=36  ref=queuert_bench.h.id  Extra=Using where; Using index
id=2  select_type=DERIVED  table=h  type=ref  possible_keys=queuert_chain_completed_idx  key=queuert_chain_completed_idx  key_len=1041  ref=const,const  Extra=Using where; Using index
```

2. `dynamic`

```
id=1  select_type=PRIMARY  table=<derived2>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Using temporary; Using filesort
id=1  select_type=PRIMARY  table=h  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=page.id  Extra=
id=1  select_type=PRIMARY  table=t  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=func  Extra=Using where
id=3  select_type=DEPENDENT SUBQUERY  table=tail_lookup  type=ref  possible_keys=queuert_chain_index_idx  key=queuert_chain_index_idx  key_len=36  ref=queuert_bench.h.id  Extra=Using where; Using index
id=2  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_completed_idx  key=queuert_chain_completed_idx  key_len=1086  ref=null  Extra=Using where; Using index
```

## listChains/completed/orderByCreatedAtCursor

1. `dynamic`

```
id=1  select_type=PRIMARY  table=<derived2>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Using temporary; Using filesort
id=1  select_type=PRIMARY  table=h  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=page.id  Extra=
id=1  select_type=PRIMARY  table=t  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=func  Extra=Using where
id=3  select_type=DEPENDENT SUBQUERY  table=tail_lookup  type=ref  possible_keys=queuert_chain_index_idx  key=queuert_chain_index_idx  key_len=36  ref=queuert_bench.h.id  Extra=Using where; Using index
id=2  select_type=DERIVED  table=h  type=ref  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1041  ref=const,const  Extra=Using where; Using index
```

2. `dynamic`

```
id=1  select_type=PRIMARY  table=<derived2>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Using temporary; Using filesort
id=1  select_type=PRIMARY  table=h  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=page.id  Extra=
id=1  select_type=PRIMARY  table=t  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=func  Extra=Using where
id=3  select_type=DEPENDENT SUBQUERY  table=tail_lookup  type=ref  possible_keys=queuert_chain_index_idx  key=queuert_chain_index_idx  key_len=36  ref=queuert_bench.h.id  Extra=Using where; Using index
id=2  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_running_idx  key=queuert_chain_running_idx  key_len=1085  ref=null  Extra=Using where; Using index
```

## listChains/completed/orderByCompletedAtCursor

1. `dynamic`

```
id=1  select_type=PRIMARY  table=<derived2>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Using temporary; Using filesort
id=1  select_type=PRIMARY  table=h  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=page.id  Extra=
id=1  select_type=PRIMARY  table=t  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=func  Extra=Using where
id=3  select_type=DEPENDENT SUBQUERY  table=tail_lookup  type=ref  possible_keys=queuert_chain_index_idx  key=queuert_chain_index_idx  key_len=36  ref=queuert_bench.h.id  Extra=Using where; Using index
id=2  select_type=DERIVED  table=h  type=ref  possible_keys=queuert_chain_completed_idx  key=queuert_chain_completed_idx  key_len=1041  ref=const,const  Extra=Using where; Using index
```

2. `dynamic`

```
id=1  select_type=PRIMARY  table=<derived2>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Using temporary; Using filesort
id=1  select_type=PRIMARY  table=h  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=page.id  Extra=
id=1  select_type=PRIMARY  table=t  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=func  Extra=Using where
id=3  select_type=DEPENDENT SUBQUERY  table=tail_lookup  type=ref  possible_keys=queuert_chain_index_idx  key=queuert_chain_index_idx  key_len=36  ref=queuert_bench.h.id  Extra=Using where; Using index
id=2  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_completed_idx  key=queuert_chain_completed_idx  key_len=1086  ref=null  Extra=Using where; Using index
```

## listChainJobs/default

1. `dynamic`

```
id=1  select_type=SIMPLE  table=h  type=const  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=const  Extra=
id=1  select_type=SIMPLE  table=j  type=ref  possible_keys=queuert_chain_index_idx  key=queuert_chain_index_idx  key_len=36  ref=const  Extra=Using index condition; Using where; Using filesort
```

## listChainJobs/cursor

1. `dynamic`

```
id=1  select_type=SIMPLE  table=h  type=const  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=const  Extra=
id=1  select_type=SIMPLE  table=j  type=ref  possible_keys=queuert_chain_index_idx  key=queuert_chain_index_idx  key_len=36  ref=const  Extra=Using index condition; Using where; Using filesort
```

2. `dynamic`

```
id=1  select_type=PRIMARY  table=h  type=const  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=const  Extra=
id=1  select_type=PRIMARY  table=j  type=range  possible_keys=queuert_chain_index_idx  key=queuert_chain_index_idx  key_len=40  ref=null  Extra=Using index condition; Using where; Using filesort
id=2  select_type=SUBQUERY  table=c  type=const  possible_keys=PRIMARY,queuert_chain_index_idx  key=PRIMARY  key_len=36  ref=const  Extra=
```

## listBlockedJobs/default

1. `dynamic`

```
id=1  select_type=PRIMARY  table=<derived2>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Using temporary; Using filesort
id=1  select_type=PRIMARY  table=j  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=page.id  Extra=
id=1  select_type=PRIMARY  table=h  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=queuert_bench.j.chain_id  Extra=
id=2  select_type=DERIVED  table=jb  type=ref  possible_keys=PRIMARY,queuert_job_blocker_chain_idx  key=queuert_job_blocker_chain_idx  key_len=36  ref=const  Extra=Using where; Using index; Using temporary; Using filesort
id=2  select_type=DERIVED  table=j  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=queuert_bench.jb.job_id  Extra=
```

## listBlockedJobs/cursor

1. `dynamic`

```
id=1  select_type=PRIMARY  table=<derived2>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Using temporary; Using filesort
id=1  select_type=PRIMARY  table=j  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=page.id  Extra=
id=1  select_type=PRIMARY  table=h  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=queuert_bench.j.chain_id  Extra=
id=2  select_type=DERIVED  table=jb  type=ref  possible_keys=PRIMARY,queuert_job_blocker_chain_idx  key=queuert_job_blocker_chain_idx  key_len=36  ref=const  Extra=Using where; Using index; Using temporary; Using filesort
id=2  select_type=DERIVED  table=j  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=queuert_bench.jb.job_id  Extra=
```

2. `dynamic`

```
id=1  select_type=PRIMARY  table=<derived2>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Using temporary; Using filesort
id=1  select_type=PRIMARY  table=j  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=page.id  Extra=
id=1  select_type=PRIMARY  table=h  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=queuert_bench.j.chain_id  Extra=
id=2  select_type=DERIVED  table=jb  type=ref  possible_keys=PRIMARY,queuert_job_blocker_chain_idx  key=queuert_job_blocker_chain_idx  key_len=36  ref=const  Extra=Using where; Using index; Using temporary; Using filesort
id=2  select_type=DERIVED  table=j  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=queuert_bench.jb.job_id  Extra=Using where
```

## listWorkers/default

1. `dynamic`

```
id=1  select_type=SIMPLE  table=w  type=index  possible_keys=null  key=queuert_worker_idx  key_len=8  ref=null  Extra=
```

## listWorkers/typeName

1. `dynamic`

```
id=1  select_type=SIMPLE  table=w  type=index  possible_keys=null  key=queuert_worker_idx  key_len=8  ref=null  Extra=Using where
```

## listWorkers/expired

1. `dynamic`

```
id=1  select_type=SIMPLE  table=w  type=index  possible_keys=null  key=queuert_worker_idx  key_len=8  ref=null  Extra=Using where
```

## listWorkers/cursor

1. `dynamic`

```
id=1  select_type=SIMPLE  table=w  type=index  possible_keys=null  key=queuert_worker_idx  key_len=8  ref=null  Extra=
```

2. `dynamic`

```
id=1  select_type=SIMPLE  table=w  type=range  possible_keys=PRIMARY,queuert_worker_idx  key=queuert_worker_idx  key_len=44  ref=null  Extra=Using index condition
```

## listWorkerJobs/default

1. `dynamic`

```
id=1  select_type=SIMPLE  table=j  type=ref  possible_keys=queuert_chain_index_idx,queuert_job_attempt_by_idx  key=queuert_job_attempt_by_idx  key_len=55  ref=const,const  Extra=Using index condition; Using where
id=1  select_type=SIMPLE  table=h  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=queuert_bench.j.chain_id  Extra=
```

## listWorkerJobs/cursor

1. `dynamic`

```
id=1  select_type=SIMPLE  table=j  type=ref  possible_keys=queuert_chain_index_idx,queuert_job_attempt_by_idx  key=queuert_job_attempt_by_idx  key_len=55  ref=const,const  Extra=Using index condition; Using where
id=1  select_type=SIMPLE  table=h  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=queuert_bench.j.chain_id  Extra=
```

2. `dynamic`

```
id=1  select_type=SIMPLE  table=j  type=range  possible_keys=PRIMARY,queuert_chain_index_idx,queuert_job_attempt_by_idx  key=queuert_job_attempt_by_idx  key_len=100  ref=null  Extra=Using index condition
id=1  select_type=SIMPLE  table=h  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=queuert_bench.j.chain_id  Extra=
```

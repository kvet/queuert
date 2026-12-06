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

1. `readChainBlockerEdges`

```
id=1  select_type=PRIMARY  table=<derived2>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=1  select_type=PRIMARY  table=j  type=ref  possible_keys=queuert_chain_index_idx  key=queuert_chain_index_idx  key_len=36  ref=h.id  Extra=Using where; Using index
id=1  select_type=PRIMARY  table=jb  type=ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=queuert_bench.j.id  Extra=Using where
id=4  select_type=DEPENDENT SUBQUERY  table=<derived5>  type=unique_subquery  possible_keys=distinct_key  key=distinct_key  key_len=37  ref=func  Extra=
id=5  select_type=DERIVED  table=d  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Table function: json_table
id=6  select_type=UNION  table=d  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Table function: json_table; Using where
id=6  select_type=UNION  table=m  type=ref  possible_keys=queuert_chain_index_idx  key=queuert_chain_index_idx  key_len=36  ref=*any*.d.id  Extra=Using index
id=6  select_type=UNION  table=jb  type=ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=queuert_bench.m.id  Extra=
id=null  select_type=UNION RESULT  table=<union5,6>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=2  select_type=DERIVED  table=d  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Table function: json_table
id=3  select_type=UNION  table=d  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Table function: json_table; Using where
id=3  select_type=UNION  table=m  type=ref  possible_keys=queuert_chain_index_idx  key=queuert_chain_index_idx  key_len=36  ref=*any*.d.id  Extra=Using index
id=3  select_type=UNION  table=jb  type=ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=queuert_bench.m.id  Extra=
id=null  select_type=UNION RESULT  table=<union2,3>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
```

2. `lockChainHeads`

```
id=1  select_type=SIMPLE  table=d  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Table function: json_table; Using where
id=1  select_type=SIMPLE  table=h  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=*any*.d.id  Extra=Using where
```

3. `readChainBlockerEdges`

```
id=1  select_type=PRIMARY  table=<derived2>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=1  select_type=PRIMARY  table=j  type=ref  possible_keys=queuert_chain_index_idx  key=queuert_chain_index_idx  key_len=36  ref=h.id  Extra=Using where; Using index
id=1  select_type=PRIMARY  table=jb  type=ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=queuert_bench.j.id  Extra=Using where
id=4  select_type=DEPENDENT SUBQUERY  table=<derived5>  type=unique_subquery  possible_keys=distinct_key  key=distinct_key  key_len=37  ref=func  Extra=
id=5  select_type=DERIVED  table=d  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Table function: json_table
id=6  select_type=UNION  table=d  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Table function: json_table; Using where
id=6  select_type=UNION  table=m  type=ref  possible_keys=queuert_chain_index_idx  key=queuert_chain_index_idx  key_len=36  ref=*any*.d.id  Extra=Using index
id=6  select_type=UNION  table=jb  type=ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=queuert_bench.m.id  Extra=
id=null  select_type=UNION RESULT  table=<union5,6>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=2  select_type=DERIVED  table=d  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Table function: json_table
id=3  select_type=UNION  table=d  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Table function: json_table; Using where
id=3  select_type=UNION  table=m  type=ref  possible_keys=queuert_chain_index_idx  key=queuert_chain_index_idx  key_len=36  ref=*any*.d.id  Extra=Using index
id=3  select_type=UNION  table=jb  type=ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=queuert_bench.m.id  Extra=
id=null  select_type=UNION RESULT  table=<union2,3>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
```

4. `lockChainHeads`

```
id=1  select_type=SIMPLE  table=d  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Table function: json_table; Using where
id=1  select_type=SIMPLE  table=h  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=*any*.d.id  Extra=Using where
```

5. `lockChainHeads`

```
id=1  select_type=SIMPLE  table=d  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Table function: json_table; Using where
id=1  select_type=SIMPLE  table=h  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=*any*.d.id  Extra=Using where
```

6. `getChainTailsLocked`

```
id=1  select_type=PRIMARY  table=d  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Table function: json_table; Using where
id=1  select_type=PRIMARY  table=h  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=*any*.d.id  Extra=Using where
id=1  select_type=PRIMARY  table=j  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=func  Extra=Using where
id=2  select_type=DEPENDENT SUBQUERY  table=tail_lookup  type=ref  possible_keys=queuert_chain_index_idx  key=queuert_chain_index_idx  key_len=36  ref=queuert_bench.h.id  Extra=Using where; Using index
```

## getChainTails/lockBlockersBatch100

1. `readChainBlockerEdges`

```
id=1  select_type=PRIMARY  table=<derived2>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=1  select_type=PRIMARY  table=j  type=ref  possible_keys=queuert_chain_index_idx  key=queuert_chain_index_idx  key_len=36  ref=h.id  Extra=Using where; Using index
id=1  select_type=PRIMARY  table=jb  type=ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=queuert_bench.j.id  Extra=Using where
id=4  select_type=DEPENDENT SUBQUERY  table=<derived5>  type=unique_subquery  possible_keys=distinct_key  key=distinct_key  key_len=37  ref=func  Extra=
id=5  select_type=DERIVED  table=d  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Table function: json_table
id=6  select_type=UNION  table=d  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Table function: json_table; Using where
id=6  select_type=UNION  table=m  type=ref  possible_keys=queuert_chain_index_idx  key=queuert_chain_index_idx  key_len=36  ref=*any*.d.id  Extra=Using index
id=6  select_type=UNION  table=jb  type=ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=queuert_bench.m.id  Extra=
id=null  select_type=UNION RESULT  table=<union5,6>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=2  select_type=DERIVED  table=d  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Table function: json_table
id=3  select_type=UNION  table=d  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Table function: json_table; Using where
id=3  select_type=UNION  table=m  type=ref  possible_keys=queuert_chain_index_idx  key=queuert_chain_index_idx  key_len=36  ref=*any*.d.id  Extra=Using index
id=3  select_type=UNION  table=jb  type=ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=queuert_bench.m.id  Extra=
id=null  select_type=UNION RESULT  table=<union2,3>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
```

2. `lockChainHeads`

```
id=1  select_type=SIMPLE  table=d  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Table function: json_table; Using where
id=1  select_type=SIMPLE  table=h  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=*any*.d.id  Extra=Using where
```

3. `readChainBlockerEdges`

```
id=1  select_type=PRIMARY  table=<derived2>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=1  select_type=PRIMARY  table=j  type=ref  possible_keys=queuert_chain_index_idx  key=queuert_chain_index_idx  key_len=36  ref=h.id  Extra=Using where; Using index
id=1  select_type=PRIMARY  table=jb  type=ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=queuert_bench.j.id  Extra=Using where
id=4  select_type=DEPENDENT SUBQUERY  table=<derived5>  type=unique_subquery  possible_keys=distinct_key  key=distinct_key  key_len=37  ref=func  Extra=
id=5  select_type=DERIVED  table=d  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Table function: json_table
id=6  select_type=UNION  table=d  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Table function: json_table; Using where
id=6  select_type=UNION  table=m  type=ref  possible_keys=queuert_chain_index_idx  key=queuert_chain_index_idx  key_len=36  ref=*any*.d.id  Extra=Using index
id=6  select_type=UNION  table=jb  type=ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=queuert_bench.m.id  Extra=
id=null  select_type=UNION RESULT  table=<union5,6>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=2  select_type=DERIVED  table=d  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Table function: json_table
id=3  select_type=UNION  table=d  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Table function: json_table; Using where
id=3  select_type=UNION  table=m  type=ref  possible_keys=queuert_chain_index_idx  key=queuert_chain_index_idx  key_len=36  ref=*any*.d.id  Extra=Using index
id=3  select_type=UNION  table=jb  type=ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=queuert_bench.m.id  Extra=
id=null  select_type=UNION RESULT  table=<union2,3>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
```

4. `lockChainHeads`

```
id=1  select_type=SIMPLE  table=d  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Table function: json_table; Using where
id=1  select_type=SIMPLE  table=h  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=*any*.d.id  Extra=Using where
```

5. `lockChainHeads`

```
id=1  select_type=SIMPLE  table=d  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Table function: json_table; Using where
id=1  select_type=SIMPLE  table=h  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=*any*.d.id  Extra=Using where
```

6. `getChainTailsLocked`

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

2. `planPendingJobBatches:11`

```
id=1  select_type=PRIMARY  table=<derived14>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Using where; Using temporary; Using filesort
id=1  select_type=PRIMARY  table=<derived16>  type=ref  possible_keys=key0  key=key0  key_len=1023  ref=p.type_name  Extra=Using where
id=16  select_type=DERIVED  table=<derived17>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Using temporary
id=17  select_type=DERIVED  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=18  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=19  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=20  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=21  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=22  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=23  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=24  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=25  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=26  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=27  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=14  select_type=DERIVED  table=<derived15>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Using temporary; Using filesort
id=15  select_type=DERIVED  table=<derived13>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Using where; Using filesort
id=13  select_type=DERIVED  table=<derived2>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Using temporary
id=2  select_type=DERIVED  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=3  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=4  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=5  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=6  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=7  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=8  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=9  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=10  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=11  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=12  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
```

3. `lockPendingJobs:1`

```
id=1  select_type=SIMPLE  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
```

4. `claimJobs`

```
id=1  select_type=PRIMARY  table=d  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Table function: json_table; Using where
id=1  select_type=PRIMARY  table=j  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=*any*.d.id  Extra=
id=2  select_type=SUBQUERY  table=null  type=null  possible_keys=null  key=null  key_len=null  ref=null  Extra=Impossible WHERE
```

5. `readClaimedJobs`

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

2. `planPendingJobBatches:11`

```
id=1  select_type=PRIMARY  table=<derived16>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Using where; Using temporary; Using filesort
id=1  select_type=PRIMARY  table=<derived14>  type=ref  possible_keys=key0  key=key0  key_len=1023  ref=n.type_name  Extra=Using where
id=16  select_type=DERIVED  table=<derived17>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Using temporary
id=17  select_type=DERIVED  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=18  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=19  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=20  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=21  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=22  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=23  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=24  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=25  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=26  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=27  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=14  select_type=DERIVED  table=<derived15>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Using temporary; Using filesort
id=15  select_type=DERIVED  table=<derived13>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Using where; Using filesort
id=13  select_type=DERIVED  table=<derived2>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Using temporary
id=2  select_type=DERIVED  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=3  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=4  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=5  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=6  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=7  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=8  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=9  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=10  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=11  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=12  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
```

3. `lockPendingJobs:1`

```
id=1  select_type=SIMPLE  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
```

4. `claimJobs`

```
id=1  select_type=PRIMARY  table=d  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Table function: json_table; Using where
id=1  select_type=PRIMARY  table=j  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=*any*.d.id  Extra=
id=2  select_type=SUBQUERY  table=null  type=null  possible_keys=null  key=null  key_len=null  ref=null  Extra=Impossible WHERE
```

5. `readClaimedJobs`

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

2. `planPendingJobBatches:11`

```
id=1  select_type=PRIMARY  table=<derived14>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Using where; Using temporary; Using filesort
id=1  select_type=PRIMARY  table=<derived16>  type=ref  possible_keys=key0  key=key0  key_len=1023  ref=p.type_name  Extra=Using where
id=16  select_type=DERIVED  table=<derived17>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Using temporary
id=17  select_type=DERIVED  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=18  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=19  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=20  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=21  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=22  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=23  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=24  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=25  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=26  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=27  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=14  select_type=DERIVED  table=<derived15>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Using temporary; Using filesort
id=15  select_type=DERIVED  table=<derived13>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Using where; Using filesort
id=13  select_type=DERIVED  table=<derived2>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Using temporary
id=2  select_type=DERIVED  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=3  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=4  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=5  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=6  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=7  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=8  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=9  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=10  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=11  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=12  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
```

3. `lockPendingJobs:1`

```
id=1  select_type=SIMPLE  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
```

4. `claimJobs`

```
id=1  select_type=PRIMARY  table=d  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Table function: json_table; Using where
id=1  select_type=PRIMARY  table=j  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=*any*.d.id  Extra=
id=2  select_type=SUBQUERY  table=null  type=null  possible_keys=null  key=null  key_len=null  ref=null  Extra=Impossible WHERE
```

5. `readClaimedJobs`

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

2. `readPresentLevels`

```
id=1  select_type=PRIMARY  table=l  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Table function: json_table; Using where
id=1  select_type=PRIMARY  table=p  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1041  ref=*any*.l.type_name,const,*any*.l.priority  Extra=Using where; Using index; FirstMatch(l)
```

3. `planPendingJobBatches:7`

```
id=1  select_type=PRIMARY  table=<derived10>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Using where; Using temporary; Using filesort
id=1  select_type=PRIMARY  table=<derived12>  type=ref  possible_keys=key0  key=key0  key_len=1023  ref=p.type_name  Extra=Using where
id=12  select_type=DERIVED  table=<derived13>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Using temporary
id=13  select_type=DERIVED  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=14  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=15  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=16  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=17  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=18  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=19  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=10  select_type=DERIVED  table=<derived11>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Using temporary; Using filesort
id=11  select_type=DERIVED  table=<derived9>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Using where; Using filesort
id=9  select_type=DERIVED  table=<derived2>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Using temporary
id=2  select_type=DERIVED  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=3  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=4  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=5  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=6  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=7  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=8  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
```

4. `lockPendingJobs:1`

```
id=1  select_type=SIMPLE  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
```

5. `claimJobs`

```
id=1  select_type=PRIMARY  table=d  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Table function: json_table; Using where
id=1  select_type=PRIMARY  table=j  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=*any*.d.id  Extra=
id=2  select_type=SUBQUERY  table=null  type=null  possible_keys=null  key=null  key_len=null  ref=null  Extra=Impossible WHERE
```

6. `readClaimedJobs`

```
id=1  select_type=PRIMARY  table=d  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Table function: json_table; Using where
id=1  select_type=PRIMARY  table=j  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=*any*.d.id  Extra=
id=1  select_type=PRIMARY  table=h  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=queuert_bench.j.chain_id  Extra=
id=2  select_type=DEPENDENT SUBQUERY  table=jb  type=ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=queuert_bench.j.id  Extra=
```

## startJobAttempts/priorities

1. `lockLiveWorker`

```
id=1  select_type=PRIMARY  table=queuert_worker  type=const  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=const  Extra=
id=2  select_type=SUBQUERY  table=null  type=null  possible_keys=null  key=null  key_len=null  ref=null  Extra=Impossible WHERE
```

2. `planPendingJobBatches:11`

```
id=1  select_type=PRIMARY  table=<derived14>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Using where; Using temporary; Using filesort
id=1  select_type=PRIMARY  table=<derived16>  type=ref  possible_keys=key0  key=key0  key_len=1023  ref=p.type_name  Extra=Using where
id=16  select_type=DERIVED  table=<derived17>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Using temporary
id=17  select_type=DERIVED  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=18  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=19  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=20  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=21  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=22  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=23  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=24  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=25  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=26  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=27  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=14  select_type=DERIVED  table=<derived15>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Using temporary; Using filesort
id=15  select_type=DERIVED  table=<derived13>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Using where; Using filesort
id=13  select_type=DERIVED  table=<derived2>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Using temporary
id=2  select_type=DERIVED  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=3  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=4  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=5  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=6  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=7  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=8  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=9  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=10  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=11  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=12  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
```

3. `lockPendingJobs:1`

```
id=1  select_type=SIMPLE  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
```

4. `claimJobs`

```
id=1  select_type=PRIMARY  table=d  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Table function: json_table; Using where
id=1  select_type=PRIMARY  table=j  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=*any*.d.id  Extra=
id=2  select_type=SUBQUERY  table=null  type=null  possible_keys=null  key=null  key_len=null  ref=null  Extra=Impossible WHERE
```

5. `readClaimedJobs`

```
id=1  select_type=PRIMARY  table=d  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Table function: json_table; Using where
id=1  select_type=PRIMARY  table=j  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=*any*.d.id  Extra=
id=1  select_type=PRIMARY  table=h  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=queuert_bench.j.chain_id  Extra=
id=2  select_type=DEPENDENT SUBQUERY  table=jb  type=ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=queuert_bench.j.id  Extra=
```

## startJobAttempts/prioritiesLimit100

1. `lockLiveWorker`

```
id=1  select_type=PRIMARY  table=queuert_worker  type=const  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=const  Extra=
id=2  select_type=SUBQUERY  table=null  type=null  possible_keys=null  key=null  key_len=null  ref=null  Extra=Impossible WHERE
```

2. `planPendingJobBatches:11`

```
id=1  select_type=PRIMARY  table=<derived16>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Using where; Using temporary; Using filesort
id=1  select_type=PRIMARY  table=<derived14>  type=ref  possible_keys=key0  key=key0  key_len=1023  ref=n.type_name  Extra=Using where
id=16  select_type=DERIVED  table=<derived17>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Using temporary
id=17  select_type=DERIVED  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=18  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=19  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=20  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=21  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=22  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=23  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=24  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=25  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=26  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=27  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=14  select_type=DERIVED  table=<derived15>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Using temporary; Using filesort
id=15  select_type=DERIVED  table=<derived13>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Using where; Using filesort
id=13  select_type=DERIVED  table=<derived2>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Using temporary
id=2  select_type=DERIVED  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=3  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=4  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=5  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=6  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=7  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=8  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=9  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=10  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=11  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=12  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
```

3. `lockPendingJobs:3`

```
id=1  select_type=PRIMARY  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=2  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=3  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
```

4. `claimJobs`

```
id=1  select_type=PRIMARY  table=d  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Table function: json_table; Using where
id=1  select_type=PRIMARY  table=j  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=*any*.d.id  Extra=
id=2  select_type=SUBQUERY  table=null  type=null  possible_keys=null  key=null  key_len=null  ref=null  Extra=Impossible WHERE
```

5. `readClaimedJobs`

```
id=1  select_type=PRIMARY  table=d  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Table function: json_table; Using where
id=1  select_type=PRIMARY  table=j  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=*any*.d.id  Extra=
id=1  select_type=PRIMARY  table=h  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=queuert_bench.j.chain_id  Extra=
id=2  select_type=DEPENDENT SUBQUERY  table=jb  type=ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=queuert_bench.j.id  Extra=
```

## startJobAttempts/prioritiesBatchLimit10

1. `lockLiveWorker`

```
id=1  select_type=PRIMARY  table=queuert_worker  type=const  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=const  Extra=
id=2  select_type=SUBQUERY  table=null  type=null  possible_keys=null  key=null  key_len=null  ref=null  Extra=Impossible WHERE
```

2. `planPendingJobBatches:11`

```
id=1  select_type=PRIMARY  table=<derived14>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Using where; Using temporary; Using filesort
id=1  select_type=PRIMARY  table=<derived16>  type=ref  possible_keys=key0  key=key0  key_len=1023  ref=p.type_name  Extra=Using where
id=16  select_type=DERIVED  table=<derived17>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Using temporary
id=17  select_type=DERIVED  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=18  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=19  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=20  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=21  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=22  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=23  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=24  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=25  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=26  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=27  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=14  select_type=DERIVED  table=<derived15>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Using temporary; Using filesort
id=15  select_type=DERIVED  table=<derived13>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Using where; Using filesort
id=13  select_type=DERIVED  table=<derived2>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Using temporary
id=2  select_type=DERIVED  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=3  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=4  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=5  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=6  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=7  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=8  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=9  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=10  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=11  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=12  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
```

3. `lockPendingJobs:3`

```
id=1  select_type=PRIMARY  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=2  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=3  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
```

4. `claimJobs`

```
id=1  select_type=PRIMARY  table=d  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Table function: json_table; Using where
id=1  select_type=PRIMARY  table=j  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=*any*.d.id  Extra=
id=2  select_type=SUBQUERY  table=null  type=null  possible_keys=null  key=null  key_len=null  ref=null  Extra=Impossible WHERE
```

5. `readClaimedJobs`

```
id=1  select_type=PRIMARY  table=d  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Table function: json_table; Using where
id=1  select_type=PRIMARY  table=j  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=*any*.d.id  Extra=
id=1  select_type=PRIMARY  table=h  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=queuert_bench.j.chain_id  Extra=
id=2  select_type=DEPENDENT SUBQUERY  table=jb  type=ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=queuert_bench.j.id  Extra=
```

## startJobAttempts/prioritiesBatch100

1. `lockLiveWorker`

```
id=1  select_type=PRIMARY  table=queuert_worker  type=const  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=const  Extra=
id=2  select_type=SUBQUERY  table=null  type=null  possible_keys=null  key=null  key_len=null  ref=null  Extra=Impossible WHERE
```

2. `readPresentLevels`

```
id=1  select_type=PRIMARY  table=l  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Table function: json_table; Using where
id=1  select_type=PRIMARY  table=p  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1041  ref=*any*.l.type_name,const,*any*.l.priority  Extra=Using where; Using index; FirstMatch(l)
```

3. `planPendingJobBatches:10`

```
id=1  select_type=PRIMARY  table=<derived13>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Using where; Using temporary; Using filesort
id=1  select_type=PRIMARY  table=<derived15>  type=ref  possible_keys=key0  key=key0  key_len=1023  ref=p.type_name  Extra=Using where
id=15  select_type=DERIVED  table=<derived16>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Using temporary
id=16  select_type=DERIVED  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=17  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=18  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=19  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=20  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=21  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=22  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=23  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=24  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=25  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=13  select_type=DERIVED  table=<derived14>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Using temporary; Using filesort
id=14  select_type=DERIVED  table=<derived12>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Using where; Using filesort
id=12  select_type=DERIVED  table=<derived2>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Using temporary
id=2  select_type=DERIVED  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=3  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=4  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=5  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=6  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=7  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=8  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=9  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=10  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=11  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
```

4. `lockPendingJobs:1`

```
id=1  select_type=SIMPLE  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
```

5. `claimJobs`

```
id=1  select_type=PRIMARY  table=d  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Table function: json_table; Using where
id=1  select_type=PRIMARY  table=j  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=*any*.d.id  Extra=
id=2  select_type=SUBQUERY  table=null  type=null  possible_keys=null  key=null  key_len=null  ref=null  Extra=Impossible WHERE
```

6. `readClaimedJobs`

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

1. `getStartAttemptDelayMs:11`

```
id=1  select_type=PRIMARY  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=2  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=3  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=4  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=5  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=6  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=7  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=8  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=9  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=10  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=11  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=12  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=13  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=14  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=15  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=16  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=17  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=18  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=19  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=20  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=21  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=22  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=null  select_type=UNION RESULT  table=<union1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Using filesort
```

## getStartAttemptDelayMs/batch100

1. `readPresentLevels`

```
id=1  select_type=PRIMARY  table=l  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Table function: json_table; Using where
id=1  select_type=PRIMARY  table=p  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1041  ref=*any*.l.type_name,const,*any*.l.priority  Extra=Using where; Using index; FirstMatch(l)
```

2. `getStartAttemptDelayMs:1`

```
id=1  select_type=PRIMARY  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=2  select_type=UNION  table=queuert_job  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=null  select_type=UNION RESULT  table=<union1,2>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Using filesort
```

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

3. `moveRescheduledChainsDueSince`

```
id=1  select_type=PRIMARY  table=d  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Table function: json_table; Using where
id=1  select_type=PRIMARY  table=j  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=*any*.d.id  Extra=
id=1  select_type=PRIMARY  table=h  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=queuert_bench.j.chain_id  Extra=
id=2  select_type=SUBQUERY  table=null  type=null  possible_keys=null  key=null  key_len=null  ref=null  Extra=Impossible WHERE
```

4. `getJobs`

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

3. `moveRescheduledChainsDueSince`

```
id=1  select_type=PRIMARY  table=d  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Table function: json_table; Using where
id=1  select_type=PRIMARY  table=j  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=*any*.d.id  Extra=
id=1  select_type=PRIMARY  table=h  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=queuert_bench.j.chain_id  Extra=
id=2  select_type=SUBQUERY  table=null  type=null  possible_keys=null  key=null  key_len=null  ref=null  Extra=Impossible WHERE
```

4. `getJobs`

```
id=1  select_type=SIMPLE  table=d  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Table function: json_table; Using where
id=1  select_type=SIMPLE  table=j  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=*any*.d.id  Extra=
id=1  select_type=SIMPLE  table=h  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=queuert_bench.j.chain_id  Extra=
```

## setChainPriorities/default

1. `setChainPriorities`

```
id=1  select_type=PRIMARY  table=d  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Table function: json_table; Using where
id=1  select_type=PRIMARY  table=j  type=ref  possible_keys=queuert_chain_index_idx  key=queuert_chain_index_idx  key_len=36  ref=*any*.d.chain_id  Extra=
id=2  select_type=SUBQUERY  table=null  type=null  possible_keys=null  key=null  key_len=null  ref=null  Extra=Impossible WHERE
```

2. `getChains`

```
id=1  select_type=PRIMARY  table=d  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Table function: json_table; Using where
id=1  select_type=PRIMARY  table=h  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=*any*.d.id  Extra=Using where
id=1  select_type=PRIMARY  table=t  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=func  Extra=Using where
id=2  select_type=DEPENDENT SUBQUERY  table=tail_lookup  type=ref  possible_keys=queuert_chain_index_idx  key=queuert_chain_index_idx  key_len=36  ref=queuert_bench.h.id  Extra=Using where; Using index
```

## setChainPriorities/batch100

1. `setChainPriorities`

```
id=1  select_type=PRIMARY  table=d  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Table function: json_table; Using where
id=1  select_type=PRIMARY  table=j  type=ref  possible_keys=queuert_chain_index_idx  key=queuert_chain_index_idx  key_len=36  ref=*any*.d.chain_id  Extra=
id=2  select_type=SUBQUERY  table=null  type=null  possible_keys=null  key=null  key_len=null  ref=null  Extra=Impossible WHERE
```

2. `getChains`

```
id=1  select_type=PRIMARY  table=d  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Table function: json_table; Using where
id=1  select_type=PRIMARY  table=h  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=*any*.d.id  Extra=Using where
id=1  select_type=PRIMARY  table=t  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=func  Extra=Using where
id=2  select_type=DEPENDENT SUBQUERY  table=tail_lookup  type=ref  possible_keys=queuert_chain_index_idx  key=queuert_chain_index_idx  key_len=36  ref=queuert_bench.h.id  Extra=Using where; Using index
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
id=1  select_type=SIMPLE  table=queuert_job  type=range  possible_keys=null  key=queuert_chain_due_idx  key_len=1022  ref=null  Extra=Using index for group-by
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
id=9  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_due_idx  key=queuert_chain_due_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=6  select_type=SUBQUERY  table=<derived7>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=7  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_due_idx  key=queuert_chain_due_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=4  select_type=SUBQUERY  table=<derived5>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=5  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_due_idx  key=queuert_chain_due_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=2  select_type=SUBQUERY  table=<derived3>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=3  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_due_idx  key=queuert_chain_due_idx  key_len=1050  ref=null  Extra=Using where; Using index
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
id=201  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_due_idx  key=queuert_chain_due_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=198  select_type=SUBQUERY  table=<derived199>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=199  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_due_idx  key=queuert_chain_due_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=196  select_type=SUBQUERY  table=<derived197>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=197  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_due_idx  key=queuert_chain_due_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=194  select_type=SUBQUERY  table=<derived195>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=195  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_due_idx  key=queuert_chain_due_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=192  select_type=SUBQUERY  table=<derived193>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=193  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_due_idx  key=queuert_chain_due_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=190  select_type=SUBQUERY  table=<derived191>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=191  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_due_idx  key=queuert_chain_due_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=188  select_type=SUBQUERY  table=<derived189>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=189  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_due_idx  key=queuert_chain_due_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=186  select_type=SUBQUERY  table=<derived187>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=187  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_due_idx  key=queuert_chain_due_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=184  select_type=SUBQUERY  table=<derived185>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=185  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_due_idx  key=queuert_chain_due_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=182  select_type=SUBQUERY  table=<derived183>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=183  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_due_idx  key=queuert_chain_due_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=180  select_type=SUBQUERY  table=<derived181>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=181  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_due_idx  key=queuert_chain_due_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=178  select_type=SUBQUERY  table=<derived179>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=179  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_due_idx  key=queuert_chain_due_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=176  select_type=SUBQUERY  table=<derived177>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=177  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_due_idx  key=queuert_chain_due_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=174  select_type=SUBQUERY  table=<derived175>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=175  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_due_idx  key=queuert_chain_due_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=172  select_type=SUBQUERY  table=<derived173>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=173  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_due_idx  key=queuert_chain_due_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=170  select_type=SUBQUERY  table=<derived171>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=171  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_due_idx  key=queuert_chain_due_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=168  select_type=SUBQUERY  table=<derived169>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=169  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_due_idx  key=queuert_chain_due_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=166  select_type=SUBQUERY  table=<derived167>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=167  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_due_idx  key=queuert_chain_due_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=164  select_type=SUBQUERY  table=<derived165>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=165  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_due_idx  key=queuert_chain_due_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=162  select_type=SUBQUERY  table=<derived163>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=163  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_due_idx  key=queuert_chain_due_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=160  select_type=SUBQUERY  table=<derived161>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=161  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_due_idx  key=queuert_chain_due_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=158  select_type=SUBQUERY  table=<derived159>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=159  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_due_idx  key=queuert_chain_due_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=156  select_type=SUBQUERY  table=<derived157>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=157  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_due_idx  key=queuert_chain_due_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=154  select_type=SUBQUERY  table=<derived155>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=155  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_due_idx  key=queuert_chain_due_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=152  select_type=SUBQUERY  table=<derived153>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=153  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_due_idx  key=queuert_chain_due_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=150  select_type=SUBQUERY  table=<derived151>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=151  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_due_idx  key=queuert_chain_due_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=148  select_type=SUBQUERY  table=<derived149>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=149  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_due_idx  key=queuert_chain_due_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=146  select_type=SUBQUERY  table=<derived147>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=147  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_due_idx  key=queuert_chain_due_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=144  select_type=SUBQUERY  table=<derived145>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=145  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_due_idx  key=queuert_chain_due_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=142  select_type=SUBQUERY  table=<derived143>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=143  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_due_idx  key=queuert_chain_due_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=140  select_type=SUBQUERY  table=<derived141>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=141  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_due_idx  key=queuert_chain_due_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=138  select_type=SUBQUERY  table=<derived139>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=139  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_due_idx  key=queuert_chain_due_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=136  select_type=SUBQUERY  table=<derived137>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=137  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_due_idx  key=queuert_chain_due_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=134  select_type=SUBQUERY  table=<derived135>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=135  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_due_idx  key=queuert_chain_due_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=132  select_type=SUBQUERY  table=<derived133>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=133  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_due_idx  key=queuert_chain_due_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=130  select_type=SUBQUERY  table=<derived131>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=131  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_due_idx  key=queuert_chain_due_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=128  select_type=SUBQUERY  table=<derived129>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=129  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_due_idx  key=queuert_chain_due_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=126  select_type=SUBQUERY  table=<derived127>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=127  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_due_idx  key=queuert_chain_due_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=124  select_type=SUBQUERY  table=<derived125>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=125  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_due_idx  key=queuert_chain_due_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=122  select_type=SUBQUERY  table=<derived123>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=123  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_due_idx  key=queuert_chain_due_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=120  select_type=SUBQUERY  table=<derived121>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=121  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_due_idx  key=queuert_chain_due_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=118  select_type=SUBQUERY  table=<derived119>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=119  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_due_idx  key=queuert_chain_due_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=116  select_type=SUBQUERY  table=<derived117>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=117  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_due_idx  key=queuert_chain_due_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=114  select_type=SUBQUERY  table=<derived115>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=115  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_due_idx  key=queuert_chain_due_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=112  select_type=SUBQUERY  table=<derived113>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=113  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_due_idx  key=queuert_chain_due_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=110  select_type=SUBQUERY  table=<derived111>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=111  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_due_idx  key=queuert_chain_due_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=108  select_type=SUBQUERY  table=<derived109>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=109  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_due_idx  key=queuert_chain_due_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=106  select_type=SUBQUERY  table=<derived107>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=107  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_due_idx  key=queuert_chain_due_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=104  select_type=SUBQUERY  table=<derived105>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=105  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_due_idx  key=queuert_chain_due_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=102  select_type=SUBQUERY  table=<derived103>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=103  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_due_idx  key=queuert_chain_due_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=100  select_type=SUBQUERY  table=<derived101>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=101  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_due_idx  key=queuert_chain_due_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=98  select_type=SUBQUERY  table=<derived99>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=99  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_due_idx  key=queuert_chain_due_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=96  select_type=SUBQUERY  table=<derived97>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=97  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_due_idx  key=queuert_chain_due_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=94  select_type=SUBQUERY  table=<derived95>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=95  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_due_idx  key=queuert_chain_due_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=92  select_type=SUBQUERY  table=<derived93>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=93  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_due_idx  key=queuert_chain_due_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=90  select_type=SUBQUERY  table=<derived91>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=91  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_due_idx  key=queuert_chain_due_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=88  select_type=SUBQUERY  table=<derived89>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=89  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_due_idx  key=queuert_chain_due_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=86  select_type=SUBQUERY  table=<derived87>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=87  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_due_idx  key=queuert_chain_due_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=84  select_type=SUBQUERY  table=<derived85>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=85  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_due_idx  key=queuert_chain_due_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=82  select_type=SUBQUERY  table=<derived83>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=83  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_due_idx  key=queuert_chain_due_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=80  select_type=SUBQUERY  table=<derived81>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=81  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_due_idx  key=queuert_chain_due_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=78  select_type=SUBQUERY  table=<derived79>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=79  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_due_idx  key=queuert_chain_due_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=76  select_type=SUBQUERY  table=<derived77>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=77  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_due_idx  key=queuert_chain_due_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=74  select_type=SUBQUERY  table=<derived75>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=75  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_due_idx  key=queuert_chain_due_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=72  select_type=SUBQUERY  table=<derived73>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=73  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_due_idx  key=queuert_chain_due_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=70  select_type=SUBQUERY  table=<derived71>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=71  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_due_idx  key=queuert_chain_due_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=68  select_type=SUBQUERY  table=<derived69>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=69  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_due_idx  key=queuert_chain_due_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=66  select_type=SUBQUERY  table=<derived67>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=67  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_due_idx  key=queuert_chain_due_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=64  select_type=SUBQUERY  table=<derived65>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=65  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_due_idx  key=queuert_chain_due_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=62  select_type=SUBQUERY  table=<derived63>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=63  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_due_idx  key=queuert_chain_due_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=60  select_type=SUBQUERY  table=<derived61>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=61  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_due_idx  key=queuert_chain_due_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=58  select_type=SUBQUERY  table=<derived59>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=59  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_due_idx  key=queuert_chain_due_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=56  select_type=SUBQUERY  table=<derived57>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=57  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_due_idx  key=queuert_chain_due_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=54  select_type=SUBQUERY  table=<derived55>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=55  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_due_idx  key=queuert_chain_due_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=52  select_type=SUBQUERY  table=<derived53>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=53  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_due_idx  key=queuert_chain_due_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=50  select_type=SUBQUERY  table=<derived51>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=51  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_due_idx  key=queuert_chain_due_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=48  select_type=SUBQUERY  table=<derived49>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=49  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_due_idx  key=queuert_chain_due_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=46  select_type=SUBQUERY  table=<derived47>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=47  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_due_idx  key=queuert_chain_due_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=44  select_type=SUBQUERY  table=<derived45>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=45  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_due_idx  key=queuert_chain_due_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=42  select_type=SUBQUERY  table=<derived43>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=43  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_due_idx  key=queuert_chain_due_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=40  select_type=SUBQUERY  table=<derived41>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=41  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_due_idx  key=queuert_chain_due_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=38  select_type=SUBQUERY  table=<derived39>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=39  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_due_idx  key=queuert_chain_due_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=36  select_type=SUBQUERY  table=<derived37>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=37  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_due_idx  key=queuert_chain_due_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=34  select_type=SUBQUERY  table=<derived35>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=35  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_due_idx  key=queuert_chain_due_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=32  select_type=SUBQUERY  table=<derived33>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=33  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_due_idx  key=queuert_chain_due_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=30  select_type=SUBQUERY  table=<derived31>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=31  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_due_idx  key=queuert_chain_due_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=28  select_type=SUBQUERY  table=<derived29>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=29  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_due_idx  key=queuert_chain_due_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=26  select_type=SUBQUERY  table=<derived27>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=27  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_due_idx  key=queuert_chain_due_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=24  select_type=SUBQUERY  table=<derived25>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=25  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_due_idx  key=queuert_chain_due_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=22  select_type=SUBQUERY  table=<derived23>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=23  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_due_idx  key=queuert_chain_due_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=20  select_type=SUBQUERY  table=<derived21>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=21  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_due_idx  key=queuert_chain_due_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=18  select_type=SUBQUERY  table=<derived19>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=19  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_due_idx  key=queuert_chain_due_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=16  select_type=SUBQUERY  table=<derived17>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=17  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_due_idx  key=queuert_chain_due_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=14  select_type=SUBQUERY  table=<derived15>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=15  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_due_idx  key=queuert_chain_due_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=12  select_type=SUBQUERY  table=<derived13>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=13  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_due_idx  key=queuert_chain_due_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=10  select_type=SUBQUERY  table=<derived11>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=11  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_due_idx  key=queuert_chain_due_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=8  select_type=SUBQUERY  table=<derived9>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=9  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_due_idx  key=queuert_chain_due_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=6  select_type=SUBQUERY  table=<derived7>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=7  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_due_idx  key=queuert_chain_due_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=4  select_type=SUBQUERY  table=<derived5>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=5  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_due_idx  key=queuert_chain_due_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=2  select_type=SUBQUERY  table=<derived3>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=3  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_due_idx  key=queuert_chain_due_idx  key_len=1050  ref=null  Extra=Using where; Using index
```

## countJobs/default

1. `dynamic`

```
id=1  select_type=PRIMARY  table=null  type=null  possible_keys=null  key=null  key_len=null  ref=null  Extra=No tables used
id=47  select_type=SUBQUERY  table=<derived49>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=49  select_type=DERIVED  table=<derived48>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=48  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=44  select_type=SUBQUERY  table=<derived46>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=46  select_type=DERIVED  table=<derived45>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=45  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=41  select_type=SUBQUERY  table=<derived43>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=43  select_type=DERIVED  table=<derived42>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=42  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=38  select_type=SUBQUERY  table=<derived40>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=40  select_type=DERIVED  table=<derived39>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=39  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=35  select_type=SUBQUERY  table=<derived37>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=37  select_type=DERIVED  table=<derived36>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=36  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=32  select_type=SUBQUERY  table=<derived34>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=34  select_type=DERIVED  table=<derived33>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=33  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=29  select_type=SUBQUERY  table=<derived31>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=31  select_type=DERIVED  table=<derived30>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=30  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=26  select_type=SUBQUERY  table=<derived28>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=28  select_type=DERIVED  table=<derived27>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=27  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=23  select_type=SUBQUERY  table=<derived25>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=25  select_type=DERIVED  table=<derived24>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=24  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=20  select_type=SUBQUERY  table=<derived22>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=22  select_type=DERIVED  table=<derived21>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=21  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=17  select_type=SUBQUERY  table=<derived19>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=19  select_type=DERIVED  table=<derived18>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=18  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=14  select_type=SUBQUERY  table=<derived16>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=16  select_type=DERIVED  table=<derived15>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=15  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=11  select_type=SUBQUERY  table=<derived13>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=13  select_type=DERIVED  table=<derived12>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=12  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=8  select_type=SUBQUERY  table=<derived10>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=10  select_type=DERIVED  table=<derived9>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=9  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=5  select_type=SUBQUERY  table=<derived7>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=7  select_type=DERIVED  table=<derived6>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=6  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=2  select_type=SUBQUERY  table=<derived4>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=4  select_type=DERIVED  table=<derived3>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=3  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
```

## countJobs/failing

1. `dynamic`

```
id=1  select_type=PRIMARY  table=null  type=null  possible_keys=null  key=null  key_len=null  ref=null  Extra=No tables used
id=11  select_type=SUBQUERY  table=<derived13>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=13  select_type=DERIVED  table=<derived12>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=12  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=8  select_type=SUBQUERY  table=<derived10>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=10  select_type=DERIVED  table=<derived9>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=9  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=5  select_type=SUBQUERY  table=<derived7>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=7  select_type=DERIVED  table=<derived6>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=6  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=2  select_type=SUBQUERY  table=<derived4>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=4  select_type=DERIVED  table=<derived3>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=3  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
```

## countJobs/due

1. `dynamic`

```
id=1  select_type=PRIMARY  table=null  type=null  possible_keys=null  key=null  key_len=null  ref=null  Extra=No tables used
id=26  select_type=SUBQUERY  table=<derived27>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=27  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=28  select_type=UNION  table=j  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=29  select_type=UNION  table=j  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=30  select_type=UNION  table=j  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=31  select_type=UNION  table=j  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=32  select_type=UNION  table=j  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=33  select_type=UNION  table=j  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=34  select_type=UNION  table=j  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=35  select_type=UNION  table=j  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=36  select_type=UNION  table=j  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=37  select_type=UNION  table=j  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=14  select_type=SUBQUERY  table=<derived15>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=15  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=16  select_type=UNION  table=j  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=17  select_type=UNION  table=j  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=18  select_type=UNION  table=j  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=19  select_type=UNION  table=j  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=20  select_type=UNION  table=j  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=21  select_type=UNION  table=j  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=22  select_type=UNION  table=j  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=23  select_type=UNION  table=j  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=24  select_type=UNION  table=j  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=25  select_type=UNION  table=j  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=2  select_type=SUBQUERY  table=<derived3>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=3  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=4  select_type=UNION  table=j  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=5  select_type=UNION  table=j  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=6  select_type=UNION  table=j  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=7  select_type=UNION  table=j  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=8  select_type=UNION  table=j  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=9  select_type=UNION  table=j  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=10  select_type=UNION  table=j  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=11  select_type=UNION  table=j  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=12  select_type=UNION  table=j  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=13  select_type=UNION  table=j  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
```

## countJobs/batch100

1. `dynamic`

```
id=1  select_type=PRIMARY  table=null  type=null  possible_keys=null  key=null  key_len=null  ref=null  Extra=No tables used
id=299  select_type=SUBQUERY  table=<derived301>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=301  select_type=DERIVED  table=<derived300>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=300  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=296  select_type=SUBQUERY  table=<derived298>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=298  select_type=DERIVED  table=<derived297>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=297  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=293  select_type=SUBQUERY  table=<derived295>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=295  select_type=DERIVED  table=<derived294>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=294  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=290  select_type=SUBQUERY  table=<derived292>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=292  select_type=DERIVED  table=<derived291>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=291  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=287  select_type=SUBQUERY  table=<derived289>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=289  select_type=DERIVED  table=<derived288>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=288  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=284  select_type=SUBQUERY  table=<derived286>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=286  select_type=DERIVED  table=<derived285>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=285  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=281  select_type=SUBQUERY  table=<derived283>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=283  select_type=DERIVED  table=<derived282>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=282  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=278  select_type=SUBQUERY  table=<derived280>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=280  select_type=DERIVED  table=<derived279>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=279  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=275  select_type=SUBQUERY  table=<derived277>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=277  select_type=DERIVED  table=<derived276>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=276  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=272  select_type=SUBQUERY  table=<derived274>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=274  select_type=DERIVED  table=<derived273>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=273  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=269  select_type=SUBQUERY  table=<derived271>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=271  select_type=DERIVED  table=<derived270>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=270  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=266  select_type=SUBQUERY  table=<derived268>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=268  select_type=DERIVED  table=<derived267>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=267  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=263  select_type=SUBQUERY  table=<derived265>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=265  select_type=DERIVED  table=<derived264>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=264  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=260  select_type=SUBQUERY  table=<derived262>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=262  select_type=DERIVED  table=<derived261>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=261  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=257  select_type=SUBQUERY  table=<derived259>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=259  select_type=DERIVED  table=<derived258>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=258  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=254  select_type=SUBQUERY  table=<derived256>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=256  select_type=DERIVED  table=<derived255>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=255  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=251  select_type=SUBQUERY  table=<derived253>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=253  select_type=DERIVED  table=<derived252>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=252  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=248  select_type=SUBQUERY  table=<derived250>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=250  select_type=DERIVED  table=<derived249>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=249  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=245  select_type=SUBQUERY  table=<derived247>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=247  select_type=DERIVED  table=<derived246>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=246  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=242  select_type=SUBQUERY  table=<derived244>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=244  select_type=DERIVED  table=<derived243>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=243  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=239  select_type=SUBQUERY  table=<derived241>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=241  select_type=DERIVED  table=<derived240>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=240  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=236  select_type=SUBQUERY  table=<derived238>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=238  select_type=DERIVED  table=<derived237>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=237  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=233  select_type=SUBQUERY  table=<derived235>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=235  select_type=DERIVED  table=<derived234>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=234  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=230  select_type=SUBQUERY  table=<derived232>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=232  select_type=DERIVED  table=<derived231>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=231  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=227  select_type=SUBQUERY  table=<derived229>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=229  select_type=DERIVED  table=<derived228>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=228  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=224  select_type=SUBQUERY  table=<derived226>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=226  select_type=DERIVED  table=<derived225>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=225  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=221  select_type=SUBQUERY  table=<derived223>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=223  select_type=DERIVED  table=<derived222>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=222  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=218  select_type=SUBQUERY  table=<derived220>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=220  select_type=DERIVED  table=<derived219>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=219  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=215  select_type=SUBQUERY  table=<derived217>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=217  select_type=DERIVED  table=<derived216>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=216  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=212  select_type=SUBQUERY  table=<derived214>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=214  select_type=DERIVED  table=<derived213>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=213  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=209  select_type=SUBQUERY  table=<derived211>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=211  select_type=DERIVED  table=<derived210>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=210  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=206  select_type=SUBQUERY  table=<derived208>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=208  select_type=DERIVED  table=<derived207>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=207  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=203  select_type=SUBQUERY  table=<derived205>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=205  select_type=DERIVED  table=<derived204>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=204  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=200  select_type=SUBQUERY  table=<derived202>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=202  select_type=DERIVED  table=<derived201>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=201  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=197  select_type=SUBQUERY  table=<derived199>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=199  select_type=DERIVED  table=<derived198>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=198  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=194  select_type=SUBQUERY  table=<derived196>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=196  select_type=DERIVED  table=<derived195>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=195  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=191  select_type=SUBQUERY  table=<derived193>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=193  select_type=DERIVED  table=<derived192>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=192  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=188  select_type=SUBQUERY  table=<derived190>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=190  select_type=DERIVED  table=<derived189>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=189  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=185  select_type=SUBQUERY  table=<derived187>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=187  select_type=DERIVED  table=<derived186>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=186  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=182  select_type=SUBQUERY  table=<derived184>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=184  select_type=DERIVED  table=<derived183>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=183  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=179  select_type=SUBQUERY  table=<derived181>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=181  select_type=DERIVED  table=<derived180>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=180  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=176  select_type=SUBQUERY  table=<derived178>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=178  select_type=DERIVED  table=<derived177>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=177  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=173  select_type=SUBQUERY  table=<derived175>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=175  select_type=DERIVED  table=<derived174>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=174  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=170  select_type=SUBQUERY  table=<derived172>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=172  select_type=DERIVED  table=<derived171>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=171  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=167  select_type=SUBQUERY  table=<derived169>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=169  select_type=DERIVED  table=<derived168>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=168  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=164  select_type=SUBQUERY  table=<derived166>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=166  select_type=DERIVED  table=<derived165>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=165  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=161  select_type=SUBQUERY  table=<derived163>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=163  select_type=DERIVED  table=<derived162>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=162  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=158  select_type=SUBQUERY  table=<derived160>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=160  select_type=DERIVED  table=<derived159>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=159  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=155  select_type=SUBQUERY  table=<derived157>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=157  select_type=DERIVED  table=<derived156>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=156  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=152  select_type=SUBQUERY  table=<derived154>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=154  select_type=DERIVED  table=<derived153>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=153  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=149  select_type=SUBQUERY  table=<derived151>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=151  select_type=DERIVED  table=<derived150>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=150  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=146  select_type=SUBQUERY  table=<derived148>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=148  select_type=DERIVED  table=<derived147>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=147  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=143  select_type=SUBQUERY  table=<derived145>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=145  select_type=DERIVED  table=<derived144>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=144  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=140  select_type=SUBQUERY  table=<derived142>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=142  select_type=DERIVED  table=<derived141>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=141  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=137  select_type=SUBQUERY  table=<derived139>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=139  select_type=DERIVED  table=<derived138>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=138  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=134  select_type=SUBQUERY  table=<derived136>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=136  select_type=DERIVED  table=<derived135>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=135  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=131  select_type=SUBQUERY  table=<derived133>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=133  select_type=DERIVED  table=<derived132>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=132  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=128  select_type=SUBQUERY  table=<derived130>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=130  select_type=DERIVED  table=<derived129>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=129  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=125  select_type=SUBQUERY  table=<derived127>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=127  select_type=DERIVED  table=<derived126>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=126  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=122  select_type=SUBQUERY  table=<derived124>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=124  select_type=DERIVED  table=<derived123>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=123  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=119  select_type=SUBQUERY  table=<derived121>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=121  select_type=DERIVED  table=<derived120>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=120  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=116  select_type=SUBQUERY  table=<derived118>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=118  select_type=DERIVED  table=<derived117>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=117  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=113  select_type=SUBQUERY  table=<derived115>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=115  select_type=DERIVED  table=<derived114>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=114  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=110  select_type=SUBQUERY  table=<derived112>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=112  select_type=DERIVED  table=<derived111>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=111  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=107  select_type=SUBQUERY  table=<derived109>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=109  select_type=DERIVED  table=<derived108>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=108  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=104  select_type=SUBQUERY  table=<derived106>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=106  select_type=DERIVED  table=<derived105>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=105  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=101  select_type=SUBQUERY  table=<derived103>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=103  select_type=DERIVED  table=<derived102>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=102  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=98  select_type=SUBQUERY  table=<derived100>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=100  select_type=DERIVED  table=<derived99>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=99  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=95  select_type=SUBQUERY  table=<derived97>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=97  select_type=DERIVED  table=<derived96>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=96  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=92  select_type=SUBQUERY  table=<derived94>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=94  select_type=DERIVED  table=<derived93>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=93  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=89  select_type=SUBQUERY  table=<derived91>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=91  select_type=DERIVED  table=<derived90>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=90  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=86  select_type=SUBQUERY  table=<derived88>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=88  select_type=DERIVED  table=<derived87>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=87  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=83  select_type=SUBQUERY  table=<derived85>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=85  select_type=DERIVED  table=<derived84>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=84  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=80  select_type=SUBQUERY  table=<derived82>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=82  select_type=DERIVED  table=<derived81>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=81  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=77  select_type=SUBQUERY  table=<derived79>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=79  select_type=DERIVED  table=<derived78>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=78  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=74  select_type=SUBQUERY  table=<derived76>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=76  select_type=DERIVED  table=<derived75>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=75  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=71  select_type=SUBQUERY  table=<derived73>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=73  select_type=DERIVED  table=<derived72>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=72  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=68  select_type=SUBQUERY  table=<derived70>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=70  select_type=DERIVED  table=<derived69>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=69  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=65  select_type=SUBQUERY  table=<derived67>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=67  select_type=DERIVED  table=<derived66>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=66  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=62  select_type=SUBQUERY  table=<derived64>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=64  select_type=DERIVED  table=<derived63>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=63  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=59  select_type=SUBQUERY  table=<derived61>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=61  select_type=DERIVED  table=<derived60>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=60  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=56  select_type=SUBQUERY  table=<derived58>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=58  select_type=DERIVED  table=<derived57>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=57  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=53  select_type=SUBQUERY  table=<derived55>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=55  select_type=DERIVED  table=<derived54>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=54  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=50  select_type=SUBQUERY  table=<derived52>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=52  select_type=DERIVED  table=<derived51>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=51  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=47  select_type=SUBQUERY  table=<derived49>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=49  select_type=DERIVED  table=<derived48>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=48  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=44  select_type=SUBQUERY  table=<derived46>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=46  select_type=DERIVED  table=<derived45>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=45  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=41  select_type=SUBQUERY  table=<derived43>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=43  select_type=DERIVED  table=<derived42>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=42  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=38  select_type=SUBQUERY  table=<derived40>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=40  select_type=DERIVED  table=<derived39>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=39  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=35  select_type=SUBQUERY  table=<derived37>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=37  select_type=DERIVED  table=<derived36>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=36  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=32  select_type=SUBQUERY  table=<derived34>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=34  select_type=DERIVED  table=<derived33>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=33  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=29  select_type=SUBQUERY  table=<derived31>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=31  select_type=DERIVED  table=<derived30>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=30  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=26  select_type=SUBQUERY  table=<derived28>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=28  select_type=DERIVED  table=<derived27>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=27  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=23  select_type=SUBQUERY  table=<derived25>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=25  select_type=DERIVED  table=<derived24>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=24  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=20  select_type=SUBQUERY  table=<derived22>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=22  select_type=DERIVED  table=<derived21>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=21  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=17  select_type=SUBQUERY  table=<derived19>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=19  select_type=DERIVED  table=<derived18>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=18  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=14  select_type=SUBQUERY  table=<derived16>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=16  select_type=DERIVED  table=<derived15>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=15  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=11  select_type=SUBQUERY  table=<derived13>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=13  select_type=DERIVED  table=<derived12>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=12  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=8  select_type=SUBQUERY  table=<derived10>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=10  select_type=DERIVED  table=<derived9>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=9  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=5  select_type=SUBQUERY  table=<derived7>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=7  select_type=DERIVED  table=<derived6>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=6  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
id=2  select_type=SUBQUERY  table=<derived4>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=4  select_type=DERIVED  table=<derived3>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=3  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using where; Using index
```

## countJobs/failingBatch100

1. `dynamic`

```
id=1  select_type=PRIMARY  table=null  type=null  possible_keys=null  key=null  key_len=null  ref=null  Extra=No tables used
id=299  select_type=SUBQUERY  table=<derived301>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=301  select_type=DERIVED  table=<derived300>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=300  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=296  select_type=SUBQUERY  table=<derived298>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=298  select_type=DERIVED  table=<derived297>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=297  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=293  select_type=SUBQUERY  table=<derived295>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=295  select_type=DERIVED  table=<derived294>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=294  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=290  select_type=SUBQUERY  table=<derived292>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=292  select_type=DERIVED  table=<derived291>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=291  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=287  select_type=SUBQUERY  table=<derived289>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=289  select_type=DERIVED  table=<derived288>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=288  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=284  select_type=SUBQUERY  table=<derived286>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=286  select_type=DERIVED  table=<derived285>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=285  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=281  select_type=SUBQUERY  table=<derived283>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=283  select_type=DERIVED  table=<derived282>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=282  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=278  select_type=SUBQUERY  table=<derived280>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=280  select_type=DERIVED  table=<derived279>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=279  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=275  select_type=SUBQUERY  table=<derived277>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=277  select_type=DERIVED  table=<derived276>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=276  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=272  select_type=SUBQUERY  table=<derived274>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=274  select_type=DERIVED  table=<derived273>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=273  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=269  select_type=SUBQUERY  table=<derived271>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=271  select_type=DERIVED  table=<derived270>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=270  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=266  select_type=SUBQUERY  table=<derived268>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=268  select_type=DERIVED  table=<derived267>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=267  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=263  select_type=SUBQUERY  table=<derived265>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=265  select_type=DERIVED  table=<derived264>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=264  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=260  select_type=SUBQUERY  table=<derived262>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=262  select_type=DERIVED  table=<derived261>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=261  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=257  select_type=SUBQUERY  table=<derived259>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=259  select_type=DERIVED  table=<derived258>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=258  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=254  select_type=SUBQUERY  table=<derived256>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=256  select_type=DERIVED  table=<derived255>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=255  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=251  select_type=SUBQUERY  table=<derived253>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=253  select_type=DERIVED  table=<derived252>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=252  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=248  select_type=SUBQUERY  table=<derived250>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=250  select_type=DERIVED  table=<derived249>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=249  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=245  select_type=SUBQUERY  table=<derived247>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=247  select_type=DERIVED  table=<derived246>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=246  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=242  select_type=SUBQUERY  table=<derived244>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=244  select_type=DERIVED  table=<derived243>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=243  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=239  select_type=SUBQUERY  table=<derived241>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=241  select_type=DERIVED  table=<derived240>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=240  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=236  select_type=SUBQUERY  table=<derived238>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=238  select_type=DERIVED  table=<derived237>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=237  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=233  select_type=SUBQUERY  table=<derived235>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=235  select_type=DERIVED  table=<derived234>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=234  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=230  select_type=SUBQUERY  table=<derived232>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=232  select_type=DERIVED  table=<derived231>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=231  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=227  select_type=SUBQUERY  table=<derived229>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=229  select_type=DERIVED  table=<derived228>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=228  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=224  select_type=SUBQUERY  table=<derived226>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=226  select_type=DERIVED  table=<derived225>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=225  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=221  select_type=SUBQUERY  table=<derived223>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=223  select_type=DERIVED  table=<derived222>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=222  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=218  select_type=SUBQUERY  table=<derived220>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=220  select_type=DERIVED  table=<derived219>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=219  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=215  select_type=SUBQUERY  table=<derived217>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=217  select_type=DERIVED  table=<derived216>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=216  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=212  select_type=SUBQUERY  table=<derived214>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=214  select_type=DERIVED  table=<derived213>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=213  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=209  select_type=SUBQUERY  table=<derived211>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=211  select_type=DERIVED  table=<derived210>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=210  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=206  select_type=SUBQUERY  table=<derived208>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=208  select_type=DERIVED  table=<derived207>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=207  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=203  select_type=SUBQUERY  table=<derived205>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=205  select_type=DERIVED  table=<derived204>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=204  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=200  select_type=SUBQUERY  table=<derived202>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=202  select_type=DERIVED  table=<derived201>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=201  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=197  select_type=SUBQUERY  table=<derived199>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=199  select_type=DERIVED  table=<derived198>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=198  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=194  select_type=SUBQUERY  table=<derived196>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=196  select_type=DERIVED  table=<derived195>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=195  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=191  select_type=SUBQUERY  table=<derived193>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=193  select_type=DERIVED  table=<derived192>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=192  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=188  select_type=SUBQUERY  table=<derived190>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=190  select_type=DERIVED  table=<derived189>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=189  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=185  select_type=SUBQUERY  table=<derived187>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=187  select_type=DERIVED  table=<derived186>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=186  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=182  select_type=SUBQUERY  table=<derived184>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=184  select_type=DERIVED  table=<derived183>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=183  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=179  select_type=SUBQUERY  table=<derived181>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=181  select_type=DERIVED  table=<derived180>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=180  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=176  select_type=SUBQUERY  table=<derived178>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=178  select_type=DERIVED  table=<derived177>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=177  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=173  select_type=SUBQUERY  table=<derived175>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=175  select_type=DERIVED  table=<derived174>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=174  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=170  select_type=SUBQUERY  table=<derived172>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=172  select_type=DERIVED  table=<derived171>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=171  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=167  select_type=SUBQUERY  table=<derived169>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=169  select_type=DERIVED  table=<derived168>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=168  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=164  select_type=SUBQUERY  table=<derived166>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=166  select_type=DERIVED  table=<derived165>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=165  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=161  select_type=SUBQUERY  table=<derived163>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=163  select_type=DERIVED  table=<derived162>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=162  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=158  select_type=SUBQUERY  table=<derived160>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=160  select_type=DERIVED  table=<derived159>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=159  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=155  select_type=SUBQUERY  table=<derived157>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=157  select_type=DERIVED  table=<derived156>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=156  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=152  select_type=SUBQUERY  table=<derived154>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=154  select_type=DERIVED  table=<derived153>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=153  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=149  select_type=SUBQUERY  table=<derived151>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=151  select_type=DERIVED  table=<derived150>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=150  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=146  select_type=SUBQUERY  table=<derived148>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=148  select_type=DERIVED  table=<derived147>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=147  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=143  select_type=SUBQUERY  table=<derived145>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=145  select_type=DERIVED  table=<derived144>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=144  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=140  select_type=SUBQUERY  table=<derived142>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=142  select_type=DERIVED  table=<derived141>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=141  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=137  select_type=SUBQUERY  table=<derived139>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=139  select_type=DERIVED  table=<derived138>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=138  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=134  select_type=SUBQUERY  table=<derived136>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=136  select_type=DERIVED  table=<derived135>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=135  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=131  select_type=SUBQUERY  table=<derived133>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=133  select_type=DERIVED  table=<derived132>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=132  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=128  select_type=SUBQUERY  table=<derived130>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=130  select_type=DERIVED  table=<derived129>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=129  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=125  select_type=SUBQUERY  table=<derived127>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=127  select_type=DERIVED  table=<derived126>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=126  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=122  select_type=SUBQUERY  table=<derived124>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=124  select_type=DERIVED  table=<derived123>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=123  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=119  select_type=SUBQUERY  table=<derived121>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=121  select_type=DERIVED  table=<derived120>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=120  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=116  select_type=SUBQUERY  table=<derived118>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=118  select_type=DERIVED  table=<derived117>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=117  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=113  select_type=SUBQUERY  table=<derived115>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=115  select_type=DERIVED  table=<derived114>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=114  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=110  select_type=SUBQUERY  table=<derived112>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=112  select_type=DERIVED  table=<derived111>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=111  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=107  select_type=SUBQUERY  table=<derived109>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=109  select_type=DERIVED  table=<derived108>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=108  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=104  select_type=SUBQUERY  table=<derived106>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=106  select_type=DERIVED  table=<derived105>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=105  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=101  select_type=SUBQUERY  table=<derived103>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=103  select_type=DERIVED  table=<derived102>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=102  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=98  select_type=SUBQUERY  table=<derived100>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=100  select_type=DERIVED  table=<derived99>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=99  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=95  select_type=SUBQUERY  table=<derived97>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=97  select_type=DERIVED  table=<derived96>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=96  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=92  select_type=SUBQUERY  table=<derived94>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=94  select_type=DERIVED  table=<derived93>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=93  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=89  select_type=SUBQUERY  table=<derived91>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=91  select_type=DERIVED  table=<derived90>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=90  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=86  select_type=SUBQUERY  table=<derived88>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=88  select_type=DERIVED  table=<derived87>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=87  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=83  select_type=SUBQUERY  table=<derived85>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=85  select_type=DERIVED  table=<derived84>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=84  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=80  select_type=SUBQUERY  table=<derived82>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=82  select_type=DERIVED  table=<derived81>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=81  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=77  select_type=SUBQUERY  table=<derived79>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=79  select_type=DERIVED  table=<derived78>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=78  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=74  select_type=SUBQUERY  table=<derived76>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=76  select_type=DERIVED  table=<derived75>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=75  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=71  select_type=SUBQUERY  table=<derived73>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=73  select_type=DERIVED  table=<derived72>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=72  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=68  select_type=SUBQUERY  table=<derived70>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=70  select_type=DERIVED  table=<derived69>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=69  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=65  select_type=SUBQUERY  table=<derived67>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=67  select_type=DERIVED  table=<derived66>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=66  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=62  select_type=SUBQUERY  table=<derived64>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=64  select_type=DERIVED  table=<derived63>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=63  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=59  select_type=SUBQUERY  table=<derived61>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=61  select_type=DERIVED  table=<derived60>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=60  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=56  select_type=SUBQUERY  table=<derived58>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=58  select_type=DERIVED  table=<derived57>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=57  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=53  select_type=SUBQUERY  table=<derived55>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=55  select_type=DERIVED  table=<derived54>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=54  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=50  select_type=SUBQUERY  table=<derived52>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=52  select_type=DERIVED  table=<derived51>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=51  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=47  select_type=SUBQUERY  table=<derived49>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=49  select_type=DERIVED  table=<derived48>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=48  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=44  select_type=SUBQUERY  table=<derived46>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=46  select_type=DERIVED  table=<derived45>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=45  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=41  select_type=SUBQUERY  table=<derived43>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=43  select_type=DERIVED  table=<derived42>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=42  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=38  select_type=SUBQUERY  table=<derived40>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=40  select_type=DERIVED  table=<derived39>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=39  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=35  select_type=SUBQUERY  table=<derived37>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=37  select_type=DERIVED  table=<derived36>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=36  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=32  select_type=SUBQUERY  table=<derived34>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=34  select_type=DERIVED  table=<derived33>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=33  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=29  select_type=SUBQUERY  table=<derived31>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=31  select_type=DERIVED  table=<derived30>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=30  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=26  select_type=SUBQUERY  table=<derived28>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=28  select_type=DERIVED  table=<derived27>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=27  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=23  select_type=SUBQUERY  table=<derived25>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=25  select_type=DERIVED  table=<derived24>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=24  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=20  select_type=SUBQUERY  table=<derived22>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=22  select_type=DERIVED  table=<derived21>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=21  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=17  select_type=SUBQUERY  table=<derived19>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=19  select_type=DERIVED  table=<derived18>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=18  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=14  select_type=SUBQUERY  table=<derived16>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=16  select_type=DERIVED  table=<derived15>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=15  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=11  select_type=SUBQUERY  table=<derived13>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=13  select_type=DERIVED  table=<derived12>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=12  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=8  select_type=SUBQUERY  table=<derived10>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=10  select_type=DERIVED  table=<derived9>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=9  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=5  select_type=SUBQUERY  table=<derived7>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=7  select_type=DERIVED  table=<derived6>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=6  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_failing_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using where; Using index
id=2  select_type=SUBQUERY  table=<derived4>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
id=4  select_type=DERIVED  table=<derived3>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=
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
id=1  select_type=SIMPLE  table=j  type=range  possible_keys=queuert_chain_index_idx,queuert_job_idx,queuert_chain_idx,queuert_chain_running_idx,queuert_chain_completed_idx,queuert_chain_blocking_idx,queuert_job_failing_idx,queuert_job_status_idx,queuert_chain_due_idx  key=queuert_job_idx  key_len=1022  ref=null  Extra=Using index condition
id=1  select_type=SIMPLE  table=h  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=queuert_bench.j.chain_id  Extra=
```

## listJobs/noStatus/fromTo

1. `dynamic`

```
id=1  select_type=SIMPLE  table=j  type=range  possible_keys=queuert_chain_index_idx,queuert_job_idx,queuert_chain_idx,queuert_chain_running_idx,queuert_chain_completed_idx,queuert_chain_blocking_idx,queuert_job_failing_idx,queuert_job_status_idx,queuert_chain_due_idx  key=queuert_job_idx  key_len=1030  ref=null  Extra=Using index condition
id=1  select_type=SIMPLE  table=h  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=queuert_bench.j.chain_id  Extra=
```

## listJobs/noStatus/cursor

1. `dynamic`

```
id=1  select_type=SIMPLE  table=j  type=range  possible_keys=queuert_chain_index_idx,queuert_job_idx,queuert_chain_idx,queuert_chain_running_idx,queuert_chain_completed_idx,queuert_chain_blocking_idx,queuert_job_failing_idx,queuert_job_status_idx,queuert_chain_due_idx  key=queuert_job_idx  key_len=1022  ref=null  Extra=Using index condition
id=1  select_type=SIMPLE  table=h  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=queuert_bench.j.chain_id  Extra=
```

2. `dynamic`

```
id=1  select_type=SIMPLE  table=j  type=range  possible_keys=PRIMARY,queuert_chain_index_idx,queuert_job_idx,queuert_chain_idx,queuert_chain_running_idx,queuert_chain_completed_idx,queuert_chain_blocking_idx,queuert_job_failing_idx,queuert_job_status_idx,queuert_chain_due_idx  key=queuert_job_idx  key_len=1066  ref=null  Extra=Using index condition
id=1  select_type=SIMPLE  table=h  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=queuert_bench.j.chain_id  Extra=
```

## listJobs/pending/default

1. `dynamic`

```
id=1  select_type=PRIMARY  table=<derived2>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Using filesort
id=1  select_type=PRIMARY  table=j  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=d.id  Extra=
id=1  select_type=PRIMARY  table=h  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=queuert_bench.j.chain_id  Extra=
id=2  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1041  ref=const,const,const  Extra=Using where; Using index
id=3  select_type=UNION  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1041  ref=const,const,const  Extra=Using where; Using index
id=4  select_type=UNION  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1041  ref=const,const,const  Extra=Using where; Using index
id=5  select_type=UNION  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1041  ref=const,const,const  Extra=Using where; Using index
id=6  select_type=UNION  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1041  ref=const,const,const  Extra=Using where; Using index
id=7  select_type=UNION  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1041  ref=const,const,const  Extra=Using where; Using index
id=8  select_type=UNION  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1041  ref=const,const,const  Extra=Using where; Using index
id=9  select_type=UNION  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1041  ref=const,const,const  Extra=Using where; Using index
id=10  select_type=UNION  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1041  ref=const,const,const  Extra=Using where; Using index
id=11  select_type=UNION  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1041  ref=const,const,const  Extra=Using where; Using index
id=12  select_type=UNION  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1041  ref=const,const,const  Extra=Using where; Using index
id=null  select_type=UNION RESULT  table=<union2,3,4,5,6,7,8,9,10,11,12>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Using filesort
```

## listJobs/pending/fromTo

1. `dynamic`

```
id=1  select_type=PRIMARY  table=<derived2>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Using filesort
id=1  select_type=PRIMARY  table=j  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=d.id  Extra=
id=1  select_type=PRIMARY  table=h  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=queuert_bench.j.chain_id  Extra=
id=2  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=3  select_type=UNION  table=j  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=4  select_type=UNION  table=j  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=5  select_type=UNION  table=j  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=6  select_type=UNION  table=j  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=7  select_type=UNION  table=j  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=8  select_type=UNION  table=j  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=9  select_type=UNION  table=j  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=10  select_type=UNION  table=j  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=11  select_type=UNION  table=j  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=12  select_type=UNION  table=j  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=null  select_type=UNION RESULT  table=<union2,3,4,5,6,7,8,9,10,11,12>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Using filesort
```

## listJobs/pending/orderByCreatedAt

1. `dynamic`

```
id=1  select_type=SIMPLE  table=j  type=range  possible_keys=queuert_chain_index_idx,queuert_job_idx,queuert_chain_idx,queuert_chain_running_idx,queuert_chain_completed_idx,queuert_chain_blocking_idx,queuert_job_failing_idx,queuert_job_status_idx,queuert_chain_due_idx  key=queuert_job_idx  key_len=1022  ref=null  Extra=Using index condition; Using where
id=1  select_type=SIMPLE  table=h  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=queuert_bench.j.chain_id  Extra=
```

## listJobs/pending/cursor

1. `dynamic`

```
id=1  select_type=PRIMARY  table=<derived2>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Using filesort
id=1  select_type=PRIMARY  table=j  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=d.id  Extra=
id=1  select_type=PRIMARY  table=h  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=queuert_bench.j.chain_id  Extra=
id=2  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1041  ref=const,const,const  Extra=Using where; Using index
id=3  select_type=UNION  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1041  ref=const,const,const  Extra=Using where; Using index
id=4  select_type=UNION  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1041  ref=const,const,const  Extra=Using where; Using index
id=5  select_type=UNION  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1041  ref=const,const,const  Extra=Using where; Using index
id=6  select_type=UNION  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1041  ref=const,const,const  Extra=Using where; Using index
id=7  select_type=UNION  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1041  ref=const,const,const  Extra=Using where; Using index
id=8  select_type=UNION  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1041  ref=const,const,const  Extra=Using where; Using index
id=9  select_type=UNION  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1041  ref=const,const,const  Extra=Using where; Using index
id=10  select_type=UNION  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1041  ref=const,const,const  Extra=Using where; Using index
id=11  select_type=UNION  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1041  ref=const,const,const  Extra=Using where; Using index
id=12  select_type=UNION  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1041  ref=const,const,const  Extra=Using where; Using index
id=null  select_type=UNION RESULT  table=<union2,3,4,5,6,7,8,9,10,11,12>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Using filesort
```

2. `dynamic`

```
id=1  select_type=PRIMARY  table=<derived2>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Using filesort
id=1  select_type=PRIMARY  table=j  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=d.id  Extra=
id=1  select_type=PRIMARY  table=h  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=queuert_bench.j.chain_id  Extra=
id=2  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1086  ref=null  Extra=Using where; Using index
id=3  select_type=UNION  table=j  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1086  ref=null  Extra=Using where; Using index
id=4  select_type=UNION  table=j  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1086  ref=null  Extra=Using where; Using index
id=5  select_type=UNION  table=j  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1086  ref=null  Extra=Using where; Using index
id=6  select_type=UNION  table=j  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1086  ref=null  Extra=Using where; Using index
id=7  select_type=UNION  table=j  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1086  ref=null  Extra=Using where; Using index
id=8  select_type=UNION  table=j  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1086  ref=null  Extra=Using where; Using index
id=9  select_type=UNION  table=j  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1086  ref=null  Extra=Using where; Using index
id=10  select_type=UNION  table=j  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1086  ref=null  Extra=Using where; Using index
id=11  select_type=UNION  table=j  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1086  ref=null  Extra=Using where; Using index
id=12  select_type=UNION  table=j  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1086  ref=null  Extra=Using where; Using index
id=null  select_type=UNION RESULT  table=<union2,3,4,5,6,7,8,9,10,11,12>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Using filesort
```

## listJobs/blocked/default

1. `dynamic`

```
id=1  select_type=PRIMARY  table=<derived2>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Using filesort
id=1  select_type=PRIMARY  table=j  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=d.id  Extra=
id=1  select_type=PRIMARY  table=h  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=queuert_bench.j.chain_id  Extra=
id=2  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1041  ref=const,const,const  Extra=Using where; Using index
id=3  select_type=UNION  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1041  ref=const,const,const  Extra=Using where; Using index
id=4  select_type=UNION  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1041  ref=const,const,const  Extra=Using where; Using index
id=5  select_type=UNION  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1041  ref=const,const,const  Extra=Using where; Using index
id=6  select_type=UNION  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1041  ref=const,const,const  Extra=Using where; Using index
id=7  select_type=UNION  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1041  ref=const,const,const  Extra=Using where; Using index
id=8  select_type=UNION  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1041  ref=const,const,const  Extra=Using where; Using index
id=9  select_type=UNION  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1041  ref=const,const,const  Extra=Using where; Using index
id=10  select_type=UNION  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1041  ref=const,const,const  Extra=Using where; Using index
id=11  select_type=UNION  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1041  ref=const,const,const  Extra=Using where; Using index
id=12  select_type=UNION  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1041  ref=const,const,const  Extra=Using where; Using index
id=null  select_type=UNION RESULT  table=<union2,3,4,5,6,7,8,9,10,11,12>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Using filesort
```

## listJobs/blocked/fromTo

1. `dynamic`

```
id=1  select_type=PRIMARY  table=<derived2>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Using filesort
id=1  select_type=PRIMARY  table=j  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=d.id  Extra=
id=1  select_type=PRIMARY  table=h  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=queuert_bench.j.chain_id  Extra=
id=2  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=3  select_type=UNION  table=j  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=4  select_type=UNION  table=j  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=5  select_type=UNION  table=j  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=6  select_type=UNION  table=j  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=7  select_type=UNION  table=j  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=8  select_type=UNION  table=j  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=9  select_type=UNION  table=j  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=10  select_type=UNION  table=j  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=11  select_type=UNION  table=j  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=12  select_type=UNION  table=j  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1050  ref=null  Extra=Using where; Using index
id=null  select_type=UNION RESULT  table=<union2,3,4,5,6,7,8,9,10,11,12>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Using filesort
```

## listJobs/blocked/orderByCreatedAt

1. `dynamic`

```
id=1  select_type=SIMPLE  table=j  type=ref  possible_keys=queuert_chain_index_idx,queuert_job_idx,queuert_chain_idx,queuert_chain_running_idx,queuert_chain_completed_idx,queuert_chain_blocking_idx,queuert_job_failing_idx,queuert_job_status_idx,queuert_chain_due_idx  key=queuert_job_idx  key_len=1022  ref=const  Extra=Using index condition; Using where
id=1  select_type=SIMPLE  table=h  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=queuert_bench.j.chain_id  Extra=
```

## listJobs/blocked/cursor

1. `dynamic`

```
id=1  select_type=PRIMARY  table=<derived2>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Using filesort
id=1  select_type=PRIMARY  table=j  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=d.id  Extra=
id=1  select_type=PRIMARY  table=h  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=queuert_bench.j.chain_id  Extra=
id=2  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1041  ref=const,const,const  Extra=Using where; Using index
id=3  select_type=UNION  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1041  ref=const,const,const  Extra=Using where; Using index
id=4  select_type=UNION  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1041  ref=const,const,const  Extra=Using where; Using index
id=5  select_type=UNION  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1041  ref=const,const,const  Extra=Using where; Using index
id=6  select_type=UNION  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1041  ref=const,const,const  Extra=Using where; Using index
id=7  select_type=UNION  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1041  ref=const,const,const  Extra=Using where; Using index
id=8  select_type=UNION  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1041  ref=const,const,const  Extra=Using where; Using index
id=9  select_type=UNION  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1041  ref=const,const,const  Extra=Using where; Using index
id=10  select_type=UNION  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1041  ref=const,const,const  Extra=Using where; Using index
id=11  select_type=UNION  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1041  ref=const,const,const  Extra=Using where; Using index
id=12  select_type=UNION  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1041  ref=const,const,const  Extra=Using where; Using index
id=null  select_type=UNION RESULT  table=<union2,3,4,5,6,7,8,9,10,11,12>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Using filesort
```

2. `dynamic`

```
id=1  select_type=PRIMARY  table=<derived2>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Using filesort
id=1  select_type=PRIMARY  table=j  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=d.id  Extra=
id=1  select_type=PRIMARY  table=h  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=queuert_bench.j.chain_id  Extra=
id=2  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1086  ref=null  Extra=Using where; Using index
id=3  select_type=UNION  table=j  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1086  ref=null  Extra=Using where; Using index
id=4  select_type=UNION  table=j  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1086  ref=null  Extra=Using where; Using index
id=5  select_type=UNION  table=j  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1086  ref=null  Extra=Using where; Using index
id=6  select_type=UNION  table=j  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1086  ref=null  Extra=Using where; Using index
id=7  select_type=UNION  table=j  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1086  ref=null  Extra=Using where; Using index
id=8  select_type=UNION  table=j  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1086  ref=null  Extra=Using where; Using index
id=9  select_type=UNION  table=j  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1086  ref=null  Extra=Using where; Using index
id=10  select_type=UNION  table=j  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1086  ref=null  Extra=Using where; Using index
id=11  select_type=UNION  table=j  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1086  ref=null  Extra=Using where; Using index
id=12  select_type=UNION  table=j  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1086  ref=null  Extra=Using where; Using index
id=null  select_type=UNION RESULT  table=<union2,3,4,5,6,7,8,9,10,11,12>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Using filesort
```

## listJobs/running/default

1. `dynamic`

```
id=1  select_type=PRIMARY  table=<derived2>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Using filesort
id=1  select_type=PRIMARY  table=j  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=d.id  Extra=
id=1  select_type=PRIMARY  table=h  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=queuert_bench.j.chain_id  Extra=
id=2  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1041  ref=const,const,const  Extra=Using where; Using index
id=3  select_type=UNION  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1041  ref=const,const,const  Extra=Using where; Using index
id=4  select_type=UNION  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1041  ref=const,const,const  Extra=Using where; Using index
id=5  select_type=UNION  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1041  ref=const,const,const  Extra=Using where; Using index
id=6  select_type=UNION  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1041  ref=const,const,const  Extra=Using where; Using index
id=7  select_type=UNION  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1041  ref=const,const,const  Extra=Using where; Using index
id=8  select_type=UNION  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1041  ref=const,const,const  Extra=Using where; Using index
id=9  select_type=UNION  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1041  ref=const,const,const  Extra=Using where; Using index
id=10  select_type=UNION  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1041  ref=const,const,const  Extra=Using where; Using index
id=11  select_type=UNION  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1041  ref=const,const,const  Extra=Using where; Using index
id=12  select_type=UNION  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1041  ref=const,const,const  Extra=Using where; Using index
id=null  select_type=UNION RESULT  table=<union2,3,4,5,6,7,8,9,10,11,12>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Using filesort
```

## listJobs/running/orderByCreatedAt

1. `dynamic`

```
id=1  select_type=SIMPLE  table=j  type=ref  possible_keys=queuert_chain_index_idx,queuert_job_idx,queuert_chain_idx,queuert_chain_running_idx,queuert_chain_completed_idx,queuert_chain_blocking_idx,queuert_job_failing_idx,queuert_job_status_idx,queuert_chain_due_idx  key=queuert_job_idx  key_len=1022  ref=const  Extra=Using where
id=1  select_type=SIMPLE  table=h  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=queuert_bench.j.chain_id  Extra=
```

## listJobs/running/cursor

1. `dynamic`

```
id=1  select_type=PRIMARY  table=<derived2>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Using filesort
id=1  select_type=PRIMARY  table=j  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=d.id  Extra=
id=1  select_type=PRIMARY  table=h  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=queuert_bench.j.chain_id  Extra=
id=2  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1041  ref=const,const,const  Extra=Using where; Using index
id=3  select_type=UNION  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1041  ref=const,const,const  Extra=Using where; Using index
id=4  select_type=UNION  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1041  ref=const,const,const  Extra=Using where; Using index
id=5  select_type=UNION  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1041  ref=const,const,const  Extra=Using where; Using index
id=6  select_type=UNION  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1041  ref=const,const,const  Extra=Using where; Using index
id=7  select_type=UNION  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1041  ref=const,const,const  Extra=Using where; Using index
id=8  select_type=UNION  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1041  ref=const,const,const  Extra=Using where; Using index
id=9  select_type=UNION  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1041  ref=const,const,const  Extra=Using where; Using index
id=10  select_type=UNION  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1041  ref=const,const,const  Extra=Using where; Using index
id=11  select_type=UNION  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1041  ref=const,const,const  Extra=Using where; Using index
id=12  select_type=UNION  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1041  ref=const,const,const  Extra=Using where; Using index
id=null  select_type=UNION RESULT  table=<union2,3,4,5,6,7,8,9,10,11,12>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Using filesort
```

2. `dynamic`

```
id=1  select_type=PRIMARY  table=<derived2>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Using filesort
id=1  select_type=PRIMARY  table=j  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=d.id  Extra=
id=1  select_type=PRIMARY  table=h  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=queuert_bench.j.chain_id  Extra=
id=2  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1086  ref=null  Extra=Using where; Using index
id=3  select_type=UNION  table=j  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1086  ref=null  Extra=Using where; Using index
id=4  select_type=UNION  table=j  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1086  ref=null  Extra=Using where; Using index
id=5  select_type=UNION  table=j  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1086  ref=null  Extra=Using where; Using index
id=6  select_type=UNION  table=j  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1086  ref=null  Extra=Using where; Using index
id=7  select_type=UNION  table=j  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1086  ref=null  Extra=Using where; Using index
id=8  select_type=UNION  table=j  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1086  ref=null  Extra=Using where; Using index
id=9  select_type=UNION  table=j  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1086  ref=null  Extra=Using where; Using index
id=10  select_type=UNION  table=j  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1086  ref=null  Extra=Using where; Using index
id=11  select_type=UNION  table=j  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1086  ref=null  Extra=Using where; Using index
id=12  select_type=UNION  table=j  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1086  ref=null  Extra=Using where; Using index
id=null  select_type=UNION RESULT  table=<union2,3,4,5,6,7,8,9,10,11,12>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Using filesort
```

## listJobs/completed/default

1. `dynamic`

```
id=1  select_type=PRIMARY  table=<derived2>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Using filesort
id=1  select_type=PRIMARY  table=j  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=d.id  Extra=
id=1  select_type=PRIMARY  table=h  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=queuert_bench.j.chain_id  Extra=
id=2  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1041  ref=const,const,const  Extra=Using where; Using index
id=3  select_type=UNION  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1041  ref=const,const,const  Extra=Using where; Using index
id=4  select_type=UNION  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1041  ref=const,const,const  Extra=Using where; Using index
id=5  select_type=UNION  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1041  ref=const,const,const  Extra=Using where; Using index
id=6  select_type=UNION  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1041  ref=const,const,const  Extra=Using where; Using index
id=7  select_type=UNION  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1041  ref=const,const,const  Extra=Using where; Using index
id=8  select_type=UNION  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1041  ref=const,const,const  Extra=Using where; Using index
id=9  select_type=UNION  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1041  ref=const,const,const  Extra=Using where; Using index
id=10  select_type=UNION  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1041  ref=const,const,const  Extra=Using where; Using index
id=11  select_type=UNION  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1041  ref=const,const,const  Extra=Using where; Using index
id=12  select_type=UNION  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1041  ref=const,const,const  Extra=Using where; Using index
id=null  select_type=UNION RESULT  table=<union2,3,4,5,6,7,8,9,10,11,12>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Using filesort
```

## listJobs/completed/orderByCreatedAt

1. `dynamic`

```
id=1  select_type=SIMPLE  table=j  type=range  possible_keys=queuert_chain_index_idx,queuert_job_idx,queuert_chain_idx,queuert_chain_running_idx,queuert_chain_completed_idx,queuert_chain_blocking_idx,queuert_job_failing_idx,queuert_job_status_idx,queuert_chain_due_idx  key=queuert_job_idx  key_len=1022  ref=null  Extra=Using where
id=1  select_type=SIMPLE  table=h  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=queuert_bench.j.chain_id  Extra=
```

## listJobs/completed/cursor

1. `dynamic`

```
id=1  select_type=PRIMARY  table=<derived2>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Using filesort
id=1  select_type=PRIMARY  table=j  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=d.id  Extra=
id=1  select_type=PRIMARY  table=h  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=queuert_bench.j.chain_id  Extra=
id=2  select_type=DERIVED  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1041  ref=const,const,const  Extra=Using where; Using index
id=3  select_type=UNION  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1041  ref=const,const,const  Extra=Using where; Using index
id=4  select_type=UNION  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1041  ref=const,const,const  Extra=Using where; Using index
id=5  select_type=UNION  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1041  ref=const,const,const  Extra=Using where; Using index
id=6  select_type=UNION  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1041  ref=const,const,const  Extra=Using where; Using index
id=7  select_type=UNION  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1041  ref=const,const,const  Extra=Using where; Using index
id=8  select_type=UNION  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1041  ref=const,const,const  Extra=Using where; Using index
id=9  select_type=UNION  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1041  ref=const,const,const  Extra=Using where; Using index
id=10  select_type=UNION  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1041  ref=const,const,const  Extra=Using where; Using index
id=11  select_type=UNION  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1041  ref=const,const,const  Extra=Using where; Using index
id=12  select_type=UNION  table=j  type=ref  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1041  ref=const,const,const  Extra=Using where; Using index
id=null  select_type=UNION RESULT  table=<union2,3,4,5,6,7,8,9,10,11,12>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Using filesort
```

2. `dynamic`

```
id=1  select_type=PRIMARY  table=<derived2>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Using filesort
id=1  select_type=PRIMARY  table=j  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=d.id  Extra=
id=1  select_type=PRIMARY  table=h  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=queuert_bench.j.chain_id  Extra=
id=2  select_type=DERIVED  table=j  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1086  ref=null  Extra=Using where; Using index
id=3  select_type=UNION  table=j  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1086  ref=null  Extra=Using where; Using index
id=4  select_type=UNION  table=j  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1086  ref=null  Extra=Using where; Using index
id=5  select_type=UNION  table=j  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1086  ref=null  Extra=Using where; Using index
id=6  select_type=UNION  table=j  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1086  ref=null  Extra=Using where; Using index
id=7  select_type=UNION  table=j  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1086  ref=null  Extra=Using where; Using index
id=8  select_type=UNION  table=j  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1086  ref=null  Extra=Using where; Using index
id=9  select_type=UNION  table=j  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1086  ref=null  Extra=Using where; Using index
id=10  select_type=UNION  table=j  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1086  ref=null  Extra=Using where; Using index
id=11  select_type=UNION  table=j  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1086  ref=null  Extra=Using where; Using index
id=12  select_type=UNION  table=j  type=range  possible_keys=queuert_job_status_idx  key=queuert_job_status_idx  key_len=1086  ref=null  Extra=Using where; Using index
id=null  select_type=UNION RESULT  table=<union2,3,4,5,6,7,8,9,10,11,12>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Using filesort
```

## listJobs/failing/default

1. `dynamic`

```
id=1  select_type=SIMPLE  table=j  type=range  possible_keys=queuert_chain_index_idx,queuert_job_idx,queuert_chain_idx,queuert_chain_running_idx,queuert_chain_completed_idx,queuert_chain_blocking_idx,queuert_job_failing_idx,queuert_job_status_idx,queuert_chain_due_idx  key=queuert_job_idx  key_len=1022  ref=null  Extra=Using where
id=1  select_type=SIMPLE  table=h  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=queuert_bench.j.chain_id  Extra=
```

## listJobs/failing/sparse

1. `dynamic`

```
id=1  select_type=SIMPLE  table=j  type=range  possible_keys=queuert_chain_index_idx,queuert_job_idx,queuert_chain_idx,queuert_chain_running_idx,queuert_chain_completed_idx,queuert_chain_blocking_idx,queuert_job_failing_idx,queuert_job_status_idx,queuert_chain_due_idx  key=queuert_job_failing_idx  key_len=1026  ref=null  Extra=Using index condition; Using filesort
id=1  select_type=SIMPLE  table=h  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=queuert_bench.j.chain_id  Extra=
```

## listJobs/failing/pending

1. `dynamic`

```
id=1  select_type=SIMPLE  table=j  type=range  possible_keys=queuert_chain_index_idx,queuert_job_idx,queuert_chain_idx,queuert_chain_running_idx,queuert_chain_completed_idx,queuert_chain_blocking_idx,queuert_job_failing_idx,queuert_job_status_idx,queuert_chain_due_idx  key=queuert_job_idx  key_len=1022  ref=null  Extra=Using where
id=1  select_type=SIMPLE  table=h  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=queuert_bench.j.chain_id  Extra=
```

## listJobs/failing/running

1. `dynamic`

```
id=1  select_type=SIMPLE  table=j  type=ref  possible_keys=queuert_chain_index_idx,queuert_job_idx,queuert_chain_idx,queuert_chain_running_idx,queuert_chain_completed_idx,queuert_chain_blocking_idx,queuert_job_failing_idx,queuert_job_status_idx,queuert_chain_due_idx  key=queuert_job_status_idx  key_len=1040  ref=const,const  Extra=Using index condition; Using where; Using filesort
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
id=2  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_due_idx  key=queuert_chain_due_idx  key_len=1050  ref=null  Extra=Using where; Using index
```

## listChains/running/overdueBlocking

1. `dynamic`

```
id=1  select_type=PRIMARY  table=<derived2>  type=ALL  possible_keys=null  key=null  key_len=null  ref=null  Extra=Using temporary; Using filesort
id=1  select_type=PRIMARY  table=h  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=page.id  Extra=
id=1  select_type=PRIMARY  table=t  type=eq_ref  possible_keys=PRIMARY  key=PRIMARY  key_len=36  ref=func  Extra=Using where
id=3  select_type=DEPENDENT SUBQUERY  table=tail_lookup  type=ref  possible_keys=queuert_chain_index_idx  key=queuert_chain_index_idx  key_len=36  ref=queuert_bench.h.id  Extra=Using where; Using index
id=2  select_type=DERIVED  table=h  type=range  possible_keys=queuert_chain_due_idx  key=queuert_chain_due_idx  key_len=1050  ref=null  Extra=Using index condition; Using where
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

# SQLite query plans

Plans of every statement each query-performance case runs, at scale 100, without cost and row estimates, and with IDs and timestamps replaced by placeholders. Rerun `pnpm start` after a query or index change and review the diff.

## getChains/default

1. `getChains`

```
SEARCH head_job USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
LIST SUBQUERY 2
SCAN json_each VIRTUAL TABLE INDEX 1:
SEARCH tail_job USING INDEX queuert_chain_index_idx (chain_id=? AND chain_index=?) LEFT-JOIN
CORRELATED SCALAR SUBQUERY 1
SEARCH t USING COVERING INDEX queuert_chain_index_idx (chain_id=? AND chain_index>?)
```

## getChains/lock

1. `takeWriteLock`

```
SCAN queuert_write_lock
```

2. `getChains`

```
SEARCH head_job USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
LIST SUBQUERY 2
SCAN json_each VIRTUAL TABLE INDEX 1:
SEARCH tail_job USING INDEX queuert_chain_index_idx (chain_id=? AND chain_index=?) LEFT-JOIN
CORRELATED SCALAR SUBQUERY 1
SEARCH t USING COVERING INDEX queuert_chain_index_idx (chain_id=? AND chain_index>?)
```

## getChains/batch100

1. `getChains`

```
SEARCH head_job USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
LIST SUBQUERY 2
SCAN json_each VIRTUAL TABLE INDEX 1:
SEARCH tail_job USING INDEX queuert_chain_index_idx (chain_id=? AND chain_index=?) LEFT-JOIN
CORRELATED SCALAR SUBQUERY 1
SEARCH t USING COVERING INDEX queuert_chain_index_idx (chain_id=? AND chain_index>?)
```

## getChains/lockBatch100

1. `takeWriteLock`

```
SCAN queuert_write_lock
```

2. `getChains`

```
SEARCH head_job USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
LIST SUBQUERY 2
SCAN json_each VIRTUAL TABLE INDEX 1:
SEARCH tail_job USING INDEX queuert_chain_index_idx (chain_id=? AND chain_index=?) LEFT-JOIN
CORRELATED SCALAR SUBQUERY 1
SEARCH t USING COVERING INDEX queuert_chain_index_idx (chain_id=? AND chain_index>?)
```

## getChainTails/default

1. `getChains`

```
SEARCH head_job USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
LIST SUBQUERY 2
SCAN json_each VIRTUAL TABLE INDEX 1:
SEARCH tail_job USING INDEX queuert_chain_index_idx (chain_id=? AND chain_index=?) LEFT-JOIN
CORRELATED SCALAR SUBQUERY 1
SEARCH t USING COVERING INDEX queuert_chain_index_idx (chain_id=? AND chain_index>?)
```

## getChainTails/lock

1. `takeWriteLock`

```
SCAN queuert_write_lock
```

2. `getChains`

```
SEARCH head_job USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
LIST SUBQUERY 2
SCAN json_each VIRTUAL TABLE INDEX 1:
SEARCH tail_job USING INDEX queuert_chain_index_idx (chain_id=? AND chain_index=?) LEFT-JOIN
CORRELATED SCALAR SUBQUERY 1
SEARCH t USING COVERING INDEX queuert_chain_index_idx (chain_id=? AND chain_index>?)
```

## getChainTails/batch100

1. `getChains`

```
SEARCH head_job USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
LIST SUBQUERY 2
SCAN json_each VIRTUAL TABLE INDEX 1:
SEARCH tail_job USING INDEX queuert_chain_index_idx (chain_id=? AND chain_index=?) LEFT-JOIN
CORRELATED SCALAR SUBQUERY 1
SEARCH t USING COVERING INDEX queuert_chain_index_idx (chain_id=? AND chain_index>?)
```

## getChainTails/lockBatch100

1. `takeWriteLock`

```
SCAN queuert_write_lock
```

2. `getChains`

```
SEARCH head_job USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
LIST SUBQUERY 2
SCAN json_each VIRTUAL TABLE INDEX 1:
SEARCH tail_job USING INDEX queuert_chain_index_idx (chain_id=? AND chain_index=?) LEFT-JOIN
CORRELATED SCALAR SUBQUERY 1
SEARCH t USING COVERING INDEX queuert_chain_index_idx (chain_id=? AND chain_index>?)
```

## getChainTails/lockBlockers

1. `takeWriteLock`

```
SCAN queuert_write_lock
```

2. `getChains`

```
SEARCH head_job USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
LIST SUBQUERY 2
SCAN json_each VIRTUAL TABLE INDEX 1:
SEARCH tail_job USING INDEX queuert_chain_index_idx (chain_id=? AND chain_index=?) LEFT-JOIN
CORRELATED SCALAR SUBQUERY 1
SEARCH t USING COVERING INDEX queuert_chain_index_idx (chain_id=? AND chain_index>?)
```

## getChainTails/lockBlockersBatch100

1. `takeWriteLock`

```
SCAN queuert_write_lock
```

2. `getChains`

```
SEARCH head_job USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
LIST SUBQUERY 2
SCAN json_each VIRTUAL TABLE INDEX 1:
SEARCH tail_job USING INDEX queuert_chain_index_idx (chain_id=? AND chain_index=?) LEFT-JOIN
CORRELATED SCALAR SUBQUERY 1
SEARCH t USING COVERING INDEX queuert_chain_index_idx (chain_id=? AND chain_index>?)
```

## getJobs/default

1. `getJobs`

```
SEARCH j USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
LIST SUBQUERY 1
SCAN json_each VIRTUAL TABLE INDEX 1:
SEARCH h USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
```

## getJobs/lock

1. `takeWriteLock`

```
SCAN queuert_write_lock
```

2. `getJobs`

```
SEARCH j USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
LIST SUBQUERY 1
SCAN json_each VIRTUAL TABLE INDEX 1:
SEARCH h USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
```

## getJobs/batch100

1. `getJobs`

```
SEARCH j USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
LIST SUBQUERY 1
SCAN json_each VIRTUAL TABLE INDEX 1:
SEARCH h USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
```

## getJobs/lockBatch100

1. `takeWriteLock`

```
SCAN queuert_write_lock
```

2. `getJobs`

```
SEARCH j USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
LIST SUBQUERY 1
SCAN json_each VIRTUAL TABLE INDEX 1:
SEARCH h USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
```

## getWorkers/default

1. `getWorkers`

```
SCAN queuert_worker
LIST SUBQUERY 1
SCAN json_each VIRTUAL TABLE INDEX 1:
CREATE BLOOM FILTER
```

## getWorkers/lock

1. `takeWriteLock`

```
SCAN queuert_write_lock
```

2. `getWorkers`

```
SCAN queuert_worker
LIST SUBQUERY 1
SCAN json_each VIRTUAL TABLE INDEX 1:
CREATE BLOOM FILTER
```

## getWorkers/batch100

1. `getWorkers`

```
SCAN queuert_worker
LIST SUBQUERY 1
SCAN json_each VIRTUAL TABLE INDEX 1:
CREATE BLOOM FILTER
```

## getWorkers/lockBatch100

1. `takeWriteLock`

```
SCAN queuert_write_lock
```

2. `getWorkers`

```
SCAN queuert_worker
LIST SUBQUERY 1
SCAN json_each VIRTUAL TABLE INDEX 1:
CREATE BLOOM FILTER
```

## createJobs/default

1. `insertChains`

```
SCAN je VIRTUAL TABLE INDEX 1:
SCALAR SUBQUERY 2
SCAN queuert_schema_fence_v3
USE TEMP B-TREE FOR ORDER BY
```

## createJobs/deduplication

1. `findDeduplicatedJobs`

```
SCAN je VIRTUAL TABLE INDEX 1:
SEARCH head_job USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
CORRELATED SCALAR SUBQUERY 2
SEARCH h USING INDEX queuert_chain_deduplication_idx (chain_deduplication_key=?)
SEARCH tail_job USING INDEX queuert_chain_index_idx (chain_id=? AND chain_index=?) LEFT-JOIN
CORRELATED SCALAR SUBQUERY 3
SEARCH t USING COVERING INDEX queuert_chain_index_idx (chain_id=? AND chain_index>?)
```

2. `insertChains`

```
SCAN je VIRTUAL TABLE INDEX 1:
SCALAR SUBQUERY 2
SCAN queuert_schema_fence_v3
USE TEMP B-TREE FOR ORDER BY
```

## createJobs/batch100

1. `insertChains`

```
SCAN je VIRTUAL TABLE INDEX 1:
SCALAR SUBQUERY 2
SCAN queuert_schema_fence_v3
USE TEMP B-TREE FOR ORDER BY
```

## createJobs/deduplicationBatch100

1. `findDeduplicatedJobs`

```
SCAN je VIRTUAL TABLE INDEX 1:
SEARCH head_job USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
CORRELATED SCALAR SUBQUERY 2
SEARCH h USING INDEX queuert_chain_deduplication_idx (chain_deduplication_key=?)
SEARCH tail_job USING INDEX queuert_chain_index_idx (chain_id=? AND chain_index=?) LEFT-JOIN
CORRELATED SCALAR SUBQUERY 3
SEARCH t USING COVERING INDEX queuert_chain_index_idx (chain_id=? AND chain_index>?)
```

2. `insertChains`

```
SCAN je VIRTUAL TABLE INDEX 1:
SCALAR SUBQUERY 2
SCAN queuert_schema_fence_v3
USE TEMP B-TREE FOR ORDER BY
```

## continueJobs/default

1. `insertContinuations`

```
SCAN je VIRTUAL TABLE INDEX 1:
SCALAR SUBQUERY 2
SCAN queuert_schema_fence_v3
SEARCH p USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
USE TEMP B-TREE FOR ORDER BY
```

2. `completeContinuedJobs`

```
SCAN je VIRTUAL TABLE INDEX 1:
SCALAR SUBQUERY 3
SCAN queuert_schema_fence_v3
SEARCH queuert_job USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
LIST SUBQUERY 2
SCAN je VIRTUAL TABLE INDEX 1:
CREATE BLOOM FILTER
CORRELATED SCALAR SUBQUERY 4
SEARCH h USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
CORRELATED SCALAR SUBQUERY 5
SEARCH h USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
CORRELATED SCALAR SUBQUERY 6
SEARCH h USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
CORRELATED SCALAR SUBQUERY 7
SEARCH h USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
CORRELATED SCALAR SUBQUERY 8
SEARCH h USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
CORRELATED SCALAR SUBQUERY 9
SEARCH h USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
CORRELATED SCALAR SUBQUERY 10
SEARCH h USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
CORRELATED SCALAR SUBQUERY 11
SEARCH h USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
```

## continueJobs/batch100

1. `insertContinuations`

```
SCAN je VIRTUAL TABLE INDEX 1:
SCALAR SUBQUERY 2
SCAN queuert_schema_fence_v3
SEARCH p USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
USE TEMP B-TREE FOR ORDER BY
```

2. `completeContinuedJobs`

```
SCAN je VIRTUAL TABLE INDEX 1:
SCALAR SUBQUERY 3
SCAN queuert_schema_fence_v3
SEARCH queuert_job USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
LIST SUBQUERY 2
SCAN je VIRTUAL TABLE INDEX 1:
CREATE BLOOM FILTER
CORRELATED SCALAR SUBQUERY 4
SEARCH h USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
CORRELATED SCALAR SUBQUERY 5
SEARCH h USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
CORRELATED SCALAR SUBQUERY 6
SEARCH h USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
CORRELATED SCALAR SUBQUERY 7
SEARCH h USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
CORRELATED SCALAR SUBQUERY 8
SEARCH h USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
CORRELATED SCALAR SUBQUERY 9
SEARCH h USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
CORRELATED SCALAR SUBQUERY 10
SEARCH h USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
CORRELATED SCALAR SUBQUERY 11
SEARCH h USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
```

## addJobsBlockers/default

1. `insertJobBlockers`

```
SCAN je VIRTUAL TABLE INDEX 1:
SCALAR SUBQUERY 2
SCAN queuert_schema_fence_v3
SEARCH h EXISTS USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
```

2. `getBlockerChains`

```
SCAN je VIRTUAL TABLE INDEX 1:
SEARCH h USING INDEX sqlite_autoindex_queuert_job_1 (id=?) LEFT-JOIN
USE TEMP B-TREE FOR ORDER BY
```

3. `blockJobsAndFlagBlockerHeads`

```
MULTI-INDEX OR
INDEX 1
LIST SUBQUERY 3
SCAN json_each VIRTUAL TABLE INDEX 1:
SEARCH queuert_job USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
INDEX 2
LIST SUBQUERY 4
SCAN json_each VIRTUAL TABLE INDEX 1:
SEARCH queuert_job USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
SCALAR SUBQUERY 5
SCAN queuert_schema_fence_v3
LIST SUBQUERY 1
SCAN json_each VIRTUAL TABLE INDEX 1:
CREATE BLOOM FILTER
LIST SUBQUERY 2
SCAN json_each VIRTUAL TABLE INDEX 1:
CREATE BLOOM FILTER
CORRELATED SCALAR SUBQUERY 6
SEARCH h USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
CORRELATED SCALAR SUBQUERY 7
SEARCH h USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
CORRELATED SCALAR SUBQUERY 8
SEARCH h USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
CORRELATED SCALAR SUBQUERY 9
SEARCH h USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
CORRELATED SCALAR SUBQUERY 10
SEARCH h USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
CORRELATED SCALAR SUBQUERY 11
SEARCH h USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
CORRELATED SCALAR SUBQUERY 12
SEARCH h USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
CORRELATED SCALAR SUBQUERY 13
SEARCH h USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
```

## addJobsBlockers/batch100

1. `insertJobBlockers`

```
SCAN je VIRTUAL TABLE INDEX 1:
SCALAR SUBQUERY 2
SCAN queuert_schema_fence_v3
SEARCH h EXISTS USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
```

2. `getBlockerChains`

```
SCAN je VIRTUAL TABLE INDEX 1:
SEARCH h USING INDEX sqlite_autoindex_queuert_job_1 (id=?) LEFT-JOIN
USE TEMP B-TREE FOR ORDER BY
```

3. `blockJobsAndFlagBlockerHeads`

```
MULTI-INDEX OR
INDEX 1
LIST SUBQUERY 3
SCAN json_each VIRTUAL TABLE INDEX 1:
SEARCH queuert_job USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
INDEX 2
LIST SUBQUERY 4
SCAN json_each VIRTUAL TABLE INDEX 1:
SEARCH queuert_job USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
SCALAR SUBQUERY 5
SCAN queuert_schema_fence_v3
LIST SUBQUERY 1
SCAN json_each VIRTUAL TABLE INDEX 1:
CREATE BLOOM FILTER
LIST SUBQUERY 2
SCAN json_each VIRTUAL TABLE INDEX 1:
CREATE BLOOM FILTER
CORRELATED SCALAR SUBQUERY 6
SEARCH h USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
CORRELATED SCALAR SUBQUERY 7
SEARCH h USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
CORRELATED SCALAR SUBQUERY 8
SEARCH h USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
CORRELATED SCALAR SUBQUERY 9
SEARCH h USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
CORRELATED SCALAR SUBQUERY 10
SEARCH h USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
CORRELATED SCALAR SUBQUERY 11
SEARCH h USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
CORRELATED SCALAR SUBQUERY 12
SEARCH h USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
CORRELATED SCALAR SUBQUERY 13
SEARCH h USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
```

## getJobsBlockers/default

1. `getJobsBlockers`

```
SEARCH b USING COVERING INDEX sqlite_autoindex_queuert_job_blocker_1 (job_id=?)
LIST SUBQUERY 2
SCAN json_each VIRTUAL TABLE INDEX 1:
SEARCH head_job USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
SEARCH tail_job USING INDEX queuert_chain_index_idx (chain_id=? AND chain_index=?) LEFT-JOIN
CORRELATED SCALAR SUBQUERY 1
SEARCH t USING COVERING INDEX queuert_chain_index_idx (chain_id=? AND chain_index>?)
USE TEMP B-TREE FOR LAST TERM OF ORDER BY
```

## getJobsBlockers/manyBlockers

1. `getJobsBlockers`

```
SEARCH b USING COVERING INDEX sqlite_autoindex_queuert_job_blocker_1 (job_id=?)
LIST SUBQUERY 2
SCAN json_each VIRTUAL TABLE INDEX 1:
SEARCH head_job USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
SEARCH tail_job USING INDEX queuert_chain_index_idx (chain_id=? AND chain_index=?) LEFT-JOIN
CORRELATED SCALAR SUBQUERY 1
SEARCH t USING COVERING INDEX queuert_chain_index_idx (chain_id=? AND chain_index>?)
USE TEMP B-TREE FOR LAST TERM OF ORDER BY
```

## getJobsBlockers/batch100

1. `getJobsBlockers`

```
SEARCH b USING COVERING INDEX sqlite_autoindex_queuert_job_blocker_1 (job_id=?)
LIST SUBQUERY 2
SCAN json_each VIRTUAL TABLE INDEX 1:
SEARCH head_job USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
SEARCH tail_job USING INDEX queuert_chain_index_idx (chain_id=? AND chain_index=?) LEFT-JOIN
CORRELATED SCALAR SUBQUERY 1
SEARCH t USING COVERING INDEX queuert_chain_index_idx (chain_id=? AND chain_index>?)
USE TEMP B-TREE FOR LAST TERM OF ORDER BY
```

## unblockJobs/default

1. `hasChainDependents`

```
SCAN CONSTANT ROW
SCALAR SUBQUERY 1
SEARCH jb USING COVERING INDEX queuert_job_blocker_chain_idx (blocked_by_chain_id=?)
```

2. `scheduleBlockedJobs`

```
SEARCH queuert_job USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
LIST SUBQUERY 1
SEARCH jb USING INDEX queuert_job_blocker_chain_idx (blocked_by_chain_id=?)
SCALAR SUBQUERY 3
SCAN queuert_schema_fence_v3
CORRELATED SCALAR SUBQUERY 2
SEARCH jb USING COVERING INDEX sqlite_autoindex_queuert_job_blocker_1 (job_id=?)
SEARCH h USING INDEX sqlite_autoindex_queuert_job_1 (id=?) LEFT-JOIN
```

3. `getChainJobBlockersWithJobs`

```
SEARCH jb USING INDEX queuert_job_blocker_chain_idx (blocked_by_chain_id=?)
SEARCH j USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
SEARCH h USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
USE TEMP B-TREE FOR ORDER BY
```

## unblockJobs/batch100

1. `hasChainDependents`

```
SCAN CONSTANT ROW
SCALAR SUBQUERY 1
SEARCH jb USING COVERING INDEX queuert_job_blocker_chain_idx (blocked_by_chain_id=?)
```

2. `scheduleBlockedJobs`

```
SEARCH queuert_job USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
LIST SUBQUERY 1
SEARCH jb USING INDEX queuert_job_blocker_chain_idx (blocked_by_chain_id=?)
SCALAR SUBQUERY 3
SCAN queuert_schema_fence_v3
CORRELATED SCALAR SUBQUERY 2
SEARCH jb USING COVERING INDEX sqlite_autoindex_queuert_job_blocker_1 (job_id=?)
SEARCH h USING INDEX sqlite_autoindex_queuert_job_1 (id=?) LEFT-JOIN
```

3. `getChainJobBlockersWithJobs`

```
SEARCH jb USING INDEX queuert_job_blocker_chain_idx (blocked_by_chain_id=?)
SEARCH j USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
SEARCH h USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
USE TEMP B-TREE FOR ORDER BY
```

## startWorker/default

1. `startWorker`

```
SCAN CONSTANT ROW
SCALAR SUBQUERY 1
SCAN queuert_schema_fence_v3
```

## startWorker/batch100

1. `startWorker`

```
SCAN CONSTANT ROW
SCALAR SUBQUERY 1
SCAN queuert_schema_fence_v3
```

## extendWorkerLease/default

1. `extendWorkerLease`

```
SEARCH queuert_worker USING INDEX sqlite_autoindex_queuert_worker_1 (id=?)
SCALAR SUBQUERY 1
SCAN queuert_schema_fence_v3
```

## stopWorker/default

1. `stopWorker`

```
SEARCH queuert_worker USING INDEX sqlite_autoindex_queuert_worker_1 (id=?)
SCALAR SUBQUERY 1
SCAN queuert_schema_fence_v3
```

## startJobAttempts/default

1. `startJobAttempts`

```
SEARCH queuert_job USING COVERING INDEX sqlite_autoindex_queuert_job_1 (id=?)
LIST SUBQUERY 9
MATERIALIZE candidate_jobs
CO-ROUTINE (subquery-20)
MATERIALIZE pending_levels
SETUP
SCAN t VIRTUAL TABLE INDEX 1:
CORRELATED SCALAR SUBQUERY 1
SEARCH p USING COVERING INDEX queuert_job_pending_idx (type_name=?)
RECURSIVE STEP
SCAN l
CORRELATED SCALAR SUBQUERY 3
SEARCH p USING COVERING INDEX queuert_job_pending_idx (type_name=? AND priority<?)
SCAN l
SEARCH j USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
CORRELATED LIST SUBQUERY 5
SEARCH p USING INDEX queuert_job_pending_idx (type_name=? AND priority=? AND scheduled_at<?)
USE TEMP B-TREE FOR ORDER BY
SCAN (subquery-20)
MATERIALIZE acquired_batches
SCAN candidate_jobs
USE TEMP B-TREE FOR ORDER BY
SCAN b
BLOOM FILTER ON c (type_name=?)
SEARCH c USING AUTOMATIC COVERING INDEX (type_name=?)
SCALAR SUBQUERY 8
SEARCH queuert_worker USING INDEX sqlite_autoindex_queuert_worker_1 (id=?)
SCALAR SUBQUERY 10
SCAN queuert_schema_fence_v3
CORRELATED SCALAR SUBQUERY 11
SEARCH h USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
CORRELATED SCALAR SUBQUERY 12
SEARCH h USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
CORRELATED SCALAR SUBQUERY 13
SEARCH h USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
CORRELATED SCALAR SUBQUERY 14
SEARCH h USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
CORRELATED SCALAR SUBQUERY 15
SEARCH h USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
CORRELATED SCALAR SUBQUERY 16
SEARCH h USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
CORRELATED SCALAR SUBQUERY 17
SEARCH h USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
CORRELATED SCALAR SUBQUERY 18
SEARCH h USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
CORRELATED SCALAR SUBQUERY 19
SEARCH jb USING COVERING INDEX sqlite_autoindex_queuert_job_blocker_1 (job_id=?)
```

## startJobAttempts/limit100

1. `startJobAttempts`

```
SEARCH queuert_job USING COVERING INDEX sqlite_autoindex_queuert_job_1 (id=?)
LIST SUBQUERY 9
MATERIALIZE candidate_jobs
CO-ROUTINE (subquery-20)
MATERIALIZE pending_levels
SETUP
SCAN t VIRTUAL TABLE INDEX 1:
CORRELATED SCALAR SUBQUERY 1
SEARCH p USING COVERING INDEX queuert_job_pending_idx (type_name=?)
RECURSIVE STEP
SCAN l
CORRELATED SCALAR SUBQUERY 3
SEARCH p USING COVERING INDEX queuert_job_pending_idx (type_name=? AND priority<?)
SCAN l
SEARCH j USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
CORRELATED LIST SUBQUERY 5
SEARCH p USING INDEX queuert_job_pending_idx (type_name=? AND priority=? AND scheduled_at<?)
USE TEMP B-TREE FOR ORDER BY
SCAN (subquery-20)
MATERIALIZE acquired_batches
SCAN candidate_jobs
USE TEMP B-TREE FOR ORDER BY
SCAN b
BLOOM FILTER ON c (type_name=?)
SEARCH c USING AUTOMATIC COVERING INDEX (type_name=?)
SCALAR SUBQUERY 8
SEARCH queuert_worker USING INDEX sqlite_autoindex_queuert_worker_1 (id=?)
SCALAR SUBQUERY 10
SCAN queuert_schema_fence_v3
CORRELATED SCALAR SUBQUERY 11
SEARCH h USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
CORRELATED SCALAR SUBQUERY 12
SEARCH h USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
CORRELATED SCALAR SUBQUERY 13
SEARCH h USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
CORRELATED SCALAR SUBQUERY 14
SEARCH h USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
CORRELATED SCALAR SUBQUERY 15
SEARCH h USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
CORRELATED SCALAR SUBQUERY 16
SEARCH h USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
CORRELATED SCALAR SUBQUERY 17
SEARCH h USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
CORRELATED SCALAR SUBQUERY 18
SEARCH h USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
CORRELATED SCALAR SUBQUERY 19
SEARCH jb USING COVERING INDEX sqlite_autoindex_queuert_job_blocker_1 (job_id=?)
```

## startJobAttempts/batchLimit10

1. `startJobAttempts`

```
SEARCH queuert_job USING COVERING INDEX sqlite_autoindex_queuert_job_1 (id=?)
LIST SUBQUERY 9
MATERIALIZE candidate_jobs
CO-ROUTINE (subquery-20)
MATERIALIZE pending_levels
SETUP
SCAN t VIRTUAL TABLE INDEX 1:
CORRELATED SCALAR SUBQUERY 1
SEARCH p USING COVERING INDEX queuert_job_pending_idx (type_name=?)
RECURSIVE STEP
SCAN l
CORRELATED SCALAR SUBQUERY 3
SEARCH p USING COVERING INDEX queuert_job_pending_idx (type_name=? AND priority<?)
SCAN l
SEARCH j USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
CORRELATED LIST SUBQUERY 5
SEARCH p USING INDEX queuert_job_pending_idx (type_name=? AND priority=? AND scheduled_at<?)
USE TEMP B-TREE FOR ORDER BY
SCAN (subquery-20)
MATERIALIZE acquired_batches
SCAN candidate_jobs
USE TEMP B-TREE FOR ORDER BY
SCAN b
BLOOM FILTER ON c (type_name=?)
SEARCH c USING AUTOMATIC COVERING INDEX (type_name=?)
SCALAR SUBQUERY 8
SEARCH queuert_worker USING INDEX sqlite_autoindex_queuert_worker_1 (id=?)
SCALAR SUBQUERY 10
SCAN queuert_schema_fence_v3
CORRELATED SCALAR SUBQUERY 11
SEARCH h USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
CORRELATED SCALAR SUBQUERY 12
SEARCH h USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
CORRELATED SCALAR SUBQUERY 13
SEARCH h USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
CORRELATED SCALAR SUBQUERY 14
SEARCH h USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
CORRELATED SCALAR SUBQUERY 15
SEARCH h USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
CORRELATED SCALAR SUBQUERY 16
SEARCH h USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
CORRELATED SCALAR SUBQUERY 17
SEARCH h USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
CORRELATED SCALAR SUBQUERY 18
SEARCH h USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
CORRELATED SCALAR SUBQUERY 19
SEARCH jb USING COVERING INDEX sqlite_autoindex_queuert_job_blocker_1 (job_id=?)
```

## startJobAttempts/batch100

1. `startJobAttempts`

```
SEARCH queuert_job USING COVERING INDEX sqlite_autoindex_queuert_job_1 (id=?)
LIST SUBQUERY 9
MATERIALIZE candidate_jobs
CO-ROUTINE (subquery-20)
MATERIALIZE pending_levels
SETUP
SCAN t VIRTUAL TABLE INDEX 1:
CORRELATED SCALAR SUBQUERY 1
SEARCH p USING COVERING INDEX queuert_job_pending_idx (type_name=?)
RECURSIVE STEP
SCAN l
CORRELATED SCALAR SUBQUERY 3
SEARCH p USING COVERING INDEX queuert_job_pending_idx (type_name=? AND priority<?)
SCAN l
SEARCH j USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
CORRELATED LIST SUBQUERY 5
SEARCH p USING INDEX queuert_job_pending_idx (type_name=? AND priority=? AND scheduled_at<?)
USE TEMP B-TREE FOR ORDER BY
SCAN (subquery-20)
MATERIALIZE acquired_batches
SCAN candidate_jobs
USE TEMP B-TREE FOR ORDER BY
SCAN b
BLOOM FILTER ON c (type_name=?)
SEARCH c USING AUTOMATIC COVERING INDEX (type_name=?)
SCALAR SUBQUERY 8
SEARCH queuert_worker USING INDEX sqlite_autoindex_queuert_worker_1 (id=?)
SCALAR SUBQUERY 10
SCAN queuert_schema_fence_v3
CORRELATED SCALAR SUBQUERY 11
SEARCH h USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
CORRELATED SCALAR SUBQUERY 12
SEARCH h USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
CORRELATED SCALAR SUBQUERY 13
SEARCH h USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
CORRELATED SCALAR SUBQUERY 14
SEARCH h USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
CORRELATED SCALAR SUBQUERY 15
SEARCH h USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
CORRELATED SCALAR SUBQUERY 16
SEARCH h USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
CORRELATED SCALAR SUBQUERY 17
SEARCH h USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
CORRELATED SCALAR SUBQUERY 18
SEARCH h USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
CORRELATED SCALAR SUBQUERY 19
SEARCH jb USING COVERING INDEX sqlite_autoindex_queuert_job_blocker_1 (job_id=?)
```

## startJobAttempts/priorities

1. `startJobAttempts`

```
SEARCH queuert_job USING COVERING INDEX sqlite_autoindex_queuert_job_1 (id=?)
LIST SUBQUERY 9
MATERIALIZE candidate_jobs
CO-ROUTINE (subquery-20)
MATERIALIZE pending_levels
SETUP
SCAN t VIRTUAL TABLE INDEX 1:
CORRELATED SCALAR SUBQUERY 1
SEARCH p USING COVERING INDEX queuert_job_pending_idx (type_name=?)
RECURSIVE STEP
SCAN l
CORRELATED SCALAR SUBQUERY 3
SEARCH p USING COVERING INDEX queuert_job_pending_idx (type_name=? AND priority<?)
SCAN l
SEARCH j USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
CORRELATED LIST SUBQUERY 5
SEARCH p USING INDEX queuert_job_pending_idx (type_name=? AND priority=? AND scheduled_at<?)
USE TEMP B-TREE FOR ORDER BY
SCAN (subquery-20)
MATERIALIZE acquired_batches
SCAN candidate_jobs
USE TEMP B-TREE FOR ORDER BY
SCAN b
BLOOM FILTER ON c (type_name=?)
SEARCH c USING AUTOMATIC COVERING INDEX (type_name=?)
SCALAR SUBQUERY 8
SEARCH queuert_worker USING INDEX sqlite_autoindex_queuert_worker_1 (id=?)
SCALAR SUBQUERY 10
SCAN queuert_schema_fence_v3
CORRELATED SCALAR SUBQUERY 11
SEARCH h USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
CORRELATED SCALAR SUBQUERY 12
SEARCH h USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
CORRELATED SCALAR SUBQUERY 13
SEARCH h USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
CORRELATED SCALAR SUBQUERY 14
SEARCH h USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
CORRELATED SCALAR SUBQUERY 15
SEARCH h USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
CORRELATED SCALAR SUBQUERY 16
SEARCH h USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
CORRELATED SCALAR SUBQUERY 17
SEARCH h USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
CORRELATED SCALAR SUBQUERY 18
SEARCH h USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
CORRELATED SCALAR SUBQUERY 19
SEARCH jb USING COVERING INDEX sqlite_autoindex_queuert_job_blocker_1 (job_id=?)
```

## startJobAttempts/prioritiesLimit100

1. `startJobAttempts`

```
SEARCH queuert_job USING COVERING INDEX sqlite_autoindex_queuert_job_1 (id=?)
LIST SUBQUERY 9
MATERIALIZE candidate_jobs
CO-ROUTINE (subquery-20)
MATERIALIZE pending_levels
SETUP
SCAN t VIRTUAL TABLE INDEX 1:
CORRELATED SCALAR SUBQUERY 1
SEARCH p USING COVERING INDEX queuert_job_pending_idx (type_name=?)
RECURSIVE STEP
SCAN l
CORRELATED SCALAR SUBQUERY 3
SEARCH p USING COVERING INDEX queuert_job_pending_idx (type_name=? AND priority<?)
SCAN l
SEARCH j USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
CORRELATED LIST SUBQUERY 5
SEARCH p USING INDEX queuert_job_pending_idx (type_name=? AND priority=? AND scheduled_at<?)
USE TEMP B-TREE FOR ORDER BY
SCAN (subquery-20)
MATERIALIZE acquired_batches
SCAN candidate_jobs
USE TEMP B-TREE FOR ORDER BY
SCAN b
BLOOM FILTER ON c (type_name=?)
SEARCH c USING AUTOMATIC COVERING INDEX (type_name=?)
SCALAR SUBQUERY 8
SEARCH queuert_worker USING INDEX sqlite_autoindex_queuert_worker_1 (id=?)
SCALAR SUBQUERY 10
SCAN queuert_schema_fence_v3
CORRELATED SCALAR SUBQUERY 11
SEARCH h USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
CORRELATED SCALAR SUBQUERY 12
SEARCH h USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
CORRELATED SCALAR SUBQUERY 13
SEARCH h USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
CORRELATED SCALAR SUBQUERY 14
SEARCH h USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
CORRELATED SCALAR SUBQUERY 15
SEARCH h USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
CORRELATED SCALAR SUBQUERY 16
SEARCH h USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
CORRELATED SCALAR SUBQUERY 17
SEARCH h USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
CORRELATED SCALAR SUBQUERY 18
SEARCH h USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
CORRELATED SCALAR SUBQUERY 19
SEARCH jb USING COVERING INDEX sqlite_autoindex_queuert_job_blocker_1 (job_id=?)
```

## startJobAttempts/prioritiesBatchLimit10

1. `startJobAttempts`

```
SEARCH queuert_job USING COVERING INDEX sqlite_autoindex_queuert_job_1 (id=?)
LIST SUBQUERY 9
MATERIALIZE candidate_jobs
CO-ROUTINE (subquery-20)
MATERIALIZE pending_levels
SETUP
SCAN t VIRTUAL TABLE INDEX 1:
CORRELATED SCALAR SUBQUERY 1
SEARCH p USING COVERING INDEX queuert_job_pending_idx (type_name=?)
RECURSIVE STEP
SCAN l
CORRELATED SCALAR SUBQUERY 3
SEARCH p USING COVERING INDEX queuert_job_pending_idx (type_name=? AND priority<?)
SCAN l
SEARCH j USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
CORRELATED LIST SUBQUERY 5
SEARCH p USING INDEX queuert_job_pending_idx (type_name=? AND priority=? AND scheduled_at<?)
USE TEMP B-TREE FOR ORDER BY
SCAN (subquery-20)
MATERIALIZE acquired_batches
SCAN candidate_jobs
USE TEMP B-TREE FOR ORDER BY
SCAN b
BLOOM FILTER ON c (type_name=?)
SEARCH c USING AUTOMATIC COVERING INDEX (type_name=?)
SCALAR SUBQUERY 8
SEARCH queuert_worker USING INDEX sqlite_autoindex_queuert_worker_1 (id=?)
SCALAR SUBQUERY 10
SCAN queuert_schema_fence_v3
CORRELATED SCALAR SUBQUERY 11
SEARCH h USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
CORRELATED SCALAR SUBQUERY 12
SEARCH h USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
CORRELATED SCALAR SUBQUERY 13
SEARCH h USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
CORRELATED SCALAR SUBQUERY 14
SEARCH h USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
CORRELATED SCALAR SUBQUERY 15
SEARCH h USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
CORRELATED SCALAR SUBQUERY 16
SEARCH h USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
CORRELATED SCALAR SUBQUERY 17
SEARCH h USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
CORRELATED SCALAR SUBQUERY 18
SEARCH h USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
CORRELATED SCALAR SUBQUERY 19
SEARCH jb USING COVERING INDEX sqlite_autoindex_queuert_job_blocker_1 (job_id=?)
```

## startJobAttempts/prioritiesBatch100

1. `startJobAttempts`

```
SEARCH queuert_job USING COVERING INDEX sqlite_autoindex_queuert_job_1 (id=?)
LIST SUBQUERY 9
MATERIALIZE candidate_jobs
CO-ROUTINE (subquery-20)
MATERIALIZE pending_levels
SETUP
SCAN t VIRTUAL TABLE INDEX 1:
CORRELATED SCALAR SUBQUERY 1
SEARCH p USING COVERING INDEX queuert_job_pending_idx (type_name=?)
RECURSIVE STEP
SCAN l
CORRELATED SCALAR SUBQUERY 3
SEARCH p USING COVERING INDEX queuert_job_pending_idx (type_name=? AND priority<?)
SCAN l
SEARCH j USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
CORRELATED LIST SUBQUERY 5
SEARCH p USING INDEX queuert_job_pending_idx (type_name=? AND priority=? AND scheduled_at<?)
USE TEMP B-TREE FOR ORDER BY
SCAN (subquery-20)
MATERIALIZE acquired_batches
SCAN candidate_jobs
USE TEMP B-TREE FOR ORDER BY
SCAN b
BLOOM FILTER ON c (type_name=?)
SEARCH c USING AUTOMATIC COVERING INDEX (type_name=?)
SCALAR SUBQUERY 8
SEARCH queuert_worker USING INDEX sqlite_autoindex_queuert_worker_1 (id=?)
SCALAR SUBQUERY 10
SCAN queuert_schema_fence_v3
CORRELATED SCALAR SUBQUERY 11
SEARCH h USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
CORRELATED SCALAR SUBQUERY 12
SEARCH h USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
CORRELATED SCALAR SUBQUERY 13
SEARCH h USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
CORRELATED SCALAR SUBQUERY 14
SEARCH h USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
CORRELATED SCALAR SUBQUERY 15
SEARCH h USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
CORRELATED SCALAR SUBQUERY 16
SEARCH h USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
CORRELATED SCALAR SUBQUERY 17
SEARCH h USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
CORRELATED SCALAR SUBQUERY 18
SEARCH h USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
CORRELATED SCALAR SUBQUERY 19
SEARCH jb USING COVERING INDEX sqlite_autoindex_queuert_job_blocker_1 (job_id=?)
```

## completeJobs/default

1. `completeJobs`

```
MATERIALIZE ids
MERGE (UNION)
LEFT
MATERIALIZE targets
SCAN je VIRTUAL TABLE INDEX 1:
SEARCH j USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
SCAN targets
SCALAR SUBQUERY 10
SCAN queuert_schema_fence_v3
USE TEMP B-TREE FOR ORDER BY
RIGHT
SCAN targets
SCALAR SUBQUERY 10
SCAN queuert_schema_fence_v3
USE TEMP B-TREE FOR ORDER BY
SCAN ids
SCALAR SUBQUERY 10
SCAN queuert_schema_fence_v3
SEARCH queuert_job USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
CORRELATED SCALAR SUBQUERY 5
BLOOM FILTER ON tg (job_id=?)
SEARCH tg USING AUTOMATIC COVERING INDEX (job_id=?)
CORRELATED SCALAR SUBQUERY 5
BLOOM FILTER ON tg (job_id=?)
SEARCH tg USING AUTOMATIC COVERING INDEX (job_id=?)
CORRELATED SCALAR SUBQUERY 5
BLOOM FILTER ON tg (job_id=?)
SEARCH tg USING AUTOMATIC COVERING INDEX (job_id=?)
CORRELATED SCALAR SUBQUERY 5
BLOOM FILTER ON tg (job_id=?)
SEARCH tg USING AUTOMATIC COVERING INDEX (job_id=?)
CORRELATED SCALAR SUBQUERY 5
BLOOM FILTER ON tg (job_id=?)
SEARCH tg USING AUTOMATIC COVERING INDEX (job_id=?)
CORRELATED SCALAR SUBQUERY 5
BLOOM FILTER ON tg (job_id=?)
SEARCH tg USING AUTOMATIC COVERING INDEX (job_id=?)
CORRELATED SCALAR SUBQUERY 5
BLOOM FILTER ON tg (job_id=?)
SEARCH tg USING AUTOMATIC COVERING INDEX (job_id=?)
CORRELATED SCALAR SUBQUERY 5
BLOOM FILTER ON tg (job_id=?)
SEARCH tg USING AUTOMATIC COVERING INDEX (job_id=?)
CORRELATED SCALAR SUBQUERY 5
BLOOM FILTER ON tg (job_id=?)
SEARCH tg USING AUTOMATIC COVERING INDEX (job_id=?)
CORRELATED SCALAR SUBQUERY 4
BLOOM FILTER ON tg (job_id=?)
SEARCH tg USING AUTOMATIC COVERING INDEX (job_id=?)
CORRELATED SCALAR SUBQUERY 5
BLOOM FILTER ON tg (job_id=?)
SEARCH tg USING AUTOMATIC COVERING INDEX (job_id=?)
CORRELATED SCALAR SUBQUERY 3
BLOOM FILTER ON tg (job_id=?)
SEARCH tg USING AUTOMATIC COVERING INDEX (job_id=?)
CORRELATED SCALAR SUBQUERY 6
BLOOM FILTER ON tg (chain_id=?)
SEARCH tg USING AUTOMATIC COVERING INDEX (chain_id=?)
CORRELATED SCALAR SUBQUERY 6
BLOOM FILTER ON tg (chain_id=?)
SEARCH tg USING AUTOMATIC COVERING INDEX (chain_id=?)
```

## completeJobs/batch100

1. `completeJobs`

```
MATERIALIZE ids
MERGE (UNION)
LEFT
MATERIALIZE targets
SCAN je VIRTUAL TABLE INDEX 1:
SEARCH j USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
SCAN targets
SCALAR SUBQUERY 10
SCAN queuert_schema_fence_v3
USE TEMP B-TREE FOR ORDER BY
RIGHT
SCAN targets
SCALAR SUBQUERY 10
SCAN queuert_schema_fence_v3
USE TEMP B-TREE FOR ORDER BY
SCAN ids
SCALAR SUBQUERY 10
SCAN queuert_schema_fence_v3
SEARCH queuert_job USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
CORRELATED SCALAR SUBQUERY 5
BLOOM FILTER ON tg (job_id=?)
SEARCH tg USING AUTOMATIC COVERING INDEX (job_id=?)
CORRELATED SCALAR SUBQUERY 5
BLOOM FILTER ON tg (job_id=?)
SEARCH tg USING AUTOMATIC COVERING INDEX (job_id=?)
CORRELATED SCALAR SUBQUERY 5
BLOOM FILTER ON tg (job_id=?)
SEARCH tg USING AUTOMATIC COVERING INDEX (job_id=?)
CORRELATED SCALAR SUBQUERY 5
BLOOM FILTER ON tg (job_id=?)
SEARCH tg USING AUTOMATIC COVERING INDEX (job_id=?)
CORRELATED SCALAR SUBQUERY 5
BLOOM FILTER ON tg (job_id=?)
SEARCH tg USING AUTOMATIC COVERING INDEX (job_id=?)
CORRELATED SCALAR SUBQUERY 5
BLOOM FILTER ON tg (job_id=?)
SEARCH tg USING AUTOMATIC COVERING INDEX (job_id=?)
CORRELATED SCALAR SUBQUERY 5
BLOOM FILTER ON tg (job_id=?)
SEARCH tg USING AUTOMATIC COVERING INDEX (job_id=?)
CORRELATED SCALAR SUBQUERY 5
BLOOM FILTER ON tg (job_id=?)
SEARCH tg USING AUTOMATIC COVERING INDEX (job_id=?)
CORRELATED SCALAR SUBQUERY 5
BLOOM FILTER ON tg (job_id=?)
SEARCH tg USING AUTOMATIC COVERING INDEX (job_id=?)
CORRELATED SCALAR SUBQUERY 4
BLOOM FILTER ON tg (job_id=?)
SEARCH tg USING AUTOMATIC COVERING INDEX (job_id=?)
CORRELATED SCALAR SUBQUERY 5
BLOOM FILTER ON tg (job_id=?)
SEARCH tg USING AUTOMATIC COVERING INDEX (job_id=?)
CORRELATED SCALAR SUBQUERY 3
BLOOM FILTER ON tg (job_id=?)
SEARCH tg USING AUTOMATIC COVERING INDEX (job_id=?)
CORRELATED SCALAR SUBQUERY 6
BLOOM FILTER ON tg (chain_id=?)
SEARCH tg USING AUTOMATIC COVERING INDEX (chain_id=?)
CORRELATED SCALAR SUBQUERY 6
BLOOM FILTER ON tg (chain_id=?)
SEARCH tg USING AUTOMATIC COVERING INDEX (chain_id=?)
```

## getStartAttemptDelayMs/default

1. `getStartAttemptDelayMs`

```
SEARCH t VIRTUAL TABLE INDEX 1:
SEARCH l VIRTUAL TABLE INDEX 1:
CORRELATED SCALAR SUBQUERY 1
SEARCH job USING COVERING INDEX queuert_job_pending_idx (type_name=? AND priority=?)
```

## getStartAttemptDelayMs/batch100

1. `getStartAttemptDelayMs`

```
SEARCH t VIRTUAL TABLE INDEX 1:
SEARCH l VIRTUAL TABLE INDEX 1:
CORRELATED SCALAR SUBQUERY 1
SEARCH job USING COVERING INDEX queuert_job_pending_idx (type_name=? AND priority=?)
```

## rescheduleJobs/default

1. `rescheduleJobs`

```
SCAN je VIRTUAL TABLE INDEX 1:
SCALAR SUBQUERY 2
SCAN queuert_schema_fence_v3
SEARCH queuert_job USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
CORRELATED SCALAR SUBQUERY 3
SEARCH h USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
CORRELATED SCALAR SUBQUERY 4
SEARCH h USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
CORRELATED SCALAR SUBQUERY 5
SEARCH h USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
CORRELATED SCALAR SUBQUERY 6
SEARCH h USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
CORRELATED SCALAR SUBQUERY 7
SEARCH h USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
CORRELATED SCALAR SUBQUERY 8
SEARCH h USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
CORRELATED SCALAR SUBQUERY 9
SEARCH h USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
CORRELATED SCALAR SUBQUERY 10
SEARCH h USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
```

## rescheduleJobs/batch100

1. `rescheduleJobs`

```
SCAN je VIRTUAL TABLE INDEX 1:
SCALAR SUBQUERY 2
SCAN queuert_schema_fence_v3
SEARCH queuert_job USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
CORRELATED SCALAR SUBQUERY 3
SEARCH h USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
CORRELATED SCALAR SUBQUERY 4
SEARCH h USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
CORRELATED SCALAR SUBQUERY 5
SEARCH h USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
CORRELATED SCALAR SUBQUERY 6
SEARCH h USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
CORRELATED SCALAR SUBQUERY 7
SEARCH h USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
CORRELATED SCALAR SUBQUERY 8
SEARCH h USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
CORRELATED SCALAR SUBQUERY 9
SEARCH h USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
CORRELATED SCALAR SUBQUERY 10
SEARCH h USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
```

## setChainPriorities/default

1. `setChainPriorities`

```
COMPOUND QUERY
LEFT-MOST SUBQUERY
SCAN je VIRTUAL TABLE INDEX 1:
SCALAR SUBQUERY 4
SCAN queuert_schema_fence_v3
SEARCH queuert_job USING COVERING INDEX sqlite_autoindex_queuert_job_1 (id=?)
SEARCH h USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
UNION ALL
SCAN je VIRTUAL TABLE INDEX 1:
SCALAR SUBQUERY 4
SCAN queuert_schema_fence_v3
SEARCH t USING INDEX queuert_chain_index_idx (chain_id=? AND chain_index>?)
SEARCH queuert_job USING COVERING INDEX sqlite_autoindex_queuert_job_1 (id=?)
```

2. `getChainsByChainIds`

```
SEARCH head_job USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
LIST SUBQUERY 2
SCAN json_each VIRTUAL TABLE INDEX 1:
SEARCH tail_job USING INDEX queuert_chain_index_idx (chain_id=? AND chain_index=?) LEFT-JOIN
CORRELATED SCALAR SUBQUERY 1
SEARCH t USING COVERING INDEX queuert_chain_index_idx (chain_id=? AND chain_index>?)
```

## setChainPriorities/batch100

1. `setChainPriorities`

```
COMPOUND QUERY
LEFT-MOST SUBQUERY
SCAN je VIRTUAL TABLE INDEX 1:
SCALAR SUBQUERY 4
SCAN queuert_schema_fence_v3
SEARCH queuert_job USING COVERING INDEX sqlite_autoindex_queuert_job_1 (id=?)
SEARCH h USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
UNION ALL
SCAN je VIRTUAL TABLE INDEX 1:
SCALAR SUBQUERY 4
SCAN queuert_schema_fence_v3
SEARCH t USING INDEX queuert_chain_index_idx (chain_id=? AND chain_index>?)
SEARCH queuert_job USING COVERING INDEX sqlite_autoindex_queuert_job_1 (id=?)
```

2. `getChainsByChainIds`

```
SEARCH head_job USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
LIST SUBQUERY 2
SCAN json_each VIRTUAL TABLE INDEX 1:
SEARCH tail_job USING INDEX queuert_chain_index_idx (chain_id=? AND chain_index=?) LEFT-JOIN
CORRELATED SCALAR SUBQUERY 1
SEARCH t USING COVERING INDEX queuert_chain_index_idx (chain_id=? AND chain_index>?)
```

## deleteChains/default

1. `getChainsByChainIds`

```
SEARCH head_job USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
LIST SUBQUERY 2
SCAN json_each VIRTUAL TABLE INDEX 1:
SEARCH tail_job USING INDEX queuert_chain_index_idx (chain_id=? AND chain_index=?) LEFT-JOIN
CORRELATED SCALAR SUBQUERY 1
SEARCH t USING COVERING INDEX queuert_chain_index_idx (chain_id=? AND chain_index>?)
```

2. `clearUnreferencedBlockerHeads`

```
SEARCH queuert_job USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
LIST SUBQUERY 5
SEARCH queuert_job_blocker USING COVERING INDEX sqlite_autoindex_queuert_job_blocker_1 (job_id=?)
LIST SUBQUERY 4
MULTI-INDEX OR
INDEX 1
LIST SUBQUERY 1
SCAN json_each VIRTUAL TABLE INDEX 1:
SEARCH queuert_job USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
INDEX 2
LIST SUBQUERY 2
SCAN json_each VIRTUAL TABLE INDEX 1:
SEARCH queuert_job USING INDEX queuert_chain_index_idx (chain_id=? AND chain_index>?)
LIST SUBQUERY 6
MULTI-INDEX OR
INDEX 1
LIST SUBQUERY 1
SCAN json_each VIRTUAL TABLE INDEX 1:
SEARCH queuert_job USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
INDEX 2
LIST SUBQUERY 2
SCAN json_each VIRTUAL TABLE INDEX 1:
SEARCH queuert_job USING INDEX queuert_chain_index_idx (chain_id=? AND chain_index>?)
CREATE BLOOM FILTER
SCALAR SUBQUERY 9
SCAN queuert_schema_fence_v3
CORRELATED SCALAR SUBQUERY 8
SEARCH jb USING INDEX queuert_job_blocker_chain_idx (blocked_by_chain_id=?)
LIST SUBQUERY 7
MULTI-INDEX OR
INDEX 1
LIST SUBQUERY 1
SCAN json_each VIRTUAL TABLE INDEX 1:
SEARCH queuert_job USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
INDEX 2
LIST SUBQUERY 2
SCAN json_each VIRTUAL TABLE INDEX 1:
SEARCH queuert_job USING INDEX queuert_chain_index_idx (chain_id=? AND chain_index>?)
CREATE BLOOM FILTER
```

3. `deleteBlockersByChainIds`

```
SEARCH queuert_job_blocker USING COVERING INDEX sqlite_autoindex_queuert_job_blocker_1 (job_id=?)
LIST SUBQUERY 3
MULTI-INDEX OR
INDEX 1
LIST SUBQUERY 1
SCAN json_each VIRTUAL TABLE INDEX 1:
SEARCH queuert_job USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
INDEX 2
LIST SUBQUERY 2
SCAN json_each VIRTUAL TABLE INDEX 1:
SEARCH queuert_job USING INDEX queuert_chain_index_idx (chain_id=? AND chain_index>?)
SCALAR SUBQUERY 4
SCAN queuert_schema_fence_v3
```

4. `deleteChains`

```
MULTI-INDEX OR
INDEX 1
LIST SUBQUERY 1
SCAN json_each VIRTUAL TABLE INDEX 1:
SEARCH queuert_job USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
INDEX 2
LIST SUBQUERY 2
SCAN json_each VIRTUAL TABLE INDEX 1:
SEARCH queuert_job USING INDEX queuert_chain_index_idx (chain_id=? AND chain_index>?)
SCALAR SUBQUERY 3
SCAN queuert_schema_fence_v3
```

## deleteChains/multiJob

1. `getChainsByChainIds`

```
SEARCH head_job USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
LIST SUBQUERY 2
SCAN json_each VIRTUAL TABLE INDEX 1:
SEARCH tail_job USING INDEX queuert_chain_index_idx (chain_id=? AND chain_index=?) LEFT-JOIN
CORRELATED SCALAR SUBQUERY 1
SEARCH t USING COVERING INDEX queuert_chain_index_idx (chain_id=? AND chain_index>?)
```

2. `clearUnreferencedBlockerHeads`

```
SEARCH queuert_job USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
LIST SUBQUERY 5
SEARCH queuert_job_blocker USING COVERING INDEX sqlite_autoindex_queuert_job_blocker_1 (job_id=?)
LIST SUBQUERY 4
MULTI-INDEX OR
INDEX 1
LIST SUBQUERY 1
SCAN json_each VIRTUAL TABLE INDEX 1:
SEARCH queuert_job USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
INDEX 2
LIST SUBQUERY 2
SCAN json_each VIRTUAL TABLE INDEX 1:
SEARCH queuert_job USING INDEX queuert_chain_index_idx (chain_id=? AND chain_index>?)
LIST SUBQUERY 6
MULTI-INDEX OR
INDEX 1
LIST SUBQUERY 1
SCAN json_each VIRTUAL TABLE INDEX 1:
SEARCH queuert_job USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
INDEX 2
LIST SUBQUERY 2
SCAN json_each VIRTUAL TABLE INDEX 1:
SEARCH queuert_job USING INDEX queuert_chain_index_idx (chain_id=? AND chain_index>?)
CREATE BLOOM FILTER
SCALAR SUBQUERY 9
SCAN queuert_schema_fence_v3
CORRELATED SCALAR SUBQUERY 8
SEARCH jb USING INDEX queuert_job_blocker_chain_idx (blocked_by_chain_id=?)
LIST SUBQUERY 7
MULTI-INDEX OR
INDEX 1
LIST SUBQUERY 1
SCAN json_each VIRTUAL TABLE INDEX 1:
SEARCH queuert_job USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
INDEX 2
LIST SUBQUERY 2
SCAN json_each VIRTUAL TABLE INDEX 1:
SEARCH queuert_job USING INDEX queuert_chain_index_idx (chain_id=? AND chain_index>?)
CREATE BLOOM FILTER
```

3. `deleteBlockersByChainIds`

```
SEARCH queuert_job_blocker USING COVERING INDEX sqlite_autoindex_queuert_job_blocker_1 (job_id=?)
LIST SUBQUERY 3
MULTI-INDEX OR
INDEX 1
LIST SUBQUERY 1
SCAN json_each VIRTUAL TABLE INDEX 1:
SEARCH queuert_job USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
INDEX 2
LIST SUBQUERY 2
SCAN json_each VIRTUAL TABLE INDEX 1:
SEARCH queuert_job USING INDEX queuert_chain_index_idx (chain_id=? AND chain_index>?)
SCALAR SUBQUERY 4
SCAN queuert_schema_fence_v3
```

4. `deleteChains`

```
MULTI-INDEX OR
INDEX 1
LIST SUBQUERY 1
SCAN json_each VIRTUAL TABLE INDEX 1:
SEARCH queuert_job USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
INDEX 2
LIST SUBQUERY 2
SCAN json_each VIRTUAL TABLE INDEX 1:
SEARCH queuert_job USING INDEX queuert_chain_index_idx (chain_id=? AND chain_index>?)
SCALAR SUBQUERY 3
SCAN queuert_schema_fence_v3
```

## deleteChains/batch100

1. `getChainsByChainIds`

```
SEARCH head_job USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
LIST SUBQUERY 2
SCAN json_each VIRTUAL TABLE INDEX 1:
SEARCH tail_job USING INDEX queuert_chain_index_idx (chain_id=? AND chain_index=?) LEFT-JOIN
CORRELATED SCALAR SUBQUERY 1
SEARCH t USING COVERING INDEX queuert_chain_index_idx (chain_id=? AND chain_index>?)
```

2. `clearUnreferencedBlockerHeads`

```
SEARCH queuert_job USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
LIST SUBQUERY 5
SEARCH queuert_job_blocker USING COVERING INDEX sqlite_autoindex_queuert_job_blocker_1 (job_id=?)
LIST SUBQUERY 4
MULTI-INDEX OR
INDEX 1
LIST SUBQUERY 1
SCAN json_each VIRTUAL TABLE INDEX 1:
SEARCH queuert_job USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
INDEX 2
LIST SUBQUERY 2
SCAN json_each VIRTUAL TABLE INDEX 1:
SEARCH queuert_job USING INDEX queuert_chain_index_idx (chain_id=? AND chain_index>?)
LIST SUBQUERY 6
MULTI-INDEX OR
INDEX 1
LIST SUBQUERY 1
SCAN json_each VIRTUAL TABLE INDEX 1:
SEARCH queuert_job USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
INDEX 2
LIST SUBQUERY 2
SCAN json_each VIRTUAL TABLE INDEX 1:
SEARCH queuert_job USING INDEX queuert_chain_index_idx (chain_id=? AND chain_index>?)
CREATE BLOOM FILTER
SCALAR SUBQUERY 9
SCAN queuert_schema_fence_v3
CORRELATED SCALAR SUBQUERY 8
SEARCH jb USING INDEX queuert_job_blocker_chain_idx (blocked_by_chain_id=?)
LIST SUBQUERY 7
MULTI-INDEX OR
INDEX 1
LIST SUBQUERY 1
SCAN json_each VIRTUAL TABLE INDEX 1:
SEARCH queuert_job USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
INDEX 2
LIST SUBQUERY 2
SCAN json_each VIRTUAL TABLE INDEX 1:
SEARCH queuert_job USING INDEX queuert_chain_index_idx (chain_id=? AND chain_index>?)
CREATE BLOOM FILTER
```

3. `deleteBlockersByChainIds`

```
SEARCH queuert_job_blocker USING COVERING INDEX sqlite_autoindex_queuert_job_blocker_1 (job_id=?)
LIST SUBQUERY 3
MULTI-INDEX OR
INDEX 1
LIST SUBQUERY 1
SCAN json_each VIRTUAL TABLE INDEX 1:
SEARCH queuert_job USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
INDEX 2
LIST SUBQUERY 2
SCAN json_each VIRTUAL TABLE INDEX 1:
SEARCH queuert_job USING INDEX queuert_chain_index_idx (chain_id=? AND chain_index>?)
SCALAR SUBQUERY 4
SCAN queuert_schema_fence_v3
```

4. `deleteChains`

```
MULTI-INDEX OR
INDEX 1
LIST SUBQUERY 1
SCAN json_each VIRTUAL TABLE INDEX 1:
SEARCH queuert_job USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
INDEX 2
LIST SUBQUERY 2
SCAN json_each VIRTUAL TABLE INDEX 1:
SEARCH queuert_job USING INDEX queuert_chain_index_idx (chain_id=? AND chain_index>?)
SCALAR SUBQUERY 3
SCAN queuert_schema_fence_v3
```

## getChainTypeNames/default

1. `getChainTypeNames`

```
CO-ROUTINE types
SETUP
SEARCH queuert_job USING COVERING INDEX queuert_chain_idx
RECURSIVE STEP
SCAN types
CORRELATED SCALAR SUBQUERY 2
SEARCH queuert_job USING COVERING INDEX queuert_chain_idx (type_name>?)
SCAN types
```

## getJobTypeNames/default

1. `getJobTypeNames`

```
CO-ROUTINE types
SETUP
SEARCH queuert_job USING COVERING INDEX queuert_job_idx
RECURSIVE STEP
SCAN types
CORRELATED SCALAR SUBQUERY 2
SEARCH queuert_job USING COVERING INDEX queuert_job_idx (type_name>?)
SCAN types
```

## countChains/default

1. `dynamic`

```
SCAN CONSTANT ROW
SCALAR SUBQUERY 2
CO-ROUTINE (subquery-1)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=?)
SCAN (subquery-1)
SCALAR SUBQUERY 4
CO-ROUTINE (subquery-3)
SEARCH head_job USING COVERING INDEX queuert_chain_completed_idx (type_name=?)
SCAN (subquery-3)
SCALAR SUBQUERY 6
CO-ROUTINE (subquery-5)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=?)
SCAN (subquery-5)
SCALAR SUBQUERY 8
CO-ROUTINE (subquery-7)
SEARCH head_job USING COVERING INDEX queuert_chain_completed_idx (type_name=?)
SCAN (subquery-7)
SCALAR SUBQUERY 10
CO-ROUTINE (subquery-9)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=?)
SCAN (subquery-9)
SCALAR SUBQUERY 12
CO-ROUTINE (subquery-11)
SEARCH head_job USING COVERING INDEX queuert_chain_completed_idx (type_name=?)
SCAN (subquery-11)
SCALAR SUBQUERY 14
CO-ROUTINE (subquery-13)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=?)
SCAN (subquery-13)
SCALAR SUBQUERY 16
CO-ROUTINE (subquery-15)
SEARCH head_job USING COVERING INDEX queuert_chain_completed_idx (type_name=?)
SCAN (subquery-15)
```

## countChains/overdue

1. `dynamic`

```
SCAN CONSTANT ROW
SCALAR SUBQUERY 2
CO-ROUTINE (subquery-1)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=? AND chain_due_since<?)
SCAN (subquery-1)
SCALAR SUBQUERY 4
CO-ROUTINE (subquery-3)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=? AND chain_due_since<?)
SCAN (subquery-3)
SCALAR SUBQUERY 6
CO-ROUTINE (subquery-5)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=? AND chain_due_since<?)
SCAN (subquery-5)
SCALAR SUBQUERY 8
CO-ROUTINE (subquery-7)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=? AND chain_due_since<?)
SCAN (subquery-7)
```

## countChains/batch100

1. `dynamic`

```
SCAN CONSTANT ROW
SCALAR SUBQUERY 2
CO-ROUTINE (subquery-1)
SEARCH head_job USING INDEX queuert_job_idx (type_name=?)
SCAN (subquery-1)
SCALAR SUBQUERY 4
CO-ROUTINE (subquery-3)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=?)
SCAN (subquery-3)
SCALAR SUBQUERY 6
CO-ROUTINE (subquery-5)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=?)
SCAN (subquery-5)
SCALAR SUBQUERY 8
CO-ROUTINE (subquery-7)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=?)
SCAN (subquery-7)
SCALAR SUBQUERY 10
CO-ROUTINE (subquery-9)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=?)
SCAN (subquery-9)
SCALAR SUBQUERY 12
CO-ROUTINE (subquery-11)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=?)
SCAN (subquery-11)
SCALAR SUBQUERY 14
CO-ROUTINE (subquery-13)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=?)
SCAN (subquery-13)
SCALAR SUBQUERY 16
CO-ROUTINE (subquery-15)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=?)
SCAN (subquery-15)
SCALAR SUBQUERY 18
CO-ROUTINE (subquery-17)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=?)
SCAN (subquery-17)
SCALAR SUBQUERY 20
CO-ROUTINE (subquery-19)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=?)
SCAN (subquery-19)
SCALAR SUBQUERY 22
CO-ROUTINE (subquery-21)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=?)
SCAN (subquery-21)
SCALAR SUBQUERY 24
CO-ROUTINE (subquery-23)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=?)
SCAN (subquery-23)
SCALAR SUBQUERY 26
CO-ROUTINE (subquery-25)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=?)
SCAN (subquery-25)
SCALAR SUBQUERY 28
CO-ROUTINE (subquery-27)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=?)
SCAN (subquery-27)
SCALAR SUBQUERY 30
CO-ROUTINE (subquery-29)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=?)
SCAN (subquery-29)
SCALAR SUBQUERY 32
CO-ROUTINE (subquery-31)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=?)
SCAN (subquery-31)
SCALAR SUBQUERY 34
CO-ROUTINE (subquery-33)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=?)
SCAN (subquery-33)
SCALAR SUBQUERY 36
CO-ROUTINE (subquery-35)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=?)
SCAN (subquery-35)
SCALAR SUBQUERY 38
CO-ROUTINE (subquery-37)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=?)
SCAN (subquery-37)
SCALAR SUBQUERY 40
CO-ROUTINE (subquery-39)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=?)
SCAN (subquery-39)
SCALAR SUBQUERY 42
CO-ROUTINE (subquery-41)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=?)
SCAN (subquery-41)
SCALAR SUBQUERY 44
CO-ROUTINE (subquery-43)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=?)
SCAN (subquery-43)
SCALAR SUBQUERY 46
CO-ROUTINE (subquery-45)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=?)
SCAN (subquery-45)
SCALAR SUBQUERY 48
CO-ROUTINE (subquery-47)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=?)
SCAN (subquery-47)
SCALAR SUBQUERY 50
CO-ROUTINE (subquery-49)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=?)
SCAN (subquery-49)
SCALAR SUBQUERY 52
CO-ROUTINE (subquery-51)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=?)
SCAN (subquery-51)
SCALAR SUBQUERY 54
CO-ROUTINE (subquery-53)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=?)
SCAN (subquery-53)
SCALAR SUBQUERY 56
CO-ROUTINE (subquery-55)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=?)
SCAN (subquery-55)
SCALAR SUBQUERY 58
CO-ROUTINE (subquery-57)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=?)
SCAN (subquery-57)
SCALAR SUBQUERY 60
CO-ROUTINE (subquery-59)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=?)
SCAN (subquery-59)
SCALAR SUBQUERY 62
CO-ROUTINE (subquery-61)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=?)
SCAN (subquery-61)
SCALAR SUBQUERY 64
CO-ROUTINE (subquery-63)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=?)
SCAN (subquery-63)
SCALAR SUBQUERY 66
CO-ROUTINE (subquery-65)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=?)
SCAN (subquery-65)
SCALAR SUBQUERY 68
CO-ROUTINE (subquery-67)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=?)
SCAN (subquery-67)
SCALAR SUBQUERY 70
CO-ROUTINE (subquery-69)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=?)
SCAN (subquery-69)
SCALAR SUBQUERY 72
CO-ROUTINE (subquery-71)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=?)
SCAN (subquery-71)
SCALAR SUBQUERY 74
CO-ROUTINE (subquery-73)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=?)
SCAN (subquery-73)
SCALAR SUBQUERY 76
CO-ROUTINE (subquery-75)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=?)
SCAN (subquery-75)
SCALAR SUBQUERY 78
CO-ROUTINE (subquery-77)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=?)
SCAN (subquery-77)
SCALAR SUBQUERY 80
CO-ROUTINE (subquery-79)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=?)
SCAN (subquery-79)
SCALAR SUBQUERY 82
CO-ROUTINE (subquery-81)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=?)
SCAN (subquery-81)
SCALAR SUBQUERY 84
CO-ROUTINE (subquery-83)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=?)
SCAN (subquery-83)
SCALAR SUBQUERY 86
CO-ROUTINE (subquery-85)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=?)
SCAN (subquery-85)
SCALAR SUBQUERY 88
CO-ROUTINE (subquery-87)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=?)
SCAN (subquery-87)
SCALAR SUBQUERY 90
CO-ROUTINE (subquery-89)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=?)
SCAN (subquery-89)
SCALAR SUBQUERY 92
CO-ROUTINE (subquery-91)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=?)
SCAN (subquery-91)
SCALAR SUBQUERY 94
CO-ROUTINE (subquery-93)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=?)
SCAN (subquery-93)
SCALAR SUBQUERY 96
CO-ROUTINE (subquery-95)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=?)
SCAN (subquery-95)
SCALAR SUBQUERY 98
CO-ROUTINE (subquery-97)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=?)
SCAN (subquery-97)
SCALAR SUBQUERY 100
CO-ROUTINE (subquery-99)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=?)
SCAN (subquery-99)
SCALAR SUBQUERY 102
CO-ROUTINE (subquery-101)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=?)
SCAN (subquery-101)
SCALAR SUBQUERY 104
CO-ROUTINE (subquery-103)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=?)
SCAN (subquery-103)
SCALAR SUBQUERY 106
CO-ROUTINE (subquery-105)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=?)
SCAN (subquery-105)
SCALAR SUBQUERY 108
CO-ROUTINE (subquery-107)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=?)
SCAN (subquery-107)
SCALAR SUBQUERY 110
CO-ROUTINE (subquery-109)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=?)
SCAN (subquery-109)
SCALAR SUBQUERY 112
CO-ROUTINE (subquery-111)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=?)
SCAN (subquery-111)
SCALAR SUBQUERY 114
CO-ROUTINE (subquery-113)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=?)
SCAN (subquery-113)
SCALAR SUBQUERY 116
CO-ROUTINE (subquery-115)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=?)
SCAN (subquery-115)
SCALAR SUBQUERY 118
CO-ROUTINE (subquery-117)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=?)
SCAN (subquery-117)
SCALAR SUBQUERY 120
CO-ROUTINE (subquery-119)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=?)
SCAN (subquery-119)
SCALAR SUBQUERY 122
CO-ROUTINE (subquery-121)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=?)
SCAN (subquery-121)
SCALAR SUBQUERY 124
CO-ROUTINE (subquery-123)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=?)
SCAN (subquery-123)
SCALAR SUBQUERY 126
CO-ROUTINE (subquery-125)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=?)
SCAN (subquery-125)
SCALAR SUBQUERY 128
CO-ROUTINE (subquery-127)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=?)
SCAN (subquery-127)
SCALAR SUBQUERY 130
CO-ROUTINE (subquery-129)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=?)
SCAN (subquery-129)
SCALAR SUBQUERY 132
CO-ROUTINE (subquery-131)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=?)
SCAN (subquery-131)
SCALAR SUBQUERY 134
CO-ROUTINE (subquery-133)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=?)
SCAN (subquery-133)
SCALAR SUBQUERY 136
CO-ROUTINE (subquery-135)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=?)
SCAN (subquery-135)
SCALAR SUBQUERY 138
CO-ROUTINE (subquery-137)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=?)
SCAN (subquery-137)
SCALAR SUBQUERY 140
CO-ROUTINE (subquery-139)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=?)
SCAN (subquery-139)
SCALAR SUBQUERY 142
CO-ROUTINE (subquery-141)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=?)
SCAN (subquery-141)
SCALAR SUBQUERY 144
CO-ROUTINE (subquery-143)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=?)
SCAN (subquery-143)
SCALAR SUBQUERY 146
CO-ROUTINE (subquery-145)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=?)
SCAN (subquery-145)
SCALAR SUBQUERY 148
CO-ROUTINE (subquery-147)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=?)
SCAN (subquery-147)
SCALAR SUBQUERY 150
CO-ROUTINE (subquery-149)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=?)
SCAN (subquery-149)
SCALAR SUBQUERY 152
CO-ROUTINE (subquery-151)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=?)
SCAN (subquery-151)
SCALAR SUBQUERY 154
CO-ROUTINE (subquery-153)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=?)
SCAN (subquery-153)
SCALAR SUBQUERY 156
CO-ROUTINE (subquery-155)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=?)
SCAN (subquery-155)
SCALAR SUBQUERY 158
CO-ROUTINE (subquery-157)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=?)
SCAN (subquery-157)
SCALAR SUBQUERY 160
CO-ROUTINE (subquery-159)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=?)
SCAN (subquery-159)
SCALAR SUBQUERY 162
CO-ROUTINE (subquery-161)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=?)
SCAN (subquery-161)
SCALAR SUBQUERY 164
CO-ROUTINE (subquery-163)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=?)
SCAN (subquery-163)
SCALAR SUBQUERY 166
CO-ROUTINE (subquery-165)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=?)
SCAN (subquery-165)
SCALAR SUBQUERY 168
CO-ROUTINE (subquery-167)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=?)
SCAN (subquery-167)
SCALAR SUBQUERY 170
CO-ROUTINE (subquery-169)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=?)
SCAN (subquery-169)
SCALAR SUBQUERY 172
CO-ROUTINE (subquery-171)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=?)
SCAN (subquery-171)
SCALAR SUBQUERY 174
CO-ROUTINE (subquery-173)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=?)
SCAN (subquery-173)
SCALAR SUBQUERY 176
CO-ROUTINE (subquery-175)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=?)
SCAN (subquery-175)
SCALAR SUBQUERY 178
CO-ROUTINE (subquery-177)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=?)
SCAN (subquery-177)
SCALAR SUBQUERY 180
CO-ROUTINE (subquery-179)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=?)
SCAN (subquery-179)
SCALAR SUBQUERY 182
CO-ROUTINE (subquery-181)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=?)
SCAN (subquery-181)
SCALAR SUBQUERY 184
CO-ROUTINE (subquery-183)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=?)
SCAN (subquery-183)
SCALAR SUBQUERY 186
CO-ROUTINE (subquery-185)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=?)
SCAN (subquery-185)
SCALAR SUBQUERY 188
CO-ROUTINE (subquery-187)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=?)
SCAN (subquery-187)
SCALAR SUBQUERY 190
CO-ROUTINE (subquery-189)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=?)
SCAN (subquery-189)
SCALAR SUBQUERY 192
CO-ROUTINE (subquery-191)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=?)
SCAN (subquery-191)
SCALAR SUBQUERY 194
CO-ROUTINE (subquery-193)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=?)
SCAN (subquery-193)
SCALAR SUBQUERY 196
CO-ROUTINE (subquery-195)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=?)
SCAN (subquery-195)
SCALAR SUBQUERY 198
CO-ROUTINE (subquery-197)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=?)
SCAN (subquery-197)
SCALAR SUBQUERY 200
CO-ROUTINE (subquery-199)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=?)
SCAN (subquery-199)
```

## countChains/overdueBatch100

1. `dynamic`

```
SCAN CONSTANT ROW
SCALAR SUBQUERY 2
CO-ROUTINE (subquery-1)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=? AND chain_due_since<?)
SCAN (subquery-1)
SCALAR SUBQUERY 4
CO-ROUTINE (subquery-3)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=? AND chain_due_since<?)
SCAN (subquery-3)
SCALAR SUBQUERY 6
CO-ROUTINE (subquery-5)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=? AND chain_due_since<?)
SCAN (subquery-5)
SCALAR SUBQUERY 8
CO-ROUTINE (subquery-7)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=? AND chain_due_since<?)
SCAN (subquery-7)
SCALAR SUBQUERY 10
CO-ROUTINE (subquery-9)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=? AND chain_due_since<?)
SCAN (subquery-9)
SCALAR SUBQUERY 12
CO-ROUTINE (subquery-11)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=? AND chain_due_since<?)
SCAN (subquery-11)
SCALAR SUBQUERY 14
CO-ROUTINE (subquery-13)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=? AND chain_due_since<?)
SCAN (subquery-13)
SCALAR SUBQUERY 16
CO-ROUTINE (subquery-15)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=? AND chain_due_since<?)
SCAN (subquery-15)
SCALAR SUBQUERY 18
CO-ROUTINE (subquery-17)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=? AND chain_due_since<?)
SCAN (subquery-17)
SCALAR SUBQUERY 20
CO-ROUTINE (subquery-19)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=? AND chain_due_since<?)
SCAN (subquery-19)
SCALAR SUBQUERY 22
CO-ROUTINE (subquery-21)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=? AND chain_due_since<?)
SCAN (subquery-21)
SCALAR SUBQUERY 24
CO-ROUTINE (subquery-23)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=? AND chain_due_since<?)
SCAN (subquery-23)
SCALAR SUBQUERY 26
CO-ROUTINE (subquery-25)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=? AND chain_due_since<?)
SCAN (subquery-25)
SCALAR SUBQUERY 28
CO-ROUTINE (subquery-27)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=? AND chain_due_since<?)
SCAN (subquery-27)
SCALAR SUBQUERY 30
CO-ROUTINE (subquery-29)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=? AND chain_due_since<?)
SCAN (subquery-29)
SCALAR SUBQUERY 32
CO-ROUTINE (subquery-31)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=? AND chain_due_since<?)
SCAN (subquery-31)
SCALAR SUBQUERY 34
CO-ROUTINE (subquery-33)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=? AND chain_due_since<?)
SCAN (subquery-33)
SCALAR SUBQUERY 36
CO-ROUTINE (subquery-35)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=? AND chain_due_since<?)
SCAN (subquery-35)
SCALAR SUBQUERY 38
CO-ROUTINE (subquery-37)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=? AND chain_due_since<?)
SCAN (subquery-37)
SCALAR SUBQUERY 40
CO-ROUTINE (subquery-39)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=? AND chain_due_since<?)
SCAN (subquery-39)
SCALAR SUBQUERY 42
CO-ROUTINE (subquery-41)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=? AND chain_due_since<?)
SCAN (subquery-41)
SCALAR SUBQUERY 44
CO-ROUTINE (subquery-43)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=? AND chain_due_since<?)
SCAN (subquery-43)
SCALAR SUBQUERY 46
CO-ROUTINE (subquery-45)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=? AND chain_due_since<?)
SCAN (subquery-45)
SCALAR SUBQUERY 48
CO-ROUTINE (subquery-47)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=? AND chain_due_since<?)
SCAN (subquery-47)
SCALAR SUBQUERY 50
CO-ROUTINE (subquery-49)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=? AND chain_due_since<?)
SCAN (subquery-49)
SCALAR SUBQUERY 52
CO-ROUTINE (subquery-51)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=? AND chain_due_since<?)
SCAN (subquery-51)
SCALAR SUBQUERY 54
CO-ROUTINE (subquery-53)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=? AND chain_due_since<?)
SCAN (subquery-53)
SCALAR SUBQUERY 56
CO-ROUTINE (subquery-55)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=? AND chain_due_since<?)
SCAN (subquery-55)
SCALAR SUBQUERY 58
CO-ROUTINE (subquery-57)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=? AND chain_due_since<?)
SCAN (subquery-57)
SCALAR SUBQUERY 60
CO-ROUTINE (subquery-59)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=? AND chain_due_since<?)
SCAN (subquery-59)
SCALAR SUBQUERY 62
CO-ROUTINE (subquery-61)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=? AND chain_due_since<?)
SCAN (subquery-61)
SCALAR SUBQUERY 64
CO-ROUTINE (subquery-63)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=? AND chain_due_since<?)
SCAN (subquery-63)
SCALAR SUBQUERY 66
CO-ROUTINE (subquery-65)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=? AND chain_due_since<?)
SCAN (subquery-65)
SCALAR SUBQUERY 68
CO-ROUTINE (subquery-67)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=? AND chain_due_since<?)
SCAN (subquery-67)
SCALAR SUBQUERY 70
CO-ROUTINE (subquery-69)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=? AND chain_due_since<?)
SCAN (subquery-69)
SCALAR SUBQUERY 72
CO-ROUTINE (subquery-71)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=? AND chain_due_since<?)
SCAN (subquery-71)
SCALAR SUBQUERY 74
CO-ROUTINE (subquery-73)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=? AND chain_due_since<?)
SCAN (subquery-73)
SCALAR SUBQUERY 76
CO-ROUTINE (subquery-75)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=? AND chain_due_since<?)
SCAN (subquery-75)
SCALAR SUBQUERY 78
CO-ROUTINE (subquery-77)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=? AND chain_due_since<?)
SCAN (subquery-77)
SCALAR SUBQUERY 80
CO-ROUTINE (subquery-79)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=? AND chain_due_since<?)
SCAN (subquery-79)
SCALAR SUBQUERY 82
CO-ROUTINE (subquery-81)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=? AND chain_due_since<?)
SCAN (subquery-81)
SCALAR SUBQUERY 84
CO-ROUTINE (subquery-83)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=? AND chain_due_since<?)
SCAN (subquery-83)
SCALAR SUBQUERY 86
CO-ROUTINE (subquery-85)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=? AND chain_due_since<?)
SCAN (subquery-85)
SCALAR SUBQUERY 88
CO-ROUTINE (subquery-87)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=? AND chain_due_since<?)
SCAN (subquery-87)
SCALAR SUBQUERY 90
CO-ROUTINE (subquery-89)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=? AND chain_due_since<?)
SCAN (subquery-89)
SCALAR SUBQUERY 92
CO-ROUTINE (subquery-91)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=? AND chain_due_since<?)
SCAN (subquery-91)
SCALAR SUBQUERY 94
CO-ROUTINE (subquery-93)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=? AND chain_due_since<?)
SCAN (subquery-93)
SCALAR SUBQUERY 96
CO-ROUTINE (subquery-95)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=? AND chain_due_since<?)
SCAN (subquery-95)
SCALAR SUBQUERY 98
CO-ROUTINE (subquery-97)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=? AND chain_due_since<?)
SCAN (subquery-97)
SCALAR SUBQUERY 100
CO-ROUTINE (subquery-99)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=? AND chain_due_since<?)
SCAN (subquery-99)
SCALAR SUBQUERY 102
CO-ROUTINE (subquery-101)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=? AND chain_due_since<?)
SCAN (subquery-101)
SCALAR SUBQUERY 104
CO-ROUTINE (subquery-103)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=? AND chain_due_since<?)
SCAN (subquery-103)
SCALAR SUBQUERY 106
CO-ROUTINE (subquery-105)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=? AND chain_due_since<?)
SCAN (subquery-105)
SCALAR SUBQUERY 108
CO-ROUTINE (subquery-107)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=? AND chain_due_since<?)
SCAN (subquery-107)
SCALAR SUBQUERY 110
CO-ROUTINE (subquery-109)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=? AND chain_due_since<?)
SCAN (subquery-109)
SCALAR SUBQUERY 112
CO-ROUTINE (subquery-111)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=? AND chain_due_since<?)
SCAN (subquery-111)
SCALAR SUBQUERY 114
CO-ROUTINE (subquery-113)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=? AND chain_due_since<?)
SCAN (subquery-113)
SCALAR SUBQUERY 116
CO-ROUTINE (subquery-115)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=? AND chain_due_since<?)
SCAN (subquery-115)
SCALAR SUBQUERY 118
CO-ROUTINE (subquery-117)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=? AND chain_due_since<?)
SCAN (subquery-117)
SCALAR SUBQUERY 120
CO-ROUTINE (subquery-119)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=? AND chain_due_since<?)
SCAN (subquery-119)
SCALAR SUBQUERY 122
CO-ROUTINE (subquery-121)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=? AND chain_due_since<?)
SCAN (subquery-121)
SCALAR SUBQUERY 124
CO-ROUTINE (subquery-123)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=? AND chain_due_since<?)
SCAN (subquery-123)
SCALAR SUBQUERY 126
CO-ROUTINE (subquery-125)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=? AND chain_due_since<?)
SCAN (subquery-125)
SCALAR SUBQUERY 128
CO-ROUTINE (subquery-127)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=? AND chain_due_since<?)
SCAN (subquery-127)
SCALAR SUBQUERY 130
CO-ROUTINE (subquery-129)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=? AND chain_due_since<?)
SCAN (subquery-129)
SCALAR SUBQUERY 132
CO-ROUTINE (subquery-131)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=? AND chain_due_since<?)
SCAN (subquery-131)
SCALAR SUBQUERY 134
CO-ROUTINE (subquery-133)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=? AND chain_due_since<?)
SCAN (subquery-133)
SCALAR SUBQUERY 136
CO-ROUTINE (subquery-135)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=? AND chain_due_since<?)
SCAN (subquery-135)
SCALAR SUBQUERY 138
CO-ROUTINE (subquery-137)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=? AND chain_due_since<?)
SCAN (subquery-137)
SCALAR SUBQUERY 140
CO-ROUTINE (subquery-139)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=? AND chain_due_since<?)
SCAN (subquery-139)
SCALAR SUBQUERY 142
CO-ROUTINE (subquery-141)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=? AND chain_due_since<?)
SCAN (subquery-141)
SCALAR SUBQUERY 144
CO-ROUTINE (subquery-143)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=? AND chain_due_since<?)
SCAN (subquery-143)
SCALAR SUBQUERY 146
CO-ROUTINE (subquery-145)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=? AND chain_due_since<?)
SCAN (subquery-145)
SCALAR SUBQUERY 148
CO-ROUTINE (subquery-147)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=? AND chain_due_since<?)
SCAN (subquery-147)
SCALAR SUBQUERY 150
CO-ROUTINE (subquery-149)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=? AND chain_due_since<?)
SCAN (subquery-149)
SCALAR SUBQUERY 152
CO-ROUTINE (subquery-151)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=? AND chain_due_since<?)
SCAN (subquery-151)
SCALAR SUBQUERY 154
CO-ROUTINE (subquery-153)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=? AND chain_due_since<?)
SCAN (subquery-153)
SCALAR SUBQUERY 156
CO-ROUTINE (subquery-155)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=? AND chain_due_since<?)
SCAN (subquery-155)
SCALAR SUBQUERY 158
CO-ROUTINE (subquery-157)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=? AND chain_due_since<?)
SCAN (subquery-157)
SCALAR SUBQUERY 160
CO-ROUTINE (subquery-159)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=? AND chain_due_since<?)
SCAN (subquery-159)
SCALAR SUBQUERY 162
CO-ROUTINE (subquery-161)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=? AND chain_due_since<?)
SCAN (subquery-161)
SCALAR SUBQUERY 164
CO-ROUTINE (subquery-163)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=? AND chain_due_since<?)
SCAN (subquery-163)
SCALAR SUBQUERY 166
CO-ROUTINE (subquery-165)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=? AND chain_due_since<?)
SCAN (subquery-165)
SCALAR SUBQUERY 168
CO-ROUTINE (subquery-167)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=? AND chain_due_since<?)
SCAN (subquery-167)
SCALAR SUBQUERY 170
CO-ROUTINE (subquery-169)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=? AND chain_due_since<?)
SCAN (subquery-169)
SCALAR SUBQUERY 172
CO-ROUTINE (subquery-171)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=? AND chain_due_since<?)
SCAN (subquery-171)
SCALAR SUBQUERY 174
CO-ROUTINE (subquery-173)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=? AND chain_due_since<?)
SCAN (subquery-173)
SCALAR SUBQUERY 176
CO-ROUTINE (subquery-175)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=? AND chain_due_since<?)
SCAN (subquery-175)
SCALAR SUBQUERY 178
CO-ROUTINE (subquery-177)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=? AND chain_due_since<?)
SCAN (subquery-177)
SCALAR SUBQUERY 180
CO-ROUTINE (subquery-179)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=? AND chain_due_since<?)
SCAN (subquery-179)
SCALAR SUBQUERY 182
CO-ROUTINE (subquery-181)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=? AND chain_due_since<?)
SCAN (subquery-181)
SCALAR SUBQUERY 184
CO-ROUTINE (subquery-183)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=? AND chain_due_since<?)
SCAN (subquery-183)
SCALAR SUBQUERY 186
CO-ROUTINE (subquery-185)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=? AND chain_due_since<?)
SCAN (subquery-185)
SCALAR SUBQUERY 188
CO-ROUTINE (subquery-187)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=? AND chain_due_since<?)
SCAN (subquery-187)
SCALAR SUBQUERY 190
CO-ROUTINE (subquery-189)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=? AND chain_due_since<?)
SCAN (subquery-189)
SCALAR SUBQUERY 192
CO-ROUTINE (subquery-191)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=? AND chain_due_since<?)
SCAN (subquery-191)
SCALAR SUBQUERY 194
CO-ROUTINE (subquery-193)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=? AND chain_due_since<?)
SCAN (subquery-193)
SCALAR SUBQUERY 196
CO-ROUTINE (subquery-195)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=? AND chain_due_since<?)
SCAN (subquery-195)
SCALAR SUBQUERY 198
CO-ROUTINE (subquery-197)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=? AND chain_due_since<?)
SCAN (subquery-197)
SCALAR SUBQUERY 200
CO-ROUTINE (subquery-199)
SEARCH head_job USING COVERING INDEX queuert_chain_due_idx (type_name=? AND chain_due_since<?)
SCAN (subquery-199)
```

## countJobs/default

1. `dynamic`

```
SCAN CONSTANT ROW
SCALAR SUBQUERY 2
CO-ROUTINE (subquery-1)
SEARCH j USING COVERING INDEX queuert_job_blocked_idx (type_name=?)
SCAN (subquery-1)
SCALAR SUBQUERY 4
CO-ROUTINE (subquery-3)
SEARCH j USING COVERING INDEX queuert_job_pending_idx (type_name=?)
SCAN (subquery-3)
SCALAR SUBQUERY 6
CO-ROUTINE (subquery-5)
SEARCH j USING COVERING INDEX queuert_job_running_idx (type_name=?)
SCAN (subquery-5)
SCALAR SUBQUERY 8
CO-ROUTINE (subquery-7)
SEARCH j USING COVERING INDEX queuert_job_completed_idx (type_name=?)
SCAN (subquery-7)
SCALAR SUBQUERY 10
CO-ROUTINE (subquery-9)
SEARCH j USING COVERING INDEX queuert_job_blocked_idx (type_name=?)
SCAN (subquery-9)
SCALAR SUBQUERY 12
CO-ROUTINE (subquery-11)
SEARCH j USING COVERING INDEX queuert_job_pending_idx (type_name=?)
SCAN (subquery-11)
SCALAR SUBQUERY 14
CO-ROUTINE (subquery-13)
SEARCH j USING COVERING INDEX queuert_job_running_idx (type_name=?)
SCAN (subquery-13)
SCALAR SUBQUERY 16
CO-ROUTINE (subquery-15)
SEARCH j USING COVERING INDEX queuert_job_completed_idx (type_name=?)
SCAN (subquery-15)
SCALAR SUBQUERY 18
CO-ROUTINE (subquery-17)
SEARCH j USING COVERING INDEX queuert_job_blocked_idx (type_name=?)
SCAN (subquery-17)
SCALAR SUBQUERY 20
CO-ROUTINE (subquery-19)
SEARCH j USING COVERING INDEX queuert_job_pending_idx (type_name=?)
SCAN (subquery-19)
SCALAR SUBQUERY 22
CO-ROUTINE (subquery-21)
SEARCH j USING COVERING INDEX queuert_job_running_idx (type_name=?)
SCAN (subquery-21)
SCALAR SUBQUERY 24
CO-ROUTINE (subquery-23)
SEARCH j USING COVERING INDEX queuert_job_completed_idx (type_name=?)
SCAN (subquery-23)
SCALAR SUBQUERY 26
CO-ROUTINE (subquery-25)
SEARCH j USING COVERING INDEX queuert_job_blocked_idx (type_name=?)
SCAN (subquery-25)
SCALAR SUBQUERY 28
CO-ROUTINE (subquery-27)
SEARCH j USING COVERING INDEX queuert_job_pending_idx (type_name=?)
SCAN (subquery-27)
SCALAR SUBQUERY 30
CO-ROUTINE (subquery-29)
SEARCH j USING COVERING INDEX queuert_job_running_idx (type_name=?)
SCAN (subquery-29)
SCALAR SUBQUERY 32
CO-ROUTINE (subquery-31)
SEARCH j USING COVERING INDEX queuert_job_completed_idx (type_name=?)
SCAN (subquery-31)
```

## countJobs/failing

1. `dynamic`

```
SCAN CONSTANT ROW
SCALAR SUBQUERY 2
CO-ROUTINE (subquery-1)
SEARCH j USING INDEX queuert_job_failing_idx (type_name=?)
SCAN (subquery-1)
SCALAR SUBQUERY 4
CO-ROUTINE (subquery-3)
SEARCH j USING INDEX queuert_job_failing_idx (type_name=?)
SCAN (subquery-3)
SCALAR SUBQUERY 6
CO-ROUTINE (subquery-5)
SEARCH j USING INDEX queuert_job_failing_idx (type_name=?)
SCAN (subquery-5)
SCALAR SUBQUERY 8
CO-ROUTINE (subquery-7)
SEARCH j USING INDEX queuert_job_failing_idx (type_name=?)
SCAN (subquery-7)
```

## countJobs/due

1. `dynamic`

```
SCAN CONSTANT ROW
SCALAR SUBQUERY 23
CO-ROUTINE (subquery-22)
COMPOUND QUERY
LEFT-MOST SUBQUERY
CO-ROUTINE (subquery-1)
SEARCH j USING COVERING INDEX queuert_job_pending_idx (type_name=? AND priority=? AND scheduled_at<?)
SCAN (subquery-1)
UNION ALL
CO-ROUTINE (subquery-3)
SEARCH j USING COVERING INDEX queuert_job_pending_idx (type_name=? AND priority=? AND scheduled_at<?)
SCAN (subquery-3)
UNION ALL
CO-ROUTINE (subquery-5)
SEARCH j USING COVERING INDEX queuert_job_pending_idx (type_name=? AND priority=? AND scheduled_at<?)
SCAN (subquery-5)
UNION ALL
CO-ROUTINE (subquery-7)
SEARCH j USING COVERING INDEX queuert_job_pending_idx (type_name=? AND priority=? AND scheduled_at<?)
SCAN (subquery-7)
UNION ALL
CO-ROUTINE (subquery-9)
SEARCH j USING COVERING INDEX queuert_job_pending_idx (type_name=? AND priority=? AND scheduled_at<?)
SCAN (subquery-9)
UNION ALL
CO-ROUTINE (subquery-11)
SEARCH j USING COVERING INDEX queuert_job_pending_idx (type_name=? AND priority=? AND scheduled_at<?)
SCAN (subquery-11)
UNION ALL
CO-ROUTINE (subquery-13)
SEARCH j USING COVERING INDEX queuert_job_pending_idx (type_name=? AND priority=? AND scheduled_at<?)
SCAN (subquery-13)
UNION ALL
CO-ROUTINE (subquery-15)
SEARCH j USING COVERING INDEX queuert_job_pending_idx (type_name=? AND priority=? AND scheduled_at<?)
SCAN (subquery-15)
UNION ALL
CO-ROUTINE (subquery-17)
SEARCH j USING COVERING INDEX queuert_job_pending_idx (type_name=? AND priority=? AND scheduled_at<?)
SCAN (subquery-17)
UNION ALL
CO-ROUTINE (subquery-19)
SEARCH j USING COVERING INDEX queuert_job_pending_idx (type_name=? AND priority=? AND scheduled_at<?)
SCAN (subquery-19)
UNION ALL
CO-ROUTINE (subquery-21)
SEARCH j USING COVERING INDEX queuert_job_pending_idx (type_name=? AND priority=? AND scheduled_at<?)
SCAN (subquery-21)
SCAN (subquery-22)
SCALAR SUBQUERY 46
CO-ROUTINE (subquery-45)
COMPOUND QUERY
LEFT-MOST SUBQUERY
CO-ROUTINE (subquery-24)
SEARCH j USING COVERING INDEX queuert_job_pending_idx (type_name=? AND priority=? AND scheduled_at<?)
SCAN (subquery-24)
UNION ALL
CO-ROUTINE (subquery-26)
SEARCH j USING COVERING INDEX queuert_job_pending_idx (type_name=? AND priority=? AND scheduled_at<?)
SCAN (subquery-26)
UNION ALL
CO-ROUTINE (subquery-28)
SEARCH j USING COVERING INDEX queuert_job_pending_idx (type_name=? AND priority=? AND scheduled_at<?)
SCAN (subquery-28)
UNION ALL
CO-ROUTINE (subquery-30)
SEARCH j USING COVERING INDEX queuert_job_pending_idx (type_name=? AND priority=? AND scheduled_at<?)
SCAN (subquery-30)
UNION ALL
CO-ROUTINE (subquery-32)
SEARCH j USING COVERING INDEX queuert_job_pending_idx (type_name=? AND priority=? AND scheduled_at<?)
SCAN (subquery-32)
UNION ALL
CO-ROUTINE (subquery-34)
SEARCH j USING COVERING INDEX queuert_job_pending_idx (type_name=? AND priority=? AND scheduled_at<?)
SCAN (subquery-34)
UNION ALL
CO-ROUTINE (subquery-36)
SEARCH j USING COVERING INDEX queuert_job_pending_idx (type_name=? AND priority=? AND scheduled_at<?)
SCAN (subquery-36)
UNION ALL
CO-ROUTINE (subquery-38)
SEARCH j USING COVERING INDEX queuert_job_pending_idx (type_name=? AND priority=? AND scheduled_at<?)
SCAN (subquery-38)
UNION ALL
CO-ROUTINE (subquery-40)
SEARCH j USING COVERING INDEX queuert_job_pending_idx (type_name=? AND priority=? AND scheduled_at<?)
SCAN (subquery-40)
UNION ALL
CO-ROUTINE (subquery-42)
SEARCH j USING COVERING INDEX queuert_job_pending_idx (type_name=? AND priority=? AND scheduled_at<?)
SCAN (subquery-42)
UNION ALL
CO-ROUTINE (subquery-44)
SEARCH j USING COVERING INDEX queuert_job_pending_idx (type_name=? AND priority=? AND scheduled_at<?)
SCAN (subquery-44)
SCAN (subquery-45)
SCALAR SUBQUERY 69
CO-ROUTINE (subquery-68)
COMPOUND QUERY
LEFT-MOST SUBQUERY
CO-ROUTINE (subquery-47)
SEARCH j USING COVERING INDEX queuert_job_pending_idx (type_name=? AND priority=? AND scheduled_at<?)
SCAN (subquery-47)
UNION ALL
CO-ROUTINE (subquery-49)
SEARCH j USING COVERING INDEX queuert_job_pending_idx (type_name=? AND priority=? AND scheduled_at<?)
SCAN (subquery-49)
UNION ALL
CO-ROUTINE (subquery-51)
SEARCH j USING COVERING INDEX queuert_job_pending_idx (type_name=? AND priority=? AND scheduled_at<?)
SCAN (subquery-51)
UNION ALL
CO-ROUTINE (subquery-53)
SEARCH j USING COVERING INDEX queuert_job_pending_idx (type_name=? AND priority=? AND scheduled_at<?)
SCAN (subquery-53)
UNION ALL
CO-ROUTINE (subquery-55)
SEARCH j USING COVERING INDEX queuert_job_pending_idx (type_name=? AND priority=? AND scheduled_at<?)
SCAN (subquery-55)
UNION ALL
CO-ROUTINE (subquery-57)
SEARCH j USING COVERING INDEX queuert_job_pending_idx (type_name=? AND priority=? AND scheduled_at<?)
SCAN (subquery-57)
UNION ALL
CO-ROUTINE (subquery-59)
SEARCH j USING COVERING INDEX queuert_job_pending_idx (type_name=? AND priority=? AND scheduled_at<?)
SCAN (subquery-59)
UNION ALL
CO-ROUTINE (subquery-61)
SEARCH j USING COVERING INDEX queuert_job_pending_idx (type_name=? AND priority=? AND scheduled_at<?)
SCAN (subquery-61)
UNION ALL
CO-ROUTINE (subquery-63)
SEARCH j USING COVERING INDEX queuert_job_pending_idx (type_name=? AND priority=? AND scheduled_at<?)
SCAN (subquery-63)
UNION ALL
CO-ROUTINE (subquery-65)
SEARCH j USING COVERING INDEX queuert_job_pending_idx (type_name=? AND priority=? AND scheduled_at<?)
SCAN (subquery-65)
UNION ALL
CO-ROUTINE (subquery-67)
SEARCH j USING COVERING INDEX queuert_job_pending_idx (type_name=? AND priority=? AND scheduled_at<?)
SCAN (subquery-67)
SCAN (subquery-68)
```

## countJobs/batch100

1. `dynamic`

```
SCAN CONSTANT ROW
SCALAR SUBQUERY 2
CO-ROUTINE (subquery-1)
SEARCH j USING INDEX queuert_job_idx (type_name=?)
SCAN (subquery-1)
SCALAR SUBQUERY 4
CO-ROUTINE (subquery-3)
SEARCH j USING COVERING INDEX queuert_job_pending_idx (type_name=?)
SCAN (subquery-3)
SCALAR SUBQUERY 6
CO-ROUTINE (subquery-5)
SEARCH j USING COVERING INDEX queuert_job_pending_idx (type_name=?)
SCAN (subquery-5)
SCALAR SUBQUERY 8
CO-ROUTINE (subquery-7)
SEARCH j USING COVERING INDEX queuert_job_pending_idx (type_name=?)
SCAN (subquery-7)
SCALAR SUBQUERY 10
CO-ROUTINE (subquery-9)
SEARCH j USING COVERING INDEX queuert_job_pending_idx (type_name=?)
SCAN (subquery-9)
SCALAR SUBQUERY 12
CO-ROUTINE (subquery-11)
SEARCH j USING COVERING INDEX queuert_job_pending_idx (type_name=?)
SCAN (subquery-11)
SCALAR SUBQUERY 14
CO-ROUTINE (subquery-13)
SEARCH j USING COVERING INDEX queuert_job_pending_idx (type_name=?)
SCAN (subquery-13)
SCALAR SUBQUERY 16
CO-ROUTINE (subquery-15)
SEARCH j USING COVERING INDEX queuert_job_pending_idx (type_name=?)
SCAN (subquery-15)
SCALAR SUBQUERY 18
CO-ROUTINE (subquery-17)
SEARCH j USING COVERING INDEX queuert_job_pending_idx (type_name=?)
SCAN (subquery-17)
SCALAR SUBQUERY 20
CO-ROUTINE (subquery-19)
SEARCH j USING COVERING INDEX queuert_job_pending_idx (type_name=?)
SCAN (subquery-19)
SCALAR SUBQUERY 22
CO-ROUTINE (subquery-21)
SEARCH j USING COVERING INDEX queuert_job_pending_idx (type_name=?)
SCAN (subquery-21)
SCALAR SUBQUERY 24
CO-ROUTINE (subquery-23)
SEARCH j USING COVERING INDEX queuert_job_pending_idx (type_name=?)
SCAN (subquery-23)
SCALAR SUBQUERY 26
CO-ROUTINE (subquery-25)
SEARCH j USING COVERING INDEX queuert_job_pending_idx (type_name=?)
SCAN (subquery-25)
SCALAR SUBQUERY 28
CO-ROUTINE (subquery-27)
SEARCH j USING COVERING INDEX queuert_job_pending_idx (type_name=?)
SCAN (subquery-27)
SCALAR SUBQUERY 30
CO-ROUTINE (subquery-29)
SEARCH j USING COVERING INDEX queuert_job_pending_idx (type_name=?)
SCAN (subquery-29)
SCALAR SUBQUERY 32
CO-ROUTINE (subquery-31)
SEARCH j USING COVERING INDEX queuert_job_pending_idx (type_name=?)
SCAN (subquery-31)
SCALAR SUBQUERY 34
CO-ROUTINE (subquery-33)
SEARCH j USING COVERING INDEX queuert_job_pending_idx (type_name=?)
SCAN (subquery-33)
SCALAR SUBQUERY 36
CO-ROUTINE (subquery-35)
SEARCH j USING COVERING INDEX queuert_job_pending_idx (type_name=?)
SCAN (subquery-35)
SCALAR SUBQUERY 38
CO-ROUTINE (subquery-37)
SEARCH j USING COVERING INDEX queuert_job_pending_idx (type_name=?)
SCAN (subquery-37)
SCALAR SUBQUERY 40
CO-ROUTINE (subquery-39)
SEARCH j USING COVERING INDEX queuert_job_pending_idx (type_name=?)
SCAN (subquery-39)
SCALAR SUBQUERY 42
CO-ROUTINE (subquery-41)
SEARCH j USING COVERING INDEX queuert_job_pending_idx (type_name=?)
SCAN (subquery-41)
SCALAR SUBQUERY 44
CO-ROUTINE (subquery-43)
SEARCH j USING COVERING INDEX queuert_job_pending_idx (type_name=?)
SCAN (subquery-43)
SCALAR SUBQUERY 46
CO-ROUTINE (subquery-45)
SEARCH j USING COVERING INDEX queuert_job_pending_idx (type_name=?)
SCAN (subquery-45)
SCALAR SUBQUERY 48
CO-ROUTINE (subquery-47)
SEARCH j USING COVERING INDEX queuert_job_pending_idx (type_name=?)
SCAN (subquery-47)
SCALAR SUBQUERY 50
CO-ROUTINE (subquery-49)
SEARCH j USING COVERING INDEX queuert_job_pending_idx (type_name=?)
SCAN (subquery-49)
SCALAR SUBQUERY 52
CO-ROUTINE (subquery-51)
SEARCH j USING COVERING INDEX queuert_job_pending_idx (type_name=?)
SCAN (subquery-51)
SCALAR SUBQUERY 54
CO-ROUTINE (subquery-53)
SEARCH j USING COVERING INDEX queuert_job_pending_idx (type_name=?)
SCAN (subquery-53)
SCALAR SUBQUERY 56
CO-ROUTINE (subquery-55)
SEARCH j USING COVERING INDEX queuert_job_pending_idx (type_name=?)
SCAN (subquery-55)
SCALAR SUBQUERY 58
CO-ROUTINE (subquery-57)
SEARCH j USING COVERING INDEX queuert_job_pending_idx (type_name=?)
SCAN (subquery-57)
SCALAR SUBQUERY 60
CO-ROUTINE (subquery-59)
SEARCH j USING COVERING INDEX queuert_job_pending_idx (type_name=?)
SCAN (subquery-59)
SCALAR SUBQUERY 62
CO-ROUTINE (subquery-61)
SEARCH j USING COVERING INDEX queuert_job_pending_idx (type_name=?)
SCAN (subquery-61)
SCALAR SUBQUERY 64
CO-ROUTINE (subquery-63)
SEARCH j USING COVERING INDEX queuert_job_pending_idx (type_name=?)
SCAN (subquery-63)
SCALAR SUBQUERY 66
CO-ROUTINE (subquery-65)
SEARCH j USING COVERING INDEX queuert_job_pending_idx (type_name=?)
SCAN (subquery-65)
SCALAR SUBQUERY 68
CO-ROUTINE (subquery-67)
SEARCH j USING COVERING INDEX queuert_job_pending_idx (type_name=?)
SCAN (subquery-67)
SCALAR SUBQUERY 70
CO-ROUTINE (subquery-69)
SEARCH j USING COVERING INDEX queuert_job_pending_idx (type_name=?)
SCAN (subquery-69)
SCALAR SUBQUERY 72
CO-ROUTINE (subquery-71)
SEARCH j USING COVERING INDEX queuert_job_pending_idx (type_name=?)
SCAN (subquery-71)
SCALAR SUBQUERY 74
CO-ROUTINE (subquery-73)
SEARCH j USING COVERING INDEX queuert_job_pending_idx (type_name=?)
SCAN (subquery-73)
SCALAR SUBQUERY 76
CO-ROUTINE (subquery-75)
SEARCH j USING COVERING INDEX queuert_job_pending_idx (type_name=?)
SCAN (subquery-75)
SCALAR SUBQUERY 78
CO-ROUTINE (subquery-77)
SEARCH j USING COVERING INDEX queuert_job_pending_idx (type_name=?)
SCAN (subquery-77)
SCALAR SUBQUERY 80
CO-ROUTINE (subquery-79)
SEARCH j USING COVERING INDEX queuert_job_pending_idx (type_name=?)
SCAN (subquery-79)
SCALAR SUBQUERY 82
CO-ROUTINE (subquery-81)
SEARCH j USING COVERING INDEX queuert_job_pending_idx (type_name=?)
SCAN (subquery-81)
SCALAR SUBQUERY 84
CO-ROUTINE (subquery-83)
SEARCH j USING COVERING INDEX queuert_job_pending_idx (type_name=?)
SCAN (subquery-83)
SCALAR SUBQUERY 86
CO-ROUTINE (subquery-85)
SEARCH j USING COVERING INDEX queuert_job_pending_idx (type_name=?)
SCAN (subquery-85)
SCALAR SUBQUERY 88
CO-ROUTINE (subquery-87)
SEARCH j USING COVERING INDEX queuert_job_pending_idx (type_name=?)
SCAN (subquery-87)
SCALAR SUBQUERY 90
CO-ROUTINE (subquery-89)
SEARCH j USING COVERING INDEX queuert_job_pending_idx (type_name=?)
SCAN (subquery-89)
SCALAR SUBQUERY 92
CO-ROUTINE (subquery-91)
SEARCH j USING COVERING INDEX queuert_job_pending_idx (type_name=?)
SCAN (subquery-91)
SCALAR SUBQUERY 94
CO-ROUTINE (subquery-93)
SEARCH j USING COVERING INDEX queuert_job_pending_idx (type_name=?)
SCAN (subquery-93)
SCALAR SUBQUERY 96
CO-ROUTINE (subquery-95)
SEARCH j USING COVERING INDEX queuert_job_pending_idx (type_name=?)
SCAN (subquery-95)
SCALAR SUBQUERY 98
CO-ROUTINE (subquery-97)
SEARCH j USING COVERING INDEX queuert_job_pending_idx (type_name=?)
SCAN (subquery-97)
SCALAR SUBQUERY 100
CO-ROUTINE (subquery-99)
SEARCH j USING COVERING INDEX queuert_job_pending_idx (type_name=?)
SCAN (subquery-99)
SCALAR SUBQUERY 102
CO-ROUTINE (subquery-101)
SEARCH j USING COVERING INDEX queuert_job_pending_idx (type_name=?)
SCAN (subquery-101)
SCALAR SUBQUERY 104
CO-ROUTINE (subquery-103)
SEARCH j USING COVERING INDEX queuert_job_pending_idx (type_name=?)
SCAN (subquery-103)
SCALAR SUBQUERY 106
CO-ROUTINE (subquery-105)
SEARCH j USING COVERING INDEX queuert_job_pending_idx (type_name=?)
SCAN (subquery-105)
SCALAR SUBQUERY 108
CO-ROUTINE (subquery-107)
SEARCH j USING COVERING INDEX queuert_job_pending_idx (type_name=?)
SCAN (subquery-107)
SCALAR SUBQUERY 110
CO-ROUTINE (subquery-109)
SEARCH j USING COVERING INDEX queuert_job_pending_idx (type_name=?)
SCAN (subquery-109)
SCALAR SUBQUERY 112
CO-ROUTINE (subquery-111)
SEARCH j USING COVERING INDEX queuert_job_pending_idx (type_name=?)
SCAN (subquery-111)
SCALAR SUBQUERY 114
CO-ROUTINE (subquery-113)
SEARCH j USING COVERING INDEX queuert_job_pending_idx (type_name=?)
SCAN (subquery-113)
SCALAR SUBQUERY 116
CO-ROUTINE (subquery-115)
SEARCH j USING COVERING INDEX queuert_job_pending_idx (type_name=?)
SCAN (subquery-115)
SCALAR SUBQUERY 118
CO-ROUTINE (subquery-117)
SEARCH j USING COVERING INDEX queuert_job_pending_idx (type_name=?)
SCAN (subquery-117)
SCALAR SUBQUERY 120
CO-ROUTINE (subquery-119)
SEARCH j USING COVERING INDEX queuert_job_pending_idx (type_name=?)
SCAN (subquery-119)
SCALAR SUBQUERY 122
CO-ROUTINE (subquery-121)
SEARCH j USING COVERING INDEX queuert_job_pending_idx (type_name=?)
SCAN (subquery-121)
SCALAR SUBQUERY 124
CO-ROUTINE (subquery-123)
SEARCH j USING COVERING INDEX queuert_job_pending_idx (type_name=?)
SCAN (subquery-123)
SCALAR SUBQUERY 126
CO-ROUTINE (subquery-125)
SEARCH j USING COVERING INDEX queuert_job_pending_idx (type_name=?)
SCAN (subquery-125)
SCALAR SUBQUERY 128
CO-ROUTINE (subquery-127)
SEARCH j USING COVERING INDEX queuert_job_pending_idx (type_name=?)
SCAN (subquery-127)
SCALAR SUBQUERY 130
CO-ROUTINE (subquery-129)
SEARCH j USING COVERING INDEX queuert_job_pending_idx (type_name=?)
SCAN (subquery-129)
SCALAR SUBQUERY 132
CO-ROUTINE (subquery-131)
SEARCH j USING COVERING INDEX queuert_job_pending_idx (type_name=?)
SCAN (subquery-131)
SCALAR SUBQUERY 134
CO-ROUTINE (subquery-133)
SEARCH j USING COVERING INDEX queuert_job_pending_idx (type_name=?)
SCAN (subquery-133)
SCALAR SUBQUERY 136
CO-ROUTINE (subquery-135)
SEARCH j USING COVERING INDEX queuert_job_pending_idx (type_name=?)
SCAN (subquery-135)
SCALAR SUBQUERY 138
CO-ROUTINE (subquery-137)
SEARCH j USING COVERING INDEX queuert_job_pending_idx (type_name=?)
SCAN (subquery-137)
SCALAR SUBQUERY 140
CO-ROUTINE (subquery-139)
SEARCH j USING COVERING INDEX queuert_job_pending_idx (type_name=?)
SCAN (subquery-139)
SCALAR SUBQUERY 142
CO-ROUTINE (subquery-141)
SEARCH j USING COVERING INDEX queuert_job_pending_idx (type_name=?)
SCAN (subquery-141)
SCALAR SUBQUERY 144
CO-ROUTINE (subquery-143)
SEARCH j USING COVERING INDEX queuert_job_pending_idx (type_name=?)
SCAN (subquery-143)
SCALAR SUBQUERY 146
CO-ROUTINE (subquery-145)
SEARCH j USING COVERING INDEX queuert_job_pending_idx (type_name=?)
SCAN (subquery-145)
SCALAR SUBQUERY 148
CO-ROUTINE (subquery-147)
SEARCH j USING COVERING INDEX queuert_job_pending_idx (type_name=?)
SCAN (subquery-147)
SCALAR SUBQUERY 150
CO-ROUTINE (subquery-149)
SEARCH j USING COVERING INDEX queuert_job_pending_idx (type_name=?)
SCAN (subquery-149)
SCALAR SUBQUERY 152
CO-ROUTINE (subquery-151)
SEARCH j USING COVERING INDEX queuert_job_pending_idx (type_name=?)
SCAN (subquery-151)
SCALAR SUBQUERY 154
CO-ROUTINE (subquery-153)
SEARCH j USING COVERING INDEX queuert_job_pending_idx (type_name=?)
SCAN (subquery-153)
SCALAR SUBQUERY 156
CO-ROUTINE (subquery-155)
SEARCH j USING COVERING INDEX queuert_job_pending_idx (type_name=?)
SCAN (subquery-155)
SCALAR SUBQUERY 158
CO-ROUTINE (subquery-157)
SEARCH j USING COVERING INDEX queuert_job_pending_idx (type_name=?)
SCAN (subquery-157)
SCALAR SUBQUERY 160
CO-ROUTINE (subquery-159)
SEARCH j USING COVERING INDEX queuert_job_pending_idx (type_name=?)
SCAN (subquery-159)
SCALAR SUBQUERY 162
CO-ROUTINE (subquery-161)
SEARCH j USING COVERING INDEX queuert_job_pending_idx (type_name=?)
SCAN (subquery-161)
SCALAR SUBQUERY 164
CO-ROUTINE (subquery-163)
SEARCH j USING COVERING INDEX queuert_job_pending_idx (type_name=?)
SCAN (subquery-163)
SCALAR SUBQUERY 166
CO-ROUTINE (subquery-165)
SEARCH j USING COVERING INDEX queuert_job_pending_idx (type_name=?)
SCAN (subquery-165)
SCALAR SUBQUERY 168
CO-ROUTINE (subquery-167)
SEARCH j USING COVERING INDEX queuert_job_pending_idx (type_name=?)
SCAN (subquery-167)
SCALAR SUBQUERY 170
CO-ROUTINE (subquery-169)
SEARCH j USING COVERING INDEX queuert_job_pending_idx (type_name=?)
SCAN (subquery-169)
SCALAR SUBQUERY 172
CO-ROUTINE (subquery-171)
SEARCH j USING COVERING INDEX queuert_job_pending_idx (type_name=?)
SCAN (subquery-171)
SCALAR SUBQUERY 174
CO-ROUTINE (subquery-173)
SEARCH j USING COVERING INDEX queuert_job_pending_idx (type_name=?)
SCAN (subquery-173)
SCALAR SUBQUERY 176
CO-ROUTINE (subquery-175)
SEARCH j USING COVERING INDEX queuert_job_pending_idx (type_name=?)
SCAN (subquery-175)
SCALAR SUBQUERY 178
CO-ROUTINE (subquery-177)
SEARCH j USING COVERING INDEX queuert_job_pending_idx (type_name=?)
SCAN (subquery-177)
SCALAR SUBQUERY 180
CO-ROUTINE (subquery-179)
SEARCH j USING COVERING INDEX queuert_job_pending_idx (type_name=?)
SCAN (subquery-179)
SCALAR SUBQUERY 182
CO-ROUTINE (subquery-181)
SEARCH j USING COVERING INDEX queuert_job_pending_idx (type_name=?)
SCAN (subquery-181)
SCALAR SUBQUERY 184
CO-ROUTINE (subquery-183)
SEARCH j USING COVERING INDEX queuert_job_pending_idx (type_name=?)
SCAN (subquery-183)
SCALAR SUBQUERY 186
CO-ROUTINE (subquery-185)
SEARCH j USING COVERING INDEX queuert_job_pending_idx (type_name=?)
SCAN (subquery-185)
SCALAR SUBQUERY 188
CO-ROUTINE (subquery-187)
SEARCH j USING COVERING INDEX queuert_job_pending_idx (type_name=?)
SCAN (subquery-187)
SCALAR SUBQUERY 190
CO-ROUTINE (subquery-189)
SEARCH j USING COVERING INDEX queuert_job_pending_idx (type_name=?)
SCAN (subquery-189)
SCALAR SUBQUERY 192
CO-ROUTINE (subquery-191)
SEARCH j USING COVERING INDEX queuert_job_pending_idx (type_name=?)
SCAN (subquery-191)
SCALAR SUBQUERY 194
CO-ROUTINE (subquery-193)
SEARCH j USING COVERING INDEX queuert_job_pending_idx (type_name=?)
SCAN (subquery-193)
SCALAR SUBQUERY 196
CO-ROUTINE (subquery-195)
SEARCH j USING COVERING INDEX queuert_job_pending_idx (type_name=?)
SCAN (subquery-195)
SCALAR SUBQUERY 198
CO-ROUTINE (subquery-197)
SEARCH j USING COVERING INDEX queuert_job_pending_idx (type_name=?)
SCAN (subquery-197)
SCALAR SUBQUERY 200
CO-ROUTINE (subquery-199)
SEARCH j USING COVERING INDEX queuert_job_pending_idx (type_name=?)
SCAN (subquery-199)
```

## countJobs/failingBatch100

1. `dynamic`

```
SCAN CONSTANT ROW
SCALAR SUBQUERY 2
CO-ROUTINE (subquery-1)
SEARCH j USING INDEX queuert_job_failing_idx (type_name=?)
SCAN (subquery-1)
SCALAR SUBQUERY 4
CO-ROUTINE (subquery-3)
SEARCH j USING INDEX queuert_job_failing_idx (type_name=?)
SCAN (subquery-3)
SCALAR SUBQUERY 6
CO-ROUTINE (subquery-5)
SEARCH j USING INDEX queuert_job_failing_idx (type_name=?)
SCAN (subquery-5)
SCALAR SUBQUERY 8
CO-ROUTINE (subquery-7)
SEARCH j USING INDEX queuert_job_failing_idx (type_name=?)
SCAN (subquery-7)
SCALAR SUBQUERY 10
CO-ROUTINE (subquery-9)
SEARCH j USING INDEX queuert_job_failing_idx (type_name=?)
SCAN (subquery-9)
SCALAR SUBQUERY 12
CO-ROUTINE (subquery-11)
SEARCH j USING INDEX queuert_job_failing_idx (type_name=?)
SCAN (subquery-11)
SCALAR SUBQUERY 14
CO-ROUTINE (subquery-13)
SEARCH j USING INDEX queuert_job_failing_idx (type_name=?)
SCAN (subquery-13)
SCALAR SUBQUERY 16
CO-ROUTINE (subquery-15)
SEARCH j USING INDEX queuert_job_failing_idx (type_name=?)
SCAN (subquery-15)
SCALAR SUBQUERY 18
CO-ROUTINE (subquery-17)
SEARCH j USING INDEX queuert_job_failing_idx (type_name=?)
SCAN (subquery-17)
SCALAR SUBQUERY 20
CO-ROUTINE (subquery-19)
SEARCH j USING INDEX queuert_job_failing_idx (type_name=?)
SCAN (subquery-19)
SCALAR SUBQUERY 22
CO-ROUTINE (subquery-21)
SEARCH j USING INDEX queuert_job_failing_idx (type_name=?)
SCAN (subquery-21)
SCALAR SUBQUERY 24
CO-ROUTINE (subquery-23)
SEARCH j USING INDEX queuert_job_failing_idx (type_name=?)
SCAN (subquery-23)
SCALAR SUBQUERY 26
CO-ROUTINE (subquery-25)
SEARCH j USING INDEX queuert_job_failing_idx (type_name=?)
SCAN (subquery-25)
SCALAR SUBQUERY 28
CO-ROUTINE (subquery-27)
SEARCH j USING INDEX queuert_job_failing_idx (type_name=?)
SCAN (subquery-27)
SCALAR SUBQUERY 30
CO-ROUTINE (subquery-29)
SEARCH j USING INDEX queuert_job_failing_idx (type_name=?)
SCAN (subquery-29)
SCALAR SUBQUERY 32
CO-ROUTINE (subquery-31)
SEARCH j USING INDEX queuert_job_failing_idx (type_name=?)
SCAN (subquery-31)
SCALAR SUBQUERY 34
CO-ROUTINE (subquery-33)
SEARCH j USING INDEX queuert_job_failing_idx (type_name=?)
SCAN (subquery-33)
SCALAR SUBQUERY 36
CO-ROUTINE (subquery-35)
SEARCH j USING INDEX queuert_job_failing_idx (type_name=?)
SCAN (subquery-35)
SCALAR SUBQUERY 38
CO-ROUTINE (subquery-37)
SEARCH j USING INDEX queuert_job_failing_idx (type_name=?)
SCAN (subquery-37)
SCALAR SUBQUERY 40
CO-ROUTINE (subquery-39)
SEARCH j USING INDEX queuert_job_failing_idx (type_name=?)
SCAN (subquery-39)
SCALAR SUBQUERY 42
CO-ROUTINE (subquery-41)
SEARCH j USING INDEX queuert_job_failing_idx (type_name=?)
SCAN (subquery-41)
SCALAR SUBQUERY 44
CO-ROUTINE (subquery-43)
SEARCH j USING INDEX queuert_job_failing_idx (type_name=?)
SCAN (subquery-43)
SCALAR SUBQUERY 46
CO-ROUTINE (subquery-45)
SEARCH j USING INDEX queuert_job_failing_idx (type_name=?)
SCAN (subquery-45)
SCALAR SUBQUERY 48
CO-ROUTINE (subquery-47)
SEARCH j USING INDEX queuert_job_failing_idx (type_name=?)
SCAN (subquery-47)
SCALAR SUBQUERY 50
CO-ROUTINE (subquery-49)
SEARCH j USING INDEX queuert_job_failing_idx (type_name=?)
SCAN (subquery-49)
SCALAR SUBQUERY 52
CO-ROUTINE (subquery-51)
SEARCH j USING INDEX queuert_job_failing_idx (type_name=?)
SCAN (subquery-51)
SCALAR SUBQUERY 54
CO-ROUTINE (subquery-53)
SEARCH j USING INDEX queuert_job_failing_idx (type_name=?)
SCAN (subquery-53)
SCALAR SUBQUERY 56
CO-ROUTINE (subquery-55)
SEARCH j USING INDEX queuert_job_failing_idx (type_name=?)
SCAN (subquery-55)
SCALAR SUBQUERY 58
CO-ROUTINE (subquery-57)
SEARCH j USING INDEX queuert_job_failing_idx (type_name=?)
SCAN (subquery-57)
SCALAR SUBQUERY 60
CO-ROUTINE (subquery-59)
SEARCH j USING INDEX queuert_job_failing_idx (type_name=?)
SCAN (subquery-59)
SCALAR SUBQUERY 62
CO-ROUTINE (subquery-61)
SEARCH j USING INDEX queuert_job_failing_idx (type_name=?)
SCAN (subquery-61)
SCALAR SUBQUERY 64
CO-ROUTINE (subquery-63)
SEARCH j USING INDEX queuert_job_failing_idx (type_name=?)
SCAN (subquery-63)
SCALAR SUBQUERY 66
CO-ROUTINE (subquery-65)
SEARCH j USING INDEX queuert_job_failing_idx (type_name=?)
SCAN (subquery-65)
SCALAR SUBQUERY 68
CO-ROUTINE (subquery-67)
SEARCH j USING INDEX queuert_job_failing_idx (type_name=?)
SCAN (subquery-67)
SCALAR SUBQUERY 70
CO-ROUTINE (subquery-69)
SEARCH j USING INDEX queuert_job_failing_idx (type_name=?)
SCAN (subquery-69)
SCALAR SUBQUERY 72
CO-ROUTINE (subquery-71)
SEARCH j USING INDEX queuert_job_failing_idx (type_name=?)
SCAN (subquery-71)
SCALAR SUBQUERY 74
CO-ROUTINE (subquery-73)
SEARCH j USING INDEX queuert_job_failing_idx (type_name=?)
SCAN (subquery-73)
SCALAR SUBQUERY 76
CO-ROUTINE (subquery-75)
SEARCH j USING INDEX queuert_job_failing_idx (type_name=?)
SCAN (subquery-75)
SCALAR SUBQUERY 78
CO-ROUTINE (subquery-77)
SEARCH j USING INDEX queuert_job_failing_idx (type_name=?)
SCAN (subquery-77)
SCALAR SUBQUERY 80
CO-ROUTINE (subquery-79)
SEARCH j USING INDEX queuert_job_failing_idx (type_name=?)
SCAN (subquery-79)
SCALAR SUBQUERY 82
CO-ROUTINE (subquery-81)
SEARCH j USING INDEX queuert_job_failing_idx (type_name=?)
SCAN (subquery-81)
SCALAR SUBQUERY 84
CO-ROUTINE (subquery-83)
SEARCH j USING INDEX queuert_job_failing_idx (type_name=?)
SCAN (subquery-83)
SCALAR SUBQUERY 86
CO-ROUTINE (subquery-85)
SEARCH j USING INDEX queuert_job_failing_idx (type_name=?)
SCAN (subquery-85)
SCALAR SUBQUERY 88
CO-ROUTINE (subquery-87)
SEARCH j USING INDEX queuert_job_failing_idx (type_name=?)
SCAN (subquery-87)
SCALAR SUBQUERY 90
CO-ROUTINE (subquery-89)
SEARCH j USING INDEX queuert_job_failing_idx (type_name=?)
SCAN (subquery-89)
SCALAR SUBQUERY 92
CO-ROUTINE (subquery-91)
SEARCH j USING INDEX queuert_job_failing_idx (type_name=?)
SCAN (subquery-91)
SCALAR SUBQUERY 94
CO-ROUTINE (subquery-93)
SEARCH j USING INDEX queuert_job_failing_idx (type_name=?)
SCAN (subquery-93)
SCALAR SUBQUERY 96
CO-ROUTINE (subquery-95)
SEARCH j USING INDEX queuert_job_failing_idx (type_name=?)
SCAN (subquery-95)
SCALAR SUBQUERY 98
CO-ROUTINE (subquery-97)
SEARCH j USING INDEX queuert_job_failing_idx (type_name=?)
SCAN (subquery-97)
SCALAR SUBQUERY 100
CO-ROUTINE (subquery-99)
SEARCH j USING INDEX queuert_job_failing_idx (type_name=?)
SCAN (subquery-99)
SCALAR SUBQUERY 102
CO-ROUTINE (subquery-101)
SEARCH j USING INDEX queuert_job_failing_idx (type_name=?)
SCAN (subquery-101)
SCALAR SUBQUERY 104
CO-ROUTINE (subquery-103)
SEARCH j USING INDEX queuert_job_failing_idx (type_name=?)
SCAN (subquery-103)
SCALAR SUBQUERY 106
CO-ROUTINE (subquery-105)
SEARCH j USING INDEX queuert_job_failing_idx (type_name=?)
SCAN (subquery-105)
SCALAR SUBQUERY 108
CO-ROUTINE (subquery-107)
SEARCH j USING INDEX queuert_job_failing_idx (type_name=?)
SCAN (subquery-107)
SCALAR SUBQUERY 110
CO-ROUTINE (subquery-109)
SEARCH j USING INDEX queuert_job_failing_idx (type_name=?)
SCAN (subquery-109)
SCALAR SUBQUERY 112
CO-ROUTINE (subquery-111)
SEARCH j USING INDEX queuert_job_failing_idx (type_name=?)
SCAN (subquery-111)
SCALAR SUBQUERY 114
CO-ROUTINE (subquery-113)
SEARCH j USING INDEX queuert_job_failing_idx (type_name=?)
SCAN (subquery-113)
SCALAR SUBQUERY 116
CO-ROUTINE (subquery-115)
SEARCH j USING INDEX queuert_job_failing_idx (type_name=?)
SCAN (subquery-115)
SCALAR SUBQUERY 118
CO-ROUTINE (subquery-117)
SEARCH j USING INDEX queuert_job_failing_idx (type_name=?)
SCAN (subquery-117)
SCALAR SUBQUERY 120
CO-ROUTINE (subquery-119)
SEARCH j USING INDEX queuert_job_failing_idx (type_name=?)
SCAN (subquery-119)
SCALAR SUBQUERY 122
CO-ROUTINE (subquery-121)
SEARCH j USING INDEX queuert_job_failing_idx (type_name=?)
SCAN (subquery-121)
SCALAR SUBQUERY 124
CO-ROUTINE (subquery-123)
SEARCH j USING INDEX queuert_job_failing_idx (type_name=?)
SCAN (subquery-123)
SCALAR SUBQUERY 126
CO-ROUTINE (subquery-125)
SEARCH j USING INDEX queuert_job_failing_idx (type_name=?)
SCAN (subquery-125)
SCALAR SUBQUERY 128
CO-ROUTINE (subquery-127)
SEARCH j USING INDEX queuert_job_failing_idx (type_name=?)
SCAN (subquery-127)
SCALAR SUBQUERY 130
CO-ROUTINE (subquery-129)
SEARCH j USING INDEX queuert_job_failing_idx (type_name=?)
SCAN (subquery-129)
SCALAR SUBQUERY 132
CO-ROUTINE (subquery-131)
SEARCH j USING INDEX queuert_job_failing_idx (type_name=?)
SCAN (subquery-131)
SCALAR SUBQUERY 134
CO-ROUTINE (subquery-133)
SEARCH j USING INDEX queuert_job_failing_idx (type_name=?)
SCAN (subquery-133)
SCALAR SUBQUERY 136
CO-ROUTINE (subquery-135)
SEARCH j USING INDEX queuert_job_failing_idx (type_name=?)
SCAN (subquery-135)
SCALAR SUBQUERY 138
CO-ROUTINE (subquery-137)
SEARCH j USING INDEX queuert_job_failing_idx (type_name=?)
SCAN (subquery-137)
SCALAR SUBQUERY 140
CO-ROUTINE (subquery-139)
SEARCH j USING INDEX queuert_job_failing_idx (type_name=?)
SCAN (subquery-139)
SCALAR SUBQUERY 142
CO-ROUTINE (subquery-141)
SEARCH j USING INDEX queuert_job_failing_idx (type_name=?)
SCAN (subquery-141)
SCALAR SUBQUERY 144
CO-ROUTINE (subquery-143)
SEARCH j USING INDEX queuert_job_failing_idx (type_name=?)
SCAN (subquery-143)
SCALAR SUBQUERY 146
CO-ROUTINE (subquery-145)
SEARCH j USING INDEX queuert_job_failing_idx (type_name=?)
SCAN (subquery-145)
SCALAR SUBQUERY 148
CO-ROUTINE (subquery-147)
SEARCH j USING INDEX queuert_job_failing_idx (type_name=?)
SCAN (subquery-147)
SCALAR SUBQUERY 150
CO-ROUTINE (subquery-149)
SEARCH j USING INDEX queuert_job_failing_idx (type_name=?)
SCAN (subquery-149)
SCALAR SUBQUERY 152
CO-ROUTINE (subquery-151)
SEARCH j USING INDEX queuert_job_failing_idx (type_name=?)
SCAN (subquery-151)
SCALAR SUBQUERY 154
CO-ROUTINE (subquery-153)
SEARCH j USING INDEX queuert_job_failing_idx (type_name=?)
SCAN (subquery-153)
SCALAR SUBQUERY 156
CO-ROUTINE (subquery-155)
SEARCH j USING INDEX queuert_job_failing_idx (type_name=?)
SCAN (subquery-155)
SCALAR SUBQUERY 158
CO-ROUTINE (subquery-157)
SEARCH j USING INDEX queuert_job_failing_idx (type_name=?)
SCAN (subquery-157)
SCALAR SUBQUERY 160
CO-ROUTINE (subquery-159)
SEARCH j USING INDEX queuert_job_failing_idx (type_name=?)
SCAN (subquery-159)
SCALAR SUBQUERY 162
CO-ROUTINE (subquery-161)
SEARCH j USING INDEX queuert_job_failing_idx (type_name=?)
SCAN (subquery-161)
SCALAR SUBQUERY 164
CO-ROUTINE (subquery-163)
SEARCH j USING INDEX queuert_job_failing_idx (type_name=?)
SCAN (subquery-163)
SCALAR SUBQUERY 166
CO-ROUTINE (subquery-165)
SEARCH j USING INDEX queuert_job_failing_idx (type_name=?)
SCAN (subquery-165)
SCALAR SUBQUERY 168
CO-ROUTINE (subquery-167)
SEARCH j USING INDEX queuert_job_failing_idx (type_name=?)
SCAN (subquery-167)
SCALAR SUBQUERY 170
CO-ROUTINE (subquery-169)
SEARCH j USING INDEX queuert_job_failing_idx (type_name=?)
SCAN (subquery-169)
SCALAR SUBQUERY 172
CO-ROUTINE (subquery-171)
SEARCH j USING INDEX queuert_job_failing_idx (type_name=?)
SCAN (subquery-171)
SCALAR SUBQUERY 174
CO-ROUTINE (subquery-173)
SEARCH j USING INDEX queuert_job_failing_idx (type_name=?)
SCAN (subquery-173)
SCALAR SUBQUERY 176
CO-ROUTINE (subquery-175)
SEARCH j USING INDEX queuert_job_failing_idx (type_name=?)
SCAN (subquery-175)
SCALAR SUBQUERY 178
CO-ROUTINE (subquery-177)
SEARCH j USING INDEX queuert_job_failing_idx (type_name=?)
SCAN (subquery-177)
SCALAR SUBQUERY 180
CO-ROUTINE (subquery-179)
SEARCH j USING INDEX queuert_job_failing_idx (type_name=?)
SCAN (subquery-179)
SCALAR SUBQUERY 182
CO-ROUTINE (subquery-181)
SEARCH j USING INDEX queuert_job_failing_idx (type_name=?)
SCAN (subquery-181)
SCALAR SUBQUERY 184
CO-ROUTINE (subquery-183)
SEARCH j USING INDEX queuert_job_failing_idx (type_name=?)
SCAN (subquery-183)
SCALAR SUBQUERY 186
CO-ROUTINE (subquery-185)
SEARCH j USING INDEX queuert_job_failing_idx (type_name=?)
SCAN (subquery-185)
SCALAR SUBQUERY 188
CO-ROUTINE (subquery-187)
SEARCH j USING INDEX queuert_job_failing_idx (type_name=?)
SCAN (subquery-187)
SCALAR SUBQUERY 190
CO-ROUTINE (subquery-189)
SEARCH j USING INDEX queuert_job_failing_idx (type_name=?)
SCAN (subquery-189)
SCALAR SUBQUERY 192
CO-ROUTINE (subquery-191)
SEARCH j USING INDEX queuert_job_failing_idx (type_name=?)
SCAN (subquery-191)
SCALAR SUBQUERY 194
CO-ROUTINE (subquery-193)
SEARCH j USING INDEX queuert_job_failing_idx (type_name=?)
SCAN (subquery-193)
SCALAR SUBQUERY 196
CO-ROUTINE (subquery-195)
SEARCH j USING INDEX queuert_job_failing_idx (type_name=?)
SCAN (subquery-195)
SCALAR SUBQUERY 198
CO-ROUTINE (subquery-197)
SEARCH j USING INDEX queuert_job_failing_idx (type_name=?)
SCAN (subquery-197)
SCALAR SUBQUERY 200
CO-ROUTINE (subquery-199)
SEARCH j USING INDEX queuert_job_failing_idx (type_name=?)
SCAN (subquery-199)
```

## countWorkers/default

1. `dynamic`

```
SCAN CONSTANT ROW
SCALAR SUBQUERY 2
CO-ROUTINE (subquery-1)
SCAN w
SCAN (subquery-1)
SCALAR SUBQUERY 4
CO-ROUTINE (subquery-3)
SCAN w
SCAN (subquery-3)
```

## countWorkers/typeName

1. `dynamic`

```
SCAN CONSTANT ROW
SCALAR SUBQUERY 3
CO-ROUTINE (subquery-2)
SCAN w
SCAN json_each EXISTS VIRTUAL TABLE INDEX 1:
SCAN (subquery-2)
SCALAR SUBQUERY 6
CO-ROUTINE (subquery-5)
SCAN w
SCAN json_each EXISTS VIRTUAL TABLE INDEX 1:
SCAN (subquery-5)
SCALAR SUBQUERY 9
CO-ROUTINE (subquery-8)
SCAN w
SCAN json_each EXISTS VIRTUAL TABLE INDEX 1:
SCAN (subquery-8)
SCALAR SUBQUERY 12
CO-ROUTINE (subquery-11)
SCAN w
SCAN json_each EXISTS VIRTUAL TABLE INDEX 1:
SCAN (subquery-11)
SCALAR SUBQUERY 15
CO-ROUTINE (subquery-14)
SCAN w
SCAN json_each EXISTS VIRTUAL TABLE INDEX 1:
SCAN (subquery-14)
SCALAR SUBQUERY 18
CO-ROUTINE (subquery-17)
SCAN w
SCAN json_each EXISTS VIRTUAL TABLE INDEX 1:
SCAN (subquery-17)
```

## countWorkers/batch100

1. `dynamic`

```
SCAN CONSTANT ROW
SCALAR SUBQUERY 3
CO-ROUTINE (subquery-2)
SCAN w
SCAN json_each EXISTS VIRTUAL TABLE INDEX 1:
SCAN (subquery-2)
SCALAR SUBQUERY 6
CO-ROUTINE (subquery-5)
SCAN w
SCAN json_each EXISTS VIRTUAL TABLE INDEX 1:
SCAN (subquery-5)
SCALAR SUBQUERY 9
CO-ROUTINE (subquery-8)
SCAN w
SCAN json_each EXISTS VIRTUAL TABLE INDEX 1:
SCAN (subquery-8)
SCALAR SUBQUERY 12
CO-ROUTINE (subquery-11)
SCAN w
SCAN json_each EXISTS VIRTUAL TABLE INDEX 1:
SCAN (subquery-11)
SCALAR SUBQUERY 15
CO-ROUTINE (subquery-14)
SCAN w
SCAN json_each EXISTS VIRTUAL TABLE INDEX 1:
SCAN (subquery-14)
SCALAR SUBQUERY 18
CO-ROUTINE (subquery-17)
SCAN w
SCAN json_each EXISTS VIRTUAL TABLE INDEX 1:
SCAN (subquery-17)
SCALAR SUBQUERY 21
CO-ROUTINE (subquery-20)
SCAN w
SCAN json_each EXISTS VIRTUAL TABLE INDEX 1:
SCAN (subquery-20)
SCALAR SUBQUERY 24
CO-ROUTINE (subquery-23)
SCAN w
SCAN json_each EXISTS VIRTUAL TABLE INDEX 1:
SCAN (subquery-23)
SCALAR SUBQUERY 27
CO-ROUTINE (subquery-26)
SCAN w
SCAN json_each EXISTS VIRTUAL TABLE INDEX 1:
SCAN (subquery-26)
SCALAR SUBQUERY 30
CO-ROUTINE (subquery-29)
SCAN w
SCAN json_each EXISTS VIRTUAL TABLE INDEX 1:
SCAN (subquery-29)
SCALAR SUBQUERY 33
CO-ROUTINE (subquery-32)
SCAN w
SCAN json_each EXISTS VIRTUAL TABLE INDEX 1:
SCAN (subquery-32)
SCALAR SUBQUERY 36
CO-ROUTINE (subquery-35)
SCAN w
SCAN json_each EXISTS VIRTUAL TABLE INDEX 1:
SCAN (subquery-35)
SCALAR SUBQUERY 39
CO-ROUTINE (subquery-38)
SCAN w
SCAN json_each EXISTS VIRTUAL TABLE INDEX 1:
SCAN (subquery-38)
SCALAR SUBQUERY 42
CO-ROUTINE (subquery-41)
SCAN w
SCAN json_each EXISTS VIRTUAL TABLE INDEX 1:
SCAN (subquery-41)
SCALAR SUBQUERY 45
CO-ROUTINE (subquery-44)
SCAN w
SCAN json_each EXISTS VIRTUAL TABLE INDEX 1:
SCAN (subquery-44)
SCALAR SUBQUERY 48
CO-ROUTINE (subquery-47)
SCAN w
SCAN json_each EXISTS VIRTUAL TABLE INDEX 1:
SCAN (subquery-47)
SCALAR SUBQUERY 51
CO-ROUTINE (subquery-50)
SCAN w
SCAN json_each EXISTS VIRTUAL TABLE INDEX 1:
SCAN (subquery-50)
SCALAR SUBQUERY 54
CO-ROUTINE (subquery-53)
SCAN w
SCAN json_each EXISTS VIRTUAL TABLE INDEX 1:
SCAN (subquery-53)
SCALAR SUBQUERY 57
CO-ROUTINE (subquery-56)
SCAN w
SCAN json_each EXISTS VIRTUAL TABLE INDEX 1:
SCAN (subquery-56)
SCALAR SUBQUERY 60
CO-ROUTINE (subquery-59)
SCAN w
SCAN json_each EXISTS VIRTUAL TABLE INDEX 1:
SCAN (subquery-59)
SCALAR SUBQUERY 63
CO-ROUTINE (subquery-62)
SCAN w
SCAN json_each EXISTS VIRTUAL TABLE INDEX 1:
SCAN (subquery-62)
SCALAR SUBQUERY 66
CO-ROUTINE (subquery-65)
SCAN w
SCAN json_each EXISTS VIRTUAL TABLE INDEX 1:
SCAN (subquery-65)
SCALAR SUBQUERY 69
CO-ROUTINE (subquery-68)
SCAN w
SCAN json_each EXISTS VIRTUAL TABLE INDEX 1:
SCAN (subquery-68)
SCALAR SUBQUERY 72
CO-ROUTINE (subquery-71)
SCAN w
SCAN json_each EXISTS VIRTUAL TABLE INDEX 1:
SCAN (subquery-71)
SCALAR SUBQUERY 75
CO-ROUTINE (subquery-74)
SCAN w
SCAN json_each EXISTS VIRTUAL TABLE INDEX 1:
SCAN (subquery-74)
SCALAR SUBQUERY 78
CO-ROUTINE (subquery-77)
SCAN w
SCAN json_each EXISTS VIRTUAL TABLE INDEX 1:
SCAN (subquery-77)
SCALAR SUBQUERY 81
CO-ROUTINE (subquery-80)
SCAN w
SCAN json_each EXISTS VIRTUAL TABLE INDEX 1:
SCAN (subquery-80)
SCALAR SUBQUERY 84
CO-ROUTINE (subquery-83)
SCAN w
SCAN json_each EXISTS VIRTUAL TABLE INDEX 1:
SCAN (subquery-83)
SCALAR SUBQUERY 87
CO-ROUTINE (subquery-86)
SCAN w
SCAN json_each EXISTS VIRTUAL TABLE INDEX 1:
SCAN (subquery-86)
SCALAR SUBQUERY 90
CO-ROUTINE (subquery-89)
SCAN w
SCAN json_each EXISTS VIRTUAL TABLE INDEX 1:
SCAN (subquery-89)
SCALAR SUBQUERY 93
CO-ROUTINE (subquery-92)
SCAN w
SCAN json_each EXISTS VIRTUAL TABLE INDEX 1:
SCAN (subquery-92)
SCALAR SUBQUERY 96
CO-ROUTINE (subquery-95)
SCAN w
SCAN json_each EXISTS VIRTUAL TABLE INDEX 1:
SCAN (subquery-95)
SCALAR SUBQUERY 99
CO-ROUTINE (subquery-98)
SCAN w
SCAN json_each EXISTS VIRTUAL TABLE INDEX 1:
SCAN (subquery-98)
SCALAR SUBQUERY 102
CO-ROUTINE (subquery-101)
SCAN w
SCAN json_each EXISTS VIRTUAL TABLE INDEX 1:
SCAN (subquery-101)
SCALAR SUBQUERY 105
CO-ROUTINE (subquery-104)
SCAN w
SCAN json_each EXISTS VIRTUAL TABLE INDEX 1:
SCAN (subquery-104)
SCALAR SUBQUERY 108
CO-ROUTINE (subquery-107)
SCAN w
SCAN json_each EXISTS VIRTUAL TABLE INDEX 1:
SCAN (subquery-107)
SCALAR SUBQUERY 111
CO-ROUTINE (subquery-110)
SCAN w
SCAN json_each EXISTS VIRTUAL TABLE INDEX 1:
SCAN (subquery-110)
SCALAR SUBQUERY 114
CO-ROUTINE (subquery-113)
SCAN w
SCAN json_each EXISTS VIRTUAL TABLE INDEX 1:
SCAN (subquery-113)
SCALAR SUBQUERY 117
CO-ROUTINE (subquery-116)
SCAN w
SCAN json_each EXISTS VIRTUAL TABLE INDEX 1:
SCAN (subquery-116)
SCALAR SUBQUERY 120
CO-ROUTINE (subquery-119)
SCAN w
SCAN json_each EXISTS VIRTUAL TABLE INDEX 1:
SCAN (subquery-119)
SCALAR SUBQUERY 123
CO-ROUTINE (subquery-122)
SCAN w
SCAN json_each EXISTS VIRTUAL TABLE INDEX 1:
SCAN (subquery-122)
SCALAR SUBQUERY 126
CO-ROUTINE (subquery-125)
SCAN w
SCAN json_each EXISTS VIRTUAL TABLE INDEX 1:
SCAN (subquery-125)
SCALAR SUBQUERY 129
CO-ROUTINE (subquery-128)
SCAN w
SCAN json_each EXISTS VIRTUAL TABLE INDEX 1:
SCAN (subquery-128)
SCALAR SUBQUERY 132
CO-ROUTINE (subquery-131)
SCAN w
SCAN json_each EXISTS VIRTUAL TABLE INDEX 1:
SCAN (subquery-131)
SCALAR SUBQUERY 135
CO-ROUTINE (subquery-134)
SCAN w
SCAN json_each EXISTS VIRTUAL TABLE INDEX 1:
SCAN (subquery-134)
SCALAR SUBQUERY 138
CO-ROUTINE (subquery-137)
SCAN w
SCAN json_each EXISTS VIRTUAL TABLE INDEX 1:
SCAN (subquery-137)
SCALAR SUBQUERY 141
CO-ROUTINE (subquery-140)
SCAN w
SCAN json_each EXISTS VIRTUAL TABLE INDEX 1:
SCAN (subquery-140)
SCALAR SUBQUERY 144
CO-ROUTINE (subquery-143)
SCAN w
SCAN json_each EXISTS VIRTUAL TABLE INDEX 1:
SCAN (subquery-143)
SCALAR SUBQUERY 147
CO-ROUTINE (subquery-146)
SCAN w
SCAN json_each EXISTS VIRTUAL TABLE INDEX 1:
SCAN (subquery-146)
SCALAR SUBQUERY 150
CO-ROUTINE (subquery-149)
SCAN w
SCAN json_each EXISTS VIRTUAL TABLE INDEX 1:
SCAN (subquery-149)
SCALAR SUBQUERY 153
CO-ROUTINE (subquery-152)
SCAN w
SCAN json_each EXISTS VIRTUAL TABLE INDEX 1:
SCAN (subquery-152)
SCALAR SUBQUERY 156
CO-ROUTINE (subquery-155)
SCAN w
SCAN json_each EXISTS VIRTUAL TABLE INDEX 1:
SCAN (subquery-155)
SCALAR SUBQUERY 159
CO-ROUTINE (subquery-158)
SCAN w
SCAN json_each EXISTS VIRTUAL TABLE INDEX 1:
SCAN (subquery-158)
SCALAR SUBQUERY 162
CO-ROUTINE (subquery-161)
SCAN w
SCAN json_each EXISTS VIRTUAL TABLE INDEX 1:
SCAN (subquery-161)
SCALAR SUBQUERY 165
CO-ROUTINE (subquery-164)
SCAN w
SCAN json_each EXISTS VIRTUAL TABLE INDEX 1:
SCAN (subquery-164)
SCALAR SUBQUERY 168
CO-ROUTINE (subquery-167)
SCAN w
SCAN json_each EXISTS VIRTUAL TABLE INDEX 1:
SCAN (subquery-167)
SCALAR SUBQUERY 171
CO-ROUTINE (subquery-170)
SCAN w
SCAN json_each EXISTS VIRTUAL TABLE INDEX 1:
SCAN (subquery-170)
SCALAR SUBQUERY 174
CO-ROUTINE (subquery-173)
SCAN w
SCAN json_each EXISTS VIRTUAL TABLE INDEX 1:
SCAN (subquery-173)
SCALAR SUBQUERY 177
CO-ROUTINE (subquery-176)
SCAN w
SCAN json_each EXISTS VIRTUAL TABLE INDEX 1:
SCAN (subquery-176)
SCALAR SUBQUERY 180
CO-ROUTINE (subquery-179)
SCAN w
SCAN json_each EXISTS VIRTUAL TABLE INDEX 1:
SCAN (subquery-179)
SCALAR SUBQUERY 183
CO-ROUTINE (subquery-182)
SCAN w
SCAN json_each EXISTS VIRTUAL TABLE INDEX 1:
SCAN (subquery-182)
SCALAR SUBQUERY 186
CO-ROUTINE (subquery-185)
SCAN w
SCAN json_each EXISTS VIRTUAL TABLE INDEX 1:
SCAN (subquery-185)
SCALAR SUBQUERY 189
CO-ROUTINE (subquery-188)
SCAN w
SCAN json_each EXISTS VIRTUAL TABLE INDEX 1:
SCAN (subquery-188)
SCALAR SUBQUERY 192
CO-ROUTINE (subquery-191)
SCAN w
SCAN json_each EXISTS VIRTUAL TABLE INDEX 1:
SCAN (subquery-191)
SCALAR SUBQUERY 195
CO-ROUTINE (subquery-194)
SCAN w
SCAN json_each EXISTS VIRTUAL TABLE INDEX 1:
SCAN (subquery-194)
SCALAR SUBQUERY 198
CO-ROUTINE (subquery-197)
SCAN w
SCAN json_each EXISTS VIRTUAL TABLE INDEX 1:
SCAN (subquery-197)
SCALAR SUBQUERY 201
CO-ROUTINE (subquery-200)
SCAN w
SCAN json_each EXISTS VIRTUAL TABLE INDEX 1:
SCAN (subquery-200)
SCALAR SUBQUERY 204
CO-ROUTINE (subquery-203)
SCAN w
SCAN json_each EXISTS VIRTUAL TABLE INDEX 1:
SCAN (subquery-203)
SCALAR SUBQUERY 207
CO-ROUTINE (subquery-206)
SCAN w
SCAN json_each EXISTS VIRTUAL TABLE INDEX 1:
SCAN (subquery-206)
SCALAR SUBQUERY 210
CO-ROUTINE (subquery-209)
SCAN w
SCAN json_each EXISTS VIRTUAL TABLE INDEX 1:
SCAN (subquery-209)
SCALAR SUBQUERY 213
CO-ROUTINE (subquery-212)
SCAN w
SCAN json_each EXISTS VIRTUAL TABLE INDEX 1:
SCAN (subquery-212)
SCALAR SUBQUERY 216
CO-ROUTINE (subquery-215)
SCAN w
SCAN json_each EXISTS VIRTUAL TABLE INDEX 1:
SCAN (subquery-215)
SCALAR SUBQUERY 219
CO-ROUTINE (subquery-218)
SCAN w
SCAN json_each EXISTS VIRTUAL TABLE INDEX 1:
SCAN (subquery-218)
SCALAR SUBQUERY 222
CO-ROUTINE (subquery-221)
SCAN w
SCAN json_each EXISTS VIRTUAL TABLE INDEX 1:
SCAN (subquery-221)
SCALAR SUBQUERY 225
CO-ROUTINE (subquery-224)
SCAN w
SCAN json_each EXISTS VIRTUAL TABLE INDEX 1:
SCAN (subquery-224)
SCALAR SUBQUERY 228
CO-ROUTINE (subquery-227)
SCAN w
SCAN json_each EXISTS VIRTUAL TABLE INDEX 1:
SCAN (subquery-227)
SCALAR SUBQUERY 231
CO-ROUTINE (subquery-230)
SCAN w
SCAN json_each EXISTS VIRTUAL TABLE INDEX 1:
SCAN (subquery-230)
SCALAR SUBQUERY 234
CO-ROUTINE (subquery-233)
SCAN w
SCAN json_each EXISTS VIRTUAL TABLE INDEX 1:
SCAN (subquery-233)
SCALAR SUBQUERY 237
CO-ROUTINE (subquery-236)
SCAN w
SCAN json_each EXISTS VIRTUAL TABLE INDEX 1:
SCAN (subquery-236)
SCALAR SUBQUERY 240
CO-ROUTINE (subquery-239)
SCAN w
SCAN json_each EXISTS VIRTUAL TABLE INDEX 1:
SCAN (subquery-239)
SCALAR SUBQUERY 243
CO-ROUTINE (subquery-242)
SCAN w
SCAN json_each EXISTS VIRTUAL TABLE INDEX 1:
SCAN (subquery-242)
SCALAR SUBQUERY 246
CO-ROUTINE (subquery-245)
SCAN w
SCAN json_each EXISTS VIRTUAL TABLE INDEX 1:
SCAN (subquery-245)
SCALAR SUBQUERY 249
CO-ROUTINE (subquery-248)
SCAN w
SCAN json_each EXISTS VIRTUAL TABLE INDEX 1:
SCAN (subquery-248)
SCALAR SUBQUERY 252
CO-ROUTINE (subquery-251)
SCAN w
SCAN json_each EXISTS VIRTUAL TABLE INDEX 1:
SCAN (subquery-251)
SCALAR SUBQUERY 255
CO-ROUTINE (subquery-254)
SCAN w
SCAN json_each EXISTS VIRTUAL TABLE INDEX 1:
SCAN (subquery-254)
SCALAR SUBQUERY 258
CO-ROUTINE (subquery-257)
SCAN w
SCAN json_each EXISTS VIRTUAL TABLE INDEX 1:
SCAN (subquery-257)
SCALAR SUBQUERY 261
CO-ROUTINE (subquery-260)
SCAN w
SCAN json_each EXISTS VIRTUAL TABLE INDEX 1:
SCAN (subquery-260)
SCALAR SUBQUERY 264
CO-ROUTINE (subquery-263)
SCAN w
SCAN json_each EXISTS VIRTUAL TABLE INDEX 1:
SCAN (subquery-263)
SCALAR SUBQUERY 267
CO-ROUTINE (subquery-266)
SCAN w
SCAN json_each EXISTS VIRTUAL TABLE INDEX 1:
SCAN (subquery-266)
SCALAR SUBQUERY 270
CO-ROUTINE (subquery-269)
SCAN w
SCAN json_each EXISTS VIRTUAL TABLE INDEX 1:
SCAN (subquery-269)
SCALAR SUBQUERY 273
CO-ROUTINE (subquery-272)
SCAN w
SCAN json_each EXISTS VIRTUAL TABLE INDEX 1:
SCAN (subquery-272)
SCALAR SUBQUERY 276
CO-ROUTINE (subquery-275)
SCAN w
SCAN json_each EXISTS VIRTUAL TABLE INDEX 1:
SCAN (subquery-275)
SCALAR SUBQUERY 279
CO-ROUTINE (subquery-278)
SCAN w
SCAN json_each EXISTS VIRTUAL TABLE INDEX 1:
SCAN (subquery-278)
SCALAR SUBQUERY 282
CO-ROUTINE (subquery-281)
SCAN w
SCAN json_each EXISTS VIRTUAL TABLE INDEX 1:
SCAN (subquery-281)
SCALAR SUBQUERY 285
CO-ROUTINE (subquery-284)
SCAN w
SCAN json_each EXISTS VIRTUAL TABLE INDEX 1:
SCAN (subquery-284)
SCALAR SUBQUERY 288
CO-ROUTINE (subquery-287)
SCAN w
SCAN json_each EXISTS VIRTUAL TABLE INDEX 1:
SCAN (subquery-287)
SCALAR SUBQUERY 291
CO-ROUTINE (subquery-290)
SCAN w
SCAN json_each EXISTS VIRTUAL TABLE INDEX 1:
SCAN (subquery-290)
SCALAR SUBQUERY 294
CO-ROUTINE (subquery-293)
SCAN w
SCAN json_each EXISTS VIRTUAL TABLE INDEX 1:
SCAN (subquery-293)
SCALAR SUBQUERY 297
CO-ROUTINE (subquery-296)
SCAN w
SCAN json_each EXISTS VIRTUAL TABLE INDEX 1:
SCAN (subquery-296)
SCALAR SUBQUERY 300
CO-ROUTINE (subquery-299)
SCAN w
SCAN json_each EXISTS VIRTUAL TABLE INDEX 1:
SCAN (subquery-299)
```

## countWorkerJobs/default

1. `dynamic`

```
SCAN CONSTANT ROW
SCALAR SUBQUERY 2
CO-ROUTINE (subquery-1)
SEARCH j USING COVERING INDEX queuert_job_attempt_by_idx (attempt_by=?)
SCAN (subquery-1)
SCALAR SUBQUERY 4
CO-ROUTINE (subquery-3)
SEARCH j USING COVERING INDEX queuert_job_attempt_by_idx (attempt_by=?)
SCAN (subquery-3)
SCALAR SUBQUERY 6
CO-ROUTINE (subquery-5)
SEARCH j USING COVERING INDEX queuert_job_attempt_by_idx (attempt_by=?)
SCAN (subquery-5)
SCALAR SUBQUERY 8
CO-ROUTINE (subquery-7)
SEARCH j USING COVERING INDEX queuert_job_attempt_by_idx (attempt_by=?)
SCAN (subquery-7)
```

## countWorkerJobs/batch100

1. `dynamic`

```
SCAN CONSTANT ROW
SCALAR SUBQUERY 2
CO-ROUTINE (subquery-1)
SEARCH j USING COVERING INDEX queuert_job_attempt_by_idx (attempt_by=?)
SCAN (subquery-1)
SCALAR SUBQUERY 4
CO-ROUTINE (subquery-3)
SEARCH j USING COVERING INDEX queuert_job_attempt_by_idx (attempt_by=?)
SCAN (subquery-3)
SCALAR SUBQUERY 6
CO-ROUTINE (subquery-5)
SEARCH j USING COVERING INDEX queuert_job_attempt_by_idx (attempt_by=?)
SCAN (subquery-5)
SCALAR SUBQUERY 8
CO-ROUTINE (subquery-7)
SEARCH j USING COVERING INDEX queuert_job_attempt_by_idx (attempt_by=?)
SCAN (subquery-7)
SCALAR SUBQUERY 10
CO-ROUTINE (subquery-9)
SEARCH j USING COVERING INDEX queuert_job_attempt_by_idx (attempt_by=?)
SCAN (subquery-9)
SCALAR SUBQUERY 12
CO-ROUTINE (subquery-11)
SEARCH j USING COVERING INDEX queuert_job_attempt_by_idx (attempt_by=?)
SCAN (subquery-11)
SCALAR SUBQUERY 14
CO-ROUTINE (subquery-13)
SEARCH j USING COVERING INDEX queuert_job_attempt_by_idx (attempt_by=?)
SCAN (subquery-13)
SCALAR SUBQUERY 16
CO-ROUTINE (subquery-15)
SEARCH j USING COVERING INDEX queuert_job_attempt_by_idx (attempt_by=?)
SCAN (subquery-15)
SCALAR SUBQUERY 18
CO-ROUTINE (subquery-17)
SEARCH j USING COVERING INDEX queuert_job_attempt_by_idx (attempt_by=?)
SCAN (subquery-17)
SCALAR SUBQUERY 20
CO-ROUTINE (subquery-19)
SEARCH j USING COVERING INDEX queuert_job_attempt_by_idx (attempt_by=?)
SCAN (subquery-19)
SCALAR SUBQUERY 22
CO-ROUTINE (subquery-21)
SEARCH j USING COVERING INDEX queuert_job_attempt_by_idx (attempt_by=?)
SCAN (subquery-21)
SCALAR SUBQUERY 24
CO-ROUTINE (subquery-23)
SEARCH j USING COVERING INDEX queuert_job_attempt_by_idx (attempt_by=?)
SCAN (subquery-23)
SCALAR SUBQUERY 26
CO-ROUTINE (subquery-25)
SEARCH j USING COVERING INDEX queuert_job_attempt_by_idx (attempt_by=?)
SCAN (subquery-25)
SCALAR SUBQUERY 28
CO-ROUTINE (subquery-27)
SEARCH j USING COVERING INDEX queuert_job_attempt_by_idx (attempt_by=?)
SCAN (subquery-27)
SCALAR SUBQUERY 30
CO-ROUTINE (subquery-29)
SEARCH j USING COVERING INDEX queuert_job_attempt_by_idx (attempt_by=?)
SCAN (subquery-29)
SCALAR SUBQUERY 32
CO-ROUTINE (subquery-31)
SEARCH j USING COVERING INDEX queuert_job_attempt_by_idx (attempt_by=?)
SCAN (subquery-31)
SCALAR SUBQUERY 34
CO-ROUTINE (subquery-33)
SEARCH j USING COVERING INDEX queuert_job_attempt_by_idx (attempt_by=?)
SCAN (subquery-33)
SCALAR SUBQUERY 36
CO-ROUTINE (subquery-35)
SEARCH j USING COVERING INDEX queuert_job_attempt_by_idx (attempt_by=?)
SCAN (subquery-35)
SCALAR SUBQUERY 38
CO-ROUTINE (subquery-37)
SEARCH j USING COVERING INDEX queuert_job_attempt_by_idx (attempt_by=?)
SCAN (subquery-37)
SCALAR SUBQUERY 40
CO-ROUTINE (subquery-39)
SEARCH j USING COVERING INDEX queuert_job_attempt_by_idx (attempt_by=?)
SCAN (subquery-39)
SCALAR SUBQUERY 42
CO-ROUTINE (subquery-41)
SEARCH j USING COVERING INDEX queuert_job_attempt_by_idx (attempt_by=?)
SCAN (subquery-41)
SCALAR SUBQUERY 44
CO-ROUTINE (subquery-43)
SEARCH j USING COVERING INDEX queuert_job_attempt_by_idx (attempt_by=?)
SCAN (subquery-43)
SCALAR SUBQUERY 46
CO-ROUTINE (subquery-45)
SEARCH j USING COVERING INDEX queuert_job_attempt_by_idx (attempt_by=?)
SCAN (subquery-45)
SCALAR SUBQUERY 48
CO-ROUTINE (subquery-47)
SEARCH j USING COVERING INDEX queuert_job_attempt_by_idx (attempt_by=?)
SCAN (subquery-47)
SCALAR SUBQUERY 50
CO-ROUTINE (subquery-49)
SEARCH j USING COVERING INDEX queuert_job_attempt_by_idx (attempt_by=?)
SCAN (subquery-49)
SCALAR SUBQUERY 52
CO-ROUTINE (subquery-51)
SEARCH j USING COVERING INDEX queuert_job_attempt_by_idx (attempt_by=?)
SCAN (subquery-51)
SCALAR SUBQUERY 54
CO-ROUTINE (subquery-53)
SEARCH j USING COVERING INDEX queuert_job_attempt_by_idx (attempt_by=?)
SCAN (subquery-53)
SCALAR SUBQUERY 56
CO-ROUTINE (subquery-55)
SEARCH j USING COVERING INDEX queuert_job_attempt_by_idx (attempt_by=?)
SCAN (subquery-55)
SCALAR SUBQUERY 58
CO-ROUTINE (subquery-57)
SEARCH j USING COVERING INDEX queuert_job_attempt_by_idx (attempt_by=?)
SCAN (subquery-57)
SCALAR SUBQUERY 60
CO-ROUTINE (subquery-59)
SEARCH j USING COVERING INDEX queuert_job_attempt_by_idx (attempt_by=?)
SCAN (subquery-59)
SCALAR SUBQUERY 62
CO-ROUTINE (subquery-61)
SEARCH j USING COVERING INDEX queuert_job_attempt_by_idx (attempt_by=?)
SCAN (subquery-61)
SCALAR SUBQUERY 64
CO-ROUTINE (subquery-63)
SEARCH j USING COVERING INDEX queuert_job_attempt_by_idx (attempt_by=?)
SCAN (subquery-63)
SCALAR SUBQUERY 66
CO-ROUTINE (subquery-65)
SEARCH j USING COVERING INDEX queuert_job_attempt_by_idx (attempt_by=?)
SCAN (subquery-65)
SCALAR SUBQUERY 68
CO-ROUTINE (subquery-67)
SEARCH j USING COVERING INDEX queuert_job_attempt_by_idx (attempt_by=?)
SCAN (subquery-67)
SCALAR SUBQUERY 70
CO-ROUTINE (subquery-69)
SEARCH j USING COVERING INDEX queuert_job_attempt_by_idx (attempt_by=?)
SCAN (subquery-69)
SCALAR SUBQUERY 72
CO-ROUTINE (subquery-71)
SEARCH j USING COVERING INDEX queuert_job_attempt_by_idx (attempt_by=?)
SCAN (subquery-71)
SCALAR SUBQUERY 74
CO-ROUTINE (subquery-73)
SEARCH j USING COVERING INDEX queuert_job_attempt_by_idx (attempt_by=?)
SCAN (subquery-73)
SCALAR SUBQUERY 76
CO-ROUTINE (subquery-75)
SEARCH j USING COVERING INDEX queuert_job_attempt_by_idx (attempt_by=?)
SCAN (subquery-75)
SCALAR SUBQUERY 78
CO-ROUTINE (subquery-77)
SEARCH j USING COVERING INDEX queuert_job_attempt_by_idx (attempt_by=?)
SCAN (subquery-77)
SCALAR SUBQUERY 80
CO-ROUTINE (subquery-79)
SEARCH j USING COVERING INDEX queuert_job_attempt_by_idx (attempt_by=?)
SCAN (subquery-79)
SCALAR SUBQUERY 82
CO-ROUTINE (subquery-81)
SEARCH j USING COVERING INDEX queuert_job_attempt_by_idx (attempt_by=?)
SCAN (subquery-81)
SCALAR SUBQUERY 84
CO-ROUTINE (subquery-83)
SEARCH j USING COVERING INDEX queuert_job_attempt_by_idx (attempt_by=?)
SCAN (subquery-83)
SCALAR SUBQUERY 86
CO-ROUTINE (subquery-85)
SEARCH j USING COVERING INDEX queuert_job_attempt_by_idx (attempt_by=?)
SCAN (subquery-85)
SCALAR SUBQUERY 88
CO-ROUTINE (subquery-87)
SEARCH j USING COVERING INDEX queuert_job_attempt_by_idx (attempt_by=?)
SCAN (subquery-87)
SCALAR SUBQUERY 90
CO-ROUTINE (subquery-89)
SEARCH j USING COVERING INDEX queuert_job_attempt_by_idx (attempt_by=?)
SCAN (subquery-89)
SCALAR SUBQUERY 92
CO-ROUTINE (subquery-91)
SEARCH j USING COVERING INDEX queuert_job_attempt_by_idx (attempt_by=?)
SCAN (subquery-91)
SCALAR SUBQUERY 94
CO-ROUTINE (subquery-93)
SEARCH j USING COVERING INDEX queuert_job_attempt_by_idx (attempt_by=?)
SCAN (subquery-93)
SCALAR SUBQUERY 96
CO-ROUTINE (subquery-95)
SEARCH j USING COVERING INDEX queuert_job_attempt_by_idx (attempt_by=?)
SCAN (subquery-95)
SCALAR SUBQUERY 98
CO-ROUTINE (subquery-97)
SEARCH j USING COVERING INDEX queuert_job_attempt_by_idx (attempt_by=?)
SCAN (subquery-97)
SCALAR SUBQUERY 100
CO-ROUTINE (subquery-99)
SEARCH j USING COVERING INDEX queuert_job_attempt_by_idx (attempt_by=?)
SCAN (subquery-99)
SCALAR SUBQUERY 102
CO-ROUTINE (subquery-101)
SEARCH j USING COVERING INDEX queuert_job_attempt_by_idx (attempt_by=?)
SCAN (subquery-101)
SCALAR SUBQUERY 104
CO-ROUTINE (subquery-103)
SEARCH j USING COVERING INDEX queuert_job_attempt_by_idx (attempt_by=?)
SCAN (subquery-103)
SCALAR SUBQUERY 106
CO-ROUTINE (subquery-105)
SEARCH j USING COVERING INDEX queuert_job_attempt_by_idx (attempt_by=?)
SCAN (subquery-105)
SCALAR SUBQUERY 108
CO-ROUTINE (subquery-107)
SEARCH j USING COVERING INDEX queuert_job_attempt_by_idx (attempt_by=?)
SCAN (subquery-107)
SCALAR SUBQUERY 110
CO-ROUTINE (subquery-109)
SEARCH j USING COVERING INDEX queuert_job_attempt_by_idx (attempt_by=?)
SCAN (subquery-109)
SCALAR SUBQUERY 112
CO-ROUTINE (subquery-111)
SEARCH j USING COVERING INDEX queuert_job_attempt_by_idx (attempt_by=?)
SCAN (subquery-111)
SCALAR SUBQUERY 114
CO-ROUTINE (subquery-113)
SEARCH j USING COVERING INDEX queuert_job_attempt_by_idx (attempt_by=?)
SCAN (subquery-113)
SCALAR SUBQUERY 116
CO-ROUTINE (subquery-115)
SEARCH j USING COVERING INDEX queuert_job_attempt_by_idx (attempt_by=?)
SCAN (subquery-115)
SCALAR SUBQUERY 118
CO-ROUTINE (subquery-117)
SEARCH j USING COVERING INDEX queuert_job_attempt_by_idx (attempt_by=?)
SCAN (subquery-117)
SCALAR SUBQUERY 120
CO-ROUTINE (subquery-119)
SEARCH j USING COVERING INDEX queuert_job_attempt_by_idx (attempt_by=?)
SCAN (subquery-119)
SCALAR SUBQUERY 122
CO-ROUTINE (subquery-121)
SEARCH j USING COVERING INDEX queuert_job_attempt_by_idx (attempt_by=?)
SCAN (subquery-121)
SCALAR SUBQUERY 124
CO-ROUTINE (subquery-123)
SEARCH j USING COVERING INDEX queuert_job_attempt_by_idx (attempt_by=?)
SCAN (subquery-123)
SCALAR SUBQUERY 126
CO-ROUTINE (subquery-125)
SEARCH j USING COVERING INDEX queuert_job_attempt_by_idx (attempt_by=?)
SCAN (subquery-125)
SCALAR SUBQUERY 128
CO-ROUTINE (subquery-127)
SEARCH j USING COVERING INDEX queuert_job_attempt_by_idx (attempt_by=?)
SCAN (subquery-127)
SCALAR SUBQUERY 130
CO-ROUTINE (subquery-129)
SEARCH j USING COVERING INDEX queuert_job_attempt_by_idx (attempt_by=?)
SCAN (subquery-129)
SCALAR SUBQUERY 132
CO-ROUTINE (subquery-131)
SEARCH j USING COVERING INDEX queuert_job_attempt_by_idx (attempt_by=?)
SCAN (subquery-131)
SCALAR SUBQUERY 134
CO-ROUTINE (subquery-133)
SEARCH j USING COVERING INDEX queuert_job_attempt_by_idx (attempt_by=?)
SCAN (subquery-133)
SCALAR SUBQUERY 136
CO-ROUTINE (subquery-135)
SEARCH j USING COVERING INDEX queuert_job_attempt_by_idx (attempt_by=?)
SCAN (subquery-135)
SCALAR SUBQUERY 138
CO-ROUTINE (subquery-137)
SEARCH j USING COVERING INDEX queuert_job_attempt_by_idx (attempt_by=?)
SCAN (subquery-137)
SCALAR SUBQUERY 140
CO-ROUTINE (subquery-139)
SEARCH j USING COVERING INDEX queuert_job_attempt_by_idx (attempt_by=?)
SCAN (subquery-139)
SCALAR SUBQUERY 142
CO-ROUTINE (subquery-141)
SEARCH j USING COVERING INDEX queuert_job_attempt_by_idx (attempt_by=?)
SCAN (subquery-141)
SCALAR SUBQUERY 144
CO-ROUTINE (subquery-143)
SEARCH j USING COVERING INDEX queuert_job_attempt_by_idx (attempt_by=?)
SCAN (subquery-143)
SCALAR SUBQUERY 146
CO-ROUTINE (subquery-145)
SEARCH j USING COVERING INDEX queuert_job_attempt_by_idx (attempt_by=?)
SCAN (subquery-145)
SCALAR SUBQUERY 148
CO-ROUTINE (subquery-147)
SEARCH j USING COVERING INDEX queuert_job_attempt_by_idx (attempt_by=?)
SCAN (subquery-147)
SCALAR SUBQUERY 150
CO-ROUTINE (subquery-149)
SEARCH j USING COVERING INDEX queuert_job_attempt_by_idx (attempt_by=?)
SCAN (subquery-149)
SCALAR SUBQUERY 152
CO-ROUTINE (subquery-151)
SEARCH j USING COVERING INDEX queuert_job_attempt_by_idx (attempt_by=?)
SCAN (subquery-151)
SCALAR SUBQUERY 154
CO-ROUTINE (subquery-153)
SEARCH j USING COVERING INDEX queuert_job_attempt_by_idx (attempt_by=?)
SCAN (subquery-153)
SCALAR SUBQUERY 156
CO-ROUTINE (subquery-155)
SEARCH j USING COVERING INDEX queuert_job_attempt_by_idx (attempt_by=?)
SCAN (subquery-155)
SCALAR SUBQUERY 158
CO-ROUTINE (subquery-157)
SEARCH j USING COVERING INDEX queuert_job_attempt_by_idx (attempt_by=?)
SCAN (subquery-157)
SCALAR SUBQUERY 160
CO-ROUTINE (subquery-159)
SEARCH j USING COVERING INDEX queuert_job_attempt_by_idx (attempt_by=?)
SCAN (subquery-159)
SCALAR SUBQUERY 162
CO-ROUTINE (subquery-161)
SEARCH j USING COVERING INDEX queuert_job_attempt_by_idx (attempt_by=?)
SCAN (subquery-161)
SCALAR SUBQUERY 164
CO-ROUTINE (subquery-163)
SEARCH j USING COVERING INDEX queuert_job_attempt_by_idx (attempt_by=?)
SCAN (subquery-163)
SCALAR SUBQUERY 166
CO-ROUTINE (subquery-165)
SEARCH j USING COVERING INDEX queuert_job_attempt_by_idx (attempt_by=?)
SCAN (subquery-165)
SCALAR SUBQUERY 168
CO-ROUTINE (subquery-167)
SEARCH j USING COVERING INDEX queuert_job_attempt_by_idx (attempt_by=?)
SCAN (subquery-167)
SCALAR SUBQUERY 170
CO-ROUTINE (subquery-169)
SEARCH j USING COVERING INDEX queuert_job_attempt_by_idx (attempt_by=?)
SCAN (subquery-169)
SCALAR SUBQUERY 172
CO-ROUTINE (subquery-171)
SEARCH j USING COVERING INDEX queuert_job_attempt_by_idx (attempt_by=?)
SCAN (subquery-171)
SCALAR SUBQUERY 174
CO-ROUTINE (subquery-173)
SEARCH j USING COVERING INDEX queuert_job_attempt_by_idx (attempt_by=?)
SCAN (subquery-173)
SCALAR SUBQUERY 176
CO-ROUTINE (subquery-175)
SEARCH j USING COVERING INDEX queuert_job_attempt_by_idx (attempt_by=?)
SCAN (subquery-175)
SCALAR SUBQUERY 178
CO-ROUTINE (subquery-177)
SEARCH j USING COVERING INDEX queuert_job_attempt_by_idx (attempt_by=?)
SCAN (subquery-177)
SCALAR SUBQUERY 180
CO-ROUTINE (subquery-179)
SEARCH j USING COVERING INDEX queuert_job_attempt_by_idx (attempt_by=?)
SCAN (subquery-179)
SCALAR SUBQUERY 182
CO-ROUTINE (subquery-181)
SEARCH j USING COVERING INDEX queuert_job_attempt_by_idx (attempt_by=?)
SCAN (subquery-181)
SCALAR SUBQUERY 184
CO-ROUTINE (subquery-183)
SEARCH j USING COVERING INDEX queuert_job_attempt_by_idx (attempt_by=?)
SCAN (subquery-183)
SCALAR SUBQUERY 186
CO-ROUTINE (subquery-185)
SEARCH j USING COVERING INDEX queuert_job_attempt_by_idx (attempt_by=?)
SCAN (subquery-185)
SCALAR SUBQUERY 188
CO-ROUTINE (subquery-187)
SEARCH j USING COVERING INDEX queuert_job_attempt_by_idx (attempt_by=?)
SCAN (subquery-187)
SCALAR SUBQUERY 190
CO-ROUTINE (subquery-189)
SEARCH j USING COVERING INDEX queuert_job_attempt_by_idx (attempt_by=?)
SCAN (subquery-189)
SCALAR SUBQUERY 192
CO-ROUTINE (subquery-191)
SEARCH j USING COVERING INDEX queuert_job_attempt_by_idx (attempt_by=?)
SCAN (subquery-191)
SCALAR SUBQUERY 194
CO-ROUTINE (subquery-193)
SEARCH j USING COVERING INDEX queuert_job_attempt_by_idx (attempt_by=?)
SCAN (subquery-193)
SCALAR SUBQUERY 196
CO-ROUTINE (subquery-195)
SEARCH j USING COVERING INDEX queuert_job_attempt_by_idx (attempt_by=?)
SCAN (subquery-195)
SCALAR SUBQUERY 198
CO-ROUTINE (subquery-197)
SEARCH j USING COVERING INDEX queuert_job_attempt_by_idx (attempt_by=?)
SCAN (subquery-197)
SCALAR SUBQUERY 200
CO-ROUTINE (subquery-199)
SEARCH j USING COVERING INDEX queuert_job_attempt_by_idx (attempt_by=?)
SCAN (subquery-199)
```

## listJobs/noStatus/default

1. `dynamic`

```
CO-ROUTINE j
CO-ROUTINE (subquery-1)
SEARCH j USING INDEX queuert_job_idx (type_name=?)
USE TEMP B-TREE FOR LAST TERM OF ORDER BY
SCAN (subquery-1)
SCAN j
SEARCH h USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
```

## listJobs/noStatus/fromTo

1. `dynamic`

```
CO-ROUTINE j
CO-ROUTINE (subquery-1)
SEARCH j USING INDEX queuert_job_idx (type_name=? AND created_at>? AND created_at<?)
USE TEMP B-TREE FOR LAST TERM OF ORDER BY
SCAN (subquery-1)
SCAN j
SEARCH h USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
```

## listJobs/noStatus/cursor

1. `dynamic`

```
CO-ROUTINE j
CO-ROUTINE (subquery-1)
SEARCH j USING INDEX queuert_job_idx (type_name=?)
USE TEMP B-TREE FOR LAST TERM OF ORDER BY
SCAN (subquery-1)
SCAN j
SEARCH h USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
```

2. `dynamic`

```
CO-ROUTINE j
CO-ROUTINE (subquery-1)
SEARCH j USING INDEX queuert_job_idx (type_name=?)
USE TEMP B-TREE FOR LAST TERM OF ORDER BY
SCAN (subquery-1)
SCAN j
SEARCH h USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
```

## listJobs/pending/default

1. `dynamic`

```
CO-ROUTINE j
MERGE (UNION ALL)
LEFT
MERGE (UNION ALL)
LEFT
MERGE (UNION ALL)
LEFT
CO-ROUTINE (subquery-1)
SEARCH j USING INDEX queuert_job_pending_idx (type_name=? AND priority=?)
USE TEMP B-TREE FOR LAST TERM OF ORDER BY
SCAN (subquery-1)
USE TEMP B-TREE FOR ORDER BY
RIGHT
CO-ROUTINE (subquery-3)
SEARCH j USING INDEX queuert_job_pending_idx (type_name=? AND priority=?)
USE TEMP B-TREE FOR LAST TERM OF ORDER BY
SCAN (subquery-3)
USE TEMP B-TREE FOR ORDER BY
RIGHT
MERGE (UNION ALL)
LEFT
MERGE (UNION ALL)
LEFT
CO-ROUTINE (subquery-5)
SEARCH j USING INDEX queuert_job_pending_idx (type_name=? AND priority=?)
USE TEMP B-TREE FOR LAST TERM OF ORDER BY
SCAN (subquery-5)
USE TEMP B-TREE FOR ORDER BY
RIGHT
CO-ROUTINE (subquery-7)
SEARCH j USING INDEX queuert_job_pending_idx (type_name=? AND priority=?)
USE TEMP B-TREE FOR LAST TERM OF ORDER BY
SCAN (subquery-7)
USE TEMP B-TREE FOR ORDER BY
RIGHT
CO-ROUTINE (subquery-9)
SEARCH j USING INDEX queuert_job_pending_idx (type_name=? AND priority=?)
USE TEMP B-TREE FOR LAST TERM OF ORDER BY
SCAN (subquery-9)
USE TEMP B-TREE FOR ORDER BY
RIGHT
MERGE (UNION ALL)
LEFT
MERGE (UNION ALL)
LEFT
MERGE (UNION ALL)
LEFT
CO-ROUTINE (subquery-11)
SEARCH j USING INDEX queuert_job_pending_idx (type_name=? AND priority=?)
USE TEMP B-TREE FOR LAST TERM OF ORDER BY
SCAN (subquery-11)
USE TEMP B-TREE FOR ORDER BY
RIGHT
CO-ROUTINE (subquery-13)
SEARCH j USING INDEX queuert_job_pending_idx (type_name=? AND priority=?)
USE TEMP B-TREE FOR LAST TERM OF ORDER BY
SCAN (subquery-13)
USE TEMP B-TREE FOR ORDER BY
RIGHT
CO-ROUTINE (subquery-15)
SEARCH j USING INDEX queuert_job_pending_idx (type_name=? AND priority=?)
USE TEMP B-TREE FOR LAST TERM OF ORDER BY
SCAN (subquery-15)
USE TEMP B-TREE FOR ORDER BY
RIGHT
MERGE (UNION ALL)
LEFT
MERGE (UNION ALL)
LEFT
CO-ROUTINE (subquery-17)
SEARCH j USING INDEX queuert_job_pending_idx (type_name=? AND priority=?)
USE TEMP B-TREE FOR LAST TERM OF ORDER BY
SCAN (subquery-17)
USE TEMP B-TREE FOR ORDER BY
RIGHT
CO-ROUTINE (subquery-19)
SEARCH j USING INDEX queuert_job_pending_idx (type_name=? AND priority=?)
USE TEMP B-TREE FOR LAST TERM OF ORDER BY
SCAN (subquery-19)
USE TEMP B-TREE FOR ORDER BY
RIGHT
CO-ROUTINE (subquery-21)
SEARCH j USING INDEX queuert_job_pending_idx (type_name=? AND priority=?)
USE TEMP B-TREE FOR LAST TERM OF ORDER BY
SCAN (subquery-21)
USE TEMP B-TREE FOR ORDER BY
SCAN j
SEARCH h USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
```

## listJobs/pending/fromTo

1. `dynamic`

```
CO-ROUTINE j
MERGE (UNION ALL)
LEFT
MERGE (UNION ALL)
LEFT
MERGE (UNION ALL)
LEFT
CO-ROUTINE (subquery-1)
SEARCH j USING INDEX queuert_job_pending_idx (type_name=? AND priority=? AND scheduled_at>? AND scheduled_at<?)
USE TEMP B-TREE FOR LAST TERM OF ORDER BY
SCAN (subquery-1)
USE TEMP B-TREE FOR ORDER BY
RIGHT
CO-ROUTINE (subquery-3)
SEARCH j USING INDEX queuert_job_pending_idx (type_name=? AND priority=? AND scheduled_at>? AND scheduled_at<?)
USE TEMP B-TREE FOR LAST TERM OF ORDER BY
SCAN (subquery-3)
USE TEMP B-TREE FOR ORDER BY
RIGHT
MERGE (UNION ALL)
LEFT
MERGE (UNION ALL)
LEFT
CO-ROUTINE (subquery-5)
SEARCH j USING INDEX queuert_job_pending_idx (type_name=? AND priority=? AND scheduled_at>? AND scheduled_at<?)
USE TEMP B-TREE FOR LAST TERM OF ORDER BY
SCAN (subquery-5)
USE TEMP B-TREE FOR ORDER BY
RIGHT
CO-ROUTINE (subquery-7)
SEARCH j USING INDEX queuert_job_pending_idx (type_name=? AND priority=? AND scheduled_at>? AND scheduled_at<?)
USE TEMP B-TREE FOR LAST TERM OF ORDER BY
SCAN (subquery-7)
USE TEMP B-TREE FOR ORDER BY
RIGHT
CO-ROUTINE (subquery-9)
SEARCH j USING INDEX queuert_job_pending_idx (type_name=? AND priority=? AND scheduled_at>? AND scheduled_at<?)
USE TEMP B-TREE FOR LAST TERM OF ORDER BY
SCAN (subquery-9)
USE TEMP B-TREE FOR ORDER BY
RIGHT
MERGE (UNION ALL)
LEFT
MERGE (UNION ALL)
LEFT
MERGE (UNION ALL)
LEFT
CO-ROUTINE (subquery-11)
SEARCH j USING INDEX queuert_job_pending_idx (type_name=? AND priority=? AND scheduled_at>? AND scheduled_at<?)
USE TEMP B-TREE FOR LAST TERM OF ORDER BY
SCAN (subquery-11)
USE TEMP B-TREE FOR ORDER BY
RIGHT
CO-ROUTINE (subquery-13)
SEARCH j USING INDEX queuert_job_pending_idx (type_name=? AND priority=? AND scheduled_at>? AND scheduled_at<?)
USE TEMP B-TREE FOR LAST TERM OF ORDER BY
SCAN (subquery-13)
USE TEMP B-TREE FOR ORDER BY
RIGHT
CO-ROUTINE (subquery-15)
SEARCH j USING INDEX queuert_job_pending_idx (type_name=? AND priority=? AND scheduled_at>? AND scheduled_at<?)
USE TEMP B-TREE FOR LAST TERM OF ORDER BY
SCAN (subquery-15)
USE TEMP B-TREE FOR ORDER BY
RIGHT
MERGE (UNION ALL)
LEFT
MERGE (UNION ALL)
LEFT
CO-ROUTINE (subquery-17)
SEARCH j USING INDEX queuert_job_pending_idx (type_name=? AND priority=? AND scheduled_at>? AND scheduled_at<?)
USE TEMP B-TREE FOR LAST TERM OF ORDER BY
SCAN (subquery-17)
USE TEMP B-TREE FOR ORDER BY
RIGHT
CO-ROUTINE (subquery-19)
SEARCH j USING INDEX queuert_job_pending_idx (type_name=? AND priority=? AND scheduled_at>? AND scheduled_at<?)
USE TEMP B-TREE FOR LAST TERM OF ORDER BY
SCAN (subquery-19)
USE TEMP B-TREE FOR ORDER BY
RIGHT
CO-ROUTINE (subquery-21)
SEARCH j USING INDEX queuert_job_pending_idx (type_name=? AND priority=? AND scheduled_at>? AND scheduled_at<?)
USE TEMP B-TREE FOR LAST TERM OF ORDER BY
SCAN (subquery-21)
USE TEMP B-TREE FOR ORDER BY
SCAN j
SEARCH h USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
```

## listJobs/pending/orderByCreatedAt

1. `dynamic`

```
CO-ROUTINE j
CO-ROUTINE (subquery-1)
SEARCH j USING INDEX queuert_job_idx (type_name=?)
USE TEMP B-TREE FOR LAST TERM OF ORDER BY
SCAN (subquery-1)
SCAN j
SEARCH h USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
```

## listJobs/pending/cursor

1. `dynamic`

```
CO-ROUTINE j
MERGE (UNION ALL)
LEFT
MERGE (UNION ALL)
LEFT
MERGE (UNION ALL)
LEFT
CO-ROUTINE (subquery-1)
SEARCH j USING INDEX queuert_job_pending_idx (type_name=? AND priority=?)
USE TEMP B-TREE FOR LAST TERM OF ORDER BY
SCAN (subquery-1)
USE TEMP B-TREE FOR ORDER BY
RIGHT
CO-ROUTINE (subquery-3)
SEARCH j USING INDEX queuert_job_pending_idx (type_name=? AND priority=?)
USE TEMP B-TREE FOR LAST TERM OF ORDER BY
SCAN (subquery-3)
USE TEMP B-TREE FOR ORDER BY
RIGHT
MERGE (UNION ALL)
LEFT
MERGE (UNION ALL)
LEFT
CO-ROUTINE (subquery-5)
SEARCH j USING INDEX queuert_job_pending_idx (type_name=? AND priority=?)
USE TEMP B-TREE FOR LAST TERM OF ORDER BY
SCAN (subquery-5)
USE TEMP B-TREE FOR ORDER BY
RIGHT
CO-ROUTINE (subquery-7)
SEARCH j USING INDEX queuert_job_pending_idx (type_name=? AND priority=?)
USE TEMP B-TREE FOR LAST TERM OF ORDER BY
SCAN (subquery-7)
USE TEMP B-TREE FOR ORDER BY
RIGHT
CO-ROUTINE (subquery-9)
SEARCH j USING INDEX queuert_job_pending_idx (type_name=? AND priority=?)
USE TEMP B-TREE FOR LAST TERM OF ORDER BY
SCAN (subquery-9)
USE TEMP B-TREE FOR ORDER BY
RIGHT
MERGE (UNION ALL)
LEFT
MERGE (UNION ALL)
LEFT
MERGE (UNION ALL)
LEFT
CO-ROUTINE (subquery-11)
SEARCH j USING INDEX queuert_job_pending_idx (type_name=? AND priority=?)
USE TEMP B-TREE FOR LAST TERM OF ORDER BY
SCAN (subquery-11)
USE TEMP B-TREE FOR ORDER BY
RIGHT
CO-ROUTINE (subquery-13)
SEARCH j USING INDEX queuert_job_pending_idx (type_name=? AND priority=?)
USE TEMP B-TREE FOR LAST TERM OF ORDER BY
SCAN (subquery-13)
USE TEMP B-TREE FOR ORDER BY
RIGHT
CO-ROUTINE (subquery-15)
SEARCH j USING INDEX queuert_job_pending_idx (type_name=? AND priority=?)
USE TEMP B-TREE FOR LAST TERM OF ORDER BY
SCAN (subquery-15)
USE TEMP B-TREE FOR ORDER BY
RIGHT
MERGE (UNION ALL)
LEFT
MERGE (UNION ALL)
LEFT
CO-ROUTINE (subquery-17)
SEARCH j USING INDEX queuert_job_pending_idx (type_name=? AND priority=?)
USE TEMP B-TREE FOR LAST TERM OF ORDER BY
SCAN (subquery-17)
USE TEMP B-TREE FOR ORDER BY
RIGHT
CO-ROUTINE (subquery-19)
SEARCH j USING INDEX queuert_job_pending_idx (type_name=? AND priority=?)
USE TEMP B-TREE FOR LAST TERM OF ORDER BY
SCAN (subquery-19)
USE TEMP B-TREE FOR ORDER BY
RIGHT
CO-ROUTINE (subquery-21)
SEARCH j USING INDEX queuert_job_pending_idx (type_name=? AND priority=?)
USE TEMP B-TREE FOR LAST TERM OF ORDER BY
SCAN (subquery-21)
USE TEMP B-TREE FOR ORDER BY
SCAN j
SEARCH h USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
```

2. `dynamic`

```
CO-ROUTINE j
MERGE (UNION ALL)
LEFT
MERGE (UNION ALL)
LEFT
MERGE (UNION ALL)
LEFT
CO-ROUTINE (subquery-1)
SEARCH j USING INDEX queuert_job_pending_idx (type_name=? AND priority=?)
USE TEMP B-TREE FOR LAST TERM OF ORDER BY
SCAN (subquery-1)
USE TEMP B-TREE FOR ORDER BY
RIGHT
CO-ROUTINE (subquery-3)
SEARCH j USING INDEX queuert_job_pending_idx (type_name=? AND priority=?)
USE TEMP B-TREE FOR LAST TERM OF ORDER BY
SCAN (subquery-3)
USE TEMP B-TREE FOR ORDER BY
RIGHT
MERGE (UNION ALL)
LEFT
MERGE (UNION ALL)
LEFT
CO-ROUTINE (subquery-5)
SEARCH j USING INDEX queuert_job_pending_idx (type_name=? AND priority=?)
USE TEMP B-TREE FOR LAST TERM OF ORDER BY
SCAN (subquery-5)
USE TEMP B-TREE FOR ORDER BY
RIGHT
CO-ROUTINE (subquery-7)
SEARCH j USING INDEX queuert_job_pending_idx (type_name=? AND priority=?)
USE TEMP B-TREE FOR LAST TERM OF ORDER BY
SCAN (subquery-7)
USE TEMP B-TREE FOR ORDER BY
RIGHT
CO-ROUTINE (subquery-9)
SEARCH j USING INDEX queuert_job_pending_idx (type_name=? AND priority=?)
USE TEMP B-TREE FOR LAST TERM OF ORDER BY
SCAN (subquery-9)
USE TEMP B-TREE FOR ORDER BY
RIGHT
MERGE (UNION ALL)
LEFT
MERGE (UNION ALL)
LEFT
MERGE (UNION ALL)
LEFT
CO-ROUTINE (subquery-11)
SEARCH j USING INDEX queuert_job_pending_idx (type_name=? AND priority=?)
USE TEMP B-TREE FOR LAST TERM OF ORDER BY
SCAN (subquery-11)
USE TEMP B-TREE FOR ORDER BY
RIGHT
CO-ROUTINE (subquery-13)
SEARCH j USING INDEX queuert_job_pending_idx (type_name=? AND priority=?)
USE TEMP B-TREE FOR LAST TERM OF ORDER BY
SCAN (subquery-13)
USE TEMP B-TREE FOR ORDER BY
RIGHT
CO-ROUTINE (subquery-15)
SEARCH j USING INDEX queuert_job_pending_idx (type_name=? AND priority=?)
USE TEMP B-TREE FOR LAST TERM OF ORDER BY
SCAN (subquery-15)
USE TEMP B-TREE FOR ORDER BY
RIGHT
MERGE (UNION ALL)
LEFT
MERGE (UNION ALL)
LEFT
CO-ROUTINE (subquery-17)
SEARCH j USING INDEX queuert_job_pending_idx (type_name=? AND priority=?)
USE TEMP B-TREE FOR LAST TERM OF ORDER BY
SCAN (subquery-17)
USE TEMP B-TREE FOR ORDER BY
RIGHT
CO-ROUTINE (subquery-19)
SEARCH j USING INDEX queuert_job_pending_idx (type_name=? AND priority=?)
USE TEMP B-TREE FOR LAST TERM OF ORDER BY
SCAN (subquery-19)
USE TEMP B-TREE FOR ORDER BY
RIGHT
CO-ROUTINE (subquery-21)
SEARCH j USING INDEX queuert_job_pending_idx (type_name=? AND priority=?)
USE TEMP B-TREE FOR LAST TERM OF ORDER BY
SCAN (subquery-21)
USE TEMP B-TREE FOR ORDER BY
SCAN j
SEARCH h USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
```

## listJobs/blocked/default

1. `dynamic`

```
CO-ROUTINE j
CO-ROUTINE (subquery-1)
SEARCH j USING INDEX queuert_job_blocked_idx (type_name=?)
USE TEMP B-TREE FOR LAST TERM OF ORDER BY
SCAN (subquery-1)
SCAN j
SEARCH h USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
```

## listJobs/blocked/fromTo

1. `dynamic`

```
CO-ROUTINE j
CO-ROUTINE (subquery-1)
SEARCH j USING INDEX queuert_job_blocked_idx (type_name=? AND scheduled_at>? AND scheduled_at<?)
USE TEMP B-TREE FOR LAST TERM OF ORDER BY
SCAN (subquery-1)
SCAN j
SEARCH h USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
```

## listJobs/blocked/orderByCreatedAt

1. `dynamic`

```
CO-ROUTINE j
CO-ROUTINE (subquery-1)
SEARCH j USING INDEX queuert_job_idx (type_name=?)
USE TEMP B-TREE FOR LAST TERM OF ORDER BY
SCAN (subquery-1)
SCAN j
SEARCH h USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
```

## listJobs/blocked/cursor

1. `dynamic`

```
CO-ROUTINE j
CO-ROUTINE (subquery-1)
SEARCH j USING INDEX queuert_job_blocked_idx (type_name=?)
USE TEMP B-TREE FOR LAST TERM OF ORDER BY
SCAN (subquery-1)
SCAN j
SEARCH h USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
```

2. `dynamic`

```
CO-ROUTINE j
CO-ROUTINE (subquery-1)
SEARCH j USING INDEX queuert_job_blocked_idx (type_name=?)
USE TEMP B-TREE FOR LAST TERM OF ORDER BY
SCAN (subquery-1)
SCAN j
SEARCH h USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
```

## listJobs/running/default

1. `dynamic`

```
CO-ROUTINE j
CO-ROUTINE (subquery-1)
SEARCH j USING INDEX queuert_job_running_idx (type_name=?)
USE TEMP B-TREE FOR LAST TERM OF ORDER BY
SCAN (subquery-1)
SCAN j
SEARCH h USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
```

## listJobs/running/orderByCreatedAt

1. `dynamic`

```
CO-ROUTINE j
CO-ROUTINE (subquery-1)
SEARCH j USING INDEX queuert_job_idx (type_name=?)
USE TEMP B-TREE FOR LAST TERM OF ORDER BY
SCAN (subquery-1)
SCAN j
SEARCH h USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
```

## listJobs/running/cursor

1. `dynamic`

```
CO-ROUTINE j
CO-ROUTINE (subquery-1)
SEARCH j USING INDEX queuert_job_running_idx (type_name=?)
USE TEMP B-TREE FOR LAST TERM OF ORDER BY
SCAN (subquery-1)
SCAN j
SEARCH h USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
```

2. `dynamic`

```
CO-ROUTINE j
CO-ROUTINE (subquery-1)
SEARCH j USING INDEX queuert_job_running_idx (type_name=?)
USE TEMP B-TREE FOR LAST TERM OF ORDER BY
SCAN (subquery-1)
SCAN j
SEARCH h USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
```

## listJobs/completed/default

1. `dynamic`

```
CO-ROUTINE j
CO-ROUTINE (subquery-1)
SEARCH j USING INDEX queuert_job_completed_idx (type_name=?)
USE TEMP B-TREE FOR LAST TERM OF ORDER BY
SCAN (subquery-1)
SCAN j
SEARCH h USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
```

## listJobs/completed/orderByCreatedAt

1. `dynamic`

```
CO-ROUTINE j
CO-ROUTINE (subquery-1)
SEARCH j USING INDEX queuert_job_idx (type_name=?)
USE TEMP B-TREE FOR LAST TERM OF ORDER BY
SCAN (subquery-1)
SCAN j
SEARCH h USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
```

## listJobs/completed/cursor

1. `dynamic`

```
CO-ROUTINE j
CO-ROUTINE (subquery-1)
SEARCH j USING INDEX queuert_job_completed_idx (type_name=?)
USE TEMP B-TREE FOR LAST TERM OF ORDER BY
SCAN (subquery-1)
SCAN j
SEARCH h USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
```

2. `dynamic`

```
CO-ROUTINE j
CO-ROUTINE (subquery-1)
SEARCH j USING INDEX queuert_job_completed_idx (type_name=?)
USE TEMP B-TREE FOR LAST TERM OF ORDER BY
SCAN (subquery-1)
SCAN j
SEARCH h USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
```

## listJobs/failing/default

1. `dynamic`

```
CO-ROUTINE j
CO-ROUTINE (subquery-1)
SEARCH j USING INDEX queuert_job_failing_idx (type_name=?)
USE TEMP B-TREE FOR LAST TERM OF ORDER BY
SCAN (subquery-1)
SCAN j
SEARCH h USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
```

## listJobs/failing/sparse

1. `dynamic`

```
CO-ROUTINE j
CO-ROUTINE (subquery-1)
SEARCH j USING INDEX queuert_job_failing_idx (type_name=?)
USE TEMP B-TREE FOR LAST TERM OF ORDER BY
SCAN (subquery-1)
SCAN j
SEARCH h USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
```

## listJobs/failing/pending

1. `dynamic`

```
CO-ROUTINE j
CO-ROUTINE (subquery-1)
SEARCH j USING INDEX queuert_job_failing_idx (type_name=?)
USE TEMP B-TREE FOR LAST TERM OF ORDER BY
SCAN (subquery-1)
SCAN j
SEARCH h USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
```

## listJobs/failing/running

1. `dynamic`

```
CO-ROUTINE j
CO-ROUTINE (subquery-1)
SEARCH j USING INDEX queuert_job_running_idx (type_name=?)
USE TEMP B-TREE FOR ORDER BY
SCAN (subquery-1)
SCAN j
SEARCH h USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
```

## listChains/noStatus/default

1. `dynamic`

```
CO-ROUTINE head_job
SEARCH head_job USING INDEX queuert_chain_idx (type_name=?)
USE TEMP B-TREE FOR LAST TERM OF ORDER BY
SCAN head_job
SEARCH tail_job USING INDEX queuert_chain_index_idx (chain_id=? AND chain_index=?) LEFT-JOIN
CORRELATED SCALAR SUBQUERY 2
SEARCH t USING COVERING INDEX queuert_chain_index_idx (chain_id=? AND chain_index>?)
```

## listChains/noStatus/nonBlocking

1. `dynamic`

```
CO-ROUTINE head_job
SEARCH head_job USING INDEX queuert_chain_idx (type_name=?)
USE TEMP B-TREE FOR LAST TERM OF ORDER BY
SCAN head_job
SEARCH tail_job USING INDEX queuert_chain_index_idx (chain_id=? AND chain_index=?) LEFT-JOIN
CORRELATED SCALAR SUBQUERY 2
SEARCH t USING COVERING INDEX queuert_chain_index_idx (chain_id=? AND chain_index>?)
```

## listChains/noStatus/blocking

1. `dynamic`

```
CO-ROUTINE head_job
SEARCH head_job USING INDEX queuert_chain_blocking_idx (type_name=?)
USE TEMP B-TREE FOR LAST TERM OF ORDER BY
SCAN head_job
SEARCH tail_job USING INDEX queuert_chain_index_idx (chain_id=? AND chain_index=?) LEFT-JOIN
CORRELATED SCALAR SUBQUERY 2
SEARCH t USING COVERING INDEX queuert_chain_index_idx (chain_id=? AND chain_index>?)
```

## listChains/noStatus/fromTo

1. `dynamic`

```
CO-ROUTINE head_job
SEARCH head_job USING INDEX queuert_chain_idx (type_name=? AND created_at>? AND created_at<?)
USE TEMP B-TREE FOR LAST TERM OF ORDER BY
SCAN head_job
SEARCH tail_job USING INDEX queuert_chain_index_idx (chain_id=? AND chain_index=?) LEFT-JOIN
CORRELATED SCALAR SUBQUERY 2
SEARCH t USING COVERING INDEX queuert_chain_index_idx (chain_id=? AND chain_index>?)
```

## listChains/noStatus/cursor

1. `dynamic`

```
CO-ROUTINE head_job
SEARCH head_job USING INDEX queuert_chain_idx (type_name=?)
USE TEMP B-TREE FOR LAST TERM OF ORDER BY
SCAN head_job
SEARCH tail_job USING INDEX queuert_chain_index_idx (chain_id=? AND chain_index=?) LEFT-JOIN
CORRELATED SCALAR SUBQUERY 2
SEARCH t USING COVERING INDEX queuert_chain_index_idx (chain_id=? AND chain_index>?)
```

2. `dynamic`

```
CO-ROUTINE head_job
SEARCH head_job USING INDEX queuert_chain_idx (type_name=?)
USE TEMP B-TREE FOR LAST TERM OF ORDER BY
SCAN head_job
SEARCH tail_job USING INDEX queuert_chain_index_idx (chain_id=? AND chain_index=?) LEFT-JOIN
CORRELATED SCALAR SUBQUERY 2
SEARCH t USING COVERING INDEX queuert_chain_index_idx (chain_id=? AND chain_index>?)
```

## listChains/running/default

1. `dynamic`

```
CO-ROUTINE head_job
SEARCH head_job USING INDEX queuert_chain_running_idx (type_name=?)
USE TEMP B-TREE FOR LAST TERM OF ORDER BY
SCAN head_job
SEARCH tail_job USING INDEX queuert_chain_index_idx (chain_id=? AND chain_index=?) LEFT-JOIN
CORRELATED SCALAR SUBQUERY 2
SEARCH t USING COVERING INDEX queuert_chain_index_idx (chain_id=? AND chain_index>?)
```

## listChains/running/nonBlocking

1. `dynamic`

```
CO-ROUTINE head_job
SEARCH head_job USING INDEX queuert_chain_running_idx (type_name=?)
USE TEMP B-TREE FOR LAST TERM OF ORDER BY
SCAN head_job
SEARCH tail_job USING INDEX queuert_chain_index_idx (chain_id=? AND chain_index=?) LEFT-JOIN
CORRELATED SCALAR SUBQUERY 2
SEARCH t USING COVERING INDEX queuert_chain_index_idx (chain_id=? AND chain_index>?)
```

## listChains/running/blocking

1. `dynamic`

```
CO-ROUTINE head_job
SEARCH head_job USING INDEX queuert_chain_blocking_idx (type_name=?)
USE TEMP B-TREE FOR LAST TERM OF ORDER BY
SCAN head_job
SEARCH tail_job USING INDEX queuert_chain_index_idx (chain_id=? AND chain_index=?) LEFT-JOIN
CORRELATED SCALAR SUBQUERY 2
SEARCH t USING COVERING INDEX queuert_chain_index_idx (chain_id=? AND chain_index>?)
```

## listChains/running/cursor

1. `dynamic`

```
CO-ROUTINE head_job
SEARCH head_job USING INDEX queuert_chain_running_idx (type_name=?)
USE TEMP B-TREE FOR LAST TERM OF ORDER BY
SCAN head_job
SEARCH tail_job USING INDEX queuert_chain_index_idx (chain_id=? AND chain_index=?) LEFT-JOIN
CORRELATED SCALAR SUBQUERY 2
SEARCH t USING COVERING INDEX queuert_chain_index_idx (chain_id=? AND chain_index>?)
```

2. `dynamic`

```
CO-ROUTINE head_job
SEARCH head_job USING INDEX queuert_chain_running_idx (type_name=?)
USE TEMP B-TREE FOR LAST TERM OF ORDER BY
SCAN head_job
SEARCH tail_job USING INDEX queuert_chain_index_idx (chain_id=? AND chain_index=?) LEFT-JOIN
CORRELATED SCALAR SUBQUERY 2
SEARCH t USING COVERING INDEX queuert_chain_index_idx (chain_id=? AND chain_index>?)
```

## listChains/running/overdue

1. `dynamic`

```
CO-ROUTINE head_job
SEARCH head_job USING INDEX queuert_chain_due_idx (type_name=? AND chain_due_since<?)
USE TEMP B-TREE FOR LAST TERM OF ORDER BY
SCAN head_job
SEARCH tail_job USING INDEX queuert_chain_index_idx (chain_id=? AND chain_index=?) LEFT-JOIN
CORRELATED SCALAR SUBQUERY 2
SEARCH t USING COVERING INDEX queuert_chain_index_idx (chain_id=? AND chain_index>?)
```

## listChains/running/overdueBlocking

1. `dynamic`

```
CO-ROUTINE head_job
SEARCH head_job USING INDEX queuert_chain_due_idx (type_name=? AND chain_due_since<?)
USE TEMP B-TREE FOR LAST TERM OF ORDER BY
SCAN head_job
SEARCH tail_job USING INDEX queuert_chain_index_idx (chain_id=? AND chain_index=?) LEFT-JOIN
CORRELATED SCALAR SUBQUERY 2
SEARCH t USING COVERING INDEX queuert_chain_index_idx (chain_id=? AND chain_index>?)
```

## listChains/completed/default

1. `dynamic`

```
CO-ROUTINE head_job
SEARCH head_job USING INDEX queuert_chain_completed_idx (type_name=?)
USE TEMP B-TREE FOR LAST TERM OF ORDER BY
SCAN head_job
SEARCH tail_job USING INDEX queuert_chain_index_idx (chain_id=? AND chain_index=?) LEFT-JOIN
CORRELATED SCALAR SUBQUERY 2
SEARCH t USING COVERING INDEX queuert_chain_index_idx (chain_id=? AND chain_index>?)
```

## listChains/completed/nonBlocking

1. `dynamic`

```
CO-ROUTINE head_job
SEARCH head_job USING INDEX queuert_chain_completed_idx (type_name=?)
USE TEMP B-TREE FOR LAST TERM OF ORDER BY
SCAN head_job
SEARCH tail_job USING INDEX queuert_chain_index_idx (chain_id=? AND chain_index=?) LEFT-JOIN
CORRELATED SCALAR SUBQUERY 2
SEARCH t USING COVERING INDEX queuert_chain_index_idx (chain_id=? AND chain_index>?)
```

## listChains/completed/blocking

1. `dynamic`

```
CO-ROUTINE head_job
SEARCH head_job USING INDEX queuert_chain_blocking_idx (type_name=?)
USE TEMP B-TREE FOR ORDER BY
SCAN head_job
SEARCH tail_job USING INDEX queuert_chain_index_idx (chain_id=? AND chain_index=?) LEFT-JOIN
CORRELATED SCALAR SUBQUERY 2
SEARCH t USING COVERING INDEX queuert_chain_index_idx (chain_id=? AND chain_index>?)
```

## listChains/completed/orderByCreatedAt

1. `dynamic`

```
CO-ROUTINE head_job
SEARCH head_job USING INDEX queuert_chain_idx (type_name=?)
USE TEMP B-TREE FOR LAST TERM OF ORDER BY
SCAN head_job
SEARCH tail_job USING INDEX queuert_chain_index_idx (chain_id=? AND chain_index=?) LEFT-JOIN
CORRELATED SCALAR SUBQUERY 2
SEARCH t USING COVERING INDEX queuert_chain_index_idx (chain_id=? AND chain_index>?)
```

## listChains/completed/orderByCompletedAt

1. `dynamic`

```
CO-ROUTINE head_job
SEARCH head_job USING INDEX queuert_chain_completed_idx (type_name=?)
USE TEMP B-TREE FOR LAST TERM OF ORDER BY
SCAN head_job
SEARCH tail_job USING INDEX queuert_chain_index_idx (chain_id=? AND chain_index=?) LEFT-JOIN
CORRELATED SCALAR SUBQUERY 2
SEARCH t USING COVERING INDEX queuert_chain_index_idx (chain_id=? AND chain_index>?)
```

## listChains/completed/cursor

1. `dynamic`

```
CO-ROUTINE head_job
SEARCH head_job USING INDEX queuert_chain_completed_idx (type_name=?)
USE TEMP B-TREE FOR LAST TERM OF ORDER BY
SCAN head_job
SEARCH tail_job USING INDEX queuert_chain_index_idx (chain_id=? AND chain_index=?) LEFT-JOIN
CORRELATED SCALAR SUBQUERY 2
SEARCH t USING COVERING INDEX queuert_chain_index_idx (chain_id=? AND chain_index>?)
```

2. `dynamic`

```
CO-ROUTINE head_job
SEARCH head_job USING INDEX queuert_chain_completed_idx (type_name=?)
USE TEMP B-TREE FOR LAST TERM OF ORDER BY
SCAN head_job
SEARCH tail_job USING INDEX queuert_chain_index_idx (chain_id=? AND chain_index=?) LEFT-JOIN
CORRELATED SCALAR SUBQUERY 2
SEARCH t USING COVERING INDEX queuert_chain_index_idx (chain_id=? AND chain_index>?)
```

## listChains/completed/orderByCreatedAtCursor

1. `dynamic`

```
CO-ROUTINE head_job
SEARCH head_job USING INDEX queuert_chain_idx (type_name=?)
USE TEMP B-TREE FOR LAST TERM OF ORDER BY
SCAN head_job
SEARCH tail_job USING INDEX queuert_chain_index_idx (chain_id=? AND chain_index=?) LEFT-JOIN
CORRELATED SCALAR SUBQUERY 2
SEARCH t USING COVERING INDEX queuert_chain_index_idx (chain_id=? AND chain_index>?)
```

2. `dynamic`

```
CO-ROUTINE head_job
SEARCH head_job USING INDEX queuert_chain_idx (type_name=?)
USE TEMP B-TREE FOR LAST TERM OF ORDER BY
SCAN head_job
SEARCH tail_job USING INDEX queuert_chain_index_idx (chain_id=? AND chain_index=?) LEFT-JOIN
CORRELATED SCALAR SUBQUERY 2
SEARCH t USING COVERING INDEX queuert_chain_index_idx (chain_id=? AND chain_index>?)
```

## listChains/completed/orderByCompletedAtCursor

1. `dynamic`

```
CO-ROUTINE head_job
SEARCH head_job USING INDEX queuert_chain_completed_idx (type_name=?)
USE TEMP B-TREE FOR LAST TERM OF ORDER BY
SCAN head_job
SEARCH tail_job USING INDEX queuert_chain_index_idx (chain_id=? AND chain_index=?) LEFT-JOIN
CORRELATED SCALAR SUBQUERY 2
SEARCH t USING COVERING INDEX queuert_chain_index_idx (chain_id=? AND chain_index>?)
```

2. `dynamic`

```
CO-ROUTINE head_job
SEARCH head_job USING INDEX queuert_chain_completed_idx (type_name=?)
USE TEMP B-TREE FOR LAST TERM OF ORDER BY
SCAN head_job
SEARCH tail_job USING INDEX queuert_chain_index_idx (chain_id=? AND chain_index=?) LEFT-JOIN
CORRELATED SCALAR SUBQUERY 2
SEARCH t USING COVERING INDEX queuert_chain_index_idx (chain_id=? AND chain_index>?)
```

## listChainJobs/default

1. `dynamic`

```
SEARCH h USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
MULTI-INDEX OR
INDEX 1
SEARCH j USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
INDEX 2
SEARCH j USING INDEX queuert_chain_index_idx (chain_id=? AND chain_index>?)
USE TEMP B-TREE FOR ORDER BY
```

## listChainJobs/cursor

1. `dynamic`

```
SEARCH h USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
MULTI-INDEX OR
INDEX 1
SEARCH j USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
INDEX 2
SEARCH j USING INDEX queuert_chain_index_idx (chain_id=? AND chain_index>?)
USE TEMP B-TREE FOR ORDER BY
```

2. `dynamic`

```
SEARCH c USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
SEARCH h USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
MULTI-INDEX OR
INDEX 1
SEARCH j USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
INDEX 2
SEARCH j USING INDEX queuert_chain_index_idx (chain_id=? AND chain_index>?)
USE TEMP B-TREE FOR ORDER BY
```

## listBlockedJobs/default

1. `dynamic`

```
CO-ROUTINE j
SEARCH j USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
LIST SUBQUERY 1
SEARCH jb USING INDEX queuert_job_blocker_chain_idx (blocked_by_chain_id=?)
USE TEMP B-TREE FOR ORDER BY
SCAN j
SEARCH h USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
```

## listBlockedJobs/cursor

1. `dynamic`

```
CO-ROUTINE j
SEARCH j USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
LIST SUBQUERY 1
SEARCH jb USING INDEX queuert_job_blocker_chain_idx (blocked_by_chain_id=?)
USE TEMP B-TREE FOR ORDER BY
SCAN j
SEARCH h USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
```

2. `dynamic`

```
CO-ROUTINE j
SEARCH j USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
LIST SUBQUERY 1
SEARCH jb USING INDEX queuert_job_blocker_chain_idx (blocked_by_chain_id=?)
USE TEMP B-TREE FOR ORDER BY
SCAN j
SEARCH h USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
```

## listWorkers/default

1. `dynamic`

```
SCAN w USING INDEX queuert_worker_idx
CORRELATED SCALAR SUBQUERY 1
SCAN json_each VIRTUAL TABLE INDEX 1:
USE TEMP B-TREE FOR LAST TERM OF ORDER BY
```

## listWorkers/typeName

1. `dynamic`

```
SCAN w USING INDEX queuert_worker_idx
CORRELATED SCALAR SUBQUERY 1
SCAN json_each VIRTUAL TABLE INDEX 1:
USE TEMP B-TREE FOR LAST TERM OF ORDER BY
```

## listWorkers/expired

1. `dynamic`

```
SCAN w USING INDEX queuert_worker_idx
CORRELATED SCALAR SUBQUERY 1
SCAN json_each VIRTUAL TABLE INDEX 1:
USE TEMP B-TREE FOR LAST TERM OF ORDER BY
```

## listWorkers/cursor

1. `dynamic`

```
SCAN w USING INDEX queuert_worker_idx
CORRELATED SCALAR SUBQUERY 1
SCAN json_each VIRTUAL TABLE INDEX 1:
USE TEMP B-TREE FOR LAST TERM OF ORDER BY
```

2. `dynamic`

```
SCAN w USING INDEX queuert_worker_idx
CORRELATED SCALAR SUBQUERY 1
SCAN json_each VIRTUAL TABLE INDEX 1:
USE TEMP B-TREE FOR LAST TERM OF ORDER BY
```

## listWorkerJobs/default

1. `dynamic`

```
CO-ROUTINE j
SEARCH j USING INDEX queuert_job_attempt_by_idx (attempt_by=?)
USE TEMP B-TREE FOR LAST TERM OF ORDER BY
SCAN j
SEARCH h USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
```

## listWorkerJobs/cursor

1. `dynamic`

```
CO-ROUTINE j
SEARCH j USING INDEX queuert_job_attempt_by_idx (attempt_by=?)
USE TEMP B-TREE FOR LAST TERM OF ORDER BY
SCAN j
SEARCH h USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
```

2. `dynamic`

```
CO-ROUTINE j
SEARCH j USING INDEX queuert_job_attempt_by_idx (attempt_by=?)
USE TEMP B-TREE FOR LAST TERM OF ORDER BY
SCAN j
SEARCH h USING INDEX sqlite_autoindex_queuert_job_1 (id=?)
```

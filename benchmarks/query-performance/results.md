# Query performance

Last run 2026-11-28 · commit 15cc7d33 · load average 4.88 · In-process at scale 100

## Operational queries, p50 (ms)

| Query                              | PostgreSQL | SQLite | MySQL | MariaDB | Redis | In-process |
| ---------------------------------- | ---------: | -----: | ----: | ------: | ----: | ---------: |
| getChains/default                  |       0.29 |   0.04 |  0.92 |    0.37 |  0.62 |       0.00 |
| getChains/lock                     |       0.71 |   0.02 |  1.36 |    0.98 |  0.56 |       0.00 |
| getChains/batch100                 |       0.72 |   0.21 |  0.84 |    0.83 |  1.14 |       0.01 |
| getChains/lockBatch100             |       1.11 |   0.19 |  1.29 |    1.71 |  1.63 |       0.01 |
| getChainTails/default              |       0.24 |   0.01 |  0.62 |    0.22 |  0.54 |       0.00 |
| getChainTails/lock                 |       0.69 |   0.02 |  1.26 |    0.78 |  0.61 |       0.00 |
| getChainTails/batch100             |       0.65 |   0.20 |  1.22 |    0.80 |  0.95 |       0.02 |
| getChainTails/lockBatch100         |       1.14 |   0.20 |  2.04 |    1.61 |  1.47 |       0.02 |
| getChainTails/lockBlockers         |       1.36 |   0.01 |  1.71 |    1.71 |  0.31 |       0.00 |
| getChainTails/lockBlockersBatch100 |       2.73 |   0.20 |  5.57 |    4.14 |  1.18 |       0.02 |
| getJobs/default                    |       0.33 |   0.02 |  0.26 |    0.32 |  0.16 |       0.00 |
| getJobs/lock                       |       0.72 |   0.02 |  1.05 |    1.05 |  0.29 |       0.00 |
| getJobs/batch100                   |       0.62 |   0.19 |  0.67 |    0.61 |  0.57 |       0.01 |
| getJobs/lockBatch100               |       1.89 |   0.18 |  2.26 |    1.81 |  0.99 |       0.01 |
| getWorkers/default                 |       0.22 |   0.01 |  0.24 |    0.22 |  0.17 |       0.00 |
| getWorkers/lock                    |       0.98 |   0.01 |  0.66 |    0.63 |  0.15 |       0.00 |
| getWorkers/batch100                |       0.34 |   0.05 |  0.33 |    0.29 |  0.41 |       0.03 |
| getWorkers/lockBatch100            |       1.12 |   0.05 |  0.74 |    0.73 |  0.39 |       0.03 |
| createJobs/default                 |       1.90 |   0.03 |  1.31 |    1.27 |  0.23 |       0.01 |
| createJobs/deduplication           |       0.82 |   0.03 |  0.66 |    0.60 |  0.45 |       0.00 |
| createJobs/batch100                |       3.43 |   0.76 |  4.81 |    4.21 |  2.19 |       0.13 |
| createJobs/deduplicationBatch100   |       1.16 |   0.31 |  2.17 |    1.60 |  1.66 |       0.03 |
| continueJobs/default               |       0.79 |   0.06 |  1.86 |    1.49 |  0.44 |       0.01 |
| continueJobs/batch100              |       5.93 |   1.75 | 10.08 |    8.73 |  4.46 |       0.11 |
| addJobsBlockers/default            |       1.44 |   0.05 |  1.71 |    1.84 |  0.60 |       0.00 |
| addJobsBlockers/batch100           |       3.28 |   1.12 |  4.79 |    5.88 |  3.80 |       0.08 |
| getJobsBlockers/default            |       0.30 |   0.02 |  0.26 |    0.51 |  0.52 |       0.00 |
| getJobsBlockers/manyBlockers       |       0.83 |   0.22 |  0.83 |    1.54 |  1.26 |       0.00 |
| getJobsBlockers/batch100           |       0.72 |   0.21 |  0.83 |    1.29 |  1.00 |       0.01 |
| unblockJobs/default                |       0.84 |   0.07 |  1.74 |    1.49 |  0.53 |       0.00 |
| unblockJobs/batch100               |       3.36 |   0.51 |  4.82 |    3.86 |  3.76 |       0.05 |
| startWorker/default                |       0.36 |   0.01 |  1.01 |    0.81 |  0.38 |       0.00 |
| startWorker/batch100               |       0.57 |   0.02 |  0.96 |    0.90 |  0.68 |       0.01 |
| extendWorkerLease/default          |       0.33 |   0.01 |  1.36 |    1.19 |  0.31 |       0.00 |
| stopWorker/default                 |       0.27 |   0.01 |  1.15 |    1.02 |  0.30 |       0.00 |
| startJobAttempts/default           |       0.37 |   0.03 |  2.33 |    1.48 |  0.19 |       0.00 |
| startJobAttempts/limit100          |       2.95 |   0.93 |  4.80 |    5.01 |  1.48 |       0.07 |
| startJobAttempts/batchLimit10      |       2.70 |   0.95 |  4.85 |    5.38 |  1.48 |       0.06 |
| startJobAttempts/batch100          |       1.25 |   0.16 |  3.73 |    4.54 |  0.44 |       0.02 |
| completeJobs/default               |       0.79 |   0.04 |  1.48 |    1.37 |  0.36 |       0.00 |
| completeJobs/batch100              |       4.90 |   1.02 |  5.15 |    5.64 |  3.73 |       0.05 |
| getStartAttemptDelayMs/default     |       0.70 |   0.01 |  0.58 |    0.88 |  0.40 |       0.00 |
| getStartAttemptDelayMs/batch100    |       0.62 |   0.03 |  2.56 |    2.74 |  1.01 |       0.01 |
| rescheduleJobs/default             |       0.48 |   0.02 |  1.95 |    1.51 |  0.34 |       0.00 |
| rescheduleJobs/batch100            |       3.11 |   0.83 |  5.07 |    4.53 |  3.11 |       0.06 |
| deleteChains/default               |       0.93 |   0.05 |  1.36 |    1.17 |  0.70 |       0.01 |
| deleteChains/multiJob              |       0.81 |   0.04 |  1.39 |    1.13 |  0.82 |       0.00 |
| deleteChains/batch100              |       2.21 |   0.82 |  4.50 |    3.61 |  2.86 |       0.04 |

## Type discovery & counts, p50 (ms)

| Query                       | PostgreSQL | SQLite | MySQL | MariaDB | Redis | In-process |
| --------------------------- | ---------: | -----: | ----: | ------: | ----: | ---------: |
| getChainTypeNames/default   |       0.42 |   0.03 |  0.32 |    0.37 |  0.22 |       0.01 |
| getJobTypeNames/default     |       0.50 |   0.03 |  0.23 |    0.39 |  0.22 |       0.01 |
| countChains/default         |       2.06 |   0.65 |  4.41 |    5.78 |  0.17 |       0.00 |
| countChains/overdue         |       1.36 |   0.58 |  4.58 |    5.37 |  0.16 |       0.46 |
| countChains/batch100        |       3.76 |   0.89 |  2.32 |    2.53 |  0.29 |       0.02 |
| countChains/overdueBatch100 |       4.40 |   1.24 |  3.77 |    3.87 |  0.28 |       0.13 |
| countJobs/default           |       1.94 |   0.70 |  4.39 |    5.39 |  0.17 |       0.00 |
| countJobs/failing           |       1.47 |   0.56 |  1.29 |    1.48 |  0.15 |       0.08 |
| countJobs/due               |       1.26 |   0.55 |  4.14 |    4.94 |  0.15 |       0.90 |
| countJobs/batch100          |       3.29 |   0.75 |  2.44 |    2.44 |  0.29 |       0.02 |
| countJobs/failingBatch100   |       4.66 |   1.45 |  2.83 |    2.97 |  7.54 |       0.08 |
| countWorkers/default        |       0.23 |   0.03 |  0.29 |    0.34 |  0.13 |       0.12 |
| countWorkers/typeName       |       0.36 |   0.26 |  1.30 |    1.64 |  0.14 |       0.12 |
| countWorkers/batch100       |       3.26 |   5.27 |  1.37 |    1.87 |  0.27 |       0.11 |
| countWorkerJobs/default     |       0.33 |   0.04 |  0.38 |    0.27 |  0.13 |       0.00 |
| countWorkerJobs/batch100    |       3.23 |   0.64 |  1.97 |    1.89 |  0.28 |       0.03 |

## List chains, p50 (ms)

| Query                                         | PostgreSQL | SQLite | MySQL | MariaDB | Redis | In-process |
| --------------------------------------------- | ---------: | -----: | ----: | ------: | ----: | ---------: |
| listChains/noStatus/default                   |       0.41 |   0.15 |  0.42 |    0.65 |  0.55 |       0.01 |
| listChains/noStatus/nonBlocking               |       0.51 |   0.15 |  0.42 |    0.62 |  0.90 |       0.01 |
| listChains/noStatus/blocking                  |       0.25 |   0.09 |  0.26 |    0.35 |  0.13 |       0.00 |
| listChains/noStatus/fromTo                    |       0.41 |   0.16 |  0.45 |    0.64 |  0.54 |       0.01 |
| listChains/noStatus/cursor                    |       0.74 |   0.30 |  0.72 |    0.99 |  1.05 |       0.01 |
| listChains/running/default                    |       0.41 |   0.16 |  0.40 |    0.65 |  0.53 |       0.01 |
| listChains/running/nonBlocking                |       0.51 |   0.16 |  0.43 |    0.59 |  0.86 |       0.01 |
| listChains/running/blocking                   |       0.26 |   0.09 |  0.24 |    0.35 |  0.13 |       0.00 |
| listChains/running/cursor                     |       0.77 |   0.29 |  0.68 |    1.34 |  1.09 |       0.02 |
| listChains/running/overdue                    |       0.52 |   0.21 |  0.51 |    1.06 |  0.77 |       0.01 |
| listChains/completed/default                  |       0.42 |   0.17 |  0.41 |    0.82 |  0.55 |       0.01 |
| listChains/completed/nonBlocking              |       0.53 |   0.17 |  0.43 |    0.65 |  0.90 |       0.01 |
| listChains/completed/blocking                 |       0.27 |   0.09 |  0.24 |    0.43 |  0.13 |       0.00 |
| listChains/completed/orderByCreatedAt         |       0.39 |   0.17 |  0.41 |    0.65 |  0.55 |       0.01 |
| listChains/completed/orderByCompletedAt       |       0.39 |   0.17 |  0.40 |    0.67 |  0.54 |       0.01 |
| listChains/completed/cursor                   |       0.75 |   0.30 |  0.95 |    1.21 |  1.09 |       0.01 |
| listChains/completed/orderByCreatedAtCursor   |       0.75 |   0.30 |  0.84 |    1.15 |  1.09 |       0.01 |
| listChains/completed/orderByCompletedAtCursor |       0.74 |   0.29 |  0.89 |    0.87 |  1.10 |       0.01 |

## List jobs, p50 (ms)

| Query                               | PostgreSQL | SQLite | MySQL | MariaDB | Redis | In-process |
| ----------------------------------- | ---------: | -----: | ----: | ------: | ----: | ---------: |
| listJobs/noStatus/default           |       0.69 |   0.13 |  0.87 |    0.78 |  0.38 |       0.01 |
| listJobs/noStatus/fromTo            |       0.50 |   0.13 |  0.58 |    0.65 |  0.39 |       0.01 |
| listJobs/noStatus/cursor            |       0.88 |   0.23 |  0.82 |    1.04 |  0.81 |       0.02 |
| listJobs/pending/default            |       0.47 |   0.12 |  0.43 |    0.45 |  0.38 |       0.01 |
| listJobs/pending/fromTo             |       0.49 |   0.13 |  0.46 |    0.46 |  0.38 |       0.01 |
| listJobs/pending/orderByCreatedAt   |       0.43 |   0.12 |  0.47 |    0.43 |  0.37 |       0.01 |
| listJobs/pending/cursor             |       0.79 |   0.23 |  0.68 |    0.66 |  0.80 |       0.02 |
| listJobs/blocked/default            |       0.43 |   0.12 |  0.41 |    0.37 |  0.38 |       0.01 |
| listJobs/blocked/fromTo             |       0.44 |   0.14 |  0.40 |    0.30 |  0.38 |       0.01 |
| listJobs/blocked/orderByCreatedAt   |       0.43 |   0.13 |  0.37 |    0.40 |  0.38 |       0.01 |
| listJobs/blocked/cursor             |       0.79 |   0.23 |  0.57 |    0.64 |  0.79 |       0.01 |
| listJobs/running/default            |       0.46 |   0.20 |  0.33 |    0.31 |  0.38 |       0.01 |
| listJobs/running/orderByCreatedAt   |       0.45 |   0.13 |  0.32 |    0.33 |  0.38 |       0.01 |
| listJobs/running/cursor             |       6.53 |   0.39 |  0.53 |    0.56 |  0.80 |       0.01 |
| listJobs/completed/default          |       0.67 |   0.14 |  0.32 |    0.31 |  0.37 |       0.01 |
| listJobs/completed/orderByCreatedAt |       0.64 |   0.13 |  0.34 |    0.45 |  0.38 |       0.01 |
| listJobs/completed/cursor           |       0.78 |   0.25 |  0.58 |    0.56 |  0.86 |       0.01 |
| listJobs/failing/default            |       0.43 |   0.13 |  0.33 |    0.39 |  0.36 |       0.00 |
| listJobs/failing/sparse             |       0.39 |   0.11 |  0.31 |    0.34 |  1.22 |       0.00 |
| listJobs/failing/pending            |       0.42 |   0.13 |  0.34 |    0.40 |  1.41 |       0.01 |
| listJobs/failing/running            |       0.76 |   0.06 |  0.22 |    0.24 |  0.73 |       0.00 |

## List chain jobs & blocked jobs, p50 (ms)

| Query                   | PostgreSQL | SQLite |  MySQL | MariaDB | Redis | In-process |
| ----------------------- | ---------: | -----: | -----: | ------: | ----: | ---------: |
| listChainJobs/default   |       1.47 |   0.53 |   0.32 |    0.65 |  0.37 |       0.01 |
| listChainJobs/cursor    |       3.75 |   1.07 |   0.54 |    1.16 |  0.93 |       0.01 |
| listBlockedJobs/default |      92.57 | 124.01 | 137.26 |  105.92 |  0.38 |       0.01 |
| listBlockedJobs/cursor  |     196.79 | 246.73 | 266.93 |  219.13 |  0.80 |       0.01 |

## List workers & worker jobs, p50 (ms)

| Query                  | PostgreSQL | SQLite | MySQL | MariaDB | Redis | In-process |
| ---------------------- | ---------: | -----: | ----: | ------: | ----: | ---------: |
| listWorkers/default    |       0.52 |   0.05 |  0.33 |    0.37 |  0.35 |       0.03 |
| listWorkers/typeName   |       0.38 |   0.09 |  0.69 |    0.35 |  0.27 |       0.01 |
| listWorkers/expired    |       0.22 |   0.03 |  0.23 |    0.23 |  3.45 |       0.00 |
| listWorkers/cursor     |       0.53 |   0.08 |  0.44 |    0.50 |  1.39 |       0.05 |
| listWorkerJobs/default |       0.38 |   0.09 |  0.27 |    0.31 |  0.46 |       0.00 |
| listWorkerJobs/cursor  |       0.69 |   0.17 |  0.54 |    0.63 |  0.87 |       0.01 |

## Operational queries, max (ms)

| Query                              | PostgreSQL | SQLite | MySQL | MariaDB | Redis | In-process |
| ---------------------------------- | ---------: | -----: | ----: | ------: | ----: | ---------: |
| getChains/default                  |       0.36 |   0.06 |  1.08 |    0.85 |  0.87 |       0.10 |
| getChains/lock                     |       0.82 |   0.03 |  1.40 |    1.21 |  0.85 |       0.03 |
| getChains/batch100                 |       0.80 |   0.23 |  0.98 |    0.89 |  1.26 |       0.09 |
| getChains/lockBatch100             |       1.15 |   0.19 |  2.58 |    3.27 |  4.17 |       0.03 |
| getChainTails/default              |       0.28 |   0.02 |  0.64 |    0.25 |  0.59 |       0.04 |
| getChainTails/lock                 |       0.74 |   0.02 |  2.12 |    0.81 |  0.66 |       0.02 |
| getChainTails/batch100             |       0.70 |   0.21 |  1.86 |    0.85 |  0.98 |       0.04 |
| getChainTails/lockBatch100         |       1.19 |   0.22 |  2.87 |    1.68 |  1.55 |       0.03 |
| getChainTails/lockBlockers         |       1.56 |   0.01 |  2.78 |    1.81 |  0.33 |       0.02 |
| getChainTails/lockBlockersBatch100 |       2.99 |   0.21 |  6.26 |    6.69 |  1.25 |       0.10 |
| getJobs/default                    |       0.43 |   0.03 |  0.38 |    0.41 |  0.18 |       0.02 |
| getJobs/lock                       |       0.81 |   0.02 |  1.79 |    1.60 |  0.30 |       0.02 |
| getJobs/batch100                   |       1.31 |   0.22 |  1.44 |    0.65 |  2.12 |       0.05 |
| getJobs/lockBatch100               |       2.63 |   0.18 |  2.92 |    2.61 |  1.07 |       0.03 |
| getWorkers/default                 |       0.25 |   0.02 |  1.08 |    0.26 |  0.19 |       0.03 |
| getWorkers/lock                    |       1.06 |   0.01 |  1.54 |    0.68 |  0.16 |       0.02 |
| getWorkers/batch100                |       0.44 |   0.06 |  0.76 |    0.31 |  0.43 |       0.08 |
| getWorkers/lockBatch100            |       1.24 |   0.06 |  1.13 |    0.79 |  0.42 |       0.05 |
| createJobs/default                 |       2.24 |   0.09 |  2.14 |    3.31 |  0.29 |       0.04 |
| createJobs/deduplication           |       1.44 |   0.13 |  0.84 |    0.76 |  0.54 |       0.03 |
| createJobs/batch100                |      24.36 |   0.82 |  6.36 |    6.83 |  3.18 |       0.18 |
| createJobs/deduplicationBatch100   |       1.48 |   0.41 |  2.68 |    1.66 |  3.29 |       0.21 |
| continueJobs/default               |       0.93 |   0.11 |  2.91 |    1.69 |  0.89 |       0.03 |
| continueJobs/batch100              |       6.58 |   1.89 | 15.18 |   10.61 |  5.18 |       0.17 |
| addJobsBlockers/default            |       2.03 |   0.06 |  2.71 |    3.60 |  0.61 |       0.03 |
| addJobsBlockers/batch100           |       3.39 |   1.16 |  6.07 |    9.80 |  4.69 |       0.13 |
| getJobsBlockers/default            |       0.38 |   0.04 |  0.27 |    0.63 |  0.60 |       0.04 |
| getJobsBlockers/manyBlockers       |       0.91 |   2.37 |  0.87 |    1.77 |  1.32 |       0.02 |
| getJobsBlockers/batch100           |       0.81 |   0.21 |  0.92 |    1.46 |  2.62 |       0.07 |
| unblockJobs/default                |       1.05 |   0.12 |  2.33 |    1.65 |  0.89 |       0.02 |
| unblockJobs/batch100               |       3.85 |   0.55 | 21.46 |    6.38 |  4.50 |       0.06 |
| startWorker/default                |       0.44 |   0.01 |  3.23 |    0.87 |  0.40 |       0.01 |
| startWorker/batch100               |       1.56 |   0.03 |  2.41 |    1.36 |  0.72 |       0.04 |
| extendWorkerLease/default          |       0.39 |   0.01 |  1.63 |    1.47 |  0.36 |       0.02 |
| stopWorker/default                 |       0.30 |   0.01 |  1.98 |    1.09 |  0.31 |       0.03 |
| startJobAttempts/default           |       0.41 |   0.03 |  2.66 |    1.60 |  0.23 |       0.02 |
| startJobAttempts/limit100          |       3.59 |   1.00 |  6.44 |    5.84 |  1.49 |       0.08 |
| startJobAttempts/batchLimit10      |       4.96 |   0.98 |  5.20 |    6.15 |  1.66 |       0.07 |
| startJobAttempts/batch100          |       1.60 |   0.19 |  4.27 |    4.94 |  0.46 |       0.09 |
| completeJobs/default               |       0.90 |   0.04 |  3.00 |    1.53 |  0.42 |       0.03 |
| completeJobs/batch100              |       5.45 |   1.10 | 13.69 |    8.51 |  4.50 |       0.07 |
| getStartAttemptDelayMs/default     |       0.86 |   0.02 |  0.61 |    1.03 |  0.44 |       0.06 |
| getStartAttemptDelayMs/batch100    |       0.69 |   0.04 |  2.80 |    3.45 |  1.26 |       0.04 |
| rescheduleJobs/default             |       0.53 |   0.03 | 12.70 |    1.67 |  0.39 |       0.05 |
| rescheduleJobs/batch100            |       3.65 |   0.86 |  5.91 |    6.18 |  4.42 |       0.10 |
| deleteChains/default               |       1.18 |   0.06 |  1.64 |    1.34 |  0.77 |       0.10 |
| deleteChains/multiJob              |       0.86 |   0.05 |  2.65 |    1.23 |  0.93 |       0.02 |
| deleteChains/batch100              |       2.56 |   0.87 |  8.07 |    4.04 |  3.18 |       0.06 |

## Type discovery & counts, max (ms)

| Query                       | PostgreSQL | SQLite | MySQL | MariaDB | Redis | In-process |
| --------------------------- | ---------: | -----: | ----: | ------: | ----: | ---------: |
| getChainTypeNames/default   |       0.44 |   0.04 |  0.35 |    0.45 |  0.27 |       0.04 |
| getJobTypeNames/default     |       0.97 |   0.04 |  0.26 |    0.49 |  0.22 |       0.04 |
| countChains/default         |       3.16 |   0.72 |  4.76 |    6.26 |  0.20 |       0.08 |
| countChains/overdue         |       1.50 |   0.61 |  4.80 |    5.53 |  0.17 |     256.69 |
| countChains/batch100        |       4.00 |   0.97 |  2.88 |    2.77 |  0.34 |       0.08 |
| countChains/overdueBatch100 |       7.79 |   1.33 |  4.21 |    4.68 |  0.31 |       0.48 |
| countJobs/default           |       2.05 |   0.75 |  4.65 |    5.93 |  0.19 |       0.08 |
| countJobs/failing           |       1.60 |   0.65 |  1.39 |    1.62 |  0.16 |       0.58 |
| countJobs/due               |       1.30 |   0.59 |  4.28 |    4.99 |  0.16 |     205.42 |
| countJobs/batch100          |       3.43 |   2.44 |  2.73 |    2.73 |  1.81 |       0.10 |
| countJobs/failingBatch100   |       5.68 |   1.47 |  3.07 |    2.99 |  8.46 |       0.30 |
| countWorkers/default        |       0.27 |   0.04 |  0.41 |    0.44 |  0.14 |       0.30 |
| countWorkers/typeName       |       0.42 |   0.27 |  1.38 |    1.80 |  0.14 |       0.14 |
| countWorkers/batch100       |       3.36 |   5.46 |  1.65 |    2.01 |  0.32 |       0.14 |
| countWorkerJobs/default     |       0.41 |   0.05 |  0.93 |    0.34 |  0.15 |       0.03 |
| countWorkerJobs/batch100    |       3.44 |   0.68 |  2.84 |    1.98 |  0.30 |       0.08 |

## List chains, max (ms)

| Query                                         | PostgreSQL | SQLite | MySQL | MariaDB | Redis | In-process |
| --------------------------------------------- | ---------: | -----: | ----: | ------: | ----: | ---------: |
| listChains/noStatus/default                   |       0.44 |   0.19 |  0.48 |    0.73 |  0.60 |     266.78 |
| listChains/noStatus/nonBlocking               |       0.54 |   0.17 |  0.48 |    0.67 |  0.94 |     261.32 |
| listChains/noStatus/blocking                  |       0.29 |   0.10 |  0.27 |    0.38 |  0.14 |      17.13 |
| listChains/noStatus/fromTo                    |       0.45 |   0.17 |  0.61 |    0.73 |  0.57 |       0.06 |
| listChains/noStatus/cursor                    |       0.83 |   0.34 |  0.82 |    1.03 |  1.09 |       0.07 |
| listChains/running/default                    |       0.45 |   0.19 |  0.41 |    0.72 |  0.57 |       0.02 |
| listChains/running/nonBlocking                |       0.54 |   0.20 |  0.44 |    0.63 |  2.96 |     234.94 |
| listChains/running/blocking                   |       0.28 |   0.09 |  0.25 |    0.38 |  0.14 |      16.87 |
| listChains/running/cursor                     |       0.81 |   0.31 |  0.71 |    1.63 |  1.17 |       0.11 |
| listChains/running/overdue                    |       0.56 |   0.25 |  0.55 |    1.14 |  0.79 |       0.04 |
| listChains/completed/default                  |       0.46 |   0.21 |  0.43 |    3.68 |  0.57 |      60.04 |
| listChains/completed/nonBlocking              |       0.62 |   0.18 |  0.47 |    0.85 |  0.92 |      58.85 |
| listChains/completed/blocking                 |       0.31 |   0.09 |  0.32 |    0.68 |  0.15 |      16.83 |
| listChains/completed/orderByCreatedAt         |       0.45 |   0.20 |  2.09 |    0.83 |  0.58 |      45.15 |
| listChains/completed/orderByCompletedAt       |       0.41 |   0.18 |  0.42 |    0.72 |  0.57 |       0.05 |
| listChains/completed/cursor                   |       0.83 |   0.35 |  1.16 |    1.84 |  1.13 |       0.06 |
| listChains/completed/orderByCreatedAtCursor   |       0.80 |   0.33 |  1.08 |    1.40 |  1.13 |       0.03 |
| listChains/completed/orderByCompletedAtCursor |       0.78 |   0.37 |  1.38 |    0.91 |  1.15 |       0.03 |

## List jobs, max (ms)

| Query                               | PostgreSQL | SQLite | MySQL | MariaDB | Redis | In-process |
| ----------------------------------- | ---------: | -----: | ----: | ------: | ----: | ---------: |
| listJobs/noStatus/default           |       1.03 |   0.15 |  1.38 |    0.83 |  0.41 |     361.27 |
| listJobs/noStatus/fromTo            |       0.53 |   0.13 |  0.80 |    0.74 |  0.40 |       0.05 |
| listJobs/noStatus/cursor            |       1.07 |   0.25 |  1.38 |    1.27 |  2.42 |       0.11 |
| listJobs/pending/default            |       0.49 |   0.12 |  0.74 |    0.49 |  0.39 |       0.04 |
| listJobs/pending/fromTo             |       0.52 |   0.18 |  0.90 |    3.98 |  0.39 |       0.03 |
| listJobs/pending/orderByCreatedAt   |       0.47 |   0.13 |  0.86 |    0.45 |  0.40 |     165.34 |
| listJobs/pending/cursor             |       0.85 |   0.24 |  1.24 |    0.71 |  0.89 |       0.09 |
| listJobs/blocked/default            |       0.48 |   0.14 |  0.74 |    0.41 |  0.41 |     137.65 |
| listJobs/blocked/fromTo             |       0.49 |   0.22 |  1.98 |    0.33 |  0.39 |       0.04 |
| listJobs/blocked/orderByCreatedAt   |       0.47 |   0.13 |  0.58 |    0.43 |  0.38 |     134.21 |
| listJobs/blocked/cursor             |       0.86 |   0.24 |  1.90 |    0.76 |  0.84 |       0.07 |
| listJobs/running/default            |       0.50 |   0.20 |  0.82 |    0.33 |  0.39 |      36.03 |
| listJobs/running/orderByCreatedAt   |       0.46 |   0.21 |  0.37 |    0.56 |  0.41 |      37.01 |
| listJobs/running/cursor             |       7.57 |   0.49 |  0.55 |    0.59 |  0.84 |       0.07 |
| listJobs/completed/default          |       0.70 |   0.14 |  0.34 |    0.34 |  0.40 |      96.30 |
| listJobs/completed/orderByCreatedAt |       0.68 |   0.16 |  0.35 |    0.50 |  0.86 |      72.03 |
| listJobs/completed/cursor           |       0.90 |   0.40 |  0.60 |    0.61 |  1.95 |       0.07 |
| listJobs/failing/default            |       0.46 |   0.20 |  0.34 |    0.45 |  0.45 |       0.03 |
| listJobs/failing/sparse             |       0.41 |   0.14 |  0.36 |    0.38 |  3.15 |       0.03 |
| listJobs/failing/pending            |       0.46 |   0.14 |  0.38 |    0.46 |  1.45 |       0.03 |
| listJobs/failing/running            |       0.78 |   0.07 |  0.23 |    0.26 |  0.77 |       0.02 |

## List chain jobs & blocked jobs, max (ms)

| Query                   | PostgreSQL | SQLite |  MySQL | MariaDB | Redis | In-process |
| ----------------------- | ---------: | -----: | -----: | ------: | ----: | ---------: |
| listChainJobs/default   |       2.18 |   0.64 |   0.35 |    0.68 |  0.41 |       0.04 |
| listChainJobs/cursor    |       3.95 |   1.22 |   0.61 |    1.18 |  0.94 |       0.05 |
| listBlockedJobs/default |     111.86 | 153.57 | 172.27 |  134.91 |  0.41 |       0.09 |
| listBlockedJobs/cursor  |     245.45 | 281.08 | 299.32 |  243.65 |  0.98 |       0.04 |

## List workers & worker jobs, max (ms)

| Query                  | PostgreSQL | SQLite | MySQL | MariaDB | Redis | In-process |
| ---------------------- | ---------: | -----: | ----: | ------: | ----: | ---------: |
| listWorkers/default    |       0.70 |   0.06 |  0.43 |    0.55 |  0.36 |       0.20 |
| listWorkers/typeName   |       0.48 |   0.11 |  0.73 |    0.40 |  0.29 |       0.03 |
| listWorkers/expired    |       0.26 |   0.03 |  0.27 |    0.27 |  5.10 |       0.02 |
| listWorkers/cursor     |       0.73 |   0.09 |  0.59 |    0.55 |  1.97 |       0.10 |
| listWorkerJobs/default |       0.43 |   0.10 |  0.30 |    0.40 |  0.59 |       0.04 |
| listWorkerJobs/cursor  |       0.73 |   0.23 |  0.57 |    1.02 |  0.97 |       0.03 |

## Environment

| Setting    |                                  Value |
| ---------- | -------------------------------------: |
| Machine    |          Apple M5 Pro, 15 cores, 48 GB |
| Power mode |                                 Normal |
| OS         |                           macOS 26.7.3 |
| Runtime    |                       Node.js v24.22.3 |
| Containers | Docker Desktop 4.100.1 (247138) 29.9.3 |

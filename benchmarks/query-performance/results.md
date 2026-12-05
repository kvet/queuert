# Query performance

Last run 2026-12-05 · commit 74cf5d75 · load average 4.96 · Redis at scale 100

## Operational queries, p50 (ms)

| Query                                   | PostgreSQL | SQLite | MySQL | MariaDB | Redis | In-process |
| --------------------------------------- | ---------: | -----: | ----: | ------: | ----: | ---------: |
| getChains/default                       |       0.31 |   0.04 |  1.10 |    0.36 |  0.61 |       0.00 |
| getChains/lock                          |       1.27 |   0.02 |  1.54 |    1.02 |  0.61 |       0.00 |
| getChains/batch100                      |       1.09 |   0.21 |  0.89 |    0.82 |  1.12 |       0.01 |
| getChains/lockBatch100                  |       1.20 |   0.18 |  1.27 |    1.78 |  1.63 |       0.01 |
| getChainTails/default                   |       0.26 |   0.01 |  0.65 |    0.22 |  0.49 |       0.00 |
| getChainTails/lock                      |       0.72 |   0.02 |  1.29 |    0.81 |  0.61 |       0.00 |
| getChainTails/batch100                  |       0.69 |   0.20 |  0.87 |    0.82 |  0.96 |       0.02 |
| getChainTails/lockBatch100              |       1.14 |   0.20 |  1.84 |    1.67 |  1.62 |       0.02 |
| getChainTails/lockBlockers              |       1.41 |   0.01 |  1.77 |    1.67 |  0.33 |       0.00 |
| getChainTails/lockBlockersBatch100      |       2.71 |   0.19 |  3.88 |    4.03 |  1.22 |       0.02 |
| getJobs/default                         |       0.28 |   0.02 |  0.21 |    0.21 |  0.17 |       0.00 |
| getJobs/lock                            |       0.73 |   0.01 |  1.01 |    0.86 |  0.31 |       0.00 |
| getJobs/batch100                        |       0.60 |   0.19 |  0.60 |    0.55 |  0.56 |       0.01 |
| getJobs/lockBatch100                    |       1.24 |   0.18 |  1.85 |    1.59 |  0.99 |       0.01 |
| getWorkers/default                      |       0.20 |   0.01 |  0.20 |    0.16 |  0.30 |       0.00 |
| getWorkers/lock                         |       0.61 |   0.01 |  0.62 |    0.51 |  0.30 |       0.00 |
| getWorkers/batch100                     |       0.26 |   0.05 |  0.31 |    0.28 |  0.57 |       0.03 |
| getWorkers/lockBatch100                 |       0.66 |   0.04 |  0.74 |    0.61 |  0.61 |       0.03 |
| createJobs/default                      |       0.99 |   0.03 |  1.27 |    1.18 |  0.24 |       0.01 |
| createJobs/deduplication                |       0.54 |   0.03 |  0.62 |    0.55 |  0.48 |       0.00 |
| createJobs/batch100                     |       2.17 |   0.79 |  4.99 |    5.18 |  2.10 |       0.16 |
| createJobs/deduplicationBatch100        |       1.19 |   0.32 |  2.41 |    1.63 |  1.52 |       0.03 |
| continueJobs/default                    |       1.17 |   0.06 |  9.96 |    1.68 |  0.38 |       0.01 |
| continueJobs/batch100                   |       7.03 |   1.68 |  9.68 |   10.33 |  4.02 |       0.16 |
| addJobsBlockers/default                 |       1.03 |   0.05 |  1.85 |    1.51 |  0.53 |       0.01 |
| addJobsBlockers/batch100                |       3.90 |   1.08 |  5.04 |    5.29 |  3.26 |       0.09 |
| getJobsBlockers/default                 |       0.60 |   0.02 |  0.27 |    0.34 |  0.49 |       0.00 |
| getJobsBlockers/manyBlockers            |       1.37 |   0.23 |  0.96 |    0.93 |  1.19 |       0.01 |
| getJobsBlockers/batch100                |       1.00 |   0.21 |  0.81 |    0.89 |  0.89 |       0.01 |
| unblockJobs/default                     |       0.94 |   0.08 |  1.46 |    1.58 |  0.46 |       0.00 |
| unblockJobs/batch100                    |       3.13 |   0.55 |  4.08 |    3.68 |  3.25 |       0.05 |
| startWorker/default                     |       0.33 |   0.01 |  0.76 |    0.75 |  0.47 |       0.00 |
| startWorker/batch100                    |       0.33 |   0.02 |  0.78 |    0.78 |  0.72 |       0.01 |
| extendWorkerLease/default               |       0.33 |   0.01 |  1.39 |    1.13 |  0.45 |       0.00 |
| stopWorker/default                      |       0.28 |   0.01 |  1.11 |    0.97 |  0.48 |       0.00 |
| startJobAttempts/default                |       0.43 |   0.03 |  1.81 |    1.84 |  0.19 |       0.00 |
| startJobAttempts/limit100               |       2.19 |   1.19 |  4.99 |    6.23 |  1.40 |       0.07 |
| startJobAttempts/batchLimit10           |       2.96 |   0.93 |  5.03 |    5.95 |  1.39 |       0.07 |
| startJobAttempts/batch100               |       1.88 |   0.24 |  4.60 |    3.86 |  2.89 |       0.07 |
| startJobAttempts/priorities             |       0.60 |   0.04 |  1.48 |    1.74 |  1.38 |       0.01 |
| startJobAttempts/prioritiesLimit100     |       2.08 |   1.19 |  5.24 |    5.17 |  3.86 |       0.11 |
| startJobAttempts/prioritiesBatchLimit10 |       2.35 |   0.91 |  5.81 |    5.25 |  3.91 |       0.10 |
| startJobAttempts/prioritiesBatch100     |       1.15 |   0.33 |  4.55 |    4.03 |  2.71 |       0.08 |
| completeJobs/default                    |       3.24 |   0.04 |  1.19 |    1.28 |  0.35 |       0.00 |
| completeJobs/batch100                   |       5.18 |   1.04 |  5.43 |    5.78 |  3.34 |       0.05 |
| getStartAttemptDelayMs/default          |       0.82 |   0.01 |  1.08 |    1.06 |  0.49 |       0.00 |
| getStartAttemptDelayMs/batch100         |       0.60 |   0.17 |  2.58 |    2.02 |  1.46 |       0.04 |
| rescheduleJobs/default                  |       0.48 |   0.02 |  1.58 |    1.47 |  0.35 |       0.00 |
| rescheduleJobs/batch100                 |       3.08 |   0.80 |  4.83 |    4.65 |  2.87 |       0.07 |
| setChainPriorities/default              |       0.73 |   0.04 |  1.18 |    0.97 |  0.65 |       0.01 |
| setChainPriorities/batch100             |       2.68 |   0.50 |  3.36 |    3.13 |  2.76 |       0.10 |
| deleteChains/default                    |       0.89 |   0.03 |  1.29 |    1.36 |  0.70 |       0.01 |
| deleteChains/multiJob                   |       0.76 |   0.04 |  1.20 |    1.15 |  0.80 |       0.00 |
| deleteChains/batch100                   |       2.31 |   0.84 |  3.70 |    3.29 |  2.73 |       0.04 |

## Type discovery & counts, p50 (ms)

| Query                       | PostgreSQL | SQLite | MySQL | MariaDB | Redis | In-process |
| --------------------------- | ---------: | -----: | ----: | ------: | ----: | ---------: |
| getChainTypeNames/default   |       0.46 |   0.03 |  0.31 |    0.33 |  0.21 |       0.01 |
| getJobTypeNames/default     |       0.46 |   0.03 |  0.24 |    0.26 |  0.20 |       0.01 |
| countChains/default         |       1.71 |   0.67 |  4.24 |    5.76 |  0.17 |       0.00 |
| countChains/overdue         |       1.36 |   0.57 |  4.44 |    5.58 |  0.17 |       0.49 |
| countChains/batch100        |       3.99 |   1.11 |  2.38 |    2.40 |  0.30 |       0.02 |
| countChains/overdueBatch100 |       4.21 |   1.26 |  5.66 |    4.29 |  0.30 |       0.19 |
| countJobs/default           |       1.93 |   0.72 |  3.72 |    6.92 |  0.17 |       0.01 |
| countJobs/failing           |       1.38 |   0.57 |  1.10 |    1.82 |  0.14 |       0.09 |
| countJobs/due               |       2.09 |   0.96 |  4.73 |   10.81 |  0.19 |       0.93 |
| countJobs/batch100          |       3.08 |   0.92 |  2.41 |    3.00 |  0.28 |       0.02 |
| countJobs/failingBatch100   |       4.31 |   1.43 |  3.11 |    3.69 |  5.63 |       0.09 |
| countWorkers/default        |       0.31 |   0.03 |  0.24 |    0.30 |  0.22 |       0.13 |
| countWorkers/typeName       |       0.44 |   0.24 |  1.82 |    1.99 |  0.23 |       0.13 |
| countWorkers/batch100       |       4.17 |   7.53 |  2.01 |    2.09 |  0.37 |       0.14 |
| countWorkerJobs/default     |       0.36 |   0.04 |  0.35 |    0.30 |  0.12 |       0.00 |
| countWorkerJobs/batch100    |       3.10 |   0.68 |  2.79 |    1.68 |  0.28 |       0.03 |

## List chains, p50 (ms)

| Query                                         | PostgreSQL | SQLite | MySQL | MariaDB | Redis | In-process |
| --------------------------------------------- | ---------: | -----: | ----: | ------: | ----: | ---------: |
| listChains/noStatus/default                   |       0.41 |   0.16 |  0.41 |    0.50 |  0.51 |       0.01 |
| listChains/noStatus/nonBlocking               |       0.43 |   0.15 |  0.43 |    0.49 |  0.83 |       0.01 |
| listChains/noStatus/blocking                  |       0.29 |   0.08 |  0.25 |    0.30 |  0.12 |       0.00 |
| listChains/noStatus/fromTo                    |       0.50 |   0.15 |  0.60 |    0.47 |  0.50 |       0.01 |
| listChains/noStatus/cursor                    |       0.94 |   0.29 |  1.01 |    0.79 |  1.02 |       0.01 |
| listChains/running/default                    |       0.52 |   0.16 |  0.55 |    0.44 |  0.55 |       0.01 |
| listChains/running/nonBlocking                |       0.58 |   0.16 |  0.57 |    0.47 |  0.87 |       0.01 |
| listChains/running/blocking                   |       0.35 |   0.09 |  0.35 |    0.30 |  0.14 |       0.00 |
| listChains/running/cursor                     |       0.80 |   0.30 |  0.72 |    0.78 |  1.09 |       0.02 |
| listChains/running/overdue                    |       0.51 |   0.16 |  0.44 |    0.49 |  0.69 |       0.01 |
| listChains/completed/default                  |       0.37 |   0.17 |  0.41 |    0.47 |  0.56 |       0.01 |
| listChains/completed/nonBlocking              |       0.48 |   0.17 |  0.45 |    0.48 |  0.86 |       0.01 |
| listChains/completed/blocking                 |       0.27 |   0.09 |  0.25 |    0.31 |  0.13 |       0.00 |
| listChains/completed/orderByCreatedAt         |       0.36 |   0.17 |  0.41 |    0.45 |  0.55 |       0.01 |
| listChains/completed/orderByCompletedAt       |       0.37 |   0.17 |  0.41 |    0.45 |  0.54 |       0.01 |
| listChains/completed/cursor                   |       0.65 |   0.29 |  0.70 |    0.82 |  1.08 |       0.01 |
| listChains/completed/orderByCreatedAtCursor   |       0.66 |   0.31 |  0.70 |    0.82 |  1.08 |       0.01 |
| listChains/completed/orderByCompletedAtCursor |       0.66 |   0.29 |  0.68 |    0.81 |  1.10 |       0.01 |

## List jobs, p50 (ms)

| Query                               | PostgreSQL | SQLite | MySQL | MariaDB | Redis | In-process |
| ----------------------------------- | ---------: | -----: | ----: | ------: | ----: | ---------: |
| listJobs/noStatus/default           |       0.75 |   0.24 |  0.39 |    0.71 |  0.38 |       0.01 |
| listJobs/noStatus/fromTo            |       0.64 |   0.17 |  0.35 |    0.66 |  0.35 |       0.01 |
| listJobs/noStatus/cursor            |       0.91 |   0.31 |  0.68 |    1.25 |  0.77 |       0.02 |
| listJobs/pending/default            |       0.92 |   0.58 |  0.50 |    0.77 |  0.49 |       0.01 |
| listJobs/pending/fromTo             |       1.17 |   0.67 |  0.52 |    0.85 |  0.49 |       0.01 |
| listJobs/pending/orderByCreatedAt   |       0.60 |   0.17 |  0.33 |    0.59 |  0.37 |       0.01 |
| listJobs/pending/cursor             |       2.04 |   1.19 |  0.98 |    1.42 |  0.99 |       0.02 |
| listJobs/blocked/default            |       0.59 |   0.15 |  0.45 |    0.57 |  0.35 |       0.01 |
| listJobs/blocked/fromTo             |       0.49 |   0.17 |  0.48 |    0.65 |  0.35 |       0.01 |
| listJobs/blocked/orderByCreatedAt   |       0.46 |   0.16 |  0.34 |    0.48 |  0.35 |       0.01 |
| listJobs/blocked/cursor             |       0.88 |   0.32 |  0.91 |    1.14 |  0.74 |       0.02 |
| listJobs/running/default            |       0.50 |   0.23 |  0.45 |    0.62 |  0.35 |       0.01 |
| listJobs/running/orderByCreatedAt   |       0.49 |   0.17 |  0.33 |    0.49 |  0.35 |       0.01 |
| listJobs/running/cursor             |       6.39 |   0.43 |  0.94 |    1.05 |  0.73 |       0.02 |
| listJobs/completed/default          |       0.72 |   0.17 |  0.46 |    0.63 |  0.36 |       0.01 |
| listJobs/completed/orderByCreatedAt |       0.51 |   0.18 |  0.35 |    0.47 |  0.35 |       0.01 |
| listJobs/completed/cursor           |       0.81 |   0.33 |  0.91 |    1.27 |  0.75 |       0.02 |
| listJobs/failing/default            |       0.40 |   0.17 |  0.34 |    0.34 |  0.34 |       0.01 |
| listJobs/failing/sparse             |       0.29 |   0.11 |  0.26 |    0.25 |  0.69 |       0.00 |
| listJobs/failing/pending            |       0.38 |   0.17 |  0.31 |    0.32 |  1.33 |       0.01 |
| listJobs/failing/running            |       0.79 |   0.10 |  0.22 |    0.21 |  0.44 |       0.00 |

## List chain jobs & blocked jobs, p50 (ms)

| Query                   | PostgreSQL | SQLite |  MySQL | MariaDB | Redis | In-process |
| ----------------------- | ---------: | -----: | -----: | ------: | ----: | ---------: |
| listChainJobs/default   |       1.22 |   0.63 |   0.29 |    0.62 |  0.37 |       0.01 |
| listChainJobs/cursor    |       2.34 |   1.12 |   0.51 |    1.15 |  0.90 |       0.01 |
| listBlockedJobs/default |      95.85 | 139.27 | 137.72 |  109.86 |  0.37 |       0.01 |
| listBlockedJobs/cursor  |     199.16 | 244.06 | 270.25 |  208.74 |  0.80 |       0.01 |

## List workers & worker jobs, p50 (ms)

| Query                  | PostgreSQL | SQLite | MySQL | MariaDB | Redis | In-process |
| ---------------------- | ---------: | -----: | ----: | ------: | ----: | ---------: |
| listWorkers/default    |       0.39 |   0.05 |  0.36 |    0.38 |  0.47 |       0.04 |
| listWorkers/typeName   |       0.48 |   0.12 |  1.07 |    0.56 |  0.53 |       0.01 |
| listWorkers/expired    |       0.23 |   0.04 |  0.29 |    0.27 |  3.23 |       0.00 |
| listWorkers/cursor     |       0.57 |   0.09 |  0.56 |    0.51 |  1.23 |       0.06 |
| listWorkerJobs/default |       0.39 |   0.10 |  0.30 |    0.30 |  0.47 |       0.00 |
| listWorkerJobs/cursor  |       0.72 |   0.18 |  0.52 |    0.54 |  0.93 |       0.01 |

## Operational queries, max (ms)

| Query                                   | PostgreSQL | SQLite | MySQL | MariaDB | Redis | In-process |
| --------------------------------------- | ---------: | -----: | ----: | ------: | ----: | ---------: |
| getChains/default                       |       0.40 |   0.05 |  1.19 |    0.46 |  1.02 |       0.12 |
| getChains/lock                          |       1.52 |   0.04 |  1.77 |    1.07 |  0.65 |       0.04 |
| getChains/batch100                      |       1.43 |   0.24 |  0.96 |    0.90 |  1.14 |       0.12 |
| getChains/lockBatch100                  |       1.31 |   0.19 |  1.42 |    2.92 |  1.84 |       0.03 |
| getChainTails/default                   |       0.31 |   0.02 |  0.92 |    0.25 |  0.54 |       0.04 |
| getChainTails/lock                      |       0.76 |   0.02 |  1.44 |    0.84 |  0.66 |       0.02 |
| getChainTails/batch100                  |       0.90 |   0.25 |  1.75 |    1.09 |  0.99 |       0.04 |
| getChainTails/lockBatch100              |       1.25 |   0.22 |  2.00 |    1.76 |  3.23 |       0.03 |
| getChainTails/lockBlockers              |       3.12 |   0.02 |  1.87 |    1.73 |  0.39 |       0.02 |
| getChainTails/lockBlockersBatch100      |       2.80 |   0.21 |  4.19 |    4.18 |  1.31 |       0.11 |
| getJobs/default                         |       0.31 |   0.02 |  0.23 |    0.22 |  0.18 |       0.02 |
| getJobs/lock                            |       0.79 |   0.02 |  1.03 |    1.01 |  0.33 |       0.02 |
| getJobs/batch100                        |       0.78 |   0.22 |  0.63 |    0.59 |  0.59 |       0.07 |
| getJobs/lockBatch100                    |       1.29 |   0.23 |  2.04 |    1.63 |  1.01 |       0.03 |
| getWorkers/default                      |       0.22 |   0.02 |  0.22 |    0.19 |  0.33 |       0.03 |
| getWorkers/lock                         |       0.76 |   0.01 |  0.64 |    0.54 |  0.32 |       0.02 |
| getWorkers/batch100                     |       0.26 |   0.06 |  0.35 |    0.30 |  0.59 |       0.09 |
| getWorkers/lockBatch100                 |       0.69 |   0.06 |  0.79 |    0.62 |  2.44 |       0.05 |
| createJobs/default                      |       1.08 |   0.07 |  1.71 |    2.06 |  0.27 |       0.04 |
| createJobs/deduplication                |       0.57 |   0.12 |  0.81 |    0.63 |  0.60 |       0.03 |
| createJobs/batch100                     |       5.96 |   0.86 |  6.10 |    5.60 |  2.87 |       0.21 |
| createJobs/deduplicationBatch100        |       1.59 |   0.44 |  2.74 |    1.71 |  1.62 |       0.29 |
| continueJobs/default                    |       1.79 |   0.09 | 16.72 |    1.87 |  0.43 |       0.03 |
| continueJobs/batch100                   |       7.31 |   1.76 | 10.49 |   14.76 |  4.64 |       0.18 |
| addJobsBlockers/default                 |       1.27 |   0.09 |  2.24 |    1.77 |  0.63 |       0.05 |
| addJobsBlockers/batch100                |       6.41 |   3.83 |  7.25 |    6.11 |  3.96 |       0.15 |
| getJobsBlockers/default                 |       0.84 |   0.03 |  0.62 |    0.40 |  0.54 |       0.07 |
| getJobsBlockers/manyBlockers            |       2.10 |   0.25 |  1.07 |    1.00 |  1.22 |       0.03 |
| getJobsBlockers/batch100                |       1.32 |   0.22 |  0.92 |    0.90 |  0.91 |       0.09 |
| unblockJobs/default                     |       1.09 |   0.13 |  1.60 |    1.98 |  0.49 |       0.03 |
| unblockJobs/batch100                    |       3.79 |   0.65 |  4.93 |    6.18 |  3.49 |       0.07 |
| startWorker/default                     |       0.49 |   0.01 |  1.06 |    0.79 |  0.50 |       0.04 |
| startWorker/batch100                    |       0.40 |   0.03 |  1.15 |    1.30 |  0.74 |       0.05 |
| extendWorkerLease/default               |       0.44 |   0.01 |  2.21 |    1.40 |  0.46 |       0.02 |
| stopWorker/default                      |       0.35 |   0.01 |  1.21 |    0.98 |  0.53 |       0.03 |
| startJobAttempts/default                |       0.51 |   0.04 | 23.64 |    2.18 |  0.22 |       0.03 |
| startJobAttempts/limit100               |       2.87 |   1.22 |  5.74 |    6.54 |  1.62 |       0.09 |
| startJobAttempts/batchLimit10           |       4.56 |   0.96 |  5.67 |    6.35 |  1.46 |       0.10 |
| startJobAttempts/batch100               |       2.24 |   0.27 |  5.23 |    4.21 |  4.40 |       0.34 |
| startJobAttempts/priorities             |       0.63 |   0.05 |  1.74 |    1.81 |  1.55 |       0.06 |
| startJobAttempts/prioritiesLimit100     |       2.20 |   1.26 |  5.94 |    5.73 |  5.28 |       0.17 |
| startJobAttempts/prioritiesBatchLimit10 |       5.28 |   0.93 |  6.04 |    5.69 |  5.27 |       0.15 |
| startJobAttempts/prioritiesBatch100     |       1.91 |   0.51 |  5.04 |    4.23 |  4.88 |       0.16 |
| completeJobs/default                    |      14.24 |   0.04 |  1.33 |    1.42 |  0.37 |       0.04 |
| completeJobs/batch100                   |       5.53 |   1.10 |  5.63 |    6.02 |  4.09 |       0.08 |
| getStartAttemptDelayMs/default          |       0.98 |   0.02 |  1.19 |    1.21 |  0.56 |       0.09 |
| getStartAttemptDelayMs/batch100         |       0.70 |   0.19 |  3.01 |    2.10 |  2.60 |       0.09 |
| rescheduleJobs/default                  |       0.54 |   0.03 |  2.08 |    1.59 |  0.37 |       0.06 |
| rescheduleJobs/batch100                 |      10.76 |   0.86 | 16.47 |    5.04 |  3.93 |       3.63 |
| setChainPriorities/default              |       0.76 |   0.05 |  1.51 |    1.17 |  0.70 |       0.12 |
| setChainPriorities/batch100             |       3.15 |   0.56 |  4.36 |    3.86 |  2.88 |       0.12 |
| deleteChains/default                    |       1.81 |   0.05 |  1.37 |    1.74 |  0.75 |       0.10 |
| deleteChains/multiJob                   |       0.84 |   0.05 |  1.33 |    1.22 |  0.85 |       0.02 |
| deleteChains/batch100                   |       2.53 |   0.91 |  4.62 |    6.03 |  2.92 |       0.06 |

## Type discovery & counts, max (ms)

| Query                       | PostgreSQL | SQLite | MySQL | MariaDB | Redis | In-process |
| --------------------------- | ---------: | -----: | ----: | ------: | ----: | ---------: |
| getChainTypeNames/default   |       0.49 |   0.06 |  0.34 |    0.41 |  0.23 |       0.06 |
| getJobTypeNames/default     |       0.48 |   0.04 |  0.26 |    0.28 |  0.21 |       0.05 |
| countChains/default         |       1.85 |   0.71 |  4.49 |    6.29 |  0.25 |       0.08 |
| countChains/overdue         |       1.43 |   0.61 |  4.54 |    5.66 |  0.18 |     279.85 |
| countChains/batch100        |       4.49 |   1.21 |  4.33 |    2.82 |  0.34 |       0.10 |
| countChains/overdueBatch100 |       4.61 |   1.28 |  7.11 |    4.54 |  1.79 |       0.60 |
| countJobs/default           |       1.94 |   0.74 |  3.93 |    7.33 |  0.19 |       0.08 |
| countJobs/failing           |       1.49 |   0.62 |  1.12 |    1.93 |  0.17 |       0.60 |
| countJobs/due               |       2.20 |   0.97 |  4.97 |   11.58 |  0.23 |     338.04 |
| countJobs/batch100          |       3.25 |   1.03 |  2.98 |    3.20 |  0.29 |       0.09 |
| countJobs/failingBatch100   |       4.80 |   1.99 |  3.41 |    3.88 |  6.24 |       0.30 |
| countWorkers/default        |       0.35 |   0.04 |  0.27 |    0.33 |  0.24 |       0.41 |
| countWorkers/typeName       |       0.67 |   0.30 |  2.20 |    2.05 |  0.24 |       0.17 |
| countWorkers/batch100       |       4.99 |   7.69 |  2.85 |    2.19 |  0.42 |       0.17 |
| countWorkerJobs/default     |       0.39 |   0.05 |  0.65 |    0.36 |  0.14 |       0.04 |
| countWorkerJobs/batch100    |       3.39 |   1.10 |  3.12 |    1.75 |  0.30 |       0.06 |

## List chains, max (ms)

| Query                                         | PostgreSQL | SQLite | MySQL | MariaDB | Redis | In-process |
| --------------------------------------------- | ---------: | -----: | ----: | ------: | ----: | ---------: |
| listChains/noStatus/default                   |       0.49 |   0.20 |  0.44 |    0.56 |  0.55 |     302.75 |
| listChains/noStatus/nonBlocking               |       0.68 |   0.17 |  0.48 |    0.52 |  1.57 |     298.98 |
| listChains/noStatus/blocking                  |       0.32 |   0.11 |  0.33 |    0.32 |  0.13 |      18.06 |
| listChains/noStatus/fromTo                    |       0.56 |   0.17 |  1.04 |    0.53 |  0.51 |       0.08 |
| listChains/noStatus/cursor                    |       1.05 |   0.31 |  1.10 |    0.82 |  1.26 |       0.07 |
| listChains/running/default                    |       0.58 |   0.17 |  0.69 |    0.48 |  0.57 |       0.03 |
| listChains/running/nonBlocking                |       0.71 |   0.24 |  0.72 |    0.49 |  0.92 |     263.95 |
| listChains/running/blocking                   |       0.49 |   0.09 |  0.40 |    0.32 |  0.17 |      18.33 |
| listChains/running/cursor                     |       1.04 |   0.33 |  1.00 |    0.81 |  1.13 |       0.11 |
| listChains/running/overdue                    |       0.63 |   0.18 |  0.46 |    1.94 |  0.72 |       0.05 |
| listChains/completed/default                  |       0.43 |   0.18 |  0.43 |    0.51 |  2.68 |      59.52 |
| listChains/completed/nonBlocking              |       0.51 |   0.18 |  0.46 |    0.52 |  0.91 |      54.36 |
| listChains/completed/blocking                 |       0.28 |   0.10 |  0.28 |    0.33 |  0.14 |      15.52 |
| listChains/completed/orderByCreatedAt         |       0.42 |   0.19 |  0.44 |    0.47 |  0.58 |      43.13 |
| listChains/completed/orderByCompletedAt       |       0.39 |   0.23 |  1.70 |    0.48 |  0.56 |       0.03 |
| listChains/completed/cursor                   |       0.71 |   0.33 |  0.74 |    0.85 |  1.12 |       0.06 |
| listChains/completed/orderByCreatedAtCursor   |       0.71 |   0.33 |  0.71 |    0.84 |  1.11 |       0.03 |
| listChains/completed/orderByCompletedAtCursor |       0.67 |   0.34 |  0.69 |    0.87 |  1.14 |       0.02 |

## List jobs, max (ms)

| Query                               | PostgreSQL | SQLite | MySQL | MariaDB | Redis | In-process |
| ----------------------------------- | ---------: | -----: | ----: | ------: | ----: | ---------: |
| listJobs/noStatus/default           |       0.82 |   0.50 |  0.71 |    0.88 |  0.39 |     421.68 |
| listJobs/noStatus/fromTo            |       0.67 |   0.22 |  0.50 |    0.72 |  0.38 |       0.05 |
| listJobs/noStatus/cursor            |       1.14 |   0.35 |  1.21 |    1.39 |  0.89 |       0.11 |
| listJobs/pending/default            |       0.99 |   0.67 |  0.91 |    0.87 |  0.53 |       0.03 |
| listJobs/pending/fromTo             |       1.23 |   0.71 |  1.32 |    0.99 |  0.53 |       0.02 |
| listJobs/pending/orderByCreatedAt   |       0.62 |   0.18 |  0.56 |    0.71 |  2.15 |     216.77 |
| listJobs/pending/cursor             |       2.19 |   1.33 |  1.53 |    5.13 |  1.01 |       0.08 |
| listJobs/blocked/default            |       0.63 |   0.17 |  0.55 |    0.61 |  0.38 |     156.48 |
| listJobs/blocked/fromTo             |       0.57 |   0.19 |  2.00 |    0.69 |  0.36 |       0.04 |
| listJobs/blocked/orderByCreatedAt   |       0.53 |   0.17 |  0.38 |    0.54 |  0.39 |     155.93 |
| listJobs/blocked/cursor             |       1.03 |   0.41 |  0.96 |    1.20 |  0.75 |       0.07 |
| listJobs/running/default            |       0.60 |   0.24 |  0.49 |    0.65 |  0.38 |      45.15 |
| listJobs/running/orderByCreatedAt   |       0.57 |   0.18 |  0.37 |    0.57 |  0.41 |      44.56 |
| listJobs/running/cursor             |       7.04 |   0.49 |  0.99 |    1.14 |  0.77 |       0.07 |
| listJobs/completed/default          |       0.77 |   0.19 |  0.49 |    0.70 |  0.37 |     112.07 |
| listJobs/completed/orderByCreatedAt |       6.65 |   0.19 |  0.40 |    0.51 |  0.38 |      84.13 |
| listJobs/completed/cursor           |       0.85 |   0.36 |  0.96 |    1.36 |  0.81 |       0.08 |
| listJobs/failing/default            |       0.47 |   0.22 |  0.36 |    0.38 |  0.38 |       0.04 |
| listJobs/failing/sparse             |       0.31 |   0.14 |  0.28 |    0.27 |  0.72 |       0.02 |
| listJobs/failing/pending            |       0.40 |   0.19 |  0.33 |    0.36 |  3.21 |       0.04 |
| listJobs/failing/running            |       0.89 |   0.10 |  0.24 |    0.24 |  0.46 |       0.02 |

## List chain jobs & blocked jobs, max (ms)

| Query                   | PostgreSQL | SQLite |  MySQL | MariaDB | Redis | In-process |
| ----------------------- | ---------: | -----: | -----: | ------: | ----: | ---------: |
| listChainJobs/default   |       1.72 |   1.04 |   0.30 |    0.66 |  0.39 |       0.04 |
| listChainJobs/cursor    |       3.24 |   1.44 |   0.55 |    1.17 |  0.93 |       0.04 |
| listBlockedJobs/default |     101.10 | 168.89 | 181.63 |  118.83 |  0.40 |       0.09 |
| listBlockedJobs/cursor  |     225.52 | 247.35 | 309.45 |  214.08 |  0.85 |       0.03 |

## List workers & worker jobs, max (ms)

| Query                  | PostgreSQL | SQLite | MySQL | MariaDB | Redis | In-process |
| ---------------------- | ---------: | -----: | ----: | ------: | ----: | ---------: |
| listWorkers/default    |       0.61 |   0.06 |  0.62 |    0.75 |  0.49 |       0.24 |
| listWorkers/typeName   |       0.60 |   0.14 |  1.13 |    0.58 |  0.56 |       0.04 |
| listWorkers/expired    |       0.25 |   0.33 |  0.38 |    0.34 |  5.74 |       0.02 |
| listWorkers/cursor     |       0.59 |   0.10 |  0.63 |    0.57 |  1.72 |       0.11 |
| listWorkerJobs/default |       0.42 |   0.11 |  0.39 |    0.33 |  0.54 |       0.04 |
| listWorkerJobs/cursor  |       0.78 |   0.22 |  0.55 |    0.56 |  1.03 |       0.03 |

## Environment

| Setting    |                                   Value |
| ---------- | --------------------------------------: |
| Machine    |           Apple M5 Pro, 15 cores, 48 GB |
| Power mode |                                  Normal |
| OS         |                            macOS 26.7.3 |
| Runtime    |                        Node.js v24.22.1 |
| Containers | Docker Desktop 4.101.0 (247714) 29.10.1 |

# Query performance

Last run 2026-12-06 · commit b9ef3265 · load average 2.65 · Redis at scale 100

## Operational queries, p50 (ms)

| Query                                   | PostgreSQL | SQLite | MySQL | MariaDB | Redis | In-process |
| --------------------------------------- | ---------: | -----: | ----: | ------: | ----: | ---------: |
| getChains/default                       |       0.32 |   0.04 |  0.98 |    0.35 |  0.67 |       0.00 |
| getChains/lock                          |       0.76 |   0.02 |  1.44 |    1.01 |  0.55 |       0.00 |
| getChains/batch100                      |       0.78 |   0.22 |  0.94 |    0.86 |  1.33 |       0.01 |
| getChains/lockBatch100                  |       1.17 |   0.19 |  1.25 |    1.87 |  1.62 |       0.01 |
| getChainTails/default                   |       0.26 |   0.01 |  0.85 |    0.24 |  0.52 |       0.00 |
| getChainTails/lock                      |       0.70 |   0.02 |  1.61 |    0.83 |  0.63 |       0.00 |
| getChainTails/batch100                  |       0.70 |   0.21 |  1.04 |    0.88 |  1.00 |       0.02 |
| getChainTails/lockBatch100              |       1.19 |   0.21 |  3.82 |    1.98 |  1.50 |       0.02 |
| getChainTails/lockBlockers              |       1.39 |   0.01 |  1.73 |    1.75 |  0.32 |       0.00 |
| getChainTails/lockBlockersBatch100      |       4.14 |   0.21 |  6.02 |    4.42 |  1.31 |       0.02 |
| getJobs/default                         |       0.32 |   0.02 |  0.25 |    0.21 |  0.17 |       0.00 |
| getJobs/lock                            |       1.18 |   0.01 |  1.13 |    0.98 |  0.31 |       0.00 |
| getJobs/batch100                        |       1.08 |   0.21 |  0.79 |    0.68 |  0.62 |       0.01 |
| getJobs/lockBatch100                    |       2.03 |   0.19 |  2.05 |    1.87 |  1.04 |       0.01 |
| getWorkers/default                      |       0.44 |   0.01 |  0.20 |    0.19 |  0.33 |       0.00 |
| getWorkers/lock                         |       1.24 |   0.01 |  0.59 |    0.60 |  0.33 |       0.00 |
| getWorkers/batch100                     |       0.39 |   0.05 |  0.30 |    0.29 |  0.62 |       0.03 |
| getWorkers/lockBatch100                 |       1.36 |   0.05 |  0.69 |    0.70 |  0.59 |       0.03 |
| createJobs/default                      |       1.62 |   0.03 |  1.33 |    1.41 |  0.23 |       0.01 |
| createJobs/deduplication                |       0.56 |   0.03 |  0.93 |    0.61 |  0.50 |       0.00 |
| createJobs/batch100                     |       2.91 |   0.90 |  6.25 |    5.92 |  1.97 |       0.14 |
| createJobs/deduplicationBatch100        |       1.16 |   0.33 |  2.12 |    1.81 |  1.60 |       0.03 |
| continueJobs/default                    |       0.93 |   0.06 |  1.60 |    1.89 |  0.38 |       0.01 |
| continueJobs/batch100                   |       9.06 |   1.72 | 10.13 |   12.53 |  4.05 |       0.13 |
| addJobsBlockers/default                 |       1.06 |   0.05 |  1.70 |    1.69 |  0.59 |       0.00 |
| addJobsBlockers/batch100                |       4.91 |   1.12 |  5.55 |    5.62 |  3.29 |       0.08 |
| getJobsBlockers/default                 |       0.32 |   0.02 |  0.27 |    0.48 |  0.56 |       0.00 |
| getJobsBlockers/manyBlockers            |       1.34 |   0.24 |  0.99 |    2.08 |  1.32 |       0.00 |
| getJobsBlockers/batch100                |       1.14 |   0.23 |  0.96 |    1.65 |  1.01 |       0.01 |
| unblockJobs/default                     |       0.97 |   0.08 |  1.61 |    1.94 |  0.51 |       0.00 |
| unblockJobs/batch100                    |       4.24 |   0.54 |  4.43 |    4.02 |  3.31 |       0.05 |
| startWorker/default                     |       0.31 |   0.01 |  0.87 |    0.98 |  0.48 |       0.00 |
| startWorker/batch100                    |       0.43 |   0.02 |  0.78 |    1.12 |  0.87 |       0.01 |
| extendWorkerLease/default               |       0.33 |   0.01 |  1.26 |    1.40 |  0.51 |       0.00 |
| stopWorker/default                      |       0.27 |   0.01 |  1.05 |    1.18 |  0.46 |       0.00 |
| startJobAttempts/default                |       0.45 |   0.03 |  1.58 |    2.10 |  0.21 |       0.00 |
| startJobAttempts/limit100               |       3.53 |   1.20 |  5.12 |    6.75 |  1.47 |       0.07 |
| startJobAttempts/batchLimit10           |       3.47 |   0.95 |  4.91 |    6.96 |  1.46 |       0.07 |
| startJobAttempts/batch100               |       2.14 |   0.24 |  4.51 |    3.75 |  3.07 |       0.07 |
| startJobAttempts/priorities             |       0.62 |   0.04 |  1.41 |    2.01 |  1.40 |       0.01 |
| startJobAttempts/prioritiesLimit100     |       2.73 |   1.21 |  5.78 |    6.27 |  4.01 |       0.10 |
| startJobAttempts/prioritiesBatchLimit10 |       3.14 |   0.91 |  5.99 |    5.41 |  4.27 |       0.09 |
| startJobAttempts/prioritiesBatch100     |       1.31 |   0.27 |  6.58 |    4.29 |  2.86 |       0.07 |
| completeJobs/default                    |       0.83 |   0.04 |  1.31 |    1.69 |  0.36 |       0.00 |
| completeJobs/batch100                   |       5.33 |   1.03 |  5.80 |    6.25 |  3.45 |       0.05 |
| getStartAttemptDelayMs/default          |       0.76 |   0.01 |  0.91 |    1.17 |  0.58 |       0.00 |
| getStartAttemptDelayMs/batch100         |       0.66 |   0.17 |  2.43 |    2.04 |  1.56 |       0.04 |
| rescheduleJobs/default                  |       0.57 |   0.02 |  1.76 |    1.84 |  0.39 |       0.00 |
| rescheduleJobs/batch100                 |       3.77 |   0.96 |  6.10 |    5.96 |  3.91 |       0.08 |
| setChainPriorities/default              |       0.76 |   0.04 |  1.15 |    0.91 |  0.69 |       0.01 |
| setChainPriorities/batch100             |       2.92 |   0.51 |  4.62 |    2.60 |  2.62 |       0.10 |
| deleteChains/default                    |       0.89 |   0.04 |  1.42 |    1.40 |  0.73 |       0.01 |
| deleteChains/multiJob                   |       0.81 |   0.04 |  1.21 |    1.21 |  0.75 |       0.00 |
| deleteChains/batch100                   |       2.46 |   0.83 |  4.92 |    4.18 |  2.60 |       0.04 |

## Type discovery & counts, p50 (ms)

| Query                       | PostgreSQL | SQLite | MySQL | MariaDB | Redis | In-process |
| --------------------------- | ---------: | -----: | ----: | ------: | ----: | ---------: |
| getChainTypeNames/default   |       0.48 |   0.03 |  0.38 |    0.36 |  0.23 |       0.01 |
| getJobTypeNames/default     |       0.46 |   0.03 |  0.28 |    0.32 |  0.22 |       0.01 |
| countChains/default         |       1.71 |   0.66 |  4.45 |    5.85 |  0.19 |       0.00 |
| countChains/overdue         |       1.39 |   0.57 |  5.02 |    5.84 |  0.18 |       1.01 |
| countChains/batch100        |       3.94 |   1.12 |  2.28 |    2.65 |  0.31 |       0.02 |
| countChains/overdueBatch100 |       4.91 |   1.19 |  4.09 |    4.38 |  0.30 |       0.31 |
| countJobs/default           |       1.81 |   0.70 |  4.19 |    7.09 |  0.20 |       0.01 |
| countJobs/failing           |       1.36 |   0.57 |  1.28 |    1.93 |  0.16 |       0.09 |
| countJobs/due               |       2.24 |   0.97 |  5.20 |   10.93 |  0.19 |       0.63 |
| countJobs/batch100          |       3.32 |   0.94 |  2.51 |    3.06 |  0.28 |       0.02 |
| countJobs/failingBatch100   |       4.38 |   1.49 |  2.93 |    3.81 |  6.84 |       0.09 |
| countWorkers/default        |       0.25 |   0.03 |  0.30 |    0.33 |  0.25 |       0.13 |
| countWorkers/typeName       |       0.36 |   0.23 |  1.80 |    2.10 |  0.26 |       0.13 |
| countWorkers/batch100       |       4.42 |   7.76 |  1.87 |    2.32 |  0.40 |       0.13 |
| countWorkerJobs/default     |       0.38 |   0.04 |  0.28 |    0.47 |  0.14 |       0.00 |
| countWorkerJobs/batch100    |       3.02 |   0.66 |  1.70 |    1.79 |  0.29 |       0.03 |

## List chains, p50 (ms)

| Query                                         | PostgreSQL | SQLite | MySQL | MariaDB | Redis | In-process |
| --------------------------------------------- | ---------: | -----: | ----: | ------: | ----: | ---------: |
| listChains/noStatus/default                   |       0.42 |   0.17 |  0.44 |    0.75 |  0.56 |       0.01 |
| listChains/noStatus/nonBlocking               |       0.53 |   0.16 |  0.47 |    0.71 |  0.94 |       0.01 |
| listChains/noStatus/blocking                  |       0.36 |   0.09 |  0.30 |    0.43 |  0.15 |       0.00 |
| listChains/noStatus/fromTo                    |       0.59 |   0.16 |  0.66 |    0.73 |  0.55 |       0.01 |
| listChains/noStatus/cursor                    |       0.93 |   0.30 |  0.84 |    1.03 |  1.14 |       0.01 |
| listChains/running/default                    |       0.52 |   0.17 |  0.45 |    0.64 |  0.54 |       0.01 |
| listChains/running/nonBlocking                |       0.56 |   0.17 |  0.46 |    0.65 |  0.89 |       0.01 |
| listChains/running/blocking                   |       0.27 |   0.09 |  0.30 |    0.39 |  0.16 |       0.00 |
| listChains/running/cursor                     |       0.91 |   0.31 |  0.82 |    1.14 |  1.18 |       0.02 |
| listChains/running/overdue                    |       0.40 |   0.17 |  0.64 |    0.86 |  0.77 |       0.01 |
| listChains/running/overdueBlocking            |       1.14 |   0.22 |  1.65 |    1.17 |  1.54 |       0.01 |
| listChains/completed/default                  |       0.40 |   0.17 |  0.86 |    0.67 |  0.56 |       0.01 |
| listChains/completed/nonBlocking              |       0.47 |   0.18 |  0.78 |    0.65 |  0.88 |       0.01 |
| listChains/completed/blocking                 |       0.26 |   0.10 |  0.42 |    0.36 |  0.14 |       0.00 |
| listChains/completed/orderByCreatedAt         |       0.37 |   0.17 |  0.77 |    0.67 |  0.55 |       0.01 |
| listChains/completed/orderByCompletedAt       |       0.39 |   0.17 |  0.63 |    0.68 |  0.54 |       0.00 |
| listChains/completed/cursor                   |       0.69 |   0.31 |  1.02 |    1.15 |  1.10 |       0.01 |
| listChains/completed/orderByCreatedAtCursor   |       0.67 |   0.32 |  0.89 |    1.20 |  1.08 |       0.01 |
| listChains/completed/orderByCompletedAtCursor |       0.66 |   0.31 |  0.76 |    1.23 |  1.07 |       0.02 |

## List jobs, p50 (ms)

| Query                               | PostgreSQL | SQLite | MySQL | MariaDB | Redis | In-process |
| ----------------------------------- | ---------: | -----: | ----: | ------: | ----: | ---------: |
| listJobs/noStatus/default           |       0.71 |   0.18 |  0.63 |    0.76 |  0.43 |       0.01 |
| listJobs/noStatus/fromTo            |       0.66 |   0.18 |  0.55 |    0.71 |  0.43 |       0.01 |
| listJobs/noStatus/cursor            |       0.90 |   0.32 |  0.84 |    1.19 |  0.88 |       0.02 |
| listJobs/pending/default            |       0.96 |   0.60 |  0.62 |    0.81 |  0.50 |       0.01 |
| listJobs/pending/fromTo             |       1.12 |   0.67 |  0.66 |    0.91 |  0.51 |       0.01 |
| listJobs/pending/orderByCreatedAt   |       0.51 |   0.17 |  0.50 |    0.67 |  0.38 |       0.01 |
| listJobs/pending/cursor             |       2.25 |   1.22 |  1.24 |    1.42 |  1.00 |       0.02 |
| listJobs/blocked/default            |       0.64 |   0.17 |  0.59 |    0.73 |  0.39 |       0.01 |
| listJobs/blocked/fromTo             |       0.65 |   0.17 |  0.68 |    0.86 |  0.37 |       0.01 |
| listJobs/blocked/orderByCreatedAt   |       0.55 |   0.17 |  0.46 |    0.52 |  0.37 |       0.01 |
| listJobs/blocked/cursor             |       0.81 |   0.31 |  1.17 |    1.32 |  0.81 |       0.02 |
| listJobs/running/default            |       0.49 |   0.24 |  0.66 |    0.53 |  0.38 |       0.01 |
| listJobs/running/orderByCreatedAt   |       0.49 |   0.18 |  0.42 |    0.37 |  0.38 |       0.01 |
| listJobs/running/cursor             |       6.67 |   0.44 |  1.19 |    0.93 |  0.80 |       0.02 |
| listJobs/completed/default          |       0.69 |   0.18 |  0.63 |    0.47 |  0.39 |       0.01 |
| listJobs/completed/orderByCreatedAt |       0.71 |   0.19 |  0.56 |    0.36 |  0.39 |       0.01 |
| listJobs/completed/cursor           |       0.91 |   0.32 |  1.26 |    0.93 |  0.81 |       0.02 |
| listJobs/failing/default            |       0.50 |   0.18 |  0.55 |    0.55 |  0.38 |       0.01 |
| listJobs/failing/sparse             |       0.32 |   0.12 |  0.33 |    0.30 |  0.76 |       0.00 |
| listJobs/failing/pending            |       0.48 |   0.18 |  0.38 |    0.48 |  1.41 |       0.01 |
| listJobs/failing/running            |       0.83 |   0.10 |  0.26 |    0.30 |  0.48 |       0.00 |

## List chain jobs & blocked jobs, p50 (ms)

| Query                   | PostgreSQL | SQLite |  MySQL | MariaDB | Redis | In-process |
| ----------------------- | ---------: | -----: | -----: | ------: | ----: | ---------: |
| listChainJobs/default   |       1.32 |   0.56 |   0.32 |    1.03 |  0.37 |       0.00 |
| listChainJobs/cursor    |       3.37 |   1.06 |   0.56 |    1.72 |  0.94 |       0.01 |
| listBlockedJobs/default |     105.38 | 127.36 | 155.39 |  112.35 |  0.38 |       0.01 |
| listBlockedJobs/cursor  |     217.47 | 244.37 | 285.07 |  221.41 |  0.80 |       0.01 |

## List workers & worker jobs, p50 (ms)

| Query                  | PostgreSQL | SQLite | MySQL | MariaDB | Redis | In-process |
| ---------------------- | ---------: | -----: | ----: | ------: | ----: | ---------: |
| listWorkers/default    |       0.45 |   0.05 |  0.40 |    0.44 |  0.49 |       0.04 |
| listWorkers/typeName   |       0.44 |   0.13 |  1.14 |    0.51 |  0.78 |       0.01 |
| listWorkers/expired    |       0.22 |   0.03 |  0.27 |    0.26 |  4.44 |       0.00 |
| listWorkers/cursor     |       0.51 |   0.08 |  0.45 |    0.52 |  1.03 |       0.06 |
| listWorkerJobs/default |       0.34 |   0.10 |  0.29 |    0.30 |  0.31 |       0.00 |
| listWorkerJobs/cursor  |       0.57 |   0.18 |  0.54 |    0.53 |  0.57 |       0.01 |

## Operational queries, max (ms)

| Query                                   | PostgreSQL | SQLite | MySQL | MariaDB | Redis | In-process |
| --------------------------------------- | ---------: | -----: | ----: | ------: | ----: | ---------: |
| getChains/default                       |       0.40 |   0.06 |  1.06 |    0.45 |  0.98 |       0.10 |
| getChains/lock                          |       0.81 |   0.04 |  1.47 |    1.27 |  0.83 |       0.04 |
| getChains/batch100                      |       0.90 |   0.24 |  2.63 |    1.00 |  2.34 |       0.10 |
| getChains/lockBatch100                  |       1.23 |   0.20 |  3.77 |    3.30 |  2.27 |       0.03 |
| getChainTails/default                   |       0.30 |   0.02 |  1.95 |    0.29 |  0.58 |       0.04 |
| getChainTails/lock                      |       0.73 |   0.02 |  2.93 |    0.88 |  0.67 |       0.02 |
| getChainTails/batch100                  |       0.75 |   0.26 |  2.04 |    0.97 |  1.03 |       0.04 |
| getChainTails/lockBatch100              |       1.29 |   0.23 |  4.33 |    2.58 |  3.17 |       0.03 |
| getChainTails/lockBlockers              |       1.63 |   0.02 |  3.07 |    2.82 |  0.35 |       0.02 |
| getChainTails/lockBlockersBatch100      |       6.63 |   0.23 |  7.98 |    4.61 |  1.60 |       0.10 |
| getJobs/default                         |       0.51 |   0.02 |  1.31 |    0.23 |  0.20 |       0.03 |
| getJobs/lock                            |       1.39 |   0.02 |  2.17 |    1.01 |  0.34 |       0.02 |
| getJobs/batch100                        |       1.34 |   0.23 |  1.17 |    2.50 |  0.65 |       0.06 |
| getJobs/lockBatch100                    |       2.20 |   0.21 |  3.29 |    2.11 |  1.09 |       0.02 |
| getWorkers/default                      |       0.63 |   0.02 |  0.22 |    0.21 |  0.35 |       0.03 |
| getWorkers/lock                         |       1.89 |   0.01 |  0.64 |    0.64 |  0.34 |       0.02 |
| getWorkers/batch100                     |       0.47 |   0.06 |  0.33 |    0.30 |  2.31 |       0.08 |
| getWorkers/lockBatch100                 |      19.06 |   0.06 |  0.82 |    0.72 |  0.60 |       0.05 |
| createJobs/default                      |       2.35 |   0.05 |  1.88 |    2.30 |  0.28 |       0.04 |
| createJobs/deduplication                |       0.61 |   0.13 |  1.38 |    0.82 |  0.60 |       0.03 |
| createJobs/batch100                     |       3.45 |   0.98 |  7.88 |    7.72 |  3.15 |       0.19 |
| createJobs/deduplicationBatch100        |       1.43 |   0.42 |  2.66 |    2.33 |  1.66 |       0.24 |
| continueJobs/default                    |       1.12 |   0.08 |  1.90 |    2.95 |  0.40 |       0.03 |
| continueJobs/batch100                   |      14.37 |   1.81 | 12.68 |   14.53 |  4.59 |       0.16 |
| addJobsBlockers/default                 |       4.66 |   0.07 |  2.16 |    2.59 |  0.67 |       0.03 |
| addJobsBlockers/batch100                |       5.59 |   1.17 |  8.04 |   11.56 |  3.46 |       0.13 |
| getJobsBlockers/default                 |       0.42 |   0.03 |  0.34 |    0.78 |  0.62 |       0.04 |
| getJobsBlockers/manyBlockers            |       1.54 |   0.26 |  1.04 |    2.27 |  1.37 |       0.02 |
| getJobsBlockers/batch100                |       1.35 |   0.23 |  1.05 |    1.82 |  1.13 |       0.07 |
| unblockJobs/default                     |       1.05 |   0.13 |  2.02 |    2.17 |  0.55 |       0.02 |
| unblockJobs/batch100                    |       5.94 |   2.10 | 15.62 |    5.00 |  3.42 |       0.07 |
| startWorker/default                     |       0.34 |   0.01 |  1.08 |    2.22 |  0.59 |       0.02 |
| startWorker/batch100                    |       0.54 |   0.03 |  1.11 |    1.71 |  1.45 |       0.04 |
| extendWorkerLease/default               |       0.36 |   0.01 |  1.33 |    2.28 |  1.08 |       0.02 |
| stopWorker/default                      |       0.30 |   0.01 |  1.14 |    1.28 |  1.46 |       0.03 |
| startJobAttempts/default                |       0.50 |   0.04 |  1.93 |    2.88 |  0.22 |       0.02 |
| startJobAttempts/limit100               |       4.60 |   1.25 |  7.43 |   11.58 |  1.53 |       0.09 |
| startJobAttempts/batchLimit10           |       4.74 |   1.00 |  6.35 |    7.76 |  1.51 |       0.10 |
| startJobAttempts/batch100               |       2.43 |   0.27 |  5.55 |    8.43 |  3.41 |       0.32 |
| startJobAttempts/priorities             |       0.66 |   0.06 |  1.63 |    2.69 |  1.49 |       0.06 |
| startJobAttempts/prioritiesLimit100     |       3.04 |   1.25 |  6.18 |    7.83 |  5.67 |       0.16 |
| startJobAttempts/prioritiesBatchLimit10 |       3.53 |   0.94 |  6.73 |    5.98 |  5.51 |       0.12 |
| startJobAttempts/prioritiesBatch100     |       1.37 |   0.28 | 14.44 |    4.51 |  4.94 |       0.13 |
| completeJobs/default                    |       1.14 |   0.06 |  7.15 |    2.48 |  0.41 |       0.03 |
| completeJobs/batch100                   |       6.78 |   1.09 |  6.98 |   15.02 |  4.64 |       0.07 |
| getStartAttemptDelayMs/default          |       0.88 |   0.03 |  1.06 |    1.25 |  0.59 |       0.06 |
| getStartAttemptDelayMs/batch100         |       0.75 |   0.19 |  2.66 |    2.10 |  1.64 |       0.07 |
| rescheduleJobs/default                  |       0.64 |   0.04 |  1.93 |    2.50 |  0.44 |       0.06 |
| rescheduleJobs/batch100                 |       4.36 |   1.00 |  7.03 |    7.43 |  5.20 |       0.11 |
| setChainPriorities/default              |       1.01 |   0.04 |  1.23 |    0.97 |  0.73 |       0.12 |
| setChainPriorities/batch100             |       4.08 |   0.56 |  5.96 |    3.11 |  4.27 |       0.12 |
| deleteChains/default                    |       1.09 |   0.05 |  1.49 |    1.99 |  0.76 |       0.10 |
| deleteChains/multiJob                   |       0.85 |   0.07 |  1.57 |    2.06 |  0.83 |       0.02 |
| deleteChains/batch100                   |       2.64 |   0.85 | 29.46 |    8.04 |  4.07 |       0.06 |

## Type discovery & counts, max (ms)

| Query                       | PostgreSQL | SQLite | MySQL | MariaDB | Redis | In-process |
| --------------------------- | ---------: | -----: | ----: | ------: | ----: | ---------: |
| getChainTypeNames/default   |       0.52 |   0.04 |  0.41 |    0.47 |  0.24 |       0.04 |
| getJobTypeNames/default     |       0.53 |   0.04 |  0.32 |    0.39 |  0.23 |       0.04 |
| countChains/default         |       2.04 |   0.71 |  4.93 |    6.46 |  0.28 |       0.20 |
| countChains/overdue         |       1.56 |   0.61 |  5.27 |    6.27 |  0.19 |     405.48 |
| countChains/batch100        |       4.31 |   2.98 |  2.61 |    3.28 |  0.38 |       0.09 |
| countChains/overdueBatch100 |       5.95 |   1.25 |  4.35 |    5.47 |  0.32 |       1.03 |
| countJobs/default           |       1.87 |   0.76 |  5.67 |    7.43 |  0.21 |       0.08 |
| countJobs/failing           |       1.57 |   0.61 |  1.35 |    2.02 |  0.19 |       2.60 |
| countJobs/due               |       2.34 |   0.99 |  5.56 |   11.53 |  0.20 |     348.49 |
| countJobs/batch100          |       3.49 |   1.03 |  3.55 |    3.34 |  0.31 |       0.09 |
| countJobs/failingBatch100   |       4.72 |   1.84 |  3.09 |    3.94 |  8.96 |       0.36 |
| countWorkers/default        |       0.32 |   0.04 |  0.40 |    0.41 |  0.28 |       0.49 |
| countWorkers/typeName       |       0.39 |   0.24 |  1.98 |    2.14 |  0.28 |       0.17 |
| countWorkers/batch100       |       5.04 |   7.83 |  1.94 |    2.56 |  0.42 |       0.18 |
| countWorkerJobs/default     |       0.42 |   0.05 |  0.31 |    0.66 |  0.14 |       0.04 |
| countWorkerJobs/batch100    |       5.73 |   0.70 |  1.79 |    1.95 |  0.32 |       0.06 |

## List chains, max (ms)

| Query                                         | PostgreSQL | SQLite | MySQL | MariaDB | Redis | In-process |
| --------------------------------------------- | ---------: | -----: | ----: | ------: | ----: | ---------: |
| listChains/noStatus/default                   |       0.45 |   0.20 |  0.49 |    1.01 |  0.62 |     314.49 |
| listChains/noStatus/nonBlocking               |       0.67 |   0.19 |  0.49 |    0.75 |  1.12 |     310.00 |
| listChains/noStatus/blocking                  |       0.42 |   0.15 |  0.33 |    0.61 |  0.19 |      18.24 |
| listChains/noStatus/fromTo                    |       0.71 |   0.17 |  1.07 |    0.77 |  0.59 |       0.08 |
| listChains/noStatus/cursor                    |       1.10 |   0.33 |  1.41 |    1.07 |  3.30 |       0.07 |
| listChains/running/default                    |       0.57 |   0.17 |  0.89 |    0.68 |  0.59 |     272.17 |
| listChains/running/nonBlocking                |       0.62 |   0.21 |  1.29 |    0.70 |  1.02 |     320.77 |
| listChains/running/blocking                   |       0.28 |   0.10 |  0.81 |    0.40 |  0.41 |      32.41 |
| listChains/running/cursor                     |       0.96 |   0.33 |  2.33 |    1.21 |  2.05 |       0.12 |
| listChains/running/overdue                    |       0.51 |   0.17 |  1.65 |    1.02 |  1.59 |       0.07 |
| listChains/running/overdueBlocking            |       2.66 |   0.30 |  2.52 |    7.94 |  1.61 |      28.13 |
| listChains/completed/default                  |       0.44 |   0.17 |  1.25 |    0.72 |  0.62 |     112.39 |
| listChains/completed/nonBlocking              |       0.47 |   0.19 |  3.24 |    0.77 |  0.91 |      85.65 |
| listChains/completed/blocking                 |       0.28 |   0.11 |  1.48 |    0.39 |  0.18 |      19.47 |
| listChains/completed/orderByCreatedAt         |       0.40 |   0.21 |  0.86 |    0.80 |  0.60 |      51.62 |
| listChains/completed/orderByCompletedAt       |       0.40 |   2.03 |  0.88 |    0.70 |  0.57 |       0.05 |
| listChains/completed/cursor                   |       0.78 |   0.33 |  1.09 |    1.24 |  1.13 |       0.06 |
| listChains/completed/orderByCreatedAtCursor   |       0.72 |   0.33 |  0.96 |    1.32 |  1.13 |       0.03 |
| listChains/completed/orderByCompletedAtCursor |       0.68 |   0.36 |  0.95 |    1.38 |  1.12 |       0.03 |

## List jobs, max (ms)

| Query                               | PostgreSQL | SQLite | MySQL | MariaDB | Redis | In-process |
| ----------------------------------- | ---------: | -----: | ----: | ------: | ----: | ---------: |
| listJobs/noStatus/default           |       0.84 |   0.22 |  0.83 |    0.88 |  0.47 |     436.79 |
| listJobs/noStatus/fromTo            |       0.71 |   0.18 |  0.62 |    0.93 |  2.27 |       0.05 |
| listJobs/noStatus/cursor            |       1.08 |   0.34 |  0.90 |    1.40 |  0.93 |       0.10 |
| listJobs/pending/default            |       1.01 |   0.70 |  0.66 |    1.02 |  0.58 |       0.03 |
| listJobs/pending/fromTo             |       1.19 |   0.75 |  0.68 |    1.01 |  0.54 |       0.03 |
| listJobs/pending/orderByCreatedAt   |       0.55 |   0.19 |  0.53 |    0.73 |  0.44 |     231.85 |
| listJobs/pending/cursor             |       2.52 |   1.31 |  1.38 |    1.62 |  1.04 |       0.08 |
| listJobs/blocked/default            |       0.68 |   0.21 |  0.64 |    0.82 |  0.40 |     165.33 |
| listJobs/blocked/fromTo             |       0.68 |   0.18 |  0.77 |    0.90 |  0.45 |       0.04 |
| listJobs/blocked/orderByCreatedAt   |       0.61 |   0.17 |  0.48 |    0.59 |  0.40 |     162.20 |
| listJobs/blocked/cursor             |       0.88 |   0.34 |  1.27 |    1.62 |  0.83 |       0.08 |
| listJobs/running/default            |       0.53 |   0.28 |  0.79 |    3.43 |  0.50 |      48.89 |
| listJobs/running/orderByCreatedAt   |       0.51 |   0.19 |  0.57 |    0.41 |  0.41 |      46.80 |
| listJobs/running/cursor             |       7.34 |   0.48 |  1.73 |    1.07 |  0.84 |       0.08 |
| listJobs/completed/default          |       0.74 |   0.22 |  0.69 |    0.50 |  0.41 |     116.76 |
| listJobs/completed/orderByCreatedAt |       0.77 |   0.20 |  0.66 |    0.41 |  0.41 |      86.32 |
| listJobs/completed/cursor           |       1.24 |   0.36 |  1.39 |    0.97 |  2.90 |       0.12 |
| listJobs/failing/default            |       0.55 |   0.23 |  3.00 |    0.71 |  0.40 |       0.04 |
| listJobs/failing/sparse             |       0.36 |   0.15 |  0.40 |    0.42 |  0.86 |       0.02 |
| listJobs/failing/pending            |       0.51 |   0.19 |  0.41 |    0.53 |  1.50 |       0.04 |
| listJobs/failing/running            |       0.85 |   0.10 |  0.29 |    0.40 |  0.52 |       0.03 |

## List chain jobs & blocked jobs, max (ms)

| Query                   | PostgreSQL | SQLite |  MySQL | MariaDB | Redis | In-process |
| ----------------------- | ---------: | -----: | -----: | ------: | ----: | ---------: |
| listChainJobs/default   |       2.18 |   0.58 |   0.57 |    1.08 |  0.42 |       0.04 |
| listChainJobs/cursor    |       4.43 |   1.09 |   0.61 |    1.80 |  1.20 |       0.05 |
| listBlockedJobs/default |     117.47 | 164.26 | 172.23 |  114.13 |  0.42 |       0.06 |
| listBlockedJobs/cursor  |     226.56 | 248.57 | 293.54 |  224.16 |  1.06 |       0.03 |

## List workers & worker jobs, max (ms)

| Query                  | PostgreSQL | SQLite | MySQL | MariaDB | Redis | In-process |
| ---------------------- | ---------: | -----: | ----: | ------: | ----: | ---------: |
| listWorkers/default    |       0.53 |   0.06 |  0.50 |    0.66 |  0.65 |       0.24 |
| listWorkers/typeName   |       0.50 |   0.17 |  1.17 |    0.66 |  0.89 |       0.04 |
| listWorkers/expired    |       0.26 |   0.04 |  0.29 |    0.32 |  4.86 |       0.02 |
| listWorkers/cursor     |       0.53 |   0.09 |  0.49 |    0.62 |  1.08 |       0.09 |
| listWorkerJobs/default |       0.42 |   0.11 |  0.33 |    0.35 |  0.34 |       0.03 |
| listWorkerJobs/cursor  |       0.60 |   0.20 |  0.59 |    0.58 |  0.59 |       0.03 |

## Environment

| Setting    |                                   Value |
| ---------- | --------------------------------------: |
| Machine    |           Apple M5 Pro, 15 cores, 48 GB |
| Power mode |                              High power |
| OS         |                            macOS 26.7.3 |
| Runtime    |                        Node.js v24.22.1 |
| Containers | Docker Desktop 4.101.0 (247714) 29.10.1 |

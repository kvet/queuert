# Query performance

Last run 2026-12-16 · commit c7faa5f8 · load average 3.01 · In-process at scale 100

## Operational queries, p50 (ms)

| Query                                   | PostgreSQL | SQLite | In-process |
| --------------------------------------- | ---------: | -----: | ---------: |
| getChains/default                       |       0.34 |   0.03 |       0.00 |
| getChains/lock                          |       0.73 |   0.02 |       0.00 |
| getChains/batch100                      |       0.81 |   0.23 |       0.01 |
| getChains/lockBatch100                  |       1.16 |   0.20 |       0.01 |
| getChainTails/default                   |       0.57 |   0.01 |       0.00 |
| getChainTails/lock                      |       0.94 |   0.02 |       0.00 |
| getChainTails/batch100                  |       0.84 |   0.22 |       0.02 |
| getChainTails/lockBatch100              |       1.17 |   0.21 |       0.02 |
| getJobs/default                         |       0.28 |   0.02 |       0.00 |
| getJobs/lock                            |       0.71 |   0.01 |       0.00 |
| getJobs/batch100                        |       1.12 |   0.21 |       0.01 |
| getJobs/lockBatch100                    |       1.95 |   0.19 |       0.01 |
| getWorkers/default                      |       0.21 |   0.01 |       0.00 |
| getWorkers/lock                         |       0.90 |   0.02 |       0.00 |
| getWorkers/batch100                     |       0.34 |   0.05 |       0.03 |
| getWorkers/lockBatch100                 |       0.97 |   0.05 |       0.03 |
| createJobs/default                      |       1.52 |   0.03 |       0.01 |
| createJobs/deduplication                |       0.60 |   0.03 |       0.00 |
| createJobs/batch100                     |       3.30 |   0.92 |       0.14 |
| createJobs/deduplicationBatch100        |       1.23 |   0.33 |       0.03 |
| continueJobs/default                    |       0.96 |   0.07 |       0.01 |
| continueJobs/batch100                   |       8.76 |   1.91 |       0.14 |
| addJobsBlockers/default                 |       1.16 |   0.06 |       0.00 |
| addJobsBlockers/batch100                |       3.47 |   1.04 |       0.10 |
| getJobsBlockers/default                 |       0.31 |   0.02 |       0.00 |
| getJobsBlockers/manyBlockers            |       0.89 |   0.25 |       0.00 |
| getJobsBlockers/batch100                |       0.82 |   0.25 |       0.01 |
| blockJobs/default                       |       1.16 |   0.03 |       0.00 |
| blockJobs/batch100                      |       3.75 |   0.56 |       0.05 |
| unblockJobs/default                     |       0.97 |   0.04 |       0.01 |
| unblockJobs/batch100                    |       5.02 |   0.52 |       0.06 |
| startWorker/default                     |       0.28 |   0.01 |       0.00 |
| startWorker/batch100                    |       0.32 |   0.02 |       0.01 |
| extendWorkerLease/default               |       0.28 |   0.01 |       0.00 |
| stopWorker/default                      |       0.24 |   0.01 |       0.00 |
| startJobAttempts/default                |       0.40 |   0.03 |       0.00 |
| startJobAttempts/limit100               |       2.80 |   1.11 |       0.09 |
| startJobAttempts/batchLimit10           |       3.09 |   0.85 |       0.08 |
| startJobAttempts/batch100               |       2.15 |   0.23 |       0.07 |
| startJobAttempts/priorities             |       0.67 |   0.04 |       0.01 |
| startJobAttempts/prioritiesLimit100     |       3.19 |   1.11 |       0.12 |
| startJobAttempts/prioritiesBatchLimit10 |       3.41 |   0.80 |       0.11 |
| startJobAttempts/prioritiesBatch100     |       1.40 |   0.26 |       0.06 |
| completeJobs/default                    |       0.81 |   0.04 |       0.00 |
| completeJobs/batch100                   |       5.51 |   1.06 |       0.05 |
| getStartAttemptDelayMs/default          |       0.70 |   0.01 |       0.00 |
| getStartAttemptDelayMs/batch100         |       0.62 |   0.17 |       0.04 |
| rescheduleJobs/default                  |       0.37 |   0.01 |       0.00 |
| rescheduleJobs/batch100                 |       3.19 |   0.75 |       0.06 |
| setChainPriorities/default              |       0.62 |   0.04 |       0.01 |
| setChainPriorities/batch100             |       3.20 |   0.55 |       0.10 |
| deleteChains/default                    |       1.19 |   0.05 |       0.01 |
| deleteChains/multiJob                   |       1.11 |   0.05 |       0.00 |
| deleteChains/batch100                   |       3.15 |   1.01 |       0.04 |

## Type discovery & counts, p50 (ms)

| Query                       | PostgreSQL | SQLite | In-process |
| --------------------------- | ---------: | -----: | ---------: |
| getChainTypeNames/default   |       0.40 |   0.03 |       0.01 |
| getJobTypeNames/default     |       0.40 |   0.03 |       0.01 |
| countChains/default         |       0.86 |   0.24 |       0.00 |
| countChains/overdue         |       1.47 |   0.72 |       0.84 |
| countChains/batch100        |       4.01 |   0.78 |       0.02 |
| countChains/overdueBatch100 |       5.18 |   1.24 |       0.32 |
| countJobs/default           |       2.32 |   0.73 |       0.01 |
| countJobs/failing           |       1.61 |   0.55 |       0.09 |
| countJobs/due               |       2.28 |   0.98 |       0.83 |
| countJobs/batch100          |       3.40 |   0.74 |       0.02 |
| countJobs/failingBatch100   |       4.50 |   1.35 |       0.09 |
| countWorkers/default        |       0.28 |   0.03 |       0.13 |
| countWorkers/typeName       |       0.37 |   0.25 |       0.13 |
| countWorkers/batch100       |       4.15 |   7.98 |       0.14 |
| countWorkerJobs/default     |       0.34 |   0.04 |       0.00 |
| countWorkerJobs/batch100    |       3.35 |   0.67 |       0.03 |

## List chains, p50 (ms)

| Query                               | PostgreSQL | SQLite | In-process |
| ----------------------------------- | ---------: | -----: | ---------: |
| listChains/noStatus/default         |       0.48 |   0.17 |       0.01 |
| listChains/noStatus/nonBlocking     |       0.61 |   0.16 |       0.01 |
| listChains/noStatus/blocking        |       0.39 |   0.10 |       0.00 |
| listChains/noStatus/fromTo          |       0.49 |   0.17 |       0.01 |
| listChains/noStatus/cursor          |       0.85 |   0.29 |       0.01 |
| listChains/pending/default          |       0.53 |   0.16 |       0.01 |
| listChains/pending/nonBlocking      |       0.59 |   0.16 |       0.01 |
| listChains/pending/blocking         |       0.37 |   0.08 |       0.00 |
| listChains/pending/cursor           |       0.82 |   0.28 |       0.02 |
| listChains/running/default          |       0.46 |   0.16 |       0.01 |
| listChains/running/nonBlocking      |       0.56 |   0.16 |       0.01 |
| listChains/running/blocking         |       0.36 |   0.09 |       0.00 |
| listChains/running/cursor           |       0.83 |   0.30 |       0.01 |
| listChains/noStatus/overdue         |       0.43 |   0.16 |       0.01 |
| listChains/noStatus/overdueBlocking |       1.36 |   0.19 |       0.01 |
| listChains/completed/default        |       0.42 |   0.18 |       0.01 |
| listChains/completed/nonBlocking    |       0.54 |   0.17 |       0.01 |
| listChains/completed/blocking       |       0.35 |   0.08 |       0.00 |
| listChains/completed/cursor         |       0.76 |   0.31 |       0.01 |

## List jobs, p50 (ms)

| Query                               | PostgreSQL | SQLite | In-process |
| ----------------------------------- | ---------: | -----: | ---------: |
| listJobs/noStatus/default           |       0.67 |   0.18 |       0.01 |
| listJobs/noStatus/fromTo            |       0.57 |   0.17 |       0.01 |
| listJobs/noStatus/cursor            |       0.77 |   0.32 |       0.02 |
| listJobs/pending/default            |       0.99 |   0.59 |       0.01 |
| listJobs/pending/fromTo             |       1.13 |   0.66 |       0.01 |
| listJobs/pending/orderByCreatedAt   |       0.49 |   0.18 |       0.01 |
| listJobs/pending/cursor             |       2.01 |   1.25 |       0.02 |
| listJobs/blocked/default            |       0.48 |   0.17 |       0.01 |
| listJobs/blocked/fromTo             |       0.49 |   0.18 |       0.01 |
| listJobs/blocked/orderByCreatedAt   |       0.47 |   0.17 |       0.01 |
| listJobs/blocked/cursor             |       0.79 |   0.32 |       0.01 |
| listJobs/running/default            |       0.48 |   0.26 |       0.01 |
| listJobs/running/orderByCreatedAt   |       0.47 |   0.19 |       0.01 |
| listJobs/running/cursor             |       6.24 |   0.54 |       0.02 |
| listJobs/completed/default          |       0.66 |   0.23 |       0.01 |
| listJobs/completed/orderByCreatedAt |       0.67 |   0.20 |       0.01 |
| listJobs/completed/cursor           |       0.93 |   0.34 |       0.01 |
| listJobs/failing/default            |       0.46 |   0.18 |       0.01 |
| listJobs/failing/sparse             |       0.40 |   0.12 |       0.00 |
| listJobs/failing/pending            |       0.53 |   0.18 |       0.01 |
| listJobs/failing/running            |       0.79 |   0.10 |       0.00 |

## List chain jobs & blocked jobs, p50 (ms)

| Query                   | PostgreSQL | SQLite | In-process |
| ----------------------- | ---------: | -----: | ---------: |
| listChainJobs/default   |       1.33 |   0.60 |       0.01 |
| listChainJobs/cursor    |       2.60 |   1.15 |       0.01 |
| listBlockedJobs/default |     115.08 | 135.25 |       0.01 |
| listBlockedJobs/cursor  |     222.33 | 266.46 |       0.01 |

## List workers & worker jobs, p50 (ms)

| Query                  | PostgreSQL | SQLite | In-process |
| ---------------------- | ---------: | -----: | ---------: |
| listWorkers/default    |       0.44 |   0.06 |       0.04 |
| listWorkers/typeName   |       0.52 |   0.13 |       0.01 |
| listWorkers/expired    |       0.23 |   0.03 |       0.01 |
| listWorkers/cursor     |       0.49 |   0.08 |       0.06 |
| listWorkerJobs/default |       0.34 |   0.09 |       0.00 |
| listWorkerJobs/cursor  |       0.59 |   0.18 |       0.01 |

## Operational queries, max (ms)

| Query                                   | PostgreSQL | SQLite | In-process |
| --------------------------------------- | ---------: | -----: | ---------: |
| getChains/default                       |       0.41 |   0.05 |       0.11 |
| getChains/lock                          |       0.90 |   0.04 |       0.04 |
| getChains/batch100                      |       0.97 |   0.26 |       0.10 |
| getChains/lockBatch100                  |       2.14 |   0.21 |       0.03 |
| getChainTails/default                   |       0.70 |   0.02 |       0.04 |
| getChainTails/lock                      |       1.53 |   0.02 |       0.02 |
| getChainTails/batch100                  |       1.35 |   0.28 |       0.04 |
| getChainTails/lockBatch100              |       1.20 |   0.23 |       0.04 |
| getJobs/default                         |       0.32 |   0.02 |       0.02 |
| getJobs/lock                            |       0.83 |   0.02 |       0.02 |
| getJobs/batch100                        |       2.23 |   0.24 |       0.06 |
| getJobs/lockBatch100                    |       2.31 |   0.21 |       0.02 |
| getWorkers/default                      |       0.30 |   0.02 |       0.03 |
| getWorkers/lock                         |       1.00 |   0.06 |       0.02 |
| getWorkers/batch100                     |       0.40 |   0.06 |       0.08 |
| getWorkers/lockBatch100                 |       1.14 |   0.06 |       0.05 |
| createJobs/default                      |       1.81 |   0.05 |       0.04 |
| createJobs/deduplication                |       0.88 |   0.13 |       0.03 |
| createJobs/batch100                     |       4.72 |   1.03 |       0.20 |
| createJobs/deduplicationBatch100        |       1.31 |   0.37 |       0.22 |
| continueJobs/default                    |       1.26 |   0.09 |       0.03 |
| continueJobs/batch100                   |      10.70 |   2.21 |       0.19 |
| addJobsBlockers/default                 |       1.42 |   0.13 |       0.03 |
| addJobsBlockers/batch100                |       4.02 |   1.15 |       0.14 |
| getJobsBlockers/default                 |       0.40 |   0.03 |       0.02 |
| getJobsBlockers/manyBlockers            |       0.90 |   0.27 |       0.03 |
| getJobsBlockers/batch100                |       1.02 |   0.30 |       0.07 |
| blockJobs/default                       |       1.56 |   0.03 |       0.03 |
| blockJobs/batch100                      |       7.91 |   0.60 |       0.08 |
| unblockJobs/default                     |       1.13 |   0.05 |       0.04 |
| unblockJobs/batch100                    |       5.73 |   0.59 |       0.08 |
| startWorker/default                     |       0.33 |   0.01 |       0.02 |
| startWorker/batch100                    |       5.79 |   0.03 |       0.03 |
| extendWorkerLease/default               |       0.31 |   0.01 |       0.02 |
| stopWorker/default                      |       0.26 |   0.02 |       0.03 |
| startJobAttempts/default                |       0.90 |   0.04 |       0.02 |
| startJobAttempts/limit100               |       3.43 |   1.18 |       0.10 |
| startJobAttempts/batchLimit10           |       3.93 |   2.52 |       0.09 |
| startJobAttempts/batch100               |       2.47 |   0.26 |       0.32 |
| startJobAttempts/priorities             |       0.71 |   0.05 |       0.04 |
| startJobAttempts/prioritiesLimit100     |       3.24 |   1.16 |       0.25 |
| startJobAttempts/prioritiesBatchLimit10 |       3.76 |   0.90 |       0.15 |
| startJobAttempts/prioritiesBatch100     |       1.74 |   0.28 |       0.13 |
| completeJobs/default                    |       0.91 |   0.05 |       0.03 |
| completeJobs/batch100                   |       6.95 |   1.13 |       0.07 |
| getStartAttemptDelayMs/default          |       0.80 |   0.02 |       0.06 |
| getStartAttemptDelayMs/batch100         |       0.69 |   0.18 |       0.08 |
| rescheduleJobs/default                  |       0.45 |   0.02 |       0.03 |
| rescheduleJobs/batch100                 |       3.81 |   0.78 |       0.09 |
| setChainPriorities/default              |       0.67 |   0.05 |       0.09 |
| setChainPriorities/batch100             |       3.76 |   0.63 |       0.12 |
| deleteChains/default                    |       1.41 |   0.08 |       0.11 |
| deleteChains/multiJob                   |       1.21 |   0.10 |       0.02 |
| deleteChains/batch100                   |       3.42 |   1.25 |       0.06 |

## Type discovery & counts, max (ms)

| Query                       | PostgreSQL | SQLite | In-process |
| --------------------------- | ---------: | -----: | ---------: |
| getChainTypeNames/default   |       0.43 |   0.04 |       0.05 |
| getJobTypeNames/default     |       0.43 |   0.04 |       0.07 |
| countChains/default         |       1.01 |   0.26 |       0.07 |
| countChains/overdue         |       1.54 |   0.74 |     480.41 |
| countChains/batch100        |       4.17 |   0.95 |       0.08 |
| countChains/overdueBatch100 |       5.63 |   1.40 |       1.08 |
| countJobs/default           |       2.42 |   0.78 |       0.09 |
| countJobs/failing           |       1.76 |   0.62 |       0.69 |
| countJobs/due               |       2.42 |   1.04 |     329.16 |
| countJobs/batch100          |       3.64 |   0.82 |       0.10 |
| countJobs/failingBatch100   |       4.76 |   1.84 |       0.32 |
| countWorkers/default        |       0.33 |   0.04 |       0.38 |
| countWorkers/typeName       |       0.40 |   0.27 |       0.16 |
| countWorkers/batch100       |       4.47 |   8.06 |       0.16 |
| countWorkerJobs/default     |       0.69 |   0.05 |       0.05 |
| countWorkerJobs/batch100    |       3.54 |   0.71 |       0.08 |

## List chains, max (ms)

| Query                               | PostgreSQL | SQLite | In-process |
| ----------------------------------- | ---------: | -----: | ---------: |
| listChains/noStatus/default         |       0.51 |   0.21 |     409.30 |
| listChains/noStatus/nonBlocking     |       0.64 |   0.16 |     396.61 |
| listChains/noStatus/blocking        |       0.43 |   0.14 |      29.13 |
| listChains/noStatus/fromTo          |       0.55 |   0.25 |       0.08 |
| listChains/noStatus/cursor          |       0.95 |   0.33 |       0.07 |
| listChains/pending/default          |       0.58 |   0.17 |     209.46 |
| listChains/pending/nonBlocking      |       0.63 |   0.24 |     201.17 |
| listChains/pending/blocking         |       0.41 |   0.09 |      37.65 |
| listChains/pending/cursor           |       0.92 |   0.30 |       0.12 |
| listChains/running/default          |       3.47 |   0.17 |     187.66 |
| listChains/running/nonBlocking      |       0.59 |   0.18 |     191.02 |
| listChains/running/blocking         |       0.43 |   0.16 |      30.86 |
| listChains/running/cursor           |       1.19 |   0.32 |       1.86 |
| listChains/noStatus/overdue         |       0.45 |   0.17 |       0.05 |
| listChains/noStatus/overdueBlocking |       2.17 |   0.20 |      39.00 |
| listChains/completed/default        |       0.44 |   0.25 |      89.65 |
| listChains/completed/nonBlocking    |       0.57 |   0.19 |      83.02 |
| listChains/completed/blocking       |       0.39 |   0.09 |      35.17 |
| listChains/completed/cursor         |       0.79 |   0.37 |       0.09 |

## List jobs, max (ms)

| Query                               | PostgreSQL | SQLite | In-process |
| ----------------------------------- | ---------: | -----: | ---------: |
| listJobs/noStatus/default           |       0.72 |   0.22 |     411.45 |
| listJobs/noStatus/fromTo            |       0.64 |   0.19 |       0.05 |
| listJobs/noStatus/cursor            |       0.88 |   0.38 |       0.15 |
| listJobs/pending/default            |       1.05 |   0.70 |       0.03 |
| listJobs/pending/fromTo             |       1.15 |   0.68 |       0.02 |
| listJobs/pending/orderByCreatedAt   |       0.59 |   0.25 |     214.24 |
| listJobs/pending/cursor             |       2.11 |   1.34 |       0.09 |
| listJobs/blocked/default            |       0.54 |   0.18 |     156.14 |
| listJobs/blocked/fromTo             |       0.50 |   0.23 |       0.05 |
| listJobs/blocked/orderByCreatedAt   |       0.51 |   0.18 |     154.01 |
| listJobs/blocked/cursor             |       0.89 |   0.35 |       0.07 |
| listJobs/running/default            |       0.56 |   0.26 |      45.55 |
| listJobs/running/orderByCreatedAt   |       0.48 |   0.29 |      46.10 |
| listJobs/running/cursor             |       6.67 |   1.03 |       0.08 |
| listJobs/completed/default          |       0.74 |   0.27 |     108.54 |
| listJobs/completed/orderByCreatedAt |       0.71 |   0.22 |      83.62 |
| listJobs/completed/cursor           |       1.17 |   0.37 |       0.06 |
| listJobs/failing/default            |       0.49 |   0.24 |       0.03 |
| listJobs/failing/sparse             |       0.82 |   0.15 |       0.02 |
| listJobs/failing/pending            |       0.56 |   0.19 |       0.04 |
| listJobs/failing/running            |       0.83 |   0.10 |       0.01 |

## List chain jobs & blocked jobs, max (ms)

| Query                   | PostgreSQL | SQLite | In-process |
| ----------------------- | ---------: | -----: | ---------: |
| listChainJobs/default   |       1.91 |   0.74 |       0.04 |
| listChainJobs/cursor    |       2.74 |   1.50 |       0.05 |
| listBlockedJobs/default |     124.21 | 153.30 |       0.06 |
| listBlockedJobs/cursor  |     225.77 | 283.39 |       0.03 |

## List workers & worker jobs, max (ms)

| Query                  | PostgreSQL | SQLite | In-process |
| ---------------------- | ---------: | -----: | ---------: |
| listWorkers/default    |       0.50 |   0.13 |       0.25 |
| listWorkers/typeName   |       0.56 |   2.18 |       0.04 |
| listWorkers/expired    |       0.27 |   0.04 |       0.02 |
| listWorkers/cursor     |       0.64 |   0.09 |       0.10 |
| listWorkerJobs/default |       0.37 |   0.11 |       0.04 |
| listWorkerJobs/cursor  |       0.63 |   0.20 |       0.03 |

## Environment

| Setting    |                                   Value |
| ---------- | --------------------------------------: |
| Machine    |           Apple M5 Pro, 15 cores, 48 GB |
| Power mode |                              High power |
| OS         |                              macOS 27.3 |
| Runtime    |                        Node.js v24.22.1 |
| Containers | Docker Desktop 4.103.0 (249122) 29.10.2 |

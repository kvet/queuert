# Query performance

Last run 2026-12-17 · commit 180f7039 · load average 2.56 · In-process at scale 100

## Operational queries, p50 (ms)

| Query                                   | PostgreSQL | SQLite | In-process |
| --------------------------------------- | ---------: | -----: | ---------: |
| getChains/default                       |       0.35 |   0.04 |       0.00 |
| getChains/lock                          |       1.01 |   0.02 |       0.00 |
| getChains/batch100                      |       0.77 |   0.24 |       0.01 |
| getChains/lockBatch100                  |       1.59 |   0.20 |       0.01 |
| getChainTails/default                   |       0.30 |   0.01 |       0.00 |
| getChainTails/lock                      |       0.85 |   0.02 |       0.00 |
| getChainTails/batch100                  |       0.68 |   0.22 |       0.02 |
| getChainTails/lockBatch100              |       1.35 |   0.21 |       0.02 |
| getJobs/default                         |       0.27 |   0.02 |       0.00 |
| getJobs/lock                            |       0.86 |   0.01 |       0.00 |
| getJobs/batch100                        |       0.68 |   0.22 |       0.01 |
| getJobs/lockBatch100                    |       2.29 |   0.20 |       0.01 |
| getWorkers/default                      |       0.20 |   0.01 |       0.00 |
| getWorkers/lock                         |       0.83 |   0.01 |       0.00 |
| getWorkers/batch100                     |       0.33 |   0.05 |       0.03 |
| getWorkers/lockBatch100                 |       0.89 |   0.05 |       0.03 |
| createJobs/default                      |       1.56 |   0.04 |       0.01 |
| createJobs/deduplication                |       0.63 |   0.03 |       0.00 |
| createJobs/batch100                     |       3.94 |   0.91 |       0.15 |
| createJobs/deduplicationBatch100        |       1.44 |   0.33 |       0.03 |
| continueJobs/default                    |       1.14 |   0.07 |       0.01 |
| continueJobs/batch100                   |       9.65 |   1.95 |       0.18 |
| addJobsBlockers/default                 |       3.60 |   0.06 |       0.00 |
| addJobsBlockers/batch100                |       7.16 |   1.10 |       0.10 |
| getJobsBlockers/default                 |       0.36 |   0.02 |       0.00 |
| getJobsBlockers/manyBlockers            |       0.92 |   0.25 |       0.01 |
| getJobsBlockers/batch100                |       0.86 |   0.24 |       0.01 |
| blockJobs/default                       |       1.04 |   0.03 |       0.00 |
| blockJobs/batch100                      |       4.35 |   0.57 |       0.05 |
| unblockJobs/default                     |       1.27 |   0.04 |       0.01 |
| unblockJobs/batch100                    |       5.46 |   0.53 |       0.06 |
| startWorker/default                     |       0.32 |   0.01 |       0.00 |
| startWorker/batch100                    |       0.34 |   0.02 |       0.01 |
| extendWorkerLease/default               |       0.28 |   0.01 |       0.00 |
| stopWorker/default                      |       0.24 |   0.01 |       0.00 |
| startJobAttempts/default                |       0.36 |   0.03 |       0.00 |
| startJobAttempts/limit100               |       2.83 |   1.12 |       0.08 |
| startJobAttempts/batchLimit10           |       2.88 |   0.89 |       0.08 |
| startJobAttempts/batch100               |       2.08 |   0.24 |       0.07 |
| startJobAttempts/priorities             |       0.78 |   0.04 |       0.01 |
| startJobAttempts/prioritiesLimit100     |       2.62 |   1.15 |       0.12 |
| startJobAttempts/prioritiesBatchLimit10 |       2.79 |   0.84 |       0.11 |
| startJobAttempts/prioritiesBatch100     |       1.24 |   0.27 |       0.06 |
| completeJobs/default                    |       1.02 |   0.04 |       0.00 |
| completeJobs/batch100                   |       4.99 |   1.07 |       0.05 |
| getStartAttemptDelayMs/default          |       0.70 |   0.01 |       0.00 |
| getStartAttemptDelayMs/batch100         |       0.54 |   0.17 |       0.04 |
| rescheduleJobs/default                  |       0.39 |   0.01 |       0.00 |
| rescheduleJobs/batch100                 |       2.92 |   0.75 |       0.06 |
| setChainPriorities/default              |       0.57 |   0.04 |       0.01 |
| setChainPriorities/batch100             |       2.84 |   0.52 |       0.10 |
| deleteChains/default                    |       1.17 |   0.04 |       0.01 |
| deleteChains/multiJob                   |       1.05 |   0.04 |       0.00 |
| deleteChains/batch100                   |       2.65 |   0.95 |       0.04 |

## Type discovery & counts, p50 (ms)

| Query                       | PostgreSQL | SQLite | In-process |
| --------------------------- | ---------: | -----: | ---------: |
| getChainTypeNames/default   |       0.38 |   0.04 |       0.01 |
| getJobTypeNames/default     |       0.36 |   0.03 |       0.01 |
| countChains/default         |       0.79 |   0.23 |       0.00 |
| countChains/overdue         |       1.47 |   0.72 |       0.79 |
| countChains/batch100        |       3.63 |   0.84 |       0.02 |
| countChains/overdueBatch100 |       5.01 |   1.23 |       0.34 |
| countJobs/default           |       2.17 |   0.74 |       0.00 |
| countJobs/failing           |       1.45 |   0.51 |       0.09 |
| countJobs/due               |       2.20 |   1.01 |       0.80 |
| countJobs/batch100          |       3.53 |   0.75 |       0.02 |
| countJobs/failingBatch100   |       4.60 |   1.33 |       0.09 |
| countWorkers/default        |       0.29 |   0.03 |       0.13 |
| countWorkers/typeName       |       0.41 |   0.25 |       0.13 |
| countWorkers/batch100       |       4.04 |   8.01 |       0.12 |
| countWorkerJobs/default     |       0.35 |   0.04 |       0.00 |
| countWorkerJobs/batch100    |       3.26 |   0.66 |       0.03 |

## List chains, p50 (ms)

| Query                               | PostgreSQL | SQLite | In-process |
| ----------------------------------- | ---------: | -----: | ---------: |
| listChains/noStatus/default         |       0.48 |   0.16 |       0.01 |
| listChains/noStatus/nonBlocking     |       0.64 |   0.16 |       0.01 |
| listChains/noStatus/blocking        |       0.37 |   0.09 |       0.00 |
| listChains/noStatus/fromTo          |       0.48 |   0.16 |       0.01 |
| listChains/noStatus/cursor          |       0.82 |   0.28 |       0.01 |
| listChains/pending/default          |       0.46 |   0.16 |       0.01 |
| listChains/pending/nonBlocking      |       0.57 |   0.16 |       0.01 |
| listChains/pending/blocking         |       0.38 |   0.08 |       0.00 |
| listChains/pending/cursor           |       0.87 |   0.29 |       0.02 |
| listChains/running/default          |       0.47 |   0.16 |       0.01 |
| listChains/running/nonBlocking      |       0.59 |   0.16 |       0.01 |
| listChains/running/blocking         |       0.35 |   0.09 |       0.00 |
| listChains/running/cursor           |       0.87 |   0.31 |       0.01 |
| listChains/noStatus/overdue         |       0.49 |   0.16 |       0.01 |
| listChains/noStatus/overdueBlocking |       1.32 |   0.19 |       0.01 |
| listChains/completed/default        |       0.51 |   0.17 |       0.01 |
| listChains/completed/nonBlocking    |       0.61 |   0.17 |       0.01 |
| listChains/completed/blocking       |       0.37 |   0.09 |       0.00 |
| listChains/completed/cursor         |       0.83 |   0.30 |       0.01 |

## List jobs, p50 (ms)

| Query                               | PostgreSQL | SQLite | In-process |
| ----------------------------------- | ---------: | -----: | ---------: |
| listJobs/noStatus/default           |       0.70 |   0.18 |       0.01 |
| listJobs/noStatus/fromTo            |       0.57 |   0.17 |       0.01 |
| listJobs/noStatus/cursor            |       0.93 |   0.32 |       0.02 |
| listJobs/pending/default            |       1.04 |   0.60 |       0.01 |
| listJobs/pending/fromTo             |       1.10 |   0.69 |       0.01 |
| listJobs/pending/orderByCreatedAt   |       0.49 |   0.18 |       0.01 |
| listJobs/pending/cursor             |       2.21 |   1.25 |       0.02 |
| listJobs/blocked/default            |       0.50 |   0.18 |       0.01 |
| listJobs/blocked/fromTo             |       0.50 |   0.18 |       0.01 |
| listJobs/blocked/orderByCreatedAt   |       0.48 |   0.16 |       0.01 |
| listJobs/blocked/cursor             |       0.75 |   0.32 |       0.01 |
| listJobs/running/default            |       0.40 |   0.26 |       0.01 |
| listJobs/running/orderByCreatedAt   |       0.46 |   0.18 |       0.01 |
| listJobs/running/cursor             |       6.45 |   0.48 |       0.02 |
| listJobs/completed/default          |       0.47 |   0.18 |       0.01 |
| listJobs/completed/orderByCreatedAt |       0.70 |   0.20 |       0.01 |
| listJobs/completed/cursor           |       0.99 |   0.33 |       0.01 |
| listJobs/failing/default            |       0.49 |   0.18 |       0.00 |
| listJobs/failing/sparse             |       0.32 |   0.12 |       0.00 |
| listJobs/failing/pending            |       0.48 |   0.18 |       0.01 |
| listJobs/failing/running            |       0.79 |   0.10 |       0.00 |

## List chain jobs & blocked jobs, p50 (ms)

| Query                   | PostgreSQL | SQLite | In-process |
| ----------------------- | ---------: | -----: | ---------: |
| listChainJobs/default   |       1.20 |   0.57 |       0.00 |
| listChainJobs/cursor    |       2.39 |   1.18 |       0.01 |
| listBlockedJobs/default |     130.66 | 134.42 |       0.01 |
| listBlockedJobs/cursor  |     229.82 | 255.92 |       0.01 |

## List workers & worker jobs, p50 (ms)

| Query                  | PostgreSQL | SQLite | In-process |
| ---------------------- | ---------: | -----: | ---------: |
| listWorkers/default    |       0.33 |   0.06 |       0.04 |
| listWorkers/typeName   |       0.44 |   0.15 |       0.01 |
| listWorkers/expired    |       0.22 |   0.04 |       0.01 |
| listWorkers/cursor     |       0.52 |   0.10 |       0.06 |
| listWorkerJobs/default |       0.35 |   0.12 |       0.00 |
| listWorkerJobs/cursor  |       0.60 |   0.19 |       0.01 |

## Operational queries, max (ms)

| Query                                   | PostgreSQL | SQLite | In-process |
| --------------------------------------- | ---------: | -----: | ---------: |
| getChains/default                       |       0.58 |   0.06 |       0.12 |
| getChains/lock                          |       1.33 |   0.03 |       0.04 |
| getChains/batch100                      |       0.93 |   0.25 |       0.11 |
| getChains/lockBatch100                  |       2.35 |   0.21 |       0.03 |
| getChainTails/default                   |       0.34 |   0.02 |       0.06 |
| getChainTails/lock                      |       0.98 |   0.04 |       0.02 |
| getChainTails/batch100                  |       0.72 |   0.27 |       0.04 |
| getChainTails/lockBatch100              |       1.55 |   0.24 |       0.05 |
| getJobs/default                         |       0.30 |   0.02 |       0.05 |
| getJobs/lock                            |       0.99 |   0.02 |       0.03 |
| getJobs/batch100                        |       3.81 |   0.24 |       0.07 |
| getJobs/lockBatch100                    |       2.81 |   0.21 |       0.04 |
| getWorkers/default                      |       0.33 |   0.02 |       0.03 |
| getWorkers/lock                         |       1.04 |   0.02 |       0.02 |
| getWorkers/batch100                     |       0.38 |   0.06 |       0.07 |
| getWorkers/lockBatch100                 |       1.01 |   0.06 |       0.06 |
| createJobs/default                      |       2.07 |   0.05 |       0.06 |
| createJobs/deduplication                |       0.73 |   0.13 |       0.03 |
| createJobs/batch100                     |       5.89 |   1.00 |       0.21 |
| createJobs/deduplicationBatch100        |       1.65 |   0.36 |       0.26 |
| continueJobs/default                    |       2.07 |   0.09 |       0.04 |
| continueJobs/batch100                   |      10.11 |   2.44 |       0.39 |
| addJobsBlockers/default                 |       4.97 |   0.26 |       0.04 |
| addJobsBlockers/batch100                |      66.07 |   1.67 |       0.14 |
| getJobsBlockers/default                 |       0.49 |   0.03 |       0.02 |
| getJobsBlockers/manyBlockers            |       1.12 |   0.27 |       0.02 |
| getJobsBlockers/batch100                |       1.01 |   0.25 |       0.09 |
| blockJobs/default                       |       1.28 |   0.03 |       0.03 |
| blockJobs/batch100                      |      11.17 |   0.59 |       0.08 |
| unblockJobs/default                     |       1.76 |   0.05 |       0.04 |
| unblockJobs/batch100                    |       5.84 |   0.56 |       0.11 |
| startWorker/default                     |       0.34 |   0.01 |       0.03 |
| startWorker/batch100                    |       1.52 |   0.04 |       0.04 |
| extendWorkerLease/default               |       0.34 |   0.01 |       0.02 |
| stopWorker/default                      |       0.32 |   0.02 |       0.03 |
| startJobAttempts/default                |       0.44 |   0.04 |       0.03 |
| startJobAttempts/limit100               |       3.41 |   1.15 |       0.10 |
| startJobAttempts/batchLimit10           |       3.21 |   0.99 |       0.09 |
| startJobAttempts/batch100               |       2.27 |   0.27 |       0.33 |
| startJobAttempts/priorities             |       1.51 |   0.06 |       0.05 |
| startJobAttempts/prioritiesLimit100     |       2.81 |   1.24 |       0.19 |
| startJobAttempts/prioritiesBatchLimit10 |       3.41 |   0.95 |       0.14 |
| startJobAttempts/prioritiesBatch100     |       1.54 |   0.29 |       0.13 |
| completeJobs/default                    |       1.53 |   0.04 |       0.03 |
| completeJobs/batch100                   |       5.93 |   1.13 |       0.07 |
| getStartAttemptDelayMs/default          |       0.89 |   0.02 |       0.07 |
| getStartAttemptDelayMs/batch100         |       0.60 |   0.19 |       0.08 |
| rescheduleJobs/default                  |       0.52 |   0.02 |       0.04 |
| rescheduleJobs/batch100                 |       3.20 |   0.79 |       0.09 |
| setChainPriorities/default              |       0.64 |   0.04 |       0.13 |
| setChainPriorities/batch100             |       6.02 |   0.58 |       0.13 |
| deleteChains/default                    |       1.42 |   0.05 |       0.13 |
| deleteChains/multiJob                   |       1.12 |   0.05 |       0.02 |
| deleteChains/batch100                   |       2.87 |   1.00 |       0.07 |

## Type discovery & counts, max (ms)

| Query                       | PostgreSQL | SQLite | In-process |
| --------------------------- | ---------: | -----: | ---------: |
| getChainTypeNames/default   |       0.42 |   0.06 |       0.09 |
| getJobTypeNames/default     |       0.39 |   0.04 |       0.05 |
| countChains/default         |       0.82 |   0.27 |       0.08 |
| countChains/overdue         |       1.51 |   0.77 |     478.98 |
| countChains/batch100        |       3.71 |   0.94 |       0.07 |
| countChains/overdueBatch100 |       5.90 |   1.26 |       1.10 |
| countJobs/default           |       2.29 |   0.77 |       0.09 |
| countJobs/failing           |       1.64 |   0.60 |       0.70 |
| countJobs/due               |       2.27 |   1.13 |     332.16 |
| countJobs/batch100          |       3.63 |   0.80 |       0.08 |
| countJobs/failingBatch100   |       5.01 |   1.56 |       0.31 |
| countWorkers/default        |       0.35 |   0.04 |       0.36 |
| countWorkers/typeName       |       0.43 |   0.27 |       0.16 |
| countWorkers/batch100       |       4.24 |   8.17 |       0.17 |
| countWorkerJobs/default     |       4.72 |   0.05 |       0.03 |
| countWorkerJobs/batch100    |       3.37 |   0.70 |       0.08 |

## List chains, max (ms)

| Query                               | PostgreSQL | SQLite | In-process |
| ----------------------------------- | ---------: | -----: | ---------: |
| listChains/noStatus/default         |       0.50 |   0.20 |     390.78 |
| listChains/noStatus/nonBlocking     |       0.72 |   0.22 |     387.45 |
| listChains/noStatus/blocking        |       0.40 |   0.10 |      27.94 |
| listChains/noStatus/fromTo          |       0.54 |   0.17 |       0.06 |
| listChains/noStatus/cursor          |       0.85 |   0.31 |       0.07 |
| listChains/pending/default          |       0.49 |   0.17 |     212.21 |
| listChains/pending/nonBlocking      |       0.63 |   0.21 |     200.33 |
| listChains/pending/blocking         |       0.41 |   0.10 |      35.57 |
| listChains/pending/cursor           |       5.47 |   0.31 |       0.13 |
| listChains/running/default          |       0.49 |   0.17 |     177.28 |
| listChains/running/nonBlocking      |       0.63 |   0.17 |     180.63 |
| listChains/running/blocking         |       0.38 |   0.11 |      29.85 |
| listChains/running/cursor           |       0.92 |   0.34 |       0.10 |
| listChains/noStatus/overdue         |       0.51 |   0.19 |       0.05 |
| listChains/noStatus/overdueBlocking |       1.84 |   0.20 |      37.25 |
| listChains/completed/default        |       0.63 |   0.19 |      84.13 |
| listChains/completed/nonBlocking    |       0.69 |   0.18 |      80.47 |
| listChains/completed/blocking       |       0.43 |   0.10 |      33.65 |
| listChains/completed/cursor         |       1.00 |   0.31 |       0.08 |

## List jobs, max (ms)

| Query                               | PostgreSQL | SQLite | In-process |
| ----------------------------------- | ---------: | -----: | ---------: |
| listJobs/noStatus/default           |       0.74 |   0.20 |     410.55 |
| listJobs/noStatus/fromTo            |       0.70 |   0.19 |       0.04 |
| listJobs/noStatus/cursor            |       1.20 |   0.34 |       0.15 |
| listJobs/pending/default            |       1.11 |   0.68 |       0.03 |
| listJobs/pending/fromTo             |       1.12 |   0.81 |       0.02 |
| listJobs/pending/orderByCreatedAt   |       0.53 |   0.20 |     208.46 |
| listJobs/pending/cursor             |       2.91 |   1.46 |       0.08 |
| listJobs/blocked/default            |       0.56 |   0.22 |     163.19 |
| listJobs/blocked/fromTo             |       0.55 |   0.19 |       0.04 |
| listJobs/blocked/orderByCreatedAt   |       0.54 |   0.18 |     162.93 |
| listJobs/blocked/cursor             |       0.89 |   0.34 |       0.06 |
| listJobs/running/default            |       0.60 |   0.31 |      46.41 |
| listJobs/running/orderByCreatedAt   |       0.49 |   0.19 |      45.38 |
| listJobs/running/cursor             |       6.94 |   0.50 |       0.07 |
| listJobs/completed/default          |       0.75 |   0.21 |     110.04 |
| listJobs/completed/orderByCreatedAt |       0.76 |   0.22 |      81.02 |
| listJobs/completed/cursor           |       1.13 |   0.37 |       0.07 |
| listJobs/failing/default            |       0.54 |   0.23 |       0.03 |
| listJobs/failing/sparse             |       0.35 |   0.14 |       0.02 |
| listJobs/failing/pending            |       0.51 |   0.19 |       0.03 |
| listJobs/failing/running            |       0.84 |   0.11 |       0.01 |

## List chain jobs & blocked jobs, max (ms)

| Query                   | PostgreSQL | SQLite | In-process |
| ----------------------- | ---------: | -----: | ---------: |
| listChainJobs/default   |       1.65 |   0.85 |       0.04 |
| listChainJobs/cursor    |       2.50 |   1.30 |       0.04 |
| listBlockedJobs/default |     142.12 | 171.10 |       0.06 |
| listBlockedJobs/cursor  |     292.14 | 284.92 |       0.03 |

## List workers & worker jobs, max (ms)

| Query                  | PostgreSQL | SQLite | In-process |
| ---------------------- | ---------: | -----: | ---------: |
| listWorkers/default    |       0.36 |   0.10 |       0.22 |
| listWorkers/typeName   |       0.50 |   9.03 |       0.04 |
| listWorkers/expired    |       0.26 |   0.07 |       0.02 |
| listWorkers/cursor     |       0.64 |   0.11 |       0.10 |
| listWorkerJobs/default |       0.39 |   0.17 |       0.03 |
| listWorkerJobs/cursor  |       0.63 |   0.23 |       0.03 |

## Environment

| Setting    |                                   Value |
| ---------- | --------------------------------------: |
| Machine    |           Apple M5 Pro, 15 cores, 48 GB |
| Power mode |                              High power |
| OS         |                              macOS 27.3 |
| Runtime    |                        Node.js v24.22.1 |
| Containers | Docker Desktop 4.103.0 (249122) 29.10.2 |

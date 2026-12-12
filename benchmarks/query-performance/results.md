# Query performance

Last run 2026-12-12 · commit 11d4aa48 · load average 1.63 · SQLite at scale 100

## Operational queries, p50 (ms)

| Query                                   | PostgreSQL | SQLite | In-process |
| --------------------------------------- | ---------: | -----: | ---------: |
| getChains/default                       |       0.41 |   0.03 |       0.00 |
| getChains/lock                          |       0.73 |   0.02 |       0.00 |
| getChains/batch100                      |       0.91 |   0.22 |       0.01 |
| getChains/lockBatch100                  |       1.92 |   0.20 |       0.01 |
| getChainTails/default                   |       0.33 |   0.01 |       0.00 |
| getChainTails/lock                      |       0.76 |   0.02 |       0.00 |
| getChainTails/batch100                  |       0.78 |   0.20 |       0.02 |
| getChainTails/lockBatch100              |       1.28 |   0.20 |       0.02 |
| getJobs/default                         |       0.32 |   0.02 |       0.00 |
| getJobs/lock                            |       0.79 |   0.01 |       0.00 |
| getJobs/batch100                        |       0.69 |   0.20 |       0.01 |
| getJobs/lockBatch100                    |       1.37 |   0.19 |       0.01 |
| getWorkers/default                      |       0.19 |   0.01 |       0.00 |
| getWorkers/lock                         |       0.56 |   0.01 |       0.00 |
| getWorkers/batch100                     |       0.23 |   0.05 |       0.03 |
| getWorkers/lockBatch100                 |       0.64 |   0.05 |       0.03 |
| createJobs/default                      |       0.97 |   0.03 |       0.00 |
| createJobs/deduplication                |       0.52 |   0.02 |       0.00 |
| createJobs/batch100                     |       2.65 |   0.90 |       0.14 |
| createJobs/deduplicationBatch100        |       1.97 |   0.32 |       0.03 |
| continueJobs/default                    |       1.82 |   0.07 |       0.01 |
| continueJobs/batch100                   |       8.68 |   1.75 |       0.14 |
| addJobsBlockers/default                 |       1.22 |   0.06 |       0.00 |
| addJobsBlockers/batch100                |       3.54 |   1.10 |       0.09 |
| getJobsBlockers/default                 |       0.55 |   0.02 |       0.00 |
| getJobsBlockers/manyBlockers            |       1.09 |   0.23 |       0.00 |
| getJobsBlockers/batch100                |       0.88 |   0.23 |       0.01 |
| unblockJobs/default                     |       0.98 |   0.04 |       0.00 |
| unblockJobs/batch100                    |       4.38 |   0.69 |       0.07 |
| startWorker/default                     |       0.43 |   0.01 |       0.00 |
| startWorker/batch100                    |       0.41 |   0.02 |       0.01 |
| extendWorkerLease/default               |       0.32 |   0.01 |       0.00 |
| stopWorker/default                      |       0.34 |   0.01 |       0.00 |
| startJobAttempts/default                |       0.44 |   0.03 |       0.00 |
| startJobAttempts/limit100               |       2.86 |   1.07 |       0.08 |
| startJobAttempts/batchLimit10           |       2.80 |   0.83 |       0.08 |
| startJobAttempts/batch100               |       2.20 |   0.23 |       0.07 |
| startJobAttempts/priorities             |       0.70 |   0.04 |       0.01 |
| startJobAttempts/prioritiesLimit100     |       2.99 |   1.10 |       0.12 |
| startJobAttempts/prioritiesBatchLimit10 |       3.19 |   0.82 |       0.11 |
| startJobAttempts/prioritiesBatch100     |       1.30 |   0.25 |       0.07 |
| completeJobs/default                    |       0.83 |   0.04 |       0.00 |
| completeJobs/batch100                   |       5.19 |   1.05 |       0.05 |
| getStartAttemptDelayMs/default          |       0.84 |   0.01 |       0.00 |
| getStartAttemptDelayMs/batch100         |       0.67 |   0.16 |       0.04 |
| rescheduleJobs/default                  |       0.62 |   0.02 |       0.00 |
| rescheduleJobs/batch100                 |       3.41 |   0.72 |       0.07 |
| setChainPriorities/default              |       0.71 |   0.04 |       0.01 |
| setChainPriorities/batch100             |       3.07 |   0.48 |       0.10 |
| deleteChains/default                    |       1.29 |   0.04 |       0.01 |
| deleteChains/multiJob                   |       1.11 |   0.04 |       0.00 |
| deleteChains/batch100                   |       3.17 |   0.93 |       0.04 |

## Type discovery & counts, p50 (ms)

| Query                       | PostgreSQL | SQLite | In-process |
| --------------------------- | ---------: | -----: | ---------: |
| getChainTypeNames/default   |       0.43 |   0.03 |       0.01 |
| getJobTypeNames/default     |       0.40 |   0.03 |       0.01 |
| countChains/default         |       0.50 |   0.08 |       0.00 |
| countChains/overdue         |       1.40 |   0.67 |       0.75 |
| countChains/batch100        |       4.28 |   0.81 |       0.02 |
| countChains/overdueBatch100 |       5.03 |   1.19 |       0.31 |
| countJobs/default           |       2.09 |   0.69 |       0.01 |
| countJobs/failing           |       1.49 |   0.48 |       0.13 |
| countJobs/due               |       2.31 |   0.94 |       0.78 |
| countJobs/batch100          |       3.38 |   0.90 |       0.02 |
| countJobs/failingBatch100   |       4.58 |   1.24 |       0.10 |
| countWorkers/default        |       0.25 |   0.03 |       0.13 |
| countWorkers/typeName       |       0.45 |   0.22 |       0.13 |
| countWorkers/batch100       |       3.93 |   7.62 |       0.13 |
| countWorkerJobs/default     |       0.36 |   0.04 |       0.00 |
| countWorkerJobs/batch100    |       3.00 |   0.69 |       0.03 |

## List chains, p50 (ms)

| Query                               | PostgreSQL | SQLite | In-process |
| ----------------------------------- | ---------: | -----: | ---------: |
| listChains/noStatus/default         |       0.48 |   0.15 |       0.01 |
| listChains/noStatus/nonBlocking     |       0.77 |   0.15 |       0.01 |
| listChains/noStatus/blocking        |       0.53 |   0.08 |       0.00 |
| listChains/noStatus/fromTo          |       0.70 |   0.18 |       0.01 |
| listChains/noStatus/cursor          |       1.08 |   0.28 |       0.01 |
| listChains/pending/default          |       0.57 |   0.15 |       0.01 |
| listChains/pending/nonBlocking      |       0.72 |   0.15 |       0.01 |
| listChains/pending/blocking         |       0.37 |   0.09 |       0.00 |
| listChains/pending/cursor           |       0.78 |   0.31 |       0.02 |
| listChains/blocked/default          |       0.41 |   0.15 |       0.01 |
| listChains/blocked/nonBlocking      |       0.50 |   0.15 |       0.01 |
| listChains/blocked/blocking         |       0.35 |   0.09 |       0.00 |
| listChains/blocked/cursor           |       0.78 |   0.29 |       0.01 |
| listChains/running/default          |       0.42 |   0.16 |       0.01 |
| listChains/running/nonBlocking      |       0.53 |   0.16 |       0.01 |
| listChains/running/blocking         |       0.34 |   0.09 |       0.00 |
| listChains/running/cursor           |       0.78 |   0.30 |       0.02 |
| listChains/noStatus/overdue         |       0.43 |   0.16 |       0.00 |
| listChains/noStatus/overdueBlocking |       1.47 |   0.20 |       0.01 |
| listChains/completed/default        |       0.60 |   0.18 |       0.01 |
| listChains/completed/nonBlocking    |       0.65 |   0.18 |       0.01 |
| listChains/completed/blocking       |       0.38 |   0.08 |       0.00 |
| listChains/completed/cursor         |       0.84 |   0.29 |       0.01 |

## List jobs, p50 (ms)

| Query                               | PostgreSQL | SQLite | In-process |
| ----------------------------------- | ---------: | -----: | ---------: |
| listJobs/noStatus/default           |       0.51 |   0.19 |       0.01 |
| listJobs/noStatus/fromTo            |       0.49 |   0.19 |       0.01 |
| listJobs/noStatus/cursor            |       0.81 |   0.36 |       0.02 |
| listJobs/pending/default            |       1.00 |   0.68 |       0.01 |
| listJobs/pending/fromTo             |       1.13 |   0.73 |       0.01 |
| listJobs/pending/orderByCreatedAt   |       0.44 |   0.17 |       0.01 |
| listJobs/pending/cursor             |       2.08 |   1.25 |       0.02 |
| listJobs/blocked/default            |       0.45 |   0.17 |       0.01 |
| listJobs/blocked/fromTo             |       0.50 |   0.20 |       0.01 |
| listJobs/blocked/orderByCreatedAt   |       0.47 |   0.17 |       0.01 |
| listJobs/blocked/cursor             |       0.82 |   0.34 |       0.02 |
| listJobs/running/default            |       0.47 |   0.23 |       0.01 |
| listJobs/running/orderByCreatedAt   |       0.47 |   0.18 |       0.01 |
| listJobs/running/cursor             |       7.00 |   0.46 |       0.02 |
| listJobs/completed/default          |       0.53 |   0.20 |       0.01 |
| listJobs/completed/orderByCreatedAt |       0.53 |   0.20 |       0.01 |
| listJobs/completed/cursor           |       0.96 |   0.33 |       0.02 |
| listJobs/failing/default            |       0.49 |   0.18 |       0.01 |
| listJobs/failing/sparse             |       0.34 |   0.13 |       0.00 |
| listJobs/failing/pending            |       0.47 |   0.18 |       0.01 |
| listJobs/failing/running            |       0.87 |   0.10 |       0.00 |

## List chain jobs & blocked jobs, p50 (ms)

| Query                   | PostgreSQL | SQLite | In-process |
| ----------------------- | ---------: | -----: | ---------: |
| listChainJobs/default   |       1.32 |   0.59 |       0.00 |
| listChainJobs/cursor    |       2.50 |   1.09 |       0.01 |
| listBlockedJobs/default |     119.07 | 123.09 |       0.01 |
| listBlockedJobs/cursor  |     228.96 | 242.65 |       0.01 |

## List workers & worker jobs, p50 (ms)

| Query                  | PostgreSQL | SQLite | In-process |
| ---------------------- | ---------: | -----: | ---------: |
| listWorkers/default    |       0.43 |   0.05 |       0.04 |
| listWorkers/typeName   |       0.52 |   0.12 |       0.01 |
| listWorkers/expired    |       0.23 |   0.03 |       0.00 |
| listWorkers/cursor     |       0.54 |   0.07 |       0.06 |
| listWorkerJobs/default |       0.37 |   0.09 |       0.00 |
| listWorkerJobs/cursor  |       0.64 |   0.18 |       0.01 |

## Operational queries, max (ms)

| Query                                   | PostgreSQL | SQLite | In-process |
| --------------------------------------- | ---------: | -----: | ---------: |
| getChains/default                       |       0.49 |   0.05 |       0.11 |
| getChains/lock                          |       1.01 |   0.04 |       0.03 |
| getChains/batch100                      |       1.56 |   0.24 |       0.09 |
| getChains/lockBatch100                  |       2.57 |   0.21 |       0.03 |
| getChainTails/default                   |       0.39 |   0.02 |       0.04 |
| getChainTails/lock                      |       1.42 |   0.02 |       0.02 |
| getChainTails/batch100                  |       0.95 |   0.26 |       0.04 |
| getChainTails/lockBatch100              |       1.41 |   0.23 |       0.03 |
| getJobs/default                         |       0.35 |   0.02 |       0.03 |
| getJobs/lock                            |       0.87 |   0.02 |       0.02 |
| getJobs/batch100                        |       0.92 |   0.24 |       0.06 |
| getJobs/lockBatch100                    |       2.04 |   0.20 |       0.02 |
| getWorkers/default                      |       0.22 |   0.02 |       0.03 |
| getWorkers/lock                         |       0.62 |   0.01 |       0.02 |
| getWorkers/batch100                     |       0.29 |   0.06 |       0.08 |
| getWorkers/lockBatch100                 |       0.66 |   0.06 |       0.05 |
| createJobs/default                      |       1.11 |   0.05 |       0.04 |
| createJobs/deduplication                |       0.55 |   0.12 |       0.03 |
| createJobs/batch100                     |       4.32 |   0.98 |       0.18 |
| createJobs/deduplicationBatch100        |       2.52 |   0.36 |       0.26 |
| continueJobs/default                    |       2.31 |   0.08 |       0.03 |
| continueJobs/batch100                   |      11.49 |   1.88 |       0.19 |
| addJobsBlockers/default                 |       1.58 |   0.07 |       0.03 |
| addJobsBlockers/batch100                |       3.97 |   1.24 |       0.14 |
| getJobsBlockers/default                 |       0.68 |   0.03 |       0.04 |
| getJobsBlockers/manyBlockers            |       1.48 |   0.26 |       0.03 |
| getJobsBlockers/batch100                |       1.30 |   0.27 |       0.07 |
| unblockJobs/default                     |       1.38 |   0.05 |       0.02 |
| unblockJobs/batch100                    |       4.84 |   0.74 |       0.08 |
| startWorker/default                     |       0.53 |   0.01 |       0.03 |
| startWorker/batch100                    |       0.62 |   0.03 |       0.05 |
| extendWorkerLease/default               |       0.36 |   0.01 |       0.02 |
| stopWorker/default                      |       0.36 |   0.01 |       0.03 |
| startJobAttempts/default                |       0.56 |   0.04 |       0.02 |
| startJobAttempts/limit100               |       3.42 |   1.10 |       0.10 |
| startJobAttempts/batchLimit10           |       3.04 |   0.86 |       0.09 |
| startJobAttempts/batch100               |       2.54 |   0.32 |       0.32 |
| startJobAttempts/priorities             |       0.74 |   0.05 |       0.05 |
| startJobAttempts/prioritiesLimit100     |       3.21 |   1.17 |       3.07 |
| startJobAttempts/prioritiesBatchLimit10 |       3.42 |   0.86 |       0.14 |
| startJobAttempts/prioritiesBatch100     |       1.35 |   0.27 |       0.15 |
| completeJobs/default                    |       1.34 |   0.05 |       0.03 |
| completeJobs/batch100                   |       5.57 |   1.09 |       0.08 |
| getStartAttemptDelayMs/default          |       0.88 |   0.02 |       0.06 |
| getStartAttemptDelayMs/batch100         |       0.82 |   0.18 |       0.07 |
| rescheduleJobs/default                  |       0.70 |   0.03 |       0.05 |
| rescheduleJobs/batch100                 |       4.00 |   0.78 |       0.11 |
| setChainPriorities/default              |       0.93 |   0.04 |       0.13 |
| setChainPriorities/batch100             |       3.85 |   0.56 |       0.13 |
| deleteChains/default                    |       1.52 |   0.05 |       0.11 |
| deleteChains/multiJob                   |       1.18 |   0.05 |       0.02 |
| deleteChains/batch100                   |       6.63 |   0.95 |       0.06 |

## Type discovery & counts, max (ms)

| Query                       | PostgreSQL | SQLite | In-process |
| --------------------------- | ---------: | -----: | ---------: |
| getChainTypeNames/default   |       0.47 |   0.04 |       0.06 |
| getJobTypeNames/default     |       0.43 |   0.05 |       0.11 |
| countChains/default         |       0.64 |   0.11 |       0.08 |
| countChains/overdue         |       1.48 |   0.68 |     394.00 |
| countChains/batch100        |       4.58 |   0.87 |       0.08 |
| countChains/overdueBatch100 |       7.19 |   1.24 |       1.08 |
| countJobs/default           |       2.23 |   0.74 |       0.09 |
| countJobs/failing           |       1.66 |   0.56 |       2.03 |
| countJobs/due               |       2.42 |   0.96 |     339.23 |
| countJobs/batch100          |       3.56 |   0.95 |       0.09 |
| countJobs/failingBatch100   |       5.28 |   1.32 |       0.37 |
| countWorkers/default        |       0.40 |   0.04 |       0.40 |
| countWorkers/typeName       |       0.71 |   0.26 |       0.16 |
| countWorkers/batch100       |       4.18 |   8.00 |       0.16 |
| countWorkerJobs/default     |       0.45 |   0.05 |       0.04 |
| countWorkerJobs/batch100    |       3.42 |   0.75 |       0.06 |

## List chains, max (ms)

| Query                               | PostgreSQL | SQLite | In-process |
| ----------------------------------- | ---------: | -----: | ---------: |
| listChains/noStatus/default         |       0.61 |   0.18 |     332.22 |
| listChains/noStatus/nonBlocking     |       0.89 |   0.19 |     627.05 |
| listChains/noStatus/blocking        |       0.59 |   0.08 |      21.07 |
| listChains/noStatus/fromTo          |       0.77 |   0.19 |       0.09 |
| listChains/noStatus/cursor          |       1.22 |   0.32 |       0.06 |
| listChains/pending/default          |       0.65 |   0.16 |     151.87 |
| listChains/pending/nonBlocking      |       0.83 |   0.15 |     146.80 |
| listChains/pending/blocking         |       0.40 |   0.11 |      18.93 |
| listChains/pending/cursor           |       0.81 |   0.32 |       0.12 |
| listChains/blocked/default          |       0.42 |   0.17 |     125.74 |
| listChains/blocked/nonBlocking      |       0.54 |   0.16 |     123.20 |
| listChains/blocked/blocking         |       0.36 |   0.09 |      13.68 |
| listChains/blocked/cursor           |       0.84 |   0.32 |       0.09 |
| listChains/running/default          |       0.43 |   0.17 |      42.30 |
| listChains/running/nonBlocking      |       0.54 |   0.18 |      43.18 |
| listChains/running/blocking         |       0.35 |   0.10 |      14.63 |
| listChains/running/cursor           |       0.86 |   0.32 |       0.09 |
| listChains/noStatus/overdue         |       0.45 |   0.22 |       0.06 |
| listChains/noStatus/overdueBlocking |       2.50 |   0.24 |      21.40 |
| listChains/completed/default        |       0.78 |   0.19 |      66.32 |
| listChains/completed/nonBlocking    |       0.92 |   0.19 |      61.35 |
| listChains/completed/blocking       |       0.44 |   0.09 |      19.41 |
| listChains/completed/cursor         |       0.93 |   0.38 |       0.09 |

## List jobs, max (ms)

| Query                               | PostgreSQL | SQLite | In-process |
| ----------------------------------- | ---------: | -----: | ---------: |
| listJobs/noStatus/default           |       0.66 |   0.22 |     439.29 |
| listJobs/noStatus/fromTo            |       0.53 |   0.24 |       0.05 |
| listJobs/noStatus/cursor            |       0.94 |   0.37 |       0.11 |
| listJobs/pending/default            |       1.05 |   0.75 |       0.05 |
| listJobs/pending/fromTo             |       1.28 |   0.88 |       0.03 |
| listJobs/pending/orderByCreatedAt   |       0.47 |   0.20 |     224.27 |
| listJobs/pending/cursor             |       2.28 |   1.39 |       0.09 |
| listJobs/blocked/default            |       0.46 |   0.21 |     163.68 |
| listJobs/blocked/fromTo             |       0.52 |   0.21 |       0.05 |
| listJobs/blocked/orderByCreatedAt   |       0.63 |   0.20 |     162.10 |
| listJobs/blocked/cursor             |       0.88 |   0.37 |       0.08 |
| listJobs/running/default            |       0.53 |   0.26 |      47.45 |
| listJobs/running/orderByCreatedAt   |       0.50 |   0.18 |      48.76 |
| listJobs/running/cursor             |       8.69 |   0.48 |       0.08 |
| listJobs/completed/default          |       0.65 |   0.21 |     115.93 |
| listJobs/completed/orderByCreatedAt |       0.73 |   2.41 |      86.78 |
| listJobs/completed/cursor           |       0.99 |   0.37 |       0.07 |
| listJobs/failing/default            |       0.54 |   0.22 |       0.05 |
| listJobs/failing/sparse             |       0.44 |   0.15 |       0.02 |
| listJobs/failing/pending            |       0.53 |   0.22 |       0.04 |
| listJobs/failing/running            |       0.94 |   0.12 |       0.02 |

## List chain jobs & blocked jobs, max (ms)

| Query                   | PostgreSQL | SQLite | In-process |
| ----------------------- | ---------: | -----: | ---------: |
| listChainJobs/default   |       2.01 |   0.61 |       0.05 |
| listChainJobs/cursor    |       2.65 |   1.22 |       0.04 |
| listBlockedJobs/default |     132.66 | 146.00 |       0.06 |
| listBlockedJobs/cursor  |     287.05 | 247.69 |       0.03 |

## List workers & worker jobs, max (ms)

| Query                  | PostgreSQL | SQLite | In-process |
| ---------------------- | ---------: | -----: | ---------: |
| listWorkers/default    |       0.53 |   0.07 |       0.20 |
| listWorkers/typeName   |       0.56 |   0.13 |       0.04 |
| listWorkers/expired    |       0.28 |   0.03 |       0.02 |
| listWorkers/cursor     |       0.64 |   0.09 |       0.09 |
| listWorkerJobs/default |       4.35 |   0.11 |       0.04 |
| listWorkerJobs/cursor  |       0.68 |   0.23 |       0.03 |

## Environment

| Setting    |                                   Value |
| ---------- | --------------------------------------: |
| Machine    |           Apple M5 Pro, 15 cores, 48 GB |
| Power mode |                              High power |
| OS         |                            macOS 26.7.3 |
| Runtime    |                        Node.js v24.22.1 |
| Containers | Docker Desktop 4.102.0 (247973) 29.10.1 |

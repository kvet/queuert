# Query performance

Last run 2026-12-23 · commit f3ca5771 · load average 3.92 · PostgreSQL at scale 100

## Operational queries, p50 (ms)

| Query                                   | PostgreSQL | SQLite | In-process |
| --------------------------------------- | ---------: | -----: | ---------: |
| getChains/default                       |       0.45 |   0.04 |       0.00 |
| getChains/lock                          |       1.16 |   0.02 |       0.00 |
| getChains/batch100                      |       1.06 |   0.22 |       0.01 |
| getChains/lockBatch100                  |       2.16 |   0.21 |       0.01 |
| getChainTails/default                   |       0.42 |   0.02 |       0.00 |
| getChainTails/lock                      |       1.08 |   0.02 |       0.00 |
| getChainTails/batch100                  |       1.07 |   0.21 |       0.02 |
| getChainTails/lockBatch100              |       2.26 |   0.22 |       0.02 |
| getJobs/default                         |       0.41 |   0.02 |       0.00 |
| getJobs/lock                            |       1.15 |   0.01 |       0.00 |
| getJobs/batch100                        |       0.98 |   0.21 |       0.01 |
| getJobs/lockBatch100                    |       2.44 |   0.19 |       0.01 |
| getWorkers/default                      |       0.27 |   0.01 |       0.00 |
| getWorkers/lock                         |       0.81 |   0.01 |       0.00 |
| getWorkers/batch100                     |       0.35 |   0.05 |       0.03 |
| getWorkers/lockBatch100                 |       0.87 |   0.05 |       0.03 |
| createJobs/default                      |       1.34 |   0.03 |       0.01 |
| createJobs/deduplication                |       0.76 |   0.02 |       0.00 |
| createJobs/batch100                     |       4.34 |   0.89 |       0.15 |
| createJobs/deduplicationBatch100        |       2.10 |   0.33 |       0.04 |
| continueJobs/default                    |       1.41 |   0.07 |       0.01 |
| continueJobs/batch100                   |      13.92 |   1.82 |       0.16 |
| addJobsBlockers/default                 |       5.12 |   0.05 |       0.00 |
| addJobsBlockers/batch100                |       9.28 |   1.04 |       0.10 |
| getJobsBlockers/default                 |       0.48 |   0.02 |       0.00 |
| getJobsBlockers/manyBlockers            |       1.53 |   0.25 |       0.01 |
| getJobsBlockers/batch100                |       1.18 |   0.24 |       0.01 |
| blockJobs/default                       |       1.45 |   0.03 |       0.00 |
| blockJobs/batch100                      |       5.36 |   0.57 |       0.05 |
| unblockJobs/default                     |       1.52 |   0.04 |       0.00 |
| unblockJobs/batch100                    |       7.81 |   0.53 |       0.06 |
| startWorker/default                     |       0.41 |   0.01 |       0.00 |
| startWorker/batch100                    |       0.49 |   0.02 |       0.01 |
| extendWorkerLease/default               |       0.36 |   0.01 |       0.00 |
| stopWorker/default                      |       0.30 |   0.01 |       0.00 |
| startJobAttempts/default                |       0.66 |   0.03 |       0.00 |
| startJobAttempts/limit100               |       3.50 |   1.10 |       0.08 |
| startJobAttempts/batchLimit10           |       3.81 |   0.83 |       0.08 |
| startJobAttempts/batch100               |       2.85 |   0.23 |       0.07 |
| startJobAttempts/priorities             |       0.81 |   0.04 |       0.01 |
| startJobAttempts/prioritiesLimit100     |       4.75 |   1.12 |       0.12 |
| startJobAttempts/prioritiesBatchLimit10 |       5.31 |   0.81 |       0.11 |
| startJobAttempts/prioritiesBatch100     |       2.01 |   0.26 |       0.06 |
| completeJobs/default                    |       1.19 |   0.04 |       0.00 |
| completeJobs/batch100                   |       7.84 |   1.07 |       0.05 |
| getStartAttemptDelayMs/default          |       1.00 |   0.01 |       0.00 |
| getStartAttemptDelayMs/batch100         |       0.90 |   0.17 |       0.04 |
| rescheduleJobs/default                  |       0.65 |   0.02 |       0.00 |
| rescheduleJobs/batch100                 |       4.79 |   0.75 |       0.07 |
| setChainPriorities/default              |       0.99 |   0.04 |       0.01 |
| setChainPriorities/batch100             |       5.01 |   0.52 |       0.10 |
| deleteChains/default                    |       1.74 |   0.04 |       0.01 |
| deleteChains/multiJob                   |       1.55 |   0.04 |       0.00 |
| deleteChains/batch100                   |       4.17 |   0.98 |       0.05 |

## Type discovery & counts, p50 (ms)

| Query                       | PostgreSQL | SQLite | In-process |
| --------------------------- | ---------: | -----: | ---------: |
| getChainTypeNames/default   |       0.55 |   0.03 |       0.01 |
| getJobTypeNames/default     |       0.53 |   0.04 |       0.01 |
| countChains/default         |       1.20 |   0.24 |       0.00 |
| countChains/overdue         |       2.28 |   0.73 |       0.79 |
| countChains/batch100        |       5.57 |   0.86 |       0.02 |
| countChains/overdueBatch100 |       6.73 |   1.21 |       0.32 |
| countJobs/default           |       3.13 |   0.74 |       0.01 |
| countJobs/failing           |       1.98 |   0.54 |       0.09 |
| countJobs/due               |       3.27 |   0.99 |       0.96 |
| countJobs/batch100          |       4.67 |   0.73 |       0.02 |
| countJobs/failingBatch100   |       6.52 |   1.33 |       0.08 |
| countWorkers/default        |       0.36 |   0.03 |       0.13 |
| countWorkers/typeName       |       0.56 |   0.25 |       0.13 |
| countWorkers/batch100       |       5.73 |   7.89 |       0.14 |
| countWorkerJobs/default     |       0.47 |   0.04 |       0.00 |
| countWorkerJobs/batch100    |       4.44 |   0.63 |       0.03 |

## List chains, p50 (ms)

| Query                               | PostgreSQL | SQLite | In-process |
| ----------------------------------- | ---------: | -----: | ---------: |
| listChains/noStatus/default         |       0.68 |   0.17 |       0.01 |
| listChains/noStatus/nonBlocking     |       0.86 |   0.15 |       0.01 |
| listChains/noStatus/blocking        |       0.49 |   0.08 |       0.00 |
| listChains/noStatus/fromTo          |       0.72 |   0.16 |       0.01 |
| listChains/noStatus/cursor          |       1.19 |   0.29 |       0.01 |
| listChains/pending/default          |       0.68 |   0.15 |       0.01 |
| listChains/pending/nonBlocking      |       0.86 |   0.15 |       0.01 |
| listChains/pending/blocking         |       0.59 |   0.08 |       0.00 |
| listChains/pending/cursor           |       1.22 |   0.27 |       0.02 |
| listChains/running/default          |       0.72 |   0.16 |       0.01 |
| listChains/running/nonBlocking      |       0.87 |   0.16 |       0.01 |
| listChains/running/blocking         |       0.53 |   0.09 |       0.00 |
| listChains/running/cursor           |       1.17 |   0.32 |       0.01 |
| listChains/noStatus/overdue         |       0.73 |   0.17 |       0.01 |
| listChains/noStatus/overdueBlocking |       2.25 |   0.19 |       0.01 |
| listChains/completed/default        |       0.77 |   0.17 |       0.01 |
| listChains/completed/nonBlocking    |       0.92 |   0.17 |       0.01 |
| listChains/completed/blocking       |       0.57 |   0.08 |       0.00 |
| listChains/completed/cursor         |       1.26 |   0.29 |       0.01 |

## List jobs, p50 (ms)

| Query                               | PostgreSQL | SQLite | In-process |
| ----------------------------------- | ---------: | -----: | ---------: |
| listJobs/noStatus/default           |       0.66 |   0.18 |       0.01 |
| listJobs/noStatus/fromTo            |       0.60 |   0.17 |       0.01 |
| listJobs/noStatus/cursor            |       1.13 |   0.32 |       0.02 |
| listJobs/pending/default            |       1.52 |   0.60 |       0.01 |
| listJobs/pending/fromTo             |       1.63 |   0.66 |       0.01 |
| listJobs/pending/orderByCreatedAt   |       0.56 |   0.17 |       0.01 |
| listJobs/pending/cursor             |       3.13 |   1.25 |       0.02 |
| listJobs/blocked/default            |       0.73 |   0.17 |       0.01 |
| listJobs/blocked/fromTo             |       0.78 |   0.17 |       0.01 |
| listJobs/blocked/orderByCreatedAt   |       0.69 |   0.16 |       0.01 |
| listJobs/blocked/cursor             |       1.23 |   0.30 |       0.01 |
| listJobs/running/default            |       0.74 |   0.24 |       0.01 |
| listJobs/running/orderByCreatedAt   |       0.77 |   0.18 |       0.01 |
| listJobs/running/cursor             |       9.68 |   0.49 |       0.02 |
| listJobs/completed/default          |       0.85 |   0.19 |       0.01 |
| listJobs/completed/orderByCreatedAt |       0.74 |   0.19 |       0.01 |
| listJobs/completed/cursor           |       1.04 |   0.33 |       0.02 |
| listJobs/failing/default            |       0.56 |   0.17 |       0.00 |
| listJobs/failing/sparse             |       0.41 |   0.12 |       0.00 |
| listJobs/failing/pending            |       0.55 |   0.18 |       0.01 |
| listJobs/failing/running            |       1.11 |   0.10 |       0.00 |

## List chain jobs & blocked jobs, p50 (ms)

| Query                   | PostgreSQL | SQLite | In-process |
| ----------------------- | ---------: | -----: | ---------: |
| listChainJobs/default   |       2.28 |   0.59 |       0.01 |
| listChainJobs/cursor    |       4.61 |   1.12 |       0.01 |
| listBlockedJobs/default |     169.70 | 128.86 |       0.01 |
| listBlockedJobs/cursor  |     319.59 | 272.53 |       0.01 |

## List workers & worker jobs, p50 (ms)

| Query                  | PostgreSQL | SQLite | In-process |
| ---------------------- | ---------: | -----: | ---------: |
| listWorkers/default    |       0.46 |   0.05 |       0.04 |
| listWorkers/typeName   |       0.70 |   0.13 |       0.01 |
| listWorkers/expired    |       0.29 |   0.03 |       0.01 |
| listWorkers/cursor     |       0.70 |   0.08 |       0.06 |
| listWorkerJobs/default |       0.50 |   0.09 |       0.00 |
| listWorkerJobs/cursor  |       0.91 |   0.17 |       0.01 |

## Operational queries, max (ms)

| Query                                   | PostgreSQL | SQLite | In-process |
| --------------------------------------- | ---------: | -----: | ---------: |
| getChains/default                       |       0.52 |   0.05 |       0.11 |
| getChains/lock                          |       1.43 |   0.04 |       0.05 |
| getChains/batch100                      |       1.09 |   0.26 |       0.10 |
| getChains/lockBatch100                  |       2.34 |   0.25 |       0.03 |
| getChainTails/default                   |       0.49 |   0.03 |       0.04 |
| getChainTails/lock                      |       1.26 |   0.02 |       0.02 |
| getChainTails/batch100                  |       1.13 |   0.22 |       0.04 |
| getChainTails/lockBatch100              |       2.88 |   0.23 |       0.03 |
| getJobs/default                         |       0.56 |   0.02 |       0.03 |
| getJobs/lock                            |       1.83 |   0.02 |       0.02 |
| getJobs/batch100                        |       1.58 |   0.24 |       0.05 |
| getJobs/lockBatch100                    |       2.63 |   0.20 |       0.02 |
| getWorkers/default                      |       0.31 |   0.02 |       0.03 |
| getWorkers/lock                         |       0.86 |   0.01 |       0.02 |
| getWorkers/batch100                     |       4.60 |   0.05 |       0.09 |
| getWorkers/lockBatch100                 |       0.89 |   0.06 |       0.05 |
| createJobs/default                      |       1.46 |   0.05 |       0.04 |
| createJobs/deduplication                |       0.78 |   0.13 |       0.03 |
| createJobs/batch100                     |       4.91 |   1.10 |       0.17 |
| createJobs/deduplicationBatch100        |       2.25 |   0.37 |       4.35 |
| continueJobs/default                    |       1.86 |   0.08 |       0.04 |
| continueJobs/batch100                   |      19.43 |   2.02 |       0.21 |
| addJobsBlockers/default                 |       6.29 |   0.07 |       0.03 |
| addJobsBlockers/batch100                |      12.40 |   1.18 |       0.17 |
| getJobsBlockers/default                 |       0.66 |   0.03 |       0.02 |
| getJobsBlockers/manyBlockers            |       1.66 |   0.28 |       0.03 |
| getJobsBlockers/batch100                |       1.31 |   0.29 |       0.08 |
| blockJobs/default                       |       1.95 |   0.04 |       0.03 |
| blockJobs/batch100                      |       6.13 |   0.60 |       0.08 |
| unblockJobs/default                     |       4.02 |   0.05 |       0.03 |
| unblockJobs/batch100                    |      15.88 |   0.56 |       0.08 |
| startWorker/default                     |       0.44 |   0.01 |       0.02 |
| startWorker/batch100                    |       0.99 |   0.03 |       0.04 |
| extendWorkerLease/default               |       0.40 |   0.01 |       0.02 |
| stopWorker/default                      |       0.33 |   0.02 |       0.03 |
| startJobAttempts/default                |       0.73 |   0.04 |       0.04 |
| startJobAttempts/limit100               |       4.85 |   1.47 |       0.10 |
| startJobAttempts/batchLimit10           |       5.24 |   0.85 |       0.09 |
| startJobAttempts/batch100               |       3.13 |   0.25 |       0.32 |
| startJobAttempts/priorities             |       0.90 |   0.05 |       0.05 |
| startJobAttempts/prioritiesLimit100     |       5.14 |   1.23 |       0.17 |
| startJobAttempts/prioritiesBatchLimit10 |       5.42 |   2.38 |       0.13 |
| startJobAttempts/prioritiesBatch100     |       2.33 |   0.27 |       0.13 |
| completeJobs/default                    |       1.85 |   0.05 |       0.02 |
| completeJobs/batch100                   |       9.44 |   1.11 |       0.07 |
| getStartAttemptDelayMs/default          |       1.11 |   0.02 |       0.06 |
| getStartAttemptDelayMs/batch100         |       0.95 |   0.18 |       0.08 |
| rescheduleJobs/default                  |       0.76 |   0.02 |       0.03 |
| rescheduleJobs/batch100                 |       5.91 |   0.82 |       0.10 |
| setChainPriorities/default              |       1.25 |   0.05 |       0.10 |
| setChainPriorities/batch100             |       6.09 |   0.62 |       0.12 |
| deleteChains/default                    |       2.40 |   0.06 |       0.11 |
| deleteChains/multiJob                   |       2.06 |   0.05 |       0.02 |
| deleteChains/batch100                   |       5.34 |   1.06 |       0.07 |

## Type discovery & counts, max (ms)

| Query                       | PostgreSQL | SQLite | In-process |
| --------------------------- | ---------: | -----: | ---------: |
| getChainTypeNames/default   |       0.60 |   0.05 |       0.07 |
| getJobTypeNames/default     |       0.59 |   0.04 |       0.05 |
| countChains/default         |       1.36 |   0.28 |       0.10 |
| countChains/overdue         |       2.35 |   0.77 |     456.05 |
| countChains/batch100        |       5.75 |   1.05 |       0.08 |
| countChains/overdueBatch100 |       7.94 |   1.25 |       1.15 |
| countJobs/default           |       8.66 |   0.78 |       0.08 |
| countJobs/failing           |       2.17 |   0.58 |       0.71 |
| countJobs/due               |       3.36 |   1.02 |     331.23 |
| countJobs/batch100          |       5.14 |   0.79 |       0.08 |
| countJobs/failingBatch100   |       7.13 |   1.44 |       0.36 |
| countWorkers/default        |       0.42 |   0.04 |       0.38 |
| countWorkers/typeName       |       0.60 |   0.27 |       0.17 |
| countWorkers/batch100       |       6.39 |   8.08 |       0.17 |
| countWorkerJobs/default     |       0.50 |   0.06 |       0.04 |
| countWorkerJobs/batch100    |       4.59 |   0.69 |       0.08 |

## List chains, max (ms)

| Query                               | PostgreSQL | SQLite | In-process |
| ----------------------------------- | ---------: | -----: | ---------: |
| listChains/noStatus/default         |       0.78 |   0.20 |     393.44 |
| listChains/noStatus/nonBlocking     |       0.94 |   0.16 |     391.17 |
| listChains/noStatus/blocking        |       0.56 |   0.10 |      28.18 |
| listChains/noStatus/fromTo          |       0.75 |   0.16 |       0.07 |
| listChains/noStatus/cursor          |       1.25 |   0.31 |       0.07 |
| listChains/pending/default          |       0.73 |   0.15 |     195.12 |
| listChains/pending/nonBlocking      |       1.34 |   0.17 |     191.15 |
| listChains/pending/blocking         |       0.88 |   0.10 |      35.70 |
| listChains/pending/cursor           |       1.28 |   0.29 |       0.12 |
| listChains/running/default          |       0.83 |   0.22 |     182.53 |
| listChains/running/nonBlocking      |       0.93 |   0.17 |     181.03 |
| listChains/running/blocking         |       0.61 |   0.09 |      29.94 |
| listChains/running/cursor           |       1.34 |   0.40 |       0.08 |
| listChains/noStatus/overdue         |       0.79 |   0.20 |       0.04 |
| listChains/noStatus/overdueBlocking |       3.00 |   0.20 |      37.43 |
| listChains/completed/default        |       0.79 |   0.17 |      84.99 |
| listChains/completed/nonBlocking    |       0.95 |   0.18 |      82.88 |
| listChains/completed/blocking       |       0.67 |   0.09 |      32.54 |
| listChains/completed/cursor         |       1.52 |   0.38 |       0.10 |

## List jobs, max (ms)

| Query                               | PostgreSQL | SQLite | In-process |
| ----------------------------------- | ---------: | -----: | ---------: |
| listJobs/noStatus/default           |       0.95 |   0.21 |     408.43 |
| listJobs/noStatus/fromTo            |       0.75 |   0.24 |       0.04 |
| listJobs/noStatus/cursor            |       1.42 |   2.26 |       0.15 |
| listJobs/pending/default            |       1.62 |   0.62 |       0.03 |
| listJobs/pending/fromTo             |       1.80 |   0.68 |       0.02 |
| listJobs/pending/orderByCreatedAt   |       0.59 |   0.24 |     212.78 |
| listJobs/pending/cursor             |       3.30 |   1.42 |       0.08 |
| listJobs/blocked/default            |       0.78 |   0.32 |     152.08 |
| listJobs/blocked/fromTo             |       0.83 |   0.19 |       0.04 |
| listJobs/blocked/orderByCreatedAt   |       0.72 |   0.17 |     153.88 |
| listJobs/blocked/cursor             |       1.33 |   0.33 |       0.07 |
| listJobs/running/default            |       0.76 |   0.25 |      43.35 |
| listJobs/running/orderByCreatedAt   |       0.83 |   0.18 |      44.87 |
| listJobs/running/cursor             |      16.18 |   0.58 |       0.07 |
| listJobs/completed/default          |       0.93 |   0.20 |     113.07 |
| listJobs/completed/orderByCreatedAt |       0.78 |   0.22 |      81.91 |
| listJobs/completed/cursor           |       1.14 |   0.39 |       0.07 |
| listJobs/failing/default            |       0.60 |   0.20 |       0.03 |
| listJobs/failing/sparse             |       0.44 |   0.14 |       0.02 |
| listJobs/failing/pending            |       0.61 |   0.19 |       0.03 |
| listJobs/failing/running            |       1.20 |   0.12 |       0.01 |

## List chain jobs & blocked jobs, max (ms)

| Query                   | PostgreSQL | SQLite | In-process |
| ----------------------- | ---------: | -----: | ---------: |
| listChainJobs/default   |       2.66 |   0.63 |       0.05 |
| listChainJobs/cursor    |       5.24 |   1.22 |       0.05 |
| listBlockedJobs/default |     244.47 | 174.03 |       0.07 |
| listBlockedJobs/cursor  |     365.00 | 324.91 |       0.03 |

## List workers & worker jobs, max (ms)

| Query                  | PostgreSQL | SQLite | In-process |
| ---------------------- | ---------: | -----: | ---------: |
| listWorkers/default    |       0.56 |   0.07 |       0.22 |
| listWorkers/typeName   |       1.29 |   0.14 |       0.04 |
| listWorkers/expired    |       0.34 |   0.03 |       0.02 |
| listWorkers/cursor     |       0.84 |   0.15 |       0.11 |
| listWorkerJobs/default |       0.62 |   0.10 |       0.03 |
| listWorkerJobs/cursor  |       0.96 |   0.19 |       0.03 |

## Environment

| Setting    |                                   Value |
| ---------- | --------------------------------------: |
| Machine    |           Apple M5 Pro, 15 cores, 48 GB |
| Power mode |                               Low power |
| OS         |                              macOS 27.3 |
| Runtime    |                        Node.js v24.22.3 |
| Containers | Docker Desktop 4.103.0 (249122) 29.10.2 |

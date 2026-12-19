# Query performance

Last run 2026-12-17 · commit 915053c4 · load average 2.20 · In-process at scale 100

## Operational queries, p50 (ms)

| Query                                   | PostgreSQL | SQLite | In-process |
| --------------------------------------- | ---------: | -----: | ---------: |
| getChains/default                       |       0.32 |   0.04 |       0.00 |
| getChains/lock                          |       0.79 |   0.02 |       0.00 |
| getChains/batch100                      |       0.81 |   0.22 |       0.01 |
| getChains/lockBatch100                  |       1.44 |   0.20 |       0.01 |
| getChainTails/default                   |       0.27 |   0.01 |       0.00 |
| getChainTails/lock                      |       0.76 |   0.02 |       0.00 |
| getChainTails/batch100                  |       0.76 |   0.21 |       0.02 |
| getChainTails/lockBatch100              |       1.63 |   0.22 |       0.02 |
| getJobs/default                         |       0.30 |   0.02 |       0.00 |
| getJobs/lock                            |       1.15 |   0.01 |       0.00 |
| getJobs/batch100                        |       0.66 |   0.21 |       0.01 |
| getJobs/lockBatch100                    |       1.48 |   0.20 |       0.01 |
| getWorkers/default                      |       0.20 |   0.01 |       0.00 |
| getWorkers/lock                         |       0.58 |   0.01 |       0.00 |
| getWorkers/batch100                     |       0.24 |   0.05 |       0.03 |
| getWorkers/lockBatch100                 |       0.61 |   0.05 |       0.03 |
| createJobs/default                      |       0.89 |   0.03 |       0.01 |
| createJobs/deduplication                |       0.52 |   0.03 |       0.00 |
| createJobs/batch100                     |       2.58 |   0.90 |       0.14 |
| createJobs/deduplicationBatch100        |       1.25 |   0.32 |       0.03 |
| lockIdentityKeys/default                |       0.53 |   0.01 |       0.00 |
| lockIdentityKeys/batch100               |       0.74 |   0.01 |       0.01 |
| continueJobs/default                    |       1.07 |   0.07 |       0.01 |
| continueJobs/batch100                   |       9.26 |   1.74 |       0.16 |
| addJobsBlockers/default                 |       3.74 |   0.05 |       0.00 |
| addJobsBlockers/batch100                |       9.74 |   0.98 |       0.09 |
| getJobsBlockers/default                 |       0.32 |   0.02 |       0.00 |
| getJobsBlockers/manyBlockers            |       0.83 |   0.25 |       0.01 |
| getJobsBlockers/batch100                |       0.80 |   0.22 |       0.01 |
| blockJobs/default                       |       1.05 |   0.02 |       0.00 |
| blockJobs/batch100                      |       3.14 |   0.56 |       0.04 |
| unblockJobs/default                     |       1.04 |   0.04 |       0.01 |
| unblockJobs/batch100                    |       4.92 |   0.52 |       0.06 |
| startWorker/default                     |       0.30 |   0.01 |       0.00 |
| startWorker/batch100                    |       0.35 |   0.02 |       0.01 |
| extendWorkerLease/default               |       0.30 |   0.01 |       0.00 |
| stopWorker/default                      |       0.25 |   0.01 |       0.00 |
| startJobAttempts/default                |       0.39 |   0.03 |       0.00 |
| startJobAttempts/limit100               |       2.78 |   1.08 |       0.08 |
| startJobAttempts/batchLimit10           |       2.45 |   0.82 |       0.08 |
| startJobAttempts/batch100               |       2.08 |   0.22 |       0.07 |
| startJobAttempts/priorities             |       0.61 |   0.04 |       0.01 |
| startJobAttempts/prioritiesLimit100     |       3.21 |   1.12 |       0.12 |
| startJobAttempts/prioritiesBatchLimit10 |       3.43 |   0.80 |       0.11 |
| startJobAttempts/prioritiesBatch100     |       1.36 |   0.25 |       0.06 |
| completeJobs/default                    |       0.97 |   0.04 |       0.00 |
| completeJobs/batch100                   |       5.98 |   1.03 |       0.05 |
| getStartAttemptDelayMs/default          |       1.32 |   0.01 |       0.00 |
| getStartAttemptDelayMs/batch100         |       1.03 |   0.17 |       0.04 |
| rescheduleJobs/default                  |       0.60 |   0.01 |       0.00 |
| rescheduleJobs/batch100                 |       3.06 |   0.75 |       0.06 |
| setChainPriorities/default              |       0.59 |   0.04 |       0.01 |
| setChainPriorities/batch100             |       2.58 |   0.52 |       0.09 |
| deleteChains/default                    |       1.37 |   0.04 |       0.01 |
| deleteChains/multiJob                   |       1.25 |   0.04 |       0.00 |
| deleteChains/identityKey                |       1.30 |   0.03 |       0.00 |
| deleteChains/batch100                   |       3.28 |   0.94 |       0.04 |

## Type discovery & counts, p50 (ms)

| Query                       | PostgreSQL | SQLite | In-process |
| --------------------------- | ---------: | -----: | ---------: |
| getChainTypeNames/default   |       0.36 |   0.03 |       0.02 |
| getJobTypeNames/default     |       0.34 |   0.03 |       0.01 |
| countChains/default         |       0.78 |   0.22 |       0.00 |
| countChains/overdue         |       1.39 |   0.70 |       0.80 |
| countChains/batch100        |       3.59 |   0.82 |       0.02 |
| countChains/overdueBatch100 |       4.73 |   1.22 |       0.31 |
| countJobs/default           |       2.16 |   0.71 |       0.01 |
| countJobs/failing           |       1.44 |   0.50 |       0.09 |
| countJobs/due               |       2.28 |   1.01 |       0.74 |
| countJobs/batch100          |       3.23 |   0.72 |       0.02 |
| countJobs/failingBatch100   |       4.56 |   1.31 |       0.09 |
| countWorkers/default        |       0.29 |   0.03 |       0.12 |
| countWorkers/typeName       |       0.38 |   0.24 |       0.13 |
| countWorkers/batch100       |       3.96 |   8.17 |       0.13 |
| countWorkerJobs/default     |       0.37 |   0.04 |       0.00 |
| countWorkerJobs/batch100    |       3.12 |   0.63 |       0.03 |

## List chains, p50 (ms)

| Query                               | PostgreSQL | SQLite | In-process |
| ----------------------------------- | ---------: | -----: | ---------: |
| listChains/noStatus/default         |       0.48 |   0.16 |       0.01 |
| listChains/noStatus/nonBlocking     |       0.58 |   0.15 |       0.01 |
| listChains/noStatus/blocking        |       0.38 |   0.08 |       0.00 |
| listChains/noStatus/fromTo          |       0.45 |   0.16 |       0.01 |
| listChains/noStatus/cursor          |       1.47 |   0.28 |       0.01 |
| listChains/pending/default          |       0.69 |   0.14 |       0.01 |
| listChains/pending/nonBlocking      |       0.68 |   0.15 |       0.01 |
| listChains/pending/blocking         |       0.45 |   0.08 |       0.00 |
| listChains/pending/cursor           |       0.81 |   0.28 |       0.02 |
| listChains/running/default          |       0.41 |   0.16 |       0.01 |
| listChains/running/nonBlocking      |       0.52 |   0.16 |       0.01 |
| listChains/running/blocking         |       0.35 |   0.09 |       0.00 |
| listChains/running/cursor           |       0.78 |   0.30 |       0.01 |
| listChains/noStatus/overdue         |       0.41 |   0.16 |       0.01 |
| listChains/noStatus/overdueBlocking |       1.30 |   0.19 |       0.01 |
| listChains/completed/default        |       0.42 |   0.16 |       0.01 |
| listChains/completed/nonBlocking    |       0.54 |   0.16 |       0.01 |
| listChains/completed/blocking       |       0.35 |   0.08 |       0.00 |
| listChains/completed/cursor         |       0.75 |   0.31 |       0.01 |

## List jobs, p50 (ms)

| Query                               | PostgreSQL | SQLite | In-process |
| ----------------------------------- | ---------: | -----: | ---------: |
| listJobs/noStatus/default           |       0.50 |   0.18 |       0.01 |
| listJobs/noStatus/fromTo            |       0.47 |   0.17 |       0.01 |
| listJobs/noStatus/cursor            |       0.77 |   0.32 |       0.02 |
| listJobs/pending/default            |       1.01 |   0.61 |       0.01 |
| listJobs/pending/fromTo             |       1.19 |   0.66 |       0.01 |
| listJobs/pending/orderByCreatedAt   |       0.61 |   0.17 |       0.01 |
| listJobs/pending/cursor             |       2.15 |   1.21 |       0.02 |
| listJobs/blocked/default            |       0.47 |   0.17 |       0.01 |
| listJobs/blocked/fromTo             |       0.47 |   0.17 |       0.01 |
| listJobs/blocked/orderByCreatedAt   |       0.45 |   0.16 |       0.01 |
| listJobs/blocked/cursor             |       0.78 |   0.31 |       0.01 |
| listJobs/running/default            |       0.46 |   0.26 |       0.01 |
| listJobs/running/orderByCreatedAt   |       0.44 |   0.18 |       0.01 |
| listJobs/running/cursor             |       6.20 |   0.48 |       0.01 |
| listJobs/completed/default          |       0.66 |   0.18 |       0.01 |
| listJobs/completed/orderByCreatedAt |       0.56 |   0.18 |       0.01 |
| listJobs/completed/cursor           |       0.86 |   0.33 |       0.01 |
| listJobs/failing/default            |       0.46 |   0.18 |       0.00 |
| listJobs/failing/sparse             |       0.30 |   0.12 |       0.00 |
| listJobs/failing/pending            |       0.47 |   0.18 |       0.01 |
| listJobs/failing/running            |       0.78 |   0.10 |       0.00 |

## List chain jobs & blocked jobs, p50 (ms)

| Query                   | PostgreSQL | SQLite | In-process |
| ----------------------- | ---------: | -----: | ---------: |
| listChainJobs/default   |       1.31 |   0.58 |       0.01 |
| listChainJobs/cursor    |       2.36 |   1.09 |       0.01 |
| listBlockedJobs/default |     117.43 | 127.43 |       0.01 |
| listBlockedJobs/cursor  |     228.31 | 250.81 |       0.01 |

## List workers & worker jobs, p50 (ms)

| Query                  | PostgreSQL | SQLite | In-process |
| ---------------------- | ---------: | -----: | ---------: |
| listWorkers/default    |       0.36 |   0.06 |       0.04 |
| listWorkers/typeName   |       0.51 |   0.14 |       0.01 |
| listWorkers/expired    |       0.24 |   0.03 |       0.01 |
| listWorkers/cursor     |       0.51 |   0.08 |       0.06 |
| listWorkerJobs/default |       0.39 |   0.09 |       0.00 |
| listWorkerJobs/cursor  |       0.68 |   0.17 |       0.01 |

## Operational queries, max (ms)

| Query                                   | PostgreSQL | SQLite | In-process |
| --------------------------------------- | ---------: | -----: | ---------: |
| getChains/default                       |       0.38 |   0.05 |       0.10 |
| getChains/lock                          |       0.97 |   0.04 |       0.04 |
| getChains/batch100                      |       0.88 |   0.26 |       0.10 |
| getChains/lockBatch100                  |       1.72 |   0.21 |       0.03 |
| getChainTails/default                   |       0.31 |   0.02 |       0.03 |
| getChainTails/lock                      |       0.88 |   0.02 |       0.02 |
| getChainTails/batch100                  |       0.80 |   0.23 |       0.04 |
| getChainTails/lockBatch100              |       2.19 |   0.23 |       0.03 |
| getJobs/default                         |       0.36 |   0.02 |       0.02 |
| getJobs/lock                            |       1.30 |   0.02 |       0.02 |
| getJobs/batch100                        |       0.97 |   0.24 |       0.05 |
| getJobs/lockBatch100                    |       1.86 |   0.21 |       0.02 |
| getWorkers/default                      |       0.24 |   0.02 |       0.03 |
| getWorkers/lock                         |       0.60 |   0.02 |       0.02 |
| getWorkers/batch100                     |       0.25 |   0.06 |       0.09 |
| getWorkers/lockBatch100                 |       0.65 |   0.06 |       0.06 |
| createJobs/default                      |       0.98 |   0.05 |       0.04 |
| createJobs/deduplication                |       0.55 |   0.13 |       0.03 |
| createJobs/batch100                     |       3.07 |   0.95 |       0.22 |
| createJobs/deduplicationBatch100        |       1.42 |   0.36 |       0.24 |
| lockIdentityKeys/default                |       0.58 |   0.02 |       0.03 |
| lockIdentityKeys/batch100               |       0.89 |   0.02 |       3.69 |
| continueJobs/default                    |       1.44 |   0.09 |       0.04 |
| continueJobs/batch100                   |      11.11 |   1.83 |       0.19 |
| addJobsBlockers/default                 |       9.45 |   0.07 |       0.03 |
| addJobsBlockers/batch100                |      67.36 |   1.07 |       0.14 |
| getJobsBlockers/default                 |       0.40 |   0.03 |       0.02 |
| getJobsBlockers/manyBlockers            |       0.91 |   0.27 |       0.03 |
| getJobsBlockers/batch100                |       1.01 |   0.23 |       0.08 |
| blockJobs/default                       |       2.12 |   0.03 |       0.03 |
| blockJobs/batch100                      |       3.74 |   0.58 |       0.08 |
| unblockJobs/default                     |       1.40 |   0.05 |       0.03 |
| unblockJobs/batch100                    |       5.71 |   0.57 |       0.07 |
| startWorker/default                     |       0.33 |   0.01 |       0.02 |
| startWorker/batch100                    |       0.50 |   0.03 |       0.04 |
| extendWorkerLease/default               |       0.34 |   0.02 |       0.02 |
| stopWorker/default                      |       0.28 |   0.01 |       0.03 |
| startJobAttempts/default                |       0.44 |   0.04 |       0.03 |
| startJobAttempts/limit100               |       3.24 |   1.10 |       0.10 |
| startJobAttempts/batchLimit10           |       3.39 |   2.48 |       0.10 |
| startJobAttempts/batch100               |       5.50 |   0.25 |       0.32 |
| startJobAttempts/priorities             |       0.64 |   0.04 |       0.04 |
| startJobAttempts/prioritiesLimit100     |       3.53 |   1.16 |       0.18 |
| startJobAttempts/prioritiesBatchLimit10 |       3.52 |   0.84 |       0.13 |
| startJobAttempts/prioritiesBatch100     |       1.44 |   0.28 |       0.12 |
| completeJobs/default                    |       1.22 |   0.05 |       0.03 |
| completeJobs/batch100                   |      11.46 |   1.10 |       0.07 |
| getStartAttemptDelayMs/default          |       1.64 |   0.02 |       0.06 |
| getStartAttemptDelayMs/batch100         |       1.22 |   0.19 |       0.07 |
| rescheduleJobs/default                  |       0.65 |   0.02 |       0.03 |
| rescheduleJobs/batch100                 |      12.10 |   0.80 |       0.10 |
| setChainPriorities/default              |       0.64 |   0.04 |       0.10 |
| setChainPriorities/batch100             |       3.13 |   0.59 |       0.12 |
| deleteChains/default                    |       1.73 |   0.05 |       0.11 |
| deleteChains/multiJob                   |       1.33 |   0.05 |       0.02 |
| deleteChains/identityKey                |       1.65 |   0.04 |       0.02 |
| deleteChains/batch100                   |       3.68 |   0.98 |       0.06 |

## Type discovery & counts, max (ms)

| Query                       | PostgreSQL | SQLite | In-process |
| --------------------------- | ---------: | -----: | ---------: |
| getChainTypeNames/default   |       0.38 |   0.04 |       4.96 |
| getJobTypeNames/default     |       0.36 |   0.04 |       0.06 |
| countChains/default         |       0.86 |   0.25 |       0.10 |
| countChains/overdue         |       1.78 |   0.75 |     448.39 |
| countChains/batch100        |       3.66 |   0.92 |       0.08 |
| countChains/overdueBatch100 |       4.99 |   1.27 |       1.06 |
| countJobs/default           |       2.21 |   0.78 |       0.07 |
| countJobs/failing           |       1.86 |   0.58 |       0.83 |
| countJobs/due               |       2.50 |   1.05 |     323.15 |
| countJobs/batch100          |       3.46 |   0.80 |       0.07 |
| countJobs/failingBatch100   |       5.25 |   1.50 |       0.31 |
| countWorkers/default        |       0.37 |   0.04 |       0.35 |
| countWorkers/typeName       |       0.42 |   0.25 |       0.16 |
| countWorkers/batch100       |       4.25 |   8.40 |       0.16 |
| countWorkerJobs/default     |       0.48 |   0.05 |       0.04 |
| countWorkerJobs/batch100    |       3.25 |   0.70 |       0.06 |

## List chains, max (ms)

| Query                               | PostgreSQL | SQLite | In-process |
| ----------------------------------- | ---------: | -----: | ---------: |
| listChains/noStatus/default         |       0.52 |   0.19 |     387.86 |
| listChains/noStatus/nonBlocking     |       0.66 |   0.16 |     383.80 |
| listChains/noStatus/blocking        |       0.45 |   0.09 |      27.45 |
| listChains/noStatus/fromTo          |       0.59 |   0.17 |       0.06 |
| listChains/noStatus/cursor          |       1.64 |   0.35 |       0.07 |
| listChains/pending/default          |       0.93 |   0.16 |     193.22 |
| listChains/pending/nonBlocking      |       0.78 |   0.16 |     190.08 |
| listChains/pending/blocking         |       0.52 |   0.08 |      35.60 |
| listChains/pending/cursor           |       1.01 |   0.30 |       0.11 |
| listChains/running/default          |       0.46 |   0.17 |     176.78 |
| listChains/running/nonBlocking      |       0.56 |   0.17 |     180.16 |
| listChains/running/blocking         |       0.37 |   0.09 |      29.85 |
| listChains/running/cursor           |       0.84 |   0.34 |       0.09 |
| listChains/noStatus/overdue         |       0.48 |   0.17 |       0.04 |
| listChains/noStatus/overdueBlocking |       1.84 |   0.20 |      36.83 |
| listChains/completed/default        |       0.44 |   0.17 |      83.94 |
| listChains/completed/nonBlocking    |       0.55 |   0.18 |      79.13 |
| listChains/completed/blocking       |       0.35 |   0.09 |      33.50 |
| listChains/completed/cursor         |       0.76 |   0.38 |       0.08 |

## List jobs, max (ms)

| Query                               | PostgreSQL | SQLite | In-process |
| ----------------------------------- | ---------: | -----: | ---------: |
| listJobs/noStatus/default           |       0.55 |   0.21 |     401.88 |
| listJobs/noStatus/fromTo            |       0.49 |   0.18 |       0.05 |
| listJobs/noStatus/cursor            |       0.94 |   0.33 |       0.15 |
| listJobs/pending/default            |       1.16 |   0.69 |       0.04 |
| listJobs/pending/fromTo             |       1.24 |   0.67 |       0.02 |
| listJobs/pending/orderByCreatedAt   |       0.66 |   0.25 |     207.36 |
| listJobs/pending/cursor             |       7.01 |   1.33 |       0.07 |
| listJobs/blocked/default            |       0.49 |   0.17 |     154.90 |
| listJobs/blocked/fromTo             |       0.54 |   0.21 |       0.03 |
| listJobs/blocked/orderByCreatedAt   |       0.47 |   0.18 |     151.18 |
| listJobs/blocked/cursor             |       0.86 |   0.35 |       0.05 |
| listJobs/running/default            |       0.49 |   0.28 |      43.39 |
| listJobs/running/orderByCreatedAt   |       0.46 |   0.22 |      44.83 |
| listJobs/running/cursor             |       6.88 |   0.50 |       0.06 |
| listJobs/completed/default          |       0.71 |   0.19 |     109.35 |
| listJobs/completed/orderByCreatedAt |       0.61 |   0.23 |      81.10 |
| listJobs/completed/cursor           |       0.93 |   0.36 |       0.07 |
| listJobs/failing/default            |       0.49 |   0.20 |       0.03 |
| listJobs/failing/sparse             |       0.32 |   0.14 |       0.02 |
| listJobs/failing/pending            |       0.49 |   0.21 |       0.03 |
| listJobs/failing/running            |       0.81 |   0.11 |       0.02 |

## List chain jobs & blocked jobs, max (ms)

| Query                   | PostgreSQL | SQLite | In-process |
| ----------------------- | ---------: | -----: | ---------: |
| listChainJobs/default   |       1.50 |   0.65 |       0.05 |
| listChainJobs/cursor    |       2.45 |   1.17 |       0.04 |
| listBlockedJobs/default |     144.32 | 147.72 |       0.07 |
| listBlockedJobs/cursor  |     237.90 | 259.03 |       0.03 |

## List workers & worker jobs, max (ms)

| Query                  | PostgreSQL | SQLite | In-process |
| ---------------------- | ---------: | -----: | ---------: |
| listWorkers/default    |       0.43 |   0.07 |       0.23 |
| listWorkers/typeName   |       0.61 |   2.44 |       0.05 |
| listWorkers/expired    |       0.26 |   0.04 |       0.02 |
| listWorkers/cursor     |       0.55 |   0.09 |       0.10 |
| listWorkerJobs/default |       0.42 |   0.10 |       0.04 |
| listWorkerJobs/cursor  |       0.74 |   0.19 |       0.03 |

## Environment

| Setting    |                                   Value |
| ---------- | --------------------------------------: |
| Machine    |           Apple M5 Pro, 15 cores, 48 GB |
| Power mode |                              High power |
| OS         |                              macOS 27.3 |
| Runtime    |                        Node.js v24.22.1 |
| Containers | Docker Desktop 4.103.0 (249122) 29.10.2 |

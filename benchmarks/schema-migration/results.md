# Schema migration

Last run 2026-12-16 · commit c7faa5f8 · load average 2.79 · SQLite at scales 1, 10, 100

## Dataset

| Scale     |    Jobs |  Chains | Continuations | Completed chains | Blocker rows | Pending | Blocked | Running | Attempt errors |
| --------- | ------: | ------: | ------------: | ---------------: | -----------: | ------: | ------: | ------: | -------------: |
| Scale 1   |   13392 |   12492 |           900 |             1758 |         6332 |    5854 |    4330 |     550 |            502 |
| Scale 10  |  131746 |  123613 |          8133 |            17317 |        63357 |   57579 |   43306 |    5411 |           5047 |
| Scale 100 | 1308572 | 1231957 |         76615 |           170245 |       633098 |  574620 |  433077 |   54015 |          50422 |

## Migration time, idle (s)

| Run       | PostgreSQL | SQLite |
| --------- | ---------: | -----: |
| Scale 1   |       0.26 |   0.05 |
| Scale 10  |       3.80 |   0.71 |
| Scale 100 |      33.83 |  10.99 |

## Migration time, with 0.19 writers (s)

| Run       | PostgreSQL |
| --------- | ---------: |
| Scale 1   |       0.94 |
| Scale 10  |       2.94 |
| Scale 100 |      36.39 |

## Longest 0.19 write stall (ms)

| Run       | PostgreSQL |
| --------- | ---------: |
| Scale 1   |        4.4 |
| Scale 10  |        4.4 |
| Scale 100 |        4.8 |

## PostgreSQL phases

| Run                     | Fence (ms) | Index build (s) | Index drop (ms) | Rename (ms) | Due index (s) | Backfill (s) | Status indexes (s) | Validate (s) |
| ----------------------- | ---------: | --------------: | --------------: | ----------: | ------------: | -----------: | -----------------: | -----------: |
| Scale 1                 |        3.2 |            0.00 |             0.7 |         1.0 |          0.00 |         0.20 |               0.00 |         0.00 |
| Scale 1, 0.19 writers   |        4.8 |            0.02 |             0.8 |         0.6 |          0.01 |         0.81 |               0.01 |         0.00 |
| Scale 10                |        2.9 |            0.03 |             0.7 |         0.9 |          0.03 |         3.47 |               0.01 |         0.01 |
| Scale 10, 0.19 writers  |        5.2 |            0.05 |             1.2 |         0.7 |          0.04 |         2.53 |               0.02 |         0.01 |
| Scale 100               |        2.9 |            0.29 |             0.9 |         1.1 |          0.33 |        29.31 |               0.10 |         0.12 |
| Scale 100, 0.19 writers |        5.3 |            0.31 |             1.0 |         0.8 |          0.35 |        31.61 |               0.11 |         0.12 |

## Environment

| Setting    |                                   Value |
| ---------- | --------------------------------------: |
| Machine    |           Apple M5 Pro, 15 cores, 48 GB |
| Power mode |                              High power |
| OS         |                              macOS 27.3 |
| Runtime    |                        Node.js v24.22.1 |
| Containers | Docker Desktop 4.103.0 (249122) 29.10.2 |

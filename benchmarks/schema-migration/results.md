# Schema migration

Last run 2026-12-09 · commit 11d4aa48 · load average 3.99 · SQLite at scales 1, 10, 100

## Dataset

| Scale     |    Jobs |  Chains | Continuations | Completed chains | Blocker rows | Pending | Blocked | Running | Attempt errors |
| --------- | ------: | ------: | ------------: | ---------------: | -----------: | ------: | ------: | ------: | -------------: |
| Scale 1   |   13392 |   12492 |           900 |             1758 |         6332 |    5854 |    4330 |     550 |            502 |
| Scale 10  |  131746 |  123613 |          8133 |            17317 |        63357 |   57579 |   43306 |    5411 |           5047 |
| Scale 100 | 1308572 | 1231957 |         76615 |           170245 |       633098 |  574620 |  433077 |   54015 |          50422 |

## Migration time, idle (s)

| Run       | PostgreSQL | SQLite |
| --------- | ---------: | -----: |
| Scale 1   |       0.25 |   0.06 |
| Scale 10  |       3.70 |   0.74 |
| Scale 100 |      31.96 |  10.94 |

## Migration time, with 0.19 writers (s)

| Run       | PostgreSQL |
| --------- | ---------: |
| Scale 1   |       0.88 |
| Scale 10  |       2.87 |
| Scale 100 |      34.76 |

## Longest 0.19 write stall (ms)

| Run       | PostgreSQL |
| --------- | ---------: |
| Scale 1   |        4.7 |
| Scale 10  |        4.4 |
| Scale 100 |        7.6 |

## PostgreSQL phases

| Run                     | Fence (ms) | Index build (s) | Index drop (ms) | Rename (ms) | Due index (s) | Backfill (s) | Status indexes (s) | Validate (s) |
| ----------------------- | ---------: | --------------: | --------------: | ----------: | ------------: | -----------: | -----------------: | -----------: |
| Scale 1                 |        3.3 |            0.00 |             0.7 |         0.9 |          0.00 |         0.19 |               0.00 |         0.00 |
| Scale 1, 0.19 writers   |        5.2 |            0.02 |             0.8 |         0.6 |          0.01 |         0.75 |               0.01 |         0.00 |
| Scale 10                |        3.5 |            0.03 |             0.8 |         1.0 |          0.03 |         3.37 |               0.02 |         0.01 |
| Scale 10, 0.19 writers  |        4.6 |            0.04 |             1.2 |         0.7 |          0.04 |         2.44 |               0.03 |         0.01 |
| Scale 100               |        2.9 |            0.30 |             1.0 |         1.0 |          0.33 |        27.22 |               0.20 |         0.12 |
| Scale 100, 0.19 writers |        7.8 |            0.33 |             1.2 |         1.1 |          0.36 |        29.56 |               0.22 |         0.12 |

## Environment

| Setting    |                                   Value |
| ---------- | --------------------------------------: |
| Machine    |           Apple M5 Pro, 15 cores, 48 GB |
| Power mode |                              High power |
| OS         |                            macOS 26.7.3 |
| Runtime    |                        Node.js v24.22.1 |
| Containers | Docker Desktop 4.102.0 (247973) 29.10.1 |

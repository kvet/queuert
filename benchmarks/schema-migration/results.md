# Schema migration

Last run 2026-12-19 · commit 915053c4 · load average 5.26 · SQLite at scales 1, 10, 100

## Dataset

| Scale     |    Jobs |  Chains | Continuations | Completed chains | Blocker rows | Pending | Blocked | Running | Attempt errors |
| --------- | ------: | ------: | ------------: | ---------------: | -----------: | ------: | ------: | ------: | -------------: |
| Scale 1   |   13392 |   12492 |           900 |             1758 |         6332 |    5854 |    4330 |     550 |            502 |
| Scale 10  |  131746 |  123613 |          8133 |            17317 |        63357 |   57579 |   43306 |    5411 |           5047 |
| Scale 100 | 1308572 | 1231957 |         76615 |           170245 |       633098 |  574620 |  433077 |   54015 |          50422 |

## Migration time, idle (s)

| Run       | PostgreSQL | SQLite |
| --------- | ---------: | -----: |
| Scale 1   |       0.24 |   0.05 |
| Scale 10  |       3.72 |   0.70 |
| Scale 100 |      35.80 |  11.39 |

## Migration time, with 0.19 writers (s)

| Run       | PostgreSQL |
| --------- | ---------: |
| Scale 1   |       0.94 |
| Scale 10  |       3.07 |
| Scale 100 |      35.58 |

## Longest 0.19 write stall (ms)

| Run       | PostgreSQL |
| --------- | ---------: |
| Scale 1   |        4.8 |
| Scale 10  |        5.2 |
| Scale 100 |        4.8 |

## PostgreSQL phases

| Run                     | Fence (ms) | Index build (s) | Index drop (ms) | Rename (ms) | Due index (s) | Backfill (s) | Status indexes (s) | Validate (s) |
| ----------------------- | ---------: | --------------: | --------------: | ----------: | ------------: | -----------: | -----------------: | -----------: |
| Scale 1                 |        4.1 |            0.00 |             0.6 |         1.0 |          0.00 |         0.18 |               0.00 |         0.00 |
| Scale 1, 0.19 writers   |        5.4 |            0.02 |             0.7 |         0.6 |          0.01 |         0.80 |               0.01 |         0.00 |
| Scale 10                |        4.3 |            0.03 |             0.7 |         1.0 |          0.03 |         3.37 |               0.01 |         0.01 |
| Scale 10, 0.19 writers  |        6.2 |            0.05 |             1.0 |         0.6 |          0.05 |         2.65 |               0.02 |         0.01 |
| Scale 100               |        5.8 |            0.41 |             1.3 |         1.0 |          0.36 |        30.85 |               0.11 |         0.16 |
| Scale 100, 0.19 writers |        5.2 |            0.32 |             0.9 |         0.8 |          0.35 |        31.03 |               0.11 |         0.12 |

## Environment

| Setting    |                                   Value |
| ---------- | --------------------------------------: |
| Machine    |           Apple M5 Pro, 15 cores, 48 GB |
| Power mode |                              High power |
| OS         |                              macOS 27.3 |
| Runtime    |                        Node.js v24.22.1 |
| Containers | Docker Desktop 4.103.0 (249122) 29.10.2 |

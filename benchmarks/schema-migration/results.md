# Schema migration

Last run 2026-12-06 · commit b9ef3265 · load average 4.01 · Redis at scales 1, 10, 100

## Dataset

| Scale     |    Jobs |  Chains | Continuations | Completed chains | Blocker rows | Pending | Blocked | Running | Attempt errors |
| --------- | ------: | ------: | ------------: | ---------------: | -----------: | ------: | ------: | ------: | -------------: |
| Scale 1   |   13392 |   12492 |           900 |             1758 |         6332 |    5854 |    4330 |     550 |            502 |
| Scale 10  |  131746 |  123613 |          8133 |            17317 |        63357 |   57579 |   43306 |    5411 |           5047 |
| Scale 100 | 1308572 | 1231957 |         76615 |           170245 |       633098 |  574620 |  433077 |   54015 |          50422 |

## Migration time, idle (s)

| Run       | PostgreSQL | SQLite |
| --------- | ---------: | -----: |
| Scale 1   |       0.31 |   0.02 |
| Scale 10  |       1.69 |   0.23 |
| Scale 100 |      21.67 |   3.22 |

## Migration time, with 0.19 writers (s)

| Run       | PostgreSQL |
| --------- | ---------: |
| Scale 1   |       0.58 |
| Scale 10  |       2.10 |
| Scale 100 |      22.34 |

## Longest 0.19 write stall (ms)

| Run       | PostgreSQL |
| --------- | ---------: |
| Scale 1   |        4.0 |
| Scale 10  |        4.1 |
| Scale 100 |        4.8 |

## PostgreSQL phases

| Run                     | Fence (ms) | Index build (s) | Index drop (ms) | Rename (ms) | Due index (s) | Backfill (s) |
| ----------------------- | ---------: | --------------: | --------------: | ----------: | ------------: | -----------: |
| Scale 1                 |        3.2 |            0.00 |             0.7 |         1.0 |          0.00 |         0.28 |
| Scale 1, 0.19 writers   |        4.9 |            0.02 |             0.8 |         0.5 |          0.01 |         0.52 |
| Scale 10                |        2.4 |            0.03 |             0.7 |         0.8 |          0.03 |         1.61 |
| Scale 10, 0.19 writers  |        4.3 |            0.04 |             1.8 |         1.1 |          0.05 |         1.98 |
| Scale 100               |        2.5 |            0.31 |             1.1 |         1.0 |          0.35 |        20.95 |
| Scale 100, 0.19 writers |        5.6 |            0.34 |             1.3 |         1.0 |          0.36 |        21.57 |

## Environment

| Setting    |                                   Value |
| ---------- | --------------------------------------: |
| Machine    |           Apple M5 Pro, 15 cores, 48 GB |
| Power mode |                              High power |
| OS         |                            macOS 26.7.3 |
| Runtime    |                        Node.js v24.22.1 |
| Containers | Docker Desktop 4.101.0 (247714) 29.10.1 |

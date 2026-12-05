# Schema migration

Last run 2026-12-05 · commit 74cf5d75 · load average 4.63 · Redis at scales 1, 10, 100

## Dataset

| Scale     |    Jobs |  Chains | Continuations | Completed chains | Blocker rows | Pending | Blocked | Running | Attempt errors |
| --------- | ------: | ------: | ------------: | ---------------: | -----------: | ------: | ------: | ------: | -------------: |
| Scale 1   |   13392 |   12492 |           900 |             1758 |         6332 |    5854 |    4330 |     550 |            502 |
| Scale 10  |  131746 |  123613 |          8133 |            17317 |        63357 |   57579 |   43306 |    5411 |           5047 |
| Scale 100 | 1308572 | 1231957 |         76615 |           170245 |       633098 |  574620 |  433077 |   54015 |          50422 |

## Migration time, idle (s)

| Run       | PostgreSQL | SQLite | MySQL | MariaDB | Redis |
| --------- | ---------: | -----: | ----: | ------: | ----: |
| Scale 1   |       0.02 |   0.00 |  0.06 |    0.04 |  0.18 |
| Scale 10  |       0.05 |   0.03 |  0.20 |    0.14 |  1.58 |
| Scale 100 |       0.31 |   0.42 |  1.75 |    2.28 | 15.67 |

## Migration time, with 0.19 writers (s)

| Run       | PostgreSQL | MySQL | MariaDB |
| --------- | ---------: | ----: | ------: |
| Scale 1   |       0.04 |  0.19 |    0.08 |
| Scale 10  |       0.06 |  0.58 |    0.21 |
| Scale 100 |       0.34 |  4.90 |    3.16 |

## Longest 0.19 write stall (ms)

| Run       | PostgreSQL | MySQL | MariaDB |
| --------- | ---------: | ----: | ------: |
| Scale 1   |        3.9 |  16.6 |    13.2 |
| Scale 10  |        3.9 |  18.6 |    18.1 |
| Scale 100 |        4.3 | 116.3 |    74.5 |

## PostgreSQL phases

| Run                     | Fence (ms) | Index build (s) | Index drop (ms) | Rename (ms) |
| ----------------------- | ---------: | --------------: | --------------: | ----------: |
| Scale 1                 |        2.6 |            0.00 |             0.6 |         1.0 |
| Scale 1, 0.19 writers   |        4.4 |            0.01 |             0.8 |         0.6 |
| Scale 10                |        2.6 |            0.03 |             0.8 |         1.0 |
| Scale 10, 0.19 writers  |        3.8 |            0.04 |             1.4 |         0.6 |
| Scale 100               |        2.5 |            0.29 |             1.0 |         0.9 |
| Scale 100, 0.19 writers |        4.4 |            0.31 |             1.1 |         1.0 |

## MySQL and MariaDB phases (s)

| Run                              | Add column | Index build | Fence | Index swap |
| -------------------------------- | ---------: | ----------: | ----: | ---------: |
| MySQL, scale 1                   |       0.01 |        0.03 |  0.00 |       0.00 |
| MySQL, scale 1, 0.19 writers     |       0.01 |        0.12 |  0.02 |       0.00 |
| MySQL, scale 10                  |       0.01 |        0.17 |  0.00 |       0.00 |
| MySQL, scale 10, 0.19 writers    |       0.01 |        0.53 |  0.01 |       0.00 |
| MySQL, scale 100                 |       0.01 |        1.71 |  0.01 |       0.00 |
| MySQL, scale 100, 0.19 writers   |       0.02 |        4.85 |  0.01 |       0.01 |
| MariaDB, scale 1                 |       0.01 |        0.01 |  0.00 |       0.01 |
| MariaDB, scale 1, 0.19 writers   |       0.01 |        0.04 |  0.01 |       0.01 |
| MariaDB, scale 10                |       0.01 |        0.12 |  0.00 |       0.01 |
| MariaDB, scale 10, 0.19 writers  |       0.01 |        0.17 |  0.01 |       0.01 |
| MariaDB, scale 100               |       0.01 |        2.24 |  0.00 |       0.01 |
| MariaDB, scale 100, 0.19 writers |       0.04 |        3.09 |  0.01 |       0.01 |

## MySQL and MariaDB 0.19 writes

| Run                | Before (ops/s) | Before p99 (ms) | During index build (ops/s) | During index build p99 (ms) |
| ------------------ | -------------: | --------------: | -------------------------: | --------------------------: |
| MySQL, scale 1     |           1905 |             9.4 |                       1667 |                        10.8 |
| MySQL, scale 10    |           1775 |            18.8 |                       1495 |                        13.8 |
| MySQL, scale 100   |           1404 |            27.5 |                       1166 |                        31.2 |
| MariaDB, scale 1   |           1988 |             6.5 |                       1437 |                        12.4 |
| MariaDB, scale 10  |           2021 |             6.8 |                       1543 |                        17.2 |
| MariaDB, scale 100 |           1552 |            14.0 |                       1281 |                        44.4 |

## Redis phases (s)

| Run       | Pending set move | Record rewrite |
| --------- | ---------------: | -------------: |
| Scale 1   |             0.02 |           0.15 |
| Scale 10  |             0.02 |           1.55 |
| Scale 100 |             0.02 |          15.65 |

## Environment

| Setting    |                                   Value |
| ---------- | --------------------------------------: |
| Machine    |           Apple M5 Pro, 15 cores, 48 GB |
| Power mode |                                  Normal |
| OS         |                            macOS 26.7.3 |
| Runtime    |                        Node.js v24.22.1 |
| Containers | Docker Desktop 4.101.0 (247714) 29.10.1 |

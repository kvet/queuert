# Schema migration

Last run 2026-12-06 · commit b9ef3265 · load average 4.01 · Redis at scales 1, 10, 100

## Dataset

| Scale     |    Jobs |  Chains | Continuations | Completed chains | Blocker rows | Pending | Blocked | Running | Attempt errors |
| --------- | ------: | ------: | ------------: | ---------------: | -----------: | ------: | ------: | ------: | -------------: |
| Scale 1   |   13392 |   12492 |           900 |             1758 |         6332 |    5854 |    4330 |     550 |            502 |
| Scale 10  |  131746 |  123613 |          8133 |            17317 |        63357 |   57579 |   43306 |    5411 |           5047 |
| Scale 100 | 1308572 | 1231957 |         76615 |           170245 |       633098 |  574620 |  433077 |   54015 |          50422 |

## Migration time, idle (s)

| Run       | PostgreSQL | SQLite | MySQL | MariaDB | Redis |
| --------- | ---------: | -----: | ----: | ------: | ----: |
| Scale 1   |       0.31 |   0.02 |  0.34 |    0.25 |  0.38 |
| Scale 10  |       1.69 |   0.23 |  2.80 |    2.57 |  3.20 |
| Scale 100 |      21.67 |   3.22 | 37.81 |   71.40 | 34.74 |

## Migration time, with 0.19 writers (s)

| Run       | PostgreSQL | MySQL | MariaDB |
| --------- | ---------: | ----: | ------: |
| Scale 1   |       0.58 |  0.86 |    0.49 |
| Scale 10  |       2.10 |  3.99 |    3.15 |
| Scale 100 |      22.34 | 49.96 |   78.20 |

## Longest 0.19 write stall (ms)

| Run       | PostgreSQL | MySQL | MariaDB |
| --------- | ---------: | ----: | ------: |
| Scale 1   |        4.0 | 104.9 |    59.9 |
| Scale 10  |        4.1 |  22.7 |    47.3 |
| Scale 100 |        4.8 | 131.4 |   107.9 |

## PostgreSQL phases

| Run                     | Fence (ms) | Index build (s) | Index drop (ms) | Rename (ms) | Due index (s) | Backfill (s) |
| ----------------------- | ---------: | --------------: | --------------: | ----------: | ------------: | -----------: |
| Scale 1                 |        3.2 |            0.00 |             0.7 |         1.0 |          0.00 |         0.28 |
| Scale 1, 0.19 writers   |        4.9 |            0.02 |             0.8 |         0.5 |          0.01 |         0.52 |
| Scale 10                |        2.4 |            0.03 |             0.7 |         0.8 |          0.03 |         1.61 |
| Scale 10, 0.19 writers  |        4.3 |            0.04 |             1.8 |         1.1 |          0.05 |         1.98 |
| Scale 100               |        2.5 |            0.31 |             1.1 |         1.0 |          0.35 |        20.95 |
| Scale 100, 0.19 writers |        5.6 |            0.34 |             1.3 |         1.0 |          0.36 |        21.57 |

## MySQL and MariaDB phases (s)

| Run                              | Add column | Index build | Fence | Index swap | Due index | Backfill |
| -------------------------------- | ---------: | ----------: | ----: | ---------: | --------: | -------: |
| MySQL, scale 1                   |       0.01 |        0.03 |  0.00 |       0.00 |      0.03 |     0.20 |
| MySQL, scale 1, 0.19 writers     |       0.01 |        0.17 |  0.03 |       0.00 |      0.16 |     0.40 |
| MySQL, scale 10                  |       0.01 |        0.19 |  0.00 |       0.00 |      0.15 |     2.25 |
| MySQL, scale 10, 0.19 writers    |       0.01 |        0.53 |  0.02 |       0.00 |      0.56 |     2.60 |
| MySQL, scale 100                 |       0.01 |        1.74 |  0.01 |       0.01 |      1.41 |    33.08 |
| MySQL, scale 100, 0.19 writers   |       0.02 |        5.04 |  0.01 |       0.01 |      4.28 |    38.85 |
| MariaDB, scale 1                 |       0.01 |        0.01 |  0.00 |       0.01 |      0.01 |     0.14 |
| MariaDB, scale 1, 0.19 writers   |       0.01 |        0.05 |  0.01 |       0.01 |      0.04 |     0.30 |
| MariaDB, scale 10                |       0.01 |        0.12 |  0.00 |       0.01 |      0.11 |     1.97 |
| MariaDB, scale 10, 0.19 writers  |       0.01 |        0.41 |  0.01 |       0.01 |      0.14 |     2.13 |
| MariaDB, scale 100               |       0.01 |        2.30 |  0.00 |       0.01 |      1.51 |    65.73 |
| MariaDB, scale 100, 0.19 writers |       0.02 |        3.35 |  0.01 |       0.01 |      2.58 |    70.22 |

## MySQL and MariaDB 0.19 writes

| Run                | Before (ops/s) | Before p99 (ms) | During index build (ops/s) | During index build p99 (ms) |
| ------------------ | -------------: | --------------: | -------------------------: | --------------------------: |
| MySQL, scale 1     |           1852 |             9.9 |                       1057 |                        34.9 |
| MySQL, scale 10    |           1592 |            20.0 |                       1566 |                        12.0 |
| MySQL, scale 100   |           1439 |            24.3 |                       1126 |                        30.4 |
| MariaDB, scale 1   |           1923 |             6.7 |                       1034 |                        59.9 |
| MariaDB, scale 10  |           1877 |             7.9 |                       1607 |                        40.4 |
| MariaDB, scale 100 |           1452 |            14.2 |                       1246 |                        44.6 |

## Redis phases (s)

| Run       | Pending set move | Record rewrite |
| --------- | ---------------: | -------------: |
| Scale 1   |             0.03 |           0.35 |
| Scale 10  |             0.02 |           3.18 |
| Scale 100 |             0.02 |          34.72 |

## Environment

| Setting    |                                   Value |
| ---------- | --------------------------------------: |
| Machine    |           Apple M5 Pro, 15 cores, 48 GB |
| Power mode |                              High power |
| OS         |                            macOS 26.7.3 |
| Runtime    |                        Node.js v24.22.1 |
| Containers | Docker Desktop 4.101.0 (247714) 29.10.1 |

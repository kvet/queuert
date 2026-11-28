# Schema migration

Last run 2026-11-28 · commit 15cc7d33 · load average 3.94 · Redis at scales 1, 10, 100

## Dataset

| Scale     |    Jobs |  Chains | Continuations | Completed chains | Blocker rows | Blocked | Partly unblocked | Running | Orphaned running | Stranded blocked | Attempt errors |
| --------- | ------: | ------: | ------------: | ---------------: | -----------: | ------: | ---------------: | ------: | ---------------: | ---------------: | -------------: |
| Scale 1   |   14192 |   13292 |           900 |             2025 |         6932 |    4533 |              200 |     550 |               20 |                3 |            502 |
| Scale 10  |  139746 |  131613 |          8133 |            19984 |        69357 |   45321 |             2006 |    5411 |              200 |               15 |           5047 |
| Scale 100 | 1388572 | 1311957 |         76615 |           196912 |       693098 |  453261 |            20059 |   54015 |             2000 |              184 |          50422 |

## Migration time, idle (s)

| Run       | PostgreSQL | SQLite | MySQL | MariaDB | Redis |
| --------- | ---------: | -----: | ----: | ------: | ----: |
| Scale 1   |       0.21 |   0.01 |  0.20 |    0.12 |  0.21 |
| Scale 10  |       1.57 |   0.07 |  1.27 |    0.84 |  1.77 |
| Scale 100 |      39.07 |   0.74 | 12.46 |   11.12 | 19.57 |

## Migration time, with schema v1 writers (s)

| Run       | PostgreSQL | MySQL | MariaDB |
| --------- | ---------: | ----: | ------: |
| Scale 1   |       1.42 |  0.51 |    0.26 |
| Scale 10  |       4.27 |  2.22 |    1.10 |
| Scale 100 |      68.35 | 21.66 |   13.33 |

## Longest schema v1 write stall (ms)

| Run       | PostgreSQL | MySQL | MariaDB |
| --------- | ---------: | ----: | ------: |
| Scale 1   |       74.7 |  13.4 |    12.9 |
| Scale 10  |      186.4 | 106.4 |    17.3 |
| Scale 100 |     1710.5 | 115.5 |   124.7 |

## PostgreSQL phases

| Run                          | Copy (s) | Copy batches | Batch p50 (ms) | Batch max (ms) | Lock wait (ms) | Swap (ms) | ANALYZE (s) |
| ---------------------------- | -------: | -----------: | -------------: | -------------: | -------------: | --------: | ----------: |
| Scale 1                      |     0.14 |           16 |            9.3 |           10.5 |            0.2 |      15.8 |        0.04 |
| Scale 1, schema v1 writers   |     1.01 |           48 |           19.3 |           53.5 |            2.0 |      77.5 |        0.09 |
| Scale 10                     |     1.39 |          141 |            9.6 |           14.8 |            0.2 |      71.0 |        0.09 |
| Scale 10, schema v1 writers  |     3.70 |          180 |           19.9 |           52.6 |            1.5 |     190.3 |        0.10 |
| Scale 100                    |    38.75 |         1390 |           26.7 |          119.3 |            0.2 |     152.9 |        0.15 |
| Scale 100, schema v1 writers |    66.35 |         1512 |           41.3 |          118.4 |            6.4 |    1728.0 |        0.19 |

## PostgreSQL schema v1 writes

| Run       | Before (ops/s) | Before p99 (ms) | During copy (ops/s) | During copy p50 (ms) | During copy p99 (ms) |
| --------- | -------------: | --------------: | ------------------: | -------------------: | -------------------: |
| Scale 1   |           4277 |             3.9 |                3365 |                  2.4 |                  7.0 |
| Scale 10  |           4282 |             3.7 |                3250 |                  2.6 |                  5.6 |
| Scale 100 |           4055 |             4.4 |                1847 |                  3.8 |                 15.6 |

## MySQL and MariaDB phases (s)

| Run                                   | Before fence | After fence |
| ------------------------------------- | -----------: | ----------: |
| MySQL, scale 1                        |         0.09 |        0.11 |
| MySQL, scale 1, schema v1 writers     |         0.26 |        0.25 |
| MySQL, scale 10                       |         0.35 |        0.92 |
| MySQL, scale 10, schema v1 writers    |         1.14 |        1.08 |
| MySQL, scale 100                      |         2.63 |        9.82 |
| MySQL, scale 100, schema v1 writers   |        10.57 |       11.09 |
| MariaDB, scale 1                      |         0.06 |        0.07 |
| MariaDB, scale 1, schema v1 writers   |         0.12 |        0.14 |
| MariaDB, scale 10                     |         0.25 |        0.58 |
| MariaDB, scale 10, schema v1 writers  |         0.36 |        0.74 |
| MariaDB, scale 100                    |         2.42 |        8.70 |
| MariaDB, scale 100, schema v1 writers |         4.11 |        9.22 |

## MySQL and MariaDB schema v1 writes

| Run                | Before (ops/s) | Before p99 (ms) | Until fence (ops/s) | Until fence p99 (ms) |
| ------------------ | -------------: | --------------: | ------------------: | -------------------: |
| MySQL, scale 1     |           1960 |             8.8 |                1480 |                 12.6 |
| MySQL, scale 10    |           1873 |            19.0 |                1502 |                 16.1 |
| MySQL, scale 100   |           1809 |            18.7 |                1091 |                 36.0 |
| MariaDB, scale 1   |           2117 |             6.3 |                1295 |                 12.9 |
| MariaDB, scale 10  |           2196 |             6.4 |                1667 |                 14.3 |
| MariaDB, scale 100 |           2139 |             6.6 |                1202 |                 55.9 |

## Redis phases (s)

| Run       | Blocking flags | consecutiveFailures rewrite |
| --------- | -------------: | --------------------------: |
| Scale 1   |           0.04 |                        0.17 |
| Scale 10  |           0.21 |                        1.56 |
| Scale 100 |           1.94 |                       17.63 |

## Environment

| Setting    |                                  Value |
| ---------- | -------------------------------------: |
| Machine    |          Apple M5 Pro, 15 cores, 48 GB |
| Power mode |                                 Normal |
| OS         |                           macOS 26.7.3 |
| Runtime    |                       Node.js v24.22.3 |
| Containers | Docker Desktop 4.100.1 (247138) 29.9.3 |

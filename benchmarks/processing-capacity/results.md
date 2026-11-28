# Processing capacity

Last run 2026-11-28 · commit 15cc7d33 · load average 2.63 · all adapters

## Creation (chains/s): State adapter (noop notify)

| Adapter                  | Single | Batched (100) |
| ------------------------ | -----: | ------------: |
| In-process               | 411156 |        698629 |
| In-process (async)       | 339243 |        686501 |
| SQLite (better-sqlite3)  |  59496 |        160617 |
| SQLite (node:sqlite)     |  60272 |        136168 |
| PostgreSQL (postgres-js) |   1898 |         65168 |
| PostgreSQL (pg)          |   1862 |         53813 |
| MySQL (mysql2)           |    862 |         21565 |
| MariaDB (mysql2)         |    882 |         25664 |
| Redis (redis)            |   6636 |         36663 |
| Redis (ioredis)          |   6670 |         38363 |

## Creation (chains/s): Notify adapter (in-process state)

| Adapter                  | Single | Batched (100) |
| ------------------------ | -----: | ------------: |
| In-process               | 406430 |        644655 |
| In-process (async)       | 265619 |        647558 |
| Redis (redis)            |   8063 |        340413 |
| Redis (ioredis)          |   8209 |        347589 |
| PostgreSQL (pg)          |   7490 |        308816 |
| PostgreSQL (postgres-js) |   8513 |        346386 |
| NATS                     |   8074 |        346010 |
| IPC                      | 367986 |        651207 |

## Completion, no-op handler (jobs/s): State adapter (noop notify)

| Adapter                  | 1 slot | 4 slots | 16 slots |
| ------------------------ | -----: | ------: | -------: |
| In-process               | 167742 |  167685 |   172695 |
| In-process (async)       | 133975 |  129002 |   142602 |
| SQLite (better-sqlite3)  |  18303 |   22752 |    24753 |
| SQLite (node:sqlite)     |  16743 |   20349 |    21883 |
| PostgreSQL (postgres-js) |    892 |    2874 |     5357 |
| PostgreSQL (pg)          |    915 |    2958 |     5371 |
| MySQL (mysql2)           |    371 |    1031 |     2614 |
| MariaDB (mysql2)         |    368 |     974 |     2445 |
| Redis (redis)            |   1968 |    6091 |    10303 |
| Redis (ioredis)          |   2245 |    5444 |    13067 |

## Completion, no-op handler (jobs/s): Notify adapter (in-process state)

| Adapter                  | 1 slot | 4 slots | 16 slots |
| ------------------------ | -----: | ------: | -------: |
| In-process               | 139815 |  153845 |   174877 |
| In-process (async)       | 129229 |  104924 |   115404 |
| Redis (redis)            |   2767 |    9709 |    27810 |
| Redis (ioredis)          |   2849 |   15105 |    51961 |
| PostgreSQL (pg)          |   2578 |   17721 |    21825 |
| PostgreSQL (postgres-js) |   2753 |   18309 |    21291 |
| NATS                     |   6723 |   19320 |    46366 |
| IPC                      | 127974 |  147637 |   149440 |

## Completion, batched no-op handler (100 per batch, jobs/s): State adapter (noop notify)

| Adapter                  | 1 slot | 4 slots | 16 slots |
| ------------------------ | -----: | ------: | -------: |
| In-process               | 374344 |  334391 |   317022 |
| In-process (async)       | 320410 |  317901 |   302405 |
| SQLite (better-sqlite3)  |  61848 |   61149 |    62990 |
| SQLite (node:sqlite)     |  48754 |   48465 |    48514 |
| PostgreSQL (postgres-js) |  14233 |   47446 |    59634 |
| PostgreSQL (pg)          |  13473 |   46248 |    52902 |
| MySQL (mysql2)           |   9653 |   24192 |    30457 |
| MariaDB (mysql2)         |   9531 |   19766 |    30847 |
| Redis (redis)            |  18242 |   31047 |    29218 |
| Redis (ioredis)          |  17801 |   37108 |    35648 |

## Completion, batched no-op handler (100 per batch, jobs/s): Notify adapter (in-process state)

| Adapter                  | 1 slot | 4 slots | 16 slots |
| ------------------------ | -----: | ------: | -------: |
| In-process               | 313935 |  310796 |   286559 |
| In-process (async)       | 293484 |  285943 |   269997 |
| Redis (redis)            | 118448 |  185024 |   270123 |
| Redis (ioredis)          | 133311 |  266637 |   272976 |
| PostgreSQL (pg)          | 112247 |  239088 |   223466 |
| PostgreSQL (postgres-js) | 118315 |  235646 |   260915 |
| NATS                     | 188978 |  268149 |   261470 |
| IPC                      | 273770 |  272271 |   262043 |

## Chains with continuations and blockers (4 slots, jobs/s): State adapter (noop notify)

| Adapter                  | 4-job chains | Fan-in of 4 |
| ------------------------ | -----------: | ----------: |
| In-process               |       142417 |      133597 |
| In-process (async)       |       112021 |      110079 |
| SQLite (better-sqlite3)  |        21864 |       12305 |
| SQLite (node:sqlite)     |        18468 |       11235 |
| PostgreSQL (postgres-js) |         2773 |        1630 |
| PostgreSQL (pg)          |         2854 |        1603 |
| MySQL (mysql2)           |          898 |         766 |
| MariaDB (mysql2)         |          815 |         751 |
| Redis (redis)            |         5526 |        2125 |
| Redis (ioredis)          |         5480 |        2203 |

## Chains with continuations and blockers (4 slots, jobs/s): Notify adapter (in-process state)

| Adapter                  | 4-job chains | Fan-in of 4 |
| ------------------------ | -----------: | ----------: |
| In-process               |       137971 |      143999 |
| In-process (async)       |        95579 |       87853 |
| Redis (redis)            |         9220 |        9380 |
| Redis (ioredis)          |        15794 |       15781 |
| PostgreSQL (pg)          |        17076 |       14715 |
| PostgreSQL (postgres-js) |        17992 |       15754 |
| NATS                     |        18493 |       18977 |
| IPC                      |       121173 |      142000 |

## Deletion of completed chains (chains/s): State adapter (noop notify)

| Adapter                  | Single | Batched (100) |
| ------------------------ | -----: | ------------: |
| In-process               | 444428 |        942088 |
| In-process (async)       | 363139 |        960162 |
| SQLite (better-sqlite3)  |  38232 |        141237 |
| SQLite (node:sqlite)     |  29580 |         85240 |
| PostgreSQL (postgres-js) |    395 |          8515 |
| PostgreSQL (pg)          |    414 |          8491 |
| MySQL (mysql2)           |    449 |         11188 |
| MariaDB (mysql2)         |    470 |         13380 |
| Redis (redis)            |   1572 |         22707 |
| Redis (ioredis)          |   1573 |         20651 |

## Deletion of completed chains (chains/s): Notify adapter (in-process state)

| Adapter                  | Single | Batched (100) |
| ------------------------ | -----: | ------------: |
| In-process               | 409853 |        884745 |
| In-process (async)       | 397985 |       1250272 |
| Redis (redis)            | 385479 |       1197166 |
| Redis (ioredis)          | 395707 |       1326916 |
| PostgreSQL (pg)          | 398140 |       1406614 |
| PostgreSQL (postgres-js) | 385006 |       1224804 |
| NATS                     | 403692 |       1493794 |
| IPC                      | 504655 |       1087028 |

## Environment

| Setting    |                                  Value |
| ---------- | -------------------------------------: |
| Machine    |          Apple M5 Pro, 15 cores, 48 GB |
| Power mode |                                 Normal |
| OS         |                           macOS 26.7.3 |
| Runtime    |                       Node.js v24.22.3 |
| Containers | Docker Desktop 4.100.1 (247138) 29.9.3 |

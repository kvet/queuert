# Processing capacity

Last run 2026-12-17 · commit 180f7039 · load average 2.48 · all adapters

## Creation (chains/s): State adapter (noop notify)

| Adapter                  | Single | Batched (100) |
| ------------------------ | -----: | ------------: |
| In-process               | 385556 |        586254 |
| In-process (async)       | 292167 |        600603 |
| SQLite (better-sqlite3)  |  48355 |        126097 |
| SQLite (node:sqlite)     |  46745 |        101781 |
| PostgreSQL (postgres-js) |   1776 |         62848 |
| PostgreSQL (pg)          |   2174 |         49289 |

## Creation (chains/s): Notify adapter (in-process state)

| Adapter                  | Single | Batched (100) |
| ------------------------ | -----: | ------------: |
| In-process               | 367285 |        614256 |
| In-process (async)       | 269889 |        585909 |
| Redis (redis)            |   9112 |        358925 |
| Redis (ioredis)          |   9635 |        347723 |
| PostgreSQL (pg)          |   8104 |        330259 |
| PostgreSQL (postgres-js) |   9032 |        340020 |
| IPC                      | 340076 |        602476 |

## Completion, no-op handler (jobs/s): State adapter (noop notify)

| Adapter                  | 1 slot | 4 slots | 16 slots |
| ------------------------ | -----: | ------: | -------: |
| In-process               | 131281 |  139125 |   150096 |
| In-process (async)       | 124775 |  114966 |   134091 |
| SQLite (better-sqlite3)  |  16801 |   21386 |    23307 |
| SQLite (node:sqlite)     |  14272 |   17832 |    20176 |
| PostgreSQL (postgres-js) |    779 |    2747 |     4831 |
| PostgreSQL (pg)          |    769 |    2452 |     4903 |

## Completion, no-op handler (jobs/s): Notify adapter (in-process state)

| Adapter                  | 1 slot | 4 slots | 16 slots |
| ------------------------ | -----: | ------: | -------: |
| In-process               | 145205 |  165029 |   166839 |
| In-process (async)       | 118225 |  118284 |   132676 |
| Redis (redis)            |   3131 |   11059 |    30420 |
| Redis (ioredis)          |   3210 |   20245 |    53654 |
| PostgreSQL (pg)          |   2909 |   19502 |    27338 |
| PostgreSQL (postgres-js) |   3028 |   20907 |    28211 |
| IPC                      | 118890 |  138972 |   137335 |

## Completion, batched no-op handler (100 per batch, jobs/s): State adapter (noop notify)

| Adapter                  | 1 slot | 4 slots | 16 slots |
| ------------------------ | -----: | ------: | -------: |
| In-process               | 287548 |  280976 |   280354 |
| In-process (async)       | 304144 |  305173 |   272500 |
| SQLite (better-sqlite3)  |  59921 |   59025 |    58717 |
| SQLite (node:sqlite)     |  44533 |   44205 |    44086 |
| PostgreSQL (postgres-js) |  12507 |   18527 |    21684 |
| PostgreSQL (pg)          |  11452 |   36759 |    21057 |

## Completion, batched no-op handler (100 per batch, jobs/s): Notify adapter (in-process state)

| Adapter                  | 1 slot | 4 slots | 16 slots |
| ------------------------ | -----: | ------: | -------: |
| In-process               | 304545 |  249337 |   263630 |
| In-process (async)       | 314606 |  312511 |   282528 |
| Redis (redis)            | 120882 |  188156 |   261377 |
| Redis (ioredis)          | 128880 |  272532 |   267307 |
| PostgreSQL (pg)          | 120362 |  263001 |   224644 |
| PostgreSQL (postgres-js) | 118333 |  229863 |   218047 |
| IPC                      | 263385 |  267168 |   241959 |

## Chains with continuations and blockers (4 slots, jobs/s): State adapter (noop notify)

| Adapter                  | 4-job chains | Fan-in of 4 |
| ------------------------ | -----------: | ----------: |
| In-process               |       122923 |      119993 |
| In-process (async)       |       101680 |       91599 |
| SQLite (better-sqlite3)  |        18116 |       15673 |
| SQLite (node:sqlite)     |        14752 |       13004 |
| PostgreSQL (postgres-js) |         2402 |        1719 |
| PostgreSQL (pg)          |         2491 |        1582 |

## Chains with continuations and blockers (4 slots, jobs/s): Notify adapter (in-process state)

| Adapter                  | 4-job chains | Fan-in of 4 |
| ------------------------ | -----------: | ----------: |
| In-process               |       129920 |      139459 |
| In-process (async)       |        97797 |       77043 |
| Redis (redis)            |        10458 |       10654 |
| Redis (ioredis)          |        21183 |       21330 |
| PostgreSQL (pg)          |        19237 |       17240 |
| PostgreSQL (postgres-js) |        20659 |       18523 |
| IPC                      |       112044 |      122076 |

## Deletion of completed chains (chains/s): State adapter (noop notify)

| Adapter                  | Single | Batched (100) |
| ------------------------ | -----: | ------------: |
| In-process               | 524177 |        915945 |
| In-process (async)       | 399040 |       1118446 |
| SQLite (better-sqlite3)  |  42307 |        161888 |
| SQLite (node:sqlite)     |  37472 |        116834 |
| PostgreSQL (postgres-js) |    998 |         19678 |
| PostgreSQL (pg)          |    955 |         46381 |

## Deletion of completed chains (chains/s): Notify adapter (in-process state)

| Adapter                  | Single | Batched (100) |
| ------------------------ | -----: | ------------: |
| In-process               | 582003 |       1442433 |
| In-process (async)       | 384587 |       1280099 |
| Redis (redis)            | 413823 |       1289013 |
| Redis (ioredis)          | 412504 |       1427013 |
| PostgreSQL (pg)          | 413763 |       1475239 |
| PostgreSQL (postgres-js) | 406715 |       1295027 |
| IPC                      | 513541 |       1172045 |

## Environment

| Setting    |                                   Value |
| ---------- | --------------------------------------: |
| Machine    |           Apple M5 Pro, 15 cores, 48 GB |
| Power mode |                              High power |
| OS         |                              macOS 27.3 |
| Runtime    |                        Node.js v24.22.1 |
| Containers | Docker Desktop 4.103.0 (249122) 29.10.2 |

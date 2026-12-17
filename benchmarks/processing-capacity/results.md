# Processing capacity

Last run 2026-12-16 · commit c7faa5f8 · load average 3.84 · all adapters

## Creation (chains/s): State adapter (noop notify)

| Adapter                  | Single | Batched (100) |
| ------------------------ | -----: | ------------: |
| In-process               | 356294 |        586189 |
| In-process (async)       | 283872 |        578839 |
| SQLite (better-sqlite3)  |  49822 |        126824 |
| SQLite (node:sqlite)     |  47798 |        106145 |
| PostgreSQL (postgres-js) |   2072 |         62105 |
| PostgreSQL (pg)          |   2045 |         45214 |

## Creation (chains/s): Notify adapter (in-process state)

| Adapter                  | Single | Batched (100) |
| ------------------------ | -----: | ------------: |
| In-process               | 335786 |        579213 |
| In-process (async)       | 261054 |        530287 |
| Redis (redis)            |   8755 |        344640 |
| Redis (ioredis)          |   8983 |        340671 |
| PostgreSQL (pg)          |   7694 |        301979 |
| PostgreSQL (postgres-js) |   8699 |        320405 |
| IPC                      | 340221 |        580680 |

## Completion, no-op handler (jobs/s): State adapter (noop notify)

| Adapter                  | 1 slot | 4 slots | 16 slots |
| ------------------------ | -----: | ------: | -------: |
| In-process               | 133328 |  156114 |   160692 |
| In-process (async)       | 124286 |  114602 |   151856 |
| SQLite (better-sqlite3)  |  16882 |   21735 |    23822 |
| SQLite (node:sqlite)     |  15111 |   19287 |    21180 |
| PostgreSQL (postgres-js) |    829 |    2841 |     4820 |
| PostgreSQL (pg)          |    833 |    2394 |     4626 |

## Completion, no-op handler (jobs/s): Notify adapter (in-process state)

| Adapter                  | 1 slot | 4 slots | 16 slots |
| ------------------------ | -----: | ------: | -------: |
| In-process               | 140470 |  161651 |   163202 |
| In-process (async)       | 109027 |  105934 |   122142 |
| Redis (redis)            |   2811 |   10366 |    29860 |
| Redis (ioredis)          |   3031 |   19098 |    50677 |
| PostgreSQL (pg)          |   2727 |   18637 |    26833 |
| PostgreSQL (postgres-js) |   2644 |   19419 |    26772 |
| IPC                      | 114440 |  135269 |   136108 |

## Completion, batched no-op handler (100 per batch, jobs/s): State adapter (noop notify)

| Adapter                  | 1 slot | 4 slots | 16 slots |
| ------------------------ | -----: | ------: | -------: |
| In-process               | 311988 |  314217 |   297481 |
| In-process (async)       | 297303 |  303782 |   278152 |
| SQLite (better-sqlite3)  |  61279 |   60528 |    60247 |
| SQLite (node:sqlite)     |  45497 |   45127 |    46215 |
| PostgreSQL (postgres-js) |  12667 |   38690 |    54652 |
| PostgreSQL (pg)          |  12671 |   40373 |    50602 |

## Completion, batched no-op handler (100 per batch, jobs/s): Notify adapter (in-process state)

| Adapter                  | 1 slot | 4 slots | 16 slots |
| ------------------------ | -----: | ------: | -------: |
| In-process               | 296649 |  290377 |   308738 |
| In-process (async)       | 282820 |  296784 |   256968 |
| Redis (redis)            | 117347 |  189383 |   258427 |
| Redis (ioredis)          | 125513 |  282451 |   270707 |
| PostgreSQL (pg)          | 103980 |  259975 |   235190 |
| PostgreSQL (postgres-js) | 103193 |  181018 |   210282 |
| IPC                      | 259767 |  254123 |   246428 |

## Chains with continuations and blockers (4 slots, jobs/s): State adapter (noop notify)

| Adapter                  | 4-job chains | Fan-in of 4 |
| ------------------------ | -----------: | ----------: |
| In-process               |       128258 |      109579 |
| In-process (async)       |       104814 |       96814 |
| SQLite (better-sqlite3)  |        18230 |       15898 |
| SQLite (node:sqlite)     |        15644 |       13572 |
| PostgreSQL (postgres-js) |         2472 |        1741 |
| PostgreSQL (pg)          |         2235 |        1659 |

## Chains with continuations and blockers (4 slots, jobs/s): Notify adapter (in-process state)

| Adapter                  | 4-job chains | Fan-in of 4 |
| ------------------------ | -----------: | ----------: |
| In-process               |       128994 |      120929 |
| In-process (async)       |        93399 |       87474 |
| Redis (redis)            |        10000 |       10175 |
| Redis (ioredis)          |        20053 |       20146 |
| PostgreSQL (pg)          |        17720 |       16219 |
| PostgreSQL (postgres-js) |        18677 |       16565 |
| IPC                      |       110901 |      107686 |

## Deletion of completed chains (chains/s): State adapter (noop notify)

| Adapter                  | Single | Batched (100) |
| ------------------------ | -----: | ------------: |
| In-process               | 509872 |       1044681 |
| In-process (async)       | 404534 |       1190587 |
| SQLite (better-sqlite3)  |  44378 |        166826 |
| SQLite (node:sqlite)     |  39898 |        123063 |
| PostgreSQL (postgres-js) |    961 |         36437 |
| PostgreSQL (pg)          |    934 |         36903 |

## Deletion of completed chains (chains/s): Notify adapter (in-process state)

| Adapter                  | Single | Batched (100) |
| ------------------------ | -----: | ------------: |
| In-process               | 569518 |       1434097 |
| In-process (async)       | 368253 |       1324968 |
| Redis (redis)            | 405938 |       1283591 |
| Redis (ioredis)          | 413964 |       1429158 |
| PostgreSQL (pg)          | 395702 |       1433561 |
| PostgreSQL (postgres-js) | 416871 |       1381700 |
| IPC                      | 469491 |       1280266 |

## Environment

| Setting    |                                   Value |
| ---------- | --------------------------------------: |
| Machine    |           Apple M5 Pro, 15 cores, 48 GB |
| Power mode |                              High power |
| OS         |                              macOS 27.3 |
| Runtime    |                        Node.js v24.22.1 |
| Containers | Docker Desktop 4.103.0 (249122) 29.10.2 |

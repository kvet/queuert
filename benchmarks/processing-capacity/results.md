# Processing capacity

Last run 2026-12-11 · commit 11d4aa48 · load average 3.93 · all adapters

## Creation (chains/s): State adapter (noop notify)

| Adapter                  | Single | Batched (100) |
| ------------------------ | -----: | ------------: |
| In-process               | 376941 |        620776 |
| In-process (async)       | 308191 |        600676 |
| SQLite (better-sqlite3)  |  49917 |        127594 |
| SQLite (node:sqlite)     |  46164 |        101257 |
| PostgreSQL (postgres-js) |   1942 |         58731 |
| PostgreSQL (pg)          |   1921 |         53984 |

## Creation (chains/s): Notify adapter (in-process state)

| Adapter                  | Single | Batched (100) |
| ------------------------ | -----: | ------------: |
| In-process               | 370217 |        597728 |
| In-process (async)       | 273147 |        598445 |
| Redis (redis)            |   8732 |        350541 |
| Redis (ioredis)          |   9239 |        340714 |
| PostgreSQL (pg)          |   7810 |        323768 |
| PostgreSQL (postgres-js) |   8790 |        332900 |
| IPC                      | 349813 |        595768 |

## Completion, no-op handler (jobs/s): State adapter (noop notify)

| Adapter                  | 1 slot | 4 slots | 16 slots |
| ------------------------ | -----: | ------: | -------: |
| In-process               | 133030 |  155668 |   140628 |
| In-process (async)       | 125733 |  116398 |   127777 |
| SQLite (better-sqlite3)  |  17054 |   21568 |    23645 |
| SQLite (node:sqlite)     |  14263 |   18632 |    19698 |
| PostgreSQL (postgres-js) |    849 |    2825 |     5135 |
| PostgreSQL (pg)          |    850 |    2829 |     5188 |

## Completion, no-op handler (jobs/s): Notify adapter (in-process state)

| Adapter                  | 1 slot | 4 slots | 16 slots |
| ------------------------ | -----: | ------: | -------: |
| In-process               | 133516 |  148845 |   152090 |
| In-process (async)       | 123616 |  121218 |   134739 |
| Redis (redis)            |   2963 |   10612 |    29744 |
| Redis (ioredis)          |   3086 |   16032 |    52171 |
| PostgreSQL (pg)          |   2781 |   18564 |    22321 |
| PostgreSQL (postgres-js) |   2904 |   19125 |    22434 |
| IPC                      | 120905 |  140810 |   137163 |

## Completion, batched no-op handler (100 per batch, jobs/s): State adapter (noop notify)

| Adapter                  | 1 slot | 4 slots | 16 slots |
| ------------------------ | -----: | ------: | -------: |
| In-process               | 306915 |  302763 |   273028 |
| In-process (async)       | 309176 |  296215 |   272121 |
| SQLite (better-sqlite3)  |  61093 |   59752 |    55572 |
| SQLite (node:sqlite)     |  43527 |   44824 |    45261 |
| PostgreSQL (postgres-js) |  12840 |   42016 |    55214 |
| PostgreSQL (pg)          |  12119 |   41377 |    48884 |

## Completion, batched no-op handler (100 per batch, jobs/s): Notify adapter (in-process state)

| Adapter                  | 1 slot | 4 slots | 16 slots |
| ------------------------ | -----: | ------: | -------: |
| In-process               | 332859 |  288280 |   309489 |
| In-process (async)       | 322551 |  283209 |   296267 |
| Redis (redis)            | 121682 |  193571 |   252191 |
| Redis (ioredis)          | 128781 |  281297 |   243933 |
| PostgreSQL (pg)          | 121442 |  269660 |   221341 |
| PostgreSQL (postgres-js) | 126692 |  230078 |   232785 |
| IPC                      | 271710 |  267014 |   244468 |

## Chains with continuations and blockers (4 slots, jobs/s): State adapter (noop notify)

| Adapter                  | 4-job chains | Fan-in of 4 |
| ------------------------ | -----------: | ----------: |
| In-process               |       122953 |      127335 |
| In-process (async)       |       102250 |       90710 |
| SQLite (better-sqlite3)  |        18479 |       15484 |
| SQLite (node:sqlite)     |        14829 |       12826 |
| PostgreSQL (postgres-js) |         2524 |        1837 |
| PostgreSQL (pg)          |         2489 |        1865 |

## Chains with continuations and blockers (4 slots, jobs/s): Notify adapter (in-process state)

| Adapter                  | 4-job chains | Fan-in of 4 |
| ------------------------ | -----------: | ----------: |
| In-process               |       127376 |      134555 |
| In-process (async)       |       101811 |       90470 |
| Redis (redis)            |        10062 |       10074 |
| Redis (ioredis)          |        17808 |       16996 |
| PostgreSQL (pg)          |        17375 |       15715 |
| PostgreSQL (postgres-js) |        18871 |       16489 |
| IPC                      |       114991 |      114052 |

## Deletion of completed chains (chains/s): State adapter (noop notify)

| Adapter                  | Single | Batched (100) |
| ------------------------ | -----: | ------------: |
| In-process               | 491620 |       1115477 |
| In-process (async)       | 392816 |        800600 |
| SQLite (better-sqlite3)  |  43344 |        168635 |
| SQLite (node:sqlite)     |  37642 |        121629 |
| PostgreSQL (postgres-js) |    983 |         37185 |
| PostgreSQL (pg)          |    998 |         37167 |

## Deletion of completed chains (chains/s): Notify adapter (in-process state)

| Adapter                  | Single | Batched (100) |
| ------------------------ | -----: | ------------: |
| In-process               | 555676 |       1420610 |
| In-process (async)       | 419154 |       1405872 |
| Redis (redis)            | 428724 |       1327492 |
| Redis (ioredis)          | 417423 |       1488504 |
| PostgreSQL (pg)          | 419945 |       1364065 |
| PostgreSQL (postgres-js) | 410467 |       1354302 |
| IPC                      | 523336 |       1314816 |

## Environment

| Setting    |                                   Value |
| ---------- | --------------------------------------: |
| Machine    |           Apple M5 Pro, 15 cores, 48 GB |
| Power mode |                              High power |
| OS         |                            macOS 26.7.3 |
| Runtime    |                        Node.js v24.22.1 |
| Containers | Docker Desktop 4.102.0 (247973) 29.10.1 |

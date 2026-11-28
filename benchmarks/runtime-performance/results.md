# Runtime performance

Last run 2026-11-28 · commit 15cc7d33 · load average 5.00 · all measurements

## Memory (KB)

| Measurement            | Setup | In-flight peak | Live JS retained | JIT code retained |
| ---------------------- | ----: | -------------: | ---------------: | ----------------: |
| state-postgres         |    65 |            165 |               15 |               110 |
| state-in-process       |   105 |            275 |               10 |               145 |
| state-in-process-async |   105 |            285 |               10 |               145 |
| state-sqlite           |    95 |            160 |               10 |               110 |
| state-mysql            |    70 |            210 |               20 |               120 |
| state-mariadb          |    70 |            195 |               25 |                95 |
| state-redis            |   110 |            255 |               20 |               175 |
| notify-redis           |    65 |            300 |               20 |               140 |
| notify-postgres        |    80 |            365 |               20 |               195 |
| notify-nats            |    75 |            275 |               15 |               115 |
| notify-ipc             |   100 |            240 |               10 |               105 |
| otel                   |    90 |            285 |               10 |               140 |
| dashboard              |   110 |            285 |               10 |               150 |

## CPU per job (µs)

| Measurement            | Queuert core | Adapter | Dependencies | Runtime |
| ---------------------- | -----------: | ------: | -----------: | ------: |
| state-postgres         |           70 |      26 |           86 |      93 |
| state-in-process       |           25 |       9 |            0 |       6 |
| state-in-process-async |           31 |       9 |            0 |      10 |
| state-sqlite           |           28 |      12 |            8 |      64 |
| state-mysql            |           68 |      74 |          162 |     196 |
| state-mariadb          |           63 |      68 |          146 |     210 |
| state-redis            |           61 |      97 |           21 |      76 |
| notify-redis           |           65 |      23 |           19 |      76 |
| notify-postgres        |           60 |      17 |           24 |      58 |
| notify-nats            |           52 |      17 |           11 |      42 |
| notify-ipc             |           31 |      12 |            0 |       8 |
| otel                   |           34 |      12 |            7 |      13 |
| dashboard              |           29 |      10 |            0 |      11 |

## Allocated per job (KB)

| Measurement            | Allocated |
| ---------------------- | --------: |
| state-postgres         |     155.8 |
| state-in-process       |      50.6 |
| state-in-process-async |      72.1 |
| state-sqlite           |      64.6 |
| state-mysql            |     263.7 |
| state-mariadb          |     264.1 |
| state-redis            |     234.0 |
| notify-redis           |     102.6 |
| notify-postgres        |      96.7 |
| notify-nats            |      91.8 |
| notify-ipc             |      53.0 |
| otel                   |      86.5 |
| dashboard              |      72.8 |

## Schema library CPU per job (µs)

| Registry        | Schema library |
| --------------- | -------------: |
| defineJobTypes  |            0.0 |
| Zod             |            0.1 |
| Valibot         |            6.0 |
| TypeBox         |            0.0 |
| ArkType         |            0.3 |
| Zod codec       |            3.0 |
| superjson codec |           29.3 |

## Allocated per job by registry (KB)

| Registry        | Allocated |
| --------------- | --------: |
| defineJobTypes  |      72.1 |
| Zod             |      74.6 |
| Valibot         |      80.3 |
| TypeBox         |      73.6 |
| ArkType         |      73.8 |
| Zod codec       |      78.2 |
| superjson codec |     106.7 |

## Environment

| Setting    |                                  Value |
| ---------- | -------------------------------------: |
| Machine    |          Apple M5 Pro, 15 cores, 48 GB |
| Power mode |                                 Normal |
| OS         |                           macOS 26.7.3 |
| Runtime    |                       Node.js v24.22.3 |
| Containers | Docker Desktop 4.100.1 (247138) 29.9.3 |

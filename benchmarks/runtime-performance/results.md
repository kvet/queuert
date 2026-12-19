# Runtime performance

Last run 2026-12-17 · commit 915053c4 · load average 2.62 · all measurements

## Memory (KB)

| Measurement            | Setup | In-flight peak | Live JS retained | JIT code retained |
| ---------------------- | ----: | -------------: | ---------------: | ----------------: |
| state-postgres         |    75 |            195 |               15 |               115 |
| state-in-process       |   105 |            290 |               10 |               150 |
| state-in-process-async |   110 |            305 |               10 |               160 |
| state-sqlite           |   110 |            175 |               10 |               115 |
| notify-redis           |    70 |            305 |               20 |               140 |
| notify-postgres        |    85 |            410 |               25 |               220 |
| notify-ipc             |   105 |            255 |               10 |               115 |
| otel                   |    95 |            305 |               15 |               155 |
| dashboard              |   115 |            305 |               10 |               160 |

## CPU per job (µs)

| Measurement            | Queuert core | Adapter | Dependencies | Runtime |
| ---------------------- | -----------: | ------: | -----------: | ------: |
| state-postgres         |           71 |      33 |           90 |      96 |
| state-in-process       |           29 |       9 |            0 |       8 |
| state-in-process-async |           31 |      12 |            0 |      10 |
| state-sqlite           |           30 |      13 |            8 |      71 |
| notify-redis           |           58 |      17 |           18 |      59 |
| notify-postgres        |           65 |      21 |           25 |      53 |
| notify-ipc             |           33 |      12 |            0 |       9 |
| otel                   |           34 |      12 |            7 |      11 |
| dashboard              |           28 |      11 |            0 |      11 |

## Allocated per job (KB)

| Measurement            | Allocated |
| ---------------------- | --------: |
| state-postgres         |     173.6 |
| state-in-process       |      54.8 |
| state-in-process-async |      75.1 |
| state-sqlite           |      70.7 |
| notify-redis           |     104.1 |
| notify-postgres        |     100.4 |
| notify-ipc             |      56.5 |
| otel                   |      91.1 |
| dashboard              |      76.5 |

## Schema library CPU per job (µs)

| Registry        | Schema library |
| --------------- | -------------: |
| defineJobTypes  |            0.0 |
| Zod             |            0.5 |
| Valibot         |            2.2 |
| TypeBox         |            0.1 |
| ArkType         |            1.0 |
| Zod codec       |            3.2 |
| superjson codec |           10.4 |

## Allocated per job by registry (KB)

| Registry        | Allocated |
| --------------- | --------: |
| defineJobTypes  |      75.7 |
| Zod             |      76.4 |
| Valibot         |      78.2 |
| TypeBox         |      76.2 |
| ArkType         |      77.3 |
| Zod codec       |      80.9 |
| superjson codec |      83.8 |

## Environment

| Setting    |                                   Value |
| ---------- | --------------------------------------: |
| Machine    |           Apple M5 Pro, 15 cores, 48 GB |
| Power mode |                              High power |
| OS         |                              macOS 27.3 |
| Runtime    |                        Node.js v24.22.1 |
| Containers | Docker Desktop 4.103.0 (249122) 29.10.2 |

# Runtime performance

Last run 2026-12-09 · commit 11d4aa48 · load average 3.30 · all measurements

## Memory (KB)

| Measurement            | Setup | In-flight peak | Live JS retained | JIT code retained |
| ---------------------- | ----: | -------------: | ---------------: | ----------------: |
| state-postgres         |    75 |            195 |               15 |               125 |
| state-in-process       |   105 |            290 |               10 |               155 |
| state-in-process-async |   110 |            305 |               10 |               160 |
| state-sqlite           |   105 |            175 |               10 |               120 |
| notify-redis           |    70 |            300 |               20 |               140 |
| notify-postgres        |    85 |            405 |               25 |               220 |
| notify-ipc             |   105 |            255 |               10 |               115 |
| otel                   |   105 |            320 |               15 |               155 |
| dashboard              |   115 |            310 |               10 |               160 |

## CPU per job (µs)

| Measurement            | Queuert core | Adapter | Dependencies | Runtime |
| ---------------------- | -----------: | ------: | -----------: | ------: |
| state-postgres         |           75 |      37 |          101 |     107 |
| state-in-process       |           25 |       8 |            0 |       8 |
| state-in-process-async |           29 |      12 |            0 |      12 |
| state-sqlite           |           32 |      13 |            8 |      70 |
| notify-redis           |           65 |      25 |           17 |      59 |
| notify-postgres        |           70 |      23 |           23 |      55 |
| notify-ipc             |           32 |      13 |            0 |       9 |
| otel                   |           42 |      13 |            7 |      11 |
| dashboard              |           31 |      11 |            0 |      12 |

## Allocated per job (KB)

| Measurement            | Allocated |
| ---------------------- | --------: |
| state-postgres         |     170.1 |
| state-in-process       |      52.8 |
| state-in-process-async |      73.9 |
| state-sqlite           |      69.5 |
| notify-redis           |     102.7 |
| notify-postgres        |      98.3 |
| notify-ipc             |      55.5 |
| otel                   |      88.8 |
| dashboard              |      74.3 |

## Schema library CPU per job (µs)

| Registry        | Schema library |
| --------------- | -------------: |
| defineJobTypes  |            0.0 |
| Zod             |            0.2 |
| Valibot         |            5.8 |
| TypeBox         |            0.0 |
| ArkType         |            0.1 |
| Zod codec       |            2.5 |
| superjson codec |            9.7 |

## Allocated per job by registry (KB)

| Registry        | Allocated |
| --------------- | --------: |
| defineJobTypes  |      75.1 |
| Zod             |      75.5 |
| Valibot         |      81.6 |
| TypeBox         |      75.1 |
| ArkType         |      75.7 |
| Zod codec       |      79.7 |
| superjson codec |      83.1 |

## Environment

| Setting    |                                   Value |
| ---------- | --------------------------------------: |
| Machine    |           Apple M5 Pro, 15 cores, 48 GB |
| Power mode |                              High power |
| OS         |                            macOS 26.7.3 |
| Runtime    |                        Node.js v24.22.1 |
| Containers | Docker Desktop 4.102.0 (247973) 29.10.1 |

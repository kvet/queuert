# Runtime performance

Last run 2026-12-16 · commit c7faa5f8 · load average 3.57 · all measurements

## Memory (KB)

| Measurement            | Setup | In-flight peak | Live JS retained | JIT code retained |
| ---------------------- | ----: | -------------: | ---------------: | ----------------: |
| state-postgres         |    75 |            195 |               15 |               125 |
| state-in-process       |   105 |            290 |               10 |               150 |
| state-in-process-async |   110 |            305 |               10 |               160 |
| state-sqlite           |   105 |            175 |               10 |               115 |
| notify-redis           |    70 |            300 |               20 |               140 |
| notify-postgres        |    85 |            405 |               25 |               220 |
| notify-ipc             |   105 |            255 |               10 |               115 |
| otel                   |    95 |            305 |               10 |               150 |
| dashboard              |   115 |            305 |               10 |               160 |

## CPU per job (µs)

| Measurement            | Queuert core | Adapter | Dependencies | Runtime |
| ---------------------- | -----------: | ------: | -----------: | ------: |
| state-postgres         |           74 |      33 |           94 |      96 |
| state-in-process       |           27 |       9 |            0 |       7 |
| state-in-process-async |           31 |      12 |            0 |      10 |
| state-sqlite           |           30 |      13 |            9 |      71 |
| notify-redis           |           65 |      21 |           17 |      64 |
| notify-postgres        |           67 |      23 |           25 |      54 |
| notify-ipc             |           35 |      14 |            0 |       8 |
| otel                   |           35 |      12 |            7 |      13 |
| dashboard              |           32 |      11 |            0 |      10 |

## Allocated per job (KB)

| Measurement            | Allocated |
| ---------------------- | --------: |
| state-postgres         |     170.6 |
| state-in-process       |      54.6 |
| state-in-process-async |      74.4 |
| state-sqlite           |      69.7 |
| notify-redis           |     103.4 |
| notify-postgres        |      98.9 |
| notify-ipc             |      56.0 |
| otel                   |      90.1 |
| dashboard              |      75.3 |

## Schema library CPU per job (µs)

| Registry        | Schema library |
| --------------- | -------------: |
| defineJobTypes  |            0.0 |
| Zod             |            0.5 |
| Valibot         |            2.4 |
| TypeBox         |            0.0 |
| ArkType         |            2.0 |
| Zod codec       |            3.4 |
| superjson codec |           11.1 |

## Allocated per job by registry (KB)

| Registry        | Allocated |
| --------------- | --------: |
| defineJobTypes  |      75.4 |
| Zod             |      76.9 |
| Valibot         |      77.7 |
| TypeBox         |      76.2 |
| ArkType         |      77.2 |
| Zod codec       |      81.3 |
| superjson codec |      84.5 |

## Environment

| Setting    |                                   Value |
| ---------- | --------------------------------------: |
| Machine    |           Apple M5 Pro, 15 cores, 48 GB |
| Power mode |                              High power |
| OS         |                              macOS 27.3 |
| Runtime    |                        Node.js v24.22.1 |
| Containers | Docker Desktop 4.103.0 (249122) 29.10.2 |

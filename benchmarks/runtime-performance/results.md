# Runtime performance

Last run 2026-12-07 · commit 7a3e25d1 · load average 2.38 · all measurements

## Memory (KB)

| Measurement            | Setup | In-flight peak | Live JS retained | JIT code retained |
| ---------------------- | ----: | -------------: | ---------------: | ----------------: |
| state-postgres         |    75 |            195 |               15 |               130 |
| state-in-process       |   105 |            285 |               10 |               155 |
| state-in-process-async |   110 |            305 |               10 |               160 |
| state-sqlite           |   105 |            175 |               10 |               120 |
| state-mysql            |    90 |            245 |               25 |               135 |
| state-mariadb          |    90 |            250 |               20 |               135 |
| state-redis            |    85 |            255 |               20 |               200 |
| notify-redis           |    70 |            290 |               15 |               135 |
| notify-postgres        |    85 |            400 |               25 |               230 |
| notify-nats            |    80 |            290 |               20 |               130 |
| notify-ipc             |   105 |            250 |               10 |               115 |
| otel                   |    95 |            305 |               10 |               155 |
| dashboard              |   110 |            305 |               10 |               160 |

## CPU per job (µs)

| Measurement            | Queuert core | Adapter | Dependencies | Runtime |
| ---------------------- | -----------: | ------: | -----------: | ------: |
| state-postgres         |           99 |      42 |          122 |     128 |
| state-in-process       |           26 |       9 |            0 |       7 |
| state-in-process-async |           29 |      11 |            0 |      11 |
| state-sqlite           |           31 |      15 |            9 |      68 |
| state-mysql            |           73 |      85 |          209 |     223 |
| state-mariadb          |          112 |     119 |          260 |     267 |
| state-redis            |           68 |     101 |           23 |      77 |
| notify-redis           |           64 |      20 |           18 |      59 |
| notify-postgres        |           67 |      22 |           25 |      56 |
| notify-nats            |           53 |      14 |           12 |      41 |
| notify-ipc             |           29 |      13 |            0 |       7 |
| otel                   |           39 |      12 |            8 |      14 |
| dashboard              |           33 |      11 |            0 |      10 |

## Allocated per job (KB)

| Measurement            | Allocated |
| ---------------------- | --------: |
| state-postgres         |     168.3 |
| state-in-process       |      52.1 |
| state-in-process-async |      72.8 |
| state-sqlite           |      67.2 |
| state-mysql            |     291.0 |
| state-mariadb          |     299.5 |
| state-redis            |     222.3 |
| notify-redis           |     101.9 |
| notify-postgres        |      98.0 |
| notify-nats            |      92.7 |
| notify-ipc             |      54.1 |
| otel                   |      88.3 |
| dashboard              |      73.7 |

## Schema library CPU per job (µs)

| Registry        | Schema library |
| --------------- | -------------: |
| defineJobTypes  |            0.0 |
| Zod             |            0.1 |
| Valibot         |            8.2 |
| TypeBox         |            0.2 |
| ArkType         |            0.3 |
| Zod codec       |            3.5 |
| superjson codec |           11.5 |

## Allocated per job by registry (KB)

| Registry        | Allocated |
| --------------- | --------: |
| defineJobTypes  |      73.9 |
| Zod             |      75.4 |
| Valibot         |      81.9 |
| TypeBox         |      74.4 |
| ArkType         |      75.2 |
| Zod codec       |      79.4 |
| superjson codec |      81.6 |

## Environment

| Setting    |                                   Value |
| ---------- | --------------------------------------: |
| Machine    |           Apple M5 Pro, 15 cores, 48 GB |
| Power mode |                              High power |
| OS         |                            macOS 26.7.3 |
| Runtime    |                        Node.js v24.22.1 |
| Containers | Docker Desktop 4.101.0 (247714) 29.10.1 |

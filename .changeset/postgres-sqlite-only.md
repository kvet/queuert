---
"queuert": major
"@queuert/redis": major
---

Queuert focuses on PostgreSQL and SQLite as its state stores. The MySQL/MariaDB and Redis state adapters and the NATS notify adapter are removed, and `@queuert/redis` becomes a notify-only package that pairs with PostgreSQL state. Applications on MySQL, MariaDB or Redis state, or on NATS notifications, should stay on 0.19 until they move their state to PostgreSQL or SQLite and their notifications to the PostgreSQL, Redis or IPC notify adapter.

- `@queuert/mysql` and `@queuert/nats` are no longer published.
- `@queuert/redis` drops `createRedisStateAdapter`, `RedisStateAdapter`, `RedisContext`, `RedisStateProvider`, `RedisTransactionConflictError`, `MigrationResult` and `createRedisStateProviderConformanceCases`; `createRedisNotifyAdapter` and `createRedisNotifyProviderConformanceCases` are unchanged.

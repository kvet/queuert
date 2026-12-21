# Slice 5: legacy deduplication

Core's `deduplication` option moves into a middleware for one major, then goes. Its name, options and `deduplicated` result are dev's, so a create is unchanged once its chain type lists it. Keys are per chain type, as on dev.

## API

- `legacyDeduplication`, `createLegacyDeduplicationMiddleware({ stateAdapter })`.
- `LegacyDeduplicationStateAdapter`, on the in-process, SQLite and PostgreSQL adapters.
- Core's `deduplication` create option removed.

## Data

- A table keyed by chain type and key, holding the chain ID. The migration copies, per type and key, the newest head carrying `chain_deduplication_key`.
- Core stops writing `chain_deduplication_key`; the next major drops it with the middleware.

## Done when

- [ ] dev's deduplication specs pass through the middleware on every adapter.
- [ ] The migration measured in the schema-migration benchmark; a migration page entry.
- [ ] A changeset, major.

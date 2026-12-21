# Slice 8: userland idempotency

A recipe, not a built-in: a create under a key the application has seen returns the chain it created then, completed or not, for as long as the application keeps the key. It replaces dev's `scope: "any"`.

## API

- `idempotency: { key }` on a create, `replayed` on the result. [api.ts](api.ts) is the whole middleware.

## Data

- `idempotency_key (key PRIMARY KEY, chain_id, created_at)` in the application's schema, by its own migration. The upsert locks the key, and its `RETURNING` reads the row after any wait. Keys outlive their chains; the application deletes them past its retention.

## Done when

- [ ] An example under `examples/` runs under `pnpm examples`: concurrent creates under one key make one chain; a create after it completed returns it.
- [ ] A recipe in the chain middlewares guide, pointing at the example.

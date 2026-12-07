# Join queues, and `deduplication` removed

Slice 5 of [chain policies](README.md). Single flight per key, and the upgrade path off `deduplication`, which maps onto [idempotency](idempotency.md) and join queues.

## API

Queue policies with `mode: "join"` and an optional `key`; `queue` on `defineJobTypes`; `createChain({ queue: { key } })` returns the running chain under the key as `"existing"`. `getQueueKey`, `listQueueKeys`.

## Storage

`queue_key (policy_name, key)` is the lock point of a key; `''` is the key of a queue without keys. `queue_chain (chain_id, policy_name, key)` holds one row per chain under a queue while it runs, and is the join holder. Index on `(policy_name, key)`.

## Chain end

Delete the chain's `queue_chain` row.

## `deduplication` removed

`createChain({ deduplication: { key, scope } })` goes away. Only the key was stored, in `chain_deduplication_key`; `scope` was per call. Users map their calls:

- `scope: "any"`: an idempotency policy with `retentionMs: "forever"`, used by that chain type alone. A deleted chain used to free its key; `deleteIdempotencyKey` next to `deleteChain` does that now.
- `scope: "running"`: a `join` queue keyed the same way, used by that chain type alone. Some of these are a recurrence in disguise, a chain re-created on a timer with a fixed key. They migrate to a queue first, and the user may convert the type to `recurrence` ([recurrence.md](recurrence.md)): once its running chain ends, drop the queue and call `setRecurrence`. Converting while one runs gives the series a first occurrence next to it.
- A chain type called with both scopes needs both policies.

## Copying the keys

A schema migration can't: it runs without the definitions, so it doesn't know a key's policy. The client does. `client.migrateDeduplicationKeys()` walks the chain heads with a key, in batches in transactions of its own, by chain type:

- with an idempotency policy: inserts its `idempotency_key` row, the chain as holder, `completed_at` from the chain's completion;
- with a `join` queue: inserts a `queue_chain` row for each running chain, so a create joins it instead of starting a second one;
- with neither, or a key the policy's adapter rejects: reports it, copies nothing.

Inserts skip existing rows, so the app can call it on every boot. Calling it before the workers start closes the window in which a create could duplicate a running chain.

## Schema

The unreleased migration keeps `chain_deduplication_key` and its index, read only by `migrateDeduplicationKeys`. The migration of the release after drops them, and `migrateDeduplicationKeys` with them. `StateChainInfo` loses `deduplicationKey`.

## Dashboard

Per queue, its keys and the chain each holds.

## Docs

A migration page with the mapping above.

## Changeset

`major`: `deduplication` is removed.

## Open

1. **`queue_key` rows are never deleted.** A queue keyed per payment grows one row per payment. Delete the row at chain end when nothing holds or waits on it and it has no own limit or pause, or sweep it in cleanup.

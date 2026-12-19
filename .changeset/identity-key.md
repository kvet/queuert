---
"queuert": major
"@queuert/postgres": major
"@queuert/sqlite": major
---

A chain now exposes the deduplication key it was created with as `chain.identityKey`, and creates under one deduplication key take turns, so two concurrent `createChain` calls with the same key no longer both insert a chain: the second waits for the first and returns its chain as `deduplicated`. State adapters implement the new `lockIdentityKeys`, which core calls with a create's deduplication keys before anything else in the create.

- `Chain` gains `identityKey`, the deduplication key or `null`.
- `StateChainInfo.deduplicationKey` is renamed to `identityKey`, and `StateAdapter` gains `lockIdentityKeys`.
- Migration 003 renames `chain_deduplication_key` and `chain_deduplication_idx` to `chain_identity_key` and `chain_identity_idx`, and PostgreSQL adds an `identity_key` table that holds one row per locked key.
- `deleteChains` locks the deduplication keys of the chains it deletes before their heads, and on PostgreSQL deletes a key's row with the last chain that carries it.

# Policy definitions and idempotency

Slice 4 of [chain policies](README.md), after [recurrence](recurrence.md) and the built-ins. The policy model end to end through its simplest kind.

## API

`defineChainPolicies`, `createChainPolicies`, `idempotency` on `defineJobTypes`, `createClient({ chainPolicies })` with its reference checks. `chainPolicies` is one value or an array of slices, merged by name as `jobTypes` is, so a library or built-in brings its own policies; a name declared by two slices is an error, and a chain type may reference a policy of any slice, checked on the merged definitions. `createClient` builds the registry of policies: name → kind and settings, and chain type → its policies. `createChain({ idempotency: { key } })`. Idempotency policies have `retentionMs: number | "forever"`.

## Result

`createChain` returns the chain with `outcome` in place of `deduplicated`:

- `"created"`: the create made it;
- `"existing"`: a chain already held the key, of any chain type sharing the policy, and is returned instead;
- `"seen"`: the key is retained with no chain, because its holder was deleted or the key was made by `createIdempotencyKey`. There is no chain to return.

## Client

`createIdempotencyKey` marks a key as seen without a chain, such as a request handled elsewhere or keys carried over from another system; an existing key is kept. `deleteIdempotencyKey` frees a key so the next create makes a chain; a chain holding it runs on. `getIdempotencyKey`, `listIdempotencyKeys`.

## Storage

`idempotency_key`:

| Column               | Purpose                                                                                  |
| -------------------- | ---------------------------------------------------------------------------------------- |
| `policy_name`, `key` | Primary key.                                                                             |
| `chain_id`           | The holder. Null after it was deleted, or for a key made by `createIdempotencyKey`.      |
| `created_at`         | When the key was claimed.                                                                |
| `completed_at`       | Null while the holder runs. Set when it completes or is deleted, or at once without one. |

Index on `chain_id`, for the chain's end and the chain page, and on `(policy_name, completed_at)`, for the sweep. A key expires at `completed_at + retentionMs`, with the retention of the current definition. A read or create that finds an expired row treats it as absent, and a create takes it over in place.

## Chain end

Set `completed_at`; on delete, also null `chain_id`. A matching create then returns `"seen"` until the key expires.

## Built-in cleanup

Each run also sweeps the expired keys of every idempotency policy the client knows ([builtin-cleanup.md](../builtin-cleanup.md)).

## Dashboard

The Policies view, and per idempotency policy its keys; on the chain page, its key and when it expires.

## Changeset

`major`: `outcome` replaces `deduplicated` on `createChain`'s result.

## Open

1. **Retention under a rolling deploy.** With expiry read from the current definition, old pods' cleanup can delete keys that new pods with a longer retention still honour. Copying `retention_ms` onto the row at claim fixes it, and lets cleanup sweep without the definitions, at the cost of existing keys not following a changed retention.
2. **The result's shape.** The chain is spread next to `outcome`, as `deduplicated` is today, so `"seen"` is the one shape without chain fields. The alternative is `{ outcome, chain }` everywhere.
3. **`createClient` without `chainPolicies`** skips the reference checks, so a chain type naming a policy compiles against no policies.
4. **Empty keys** and other values that compile but mean nothing are rejected at run time.

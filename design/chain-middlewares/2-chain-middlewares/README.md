# Slice 2: the identity key and chain middlewares

Today's deduplication key becomes the chain's identity key, and chain middlewares wrap the create. Deduplication, debounce and throttle are middlewares on the identity key, and today's `deduplication: { key, scope }` moves to the deduplication middleware. The two ship together: without the middleware, today's deduplication would stop working.

[identity-key.ts](identity-key.ts) declares the identity key on the chain model in [chains.ts](chains.ts), [api.ts](api.ts) declares chain middlewares on it, [middlewares.ts](middlewares.ts) builds queuert's on `createChainMiddleware`, and [use-cases.ts](use-cases.ts) uses them.

## The identity key

- A chain has at most one identity key, such as `order:42`, set at create and never changed. `chain.identityKey` is the key or `null`.
- A create with an identity key locks it before the outermost wrapper runs, so creates under one key take turns.
- `listChains` and `countChains` take `identityKey`. With it, `typeName` is optional, so one read finds a key's chains of every type, newest first, and a type narrows it.

## Chain middlewares

`createChainMiddleware({ name, options, result, txContext, identityKey, wrapCreate })` makes one, and a chain type lists its middlewares in `defineJobTypes` as `middlewares: [syncOrder, activeTenant]`, outermost first.

| Part          | Is                                                                                                                                                         |
| ------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `name`        | the create option the middleware reads, and later the namespace of its gates                                                                               |
| `options`     | what a create passes under the name, stored on the chain as `chain[name]`                                                                                  |
| `result`      | the fields it adds to `createChain`'s result, such as `{ deduplicated: boolean }`                                                                          |
| `txContext`   | the transaction context its wrapper gets; the client's must have it                                                                                        |
| `identityKey` | the type of the identity key it reads; a create on the chain type must then pass one, or `null` where the type includes it                                 |
| `wrapCreate`  | gets `typeName`, `options`, `identityKey`, `now`, `client`, `txCtx` and `next`; returns the chain `next()` created or an existing one of the create's type |

## Rules

- A chain type lists its middlewares in place or `as const`: the types reject an array, whose type loses which middleware is where. One name is one middleware across chain types.
- A name has no `:` and is none of core's create or chain fields, and `createClient` rejects a name that is a key of its transaction context.
- An options type without properties means a create passes nothing. One that includes `null` makes the option required, with `null` allowed. The identity key follows the same rule.
- `next()` runs the middlewares inside, then core's write. `next({ schedule })` rewrites the create's schedule for the middlewares inside and core.
- A returned chain is always of the create's type: it comes from `next()` or from a read with the create's `typeName`.
- A middleware refuses a chain by throwing from `wrapCreate`: the create rolls back.
- The outermost middleware's result fields are always there; an inner one's are optional, since an outer one that returns an existing chain runs none inside it.
- Deduplication goes outside the middlewares that do work at create, so a deduplicated create does none.

## Queuert's middlewares

| Middleware                      | A create while the key has                           | Gets                                                                  | Result         |
| ------------------------------- | ---------------------------------------------------- | --------------------------------------------------------------------- | -------------- |
| `createDeduplicationMiddleware` | an incomplete chain of its type                      | that chain                                                            | `deduplicated` |
| `createDebounceMiddleware`      | a pending chain of its type                          | that chain, its start moved to `delayMs` from now, or kept without it | `debounced`    |
| `createThrottleMiddleware`      | `limit` chains of its type created within `withinMs` | the newest of them                                                    | `throttled`    |

Each reads one bounded range of the identity index under the key's lock. A create with `identityKey: null` is always created.

## Moving off `deduplication`

- A chain type that used `deduplication: { key, scope }` lists `createDeduplicationMiddleware({ name, identityKey: typed<string | null>(), scope })`. Its creates pass `identityKey: key`, or `null` where they passed no deduplication; the compiler finds every one.
- `scope` is deprecated: `"any"` also returns a completed chain, which is idempotency, and an application table written in the create's transaction does it.
- Chains created before the upgrade match, since their deduplication key is their identity key.

## Data

| Change               | Where                                                                                          |
| -------------------- | ---------------------------------------------------------------------------------------------- |
| `chain_identity_key` | head row: `chain_deduplication_key` renamed                                                    |
| `chain_identity_idx` | `(chain_identity_key, created_at DESC)` on heads with a key: `chain_deduplication_idx` renamed |
| `middleware_options` | head row: each middleware's create options under its name                                      |

The renames are metadata only on PostgreSQL and SQLite, and fold into migration 003 while that is unreleased. Every update on `job` is non-HOT, so an index on the head costs one entry per status transition of a keyed head; the identity index is today's dedup index renamed, so it adds nothing per transition until more chain types carry keys.

## Decide first

**How a create takes turns on an identity key.**

- (a) **A lock row** in a `key` table, locked before the outermost wrapper. Works for every middleware. A lock that only locks is not atomic under `REPEATABLE READ`: a second create waits on the row, then reads with its older snapshot and makes a second chain, and PostgreSQL raises no serialization error because the row did not change. Making the lock a write on the row fixes that. Rows are never collected, one per distinct key ever seen, and a cleanup races the creates.
- (b) **A partial unique index** `(chain_identity_key, type_name)` over incomplete heads, with `INSERT ... ON CONFLICT DO NOTHING`. Holds at any isolation level, needs no table, one statement in place of three. Serves deduplication with scope `incomplete` only: debounce, throttle and `scope: "any"` do not fit a uniqueness rule.
- (c) Both: the unique index for deduplication, the lock row for the rest.

SQLite serializes writers, so any of them holds there.

**What debounce does when the pending head it found is locked**, such as by a claim.

- **Wait:** read it `FOR UPDATE` after the key lock, as [middlewares.ts](middlewares.ts) does. A claim's short transaction ends and the read sees the head still pending, or running, and calls `next()`. No state has two pending chains or loses a create. A transaction that holds the head and then creates under its key deadlocks against it, and the database aborts one.
- **Skip:** read it with `SKIP LOCKED`. Never waits, but a head held by anything other than the claim reads as absent, and the create adds a second pending chain.

`NOWAIT` is not an option: a failed `NOWAIT` aborts the whole PostgreSQL transaction.

## Open

1. Identity keys are not typed per chain type, so a read by key alone is of every chain type. Declaring key patterns in `defineJobTypes` would narrow it.
2. A middleware sees the client typed as if every chain type used it.
3. An inner middleware's result fields are optional even under outer ones that always call `next()`.

## Tests

- Conformance per middleware: concurrent creates under one key make one chain, on both state adapters; a create after the chain completed; `scope: "any"`; a debounce racing a claim; a throttle window boundary; `identityKey: null`.
- The concurrent deduplication under `REPEATABLE READ` on PostgreSQL, for whichever lock is picked.
- Type tests as in [use-cases.ts](use-cases.ts).

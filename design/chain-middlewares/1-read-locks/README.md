# Slice 1: read locks

The state adapter defines which read locks it takes, and every locking read takes them. The set is on the adapter at runtime, `readLocks`, and its type is inferred from it, so a middleware can check it: debounce takes `"skip"` where there is one. Every adapter takes `"exclusive"`, which core uses itself; one whose transactions write concurrently takes `"skip"`.

## API

- `readLocks` on the state adapter; `ReadLockOf<TStateAdapter>` types `lock` from it.
- `lock` on the client's `getChain(s)`, `getJob(s)`, `getChainTailJob(s)` and `getWorker(s)`, the state adapter's `getChains`, `getChainTails`, `getJobs` and `getWorkers`, and the hooks' `chains.getChains`. A lock needs the caller's transaction.
- Under `"skip"`, an item comes back `undefined` when another transaction holds any row the read would lock, its head or its job.

## Data

| Lock          | PostgreSQL                                              | SQLite, in-process   |
| ------------- | ------------------------------------------------------- | -------------------- |
| `"exclusive"` | `FOR UPDATE`                                            | takes the write lock |
| `"shared"`    | `FOR SHARE`: blocks writes and claims, not shared reads | none                 |
| `"skip"`      | `FOR UPDATE SKIP LOCKED`                                | none                 |

## Done when

- [ ] Conformance per lock on every adapter that takes it: `"shared"` blocks a write and not another shared read; `"skip"` returns `undefined` for a held head or job.
- [ ] Type tests as in [use-cases.ts](use-cases.ts); TSDoc and the queries guide list each adapter's locks; a changeset, minor.

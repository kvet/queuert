# Slice 3: chain middlewares

A middleware takes options at chain creation, adds fields to the create's result, wraps the client's batch writes, and keeps its state in its own tables. It is split as job types and processors are: the definition knows no state adapter, client or job types, so `defineJobTypes` lists it with no import cycle; the implementation takes the state adapter and never sees the typed client.

## API

- `defineChainMiddleware({ name, options, result })`; `middlewares: [...]` on an entry type in `defineJobTypes`, outermost first.
- `createChainMiddleware(definition, { stateAdapter, methods, wrapCreateChains, wrapDeleteChains, wrapSetChainPriorities, wrapApplyJobOutcomes })`.
- `createClient({ chainMiddlewares })`: the list's order is the lock order, and every type lists its middlewares in it. `client.middlewares[name]` runs a middleware's `methods` with the caller's transaction context, in the client's mode.
- A middleware that works after a completion defines its own job type and processors, mounted as the built-in cleanup's are: debounce's `defineDebounceJobTypes(definition)` and `createDebounceProcessors({ definition, client })`, with `queuert/<name>/release`. Its processors on a client without its job types are a type error.
- A create passes options under the middleware's name, optional when they include `undefined`. The outermost middleware's result fields are always on the chain; an inner one's are optional.
- A hook gets `txCtx`, `stateAdapter` and `chains`: the client's batch methods, untyped, and `admitChains`. `wrapCreateChains`'s `next` takes items with a new `schedule` or `gated: true`, and says per item whether the chain was `created`.

## Rules

- Lock order: middlewares' rows in the client's list order, then heads. A wrapper locks its rows before `next`, and after `next` writes only rows it holds.
- A middleware whose wrapper locks heads before `next`, as debounce's create does, goes last in the list. One whose method holds its rows across a call that runs wrappers, as recurrence's stop and tick do, goes first. Each says so in its docs; the order is the application's to keep. `createClient` throws on a type that lists middlewares out of the client's order.
- `wrapApplyJobOutcomes` reads and locks no rows: the handler's transaction may hold the heads from `fenceJob`. A completion creates a chain of the middleware's own job type with `chains.createChains`, and its job does the work in its own transaction, through one of the middleware's methods, which the application can also call. The work reconciles against the current state, so a late or repeated job is harmless.
- Without the processors those chains stay pending: admissions and next runs wait until a worker mounts them.
- A middleware's lock is a write, an upsert of its key's row; rows are read by a statement that starts after the lock is held.
- A gate is removed only by the middleware that added it; `admitChains` returns the chains it removed its gate from.

## Done when

- [ ] Type tests as in [use-cases.ts](use-cases.ts): options required, options on an unlisted type, a missing implementation, an async middleware on a sync client.
- [ ] Unit tests with spy middlewares: wrapper order, `next` with fewer items, `gated`, `created`, results positional, a throw rolls the write back; `createClient` rejects a type out of the list's order.
- [ ] Conformance: a completion with a fenced head creates the middleware's chain without waiting.
- [ ] A middlewares page in the docs; a changeset, minor.

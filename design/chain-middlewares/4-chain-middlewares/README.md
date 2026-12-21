# Slice 4: chain middlewares

A middleware takes options at chain creation, adds fields to the create's result, wraps the client's batch writes, and keeps its state in its own tables. It is split as job types and processors are: the definition knows no state adapter, client or job types, so `defineJobTypes` lists it with no import cycle; the implementation takes the state adapter and never sees the typed client.

## API

- `defineChainMiddleware({ name, options, result })`; `middlewares: [...]` on an entry type in `defineJobTypes`, outermost first.
- `createChainMiddleware(definition, { stateAdapter, methods, wrapCreateChains, wrapDeleteChains, wrapSetChainPriorities, wrapApplyJobOutcomes })`.
- `createClient({ chainMiddlewares })`: the list's order is the global lock order. `client.middlewares[name]` runs a middleware's `methods` with the caller's transaction context, in the client's mode.
- A create passes options under the middleware's name, optional when they include `undefined`. The outermost middleware's result fields are always on the chain; an inner one's are optional.
- A hook gets `txCtx`, `stateAdapter` and `chains`: the client's batch methods, untyped, and `admitChains`. `wrapCreateChains`'s `next` takes items with a new `schedule` or `gated: true`, and says per item whether the chain was `created`.

## Rules

- Lock order: a middleware's rows, then heads; middlewares in the client's list order. A completion holds its running heads before its hook runs.
- A middleware's lock is a write, an upsert of its key's row; rows are read by a statement that starts after the lock is held.
- A gate is removed only by the middleware that added it; `admitChains` returns the chains it removed its gate from.

## Done when

- [ ] Type tests as in [use-cases.ts](use-cases.ts): options required, options on an unlisted type, a missing implementation, an async middleware on a sync client.
- [ ] Unit tests with spy middlewares: wrapper order, `next` with fewer items, `gated`, `created`, results positional, a throw rolls the write back.
- [ ] A middlewares page in the docs; a changeset, minor.

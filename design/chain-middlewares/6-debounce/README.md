# Slice 6: debounce

Per key at most one running and one pending chain. A create while one is pending moves its start to `delayMs` from now, replaces its input with the create's, and returns it, `debounced: true`. A create while one is running and none pending creates one gated, admitted when the running one completes or is deleted.

## API

- `defineDebounceMiddleware`, `createDebounceMiddleware(definition, { stateAdapter })`; `DebounceStateAdapter` on every adapter.
- `createDebounceJobTypes(definition)` and `createDebounceProcessors({ definition, client })`: `queuert/<name>/release`, the chain a completion creates. Its job runs `client.middlewares[name].release({ chainIds })`, which the application can call too.

## Rules

- Goes last in the client's list: a create locks the key, reads its chains unlocked, then locks the pending head with `lock: "exclusive"` before `next`. It may wait on a claim or a handler's transaction; neither takes a debounce key after the head.
- A head a claim started meanwhile counts as running. A completed chain whose release has not run leaves its key free.
- The newest input goes through `setChainInputs`.
- A completion creates a release chain, whose job deletes the chain's row and admits the key's gated chain once none of its chains runs or waits ungated. A delete does the same in its own transaction.

## Data

- A row per key and chain ID.

## Done when

- [ ] Conformance on every adapter: creates while pending make one chain, started `delayMs` after the last, with the last input; a create while running is gated and admitted once its release runs, or on delete; a create racing a completion does not deadlock; a release after a create took the freed key admits nothing.
- [ ] A guide and an example.
- [ ] A changeset, minor.

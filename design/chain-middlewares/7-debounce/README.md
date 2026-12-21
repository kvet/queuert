# Slice 7: debounce

Per key at most one running and one pending chain. A create while one is pending moves its start to `delayMs` from now, replaces its input with the create's, and returns it, `debounced: true`. A create while one is running and none pending creates one gated, admitted when the running one completes or is deleted.

## API

- `defineDebounceMiddleware`, `createDebounceMiddleware(definition, { stateAdapter })`; `DebounceStateAdapter` on every adapter.

## Rules

- A create locks the key, reads its chains unlocked, and locks the pending head with `lock: "skip"`: a head held elsewhere is starting and counts as running, since waiting on it would deadlock with its completion. An adapter without `"skip"` has one writer, the create itself, so there it locks with `"exclusive"`, which never waits.
- The newest input goes through `setChainInputs`.
- A priority change or a workerless reschedule takes the key first, as a create does.

## Data

- A row per key and chain ID.

## Done when

- [ ] Conformance on every adapter: creates while pending make one chain, started `delayMs` after the last, with the last input; a create while running is gated and admitted on completion or delete; a create racing a completion does not deadlock.
- [ ] A guide and an example.
- [ ] A changeset, minor.

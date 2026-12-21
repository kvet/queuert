# Slice 1: chain inputs

`setChainInputs` replaces pending chains' input. Debounce gives its pending chain the newest create's input through it.

## API

- `setChainInputs({ items: [{ id, typeName, input }] })`, on the client and the hooks' operations. Validated by the entry type; `undefined` for a chain that is gone; throws for one that started.

## Data

- Updates the head job's `input`. Nothing new in the schema.

## Done when

- [ ] Conformance: a pending chain's input is replaced; a running or completed one throws; a gone one is `undefined`; an invalid input throws `JobTypeValidationError`.
- [ ] Type tests as in [use-cases.ts](use-cases.ts).
- [ ] TSDoc and a line in the chain model docs; a changeset.

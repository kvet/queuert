# Chain middlewares

Isolated extensions on top of core. A middleware takes options at chain creation, adds fields to the create's result, wraps the client's batch writes, and keeps its state in its own tables. Core gains read locks, chain inputs and an admission switch: a pending chain carries the gates of the middlewares holding it back, its head is `gated` while it has any, and the claim never takes a gated head. Closes [#3](https://github.com/kvet/queuert/issues/3).

Status: draft prototype, types only. `pnpm exec tsc -p design/chain-middlewares` checks it: the valid calls compile and every `@ts-expect-error` fails. [core.ts](core.ts) stands in for dev's core.

## Work items

Each slice ships on its own, with its tests and docs, in this order. Its folder has a README with a "Done when" list, the API change in `api.ts`, and its type assertions in `use-cases.ts`.

| #   | Slice                                           | Ships                                                                   |
| --- | ----------------------------------------------- | ----------------------------------------------------------------------- |
| 1   | [Read locks](1-read-locks/)                     | the adapter's read locks on every locking read                          |
| 2   | [Chain inputs](2-chain-inputs/)                 | `setChainInputs` on the client                                          |
| 3   | [Gates](3-gates/)                               | `gated` job status, `chain_gates` on the head job                       |
| 4   | [Chain middlewares](4-chain-middlewares/)       | the definition, implementation, hooks, client methods and `admitChains` |
| 5   | [Legacy deduplication](5-legacy-deduplication/) | core's `deduplication` as a middleware for one major                    |
| 6   | [Recurrence](6-recurrence/)                     | one live run per key, the next replayed on completion                   |
| 7   | [Debounce](7-debounce/)                         | one running and one pending chain per key, the pending one gated        |
| 8   | [Userland cost limit](8-cost-limit/)            | an example: per tenant and cluster-wide, admitted in claim order        |
| 9   | [Userland idempotency](9-idempotency/)          | an example: a repeated create returns the first chain                   |

## Decided

- The claim never asks a middleware; core stores no middleware options.
- Built-ins live in core, written once for both modes, each with a store interface the in-process, SQLite and PostgreSQL adapters implement. A userland middleware supports its adapter's one mode and keeps its rows in the application's tables, by its own migrations.
- Any entry type may list any middleware; a recurrence or debounce key spans every type that lists it.
- No observability for middlewares for now.

## Decide

1. **A method's parameters are not inferred**, since `methods` is a `const` type parameter: they are annotated, as cost's `admit` is.
2. **A wrapper for `setChainInputs`**, for a middleware that keeps a chain's input in its rows.

## Later

- Options validation with Standard Schemas and custom codec definitions, as `defineJobTypes` does.
- Dashboard extensions per middleware; custom gauges in state metrics; cleanup as a middleware, if needed.

# Chain middlewares

Isolated extensions on top of core. A middleware takes options at chain creation, adds fields to the create's result, wraps the client's batch writes, and keeps its state in its own tables. Core gains chain inputs and an admission switch: a pending chain carries the gates of the middlewares holding it back, its head is `gated` while it has any, and the claim never takes a gated head. Closes [#3](https://github.com/kvet/queuert/issues/3).

Status: draft prototype, types only. `pnpm exec tsc -p design/chain-middlewares` checks it: the valid calls compile and every `@ts-expect-error` fails. [core.ts](core.ts) stands in for dev's core.

## Work items

Each slice ships on its own, with its tests and docs, in this order. Its folder has a README with a "Done when" list, the API change in `api.ts`, and its type assertions in `use-cases.ts`.

| #   | Slice                                           | Ships                                                                   |
| --- | ----------------------------------------------- | ----------------------------------------------------------------------- |
| 1   | [Chain inputs](1-chain-inputs/)                 | `setChainInputs` on the client                                          |
| 2   | [Gates](2-gates/)                               | `gated` job status, `chain_gates` on the head job                       |
| 3   | [Chain middlewares](3-chain-middlewares/)       | the definition, implementation, hooks, client methods and `admitChains` |
| 4   | [Legacy deduplication](4-legacy-deduplication/) | core's `deduplication` as a middleware for one major                    |
| 5   | [Recurrence](5-recurrence/)                     | a ticker per key: each tick creates a run, overlapping unless limited   |
| 6   | [Debounce](6-debounce/)                         | one running and one pending chain per key, the pending one gated        |
| 7   | [Userland cost limit](7-cost-limit/)            | an example: per tenant and cluster-wide, admitted in claim order        |
| 8   | [Userland idempotency](8-idempotency/)          | an example: a repeated create returns the first chain                   |

## Decided

- The claim never asks a middleware; core stores no middleware options.
- Built-ins live in core, written once for both modes, each with a store interface the in-process, SQLite and PostgreSQL adapters implement. A userland middleware supports its adapter's one mode and keeps its rows in the application's tables, by its own migrations.
- Any entry type may list any middleware; a recurrence or debounce key spans every type that lists it.
- No observability for middlewares for now.
- Lock order: middlewares' rows in the client's list order, then heads. A wrapper locks its rows before `next`. A middleware that locks heads before `next` goes last in the list, and one whose method holds its rows across a call that runs wrappers goes first; the docs say which. No read locks besides `"exclusive"`.
- A completion never touches a middleware's rows: it creates a chain of the middleware's own job type, and that job works in its own transaction. Built-ins provide theirs as cleanup does (`createDebounceJobTypes`, `createDebounceProcessors`); a userland middleware declares its own.

## Decide

1. **A method's parameters are not inferred**, since `methods` is a `const` type parameter: they are annotated, as cost's `admit` is.
2. **A wrapper for `setChainInputs`**, for a middleware that keeps a chain's input in its rows.

## Later

- Options validation with Standard Schemas and custom codec definitions, as `defineJobTypes` does.
- Dashboard extensions per middleware; custom gauges in state metrics; cleanup as a middleware, if needed.

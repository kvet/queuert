# Slice 5: admission

A chain middleware may create a chain gated at one of its own gates, and admit its gated chains when room frees. It keeps its queue and usage in its own tables, written with the transaction context it gets. Queuert ships concurrency, built the way an application builds its own. [api.ts](api.ts) declares it on slice 4, [concurrency.ts](concurrency.ts) declares queuert's concurrency, and [use-cases.ts](use-cases.ts) uses both and builds two with their own tables: one admitted chain per key, and a priority head start that keeps its own order.

## Shape

- `wrapCreate` calls `next({ gate })` with one of its gates to create the chain gated. At most one middleware of a list gates a create; a second throws.
- `onRelease` runs in the commit that ends a chain of its chain types, completed or deleted, with the chain as it ended and the options it was created with. It frees what the chain took and admits what fits, with `listChains({ gate })`, which lists in the claim's order, and `admit`, or from its own queue table.
- `onUpdate` runs when a pending chain of its chain types is rescheduled or gets a new priority, in that write's transaction after the head is locked, once per chain of a batch, with the chain as it is now.
- A middleware's client admits only at its own gates.

## Rules

- A middleware owns the gates named by its name, `exports` and `exports:` followed by anything. `createChain({ gate })` and `admit` outside the middleware reject them at runtime.
- Hooks run in the transaction of the write that triggers them: `wrapCreate` in the create's, `onRelease` in the commit that ends the chain, `onUpdate` in the update's. The middleware's rows commit with the chain, so a crash never leaks room, and an admitted chain is claimable at that commit with no worker hop. A middleware that wants its work out of the application's transactions does it in a job of its own, as [slice 6](../6-userland-middlewares/README.md) shows.
- `admit` returns the chains it admitted. A chain deleted while it was being admitted is left out, so a middleware records room only for the returned ones.
- A release frees what the chain took, not what the options say now. A row per counted chain in the middleware's table does it; a counter computed from the definition drifts when a limit is added or removed with chains in flight.
- A middleware that reads its queue through its gate gets due time and priority from the head, so it keeps no copy. One that keeps its own order, such as a rank, updates it in `onUpdate`.
- A deduplication outside it returns an existing chain without running it, so a deduplicated create takes no room.
- Every middleware takes its locks in one order, such as total before key, or two creates deadlock and the database aborts one.

## Concurrency

`createConcurrencyMiddleware({ name, key, total, perKey })`: at most `total` admitted chains and `perKey` per key, the rest waiting by priority, then due time. A chain whose key is full waits at `exports:t1`; one whose key fits while the total is full waits at `exports` and holds its key's place. A release frees the chain's place, moves the key's waiting chains that fit to `exports`, and admits the total's that fit. A changed limit applies from the next create or release under the middleware.

## Quirks

- A row a middleware locks stays locked until the application's transaction commits, so a shared total serializes the chain type's writes: 33 a second against 326, with a 20 ms application transaction, in the exploration's lab.
- Two limited types created and completed in one transaction deadlock unless every middleware's rows are taken in one global order.
- A hook runs after core locks its chain's head, while a release locks the middleware's rows before the heads it admits, so a delete or an update of a waiting chain racing a release that admits it deadlocks, and the database aborts one.

## Decide first

**Where concurrency keeps its counts.** A row per admitted chain in a table of each state adapter, as the serial example does, or counts on a row per key and one for the total. Rows per chain free exactly what a chain took; counts are one row write per create and release, and drift when a limit changes with chains in flight.

## Open

1. Admitting a chain that is not yet due holds room until it runs, and admitting only due chains leaves a waiting chain gated when it comes due, since nothing runs then. A reschedule that makes it due runs `onUpdate`; time passing does not, unless the middleware creates a job scheduled for then.
2. A raised limit admits nothing until the next create or release under the middleware: a deploy that raises one leaves the backlog gated until then.
3. A start rate per window needs the middleware to run when a window passes, with no write on the key: only a job the middleware schedules for then runs it.
4. A head the middleware cannot lock while it admits is not skipped without a record: a skipped chain with no later event to admit it stays gated.

## Tests

- Conformance for concurrency: `total` and `perKey` never exceeded under concurrent creates and completes; gated chains admitted by priority, then due time; a deduplicated create takes no room; a deleted gated chain; a limit added and removed with chains in flight.
- `onUpdate` on a reschedule and on a priority change of a waiting chain, once per chain of `setChainPriorities`, and not for a running chain.
- `admit` leaves out a chain deleted while it was being admitted.
- A gate of a middleware rejected by `createChain` and by another middleware's `admit`.
- Type tests as in [use-cases.ts](use-cases.ts).

# Wait queues

Slice 6 of [chain policies](README.md). Shared capacity per queue and per key, counted in chains.

## API

Queue policies with `mode: "wait"`. A chain holds one unit from its first attempt until it ends, blocked or waiting for a retry included: what it holds stays taken, and users don't need to shape their chains around the queue. Which chain starts next is the claim's usual order, priority then scheduled time, among the chains that fit.

## Client

- `setQueueLimits({ policy, limit, limitPerKey })` sets the capacity: `limit` caps every key together, `limitPerKey` each key. It replaces the stored values, an absent one meaning no cap, and writes nothing when unchanged, so an app calls it at boot with the environment's numbers. A wait queue with nothing set has no cap.
- `setQueueKeyLimit({ policy, key, limit })` gives one key its own limit in place of `limitPerKey`; `null` removes it.
- `pauseQueue` / `resumeQueue`, for the queue or one key.
- `getQueueKey` / `listQueueKeys` gain the running chains, parked count, `used`, the stored limits and `paused`.

## Storage

`queue_key` gains `used`, `paused` and `limit`: the key's own limit, or on the total row the queue's. `queue_limits (policy_name, limit_per_key)` holds the rest of `setQueueLimits`. `queue_chain` gains `cost` and `admitted_at`, null while it waits for admission. Index on `(policy_name, key, admitted_at)`.

## Claim

`startJobAttempts` admits in the claim statement, reading the limits from the tables, so on PostgreSQL its generic plan is unaffected by the values:

1. Select due pending jobs, as today.
2. For each selected head whose `queue_chain` row isn't admitted, lock the queue's total and key rows. Admit the head if, counting the heads admitted earlier in the same statement, the key and the total stay within their limits and neither is paused. Admitting sets `admitted_at` and raises `used`.
3. Claim the admitted heads and every job that isn't a waiting head. Park the rest: set them `gated`.

PostgreSQL writes it as CTEs with a running count per key; SQLite in its single transaction; MySQL as locking reads, then updates; Redis as one script; in-process as direct code. A parked chain leaves the claim's scan, so a backlog over its limit is not read again on every claim.

## Chain end

Delete the `queue_chain` row and lower `used`. Then wake: admit parked chains of the queue in claim order that now fit, set `admitted_at`, raise `used`, set them `pending` and notify, as for any job that became pending. Under a total limit the wake reads parked chains across keys, skipping keys at their own limit. A chain end frees its own cost, so it wakes a few chains at most.

## Waking in batches

Resuming a queue or key, and raising a limit, can free room for any number of parked chains: a million, under no limit. They wake in batches, so no transaction updates an unbounded number of rows:

- The transaction that resumes or raises the limit wakes up to a batch, 1000 by default, in claim order. When more chains would fit, it creates a chain of the system type `queuert/queue-wake` with the queue's policy name as input.
- Its handler wakes the next batch in a transaction of its own and continues itself while more fit, then completes. Workers start on the first batch at once.
- `queuert/queue-wake` takes a `join` queue of its own keyed by the policy name, so a second resume while one wakes joins it instead of starting another.
- It is mounted like the other system chains ([unbounded-blockers.md](../unbounded-blockers.md), "User-mounted processors"): `createQueueWakeJobTypes()` on the client, whose slice brings the join policy with it, and `createQueueWakeProcessors({ batchSize?, attemptMiddleware? })` on a worker. A client with a wait queue but without the slice is a type error, and a wake chain no worker serves leaves the rest parked, which the dashboard shows as an overdue chain.
- Lazy parking spreads the other direction: pausing a queue touches no job rows, and the claim parks its heads a batch at a time as it reaches them.

## Dashboard

Per queue, its keys with usage against the stored limits, parked count and pause, with pause and resume; on the chain page, its queue, key, and admitted or parked state.

## State metrics

[builtin-state-metrics.md](../builtin-state-metrics.md) gains `queuert.state.queue.parked` and `queuert.state.queue.used` by `queuert.policy.name`.

## Benchmarks

A contention benchmark, and the no-policy claim against the previous release.

## Open

From the design review, to settle before building:

1. **Deadlock between create and claim.** A create locks a key row and then, ending a chain in the same transaction, wants the total row; a claim takes total, then key. A `wait` create should insert its key row without locking it, and every wait-queue writer lock the total row first, then keys in sorted order.
2. **The total row held for a user transaction.** Chain end runs in the handler's transaction, so a slow one stalls every claim on the queue. The claim can take key rows with `SKIP LOCKED` and leave those heads for the next poll.
3. **A lost wake.** A claim that parks a head while a chain end runs can be missed by the end's wake under PostgreSQL snapshots, under REPEATABLE READ even across statements. Parking should write the key row, such as a parked count, and the wake run as its own statement after the lock.
4. **Stale limits.** The claim doesn't lock `queue_limits`, so it can park by an old limit just after `setQueueLimits` raised it. Move `limit_per_key` onto the total row and drop `queue_limits`.
5. **"Parked" is not stored.** Not admitted also covers chains scheduled for later or blocked by blockers. Add `parked_at`; the wake reads only those rows.
6. **Admission tied to the head.** A continuation of a head that was never claimed runs unadmitted, and its end lowers `used` that was never raised. Admit any job of a chain not yet admitted, and release only when it was.
7. **`''` as the total row's key** collides with a user key `""`.
8. **`setQueueLimits` replaces every value**, so two services booting with different numbers undo each other, and a dashboard change reverts at the next boot.
9. **Starvation.** A chain that never fits while others keep arriving waits forever. Whether priority is enough, or a waiting chain reserves capacity after some time.
10. **The parked index.** Reading parked chains in claim order joins `queue_chain` with the head's `priority` and `due_since`. A copy on `queue_chain` would index directly, but has to follow `setChainPriorities`.
11. **A claim that parks its whole batch** returns nothing while due jobs remain; the worker must claim again at once rather than sleep.

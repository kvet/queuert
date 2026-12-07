# Named limits and costs

Slice 7 of [chain policies](README.md), on [wait queues](wait-queues.md). Capacity in amounts, such as CPUs and memory, rather than chains.

## API

`limits: ["cpu", "ramGb"]` in a wait queue's definition. Each create states its cost next to its key, `queue: { key, cost }`: an amount of each, required. `setQueueLimits` and `setQueueKeyLimit` take an amount per name. A chain starts only when, for every name, its key and the total stay within their limits: 100 CPUs for the cluster and 20 per tenant is one queue.

## Storage

`used`, `limit` and `cost` hold an amount per name.

## Claim

"smaller ones pass" is greedy with skips, which needs a recursive CTE or a function on PostgreSQL rather than a running sum.

## Open

1. **A cost above the limit** never starts. Reject at create, or clamp?
2. **Meaningless values:** `limits: []`, duplicate names, a negative or NaN cost, are rejected at run time.

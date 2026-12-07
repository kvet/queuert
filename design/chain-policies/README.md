# Chain policies

Policies decide what a create does when its key is taken, when a chain may start under a shared capacity, and which chains a schedule creates. They are values declared next to job types and referenced by name from chain types; what a policy holds at run time is stored and read through typed client methods. Closes [#3](https://github.com/kvet/queuert/issues/3).

Status: design, not built. The API is prototyped as types in [policies-prototype/](../policies-prototype/): [api.ts](../policies-prototype/api.ts) declares it and [use-cases.ts](../policies-prototype/use-cases.ts) uses it, with every invalid call marked `@ts-expect-error`. `pnpm exec tsc -p design/policies-prototype` checks both. The work lands as the vertical slices under "Slices", each shippable on its own, in order, each with its own design doc.

## Model

### Shape

Definitions are values, and their types are inferred from them. A type the runtime can't read, such as a key's or an input's, is marked with `typed<T>()`, as in `defineJobTypes`. Nothing is written twice.

| Where                                 | What                                                                                                                                                                                                                 |
| ------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `defineChainPolicies({...})`          | The shared policies: kind, queue mode, `key: typed<string>()`, named limits, and the numbers that define behaviour: retention, delays, windows. Keys are not validated at run time.                                  |
| `createChainPolicies`                 | The same with keys validated at run time, for adapters such as zod's: a schema stands where `typed<T>()` stands.                                                                                                     |
| `defineJobTypes({...})`               | A chain type references policies by name next to its input: `idempotency: "webhook-event"`, `queue: "per-tenant"`, and declares itself recurring with `recurrence: true \| { key, overlap }`.                        |
| `createClient({ chainPolicies })`     | Takes the policies next to `jobTypes`, as one value or an array of slices merged by name, and checks every reference on the merged definitions: the policy exists, has the right kind, and is used by an entry type. |
| `createChain({ idempotency, queue })` | Per policy the chain type has: `idempotency: { key }`, `queue: { key, cost }`. Typed from the policy; absent when there is nothing to pass. Returns the chain with an `outcome`.                                     |
| Client methods                        | Next to `getChain` / `listChains`, in their conventions: options object, transaction context spread in, `get*` → `undefined` on a miss, `list*` → cursor `Page`.                                                     |

### Code and data

Definitions hold what defines a policy or a chain type, the same in every environment: the kind, the queue mode and the recurrence's `overlap`, which also shape the client's types; the key's type and named limits; retention, delays and windows. Client methods hold what an environment or a key decides at run time, stored so every worker reads the same values:

- **Capacity:** `setQueueLimits` per queue, called at boot with the environment's numbers, and `setQueueKeyLimit` for one key, such as a tenant's plan.
- **Series:** `setRecurrence` creates a series with its schedule and input. It is the series' `createChain`, not configuration: a series creates chains on its own, so it exists only once something creates it. Recurrences never live in code.
- **Pause:** queues, keys and series.

### Sharing

Idempotency and queue policies are referenced by name, so several chain types can share one. This covers migrating a processing to a new chain type (`charge-payment` → `charge-payment-v2`) and related chain types that must not overlap (`sync-to-crm` / `import-from-crm`). A create that gets an existing chain back types it as any chain type sharing the policy.

A recurrence is not shared: the chain type declares itself recurring, and the client addresses a series by `typeName` and its key. Policies never name chain types, so definitions flow one way: policies → job types → client.

### Kinds

| Kind             | create                                                                                                                                | attempt                                                                                        | chain end                        |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- | -------------------------------- |
| idempotency      | Claim the key. When it's held or retained, return its chain.                                                                          | —                                                                                              | Start retention.                 |
| queue `join`     | Claim the key. When a chain runs under it, return that chain.                                                                         | —                                                                                              | Free the key.                    |
| queue `wait`     | Enter the queue under the key, with its cost.                                                                                         | First attempt: start when the cost fits the limits, or park. Later attempts: already admitted. | Release the cost; wake the next. |
| queue `debounce` | While the key's chain hasn't started, return it and push its start to `delayMs` from now. Otherwise create one starting in `delayMs`. | —                                                                                              | —                                |
| queue `throttle` | Within `windowMs` of the key's last chain, return it. Otherwise create one.                                                           | —                                                                                              | —                                |
| recurrence       | Created by its series; `createChain` makes a one-off outside it.                                                                      | —                                                                                              | Create the next occurrence.      |

- A chain type has at most one idempotency policy and one queue policy. Idempotency is checked first: a repeated request never enters the queue.
- A recurring chain type has no policies: its series runs one occurrence at a time.
- Only entry types take policies or recurrence.

### Two mechanisms

Every mode and kind is a configuration of two mechanisms. The core builds those; modes stay thin, and a later behaviour is another configuration, not new storage.

| Mechanism                                                            | When                                                      | Used by                                                                                                                        |
| -------------------------------------------------------------------- | --------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| Key claim: a create under a held key gets the holder back            | At create; released at a point the configuration sets     | idempotency (end + retention), `join` (end), `debounce` (start, pushed by each create), `throttle` (the window, up to `limit`) |
| Admission: a chain starts only when it fits the counters and windows | Once per chain, at its first attempt; released at its end | `wait` (`limit`, `limitPerKey`, cost), pacing                                                                                  |

Admission is per chain only. Admission per attempt, releasing while a chain is blocked or waiting for a retry, is not planned; it would be a second release point for the same mechanism.

## Principles

- **Policy state lives in policy tables, one set per kind.** Each kind has its own tables, read methods and dashboard view. Job rows gain nothing but a status value, `gated`, for a job a policy holds back; why it is held lives in the policy's tables. There is no marker on the chain head. The rows that hold a chain's key or cost carry its policy name, key and cost themselves, so the chain's end releases from them, not from the current definitions.
- **Capacity is stored.** Every worker admits by the same stored values, and the claim reads them from the tables, so it takes no limit parameters.
- **Admission is part of the claim statement.** The read that claims due jobs also admits the heads that fit and parks the ones that don't, atomically. There is no claimed-then-returned attempt and no separate hook transaction.
- **One optional state adapter interface per kind**, so an adapter can ship without one, and a client whose definitions need a kind its adapter lacks fails at `createClient`.
- **End-to-end first.** Each slice is correct on every adapter before it is optimized, and optimized only once measured.

## Shared integration points

These are built by the first slice that needs them, recurrence for most, and extended by the later ones.

- **Definitions → client.** `defineJobTypes` reads each definition at run time and rejects unknown properties; it learns `idempotency`, `queue` and `recurrence`, and `describeJobType` returns them, so the dashboard reads a type's policies from the registry it already uses. `createJobTypes` adapters pass them through the same way. `createClient({ jobTypes, chainPolicies })` builds two registries: chain type → its policies, and policy name → kind, mode and settings. They are also the discovery the dashboard and state metrics lacked: every policy and every recurring chain type is known to the client.
- **Create.** In the caller's transaction: validate the keys, claim the idempotency key, claim or enter the queue key, insert the head, then point the policy rows at the new chain. Lock order: key rows in `(policy_name, key)` order, idempotency first. A create locks no chain row.
- **Chain end.** In the transaction that completes the chain's last job or deletes it, after the chain's rows: idempotency, then queue, then recurrence, each as its slice describes.
- **Schema.** Each slice adds its tables and columns to the next unreleased schema migration, `003_schema_v3` until it ships. A column is added inside the transaction that swaps the write fence, since 0.19's `SELECT *` prepared statements break once a column is added. The usual followers come along: snapshots, migration specs, docs schema components, the state dump and [mongodb-adapter.md](../mongodb-adapter.md).
- **Dashboard.** A chain page shows the policy rows that name the chain, read by `chain_id`. A Policies view lists every policy and recurring chain type from the client's registries, with each kind's page added by its slice.

## Slices

Each slice ships with its storage on every state adapter, its client methods, dashboard view, docs, tests in the end-to-end `chainPolicies` group and the adapter conformance groups, and a changeset. In order:

1. [Recurrence](recurrence.md): the `gated` status, recurring chain types with `overlap`, `setRecurrence` and the series methods, and the registry plumbing the later slices extend.
2. [Built-in cleanup](../builtin-cleanup.md), on recurrence.
3. [Built-in state metrics](../builtin-state-metrics.md), on recurrence.
4. [Policy definitions and idempotency](idempotency.md): `defineChainPolicies`, policy slices, `createChain({ idempotency })` with `outcome`, the idempotency key methods; cleanup sweeps expired keys.
5. [Join queues, and `deduplication` removed](join-queues.md), with `migrateDeduplicationKeys`.
6. [Wait queues](wait-queues.md): admission in the claim statement, `setQueueLimits`, `setQueueKeyLimit`, pause; queue gauges in state metrics.
7. [Named limits and costs](named-limits.md).
8. [Pacing](pacing.md).
9. [Debounce](debounce.md).
10. [Throttle](throttle.md).

## Not planned

- **Idempotency after a failure.** Trigger.dev and Hatchet free a key when a run fails. A chain has no failed state: it completes or is deleted, and the key's retention starts then.
- **Cancel instead of join.** Inngest `singleton` with `cancel` and Hatchet `CANCEL_IN_PROGRESS` replace the running run. In user space: complete the running chain without work and create the new one, in one transaction.
- **Admission per attempt.** See "Two mechanisms".

## Parity

Compared with BullMQ 6.7.13 (Pro features from its docs), pg-boss 12.41.0, Graphile Worker 0.18.1, Inngest, Hatchet v1 and Trigger.dev v4.8, as of 2026-12-07.

| Design                                                                | Others                                                                                                                                                                                                                 |
| --------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Idempotency, `retentionMs` or `"forever"`, returns the existing chain | BullMQ `jobId`/`deduplication`, pg-boss `id`, Trigger `idempotencyKey` + TTL, Hatchet TTL or status-based. Inngest holds a key 24 h.                                                                                   |
| Idempotency shared across chain types                                 | Only Graphile's global `job_key` and BullMQ's queue scope span job names. Inngest and Trigger are per function or task.                                                                                                |
| `join` (single flight)                                                | pg-boss `exclusive`, Hatchet `CANCEL_NEWEST` with `max_runs: 1`, Inngest `singleton` with `skip`, Trigger `perKey: 1`.                                                                                                 |
| `wait` with `limit` + `limitPerKey`                                   | Trigger `{ total, perKey }`, BullMQ global + Pro group concurrency, Inngest's two limits, Hatchet's list of limits. pg-boss has no queue-wide limit. Graphile has none.                                                |
| Named limits and a per-chain `cost`                                   | Hatchet only: rate-limit `units` and task slot cost. No other library has weighted limits.                                                                                                                             |
| `setQueueLimits` / `setQueueKeyLimit`, stored centrally               | Trigger `concurrencyLimits.override` with a TTL, BullMQ `setGlobalConcurrency` / Pro `setGroupConcurrency`. pg-boss and Graphile limits are per worker.                                                                |
| Pause per key                                                         | BullMQ Pro `pauseGroup`, Trigger pause per named limit. pg-boss and Inngest pause the whole queue or function.                                                                                                         |
| Pacing: starts per window, delayed                                    | BullMQ `limiter`, Inngest `throttle`, Hatchet rate limits. pg-boss, Graphile and Trigger have none.                                                                                                                    |
| `debounce`: per key, pushes the start                                 | BullMQ dedup `extend`, pg-boss `sendDebounced`, Graphile `replace`, Inngest `debounce`, Trigger `debounce`.                                                                                                            |
| `throttle`: `limit` per window, extra creates get the latest back     | BullMQ dedup `ttl` and pg-boss `sendThrottled`, one per window; Inngest `rateLimit`, N per period, extras dropped.                                                                                                     |
| Recurrence per key, set by `setRecurrence`, with `overlap`            | BullMQ `upsertJobScheduler`, pg-boss `schedule` with a key, Trigger `deduplicationKey`. None of them has an overlap rule: they leave it to concurrency or the queue policy. Inngest and Graphile are static cron only. |
| Idempotency checked before the queue                                  | Inngest runs rate limit, then debounce/singleton, then concurrency. In Trigger, idempotency wins over debounce.                                                                                                        |

Gaps:

1. **Fairness across keys.** BullMQ Pro serves groups round-robin, Hatchet has `GROUP_ROUND_ROBIN`, and Trigger is fair per key. The design starts the next chain by priority and scheduled time, as pg-boss does. Under a total limit, one tenant's backlog takes every free slot up to its own `limitPerKey`.
2. **Holding while waiting.** Inngest counts executing steps, so sleeping runs hold nothing. Trigger releases a slot during waits longer than about 60 s. The design holds the cost for the chain's whole life, by choice.
3. **More than one limit dimension.** Inngest, Trigger and Hatchet put a run under limits keyed differently, such as per tenant and per provider. The design has one queue per chain type: total + per key is covered, two key dimensions are not.
4. **Debounce input and max wait.** See [debounce.md](debounce.md).
5. **Rerun after the running one.** BullMQ `keepLastIfActive` keeps one follow-up job with the latest data while one runs. `join` returns the running chain, so a change made during the run is not picked up.
6. **Missed occurrences.** pg-boss `missed: "skip" | "once"` and Graphile `fill` decide what happens to occurrences that fall while nothing runs. BullMQ has `startDate`, `endDate` and `limit` on a schedule.
7. **Expiry and backlog caps.** Trigger's `ttl` and Inngest's throttle timeout expire runs that never start. BullMQ Pro `group.maxSize` rejects adds past a backlog size.
8. **Cancel by key.** Inngest `cancelOn` and Hatchet's bulk cancel by metadata. The design has no way to cancel the chains of a key.
9. **Batching.** Inngest `batchEvents`, BullMQ Pro group affinity. Out of scope for policies.

## Open across slices

1. **`createChains` and `continueWith`:** whether they take keys. A key is held by the chain, so only entry types take policies.
2. **Naming.** A plural name means a batch in this client (`setChainPriorities`, `deleteChains`), which `setQueueLimits` is not; `setQueueCapacity` would avoid it. Writes return `{ changed }`, `void` or a boolean, while `setChainPriority` and `deleteChain` return the entity. `getQueueKey` never returns `undefined`, against the `get*` convention.

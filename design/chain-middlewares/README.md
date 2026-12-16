# Chain middlewares

Controls that bring order to chain execution, built as chain middlewares. Without one, chains run concurrently, as Queuert does today. Closes [#3](https://github.com/kvet/queuert/issues/3).

Status: design, not built. Each slice below is a folder: a README with its behaviour, data and open decisions, and a types-only prototype, `api.ts` declaring the slice on top of the one before and `use-cases.ts` using it, every invalid call marked `@ts-expect-error`. `pnpm exec tsc -p design/chain-middlewares` checks them all: the valid calls compile and the invalid ones fail.

## Model

**Statuses.** A chain is `pending` until a worker takes its head job, `running` until its last job completes, then `completed`. A job is `pending`, `blocked`, `running` or `completed`; it is `blocked` when it came due while a blocker chain had not completed. A chain has no blocked status: blocked chains are found through their blocked job, at most one per chain.

**Two core mechanisms.** A chain has at most one identity key and at most one gate.

- The **identity key** says which chain this is, such as `order:42`. It is matched exactly, across chain types, from one index. A create with one locks it before anything else runs.
- The **gate** says where a pending chain waits, such as `exports:t1`. A gated head stays `pending` and the claim never takes it until the chain is admitted.

**Chain middlewares.** A chain type lists its middlewares, outermost first. `createChainMiddleware` makes one: `wrapCreate` runs in the create's transaction and calls `next()` to create the chain, gated or not, or returns an existing chain instead; `onRelease` runs when a chain of the type ends and admits what fits, and `onUpdate` when a pending one is rescheduled or gets a new priority. A middleware may keep its queue and usage in the application's own tables. Queuert's deduplication, debounce, throttle and concurrency are made this way.

**What stays outside core.** A fact such as a tenant being onboarded lives in the application's table, and the application admits the chains gated on it. A cost budget, a cap that spans tenants such as an external API account, and fairness across tenants are middlewares built in userland. Recurrence is a chain that creates its next run when it completes.

## Decided

- Keys have roles. There is no list of equal keys, no key paths and no prefix matching. A total over per-key limits is a setting of a middleware, not a key.
- A gate is a string on the head row, not an entity: nothing opens or closes it.
- Blockers stay separate from gates. A blocker waits for chains to complete; a gated chain waits to be admitted.
- Admission is never revoked. An admitted chain keeps its place until it completes, while it is scheduled later, retrying or blocked.
- Hooks run in the transaction of the write that triggers them: a middleware's rows and the head's gate commit with the create, a release with the commit that ends the chain. Running the work in a job is the middleware's choice, shown in an example. A notify only wakes a worker.
- Limits live in the middleware's definition, with per-environment values read from the environment there. There is no paused flag.
- Locks are row locks. `pg_advisory_xact_lock` is not used.
- Every write that changes a chain locks its head first.
- `schedule` stays the chain-level option for when a chain starts.
- Core has no deduplication option. Today's `deduplication: { key, scope }` moves to the deduplication middleware: a create passes `identityKey`, or `null` for none, and `scope` moves to the middleware's definition, deprecated.
- No cost in core. No built-in idempotency: an application table written in the create's transaction does it. Pacing is dropped: throttle and concurrency cover what it was for.

## Slices

| #   | Slice                                                    | Ships                                                                                                   |
| --- | -------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| 1   | [Blocked on jobs only](1-blocked-jobs/README.md)         | chains lose `blocked`; the claim marks due jobs with incomplete blockers                                |
| 2   | [Chain middlewares](2-chain-middlewares/README.md)       | the identity key, `createChainMiddleware` with `wrapCreate`, deduplication, debounce, throttle          |
| 3   | [Recurrence](3-recurrence/README.md)                     | chains that create their next run when they complete; built-in cleanup and state metrics on it          |
| 4   | [Gated chains](4-gated-chains/README.md)                 | `gate` on a head, the claim skips gated heads, `admit({ ids })`                                         |
| 5   | [Admission](5-admission/README.md)                       | `next({ gate })`, `onRelease`, `onUpdate`, built-in concurrency with `total` and `perKey`               |
| 6   | [Userland middlewares](6-userland-middlewares/README.md) | a cost budget, a tenant cap beside an external account cap, admission in a job, fairness across tenants |

## Dropped

- A list of up to 4 equal keys per chain, the `key` and `chain_key` junction, and gates that must be one of the chain's keys.
- Key paths such as `compute:cluster1:tenant1`, matched by prefix.
- `wrapComplete` and `wrapDelete`: a release is one hook, `onRelease`.
- Queues, rules that core called through hooks returning a decision.
- Occurrences, recurrence declared on a chain type, recurrence as a kind of middleware, and a recurrence subsystem in core.
- Gate entities that open and close.
- Swapping admission, where a due chain took the place of an admitted one not due yet.
- Cost in core, pacing and built-in idempotency.

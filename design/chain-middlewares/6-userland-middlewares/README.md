# Slice 6: userland middlewares

Limiting middlewares an application builds with `createChainMiddleware` and its own tables, shipped as examples and a guide. They show that slice 5 is enough for limits core does not have. [cost.ts](cost.ts), [limits.ts](limits.ts) and [deferred.ts](deferred.ts) build three, and [use-cases.ts](use-cases.ts) lists them on chain types.

## Cost budget

A chain states its CPU and memory in its options. A tenant's plan in the application's table sets the most its chains may hold at once, and the cluster has a capacity.

- `cost_usage` holds a row per chain that holds its tenant's share, flagged once it holds the cluster's too. A release deletes the chain's row, so it frees exactly what the chain took.
- A chain whose tenant is full waits at `cost:t1`; one whose tenant fits while the cluster is full waits at `cost`, holding its tenant's share.
- A chain whose cost exceeds its plan or the capacity is refused: `wrapCreate` throws, and the create rolls back.
- Gated chains leave in strict order, so a big chain is not starved by small ones behind it.
- Every create and release locks the cluster row, then the tenant's plan row, so the cluster's writes take turns.
- A lowered plan applies to chains already waiting, since the plan is read when the middleware runs.

## Tenant cap beside an external account cap

Tenant `t1` runs 5 chains over every chain type that lists the middleware, and the account `openai` runs 60 over the chain types whose chains call it, from every tenant. One middleware owns both limits, since a create runs one gate.

- A chain that calls the account waits at `limits:tenant:t1` until its tenant has room, then at `limits:openai` until the account has room, holding its tenant's place meanwhile.
- `limits_slot` holds a row per place a chain holds; a release deletes the chain's rows and moves on the tenant's waiting chains, then admits the account's.
- `limits_lock` holds a row per tenant and one for the account, locked tenant first, so the middleware's writes cannot deadlock.

## Admission in a job

A limit whose shared row stays out of the application's transactions, for chain types created in long or busy ones. Queuert runs every hook in the transaction that triggers it; moving the work to a job is the middleware's choice.

- A create always waits at the gate, and a create or a release only creates an admit chain through the application's client, passed to the middleware as `enqueue`.
- The admit chain's type lists the middleware too, so its completion runs `onRelease` in the worker's own short transaction: the middleware locks its row, counts its slots and admits the gate's next chains that fit.
- A release deletes only the chain's own slot row, so the application's transactions lock nothing shared.
- Every chain waits for a worker hop, even with room free, and an application that runs no worker for the admit type admits nothing.
- One admit chain per create and per release. As ordinary job rows, one per release cost 4.8 times today's WAL per limited chain in the exploration's lab.

## Fairness across tenants

The tenant with the longest wait goes next under a shared total, not the highest priority overall. The middleware keeps its own queue table with a turn per tenant, and admits from it in place of the gate's claim order. Described here, not prototyped.

## Quirks

- The examples assume `READ COMMITTED`: under `REPEATABLE READ`, a row locked only to take turns leaves the usage read from an older snapshot, as slice 2's identity lock does.
- A cap over every chain type of a tenant holds a lock row per tenant, so the tenant's creates and releases take turns across those types.

## Docs

A guide under Timing and load: what a chain middleware is, queuert's built-ins, and these as recipes, each one runnable from `examples/`.

## Tests

The examples run under `pnpm examples`, each with a check that a limit is never exceeded under concurrent creates and completes.

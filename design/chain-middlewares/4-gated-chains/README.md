# Slice 4: gated chains

A pending chain may be gated until something admits it. The gate is a string on the head row, not an entity: nothing opens or closes it. An application uses it alone, and [slice 5's](../5-admission/README.md) middlewares build on it. [api.ts](api.ts) declares it and [use-cases.ts](use-cases.ts) uses it.

## Behaviour

- `createChain({ gate: "onboarding:t1" })` creates the chain gated. `chain.gate` is the gate, or `null` once admitted or when it was never gated.
- A gated head stays `pending`, even when it is due with incomplete blockers. The claim never takes it.
- `admit({ ids, ...txCtx })` clears the gate of at most 100 chains, checked at runtime, locking their heads in ID order, and returns the chains it admitted. A chain that is not gated or no longer exists is left out.
- Admission is never revoked. An admitted chain is not gated again while it is scheduled later, retrying or blocked.
- Only heads are gated; continuations never are.
- `listChains({ gate })` reads a gate's chains in the claim's order, the highest priority first, then the earliest due, so the next to admit comes first. It takes no other order. `countChains` takes `gate`.

## Use case

A tenant's exports wait until its onboarding completes. A create reads the tenant row `FOR SHARE` and creates the export with `gate: "onboarding:t1"` while the tenant is not onboarded. Onboarding's last step updates the tenant row, lists one page of the gated exports in the claim's order and admits them; while more are gated, it continues with a step that admits the next page and continues itself. The shared read and the update order the two, so no export is left gated.

## Data

| Change            | Where                                                              |
| ----------------- | ------------------------------------------------------------------ |
| `chain_gate`      | head row, `null` when not gated                                    |
| `chain_gate_idx`  | `(chain_gate, priority DESC, scheduled_at)` on gated heads         |
| `job_pending_idx` | gains `chain_gate IS NULL`, and the claim gains the same predicate |

The gated index holds only gated heads, so a claim and a complete add nothing to it; the cost is the admit, one non-HOT write of the head.

## Rules for the change

- Every other read of the pending index, such as the per-level and delay reads around `startJobAttempts`, gains the predicate too, or the planner may stop using the index.
- The claim must keep its generic plan: check `pg_prepared_statements.generic_plans` on the real `startJobAttempts` by hand. A sketch of the claim is not enough.
- Rebuilding `job_pending_idx` with the new predicate runs on the user's table. Measure it in the schema-migration benchmark.

## Tests

- Conformance: a gated due head is never claimed; `admit` makes it claimable; `admit` of a chain that is not gated; a gated head with incomplete blockers; list and count by gate in the claim's order.
- The onboarding use case as an example.

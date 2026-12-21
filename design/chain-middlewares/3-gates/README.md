# Slice 3: gates

A pending chain has `gates`, the names of the middlewares holding it back. While it has any, its head's job status is `gated`, which the claim never takes, so the claim's query, `job_pending_idx` and its generic plan stay as they are. Nothing public gates a chain yet: slice 4's middlewares do, on the state adapter's internal methods.

## API

- `gates: string[]` on a pending chain; `"gated"` in the job status union, its filters, the dashboard and state metrics.
- Internal: `createJobs` with `gates`; `removeChainGates({ gate, chainIds })`, returning the chains it removed the gate from.

## Data

- `chain_gates` on the head job: `text[]` in PostgreSQL, JSON in SQLite, empty when not gated.
- `gated` in the job status CHECK: PostgreSQL `NOT VALID` then `VALIDATE`; SQLite rebuilds `job`. One schema version and fence bump.
- A gated head's blockers count in `blockers_remaining` as a pending one's do, so an admitted head with incomplete blockers is blocked by the step after claim.
- A workerless `continueWith` on a gated head throws.

## Done when

- [ ] Conformance: a gated due head is never claimed; removing the last gate makes it claimable and notifies; removing one of two leaves it gated; a gate not on the chain is left out of the result; a gated head with incomplete blockers is blocked after it is admitted.
- [ ] `pg_prepared_statements.generic_plans` for `startJobAttempts` checked by hand, unchanged.
- [ ] The migration measured in the schema-migration benchmark.
- [ ] Dashboard and state metrics show `gated`; a changeset, major.

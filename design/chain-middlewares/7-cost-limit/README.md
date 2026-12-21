# Slice 7: userland cost limit

A chain's CPU and GPU against its tenant's plan and the cluster's capacity, in the application's tables. A chain that fits is created admitted, one that does not gated. A completion creates a `cost/release` chain, the example's own job type, whose job frees its row and admits the waiting chains that fit, in claim order read from core; its room stays taken until the release runs.

## API

- `createCostMiddleware({ stateAdapter })`, async, PostgreSQL. `client.middlewares.cost.admit()` admits after a plan or the capacity was raised; `costJobTypes` and `createCostProcessors({ client })` carry the release, which runs `client.middlewares.cost.release({ chainIds })`.
- Composes with debounce: `middlewares: [cost, debounce]`, debounce last; the head runs once neither holds it. A create debounce merges into its pending chain comes back `created: false` and takes no room.
- A create locks the cluster row and every plan before one `next`.

## Data

- `cost_cluster`, `cost_plan`, `cost_usage`, by the application's own migrations.

## Done when

- [ ] An example under `examples/`: a tenant over its plan waits; a completion admits the next by priority.
- [ ] A recipe in the middlewares guide, pointing at the example.

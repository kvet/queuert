# Slice 8: userland cost limit

A chain's CPU and GPU against its tenant's plan and the cluster's capacity, in the application's tables. A chain that fits is created admitted, one that does not gated; a release frees its row and admits the waiting chains that fit, in claim order, which the priority and reschedule wrappers keep current.

## API

- `createCostMiddleware({ stateAdapter })`, async, PostgreSQL. `client.middlewares.cost.admit()` admits after a plan or the capacity was raised.
- Composes with debounce: `middlewares: [debounce, cost]`, the head runs once neither holds it.

## Data

- `cost_cluster`, `cost_plan`, `cost_usage`, by the application's own migrations.

## Done when

- [ ] An example under `examples/`: a tenant over its plan waits; a completion admits the next by priority.
- [ ] A recipe in the middlewares guide, pointing at the example.

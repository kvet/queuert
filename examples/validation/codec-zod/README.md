# Bidirectional codec with Zod

Zod 4 codec adapter — carries a `Date` through job inputs and outputs while storing it as an ISO string, so handlers and client reads see runtime types and the database stays JSON-safe. It also describes its job types for the dashboard.

## Running

```bash
pnpm install
pnpm --filter example-validation-codec-zod start
```

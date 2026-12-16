# Runtime validation with Standard Schema

`defineJobTypes` with Zod, Valibot and ArkType schemas, one slice per library: each schema validates every write, the slices reference each other by name and by input shape, and the client describes their job types for the dashboard from the schemas' JSON Schema.

## Running

```bash
pnpm install
pnpm --filter example-validation-standard-schema start
```

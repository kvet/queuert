---
"queuert": minor
---

`defineJobTypes` accepts a Standard Schema, such as a Zod, Valibot or ArkType schema, in place of any `typed<T>()`, so a job type validates its values at runtime without a validation adapter. A schema validates every write, the value stored for an `input` or `output` is its output, and reads return what was stored without validating it again.

- `input`, `output`, `continueWith` and `blockers` each take `typed<T>()` or a Standard Schema, mixed freely; a schema must validate synchronously, and one whose input and output types differ is a type error.
- A schema that rejects unknown keys, such as `z.strictObject`, works as a `continueWith` or `blockers` reference by name.
- `describeJobType` gives a schema's JSON Schema when it implements Standard JSON Schema, and reads the references of `continueWith` and `blockers` schemas from theirs, so the dashboard draws steps and dependencies for these job types.
- A job type that declares no `continueWith` or no `blockers` is described with an empty list for it, so the dashboard draws a `typed<T>()` job type that declares neither as a step.

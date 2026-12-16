---
"queuert": major
---

`defineJobTypes` takes its definitions as a value instead of a type argument, with every type the runtime cannot read wrapped in `typed<T>()`, and returns a registry that knows its job types at runtime and describes which are entry types and which declare an output.

- Breaking: write `defineJobTypes({ "send-email": { entry: true, input: typed<{ to: string }>(), output: typed<{ sent: true }>() } })` in place of `defineJobTypes<{ "send-email": { entry: true; input: { to: string }; output: { sent: true } } }>()`; `continueWith` and `blockers` keep their reference syntax inside `typed<T>()`, such as `continueWith: typed<{ typeName: "a" | "b" }>()`.
- Breaking: job types of other slices are passed as `defineJobTypes(definitions, { external: typed<typeof otherJobTypes>() })` (or a tuple of slices) in place of the second type argument.
- Breaking: a `defineJobTypes` registry checks at runtime that a chain starts from an entry type, that a continuation or blockers come from a job type that declares them and that stored values are JSON-serializable, throwing `JobTypeValidationError`; a type name it does not declare throws `UnknownJobTypeError`, as does one no merged slice declares, and a type name two merged slices declare throws `DuplicateJobTypeError`.
- Breaking: the `JobTypeDefs` type helper is removed.
- Mistakes in a definition are reported on the job type that has them, such as an unknown property, a value that is neither `typed<T>()` nor a Standard Schema or an `entry` widened to `boolean`, and `defineJobTypes` throws for them when called from JavaScript.
- New exports: `typed` and `Typed`.

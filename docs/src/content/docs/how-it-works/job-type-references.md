---
title: Job type references
description: Job type definition patterns and type hierarchy.
sidebar:
  order: 6
---

A job type can reference other job types in two ways, by name or by input shape, and the two combine freely.

## Reference modes

### Nominal reference (by typeName)

A nominal reference names the job type, or a union of names:

```typescript
{
  typeName: "step2" | "step2_alt";
}
```

### Structural reference (by input)

A structural reference names an input shape and matches every job type whose input matches it:

```typescript
{ input: { b: boolean } | { c: string } }
```

When several job types match, the caller picks one at runtime.

## Application

### Continuation (`continueWith`)

`continueWith` lists the job types a job can continue to, using either mode or a union of both, as a type passed to `typed<T>()`:

```typescript
continueWith: typed<{ typeName: "step2" | "step2_alt" } | { input: { c: boolean } }>();
```

Structural references loosen the coupling: a router does not need to know every handler by name.

```ts
const jobTypes = defineJobTypes({
  router: {
    entry: true,
    input: typed<{ path: string }>(),
    continueWith: typed<{ input: { payload: string } }>(),
  },
  "handler-a": {
    input: typed<{ payload: string }>(),
    output: typed<{ resultA: string }>(),
  },
  "handler-b": {
    input: typed<{ payload: string }>(),
    output: typed<{ resultB: number }>(),
  },
});
```

### Blockers

`blockers` lists the job types that must complete before the job runs. It is a tuple type passed to `typed<T>()`, with two kinds of position.

A fixed position takes exactly one blocker matching the reference:

```typescript
blockers: typed<[{ typeName: "auth" }, { typeName: "validate" }]>();
```

A rest position takes zero or more blockers matching the reference:

```typescript
blockers: typed<[{ typeName: "auth" }, ...{ typeName: "validator" }[]]>();
```

With a structural reference, any entry job type with a matching input shape fills the position. Here `aggregate` accepts any number of blockers whose input has `{ url: string }`, so both `fetch-a` and `fetch-b` qualify:

```ts
const jobTypes = defineJobTypes({
  "fetch-a": {
    entry: true,
    input: typed<{ url: string }>(),
    output: typed<{ data: string }>(),
  },
  "fetch-b": {
    entry: true,
    input: typed<{ url: string }>(),
    output: typed<{ data: string }>(),
  },
  aggregate: {
    entry: true,
    input: typed<null>(),
    output: typed<{ combined: string[] }>(),
    blockers: typed<[...{ input: { url: string } }[]]>(),
  },
});
```

### Blocker output typing

`job.blockers` outputs are typed from the reference: a nominal reference gives the output type of the named job types, a structural one the union of the output types of every match. Below, `auth.output` is `{ userId: string }` and `validate.output` is `{ valid: boolean }`:

```ts
const jobTypes = defineJobTypes({
  auth: {
    entry: true,
    input: typed<{ token: string }>(),
    output: typed<{ userId: string }>(),
  },
  validate: {
    entry: true,
    input: typed<{ data: unknown }>(),
    output: typed<{ valid: boolean }>(),
  },
  process: {
    entry: true,
    input: typed<{ action: string }>(),
    output: typed<{ done: boolean }>(),
    blockers: typed<[{ typeName: "auth" }, { typeName: "validate" }]>(),
  },
});

const processors = createProcessors({
  client,
  jobTypes,
  processors: {
    process: {
      attemptHandler: async ({ job, applyJobOutcome }) => {
        const [auth, validate] = job.blockers;
        await withTxHooks(async (txHooks) =>
          db.transaction(async (tx) =>
            applyJobOutcome({
              tx,
              txHooks,
              output: { done: auth.output.userId !== "" && validate.output.valid },
            }),
          ),
        );
      },
    },
  },
});
```

## Structural matching semantics

`{ input: Type }` finds every job type whose input matches. Several implementations can share an input contract, and the caller chooses the implementation when it calls `continueWith`.

## Validation

With `defineJobTypes`, references are checked at compile time; at runtime it rejects a continuation to a job type its slice does not define, and a continuation or blockers for a job type that declares none. With `createJobTypes` references are validated at runtime as its schemas declare them, and an invalid reference throws `JobTypeValidationError` ([Validation](/queuert/integrations/validation/)).

## Runtime description

Besides checking references, a registry built with `createJobTypes` can describe them at runtime, so tools that draw a registry, such as the dashboard's steps, map and timeline, can read them. Its optional `describeJobType(typeName)` callback returns whether the job type is an entry type, its input schema, its output schema or `null` when it declares none, the references it can continue to and its blocker positions in order. Schemas are JSON Schema, and `true` stands for one the adapter cannot express.

A reference keeps the form the type declares: `{ typeName }` for each name, or `{ input }` with the input's JSON Schema for a reference by input shape, which carries no names because only the declared types can tell which job types an input fits. A validation adapter reads all of it from the schemas it already holds, and the [validation conformance cases](/queuert/integrations/validation/custom/#conformance) check that the description agrees with what the adapter validates.

`client.describeJobTypes()` returns a description of every job type of the client, with the fields its slice can tell. A `defineJobTypes` slice tells whether a job type is an entry type and whether it declares an output (`true` for its schemas, which exist only in its types) but leaves out its references; a slice without `describeJobType`, or a description that throws, gives only the name. Tools such as the dashboard draw steps only for job types described with their references.

Continuation patterns are in [Chain patterns](/queuert/guides/chain-patterns/) and fan-out and fan-in in [Job blockers](/queuert/guides/job-blockers/); [Chain model](../chain-model/) covers the chain structure.

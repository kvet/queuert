---
"queuert": major
"@queuert/dashboard": minor
---

Registries built with `defineCustomJobTypes` can describe their job types at runtime, and the dashboard draws them: a map of every chain type on the home page, each chain type's steps with health per step, and a timeline of every chain run.

- `defineCustomJobTypes` takes an optional `describeJobType(typeName)` that returns whether a job type is an entry type, its input and output schemas as JSON Schema, its `continueWith` references and its blocker positions, each reference by name or by input shape with that shape's JSON Schema. The validation conformance cases check that an adapter's description agrees with what it validates; an adapter that describes none of its job types still passes.
- Breaking: `JobTypes` has a new required `describeJobType` member, so code that builds a `JobTypes` object by hand must add it; registries from `defineCustomJobTypes`, `defineJobTypes` and merged slices have it.
- Breaking: the validation conformance context requires a `continuations.buildUnion` builder, and takes an optional `blockers.buildPrefixedRest` for schema libraries with a tuple that has a rest element.
- `client.describeJobTypes()` returns a description of every job type, typed by the client's own job type names, with the fields its slice can tell, down to the name alone for a slice without `describeJobType` or a description that throws; descriptions that throw are logged in one `job_type_description_error` warning, once per job type. New exported types: `JobTypeDescription`, `JobTypeReferenceDescription` and `JsonSchema`.
- Dashboard: the home page's lists of the types that need attention and the busiest give way to a zoomable map of chain types with their health, compact steps and dependencies; clicking a chain type focuses it between the chain types it waits on and those it unblocks, with its steps linking to their job lists, and double-clicking it or its **open ›** link opens its chains. The filter and problem choices lay out only what matches, and a narrow screen shows a list.
- Dashboard: the map's **Types** checkbox adds each step's input and output types.
- Dashboard: the Steps of the chain and job lists link to the chain type on the map with **On map ›**, and a job list's Steps link to the chains of each chain type they show.
- Dashboard: the chain and job lists of a described type open with its steps and their health; the type lists include declared types with no rows yet and tag stored names the job types no longer declare.
- Dashboard: chain detail gains a **Run** timeline, and job detail links to its row with **Open full run** (`?job=`).
- Dashboard: the steps show the input and output schemas of the hovered step, a by-input blocker shows the shape it accepts, and job detail shows the job type's schemas above its input and output.

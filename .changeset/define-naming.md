---
"queuert": major
---

`createJobTypes`, which builds a job type registry from validation and codec callbacks, is renamed to `defineCustomJobTypes`, so both ways to declare job types are named `define*`. Existing calls need only the new name.

- Breaking: `createJobTypes` is renamed to `defineCustomJobTypes`. `defineJobTypes` keeps its name.

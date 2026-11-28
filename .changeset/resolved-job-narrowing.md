---
"queuert": patch
---

Jobs read with `getJob`, `getJobs`, `listJobs`, `listBlockedJobs` and `listWorkerJobs` narrow by `typeName`, and a continuation that can wait for blockers is typed as possibly blocked.

- A job read without a `typeName` is a union with one member per job type, so `if (job.typeName === "…")` narrows its `input` and `output` and lets it take an `output` or `continueWith` outcome.
- `continuedTo.status` is `"blocked" | "pending"` when the continuation's job type declares blockers, and `"pending"` otherwise.

---
"queuert": patch
---

A worker runner whose worker lost its lease registers it again right away. It takes over the row of its own last registration even while that row's lease is still live in database time, instead of failing with `WorkerAlreadyLiveError` until the lease expired, which after a machine sleep could leave the worker down for minutes ([#11](https://github.com/kvet/queuert/issues/11)).

- After a lost lease the worker runner registers again without waiting for `recoveryBackoffConfig`.
- `recoveryBackoffConfig` grows only with failed registrations in a row and resets once the worker registers, so an idle worker no longer climbs to `maxDelayMs` across lease losses.
- The delay after a failed main-loop iteration resets once an iteration completes, not only once it starts a job, so an idle worker that recovered from a database outage backs off from `initialDelayMs` again on its next error.
- A live row registered by another worker runner under the same id still fails the registration with `WorkerAlreadyLiveError`.

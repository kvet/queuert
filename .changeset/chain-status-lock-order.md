---
"queuert": major
"@queuert/postgres": major
"@queuert/sqlite": major
"@queuert/dashboard": major
---

A chain is now `pending` until it starts, which a claim of its head, a create that blocks its head or a continuation does, `running` until its last job completes, then `completed`. A job is `blocked` when it comes due while a blocker chain has not completed, and `pending` again once its last blocker completes. Every write that changes a chain locks its head first and a blocker's head before its dependents' heads, so an outcome no longer deadlocks against a priority change, an unblock or a locked read of the same chain, and two batches that complete blockers of the same dependents no longer deadlock on them. Code that switches over `ChainStatus` needs the `pending` case, and a `status: "running"` filter does not match `pending` chains.

- `ChainStatus` and `StateChainStatus` gain `pending`; overdue matches every chain that has not completed.
- A job with blockers that is scheduled later stays `pending` until it comes due, and the worker that claims it then blocks it, without counting an attempt, if a blocker has still not completed.
- `jobBlocked` and the `queuert.job.blocked` metric fire when a job becomes `blocked`, at create, continue or when a worker blocks it, and no longer for a job created scheduled later; `jobUnblocked` and `queuert.job.unblocked` fire only when a `blocked` job becomes `pending`.
- `deduplication.scope: "running"` is renamed to `"incomplete"` and matches every chain that has not completed.
- Chain filters with `orderBy: "dueSince"` take no `status`, `completed` chains sort only by `completedAt`, and `listChains` and `countChains` throw for a `status` or `orderBy` outside those combinations.
- `deleteChains` deletes a chain together with the chains it waits on in one call, and refuses a chain that a job outside the call references as a blocker.
- On PostgreSQL every statement that locks several chain heads, locked reads and `setChainPriorities` included, locks them by blocker level, computed through the whole blocker graph, then by ID, so a locked read of a blocker together with a chain waiting on it no longer deadlocks with that blocker's completion.
- Processes still on 0.19 report `pending` chains as `completed` once the schema migrates, so replace readers such as dashboards together with the workers.
- Custom state adapters: `createJobs` creates `pending` chains, `startJobAttempts` moves a claimed head's chain to `running`, `continueJobs` sets `running`; `addJobsBlockers` blocks only a job that is due and moves a blocked head's `pending` chain to `running`; the new `blockJobs` moves claimed jobs whose blockers have not all completed to `blocked`, restoring their attempt; `unblockJobs` counts down every dependent that has not completed, returns `unblocked` with each entry when it moved the job from `blocked` to `pending`, moves only `blocked` jobs to `pending` and leaves chain status alone; completing, continuing, rescheduling, reclaiming, `blockJobs` and `unblockJobs` lock chain heads before other jobs; `unblockJobs` takes `blockedByChainIds`, every chain one `completeJobs` call completed, and locks all their dependents' heads in one statement; `getChainTails` loses `lockBlockers`; `deleteChains` takes its own locks and returns each chain with `referenced`, deleting nothing when any is referenced; `blocking` leaves `StateChainInfo` and `completeJobs` returns it with each completed job.
- The PostgreSQL migration adds `chain_tail_id` to the job table, widens the `chain_status` check to the three statuses, adds `chain_pending_idx`, rebuilds `chain_due_idx` over every chain that has not completed, makes blocked jobs scheduled later `pending`, and backfills each chain's tail and status in batches.
- The SQLite migration rebuilds the job table in one transaction, so other writers wait until it commits: it adds `chain_tail_id`, widens the `chain_status` check, adds `chain_pending_idx`, rebuilds `chain_due_idx`, makes blocked jobs scheduled later `pending` and fills in each chain's tail and status.
- `queuert.job.attempt.batch_size` and the `queuert.job_type.processing` gauge count only the claimed jobs that run, not the ones the block step blocked.
- The dashboard filters and counts chains by the three statuses.
- The PostgreSQL and SQLite `003_schema_v3` migrations were amended in place after the prereleases, so a database that already ran a prerelease `003_schema_v3` has to be recreated.

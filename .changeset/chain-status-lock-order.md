---
"queuert": major
"@queuert/postgres": major
"@queuert/sqlite": major
"@queuert/dashboard": major
---

A chain's status now tells whether it has started and whether it waits on a blocker: a chain is `pending` until its head starts an attempt, `blocked` while its current job waits on a blocker chain, `running` once it has started, and `completed` at the end. Every write that changes a chain locks its head first and a blocker's head before its dependents' heads, so an outcome no longer deadlocks against a priority change, an unblock or a locked read of the same chain, and two batches that complete blockers of the same dependents no longer deadlock on them. Code that switches over `ChainStatus` needs the new cases, and a `status: "running"` filter no longer matches chains that have not started or are blocked.

- `ChainStatus` and `StateChainStatus` gain `pending` and `blocked`; overdue matches every chain that has not completed.
- `deduplication.scope: "running"` is renamed to `"incomplete"` and matches every chain that has not completed.
- Chain filters with `orderBy: "dueSince"` take no `status`, `completed` chains sort only by `completedAt`, and `listChains` and `countChains` throw for a `status` or `orderBy` outside those combinations.
- `deleteChains` deletes a chain together with the chains it waits on in one call, and refuses a chain that a job outside the call references as a blocker.
- A locked read of several chains, and `setChainPriorities` over several chains, still lock their heads in ID order, so one that includes a blocker together with a chain waiting on it can deadlock with that blocker's completion; retry it.
- Processes still on 0.19 report `pending` and `blocked` chains as `completed` once the schema migrates, so replace readers such as dashboards together with the workers.
- Custom state adapters: `createJobs` creates `pending` chains, `startJobAttempts` moves a claimed head's chain to `running`, `continueJobs` sets `running`, `addJobsBlockers` sets `blocked`, and `unblockJobs` moves a chain back to `pending` or `running`; completing, continuing, rescheduling, reclaiming and unblocking lock chain heads before other jobs; `unblockJobs` takes `blockedByChainIds`, every chain one `completeJobs` call completed, and locks all their dependents' heads in one statement; `getChainTails` loses `lockBlockers`; `deleteChains` takes its own locks and returns each chain with `referenced`, deleting nothing when any is referenced; `blocking` leaves `StateChainInfo` and `completeJobs` returns it with each completed job.
- The PostgreSQL migration adds `chain_tail_id` to the job table, widens the `chain_status` check to the four statuses, adds `chain_pending_idx` and `chain_blocked_idx`, rebuilds `chain_due_idx` over every chain that has not completed and backfills each chain's tail and status in batches.
- The SQLite migration rebuilds the job table in one transaction, so other writers wait until it commits: it adds `chain_tail_id`, widens the `chain_status` check, adds `chain_pending_idx` and `chain_blocked_idx`, rebuilds `chain_due_idx` and fills in each chain's tail and status.
- The dashboard filters and counts chains by all four statuses.

# Slice 1: blocked on jobs only

Chains lose the `blocked` status that bba071a0 added; `blocked` stays on jobs. A transition caused only by time passing has no write of its own, so the claim makes it. [api.ts](api.ts) declares core's chains and jobs as they are after this slice, aligned with core's client, and [use-cases.ts](use-cases.ts) uses them.

## Behaviour

- A chain is `pending` until a worker takes its head job, `running` until its last job completes, then `completed`. A due head whose type no worker runs stays `pending`.
- A job is `pending` while it is not due, or due and waiting for a worker. It is `blocked` when it came due while a blocker chain had not completed. Once its last blocker completes it is `pending` again and claimable.
- `createChain` and `continueWith` with incomplete blockers and no later schedule write the job `blocked` at once, and a create makes its chain `running`. With a later schedule the job is `pending` with `blockers_remaining` above 0.
- **Claim.** Workers claim every due `pending` row with `SKIP LOCKED` from the pending partial index, as today. In the same `UPDATE`, a row with `blockers_remaining` above 0 becomes `blocked`: no attempt is counted, no attempt token is given and no handler runs. Any other row becomes `running`. A claimed head moves its chain from `pending` to `running` either way. The claim reports the rows it blocked, so a worker whose batch was all blocked claims again instead of sleeping. Only the `SET` gains a `CASE`; the scan, the index and the PostgreSQL generic plan stay.
- **Unblock.** A blocker chain that completes decrements `blockers_remaining` on every incomplete dependent, blocked or not, since a pending dependent not due yet would otherwise stay blocked once it comes due. A blocked job that reaches 0 goes back to `pending`. No head's `chain_status` changes.

## Data

| Change              | Where                                                      |
| ------------------- | ---------------------------------------------------------- |
| `chain_status`      | head row: `pending`, `running` or `completed`              |
| `chain_blocked_idx` | dropped: blocked chains are read through `job_blocked_idx` |

Migration 003 and the changeset `chain-status-lock-order.md` are unreleased, so this slice amends them instead of adding a migration. Heads stored with `chain_status = 'blocked'` become `running` when their head was claimed or created due, and `pending` when scheduled later. Blocked jobs scheduled later become `pending`.

## Surface

- `ChainStatus` and `StateChainStatus` lose `blocked`. Chain filters and the dashboard's chain status filters and counts follow.
- The state adapter's claim returns the rows it blocked next to the rows it started.
- The vocabulary in `code-style.md` and `docs-style.md`, the glossary and the chain model page list three chain statuses.

## Tests

- Conformance: a claim that takes a due job with incomplete blockers blocks it without an attempt; a batch that was all blocked claims again; unblock of a pending job not due yet; create and continue with blockers, with and without a later schedule.
- Migration specs for the blocked heads and the blocked jobs scheduled later, on PostgreSQL and SQLite.
- The pending index's generic plan is unchanged.

/*
 * Chains that reschedule themselves, on slice 2's deduplication middleware. Each run creates the
 * next in the transaction that completes it. Built-in cleanup and built-in state metrics are
 * written the same way. Every invalid call is marked `@ts-expect-error`.
 */

import {
  type AttemptContext,
  type DefinitionsOf,
  type StateAdapter,
  createClient,
  defineJobTypes,
  typed,
} from "../2-chain-middlewares/api.ts";
import { createDeduplicationMiddleware } from "../2-chain-middlewares/middlewares.ts";
import { type Rule, nextDue } from "./recurrence.ts";

type Sql = <T>(strings: TemplateStringsArray, ...values: unknown[]) => Promise<T[]>;
type TxContext = { sql: Sql };

declare const stateAdapter: StateAdapter<TxContext>;

// ---------------------------------------------------------------------------------------------
// 1. One middleware for every recurring chain type: an incomplete run under the key comes back
// ---------------------------------------------------------------------------------------------

const recurrence = createDeduplicationMiddleware({ name: "recurrence" });

const jobTypes = defineJobTypes({
  "queuert/cleanup": {
    entry: true,
    input: typed<{ dueAt: string; everyMs: number; retentionMs: number }>(),
    middlewares: [recurrence],
  },
  "queuert/state-metrics": {
    entry: true,
    input: typed<{ dueAt: string; everyMs: number }>(),
    middlewares: [recurrence],
  },
  "send-digest": {
    entry: true,
    input: typed<{ userId: string; dueAt: string }>(),
    middlewares: [recurrence],
  },
});

type Definitions = DefinitionsOf<typeof jobTypes>;

const client = createClient({ stateAdapter, jobTypes });

// ---------------------------------------------------------------------------------------------
// 2. Built-in cleanup: created at boot, each run creates the next after completing
// ---------------------------------------------------------------------------------------------

/**
 * At boot, and on every boot. While a run is pending or running the create gets it back, so a
 * boot never adds a second run and a redeploy keeps the timer. Two processes booting at once make
 * one run: the identity key is locked before deduplication reads.
 */
export const startCleanup = async (options: { everyMs: number; retentionMs: number }) =>
  stateAdapter.withTransaction(async (txCtx) => {
    const dueAt = nextDue(options, new Date());
    const run = await client.createChain({
      ...txCtx,
      typeName: "queuert/cleanup",
      input: { dueAt: dueAt.toISOString(), ...options },
      identityKey: "queuert/cleanup",
      schedule: { at: dueAt },
    });
    run.deduplicated satisfies boolean;
    return run;
  });

export const cleanup = async ({
  job,
  applyJobOutcome,
}: AttemptContext<Definitions, "queuert/cleanup", TxContext>) => {
  // ... delete completed chains older than `retentionMs`, a batch per transaction ...

  await stateAdapter.withTransaction(async (txCtx) => {
    await applyJobOutcome({ ...txCtx, output: null });
    // The run is completed in this transaction now, so deduplication lets its successor through.
    // From now: due times missed while the run was late are skipped.
    const rule: Rule = { everyMs: job.input.everyMs };
    const dueAt = nextDue(rule, new Date());
    await client.createChain({
      ...txCtx,
      typeName: "queuert/cleanup",
      input: { ...job.input, dueAt: dueAt.toISOString() },
      identityKey: "queuert/cleanup",
      schedule: { at: dueAt },
    });
  });
};

// ---------------------------------------------------------------------------------------------
// 3. A digest per user: one key per user, every missed due time gets its run
// ---------------------------------------------------------------------------------------------

const digestRule: Rule = { everyMs: 24 * 60 * 60 * 1000 };

export const sendDigest = async ({
  job,
  applyJobOutcome,
}: AttemptContext<Definitions, "send-digest", TxContext>) => {
  // ... send the digest ...

  await stateAdapter.withTransaction(async (txCtx) => {
    await applyJobOutcome({ ...txCtx, output: null });
    // From the run's own due time: a run late by two days creates one already due, and so on
    // until it passes now.
    const dueAt = nextDue(digestRule, new Date(job.input.dueAt));
    await client.createChain({
      ...txCtx,
      typeName: "send-digest",
      input: { userId: job.input.userId, dueAt: dueAt.toISOString() },
      identityKey: `digest:${job.input.userId}`,
      schedule: { at: dueAt },
    });
  });
};

// ---------------------------------------------------------------------------------------------
// 4. Find and stop a recurrence by its identity key
// ---------------------------------------------------------------------------------------------

/** The newest run: the pending or running one, or the last completed. One index read. */
export const digestOf = async (userId: string) => {
  const [newest] = (
    await client.listChains({ identityKey: `digest:${userId}`, typeName: "send-digest", limit: 1 })
  ).items;
  return newest;
};

/**
 * Deletes the incomplete run. A run deleted while it runs fails to complete, so it creates no
 * successor. Resume is the boot create.
 */
export const stopDigest = async (userId: string) =>
  stateAdapter.withTransaction(async (txCtx) => {
    const [newest] = (
      await client.listChains({
        ...txCtx,
        identityKey: `digest:${userId}`,
        typeName: "send-digest",
        limit: 1,
      })
    ).items;
    if (newest && newest.status !== "completed") {
      await client.deleteChains({ ...txCtx, ids: [newest.id] });
    }
  });

// ---------------------------------------------------------------------------------------------
// 5. What does not compile
// ---------------------------------------------------------------------------------------------

export const invalid = async (txCtx: TxContext) => {
  // A recurring chain type's create names its recurrence.
  // @ts-expect-error
  await client.createChain({
    ...txCtx,
    typeName: "queuert/state-metrics",
    input: { dueAt: new Date().toISOString(), everyMs: 60_000 },
  });
};

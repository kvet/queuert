/* Slice 1: read locks the state adapter defines. */

import type * as Core from "../core.ts";

/**
 * The read locks an adapter takes, on the adapter at runtime: `lock`'s type is inferred from it,
 * and a middleware checks it, as debounce takes `"skip"` where there is one. Every adapter takes
 * `"exclusive"`, which core uses itself. An adapter whose transactions write concurrently takes
 * `"skip"`.
 */
export type ReadLocks<TReadLock extends string> = {
  readonly readLocks: readonly ("exclusive" | TReadLock)[];
};
export type ReadLockOf<TStateAdapter> =
  TStateAdapter extends ReadLocks<infer TReadLock> ? "exclusive" | TReadLock : "exclusive";

/**
 * PostgreSQL: `"exclusive"` `FOR UPDATE`; `"shared"` `FOR SHARE`, blocking writes and claims but
 * not other shared reads; `"skip"` `FOR UPDATE SKIP LOCKED`, `undefined` for a row another
 * transaction holds. No `NOWAIT`: its error aborts the transaction, and `"skip"` covers it.
 */
export type PgReadLock = "exclusive" | "shared" | "skip";
/** SQLite and in-process, one writer: `"exclusive"` takes the write lock. */
export type SqliteReadLock = "exclusive";
export type InProcessReadLock = "exclusive";

/** A lock needs the caller's transaction. Rows are locked heads first, in ID order. */
type ReadOptions<TStateAdapter extends Core.AnyStateAdapter> =
  | ({ lock?: undefined } & Partial<Core.TxContextOf<TStateAdapter>>)
  | ({ lock: ReadLockOf<TStateAdapter> } & Core.TxContextOf<TStateAdapter>);

type Job = { id: string; chainId: string; typeName: string; status: Core.JobStatus };
type Worker = { id: string; jobTypeNames: string[]; leaseExpiresAt: Date };

/**
 * Every locking read takes the adapter's locks: `getChain(s)`, `getJob(s)`, `getChainTailJob(s)`
 * and `getWorker(s)` on the client, and the state adapter's `getChains`, `getChainTails`,
 * `getJobs` and `getWorkers`. A read that locks a head and then a job, as `getJobs` does, returns
 * `undefined` under `"skip"` for an item either row of which another transaction holds.
 */
export type Client<
  TTypes extends Core.EntryTypes,
  TStateAdapter extends Core.AnyStateAdapter,
  TPending = {},
> = Omit<Core.Client<TTypes, TStateAdapter, TPending>, "getChains"> & {
  getChains: (
    options: { ids: string[] } & ReadOptions<TStateAdapter>,
  ) => Core.ModeResult<
    Core.ModeOf<TStateAdapter>,
    (Core.Chain<string, unknown, unknown, TPending> | undefined)[]
  >;
  getJobs: (
    options: { ids: string[] } & ReadOptions<TStateAdapter>,
  ) => Core.ModeResult<Core.ModeOf<TStateAdapter>, (Job | undefined)[]>;
  getChainTailJobs: (
    options: { chainIds: string[] } & ReadOptions<TStateAdapter>,
  ) => Core.ModeResult<Core.ModeOf<TStateAdapter>, (Job | undefined)[]>;
  getWorkers: (
    options: { ids: string[] } & ReadOptions<TStateAdapter>,
  ) => Core.ModeResult<Core.ModeOf<TStateAdapter>, (Worker | undefined)[]>;
};

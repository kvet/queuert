/*
 * Slice 1, blocked on jobs only: declarations only, aligned with core's client. A chain is
 * `pending`, `running` or `completed`. A job is `pending`, `blocked`, `running` or `completed`,
 * and a chain's blocked job is its current one. `use-cases.ts` uses them, and
 * `pnpm exec tsc -p design/chain-middlewares` checks that its valid calls compile and its invalid
 * ones, marked `@ts-expect-error`, do not. Later slices import this one and extend it.
 */

import { type Typed, typed } from "../../../packages/core/src/typed.ts";

export { type Typed, typed };

export type Empty = Record<never, never>;

/** A chain's status. A chain is never blocked: its current job is. */
export type ChainStatus = "pending" | "running" | "completed";

/** When a chain's head may start. */
export type Schedule = { at: Date } | { afterMs: number };

/** Queuert's chain, reduced to what the prototype reads. */
export type Chain<D, T extends keyof D> = {
  [K in T]: {
    id: string;
    typeName: K;
    input: InputOf<D, K>;
    status: ChainStatus;
    /** From -5 to 5; due chains with a higher one start first. */
    priority: number;
    /** Since when its current job is due. */
    dueSince: Date;
    createdAt: Date;
  };
}[T];

/** The status a chain filter takes, and the order each one lists in. */
export type ChainStatusOrder =
  | { status?: "pending" | "running"; orderBy?: "createdAt" }
  | { status?: undefined; orderBy: "dueSince" }
  | { status: "completed"; orderBy?: "completedAt" };

/** The chains `listChains` and `countChains` match. `from` and `to` bound the order's time. */
export type ChainFilter<TTypeName> = {
  typeName: TTypeName;
  from?: Date;
  to?: Date;
} & ChainStatusOrder;

export type ListOptions = { cursor?: string; limit?: number };

export type Page<T> = { items: T[]; nextCursor: string | null };

/**
 * A job's status. `pending` until a worker takes it, `blocked` when it came due while a blocker
 * chain had not completed, `running` while an attempt holds it, then `completed`.
 */
export type JobStatus = "pending" | "blocked" | "running" | "completed";

/** Queuert's job, reduced to what the prototype reads. The head job's id is its chain's id. */
export type Job<D, T extends keyof D> = {
  [K in T]: {
    id: string;
    chainId: string;
    typeName: K;
    /** 0 for the head job, one more for each continuation. */
    chainIndex: number;
    input: InputOf<D, K>;
    status: JobStatus;
    /** When it becomes due. */
    scheduledAt: Date;
    attempt: number;
    createdAt: Date;
  };
}[T];

/**
 * The jobs `listJobs` and `countJobs` match, and the order `listJobs` lists them in. `from` and
 * `to` bound the order's time.
 */
export type JobFilter<TTypeName> = {
  typeName: TTypeName;
  from?: Date;
  to?: Date;
} & (
  | { status?: undefined; orderBy?: "createdAt" }
  | { status: "pending" | "blocked"; orderBy?: "createdAt" | "scheduledAt" }
  | { status: "running"; orderBy?: "createdAt" | "attemptAt" }
  | { status: "completed"; orderBy?: "createdAt" | "completedAt" }
);

/** Queuert's count: it stops at the state adapter's cap and then reports `hasMore`. */
export type Count = { count: number; hasMore: boolean };

export type JobTypeValue = {
  entry?: boolean;
  input: Typed<unknown>;
  output?: Typed<unknown>;
  continueWith?: Typed<{ typeName: string }>;
  blockers?: Typed<readonly { typeName: string }[]>;
};

/**
 * Rejects properties a value's shape does not have. It always returns the shape, so editors
 * complete its properties.
 */
export type Exact<TValue, TShape> = TShape & Record<Exclude<keyof TValue, keyof TShape>, never>;

export type JobTypeDefinitionsOf<T> = {
  -readonly [K in keyof T]: {
    -readonly [P in keyof T[K]]: T[K][P] extends Typed<infer U> ? U : T[K][P];
  };
};

declare const jobTypeDefinitions: unique symbol;

export type JobTypes<TJobTypeDefinitions> = {
  readonly [jobTypeDefinitions]: TJobTypeDefinitions;
};

export type DefinitionsOf<TJobTypes> = TJobTypes extends JobTypes<infer D> ? D : never;

export declare function defineJobTypes<const T extends Record<string, JobTypeValue>>(
  jobTypes: T & { [K in keyof T]: Exact<T[K], JobTypeValue> },
): JobTypes<JobTypeDefinitionsOf<T>>;

export type JobNames<D> = keyof D & string;

export type EntryNames<D> = {
  [T in keyof D]: D[T] extends { entry: true } ? T : never;
}[keyof D] &
  string;

export type InputOf<D, T extends keyof D> = D[T] extends { input: infer I } ? I : never;

export type OutputOf<D, T extends keyof D> = D[T] extends { output: infer O } ? O : null;

/** Queuert's state adapter, reduced to opening the transactions the client's writes take. */
export type StateAdapter<TTxContext> = {
  withTransaction: <T>(fn: (txCtx: TTxContext) => Promise<T>) => Promise<T>;
};

/**
 * What a worker hands an attempt, reduced to completing its job: `applyJobOutcome` with an
 * output completes the job in the transaction of the context spread in, and a chain's last job
 * completes the chain there.
 */
export type AttemptContext<D, T extends JobNames<D>, TTxContext> = {
  job: Job<D, T>;
  applyJobOutcome: (options: { output: OutputOf<D, T> } & TTxContext) => Promise<void>;
};

/**
 * Not a union over chain types: `typeName` stays one property, so an editor completes every chain
 * type's name before the rest of the options narrow it.
 */
export type NewChain<D, T extends EntryNames<D>> = {
  typeName: T;
  input: InputOf<D, T>;
  priority?: number;
  schedule?: Schedule;
} & (D[T] extends { blockers: infer TBlockers extends readonly unknown[] }
  ? {
      /** One chain per blocker position, by id or as read or created earlier. */
      blockers: {
        readonly [K in keyof TBlockers]: {
          id: string;
          typeName?: TBlockers[K] extends { typeName: infer TTypeName } ? TTypeName : never;
        };
      };
    }
  : { blockers?: never });

/**
 * A read in a transaction, or out of one. `lock: "exclusive"` takes the transaction context and
 * locks the chain's head job until the transaction ends.
 */
export type LockableRead<TTxContext> =
  | ({ lock?: undefined } & Partial<TTxContext>)
  | ({ lock: "exclusive" } & TTxContext);

/**
 * Queuert's client conventions: an options object, the transaction context spread in, required
 * for writes and optional for reads, `list*` returning a cursor `Page`. Results are promises here;
 * the real client returns in its mode.
 */
export type Client<D, TTxContext> = {
  createChain: <T extends EntryNames<D>>(
    options: NewChain<D, T> & TTxContext,
  ) => Promise<Chain<D, T>>;
  /** A chain by id; `undefined` when no chain has the id. */
  getChain: <T extends EntryNames<D> = EntryNames<D>>(
    options: { id: string; typeName?: T } & LockableRead<TTxContext>,
  ) => Promise<Chain<D, T> | undefined>;
  /**
   * Queuert's `applyJobOutcome` on the client, reduced to `reschedule`: it sets a pending job's
   * `scheduledAt`. A chain's head job has the chain's id, so this moves a pending chain's start.
   */
  applyJobOutcome: <T extends JobNames<D> = JobNames<D>>(
    options: {
      job: { id: string; typeName?: T };
      reschedule: Schedule;
      reason?: string;
    } & TTxContext,
  ) => Promise<Job<D, T>>;
  /**
   * Sets a chain's priority on every job of the chain, locking its head first. Its pending jobs
   * are claimed in their new order from the next claim on.
   */
  setChainPriority: <T extends EntryNames<D> = EntryNames<D>>(
    options: { id: string; typeName?: T; priority: number } & TTxContext,
  ) => Promise<Chain<D, T>>;
  /** `setChainPriority` for several chains, their heads locked in id order. */
  setChainPriorities: <T extends EntryNames<D> = EntryNames<D>>(
    options: { items: { id: string; typeName?: T; priority: number }[] } & TTxContext,
  ) => Promise<Chain<D, T>[]>;
  listChains: <T extends EntryNames<D>>(
    options: ChainFilter<T> & ListOptions & Partial<TTxContext>,
  ) => Promise<Page<Chain<D, T>>>;
  /** One count per filter, in order. */
  countChains: (
    options: { filters: ChainFilter<EntryNames<D>>[] } & Partial<TTxContext>,
  ) => Promise<Count[]>;
  /** Deletes chains by id, and returns them. Missing ids are skipped. */
  deleteChains: <T extends EntryNames<D> = EntryNames<D>>(
    options: { ids: string[] } & TTxContext,
  ) => Promise<Chain<D, T>[]>;
  /** A job by id; `undefined` when no job has the id. */
  getJob: <T extends JobNames<D> = JobNames<D>>(
    options: { id: string; typeName?: T } & Partial<TTxContext>,
  ) => Promise<Job<D, T> | undefined>;
  listJobs: <T extends JobNames<D>>(
    options: JobFilter<T> & ListOptions & Partial<TTxContext>,
  ) => Promise<Page<Job<D, T>>>;
  /** One count per filter, in order. */
  countJobs: (
    options: { filters: JobFilter<JobNames<D>>[] } & Partial<TTxContext>,
  ) => Promise<Count[]>;
  /** A chain's jobs in chain order, the head first. */
  listChainJobs: (
    options: { chainId: string } & ListOptions & Partial<TTxContext>,
  ) => Promise<Page<Job<D, JobNames<D>>>>;
};

export declare function createClient<const TJobTypes extends JobTypes<any>, TTxContext>(options: {
  stateAdapter: StateAdapter<TTxContext>;
  jobTypes: TJobTypes;
}): Client<DefinitionsOf<TJobTypes>, TTxContext>;

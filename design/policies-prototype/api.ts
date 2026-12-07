/*
 * Prototype of the policy API: declarations only, no implementation. `use-cases.ts` shows how an
 * application uses it; `tsc -p design/policies-prototype` checks that the valid calls compile and
 * the invalid ones (marked `@ts-expect-error`) do not.
 *
 * Definitions are values, and their types are inferred from them: a type the runtime cannot read,
 * such as a policy's key or a job's input, is marked with typed<T>(). Nothing is written twice.
 * - defineChainPolicies({...}) declares the policies chain types share: each one's kind, queue
 *   mode, typed key and the numbers that define its behaviour (retention, delays, windows). Keys
 *   are not validated at run time. A wait queue's capacity (limits, pacing) is not here: it is
 *   stored, set by the client's setQueueLimits, so one value per environment holds for every worker.
 * - createChainPolicies is the same with runtime key validation, built by an adapter such as zod's,
 *   whose schemas stand where typed<T>() stands: as createJobTypes is for defineJobTypes.
 * - defineJobTypes({...}) works the same way: a chain type references policies by name next to its
 *   input, `queue: "per-tenant"`.
 * - A recurrence is not shared: a chain type declares itself recurring,
 *   `recurrence: { key: typed<string>() }`.
 *   Policies never name chain types, so definitions flow one way: policies → job types → client.
 * - A series runs one occurrence at a time, by its chain type's `overlap`; its schedule is data,
 *   passed to `setRecurrence`.
 * - Everything done with a policy at run time is a typed client method.
 */

// ---------------------------------------------------------------------------------------------
// typed<T>(): queuert's, as merged with value job types
// ---------------------------------------------------------------------------------------------

import { type Typed, typed } from "../../packages/core/src/typed.ts";

export { type Typed, typed };

type Untyped<T> =
  T extends Typed<infer U> ? U : T extends { parse: (value: unknown) => infer U } ? U : never;

/** Rejects properties a definition's shape does not have, and requires the ones it misses. */
type Exact<TValue, TShape> = TValue extends TShape
  ? [Exclude<keyof TValue, keyof TShape>] extends [never]
    ? TValue
    : TShape & Record<Exclude<keyof TValue, keyof TShape>, never>
  : TShape;

// ---------------------------------------------------------------------------------------------
// Policy definitions: the types the client is typed by, inferred from the values below
// ---------------------------------------------------------------------------------------------

/** A policy key is a string, typed per policy: `string`, a union of literals, a template type. */
export type PolicyKey = string;

export type QueueMode = "join" | "wait" | "debounce" | "throttle";

/** The modes where a create may get an existing chain back instead of making one. */
export type MergingQueueMode = "join" | "debounce" | "throttle";

declare const policyDefinitions: unique symbol;

export type ChainPolicies<TChainPolicyDefinitions> = {
  readonly [policyDefinitions]: TChainPolicyDefinitions;
};

/** Keys pass through unvalidated. */
export declare function defineChainPolicies<const T extends Record<string, PolicyValue>>(
  policies: T & CheckedPolicies<T, Typed<PolicyKey>>,
): ChainPolicies<PolicyDefinitionsOf<T>>;

/**
 * Keys are validated at run time, for an adapter to build on: its schemas stand where typed<T>()
 * stands, as `createZodChainPolicies` in use-cases.ts.
 */
export declare function createChainPolicies<
  TKeyMarker,
  const T extends Record<string, PolicyValue<TKeyMarker>>,
>(options: {
  policies: T & CheckedPolicies<T, TKeyMarker>;
  /** Validate a key passed for the policy and return it. Throw on failure. */
  validateKey: (policyName: string, key: unknown) => PolicyKey;
}): ChainPolicies<PolicyDefinitionsOf<T>>;

// ---------------------------------------------------------------------------------------------
// Job types: queuert's defineJobTypes value shape, plus the policies a chain type is created under
// ---------------------------------------------------------------------------------------------

/** The shared policies a chain type is created under: at most one of each kind. */
export type JobTypePolicies = { idempotency?: string; queue?: string };

export type JobTypeValue = {
  entry?: boolean;
  input: Typed<unknown>;
  output?: Typed<unknown>;
  continueWith?: Typed<{ typeName: string }>;
  blockers?: Typed<readonly { typeName: string }[]>;
  idempotency?: string;
  queue?: string;
  /**
   * The chain type is created by a schedule. `true`: one series, skipping overlaps. Otherwise
   * `key: typed<string>()` makes one series per key, such as a digest per user, and `overlap`
   * says what a due time that passes while an occurrence runs does.
   */
  recurrence?: true | { key?: Typed<PolicyKey>; overlap?: RecurrenceOverlap };
};

/**
 * What a due time that passes while the series' occurrence runs does, as Temporal's schedule
 * overlap policies. Each is decided when the occurrence ends, in the transaction that creates the
 * next one, so none needs a scheduler tick:
 * - "skip" (default): the next occurrence is due at the first due time after the end;
 * - "bufferOne": when a due time passed during the run, the next is due at once; otherwise skip;
 * - "bufferAll": every passed due time runs, one after another: the next is due at the due time
 *   after the previous occurrence's.
 * Temporal's "allowAll" and "cancelOther" start an occurrence at its due time while another runs,
 * which needs the next occurrence created when the current one starts; they come later if needed.
 */
export type RecurrenceOverlap = "skip" | "bufferOne" | "bufferAll";

/** The types the client is typed by: the values with typed<T>() replaced by T. */
type JobTypeDefinitionsOf<T> = {
  -readonly [K in keyof T]: {
    -readonly [P in keyof T[K] as P extends "recurrence" ? never : P]: T[K][P] extends Typed<
      infer U
    >
      ? U
      : T[K][P];
  } & (T[K] extends { recurrence: { key: infer R } }
    ? { recurrence: { key: Untyped<R> } }
    : T[K] extends { recurrence: object | true }
      ? { recurrence: true }
      : unknown);
};

declare const jobTypeDefinitions: unique symbol;

export type JobTypes<TJobTypeDefinitions> = {
  readonly [jobTypeDefinitions]: TJobTypeDefinitions;
};

export declare function defineJobTypes<const T extends Record<string, JobTypeValue>>(
  jobTypes: T & { [K in keyof T]: Exact<T[K], JobTypeValue> },
): JobTypes<JobTypeDefinitionsOf<T>>;

// ---------------------------------------------------------------------------------------------
// Type helpers
// ---------------------------------------------------------------------------------------------

export type JobTypeEntryNames<TJobTypeDefinitions> = {
  [T in keyof TJobTypeDefinitions]: TJobTypeDefinitions[T] extends { entry: true } ? T : never;
}[keyof TJobTypeDefinitions] &
  string;

export type ChainPolicyNames<TChainPolicyDefinitions, TKind, TMode = unknown> = {
  [N in keyof TChainPolicyDefinitions]: TChainPolicyDefinitions[N] extends { kind: TKind }
    ? TChainPolicyDefinitions[N] extends { mode: infer M }
      ? M extends TMode
        ? N
        : never
      : N
    : never;
}[keyof TChainPolicyDefinitions] &
  string;

type ChainPolicyKey<TChainPolicyDefinitions, TName> = TName extends keyof TChainPolicyDefinitions
  ? TChainPolicyDefinitions[TName] extends { key: infer K }
    ? K
    : undefined
  : never;

/** The chain types created under a policy of the given kind. */
type ChainTypeNamesUnder<TJobTypeDefinitions, TKind extends keyof JobTypePolicies, TName> = {
  [T in keyof TJobTypeDefinitions]: TJobTypeDefinitions[T] extends { [K in TKind]: TName }
    ? T
    : never;
}[keyof TJobTypeDefinitions] &
  string;

/** Queuert's ResolvedChain, reduced to what the prototype reads. */
export type ResolvedChain<TJobTypeDefinitions, TChainTypeName extends keyof TJobTypeDefinitions> = {
  [T in TChainTypeName]: {
    id: string;
    typeName: T;
    input: TJobTypeDefinitions[T] extends { input: infer I } ? I : never;
    status: "running" | "completed";
  };
}[TChainTypeName];

// ---------------------------------------------------------------------------------------------
// Checks createClient runs on the pair (job types, policies)
// ---------------------------------------------------------------------------------------------

type HasPolicies = { idempotency: string } | { queue: string };

type InvalidPolicyReferences<TJobTypeDefinitions, TChainPolicyDefinitions> = {
  [T in keyof TJobTypeDefinitions]: TJobTypeDefinitions[T] extends HasPolicies
    ? | (TJobTypeDefinitions[T] extends { idempotency: infer N }
          ? N extends ChainPolicyNames<TChainPolicyDefinitions, "idempotency">
            ? never
            : `chain type "${T & string}": "${N & string}" is not an idempotency policy`
          : never)
      | (TJobTypeDefinitions[T] extends { queue: infer N }
          ? N extends ChainPolicyNames<TChainPolicyDefinitions, "queue">
            ? never
            : `chain type "${T & string}": "${N & string}" is not a queue policy`
          : never)
      | (T extends JobTypeEntryNames<TJobTypeDefinitions>
          ? never
          : `chain type "${T & string}" has policies but is not an entry type`)
    : never;
}[keyof TJobTypeDefinitions];

type InvalidRecurrences<TJobTypeDefinitions> = {
  [T in keyof TJobTypeDefinitions]: TJobTypeDefinitions[T] extends { recurrence: object | true }
    ? T extends JobTypeEntryNames<TJobTypeDefinitions>
      ? TJobTypeDefinitions[T] extends HasPolicies
        ? `chain type "${T & string}": a recurring chain type takes no policies; its series runs one occurrence at a time`
        : never
      : `chain type "${T & string}" is recurring but is not an entry type`
    : never;
}[keyof TJobTypeDefinitions];

type ErrorsOf<TErrors> = [TErrors] extends [never] ? unknown : { error: TErrors };

// ---------------------------------------------------------------------------------------------
// Slices: job types and policies are each passed as one value or an array of slices, merged by
// name, as queuert's jobTypes are. A chain type may reference a policy of any slice: references
// are checked on the merged definitions, so policies need no `external`.
// ---------------------------------------------------------------------------------------------

type AnyJobTypes = JobTypes<any>;
type AnyChainPolicies = ChainPolicies<any>;

type SliceOf<T> = T extends readonly (infer S)[] ? S : T;
type JobTypeDefinitionsOfSlice<S> = S extends JobTypes<infer D> ? D : never;
type PolicyDefinitionsOfSlice<S> = S extends ChainPolicies<infer D> ? D : never;

type UnionToIntersection<U> = (U extends unknown ? (u: U) => void : never) extends (
  i: infer I,
) => void
  ? I
  : never;
type MergedOf<TUnion> = [TUnion] extends [never]
  ? Record<never, never>
  : { [K in keyof UnionToIntersection<TUnion>]: UnionToIntersection<TUnion>[K] };

export type MergedJobTypeDefinitions<T> = MergedOf<JobTypeDefinitionsOfSlice<SliceOf<T>>>;
export type MergedChainPolicyDefinitions<T> = MergedOf<PolicyDefinitionsOfSlice<SliceOf<T>>>;

/** Names declared by more than one slice. */
type DuplicateNames<
  T,
  TDefinitionsOf extends "jobTypes" | "policies",
  TSeen = never,
> = T extends readonly [infer H, ...infer R]
  ? | (keyof (TDefinitionsOf extends "jobTypes"
        ? JobTypeDefinitionsOfSlice<H>
        : PolicyDefinitionsOfSlice<H>) &
        TSeen)
    | DuplicateNames<
        R,
        TDefinitionsOf,
        | TSeen
        | keyof (TDefinitionsOf extends "jobTypes"
            ? JobTypeDefinitionsOfSlice<H>
            : PolicyDefinitionsOfSlice<H>)
      >
  : never;

// ---------------------------------------------------------------------------------------------
// Policy values: what defineChainPolicies takes, read by the runtime
// ---------------------------------------------------------------------------------------------

type AmountValue = number | Readonly<Record<string, number>>;

/**
 * A policy. Idempotency: a create with a key seen before, while its chain runs or within
 * `retentionMs` after, returns that chain. A queue, by mode, decides what a create meets when
 * chains with its key exist:
 * - "join": it gets the running chain back and nothing is created (single flight);
 * - "wait": it is created and starts once the queue's limits admit it. It holds its cost from its
 *   first attempt until it ends, blocked or waiting for a retry included;
 * - "debounce": while the key's chain has not started, a create gets it back and pushes its start
 *   to `delayMs` from now. Otherwise the create makes a chain that starts in `delayMs`;
 * - "throttle": a key gets at most `limit` chains (default 1) per `windowMs`. A create past it
 *   gets the window's latest chain back. Otherwise the create makes a chain.
 * A queue without a key is one queue for every chain attached to the policy.
 */
export type PolicyValue<TKey = Typed<PolicyKey>> =
  | {
      kind: "idempotency";
      key: TKey;
      retentionMs: number | "forever";
    }
  | {
      kind: "queue";
      mode: "wait";
      key?: TKey;
      /**
       * Named limits, such as `["cpu", "ramGb"]`: each chain states its cost of each, and the
       * limits set by setQueueLimits are amounts of each. Absent: limits count chains.
       */
      limits?: readonly string[];
    }
  | { kind: "queue"; mode: "join"; key?: TKey }
  | { kind: "queue"; mode: "debounce"; key?: TKey; delayMs: number }
  | { kind: "queue"; mode: "throttle"; key?: TKey; windowMs: number; limit?: number };

type ShapeOf<TValue, TKey> = TValue extends { kind: "idempotency" }
  ? Extract<PolicyValue<TKey>, { kind: "idempotency" }>
  : TValue extends { mode: infer M }
    ? Extract<PolicyValue<TKey>, { mode: M }>
    : PolicyValue<TKey>;

type CheckedPolicy<TValue, TKey> = Exact<TValue, ShapeOf<TValue, TKey>>;

type CheckedPolicies<T, TKey> = { [N in keyof T]: CheckedPolicy<T[N], TKey> };

type LimitNamesOfValue<TValue> = TValue extends { limits: readonly (infer L extends string)[] }
  ? L
  : never;

/** The types the client is typed by: kind, mode, the key's type and the limit names. */
type PolicyDefinitionsOf<T> = {
  [N in keyof T]: Pick<T[N], ("kind" | "mode") & keyof T[N]> &
    (T[N] extends { key: infer K } ? { key: Untyped<K> } : unknown) &
    ([LimitNamesOfValue<T[N]>] extends [never] ? unknown : { limits: LimitNamesOfValue<T[N]> });
};

type LimitNamesOf<TDefinition> = TDefinition extends { limits: infer L extends string } ? L : never;

/** An amount of each of the queue's named limits, or a number of chains when it has none. */
export type Amount<TDefinition> = [LimitNamesOf<TDefinition>] extends [never]
  ? number
  : Record<LimitNamesOf<TDefinition>, number>;

// ---------------------------------------------------------------------------------------------
// Client
// ---------------------------------------------------------------------------------------------

/** What a create passes to its idempotency policy: the request's key. */
type IdempotencyOption<
  TJobTypeDefinitions,
  TChainPolicyDefinitions,
  TChainTypeName extends keyof TJobTypeDefinitions,
> = TJobTypeDefinitions[TChainTypeName] extends { idempotency: infer N }
  ? { idempotency: { key: ChainPolicyKey<TChainPolicyDefinitions, N> } }
  : { idempotency?: never };

/**
 * What a create passes to its queue policy: the key when the queue has keys, the cost (an amount
 * of each named limit) when it has named limits. Nothing when it has neither.
 */
type QueueOptions<TChainPolicyDefinitions, TName> = (ChainPolicyKey<
  TChainPolicyDefinitions,
  TName
> extends undefined
  ? unknown
  : { key: ChainPolicyKey<TChainPolicyDefinitions, TName> }) &
  (TName extends keyof TChainPolicyDefinitions
    ? [LimitNamesOf<TChainPolicyDefinitions[TName]>] extends [never]
      ? unknown
      : { cost: Record<LimitNamesOf<TChainPolicyDefinitions[TName]>, number> }
    : unknown);

type QueueOption<
  TJobTypeDefinitions,
  TChainPolicyDefinitions,
  TChainTypeName extends keyof TJobTypeDefinitions,
> = TJobTypeDefinitions[TChainTypeName] extends { queue: infer N }
  ? keyof QueueOptions<TChainPolicyDefinitions, N> extends never
    ? { queue?: never }
    : { queue: QueueOptions<TChainPolicyDefinitions, N> }
  : { queue?: never };

/**
 * NewChain, as queuert's: `typeName`, `input` and the other options it has today (`id`,
 * `schedule`, `blockers`, `priority`). `deduplication` is gone; the chain type's policies take
 * their options instead.
 */
export type NewChain<
  TJobTypeDefinitions,
  TChainPolicyDefinitions,
  TChainTypeName extends JobTypeEntryNames<TJobTypeDefinitions>,
> = {
  [T in TChainTypeName]: {
    typeName: T;
    input: TJobTypeDefinitions[T] extends { input: infer I } ? I : never;
    priority?: number;
  } & IdempotencyOption<TJobTypeDefinitions, TChainPolicyDefinitions, T> &
    QueueOption<TJobTypeDefinitions, TChainPolicyDefinitions, T>;
}[TChainTypeName];

/** Whether a create may return an existing chain: idempotency or a merging queue. */
type MayDeduplicate<
  TJobTypeDefinitions,
  TChainPolicyDefinitions,
  TChainTypeName extends keyof TJobTypeDefinitions,
> = TJobTypeDefinitions[TChainTypeName] extends { idempotency: string }
  ? true
  : TJobTypeDefinitions[TChainTypeName] extends { queue: infer Q }
    ? Q extends ChainPolicyNames<TChainPolicyDefinitions, "queue", MergingQueueMode>
      ? true
      : false
    : false;

/**
 * The chain a create may get back instead of creating one: of any chain type sharing the type's
 * idempotency policy or merging queue, such as the v1 chain when creating its v2 replacement.
 */
type DeduplicatedChainTypeNames<
  TJobTypeDefinitions,
  TChainPolicyDefinitions,
  TChainTypeName extends keyof TJobTypeDefinitions,
> =
  | TChainTypeName
  | (TJobTypeDefinitions[TChainTypeName] extends { idempotency: infer N }
      ? ChainTypeNamesUnder<TJobTypeDefinitions, "idempotency", N>
      : never)
  | (TJobTypeDefinitions[TChainTypeName] extends { queue: infer N }
      ? N extends ChainPolicyNames<TChainPolicyDefinitions, "queue", MergingQueueMode>
        ? ChainTypeNamesUnder<TJobTypeDefinitions, "queue", N>
        : never
      : never);

/**
 * The chain with an `outcome`:
 * - "created": the create made it;
 * - "existing": a chain already held the key, of any chain type sharing the policy, and is
 *   returned instead;
 * - "seen": the idempotency key is retained with no chain: its holder was deleted, or the key was
 *   made by `createIdempotencyKey`. Nothing is created and there is no chain to return.
 */
type CreateChainResult<
  TJobTypeDefinitions,
  TChainPolicyDefinitions,
  TChainTypeName extends keyof TJobTypeDefinitions,
> =
  MayDeduplicate<TJobTypeDefinitions, TChainPolicyDefinitions, TChainTypeName> extends true
    ? | (ResolvedChain<TJobTypeDefinitions, TChainTypeName> & { outcome: "created" })
      | (ResolvedChain<
          TJobTypeDefinitions,
          DeduplicatedChainTypeNames<TJobTypeDefinitions, TChainPolicyDefinitions, TChainTypeName>
        > & { outcome: "existing" })
      | (TJobTypeDefinitions[TChainTypeName] extends { idempotency: string }
          ? { outcome: "seen" }
          : never)
    : ResolvedChain<TJobTypeDefinitions, TChainTypeName> & { outcome: "created" };

/** A key to address that key, none to address the whole queue. */
type OptionalKeyParam<TChainPolicyDefinitions, TName> =
  ChainPolicyKey<TChainPolicyDefinitions, TName> extends undefined
    ? { key?: never }
    : { key?: ChainPolicyKey<TChainPolicyDefinitions, TName> };

/** Recurring chain types, as JobTypeEntryNames is for entry types. */
export type JobTypeRecurringNames<TJobTypeDefinitions> = {
  [T in keyof TJobTypeDefinitions]: TJobTypeDefinitions[T] extends {
    recurrence: object | true;
  }
    ? T
    : never;
}[keyof TJobTypeDefinitions] &
  string;

type RecurrenceKeyParam<
  TJobTypeDefinitions,
  TChainTypeName extends keyof TJobTypeDefinitions,
> = TJobTypeDefinitions[TChainTypeName] extends {
  recurrence: { key: infer K };
}
  ? { key: K }
  : { key?: never };

export type Schedule = { everyMs: number } | { cron: string; timeZone?: string };

export type Page<T> = { items: T[]; nextCursor: string | null };

export type IdempotencyKeyState<TChain, TKey> = {
  key: TKey;
  /** The holder; `undefined` when it was deleted, or the key was made by `createIdempotencyKey`. */
  chain: TChain | undefined;
  createdAt: Date;
  /** `null` while the holder runs. */
  completedAt: Date | null;
  /** `completedAt + retentionMs` with the current definition; `null` while the holder runs, and with `"forever"`. */
  expiresAt: Date | null;
};

type QueueKeyStateOf<TDefinition, TChain, TKey> = {
  /** `undefined` for the whole queue. */
  key: TKey | undefined;
  /** Running chains: the holder of a join queue, the admitted chains of a wait queue. */
  running: TChain[];
} & (TDefinition extends { mode: "wait" }
  ? {
      /** Chains waiting for admission. */
      parked: number;
      used: Amount<TDefinition>;
      /** As set by setQueueLimits and setQueueKeyLimit; `undefined`: no cap. */
      limit: Amount<TDefinition> | undefined;
      paused: boolean;
    }
  : TDefinition extends { mode: "debounce" | "throttle" }
    ? { until: Date | undefined }
    : unknown);

/** One run of a series: the chain, and when the schedule made it due. */
export type RecurrenceOccurrence<TChain, TKey> = {
  key: TKey;
  /** When the schedule made it due; kept when the chain is rescheduled or its series resumed. */
  dueAt: Date;
  chain: TChain;
};

/** A recurring chain type's occurrences, typed by its chain and key. */
type RecurrenceOccurrenceOf<TJobTypeDefinitions, TChainTypeName> =
  TChainTypeName extends keyof TJobTypeDefinitions
    ? RecurrenceOccurrence<
        ResolvedChain<TJobTypeDefinitions, TChainTypeName>,
        RecurrenceKeyParam<TJobTypeDefinitions, TChainTypeName>["key"]
      >
    : never;

/** Recurring chain types with one series per key. */
type JobTypeKeyedRecurringNames<TJobTypeDefinitions> = {
  [T in keyof TJobTypeDefinitions]: TJobTypeDefinitions[T] extends { recurrence: { key: unknown } }
    ? T
    : never;
}[keyof TJobTypeDefinitions] &
  string;

export type RecurrenceState<TChain, TKey> = {
  key: TKey;
  schedule: Schedule;
  /** A paused series keeps its unstarted occurrence behind a gate. */
  paused: boolean;
  /** The current occurrence: unstarted, or running. */
  chain: TChain;
};

/**
 * Methods are added to queuert's client next to `createChain`, `getChain` and `listChains`, with
 * their conventions: an options object, the state adapter's transaction context spread into it
 * (required for writes, optional for reads), `get*` returning `undefined` on a miss, `list*`
 * returning a cursor `Page`. Results are promises here; the real client returns in its mode.
 */
export type Client<TJobTypeDefinitions, TChainPolicyDefinitions, TTxContext = {}> = {
  createChain: <TChainTypeName extends JobTypeEntryNames<TJobTypeDefinitions>>(
    options: NewChain<TJobTypeDefinitions, TChainPolicyDefinitions, TChainTypeName> & TTxContext,
  ) => Promise<CreateChainResult<TJobTypeDefinitions, TChainPolicyDefinitions, TChainTypeName>>;

  // Idempotency
  /**
   * Marks a key as seen without a chain, such as a request handled elsewhere or keys carried over
   * from another system. Its retention starts now. A key already held or retained is kept as it is
   * and returned with `outcome: "existing"`.
   */
  createIdempotencyKey: <
    TPolicyName extends ChainPolicyNames<TChainPolicyDefinitions, "idempotency">,
  >(
    options: {
      policy: TPolicyName;
      key: ChainPolicyKey<TChainPolicyDefinitions, TPolicyName>;
    } & TTxContext,
  ) => Promise<
    IdempotencyKeyState<
      ResolvedChain<
        TJobTypeDefinitions,
        ChainTypeNamesUnder<TJobTypeDefinitions, "idempotency", TPolicyName>
      >,
      ChainPolicyKey<TChainPolicyDefinitions, TPolicyName>
    > & { outcome: "created" | "existing" }
  >;
  /**
   * Frees a key, so the next create with it makes a chain. A chain holding it keeps running, no
   * longer holding a key. `false` when there was no key.
   */
  deleteIdempotencyKey: <
    TPolicyName extends ChainPolicyNames<TChainPolicyDefinitions, "idempotency">,
  >(
    options: {
      policy: TPolicyName;
      key: ChainPolicyKey<TChainPolicyDefinitions, TPolicyName>;
    } & TTxContext,
  ) => Promise<boolean>;
  getIdempotencyKey: <TPolicyName extends ChainPolicyNames<TChainPolicyDefinitions, "idempotency">>(
    options: {
      policy: TPolicyName;
      key: ChainPolicyKey<TChainPolicyDefinitions, TPolicyName>;
    } & Partial<TTxContext>,
  ) => Promise<
    | IdempotencyKeyState<
        ResolvedChain<
          TJobTypeDefinitions,
          ChainTypeNamesUnder<TJobTypeDefinitions, "idempotency", TPolicyName>
        >,
        ChainPolicyKey<TChainPolicyDefinitions, TPolicyName>
      >
    | undefined
  >;
  listIdempotencyKeys: <
    TPolicyName extends ChainPolicyNames<TChainPolicyDefinitions, "idempotency">,
  >(
    options: { policy: TPolicyName; cursor?: string; limit?: number } & Partial<TTxContext>,
  ) => Promise<
    Page<
      IdempotencyKeyState<
        ResolvedChain<
          TJobTypeDefinitions,
          ChainTypeNamesUnder<TJobTypeDefinitions, "idempotency", TPolicyName>
        >,
        ChainPolicyKey<TChainPolicyDefinitions, TPolicyName>
      >
    >
  >;

  // Queues
  /** A key's state, or with no key the whole queue's; its shape follows the queue's mode. */
  getQueueKey: <TPolicyName extends ChainPolicyNames<TChainPolicyDefinitions, "queue">>(
    options: { policy: TPolicyName } & OptionalKeyParam<TChainPolicyDefinitions, TPolicyName> &
      Partial<TTxContext>,
  ) => Promise<
    QueueKeyStateOf<
      TChainPolicyDefinitions[TPolicyName],
      ResolvedChain<
        TJobTypeDefinitions,
        ChainTypeNamesUnder<TJobTypeDefinitions, "queue", TPolicyName>
      >,
      ChainPolicyKey<TChainPolicyDefinitions, TPolicyName>
    >
  >;
  listQueueKeys: <TPolicyName extends ChainPolicyNames<TChainPolicyDefinitions, "queue">>(
    options: { policy: TPolicyName; cursor?: string; limit?: number } & Partial<TTxContext>,
  ) => Promise<
    Page<
      QueueKeyStateOf<
        TChainPolicyDefinitions[TPolicyName],
        ResolvedChain<
          TJobTypeDefinitions,
          ChainTypeNamesUnder<TJobTypeDefinitions, "queue", TPolicyName>
        >,
        ChainPolicyKey<TChainPolicyDefinitions, TPolicyName>
      >
    >
  >;
  /**
   * A wait queue's capacity, stored so every worker admits by the same numbers: `limit` for every
   * key together, `limitPerKey` for each key, `pacing` for starts per window per key. It replaces
   * what was set before, an absent one meaning no cap, and writes nothing when unchanged, so an app
   * calls it on every boot with its environment's numbers.
   */
  setQueueLimits: <TPolicyName extends ChainPolicyNames<TChainPolicyDefinitions, "queue", "wait">>(
    options: {
      policy: TPolicyName;
      limit?: Amount<TChainPolicyDefinitions[TPolicyName]>;
      pacing?: { limit: number; windowMs: number };
    } & (TChainPolicyDefinitions[TPolicyName] extends { key: PolicyKey }
      ? { limitPerKey?: Amount<TChainPolicyDefinitions[TPolicyName]> }
      : { limitPerKey?: never }) &
      TTxContext,
  ) => Promise<{ changed: boolean }>;
  /** One key's own limit, in place of `limitPerKey`, such as a tenant's plan; `null` removes it. */
  setQueueKeyLimit: <
    TPolicyName extends ChainPolicyNames<TChainPolicyDefinitions, "queue", "wait">,
  >(
    options: {
      policy: TPolicyName;
      key: ChainPolicyKey<TChainPolicyDefinitions, TPolicyName>;
      limit: Amount<TChainPolicyDefinitions[TPolicyName]> | null;
    } & TTxContext,
  ) => Promise<{ changed: boolean }>;
  /** Wait queues only. */
  pauseQueue: <TPolicyName extends ChainPolicyNames<TChainPolicyDefinitions, "queue", "wait">>(
    options: { policy: TPolicyName } & OptionalKeyParam<TChainPolicyDefinitions, TPolicyName> &
      TTxContext,
  ) => Promise<void>;
  resumeQueue: <TPolicyName extends ChainPolicyNames<TChainPolicyDefinitions, "queue", "wait">>(
    options: { policy: TPolicyName } & OptionalKeyParam<TChainPolicyDefinitions, TPolicyName> &
      TTxContext,
  ) => Promise<void>;

  // Recurrences, addressed by their chain type
  /** Writes nothing when the series is unchanged; `changed` says whether it wrote. */
  setRecurrence: <TChainTypeName extends JobTypeRecurringNames<TJobTypeDefinitions>>(
    options: {
      typeName: TChainTypeName;
      schedule: Schedule;
      input: TJobTypeDefinitions[TChainTypeName] extends { input: infer I } ? I : never;
    } & RecurrenceKeyParam<TJobTypeDefinitions, TChainTypeName> &
      TTxContext,
  ) => Promise<{ changed: boolean }>;
  getRecurrence: <TChainTypeName extends JobTypeRecurringNames<TJobTypeDefinitions>>(
    options: { typeName: TChainTypeName } & RecurrenceKeyParam<
      TJobTypeDefinitions,
      TChainTypeName
    > &
      Partial<TTxContext>,
  ) => Promise<
    | RecurrenceState<
        ResolvedChain<TJobTypeDefinitions, TChainTypeName>,
        RecurrenceKeyParam<TJobTypeDefinitions, TChainTypeName>["key"]
      >
    | undefined
  >;
  /** The series of each key, in the keys' order; `undefined` for a key without one. */
  getRecurrences: <TChainTypeName extends JobTypeKeyedRecurringNames<TJobTypeDefinitions>>(
    options: {
      typeName: TChainTypeName;
      keys: RecurrenceKeyParam<TJobTypeDefinitions, TChainTypeName>["key"][];
    } & Partial<TTxContext>,
  ) => Promise<
    (
      | RecurrenceState<
          ResolvedChain<TJobTypeDefinitions, TChainTypeName>,
          RecurrenceKeyParam<TJobTypeDefinitions, TChainTypeName>["key"]
        >
      | undefined
    )[]
  >;
  listRecurrences: <TChainTypeName extends JobTypeRecurringNames<TJobTypeDefinitions>>(
    options: { typeName: TChainTypeName; cursor?: string; limit?: number } & Partial<TTxContext>,
  ) => Promise<
    Page<
      RecurrenceState<
        ResolvedChain<TJobTypeDefinitions, TChainTypeName>,
        RecurrenceKeyParam<TJobTypeDefinitions, TChainTypeName>["key"]
      >
    >
  >;
  /**
   * The occurrence a chain is, read by its id, as a handler reads its own `dueAt`. `undefined` for
   * a chain that is no occurrence. `typeName` narrows, as on `getChain`.
   */
  getRecurrenceOccurrence: <
    TChainTypeName extends JobTypeRecurringNames<TJobTypeDefinitions> =
      JobTypeRecurringNames<TJobTypeDefinitions>,
  >(
    options: { typeName?: TChainTypeName; chainId: string } & Partial<TTxContext>,
  ) => Promise<RecurrenceOccurrenceOf<TJobTypeDefinitions, TChainTypeName> | undefined>;
  /** The occurrence of each chain, in the ids' order. */
  getRecurrenceOccurrences: <
    TChainTypeName extends JobTypeRecurringNames<TJobTypeDefinitions> =
      JobTypeRecurringNames<TJobTypeDefinitions>,
  >(
    options: { typeName?: TChainTypeName; chainIds: string[] } & Partial<TTxContext>,
  ) => Promise<(RecurrenceOccurrenceOf<TJobTypeDefinitions, TChainTypeName> | undefined)[]>;
  /** A series' runs, newest due first: its history, as long as cleanup keeps the chains. */
  listRecurrenceOccurrences: <TChainTypeName extends JobTypeRecurringNames<TJobTypeDefinitions>>(
    options: { typeName: TChainTypeName; cursor?: string; limit?: number } & RecurrenceKeyParam<
      TJobTypeDefinitions,
      TChainTypeName
    > &
      Partial<TTxContext>,
  ) => Promise<Page<RecurrenceOccurrenceOf<TJobTypeDefinitions, TChainTypeName>>>;
  /**
   * Pausing closes a gate on the unstarted occurrence, so it does not start; a running one
   * finishes and its successor is created paused. Resuming opens it, due at the first due time
   * after now, or at once with "bufferOne" or "bufferAll" when one passed.
   */
  pauseRecurrence: <TChainTypeName extends JobTypeRecurringNames<TJobTypeDefinitions>>(
    options: { typeName: TChainTypeName } & RecurrenceKeyParam<
      TJobTypeDefinitions,
      TChainTypeName
    > &
      TTxContext,
  ) => Promise<void>;
  resumeRecurrence: <TChainTypeName extends JobTypeRecurringNames<TJobTypeDefinitions>>(
    options: { typeName: TChainTypeName } & RecurrenceKeyParam<
      TJobTypeDefinitions,
      TChainTypeName
    > &
      TTxContext,
  ) => Promise<void>;
  /** Whether the series existed. A running occurrence finishes and is not followed. */
  deleteRecurrence: <TChainTypeName extends JobTypeRecurringNames<TJobTypeDefinitions>>(
    options: { typeName: TChainTypeName } & RecurrenceKeyParam<
      TJobTypeDefinitions,
      TChainTypeName
    > &
      TTxContext,
  ) => Promise<boolean>;

  // Migration
  /**
   * Copies the keys of chains created with `deduplication` into the policies their chain types now
   * reference: an idempotency key per chain, and a join queue holder per running chain. Runs in
   * batches, in transactions of its own, and copies nothing twice, so it can run on every boot
   * until the column is dropped. Chain types with neither policy, and keys their policy's adapter
   * rejects, are reported, not copied.
   */
  migrateDeduplicationKeys: () => Promise<{
    idempotencyKeys: number;
    queueChains: number;
    skipped: { typeName: string; reason: "no-policy" | "invalid-key"; chains: number }[];
  }>;
};

export declare function createClient<
  const TJobTypes extends AnyJobTypes | readonly AnyJobTypes[],
  const TChainPolicies extends AnyChainPolicies | readonly AnyChainPolicies[] = readonly [],
>(options: {
  jobTypes: TJobTypes &
    ErrorsOf<
      | InvalidRecurrences<MergedJobTypeDefinitions<TJobTypes>>
      | (DuplicateNames<TJobTypes, "jobTypes"> extends infer N extends string
          ? `duplicate job type "${N}"`
          : never)
    >;
  chainPolicies?: TChainPolicies &
    ErrorsOf<
      | InvalidPolicyReferences<
          MergedJobTypeDefinitions<TJobTypes>,
          MergedChainPolicyDefinitions<TChainPolicies>
        >
      | (DuplicateNames<TChainPolicies, "policies"> extends infer N extends string
          ? `duplicate chain policy "${N}"`
          : never)
    >;
}): Client<MergedJobTypeDefinitions<TJobTypes>, MergedChainPolicyDefinitions<TChainPolicies>>;

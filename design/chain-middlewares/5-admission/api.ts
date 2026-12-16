/*
 * Slice 5, admission: declarations only, on slice 4. A chain middleware may create a chain gated
 * at one of its own gates, and admit its gated chains when room frees: `onRelease` runs when a
 * chain of its chain types ends, and `onUpdate` when a pending one is rescheduled or gets a new
 * priority. It may keep its queue and usage in its own tables, written with the transaction
 * context it gets. Queuert's concurrency, in `concurrency.ts`, is one.
 */

import type * as Gates from "../4-gated-chains/api.ts";

export * from "../4-gated-chains/api.ts";

type AnyChainTypes = Record<string, { entry: true; input: unknown }>;

/**
 * A middleware's gates: its name, or its name, `:` and more, such as `exports` for a total and
 * `exports:t1` for a tenant. `createChain({ gate })` and `admit` outside the middleware reject
 * them at runtime.
 */
export type MiddlewareGate<TName extends string> = TName | `${TName}:${string}`;

/** A chain as a middleware sees it, now with its gate. */
export type MiddlewareChain<
  TName extends string,
  TOptions,
  TTypeName extends string = string,
> = Omit<Gates.Chain<AnyChainTypes, string>, "typeName"> & { typeName: TTypeName } & {
  [K in TName]: TOptions;
};

/** Slice 2's client, with gated reads and `admit` for chains at the middleware's own gates. */
export type MiddlewareClient<TName extends string, TOptions, TTxContext> = Pick<
  Gates.Client<AnyChainTypes, TTxContext>,
  "countChains"
> & {
  getChain: <T extends string = string>(
    options: { id: string; typeName?: T } & Gates.LockableRead<TTxContext>,
  ) => Promise<MiddlewareChain<TName, TOptions, T> | undefined>;
  listChains: <T extends string = string>(
    options: Gates.ChainFilter<T> & Gates.ListOptions & Partial<TTxContext>,
  ) => Promise<Gates.Page<MiddlewareChain<TName, TOptions, T>>>;
  applyJobOutcome: (
    options: { job: { id: string }; reschedule: Gates.Schedule; reason?: string } & TTxContext,
  ) => Promise<Gates.Job<AnyChainTypes, string>>;
  /**
   * Admits chains waiting at this middleware's gates, or moves them to another of its gates with
   * `gate`. At most 100 ids, locking their heads in id order. Returns the chains it admitted or
   * moved: a chain deleted meanwhile is left out, so the middleware records room only for these.
   */
  admit: (
    options: { ids: string[]; gate?: MiddlewareGate<TName> } & TTxContext,
  ) => Promise<MiddlewareChain<TName, TOptions>[]>;
};

type MiddlewareContext<TName extends string, TOptions, TTxContext> = {
  /** The transaction's time. */
  now: Date;
  client: MiddlewareClient<TName, TOptions, TTxContext>;
  /** The write's transaction context, for the client's calls and the application's own tables. */
  txCtx: TTxContext;
};

export type MiddlewareCreateContext<
  TName extends string,
  TOptions,
  TTxContext,
  TTypeName extends string,
  TIdentityKey extends string | null,
> = MiddlewareContext<TName, TOptions, TTxContext> & {
  typeName: TTypeName;
  options: TOptions;
  identityKey: TIdentityKey;
  /**
   * Runs the middlewares inside this one, then creates the chain. `gate`, one of this
   * middleware's gates, creates it gated; at most one middleware of a list gates a create, and a
   * second throws. `schedule` rewrites the create's for the middlewares inside and core.
   */
  next: (create?: {
    gate?: MiddlewareGate<TName>;
    schedule?: Gates.Schedule;
  }) => Promise<MiddlewareChain<TName, TOptions, TTypeName>>;
};

export type MiddlewareReleaseContext<
  TName extends string,
  TOptions,
  TTxContext,
> = MiddlewareContext<TName, TOptions, TTxContext> & {
  /**
   * The chain as it ended. Its `gate` is `null` when it was admitted, and the gate it waited
   * at when it was deleted gated.
   */
  chain: MiddlewareChain<TName, TOptions>;
  /** The options the chain was created with. */
  options: TOptions;
  reason: "completed" | "deleted";
};

export type MiddlewareUpdateContext<TName extends string, TOptions, TTxContext> = MiddlewareContext<
  TName,
  TOptions,
  TTxContext
> & {
  /** The chain with its new priority and due time; its `gate` is `null` once admitted. */
  chain: MiddlewareChain<TName, TOptions>;
  /** The options the chain was created with. */
  options: TOptions;
};

/**
 * Slice 2's `createChainMiddleware`, with gates, a release and an update. The middleware's rows and the
 * head's gate are written in the create's transaction. `onRelease` is written in the commit that
 * ends the chain, so a crash never leaks room.
 */
export declare function createChainMiddleware<
  const TName extends string,
  TOptions extends object | null,
  TResult extends object,
  TTxContext extends object = Gates.Empty,
  TIdentityKey extends string | null = never,
>(middleware: {
  name: Gates.MiddlewareName<TName>;
  options: Gates.Typed<TOptions>;
  result: Gates.Typed<TResult>;
  txContext?: Gates.Typed<TTxContext>;
  identityKey?: Gates.Typed<TIdentityKey>;
  wrapCreate: <TTypeName extends string>(
    context: MiddlewareCreateContext<
      TName,
      NoInfer<TOptions>,
      NoInfer<TTxContext>,
      TTypeName,
      NoInfer<TIdentityKey>
    >,
  ) => Promise<MiddlewareChain<TName, NoInfer<TOptions>, TTypeName> & NoInfer<TResult>>;
  /**
   * When a chain of its chain types completes or is deleted: frees what the chain took, then
   * admits what fits, in the claim's order or its own.
   */
  onRelease?: (
    context: MiddlewareReleaseContext<TName, NoInfer<TOptions>, NoInfer<TTxContext>>,
  ) => Promise<void>;
  /**
   * When a pending chain of its chain types is rescheduled or gets a new priority, in that write's
   * transaction, after its head is locked; once per chain of a batch. A middleware that keeps its
   * own copy of the order updates it here.
   */
  onUpdate?: (
    context: MiddlewareUpdateContext<TName, NoInfer<TOptions>, NoInfer<TTxContext>>,
  ) => Promise<void>;
}): Gates.ChainMiddleware<{
  name: TName;
  options: TOptions;
  result: TResult;
  txContext: TTxContext;
  identityKey: TIdentityKey;
}>;

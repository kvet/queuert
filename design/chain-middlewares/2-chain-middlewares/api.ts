/*
 * Slice 2, chain middlewares: declarations only, on the identity key in `identity-key.ts`. A chain middleware wraps core's
 * create of a chain the way an attempt middleware wraps a handler: `wrapCreate` gets a `next` that
 * runs the middlewares inside it and then core's write, or returns an existing chain instead. A
 * chain type lists its middlewares, outermost first. Queuert's own, in `middlewares.ts`, are made
 * with `createChainMiddleware`.
 */

import type * as Identity from "./identity-key.ts";

export * from "./identity-key.ts";

/** What a middleware declares: the client is typed by it. */
export type MiddlewareDefinition = {
  name: string;
  /** What a create passes under the middleware's name. */
  options: object | null;
  /** The fields it adds to `createChain`'s result. */
  result: object;
  /** The transaction context its wrapper gets. */
  txContext: object;
  /** The identity keys it reads, `null` included when a create may pass none; `never` when it reads none. */
  identityKey: string | null;
};

declare const middlewareDefinition: unique symbol;

type AnyChainTypes = Record<string, { entry: true; input: unknown }>;

/** Core's chain and create fields, the prototype's and those of queuert's it leaves out. */
type CoreFieldName =
  | keyof Identity.Chain<AnyChainTypes, string>
  | keyof Identity.NewChain<AnyChainTypes, string>
  | "output"
  | "completedAt"
  | "gate";

/**
 * A middleware's name: the create option it reads, and the namespace of its gates. It has no `:`,
 * which separates the name from the rest of a gate, and it is none of core's create or chain
 * fields. `createClient` rejects a name that is a key of its transaction context.
 */
export type MiddlewareName<TName extends string> = TName extends `${string}:${string}`
  ? never
  : TName extends CoreFieldName
    ? never
    : TName;

export type ChainMiddleware<TDefinition extends MiddlewareDefinition> = {
  readonly [middlewareDefinition]: TDefinition;
  readonly name: TDefinition["name"];
};

/**
 * A chain as a middleware sees it: of any chain type, with the middleware's options under its
 * name. Its `typeName` is `TTypeName` only when it was created by `next()` or read with the
 * create's `typeName`.
 */
export type MiddlewareChain<
  TName extends string,
  TOptions,
  TTypeName extends string = string,
> = Omit<Identity.Chain<AnyChainTypes, string>, "typeName"> & { typeName: TTypeName } & {
  [K in TName]: TOptions;
};

/** The client's reads, and `applyJobOutcome` to move a pending chain's start. */
export type MiddlewareClient<TName extends string, TOptions, TTxContext> = Pick<
  Identity.Client<AnyChainTypes, TTxContext>,
  "countChains"
> & {
  getChain: <T extends string = string>(
    options: { id: string; typeName?: T } & Identity.LockableRead<TTxContext>,
  ) => Promise<MiddlewareChain<TName, TOptions, T> | undefined>;
  listChains: <T extends string = string>(
    options: Identity.ChainFilter<T> & Identity.ListOptions & Partial<TTxContext>,
  ) => Promise<Identity.Page<MiddlewareChain<TName, TOptions, T>>>;
  applyJobOutcome: (
    options: { job: { id: string }; reschedule: Identity.Schedule; reason?: string } & TTxContext,
  ) => Promise<Identity.Job<AnyChainTypes, string>>;
};

export type MiddlewareCreateContext<
  TName extends string,
  TOptions,
  TTxContext,
  TTypeName extends string,
  TIdentityKey extends string | null,
> = {
  /** The chain type being created. */
  typeName: TTypeName;
  options: TOptions;
  /**
   * The create's identity key, locked before the outermost wrapper runs. A middleware that does
   * not declare `identityKey` does not read it.
   */
  identityKey: TIdentityKey;
  /** The transaction's time. */
  now: Date;
  client: MiddlewareClient<TName, TOptions, TTxContext>;
  /**
   * The create's transaction context: spread it into the client's calls to read in the create's
   * transaction, and write the application's own tables with it.
   */
  txCtx: TTxContext;
  /**
   * Runs the middlewares inside this one, then creates the chain. `schedule` rewrites the
   * create's for the middlewares inside and core; left out, the create's stays.
   */
  next: (create?: {
    schedule?: Identity.Schedule;
  }) => Promise<MiddlewareChain<TName, TOptions, TTypeName>>;
};

/**
 * A chain middleware. A create with an identity key locks it before the outermost wrapper runs,
 * so the reads in every wrapper and the insert take turns with other creates under the key.
 */
export declare function createChainMiddleware<
  const TName extends string,
  TOptions extends object | null,
  TResult extends object,
  TTxContext extends object = Identity.Empty,
  TIdentityKey extends string | null = never,
>(middleware: {
  name: MiddlewareName<TName>;
  /**
   * What a create passes under `name`; stored on the chain under `name`. Without properties, a
   * create passes nothing. With `null`, a create passes it, `null` allowed.
   */
  options: Identity.Typed<TOptions>;
  /** The fields it adds to `createChain`'s result. */
  result: Identity.Typed<TResult>;
  /** The transaction context its wrapper gets; the client's must have it. */
  txContext?: Identity.Typed<TTxContext>;
  /**
   * Set when it reads the identity key: a create must then pass one, of this type. A type that
   * includes `null` lets a create pass `null` for none.
   */
  identityKey?: Identity.Typed<TIdentityKey>;
  /**
   * In the create's transaction. It returns the chain `next()` created, or a chain of the
   * create's type it read. Throwing refuses the create and rolls back its transaction.
   */
  wrapCreate: <TTypeName extends string>(
    context: MiddlewareCreateContext<
      TName,
      NoInfer<TOptions>,
      NoInfer<TTxContext>,
      TTypeName,
      NoInfer<TIdentityKey>
    >,
  ) => Promise<MiddlewareChain<TName, NoInfer<TOptions>, TTypeName> & NoInfer<TResult>>;
}): ChainMiddleware<{
  name: TName;
  options: TOptions;
  result: TResult;
  txContext: TTxContext;
  identityKey: TIdentityKey;
}>;

export type JobTypeValue = Identity.JobTypeValue & {
  /**
   * Entry types only, outermost first, written in place or `as const`. Several chain types may
   * share a middleware; one name is one middleware across them.
   */
  middlewares?: readonly ChainMiddleware<MiddlewareDefinition>[];
};

type DefinitionsOfMiddlewares<TMiddlewares> = TMiddlewares extends readonly [
  ChainMiddleware<infer M>,
  ...infer Rest,
]
  ? [M, ...DefinitionsOfMiddlewares<Rest>]
  : [];

type ListedDefinitions<T> = {
  [K in keyof T]: T[K] extends { middlewares: infer M }
    ? DefinitionsOfMiddlewares<M>[number]
    : never;
}[keyof T];

/** The names that two different middlewares share across chain types. */
type SharedNames<TDefinition, TAll = TDefinition> = TDefinition extends MiddlewareDefinition
  ? [Extract<TAll, { name: TDefinition["name"] }>] extends [TDefinition]
    ? never
    : TDefinition["name"]
  : never;

/**
 * A list's type keeps which middleware is where only as a tuple, so an array is rejected, and so is
 * a list with a name another middleware has.
 */
type CheckedMiddlewares<T, TShared> = T extends { middlewares: infer M extends readonly unknown[] }
  ? number extends M["length"]
    ? { middlewares: never }
    : [DefinitionsOfMiddlewares<M>[number]["name"] & TShared] extends [never]
      ? Identity.Empty
      : { middlewares: never }
  : Identity.Empty;

type CheckedJobType<T, TShared> = T extends { entry: true }
  ? Identity.Exact<T, JobTypeValue> & CheckedMiddlewares<T, TShared>
  : Identity.Exact<T, Identity.JobTypeValue>;

export declare function defineJobTypes<const T extends Record<string, JobTypeValue>>(
  jobTypes: T & { [K in keyof T]: CheckedJobType<T[K], SharedNames<ListedDefinitions<T>>> },
): Identity.JobTypes<Identity.JobTypeDefinitionsOf<T>>;

/** The middleware definitions of a chain type, outermost first. */
export type MiddlewaresOf<D, T extends keyof D> = DefinitionsOfMiddlewares<
  D[T] extends { middlewares: infer M } ? M : []
>;

type MiddlewareNames<D> = {
  [T in keyof D]: MiddlewaresOf<D, T>[number]["name"];
}[keyof D];

type UnionToIntersection<U> = (U extends unknown ? (value: U) => void : never) extends (
  value: infer I,
) => void
  ? I
  : never;

type RequiredTxContext<D> = UnionToIntersection<
  | {
      [T in keyof D]: MiddlewaresOf<D, T>[number]["txContext"];
    }[keyof D]
  | Identity.Empty
>;

type StoredOptions<TDefinitions> = TDefinitions extends [
  infer M extends MiddlewareDefinition,
  ...infer Rest,
]
  ? { [K in M["name"]]: M["options"] } & StoredOptions<Rest>
  : Identity.Empty;

type CreateOption<M extends MiddlewareDefinition> = null extends M["options"]
  ? { [K in M["name"]]: M["options"] }
  : keyof M["options"] extends never
    ? { [K in M["name"]]?: never }
    : { [K in M["name"]]: M["options"] };

type CreateOptions<TDefinitions> = TDefinitions extends [
  infer M extends MiddlewareDefinition,
  ...infer Rest,
]
  ? CreateOption<M> & CreateOptions<Rest>
  : Identity.Empty;

/** The identity key every middleware that reads it accepts; `unknown` when none reads it. */
type IdentityKeyOf<TDefinitions> = TDefinitions extends [
  infer M extends MiddlewareDefinition,
  ...infer Rest,
]
  ? [M["identityKey"]] extends [never]
    ? IdentityKeyOf<Rest>
    : M["identityKey"] & IdentityKeyOf<Rest>
  : unknown;

/**
 * Required, and typed by every middleware that reads it, when one does. Otherwise an optional key
 * the chain is found by.
 */
type CreateIdentityKey<TDefinitions extends MiddlewareDefinition[]> =
  unknown extends IdentityKeyOf<TDefinitions>
    ? Identity.Empty
    : { identityKey: IdentityKeyOf<TDefinitions> };

type InnerResults<TDefinitions> = TDefinitions extends [
  infer M extends MiddlewareDefinition,
  ...infer Rest,
]
  ? Partial<M["result"]> & InnerResults<Rest>
  : Identity.Empty;

/**
 * The outermost middleware's result fields, and the inner ones' as optional: an outer middleware
 * that returns a chain without calling `next()` runs none of them.
 */
type Results<TDefinitions> = TDefinitions extends [
  infer M extends MiddlewareDefinition,
  ...infer Rest,
]
  ? M["result"] & InnerResults<Rest>
  : Identity.Empty;

/** A chain, with each of its middlewares' options under the middleware's name. */
export type Chain<D, T extends keyof D> = {
  [K in T]: Identity.Chain<D, K> & StoredOptions<MiddlewaresOf<D, K>>;
}[T];

/** A create passes its chain type's middlewares' options and the identity key they read. */
export type NewChain<D, T extends Identity.EntryNames<D>> = Identity.NewChain<D, T> &
  CreateIdentityKey<MiddlewaresOf<D, T>> &
  CreateOptions<MiddlewaresOf<D, T>>;

/** What a create adds to the chain: its middlewares' result fields. */
export type CreateResult<D, T extends keyof D> = Results<MiddlewaresOf<D, T>>;

/** A create runs its chain type's middlewares, outermost first, after locking its identity key. */
export type Client<D, TTxContext> = Omit<
  Identity.Client<D, TTxContext>,
  "createChain" | "getChain" | "listChains" | "deleteChains"
> & {
  createChain: <T extends Identity.EntryNames<D>>(
    options: NewChain<D, T> & TTxContext,
  ) => Promise<Chain<D, T> & CreateResult<D, T>>;
  getChain: <T extends Identity.EntryNames<D> = Identity.EntryNames<D>>(
    options: { id: string; typeName?: T } & Identity.LockableRead<TTxContext>,
  ) => Promise<Chain<D, T> | undefined>;
  listChains: <T extends Identity.EntryNames<D> = Identity.EntryNames<D>>(
    options: Identity.ChainFilter<T> & Identity.ListOptions & Partial<TTxContext>,
  ) => Promise<Identity.Page<Chain<D, T>>>;
  deleteChains: <T extends Identity.EntryNames<D> = Identity.EntryNames<D>>(
    options: { ids: string[] } & TTxContext,
  ) => Promise<Chain<D, T>[]>;
};

/**
 * The client's transaction context has every middleware's, and no key named as a middleware: a
 * create takes both in one object.
 */
export type ClientTxContext<D> = RequiredTxContext<D> & {
  [K in MiddlewareNames<D>]?: never;
};

export declare function createClient<
  const TJobTypes extends Identity.JobTypes<any>,
  TTxContext extends ClientTxContext<Identity.DefinitionsOf<TJobTypes>>,
>(options: {
  stateAdapter: Identity.StateAdapter<TTxContext>;
  jobTypes: TJobTypes;
}): Client<Identity.DefinitionsOf<TJobTypes>, TTxContext>;

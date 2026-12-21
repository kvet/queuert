/*
 * The typed side: an entry job type lists middleware definitions, the client takes their
 * implementations, and `createChain` takes each listed middleware's options under its name and
 * returns its result fields.
 */

import type * as Slice2 from "../2-gates/api.ts";
import type { Chain } from "../2-gates/api.ts";
import type { AnyStateAdapter, ModeOf, ModeResult, Schedule, TxContextOf, Typed } from "../core.ts";
import type {
  AnyChainMiddlewareDefinition,
  ChainMiddleware,
  NameOf,
  OptionsOf,
  ResultOf,
} from "./middleware.ts";

type EntryDefinition = {
  entry: true;
  input: unknown;
  output: unknown;
  /** Outermost first. */
  middlewares: readonly AnyChainMiddlewareDefinition[];
};
export type JobTypeDefinitions = Record<string, EntryDefinition>;

declare const jobTypesBrand: unique symbol;
export type JobTypes<TDefinitions extends JobTypeDefinitions> = {
  readonly [jobTypesBrand]: TDefinitions;
};

/** dev's `defineJobTypes`, entry types only, with `middlewares`. */
export declare function defineJobTypes<
  const T extends Record<
    string,
    {
      entry: true;
      input: Typed<unknown>;
      output?: Typed<unknown>;
      middlewares?: readonly AnyChainMiddlewareDefinition[];
    }
  >,
>(
  definitions: T,
): JobTypes<{
  [K in keyof T]: {
    entry: true;
    input: T[K]["input"] extends Typed<infer I> ? I : never;
    output: T[K]["output"] extends Typed<infer O> ? O : null;
    middlewares: T[K]["middlewares"] extends readonly AnyChainMiddlewareDefinition[]
      ? T[K]["middlewares"]
      : readonly [];
  };
}>;

/** A registry, or slices of one merged as dev's `createClient` merges them. */
type DefinitionsOf<TJobTypes> =
  TJobTypes extends JobTypes<infer D>
    ? D
    : TJobTypes extends readonly JobTypes<any>[]
      ? UnionToIntersection<DefinitionsOf<TJobTypes[number]>>
      : never;

type ListedDefinitions<TDefinitions extends JobTypeDefinitions> =
  TDefinitions[keyof TDefinitions]["middlewares"][number];

type MiddlewareOptions<TMiddlewares extends readonly AnyChainMiddlewareDefinition[]> =
  UnionToIntersection<
    {
      [K in keyof TMiddlewares]: undefined extends OptionsOf<TMiddlewares[K]>
        ? { [N in NameOf<TMiddlewares[K]>]?: OptionsOf<TMiddlewares[K]> }
        : { [N in NameOf<TMiddlewares[K]>]: OptionsOf<TMiddlewares[K]> };
    }[number]
  >;

/** The outermost middleware always runs; one inside it runs only when every outer one calls next. */
type MiddlewareResults<TMiddlewares extends readonly AnyChainMiddlewareDefinition[]> =
  TMiddlewares extends readonly [
    infer TFirst extends AnyChainMiddlewareDefinition,
    ...infer TRest extends readonly AnyChainMiddlewareDefinition[],
  ]
    ? ResultOf<TFirst> & Partial<UnionToIntersection<ResultOf<TRest[number]>>>
    : {};

type UnionToIntersection<U> = (U extends unknown ? (u: U) => void : never) extends (
  i: infer I,
) => void
  ? I & {}
  : never;

type NewChain<TDefinitions extends JobTypeDefinitions, TTypeName extends keyof TDefinitions> = {
  typeName: TTypeName;
  input: TDefinitions[TTypeName]["input"];
  id?: string;
  priority?: number;
  schedule?: Schedule;
} & MiddlewareOptions<TDefinitions[TTypeName]["middlewares"]>;

/** Every listed definition needs its implementation, over the client's state adapter. */
type MiddlewareImplementations<
  TDefinitions extends JobTypeDefinitions,
  TStateAdapter extends AnyStateAdapter,
> = readonly ChainMiddleware<ListedDefinitions<TDefinitions>, TStateAdapter, any>[];

/** A method as the client exposes it: the caller's transaction context, the client's mode. */
type ClientMethods<TMethods, TStateAdapter extends AnyStateAdapter> = {
  [K in keyof TMethods]: TMethods[K] extends (ctx: any, options: infer O) => infer R
    ? (
        options: O & TxContextOf<TStateAdapter>,
      ) => ModeResult<ModeOf<TStateAdapter>, R extends Promise<infer U> ? U : R>
    : never;
};

type MiddlewareMethodsOf<TImplementations, TStateAdapter extends AnyStateAdapter> = {
  [
    M in TImplementations extends readonly (infer I)[] ? I : never as M extends ChainMiddleware<
      any,
      any,
      infer TMethods
    >
      ? {} extends TMethods
        ? never
        : NameOf<M["definition"]>
      : never
  ]: M extends ChainMiddleware<any, any, infer TMethods>
    ? ClientMethods<TMethods, TStateAdapter>
    : never;
};

type MissingImplementations<TListed, TImplemented> = Exclude<NameOf<TListed>, NameOf<TImplemented>>;

export type Client<
  TDefinitions extends JobTypeDefinitions,
  TStateAdapter extends AnyStateAdapter,
  TImplementations = readonly [],
> = Omit<Slice2.Client<TDefinitions, TStateAdapter>, "createChain"> & {
  /** The listed middlewares' own operations, by middleware name. */
  middlewares: MiddlewareMethodsOf<TImplementations, TStateAdapter>;
  /** Each listed middleware's options under its name; their result fields on the chain. */
  createChain: <TTypeName extends keyof TDefinitions & string>(
    options: NewChain<TDefinitions, TTypeName> & TxContextOf<TStateAdapter>,
  ) => ModeResult<
    ModeOf<TStateAdapter>,
    Chain<TTypeName, TDefinitions[TTypeName]["input"], TDefinitions[TTypeName]["output"]> &
      MiddlewareResults<TDefinitions[TTypeName]["middlewares"]>
  >;
  deleteChains: (
    options: { ids: string[] } & TxContextOf<TStateAdapter>,
  ) => ModeResult<ModeOf<TStateAdapter>, Chain[]>;
};

/**
 * The list's order is the lock order: a type lists its middlewares in it, outermost first.
 * Throws at runtime when a listed definition has no implementation, two implementations share a
 * definition, two definitions share a name, or a type lists middlewares out of the list's order.
 */
export declare function createClient<
  TJobTypes extends JobTypes<JobTypeDefinitions> | readonly JobTypes<JobTypeDefinitions>[],
  TStateAdapter extends AnyStateAdapter,
  const TImplementations extends MiddlewareImplementations<
    DefinitionsOf<TJobTypes>,
    TStateAdapter
  > = readonly [],
>(
  options: {
    stateAdapter: TStateAdapter;
    jobTypes: TJobTypes;
    chainMiddlewares?: TImplementations;
  } & ([
    MissingImplementations<
      ListedDefinitions<DefinitionsOf<TJobTypes>>,
      TImplementations[number]["definition"]
    >,
  ] extends [never]
    ? {}
    : {
        chainMiddlewares: `Error: no implementation for chain middleware "${MissingImplementations<
          ListedDefinitions<DefinitionsOf<TJobTypes>>,
          TImplementations[number]["definition"]
        >}"`;
      }),
): Client<DefinitionsOf<TJobTypes>, TStateAdapter, TImplementations>;

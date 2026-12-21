/*
 * Chain middlewares: a definition, shared by job types, and an implementation, passed to
 * `createClient`, as job types and processors are split. The definition knows no state adapter,
 * client or job types, so `defineJobTypes` imports it without a cycle. The implementation is typed
 * against the state adapter it needs, given as a type, and never the typed client: its hooks get
 * the client's state adapter and core's chain operations at runtime.
 */

import type { AnyChain } from "../2-gates/api.ts";
import type { AnyStateAdapter, ModeOf, ModeResult, Schedule, TxContextOf, Typed } from "../core.ts";

declare const definitionBrand: unique symbol;
declare const implementationBrand: unique symbol;

// ---------------------------------------------------------------------------------------------
// Definition
// ---------------------------------------------------------------------------------------------

/**
 * What job types and the typed client see: the name, the options a create passes under the name
 * and the fields the middleware adds to the create's result.
 */
export type ChainMiddlewareDefinition<
  TName extends string = string,
  TOptions = unknown,
  TResult extends object = object,
> = {
  readonly name: TName;
  readonly [definitionBrand]: { options: TOptions; result: TResult };
};
export type AnyChainMiddlewareDefinition = ChainMiddlewareDefinition<string, any>;

type CoreCreateField = "typeName" | "input" | "id" | "priority" | "schedule" | "blockers";

/**
 * A name is the create option it reads, so it is none of core's create fields; `createClient`
 * also rejects a key of its transaction context.
 */
export type ChainMiddlewareName<TName extends string> = TName extends CoreCreateField
  ? never
  : TName;

/**
 * `options` left out: a create passes nothing. A type that includes `undefined`: a create may leave
 * it out, as a one-off run of a recurring chain type does.
 */
export declare function defineChainMiddleware<
  const TName extends string,
  TOptions = undefined,
  TResult extends object = {},
>(definition: {
  name: ChainMiddlewareName<TName>;
  options?: Typed<TOptions>;
  result?: Typed<TResult>;
}): ChainMiddlewareDefinition<TName, TOptions, TResult>;

export type OptionsOf<T> = T extends ChainMiddlewareDefinition<any, infer O, any> ? O : never;
export type ResultOf<T> = T extends ChainMiddlewareDefinition<any, any, infer R> ? R : never;
export type NameOf<T> = T extends ChainMiddlewareDefinition<infer N, any, any> ? N : never;

// ---------------------------------------------------------------------------------------------
// Hooks
// ---------------------------------------------------------------------------------------------

/** One create as a middleware sees it: untyped, with its own options and the whole request's. */
export type ChainCreateItem<TOptions> = {
  /** Generated before the outermost middleware runs, or the caller's. */
  id: string;
  typeName: string;
  input: unknown;
  priority: number;
  schedule: Schedule | undefined;
  options: TOptions;
  /** Every listed middleware's options by name, opaque: what a recurrence's tick passes. */
  middlewares: Record<string, unknown>;
};

/** One create handed on to the middlewares inside and core. */
export type ChainCreateNext<TOptions> = ChainCreateItem<TOptions> & {
  /**
   * Adds this middleware's gate: the head is created `gated`. Another middleware's gate, from
   * outside or inside, stays.
   */
  gated?: boolean;
};

/** Per item: the chain, and whether this call created it or a middleware inside returned one. */
export type ChainCreated = { chain: AnyChain; created: boolean };

/** One outcome as a middleware sees it: the job, its chain, and what the caller applies. */
export type JobOutcomeItem = {
  job: { id: string; typeName: string; chainId: string; chainTypeName: string };
  outcome: { output: unknown } | { continueWith: unknown } | { reschedule: Schedule };
};

/**
 * Core's operations, bound to the hook's transaction: the client's batch methods, untyped, and
 * `admitChains`. A middleware works on any chain type the application lists it on. Each runs the
 * wrappers of the chain types it touches, this middleware's included. Results are positional.
 */
export type ChainOps<TMode extends "sync" | "async"> = {
  /** `lock: "exclusive"` locks the heads, as the client's `getChains` does. */
  getChains: (options: {
    ids: string[];
    lock?: "exclusive";
  }) => ModeResult<TMode, (AnyChain | undefined)[]>;
  createChains: (options: {
    items: ({
      typeName: string;
      input: unknown;
      priority?: number;
      schedule?: Schedule;
    } & Record<string, unknown>)[];
  }) => ModeResult<TMode, AnyChain[]>;
  deleteChains: (options: { ids: string[] }) => ModeResult<TMode, AnyChain[]>;
  /** NEW, also on the client. Replaces pending chains' input, validated by their entry type. */
  setChainInputs: (options: {
    items: { id: string; input: unknown }[];
  }) => ModeResult<TMode, (AnyChain | undefined)[]>;
  setChainPriorities: (options: {
    items: { id: string; priority: number }[];
  }) => ModeResult<TMode, AnyChain[]>;
  applyJobOutcomes: (options: {
    items: { job: { id: string }; reschedule: Schedule }[];
  }) => ModeResult<TMode, AnyChain[]>;
  /**
   * NEW. Removes this middleware's gate from the chains, locking their heads in ID order. A head
   * left without gates turns `pending`, and workers are notified after commit. Returns the chains
   * it removed its gate from, with the gates left: not a chain it did not gate, or one gone.
   */
  admitChains: (options: { ids: string[] }) => ModeResult<TMode, AnyChain[]>;
};

export type HookContext<TStateAdapter extends AnyStateAdapter> = {
  /** The transaction of the write that runs the hook: the middleware's rows go through it. */
  txCtx: TxContextOf<TStateAdapter>;
  /** The client's state adapter, the one the middleware was made with. */
  stateAdapter: TStateAdapter;
  chains: ChainOps<ModeOf<TStateAdapter>>;
};

/**
 * Wrappers around the client's batch methods; a single-chain method runs them with one item. Each
 * runs once per call, with the items whose chain type lists the middleware, outermost first. A
 * wrapper locks its rows before `next`, so rows lock in the client's list order and before any
 * head; after `next` it writes only rows it holds. A wrapper that locks heads before `next` goes
 * last in the list, as debounce does.
 */
export type ChainMiddlewareHooks<
  TDefinition extends AnyChainMiddlewareDefinition,
  TStateAdapter extends AnyStateAdapter,
> = {
  /**
   * Around `createChains`. `next` may get fewer items; returns per item the chain, whether it was
   * created, and the middleware's result.
   */
  wrapCreateChains?: (
    ctx: HookContext<TStateAdapter> & {
      items: ChainCreateItem<OptionsOf<TDefinition>>[];
      next: (
        items: ChainCreateNext<OptionsOf<TDefinition>>[],
      ) => ModeResult<ModeOf<TStateAdapter>, ChainCreated[]>;
    },
  ) => ModeResult<ModeOf<TStateAdapter>, (ChainCreated & { result: ResultOf<TDefinition> })[]>;
  /** Around `deleteChains`, before any head is locked. `next` returns what it deleted, locked. */
  wrapDeleteChains?: (
    ctx: HookContext<TStateAdapter> & {
      ids: string[];
      next: () => ModeResult<ModeOf<TStateAdapter>, AnyChain[]>;
    },
  ) => ModeResult<ModeOf<TStateAdapter>, AnyChain[]>;
  /** Around `setChainPriorities`, before any head is locked. */
  wrapSetChainPriorities?: (
    ctx: HookContext<TStateAdapter> & {
      items: { id: string; priority: number }[];
      next: () => ModeResult<ModeOf<TStateAdapter>, AnyChain[]>;
    },
  ) => ModeResult<ModeOf<TStateAdapter>, AnyChain[]>;
  /**
   * Around `applyJobOutcomes`, an attempt handler's or a workerless one. `next` returns each job's
   * chain after the write: completed by an output, or pending with a new start by a reschedule of
   * its head. The handler's transaction may hold the heads already, from `fenceJob`, so the
   * wrapper reads and locks no rows: it creates a chain of the middleware's own job type with
   * `chains.createChains`, and that job does the work in its own transaction. A throw rolls the
   * outcomes back, so an attempt fails and retries.
   */
  wrapApplyJobOutcomes?: (
    ctx: HookContext<TStateAdapter> & {
      items: JobOutcomeItem[];
      next: () => ModeResult<ModeOf<TStateAdapter>, AnyChain[]>;
    },
  ) => ModeResult<ModeOf<TStateAdapter>, AnyChain[]>;
};

// ---------------------------------------------------------------------------------------------
// Implementation
// ---------------------------------------------------------------------------------------------

/**
 * A middleware's own operations, such as stopping a recurrence by key. The client exposes them as
 * `client.middlewares[name]`, taking the caller's transaction context beside their options, and
 * runs them in the client's mode with this hook context; a middleware's own job runs them too. A
 * method locks its rows before any head. One that holds its rows across a call that runs
 * wrappers, as recurrence's stop and tick do, puts its middleware first in the list.
 */
export type ChainMiddlewareMethods<TStateAdapter extends AnyStateAdapter> = Record<
  string,
  (ctx: HookContext<TStateAdapter>, options: any) => ModeResult<ModeOf<TStateAdapter>, unknown>
>;

/**
 * What `createClient` takes. The brand accepts the state adapters the hooks were written for, so
 * the client's must be assignable to it; `createClient` also throws unless it is the very adapter
 * the middleware was made with.
 */
export type ChainMiddleware<
  TDefinition extends AnyChainMiddlewareDefinition,
  TStateAdapter extends AnyStateAdapter,
  TMethods = {},
> = {
  readonly definition: TDefinition;
  /** Checked at runtime to be the client's own. */
  readonly stateAdapter: object;
  readonly methods: TMethods;
  readonly [implementationBrand]: { readonly accepts: (stateAdapter: TStateAdapter) => void };
};
export type AnyChainMiddleware = ChainMiddleware<AnyChainMiddlewareDefinition, any, any>;

/**
 * Implements a definition over a state adapter, as `createProcessors` takes the client: the
 * adapter types the hooks' transaction context, mode and IDs. Over an adapter of one mode the
 * hooks are written in that mode; queuert's own are written with `syncAsync` against
 * `StateAdapter<any, Mode>` and run in either. A hook returning a promise in the sync mode throws,
 * as `withTransaction` does. Throws when the definition adds result fields and there is no
 * `wrapCreateChains`.
 */
export declare function createChainMiddleware<
  TDefinition extends AnyChainMiddlewareDefinition,
  TStateAdapter extends AnyStateAdapter,
  const TMethods extends ChainMiddlewareMethods<TStateAdapter> = {},
>(
  definition: TDefinition,
  implementation: {
    stateAdapter: TStateAdapter;
    methods?: TMethods;
  } & ChainMiddlewareHooks<TDefinition, TStateAdapter>,
): ChainMiddleware<TDefinition, TStateAdapter, TMethods>;

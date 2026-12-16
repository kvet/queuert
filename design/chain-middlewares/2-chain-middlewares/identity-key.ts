/*
 * Slice 2, the identity key: declarations only, on slice 1. Today's deduplication key becomes the
 * chain's identity key: which chain this is, read by key across chain types. Core's
 * `deduplication` option leaves for the legacy middleware in `middlewares.ts`.
 */

import type * as Chains from "../1-blocked-jobs/api.ts";

export * from "../1-blocked-jobs/api.ts";

/** A chain, with the identity key it was created with. */
export type Chain<D, T extends keyof D> = {
  [K in T]: Chains.Chain<D, K> & {
    /** Which chain this is, such as `order:42`; `null` when it was created without one. */
    identityKey: string | null;
  };
}[T];

/**
 * The chains `listChains` and `countChains` match. With `identityKey`, `typeName` is optional: one
 * read finds the key's chains of every chain type, and a type narrows it.
 */
export type ChainFilter<TTypeName> = (
  | { typeName: TTypeName; identityKey?: string }
  | { typeName?: TTypeName; identityKey: string }
) & { from?: Date; to?: Date } & Chains.ChainStatusOrder;

/**
 * A create with an identity key locks it before anything else in the create, so creates under one
 * key take turns. Set at create and never changed.
 */
export type NewChain<D, T extends Chains.EntryNames<D>> = Chains.NewChain<D, T> & {
  identityKey?: string | null;
};

export type Client<D, TTxContext> = Omit<
  Chains.Client<D, TTxContext>,
  "createChain" | "getChain" | "listChains" | "countChains" | "deleteChains"
> & {
  createChain: <T extends Chains.EntryNames<D>>(
    options: NewChain<D, T> & TTxContext,
  ) => Promise<Chain<D, T>>;
  getChain: <T extends Chains.EntryNames<D> = Chains.EntryNames<D>>(
    options: { id: string; typeName?: T } & Chains.LockableRead<TTxContext>,
  ) => Promise<Chain<D, T> | undefined>;
  listChains: <T extends Chains.EntryNames<D> = Chains.EntryNames<D>>(
    options: ChainFilter<T> & Chains.ListOptions & Partial<TTxContext>,
  ) => Promise<Chains.Page<Chain<D, T>>>;
  countChains: (
    options: { filters: ChainFilter<Chains.EntryNames<D>>[] } & Partial<TTxContext>,
  ) => Promise<Chains.Count[]>;
  deleteChains: <T extends Chains.EntryNames<D> = Chains.EntryNames<D>>(
    options: { ids: string[] } & TTxContext,
  ) => Promise<Chain<D, T>[]>;
};

export declare function createClient<
  const TJobTypes extends Chains.JobTypes<any>,
  TTxContext,
>(options: {
  stateAdapter: Chains.StateAdapter<TTxContext>;
  jobTypes: TJobTypes;
}): Client<Chains.DefinitionsOf<TJobTypes>, TTxContext>;

/*
 * Slice 4, gated chains: declarations only, on slice 2. A pending chain may be gated until
 * something admits it. A gate is a string on the head row, not an entity: nothing opens or closes
 * it, and a fact such as a tenant being onboarded lives in the application's own table.
 */

import type * as Middlewares from "../2-chain-middlewares/api.ts";

export * from "../2-chain-middlewares/api.ts";

/** A chain, with the gate it waits at. */
export type Chain<D, T extends keyof D> = {
  [K in T]: Middlewares.Chain<D, K> & {
    /** Where the chain waits, such as `onboarding:t1`; `null` once admitted or never gated. */
    gate: string | null;
  };
}[T];

/**
 * The chains `listChains` and `countChains` match. With `gate`, `typeName` is optional: one read
 * finds a gate's chains of every type, always in the claim's order, the highest priority first,
 * then the earliest due, so the next to admit comes first.
 */
export type ChainFilter<TTypeName> =
  | Middlewares.ChainFilter<TTypeName>
  | {
      gate: string;
      typeName?: TTypeName;
      /** Gated chains are pending. */
      status?: undefined;
      orderBy?: undefined;
      from?: undefined;
      to?: undefined;
    };

/** A gated head stays `pending`, and the claim never takes it until the chain is admitted. */
export type NewChain<D, T extends Middlewares.EntryNames<D>> = Middlewares.NewChain<D, T> & {
  gate?: string;
};

export type Client<D, TTxContext> = Omit<
  Middlewares.Client<D, TTxContext>,
  "createChain" | "getChain" | "listChains" | "countChains" | "deleteChains"
> & {
  createChain: <T extends Middlewares.EntryNames<D>>(
    options: NewChain<D, T> & TTxContext,
  ) => Promise<Chain<D, T> & Middlewares.CreateResult<D, T>>;
  getChain: <T extends Middlewares.EntryNames<D> = Middlewares.EntryNames<D>>(
    options: { id: string; typeName?: T } & Middlewares.LockableRead<TTxContext>,
  ) => Promise<Chain<D, T> | undefined>;
  listChains: <T extends Middlewares.EntryNames<D> = Middlewares.EntryNames<D>>(
    options: ChainFilter<T> & Middlewares.ListOptions & Partial<TTxContext>,
  ) => Promise<Middlewares.Page<Chain<D, T>>>;
  countChains: (
    options: { filters: ChainFilter<Middlewares.EntryNames<D>>[] } & Partial<TTxContext>,
  ) => Promise<Middlewares.Count[]>;
  deleteChains: <T extends Middlewares.EntryNames<D> = Middlewares.EntryNames<D>>(
    options: { ids: string[] } & TTxContext,
  ) => Promise<Chain<D, T>[]>;
  /**
   * Clears the gate of at most 100 chains, checked at runtime, locking their heads in id order,
   * and returns the chains it admitted. A chain that is not gated or no longer exists is left
   * out. Admission is never revoked: an admitted chain is not gated again.
   */
  admit: (
    options: { ids: string[] } & TTxContext,
  ) => Promise<Chain<D, Middlewares.EntryNames<D>>[]>;
};

export declare function createClient<
  const TJobTypes extends Middlewares.JobTypes<any>,
  TTxContext extends Middlewares.ClientTxContext<Middlewares.DefinitionsOf<TJobTypes>>,
>(options: {
  stateAdapter: Middlewares.StateAdapter<TTxContext>;
  jobTypes: TJobTypes;
}): Client<Middlewares.DefinitionsOf<TJobTypes>, TTxContext>;

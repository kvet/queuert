/* Helpers core's own middlewares share. Internal: not exported from `queuert`. */

import type { Mode, StateAdapter } from "../core.ts";
import type { AnyChainMiddlewareDefinition, ChainMiddlewareHooks } from "./middleware.ts";

/** A client that has `TTypeName` among its job types, for a middleware's processors. */
export type ClientWith<TClient, TTypeName extends string> = TClient &
  (TClient extends { createChain: (options: infer O extends { typeName: string }) => any }
    ? TTypeName extends O["typeName"]
      ? unknown
      : { [K in `Error: mount the job types of ${TTypeName} on the client`]: never }
    : never);

/** A hook's context, by hook name, for a definition over a state adapter type. */
export type Ctx<
  TDefinition extends AnyChainMiddlewareDefinition,
  TStateAdapter extends StateAdapter<any, Mode>,
  THook extends keyof ChainMiddlewareHooks<TDefinition, TStateAdapter>,
> = Parameters<NonNullable<ChainMiddlewareHooks<TDefinition, TStateAdapter>[THook]>>[0];

export const sortedKeys = (keys: string[]) => [...new Set(keys)].sort();

/** The first item per key, skipping keys that already have their chain. */
export const firstPerKey = <T>(
  items: T[],
  keyOf: (item: T) => string | undefined,
  skip: Set<string>,
) => {
  const first = new Map<string, number>();
  items.forEach((item, index) => {
    const key = keyOf(item);
    if (key !== undefined && !skip.has(key) && !first.has(key)) first.set(key, index);
  });
  return first;
};

/** The items to hand on: every item without a key, and the first per key. */
export const creatingIndexes = <T>(
  items: T[],
  keyOf: (item: T) => string | undefined,
  first: Map<string, number>,
) =>
  items.flatMap((item, index) => {
    const key = keyOf(item);
    return key === undefined || first.get(key) === index ? [index] : [];
  });

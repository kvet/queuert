/*
 * Slice 4: legacy deduplication, its store and its middleware, in core.
 * The store's rules, on every adapter:
 * - Rows are namespaced by the middleware's `name`, so two recurrences share a table.
 * - A `lock…` method is a write, an upsert of the key's row, so REPEATABLE READ raises a
 *   serialization error instead of reading stale rows; SQLite's deferred transaction takes its
 *   write lock there. Keys are locked in order, so overlapping batches do not deadlock.
 * - What a `lock…` or `release…` returns beyond the key's own row is read by a statement that
 *   starts after the lock is held: a PostgreSQL statement that locks and reads at once reads the
 *   snapshot from before its lock wait and misses the chain the holder created.
 * - Results are positional, in the order of the input, `undefined` for nothing.
 * - In-process rows join the transaction's undo journal.
 */

import type { AnyChain } from "../2-gates/api.ts";
import {
  type Ctx,
  creatingIndexes,
  firstPerKey,
  sortedKeys,
} from "../3-chain-middlewares/internal.ts";
import {
  type ChainMiddlewareDefinition,
  type ChainMiddlewareName,
  type HookContext,
  type OptionsOf,
  type ResultOf,
  createChainMiddleware,
  defineChainMiddleware,
} from "../3-chain-middlewares/middleware.ts";
import {
  type Mode,
  type ModeResult,
  type Schedule,
  type StateAdapter,
  type Typed,
  step,
  syncAsync,
  typed,
} from "../core.ts";

type Tx<TTxContext> = { txCtx: TTxContext; name: string };

export type DeduplicationKey = { typeName: string; key: string };

export type LegacyDeduplicationStateAdapter<TTxContext, TMode extends Mode> = {
  /** Upserts the keys' rows and returns, from `RETURNING`, the chain each points at. */
  lockDeduplicationKeys: (
    options: Tx<TTxContext> & { keys: DeduplicationKey[] },
  ) => ModeResult<TMode, (string | undefined)[]>;
  setDeduplicationChains: (
    options: Tx<TTxContext> & { rows: (DeduplicationKey & { chainId: string })[] },
  ) => ModeResult<TMode, void>;
  /** Deletes the rows pointing at the chains, before core deletes them. */
  releaseDeduplicationChains: (
    options: Tx<TTxContext> & { chainIds: string[] },
  ) => ModeResult<TMode, void>;
};

/**
 * dev's option and result under dev's name, so a create's call is unchanged once the chain type
 * lists it. Keys are per chain type, as on dev. The adapter's migration copies, per type and key,
 * the newest head carrying `chain_deduplication_key`; core stops writing the column in this major
 * and drops it, with this middleware, in the next.
 */
export const legacyDeduplication = defineChainMiddleware({
  name: "deduplication",
  options: typed<{ key: string; scope: "incomplete" | "any" } | undefined>(),
  result: typed<{ deduplicated: boolean }>(),
});

type LegacyDeduplicationAdapter = StateAdapter<any, Mode> &
  LegacyDeduplicationStateAdapter<any, Mode>;
type LegacyCtx<THook extends "wrapCreateChains" | "wrapDeleteChains"> = Ctx<
  typeof legacyDeduplication,
  LegacyDeduplicationAdapter,
  THook
>;

export const createLegacyDeduplicationMiddleware = (options: {
  stateAdapter: LegacyDeduplicationAdapter;
}) =>
  createChainMiddleware(legacyDeduplication, {
    stateAdapter: options.stateAdapter,

    wrapCreateChains: syncAsync(function* ({
      items,
      txCtx,
      stateAdapter,
      chains,
      next,
    }: LegacyCtx<"wrapCreateChains">) {
      const name = legacyDeduplication.name;
      const keyOf = (item: (typeof items)[number]) =>
        item.options === undefined ? undefined : `${item.typeName}\0${item.options.key}`;
      const keys = sortedKeys(items.flatMap((item) => keyOf(item) ?? []));
      const pointed = yield* step(
        stateAdapter.lockDeduplicationKeys({
          txCtx,
          name,
          keys: keys.map((k) => ({ typeName: k.split("\0")[0], key: k.split("\0")[1] })),
        }),
      );
      const found = yield* step(chains.getChains({ ids: pointed.flatMap((id) => id ?? []) }));
      const existing = new Map(
        keys.flatMap((key, index) => {
          const chain = found.find((c) => c !== undefined && c.id === pointed[index]);
          return chain === undefined ? [] : [[key, chain] as const];
        }),
      );
      // A key matches by the scope of its first item in the batch.
      const matched = new Set(
        keys.filter((key) => {
          const chain = existing.get(key);
          const scope = items.find((item) => keyOf(item) === key)!.options!.scope;
          return chain !== undefined && (scope === "any" || chain.status !== "completed");
        }),
      );
      const first = firstPerKey(items, keyOf, matched);
      const creating = creatingIndexes(items, keyOf, first);
      const handed = yield* step(next(creating.map((index) => items[index])));
      const createdAt = new Map(creating.map((index, position) => [index, handed[position]]));
      yield* step(
        stateAdapter.setDeduplicationChains({
          txCtx,
          name,
          rows: [...first.values()].map((index) => ({
            typeName: items[index].typeName,
            key: items[index].options!.key,
            chainId: createdAt.get(index)!.chain.id,
          })),
        }),
      );
      return items.map((item, index) => {
        const handedOn = createdAt.get(index);
        if (handedOn !== undefined) return { ...handedOn, result: { deduplicated: false } };
        const key = keyOf(item)!;
        const chain = matched.has(key) ? existing.get(key)! : createdAt.get(first.get(key)!)!.chain;
        return { chain, created: false, result: { deduplicated: true } };
      });
    }),

    // The rows go before core locks the heads: rows, then heads, as a create takes them.
    wrapDeleteChains: syncAsync(function* ({
      ids,
      txCtx,
      stateAdapter,
      next,
    }: LegacyCtx<"wrapDeleteChains">) {
      yield* step(
        stateAdapter.releaseDeduplicationChains({
          txCtx,
          name: legacyDeduplication.name,
          chainIds: ids,
        }),
      );
      return yield* step(next());
    }),
  });

/*
 * Slice 7: debounce, its store and its middleware, in core.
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

import type { ReadLocks } from "../1-read-locks/api.ts";
import type { AnyChain } from "../3-gates/api.ts";
import {
  type Ctx,
  creatingIndexes,
  firstPerKey,
  sortedKeys,
} from "../4-chain-middlewares/internal.ts";
import {
  type ChainMiddlewareDefinition,
  type ChainMiddlewareName,
  type HookContext,
  type OptionsOf,
  type ResultOf,
  createChainMiddleware,
  defineChainMiddleware,
} from "../4-chain-middlewares/middleware.ts";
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

/** A generic definition's result, which TypeScript cannot narrow inside the factory. */
const debounceResult = <TDefinition>(debounced: boolean) =>
  ({ debounced }) as ResultOf<TDefinition>;

type Tx<TTxContext> = { txCtx: TTxContext; name: string };

export type DebounceRow = { key: string; chainId: string };

export type DebounceStateAdapter<TTxContext, TMode extends Mode> = {
  /** Upserts the keys' rows, then reads their chains. */
  lockDebounceKeys: (
    options: Tx<TTxContext> & { keys: string[] },
  ) => ModeResult<TMode, DebounceRow[]>;
  /** Locks the keys of the chains, then reads every chain under them. */
  lockDebounceChains: (
    options: Tx<TTxContext> & { chainIds: string[] },
  ) => ModeResult<TMode, DebounceRow[]>;
  addDebounceChains: (options: Tx<TTxContext> & { rows: DebounceRow[] }) => ModeResult<TMode, void>;
  /**
   * Locks the chains' keys, deletes their rows, deletes a key's row once it has no chains, and
   * returns the chains left under the keys: the pending ones to admit.
   */
  releaseDebounceChains: (
    options: Tx<TTxContext> & { chainIds: string[] },
  ) => ModeResult<TMode, DebounceRow[]>;
};

export type DebounceDefinition<TName extends string> = ChainMiddlewareDefinition<
  TName,
  { key: string; delayMs: number },
  { debounced: boolean }
>;

export declare function defineDebounceMiddleware<const TName extends string>(options: {
  name: ChainMiddlewareName<TName>;
}): DebounceDefinition<TName>;

type DebounceAdapter = StateAdapter<any, Mode> &
  DebounceStateAdapter<any, Mode> &
  ReadLocks<string>;

export const createDebounceMiddleware = <TDefinition extends DebounceDefinition<string>>(
  definition: TDefinition,
  options: { stateAdapter: DebounceAdapter },
) => {
  type DebounceCtx<
    THook extends
      | "wrapCreateChains"
      | "wrapSetChainPriorities"
      | "wrapDeleteChains"
      | "wrapApplyJobOutcomes",
  > = Ctx<TDefinition, DebounceAdapter, THook>;
  const name: string = definition.name;
  const headLock = options.stateAdapter.readLocks.includes("skip") ? "skip" : "exclusive";

  return createChainMiddleware(definition, {
    stateAdapter: options.stateAdapter,

    // Keys, then heads; the heads are read unlocked and only the pending ones are rescheduled,
    // so a create never waits for a running head a completion holds. The head's ID is the chain's.
    wrapCreateChains: syncAsync(function* ({
      items,
      txCtx,
      stateAdapter,
      chains,
      next,
    }: DebounceCtx<"wrapCreateChains">) {
      const keys = sortedKeys(items.map((item) => item.options.key));
      const rows = yield* step(stateAdapter.lockDebounceKeys({ txCtx, name, keys }));
      const found = yield* step(chains.getChains({ ids: rows.map((row) => row.chainId) }));
      const pending = new Map<string, AnyChain>();
      const running = new Set<string>();
      rows.forEach((row, index) => {
        const chain = found[index];
        if (chain?.status === "pending") pending.set(row.key, chain);
        if (chain?.status === "running") running.add(row.key);
      });
      // The pending heads are locked without waiting. One another transaction holds is starting:
      // a claim is taking it, or a completion that fenced it waits for the key this create holds,
      // so waiting would deadlock. It counts as running, as does one a claim started meanwhile.
      // An adapter without "skip" has one writer, which this create is, so its lock never waits.
      const pendingKeys = [...pending.keys()];
      const locked = yield* step(
        chains.getChains({ ids: pendingKeys.map((key) => pending.get(key)!.id), lock: headLock }),
      );
      pendingKeys.forEach((key, index) => {
        const chain = locked[index];
        if (chain?.status !== "pending") {
          pending.delete(key);
          running.add(key);
        }
      });
      // Its start moves to the batch's last create under the key. The heads are held now, so
      // neither write waits.
      const delayOf = new Map(items.map((item) => [item.options.key, item.options.delayMs]));
      yield* step(
        chains.applyJobOutcomes({
          items: [...pending].map(([key, chain]) => ({
            job: { id: chain.id },
            reschedule: { afterMs: delayOf.get(key)! },
          })),
        }),
      );
      // The newest input wins: the batch's last create under the key.
      const inputOf = new Map(items.map((item) => [item.options.key, item.input]));
      const replaced = yield* step(
        chains.setChainInputs({
          items: [...pending].map(([key, chain]) => ({ id: chain.id, input: inputOf.get(key) })),
        }),
      );
      [...pending.keys()].forEach((key, index) => pending.set(key, replaced[index]!));

      const keyOf = (item: (typeof items)[number]) => item.options.key;
      const first = firstPerKey(items, keyOf, new Set(pending.keys()));
      const creating = [...first.values()];
      const handed = yield* step(
        next(
          creating.map((index) => {
            const item = items[index];
            return {
              ...item,
              schedule: { afterMs: delayOf.get(item.options.key)! },
              gated: running.has(item.options.key),
            };
          }),
        ),
      );
      const createdAt = new Map(creating.map((index, position) => [index, handed[position]]));
      yield* step(
        stateAdapter.addDebounceChains({
          txCtx,
          name,
          rows: [...first].flatMap(([key, index]) => {
            const handedOn = createdAt.get(index)!;
            return handedOn.created ? [{ key, chainId: handedOn.chain.id }] : [];
          }),
        }),
      );
      return items.map((item, index) => {
        const handedOn = createdAt.get(index);
        if (handedOn !== undefined)
          return { ...handedOn, result: debounceResult<TDefinition>(false) };
        const key = item.options.key;
        const chain = pending.get(key) ?? createdAt.get(first.get(key)!)!.chain;
        return { chain, created: false, result: debounceResult<TDefinition>(true) };
      });
    }),

    // A priority change takes the chains' keys first, as a create does, so a pending head is
    // only ever held without its key by a claim.
    wrapSetChainPriorities: syncAsync(function* ({
      items,
      txCtx,
      stateAdapter,
      next,
    }: DebounceCtx<"wrapSetChainPriorities">) {
      yield* step(
        stateAdapter.lockDebounceChains({ txCtx, name, chainIds: items.map((item) => item.id) }),
      );
      return yield* step(next());
    }),

    // Keys, then heads; the pending chain left under a key is admitted after the delete.
    wrapDeleteChains: syncAsync(function* ({
      ids,
      txCtx,
      stateAdapter,
      chains,
      next,
    }: DebounceCtx<"wrapDeleteChains">) {
      const left = yield* step(stateAdapter.releaseDebounceChains({ txCtx, name, chainIds: ids }));
      const deleted = yield* step(next());
      const waiting = left.filter((row) => !deleted.some((chain) => chain.id === row.chainId));
      if (waiting.length > 0) {
        yield* step(chains.admitChains({ ids: waiting.map((row) => row.chainId) }));
      }
      return deleted;
    }),

    // Keys first, then core's write. A workerless reschedule of a pending head thereby takes its
    // key before the head, as a create does. In an attempt handler `fenceJob` already holds the
    // running head: the completion takes the key after it, then admits the pending head, and a
    // create holds the key and never waits for a head.
    wrapApplyJobOutcomes: syncAsync(function* ({
      items,
      txCtx,
      stateAdapter,
      chains,
      next,
    }: DebounceCtx<"wrapApplyJobOutcomes">) {
      yield* step(
        stateAdapter.lockDebounceChains({
          txCtx,
          name,
          chainIds: items.map((item) => item.job.chainId),
        }),
      );
      const after = yield* step(next());
      const completed = after.filter((chain) => chain.status === "completed");
      if (completed.length === 0) return after;
      const left = yield* step(
        stateAdapter.releaseDebounceChains({ txCtx, name, chainIds: completed.map((c) => c.id) }),
      );
      if (left.length > 0) {
        yield* step(chains.admitChains({ ids: left.map((row) => row.chainId) }));
      }
      return after;
    }),
  });
};

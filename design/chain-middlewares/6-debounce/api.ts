/*
 * Slice 6: debounce, its store and its middleware, in core.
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
import type { Client, JobTypeDefinitions, JobTypes } from "../3-chain-middlewares/client.ts";
import {
  type ClientWith,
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
  type AnyStateAdapter,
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
  /** Locks the keys of the chains, then reads every row under them. */
  lockDebounceChains: (
    options: Tx<TTxContext> & { chainIds: string[] },
  ) => ModeResult<TMode, DebounceRow[]>;
  addDebounceChains: (options: Tx<TTxContext> & { rows: DebounceRow[] }) => ModeResult<TMode, void>;
  /**
   * Locks the chains' keys, deletes their rows, deletes a key's row once it has no chains, and
   * returns the rows left under the keys.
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

type DebounceAdapter = StateAdapter<any, Mode> & DebounceStateAdapter<any, Mode>;

type Release = { chainIds: string[] };

/** The chain type a completion schedules its release with, one per debounce middleware. */
export type DebounceReleaseTypeName<TName extends string> = `queuert/${TName}/release`;
const releaseTypeName = <TName extends string>(name: TName): DebounceReleaseTypeName<TName> =>
  `queuert/${name}/release`;

/** The release's job type, mounted beside the application's job types, as cleanup's is. */
export declare function defineDebounceJobTypes<TName extends string>(
  definition: DebounceDefinition<TName>,
): JobTypes<{
  [K in DebounceReleaseTypeName<TName>]: {
    entry: true;
    input: Release;
    output: null;
    middlewares: readonly [];
  };
}>;

/**
 * Runs `client.middlewares[name].release` with the job's input and completes the job in the same
 * transaction. Without them on a worker, gated chains wait until a worker mounts them.
 */
export declare function createDebounceProcessors<
  TName extends string,
  TClient extends Client<JobTypeDefinitions, AnyStateAdapter, any>,
>(options: {
  definition: DebounceDefinition<TName>;
  client: ClientWith<TClient, DebounceReleaseTypeName<TName>>;
}): { readonly processors: unknown };

export const createDebounceMiddleware = <TDefinition extends DebounceDefinition<string>>(
  definition: TDefinition,
  options: { stateAdapter: DebounceAdapter },
) => {
  type DebounceCtx<THook extends "wrapCreateChains" | "wrapDeleteChains" | "wrapApplyJobOutcomes"> =
    Ctx<TDefinition, DebounceAdapter, THook>;
  const name: string = definition.name;

  // A key whose chains have all ended or wait on its gate admits its gated chain: one running or
  // pending without the gate keeps it waiting. Releases reconcile, so a late or repeated one, or
  // one after a create took the key, admits nothing it should not.
  const admitWaiting = syncAsync(function* (
    { chains }: HookContext<DebounceAdapter>,
    left: DebounceRow[],
  ) {
    const found = yield* step(chains.getChains({ ids: left.map((row) => row.chainId) }));
    const busy = new Set(
      left.flatMap((row, index) => {
        const chain = found[index];
        const holds =
          chain?.status === "running" || (chain?.status === "pending" && chain.gates.length === 0);
        return holds ? [row.key] : [];
      }),
    );
    const waiting = left.filter((row, index) => {
      const chain = found[index];
      return !busy.has(row.key) && chain?.status === "pending" && chain.gates.includes(name);
    });
    if (waiting.length > 0) {
      yield* step(chains.admitChains({ ids: waiting.map((row) => row.chainId) }));
    }
  });

  return createChainMiddleware(definition, {
    stateAdapter: options.stateAdapter,
    // `client.middlewares[name].release`: what a completion schedules.
    methods: {
      release: syncAsync(function* (ctx: HookContext<DebounceAdapter>, { chainIds }: Release) {
        const { txCtx, stateAdapter } = ctx;
        const left = yield* step(stateAdapter.releaseDebounceChains({ txCtx, name, chainIds }));
        yield* step(admitWaiting(ctx, left));
      }),
    },

    // Keys, then heads. A pending head is locked and waited for: what holds it is a claim, which
    // starts it, or a transaction that takes no debounce key after it, as a completion does not.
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
      rows.forEach((row, index) => {
        const chain = found[index];
        if (chain?.status === "pending") pending.set(row.key, chain);
      });
      const pendingKeys = [...pending.keys()];
      const locked = yield* step(
        chains.getChains({
          ids: pendingKeys.map((key) => pending.get(key)!.id),
          lock: "exclusive",
        }),
      );
      // A claim may have started a pending chain before its head was locked. A completed chain
      // whose release has not run yet leaves its key free.
      const statusOf = new Map(
        [...found, ...locked].flatMap((chain) =>
          chain ? [[chain.id, chain.status] as const] : [],
        ),
      );
      pendingKeys.forEach((key) => {
        if (statusOf.get(pending.get(key)!.id) !== "pending") pending.delete(key);
      });
      const running = new Set(
        rows.flatMap((row) => (statusOf.get(row.chainId) === "running" ? [row.key] : [])),
      );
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

    // Keys, then heads; the chain left waiting under a key is admitted after the delete.
    wrapDeleteChains: syncAsync(function* (ctx: DebounceCtx<"wrapDeleteChains">) {
      const { ids, txCtx, stateAdapter, next } = ctx;
      yield* step(stateAdapter.lockDebounceChains({ txCtx, name, chainIds: ids }));
      const deleted = yield* step(next());
      const left = yield* step(
        stateAdapter.releaseDebounceChains({
          txCtx,
          name,
          chainIds: deleted.map((chain) => chain.id),
        }),
      );
      yield* step(admitWaiting(ctx, left));
      return deleted;
    }),

    // The handler may hold the heads already, so the release runs in its own transaction.
    wrapApplyJobOutcomes: syncAsync(function* ({
      chains,
      next,
    }: DebounceCtx<"wrapApplyJobOutcomes">) {
      const after = yield* step(next());
      const completed = after.filter((chain) => chain.status === "completed");
      if (completed.length === 0) return after;
      const release: Release = { chainIds: completed.map((chain) => chain.id) };
      yield* step(
        chains.createChains({
          items: [
            {
              typeName: releaseTypeName(name),
              input: release,
            },
          ],
        }),
      );
      return after;
    }),
  });
};

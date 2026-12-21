/*
 * Slice 6: recurrence, its store and its middleware, in core.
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

declare class ChainTypeMismatchError extends Error {}

/** A generic definition's result, which TypeScript cannot narrow inside the factory. */
const recurrenceResult = <TDefinition>(recurrenceExisted: boolean) =>
  ({ recurrenceExisted }) as ResultOf<TDefinition>;

type Tx<TTxContext> = { txCtx: TTxContext; name: string };

export type RecurrenceRequest = {
  typeName: string;
  priority: number;
  /** Every listed middleware's options, the recurrence's own with the newest rule. */
  middlewares: Record<string, unknown>;
};

export type RecurrenceRow = {
  key: string;
  /** `null` on the row a lock just inserted. */
  chainId: string | null;
  request: RecurrenceRequest | null;
};

export type RecurrenceStateAdapter<TTxContext, TMode extends Mode> = {
  /** Upserts the keys' rows and returns them from `RETURNING`. */
  lockRecurrences: (
    options: Tx<TTxContext> & { keys: string[] },
  ) => ModeResult<TMode, RecurrenceRow[]>;
  setRecurrences: (
    options: Tx<TTxContext> & {
      rows: { key: string; chainId: string; request: RecurrenceRequest }[];
    },
  ) => ModeResult<TMode, void>;
  /** Deletes the rows of ended runs and returns them, positional by chain. */
  releaseRecurrences: (
    options: Tx<TTxContext> & { chainIds: string[] },
  ) => ModeResult<TMode, (RecurrenceRow | undefined)[]>;
  /** Deletes the keys' rows, for a stop. */
  deleteRecurrences: (options: Tx<TTxContext> & { keys: string[] }) => ModeResult<TMode, void>;
  /** For `getRecurrence` and a dashboard. */
  getRecurrences: (
    options: Tx<TTxContext> & { keys: string[] },
  ) => ModeResult<TMode, (RecurrenceRow | undefined)[]>;
};

export type RecurrenceDefinition<TName extends string, TRule> = ChainMiddlewareDefinition<
  TName,
  { key: string; rule: TRule } | undefined,
  { recurrenceExisted: boolean }
>;

/**
 * `rule` is what a create stores for the next runs. Left out, it is `{ afterMs }`; a cron rule
 * declares its own type and the implementation's `nextRun` reads it.
 */
export declare function defineRecurrenceMiddleware<
  const TName extends string,
  TRule extends object = { afterMs: number },
>(options: {
  name: ChainMiddlewareName<TName>;
  rule?: Typed<TRule>;
}): RecurrenceDefinition<TName, TRule>;

type RecurrenceAdapter = StateAdapter<any, Mode> & RecurrenceStateAdapter<any, Mode>;

export const createRecurrenceMiddleware = <TDefinition extends RecurrenceDefinition<string, any>>(
  definition: TDefinition,
  options: {
    stateAdapter: RecurrenceAdapter;
    /**
     * The run after `completed`, or `null` to end the recurrence: it reads the completed chain and
     * decides. Left out, at the completed run's `dueSince` plus `afterMs`, with its input, so the
     * runs keep their grid; a run late by several periods is followed by runs already due, back
     * to back. Synchronous in both modes: it computes, it does not read. A throw rolls back the
     * completion, so the run's attempt fails and retries.
     */
    nextRun?: (args: {
      rule: NonNullable<OptionsOf<TDefinition>>["rule"];
      completed: AnyChain & { status: "completed" };
    }) => { schedule: Schedule; input?: unknown } | null;
  },
) => {
  type RecurrenceCtx<
    THook extends "wrapCreateChains" | "wrapDeleteChains" | "wrapApplyJobOutcomes",
  > = Ctx<TDefinition, RecurrenceAdapter, THook>;
  const name: string = definition.name;
  const nextRun =
    options.nextRun ??
    (({
      rule,
      completed,
    }: {
      rule: { afterMs: number };
      completed: AnyChain;
    }): { schedule: Schedule; input?: unknown } => ({
      schedule: { at: new Date(completed.dueSince.getTime() + rule.afterMs) },
    }));

  return createChainMiddleware(definition, {
    stateAdapter: options.stateAdapter,

    // `client.middlewares[name].getRecurrence` and `.stopRecurrence`.
    methods: {
      getRecurrence: syncAsync(function* (
        { txCtx, stateAdapter, chains }: HookContext<RecurrenceAdapter>,
        { key }: { key: string },
      ) {
        const [row] = yield* step(stateAdapter.getRecurrences({ txCtx, name, keys: [key] }));
        if (row?.chainId == null) return undefined;
        const [run] = yield* step(chains.getChains({ ids: [row.chainId] }));
        return run === undefined ? undefined : { key, run, request: row.request! };
      }),
      /** Deletes the live run, running or not, and the key's row: no next run follows. */
      stopRecurrence: syncAsync(function* (
        { txCtx, stateAdapter, chains }: HookContext<RecurrenceAdapter>,
        { key }: { key: string },
      ) {
        const [row] = yield* step(stateAdapter.lockRecurrences({ txCtx, name, keys: [key] }));
        if (row?.chainId != null) yield* step(chains.deleteChains({ ids: [row.chainId] }));
        yield* step(stateAdapter.deleteRecurrences({ txCtx, name, keys: [key] }));
      }),
    },

    // A create under a key with a live run gets the run back and stores its request for the next
    // runs, so a boot is idempotent and a changed rule applies from the next run. The lock
    // inserts the key's row, so two boots at once make one run.
    wrapCreateChains: syncAsync(function* ({
      items,
      txCtx,
      stateAdapter,
      chains,
      next,
    }: RecurrenceCtx<"wrapCreateChains">) {
      const keyOf = (item: (typeof items)[number]) => item.options?.key;
      const keys = sortedKeys(items.flatMap((item) => keyOf(item) ?? []));
      const rows = yield* step(stateAdapter.lockRecurrences({ txCtx, name, keys }));
      const runs = yield* step(chains.getChains({ ids: rows.flatMap((r) => r.chainId ?? []) }));
      // Live: the run exists and has not completed. A row left by a process that does not list
      // the middleware is not.
      const live = new Map(
        rows.flatMap((row) => {
          const run = runs.find((c) => c !== undefined && c.id === row.chainId);
          return run === undefined || run.status === "completed" ? [] : [[row.key, run] as const];
        }),
      );
      for (const item of items) {
        const run = item.options && live.get(item.options.key);
        if (run !== undefined && run.typeName !== item.typeName) throw new ChainTypeMismatchError();
      }
      const first = firstPerKey(items, keyOf, new Set(live.keys()));
      const creating = creatingIndexes(items, keyOf, first);
      const handed = yield* step(next(creating.map((index) => items[index])));
      const createdAt = new Map(creating.map((index, position) => [index, handed[position]]));
      const chainOf = (key: string): AnyChain =>
        live.get(key) ?? createdAt.get(first.get(key)!)!.chain;
      // The batch's last create under a key sets the request.
      const requests = new Map(
        items.flatMap((item) =>
          item.options === undefined
            ? []
            : [
                [
                  item.options.key,
                  {
                    typeName: item.typeName,
                    priority: item.priority,
                    middlewares: item.middlewares,
                  },
                ] as const,
              ],
        ),
      );
      yield* step(
        stateAdapter.setRecurrences({
          txCtx,
          name,
          rows: [...requests].map(([key, request]) => ({
            key,
            chainId: chainOf(key).id,
            request,
          })),
        }),
      );
      return items.map((item, index) => {
        const handedOn = createdAt.get(index);
        return handedOn !== undefined
          ? { ...handedOn, result: recurrenceResult<TDefinition>(false) }
          : {
              chain: chainOf(keyOf(item)!),
              created: false,
              result: recurrenceResult<TDefinition>(true),
            };
      });
    }),

    // After core's write: a run it completed replays the stored request through its type's whole
    // stack, this middleware's wrapCreateChains included, which finds no live run.
    wrapApplyJobOutcomes: syncAsync(function* ({
      txCtx,
      stateAdapter,
      chains,
      next,
    }: RecurrenceCtx<"wrapApplyJobOutcomes">) {
      const after = yield* step(next());
      const completed = after.filter(
        (chain): chain is AnyChain & { status: "completed" } => chain.status === "completed",
      );
      if (completed.length === 0) return after;
      const ended = yield* step(
        stateAdapter.releaseRecurrences({ txCtx, name, chainIds: completed.map((c) => c.id) }),
      );
      const items = completed.flatMap((run, index) => {
        const request = ended[index]?.request;
        if (request == null) return [];
        const recurrence = request.middlewares[name] as { key: string; rule: never };
        const following = nextRun({ rule: recurrence.rule, completed: run });
        return following === null
          ? []
          : [
              {
                ...request.middlewares,
                typeName: request.typeName,
                priority: request.priority,
                input: following.input ?? run.input,
                schedule: following.schedule,
              },
            ];
      });
      if (items.length > 0) yield* step(chains.createChains({ items }));
      return after;
    }),

    // A deleted run ends its recurrence.
    wrapDeleteChains: syncAsync(function* ({
      ids,
      txCtx,
      stateAdapter,
      next,
    }: RecurrenceCtx<"wrapDeleteChains">) {
      yield* step(stateAdapter.releaseRecurrences({ txCtx, name, chainIds: ids }));
      return yield* step(next());
    }),
  });
};

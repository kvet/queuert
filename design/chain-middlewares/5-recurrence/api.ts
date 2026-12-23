/*
 * Slice 5: recurrence, its store and its middleware, in core.
 * The store's rules, on every adapter:
 * - Rows are namespaced by the middleware's `name`, so two recurrences share a table.
 * - A `lock…` method is a write, an upsert of the key's row, so REPEATABLE READ raises a
 *   serialization error instead of reading stale rows; SQLite's deferred transaction takes its
 *   write lock there. Keys are locked in order, so overlapping batches do not deadlock.
 * - What a `lock…` returns beyond the key's own row is read by a statement that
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

/** What a tick creates: the create that started the recurrence, or the newest one under its key. */
export type RecurrenceRequest = {
  typeName: string;
  input: unknown;
  priority: number;
  /** Every listed middleware's options, the recurrence's own with the newest rule. */
  middlewares: Record<string, unknown>;
};

export type RecurrenceRow = {
  key: string;
  /** `null` on the row a lock just inserted. */
  request: RecurrenceRequest | null;
  /** The pending tick: a tick that finds another here was stopped or replaced, and does nothing. */
  tickId: string | null;
  /** The run the last tick, or the create, made. */
  lastRunId: string | null;
};

export type RecurrenceStateAdapter<TTxContext, TMode extends Mode> = {
  /** Upserts the keys' rows and returns them from `RETURNING`. */
  lockRecurrences: (
    options: Tx<TTxContext> & { keys: string[] },
  ) => ModeResult<TMode, RecurrenceRow[]>;
  setRecurrences: (options: Tx<TTxContext> & { rows: RecurrenceRow[] }) => ModeResult<TMode, void>;
  /** Deletes the keys' rows, for a stop or a rule that ended. */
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
 * `rule` is what a create stores for the next ticks. Left out, it is `{ afterMs }`; a cron rule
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

/** A tick's input: its key and the time it is due at. */
type Tick = { key: string; at: Date };

/** The chain type of a recurrence's ticks, one per recurrence middleware. */
export type RecurrenceTickTypeName<TName extends string> = `queuert/${TName}/tick`;
const tickTypeName = <TName extends string>(name: TName): RecurrenceTickTypeName<TName> =>
  `queuert/${name}/tick`;

/** The ticks' job type, mounted beside the application's job types, as cleanup's is. */
export declare function defineRecurrenceJobTypes<TName extends string>(
  definition: RecurrenceDefinition<TName, any>,
): JobTypes<{
  [K in RecurrenceTickTypeName<TName>]: {
    entry: true;
    input: Tick;
    output: null;
    middlewares: readonly [];
  };
}>;

/**
 * Runs `client.middlewares[name].tick` with the job's input and its chain's ID, and completes the
 * job in the same transaction. Without them on a worker, no run follows until a worker mounts them.
 */
export declare function createRecurrenceProcessors<
  TName extends string,
  TClient extends Client<JobTypeDefinitions, AnyStateAdapter, any>,
>(options: {
  definition: RecurrenceDefinition<TName, any>;
  client: ClientWith<TClient, RecurrenceTickTypeName<TName>>;
}): { readonly processors: unknown };

export const createRecurrenceMiddleware = <TDefinition extends RecurrenceDefinition<string, any>>(
  definition: TDefinition,
  options: {
    stateAdapter: RecurrenceAdapter;
    /**
     * When the tick after one due `after` is due, or `null` to end the recurrence. Left out,
     * `afterMs` after it, so the ticks keep their grid whatever the runs take. Synchronous in both
     * modes: it computes, it does not read. A throw fails the tick's attempt, which retries.
     */
    nextRun?: (args: {
      rule: NonNullable<OptionsOf<TDefinition>>["rule"];
      after: Date;
    }) => Date | null;
  },
) => {
  type RecurrenceCtx<THook extends "wrapCreateChains"> = Ctx<TDefinition, RecurrenceAdapter, THook>;
  const name: string = definition.name;
  const nextRun =
    options.nextRun ??
    (({ rule, after }: { rule: { afterMs: number }; after: Date }): Date | null =>
      new Date(after.getTime() + rule.afterMs));
  const ruleOf = (request: RecurrenceRequest) =>
    (request.middlewares[name] as { key: string; rule: never }).rule;
  // Ticks missed while no worker ran collapse into one: the next is the first due after now.
  const followingAfter = (request: RecurrenceRequest, at: Date): Date | null => {
    let following = nextRun({ rule: ruleOf(request), after: at });
    while (following !== null && following.getTime() <= Date.now()) {
      following = nextRun({ rule: ruleOf(request), after: following });
    }
    return following;
  };

  return createChainMiddleware(definition, {
    stateAdapter: options.stateAdapter,

    // `client.middlewares[name].getRecurrence` and `.stopRecurrence`; `.tick` is what a tick's
    // job runs.
    methods: {
      getRecurrence: syncAsync(function* (
        { txCtx, stateAdapter, chains }: HookContext<RecurrenceAdapter>,
        { key }: { key: string },
      ) {
        const [row] = yield* step(stateAdapter.getRecurrences({ txCtx, name, keys: [key] }));
        if (row?.request == null) return undefined;
        const [tick, lastRun] = yield* step(
          chains.getChains({ ids: [row.tickId!, ...(row.lastRunId ? [row.lastRunId] : [])] }),
        );
        return { key, request: row.request, nextAt: tick?.dueSince, lastRun };
      }),
      /** Deletes the pending tick and the key's row. Runs already created go on. */
      stopRecurrence: syncAsync(function* (
        { txCtx, stateAdapter, chains }: HookContext<RecurrenceAdapter>,
        { key }: { key: string },
      ) {
        const [row] = yield* step(stateAdapter.lockRecurrences({ txCtx, name, keys: [key] }));
        if (row?.tickId != null) yield* step(chains.deleteChains({ ids: [row.tickId] }));
        yield* step(stateAdapter.deleteRecurrences({ txCtx, name, keys: [key] }));
      }),
      /**
       * Creates the run through its type's whole stack, without this middleware's options, so a
       * run may overlap the last one: a middleware listed after this one decides what it does
       * then. Then the next tick, or nothing when `nextRun` ends the recurrence.
       */
      tick: syncAsync(function* (
        { txCtx, stateAdapter, chains }: HookContext<RecurrenceAdapter>,
        { key, at, tickId }: Tick & { tickId: string },
      ) {
        const [row] = yield* step(stateAdapter.lockRecurrences({ txCtx, name, keys: [key] }));
        if (row.request == null || row.tickId !== tickId) return;
        const request = row.request;
        const [run] = yield* step(
          chains.createChains({
            items: [
              {
                ...request.middlewares,
                [name]: undefined,
                typeName: request.typeName,
                input: request.input,
                priority: request.priority,
              },
            ],
          }),
        );
        const following = followingAfter(request, at);
        if (following === null) {
          yield* step(stateAdapter.deleteRecurrences({ txCtx, name, keys: [key] }));
          return;
        }
        const [next] = yield* step(
          chains.createChains({
            items: [
              {
                typeName: tickTypeName(name),
                input: { key, at: following },
                schedule: { at: following },
              },
            ],
          }),
        );
        yield* step(
          stateAdapter.setRecurrences({
            txCtx,
            name,
            rows: [{ key, request, tickId: next.id, lastRunId: run.id }],
          }),
        );
      }),
    },

    // A create under a running recurrence stores its request for the next ticks and gets the last
    // run back, so a boot is idempotent and a changed rule applies from the tick after the pending
    // one. A create under no recurrence starts one: the run, then its first tick. The lock inserts
    // the key's row, so two boots at once start one.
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
      const lastRuns = yield* step(
        chains.getChains({ ids: rows.flatMap((row) => row.lastRunId ?? []) }),
      );
      // A recurrence whose last run was deleted starts a run as a new one does.
      const existing = new Map(
        rows.flatMap((row) => {
          const run = lastRuns.find((chain) => chain !== undefined && chain.id === row.lastRunId);
          return row.request == null || run === undefined ? [] : [[row.key, { row, run }] as const];
        }),
      );
      for (const item of items) {
        const found = item.options && existing.get(item.options.key);
        if (found !== undefined && found.row.request!.typeName !== item.typeName) {
          throw new ChainTypeMismatchError();
        }
      }
      const first = firstPerKey(items, keyOf, new Set(existing.keys()));
      const creating = creatingIndexes(items, keyOf, first);
      const handed = yield* step(next(creating.map((index) => items[index])));
      const createdAt = new Map(creating.map((index, position) => [index, handed[position]]));
      const runOf = (key: string): AnyChain =>
        existing.get(key)?.run ?? createdAt.get(first.get(key)!)!.chain;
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
                    input: item.input,
                    priority: item.priority,
                    middlewares: item.middlewares,
                  },
                ] as const,
              ],
        ),
      );
      const starting = [...requests].filter(([key]) => !existing.has(key));
      const firstTicks = starting.flatMap(([key, request]) => {
        const at = followingAfter(request, runOf(key).dueSince);
        return at === null ? [] : [{ key, at }];
      });
      const ticks = yield* step(
        chains.createChains({
          items: firstTicks.map((tick) => ({
            typeName: tickTypeName(name),
            input: tick,
            schedule: { at: tick.at },
          })),
        }),
      );
      const tickOf = new Map(firstTicks.map((tick, index) => [tick.key, ticks[index].id]));
      yield* step(
        stateAdapter.setRecurrences({
          txCtx,
          name,
          rows: [...requests].map(([key, request]) => ({
            key,
            request,
            tickId: existing.get(key)?.row.tickId ?? tickOf.get(key) ?? null,
            lastRunId: runOf(key).id,
          })),
        }),
      );
      return items.map((item, index) => {
        const handedOn = createdAt.get(index);
        return handedOn !== undefined
          ? { ...handedOn, result: recurrenceResult<TDefinition>(false) }
          : {
              chain: runOf(keyOf(item)!),
              created: false,
              result: recurrenceResult<TDefinition>(true),
            };
      });
    }),
  });
};

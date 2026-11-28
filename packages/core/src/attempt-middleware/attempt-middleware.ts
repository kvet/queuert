import type { Mode } from "@queuert/sync-async";

import type { BaseJobTypeDefinitions } from "../job-types/job-type.ts";
import type { ResolvedRunningJob } from "../job-types/job-types.resolvers.ts";
import type {
  StateAdapter,
  GetStateAdapterJobId,
  GetStateAdapterWorkerId,
} from "../state-adapter/state-adapter.ts";

type RunningJob<TStateAdapter extends StateAdapter<any, any, any, Mode>> = ResolvedRunningJob<
  GetStateAdapterJobId<TStateAdapter>,
  GetStateAdapterWorkerId<TStateAdapter>,
  BaseJobTypeDefinitions,
  string,
  string
> & { signal: AbortSignal };

/**
 * Wraps job processing with cross-cutting logic.
 *
 * `wrapHandler` wraps the entire attempt handler. It receives the handler call's `jobs`: one job,
 * or every job of the batch for a `batchAttemptHandler`, with the `workerId` and the `workerSlot` (from
 * `0` to `concurrency - 1`) of the worker runner slot that runs them. The `next(ctx)` callback
 * runs the inner layers with typed context merged into the handler's options (`attemptHandler` or `batchAttemptHandler`), and resolves
 * once the handler returns; a handler's throw rejects it. Each job's outcome is decided by the
 * attempt handler's `applyJobOutcome` or `applyJobOutcomes` call that committed it.
 *
 * Multiple middleware compose as an onion — the first middleware's "before" runs
 * outermost. Each `next(ctx)` accumulates ctx for inner layers.
 */
export type AttemptMiddleware<
  TStateAdapter extends StateAdapter<any, any, any, Mode>,
  THandlerCtx extends Record<string, unknown> = Record<string, unknown>,
> = {
  wrapHandler: (opts: {
    jobs: RunningJob<TStateAdapter>[];
    workerId: GetStateAdapterWorkerId<TStateAdapter>;
    workerSlot: number;
    next: (ctx: THandlerCtx) => Promise<void>;
  }) => Promise<void>;
};

/**
 * Wildcard {@link AttemptMiddleware} used wherever a middleware tuple is
 * constrained.
 *
 * The state adapter slot is `StateAdapter<any, any, any>` rather than `any`: with a
 * bare `any`, `GetStateAdapterJobId` resolves to its branch union (`string`)
 * instead of `any`, which makes middleware typed with a *concrete* adapter fail
 * assignability to the wildcard — silently collapsing the merged ctx of
 * multi-element tuples to `unknown`.
 * @internal
 */
export type AnyAttemptMiddleware = AttemptMiddleware<StateAdapter<any, any, any, Mode>, any>;

/** Merge handler ctx from a tuple of {@link AttemptMiddleware}s. */
export type MergedAttemptHandlerCtx<T extends readonly AnyAttemptMiddleware[]> =
  T extends readonly [
    AttemptMiddleware<any, infer H>,
    ...infer Rest extends readonly AnyAttemptMiddleware[],
  ]
    ? H & MergedAttemptHandlerCtx<Rest>
    : unknown;

/** Bidirectional assignability check used for middleware tuple identity. @internal */
type TypesEqual<A, B> = [A] extends [B] ? ([B] extends [A] ? true : false) : false;

/**
 * Checks whether `TReq` appears as an in-order subsequence within `TMW`
 * (by type identity). Required middleware must appear in the declared order,
 * but arbitrary other middleware may be interleaved before, between, or after.
 *
 * Type identity is structural — two structurally identical middleware values
 * are indistinguishable here. Runtime `===` is the source of truth; this type
 * is a strong early signal, not a guarantee.
 * @internal
 */
export type IsAttemptMiddlewareSubsequence<
  TReq extends readonly AnyAttemptMiddleware[],
  TMW extends readonly AnyAttemptMiddleware[],
> = TReq extends readonly []
  ? true
  : TMW extends readonly [infer H, ...infer Rest]
    ? TReq extends readonly [infer R, ...infer ReqRest]
      ? TypesEqual<H, R> extends true
        ? ReqRest extends readonly AnyAttemptMiddleware[]
          ? Rest extends readonly AnyAttemptMiddleware[]
            ? IsAttemptMiddlewareSubsequence<ReqRest, Rest>
            : false
          : false
        : Rest extends readonly AnyAttemptMiddleware[]
          ? IsAttemptMiddlewareSubsequence<TReq, Rest>
          : false
      : true
    : false;

export const runHandlerMiddlewareChain = async (
  attemptMiddleware: readonly AnyAttemptMiddleware[] | undefined,
  baseOpts: { jobs: unknown[]; workerId: string; workerSlot: number },
  innerCallback: (ctx: Record<string, unknown>) => Promise<void>,
): Promise<void> => {
  if (!attemptMiddleware || attemptMiddleware.length === 0) return innerCallback({});
  let chain: (ctx: Record<string, unknown>) => Promise<void> = innerCallback;
  for (let i = attemptMiddleware.length - 1; i >= 0; i--) {
    const next = chain;
    const wrap = attemptMiddleware[i].wrapHandler;
    chain = async (outerCtx) =>
      wrap({
        jobs: baseOpts.jobs as any,
        workerId: baseOpts.workerId,
        workerSlot: baseOpts.workerSlot,
        next: async (addedCtx: Record<string, unknown>) => next({ ...outerCtx, ...addedCtx }),
      });
  }
  return chain({});
};

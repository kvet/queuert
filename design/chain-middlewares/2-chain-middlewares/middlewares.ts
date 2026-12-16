/*
 * Queuert's identity middlewares, each made with `createChainMiddleware`. Each reads one bounded
 * range of the identity index under the key's lock: the key's newest chain of the create's type,
 * or its newest `limit`.
 */

import {
  type Empty,
  type MiddlewareName,
  type Typed,
  createChainMiddleware,
  typed,
} from "./api.ts";

/**
 * A create while the key has an incomplete chain of its type gets it back. Only the newest can be
 * incomplete, since every create under the key while it was returns it. A create that passes
 * `identityKey: null`, where the middleware's key type allows it, is always created.
 *
 * Today's `deduplication: { key, scope }` moves here: the chain type lists this middleware, a
 * create passes `identityKey: key`, or `null` where it passed no deduplication, and `scope` comes
 * to the definition. Chains created before the upgrade match, since their deduplication key is
 * their identity key.
 */
export const createDeduplicationMiddleware = <
  const TName extends string,
  TIdentityKey extends string | null = string,
>(config: {
  name: MiddlewareName<TName>;
  identityKey?: Typed<TIdentityKey>;
  /**
   * @deprecated For the move from `deduplication: { key, scope }`, and removed in a later major.
   * `"any"` also returns a completed chain, which is idempotency: an application table written in
   * the create's transaction does it. Defaults to `"incomplete"`.
   */
  scope?: "incomplete" | "any";
}) =>
  createChainMiddleware({
    name: config.name,
    options: typed<Empty>(),
    result: typed<{ deduplicated: boolean }>(),
    identityKey: typed<TIdentityKey>(),
    wrapCreate: async ({ typeName, identityKey, client, txCtx, next }) => {
      if (identityKey === null) {
        return { ...(await next()), deduplicated: false };
      }
      const [newest] = (await client.listChains({ ...txCtx, identityKey, typeName, limit: 1 }))
        .items;
      if (newest && (config.scope === "any" || newest.status !== "completed")) {
        return { ...newest, deduplicated: true };
      }
      return { ...(await next()), deduplicated: false };
    },
  });

/**
 * A create while the key has a pending chain of its type gets it back and, with `delayMs`, moves
 * its start to that long from now. Without it the start stays. A worker may take the pending
 * chain after the read, since the claim takes no identity lock: the read is repeated with the
 * head locked, and a chain that is running by then makes the create call `next()`.
 */
export const createDebounceMiddleware = <
  const TName extends string,
  TIdentityKey extends string | null = string,
>(config: {
  name: MiddlewareName<TName>;
  identityKey?: Typed<TIdentityKey>;
  delayMs?: number;
}) =>
  createChainMiddleware({
    name: config.name,
    options: typed<Empty>(),
    result: typed<{ debounced: boolean }>(),
    identityKey: typed<TIdentityKey>(),
    wrapCreate: async ({ typeName, identityKey, client, txCtx, now, next }) => {
      if (identityKey === null) {
        return { ...(await next()), debounced: false };
      }
      const [newest] = (await client.listChains({ ...txCtx, identityKey, typeName, limit: 1 }))
        .items;
      const pending =
        newest?.status === "pending"
          ? await client.getChain({ ...txCtx, id: newest.id, typeName, lock: "exclusive" })
          : undefined;
      if (pending?.status !== "pending") {
        return { ...(await next()), debounced: false };
      }
      if (config.delayMs !== undefined) {
        await client.applyJobOutcome({
          ...txCtx,
          job: { id: pending.id },
          reschedule: { at: new Date(now.getTime() + config.delayMs) },
        });
      }
      return { ...pending, debounced: true };
    },
  });

/** Past `limit` chains of its type created under the key within `withinMs`, a create gets the newest. */
export const createThrottleMiddleware = <
  const TName extends string,
  TIdentityKey extends string | null = string,
>(config: {
  name: MiddlewareName<TName>;
  identityKey?: Typed<TIdentityKey>;
  limit: number;
  withinMs: number;
}) =>
  createChainMiddleware({
    name: config.name,
    options: typed<Empty>(),
    result: typed<{ throttled: boolean }>(),
    identityKey: typed<TIdentityKey>(),
    wrapCreate: async ({ typeName, identityKey, client, txCtx, now, next }) => {
      if (identityKey === null) {
        return { ...(await next()), throttled: false };
      }
      const recent = await client.listChains({
        ...txCtx,
        identityKey,
        typeName,
        from: new Date(now.getTime() - config.withinMs),
        limit: config.limit,
      });
      const [newest] = recent.items;
      if (newest && recent.items.length >= config.limit) {
        return { ...newest, throttled: true };
      }
      return { ...(await next()), throttled: false };
    },
  });

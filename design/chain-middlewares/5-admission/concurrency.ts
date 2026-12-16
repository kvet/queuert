/*
 * Queuert's concurrency middleware, declared only: where it keeps its counts is open (see
 * README.md). Its behaviour, as the conformance cases will check it:
 *
 * - At most `total` admitted chains, and `perKey` per key; the rest wait, by priority, then due.
 * - A chain whose key is full waits at `name:key`. One whose key fits while the total is full waits
 *   at `name`, and holds its key's place.
 * - A release frees the chain's place, moves the key's waiting chains that fit to `name`, and
 *   admits the total's that fit.
 * - A changed limit applies from the next create or release under the middleware.
 */

import type { ChainMiddleware, Empty, MiddlewareName, Typed } from "./api.ts";

export declare function createConcurrencyMiddleware<
  const TName extends string,
  TKey extends string = never,
>(config: {
  name: MiddlewareName<TName>;
  /** Set for a limit per key: a create then passes `{ key }` under the middleware's name. */
  key?: Typed<TKey>;
  total?: number;
  perKey?: [TKey] extends [never] ? never : number;
}): ChainMiddleware<{
  name: TName;
  options: [TKey] extends [never] ? Empty : { key: TKey };
  result: Empty;
  txContext: Empty;
  identityKey: never;
}>;

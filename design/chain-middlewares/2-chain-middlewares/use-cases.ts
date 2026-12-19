/*
 * How an application uses the identity key and chain middlewares after slice 2. Every invalid call
 * is marked `@ts-expect-error`.
 */

import {
  type Empty,
  type StateAdapter,
  createChainMiddleware,
  createClient,
  defineJobTypes,
  typed,
} from "./api.ts";
import {
  createDebounceMiddleware,
  createDeduplicationMiddleware,
  createThrottleMiddleware,
} from "./middlewares.ts";

type Sql = <T>(strings: TemplateStringsArray, ...values: unknown[]) => Promise<T[]>;
type TxContext = { sql: Sql };

declare const stateAdapter: StateAdapter<TxContext>;

// ---------------------------------------------------------------------------------------------
// 1. Middlewares: queuert's, the legacy one, and one of the application's own
// ---------------------------------------------------------------------------------------------

const syncOrder = createDeduplicationMiddleware({
  name: "syncOrder",
  identityKey: typed<`order:${string}`>(),
});
const reindex = createDebounceMiddleware({ name: "reindex", delayMs: 60_000 });
const purchaseLimit = createThrottleMiddleware({
  name: "purchaseLimit",
  limit: 5,
  withinMs: 60_000,
});
// Moved from today's `deduplication: { key, scope }`: some creates pass a key, some `null`.
const welcomeOnce = createDeduplicationMiddleware({
  name: "welcomeOnce",
  identityKey: typed<string | null>(),
  scope: "incomplete",
});

// Refuses a create for a suspended tenant: it reads the application's table in the create's
// transaction and throws, which rolls the create back.
const activeTenant = createChainMiddleware({
  name: "activeTenant",
  options: typed<{ tenantId: string }>(),
  result: typed<Empty>(),
  txContext: typed<TxContext>(),
  wrapCreate: async ({ options, txCtx, next }) => {
    const [tenant] = await txCtx.sql<{ suspended: boolean }>`
      SELECT suspended FROM tenant WHERE id = ${options.tenantId} FOR SHARE`;
    if (!tenant || tenant.suspended) throw new Error(`tenant ${options.tenantId} is suspended`);
    return next();
  },
});

const jobTypes = defineJobTypes({
  "sync-order": {
    entry: true,
    input: typed<{ orderId: string }>(),
    // Deduplication outside: a deduplicated create returns before `activeTenant` reads anything.
    middlewares: [syncOrder, activeTenant],
  },
  "refund-order": {
    entry: true,
    input: typed<{ orderId: string }>(),
  },
  "reindex-document": {
    entry: true,
    input: typed<{ documentId: string }>(),
    middlewares: [reindex],
  },
  purchase: {
    entry: true,
    input: typed<{ userId: string; productId: string }>(),
    middlewares: [purchaseLimit],
  },
  "send-welcome": {
    entry: true,
    input: typed<{ userId: string }>(),
    middlewares: [welcomeOnce],
  },
});

const client = createClient({ stateAdapter, jobTypes });

// ---------------------------------------------------------------------------------------------
// 2. Creates: the identity key the middlewares read, their options, their result fields
// ---------------------------------------------------------------------------------------------

export const syncOrderChain = async (orderId: string, tenantId: string) =>
  stateAdapter.withTransaction(async (txCtx) => {
    const chain = await client.createChain({
      ...txCtx,
      typeName: "sync-order",
      input: { orderId },
      identityKey: `order:${orderId}`,
      activeTenant: { tenantId },
    });
    chain.identityKey satisfies string | null;
    chain.deduplicated satisfies boolean;
    // @ts-expect-error a middleware's options are not stored on the chain
    chain.activeTenant satisfies { tenantId: string };
    return chain;
  });

export const documentEdited = async (documentId: string) =>
  stateAdapter.withTransaction(async (txCtx) => {
    const chain = await client.createChain({
      ...txCtx,
      typeName: "reindex-document",
      input: { documentId },
      identityKey: `document:${documentId}`,
    });
    chain.debounced satisfies boolean;
  });

export const purchase = async (userId: string, productId: string) =>
  stateAdapter.withTransaction(async (txCtx) => {
    const chain = await client.createChain({
      ...txCtx,
      typeName: "purchase",
      input: { userId, productId },
      identityKey: `user:${userId}`,
    });
    chain.throttled satisfies boolean;
  });

// A chain type without middlewares takes an identity key to be found by.
export const refund = async (orderId: string) =>
  stateAdapter.withTransaction(async (txCtx) =>
    client.createChain({
      ...txCtx,
      typeName: "refund-order",
      input: { orderId },
      identityKey: `order:${orderId}`,
    }),
  );

// ---------------------------------------------------------------------------------------------
// 3. Moved from today's deduplication: now atomic, and `null` for a create without it
// ---------------------------------------------------------------------------------------------

export const welcome = async (userId: string) =>
  stateAdapter.withTransaction(async (txCtx) => {
    const once = await client.createChain({
      ...txCtx,
      typeName: "send-welcome",
      input: { userId },
      identityKey: `user:${userId}`,
    });
    once.deduplicated satisfies boolean;

    await client.createChain({
      ...txCtx,
      typeName: "send-welcome",
      input: { userId },
      identityKey: null,
    });
  });

// ---------------------------------------------------------------------------------------------
// 4. Reads: a key's chains of every type, newest first, from one index
// ---------------------------------------------------------------------------------------------

export const orderHistory = async (orderId: string) => {
  // Keys are not typed per chain type, so a read by key alone is of every chain type.
  const all = await client.listChains({ identityKey: `order:${orderId}`, limit: 20 });
  all.items[0]?.typeName satisfies string | undefined;

  const syncs = await client.listChains({
    identityKey: `order:${orderId}`,
    typeName: "sync-order",
    status: "pending",
  });
  syncs.items[0]?.typeName satisfies "sync-order" | undefined;

  const [running] = await client.countChains({
    filters: [{ identityKey: `order:${orderId}`, status: "running" }],
  });
  return { all, running };
};

// ---------------------------------------------------------------------------------------------
// 5. What does not compile
// ---------------------------------------------------------------------------------------------

export const invalid = async (txCtx: TxContext) => {
  // A chain type whose middleware reads the identity key requires one.
  // @ts-expect-error
  await client.createChain({
    ...txCtx,
    typeName: "sync-order",
    input: { orderId: "42" },
    activeTenant: { tenantId: "t1" },
  });

  // Of the type the middleware declares.
  await client.createChain({
    ...txCtx,
    typeName: "sync-order",
    input: { orderId: "42" },
    // @ts-expect-error
    identityKey: "customer:7",
    activeTenant: { tenantId: "t1" },
  });

  // A middleware's options are required when it has some.
  // @ts-expect-error
  await client.createChain({
    ...txCtx,
    typeName: "sync-order",
    input: { orderId: "42" },
    identityKey: "order:42",
  });

  // A key, or `null`, is required where deduplication is listed, so every create is found and
  // changed.
  // @ts-expect-error
  await client.createChain({ ...txCtx, typeName: "send-welcome", input: { userId: "u1" } });

  // `null` only where the middleware's key type allows it.
  await client.createChain({
    ...txCtx,
    typeName: "sync-order",
    input: { orderId: "42" },
    // @ts-expect-error
    identityKey: null,
    activeTenant: { tenantId: "t1" },
  });

  // Core has no deduplication option.
  await client.createChain({
    ...txCtx,
    typeName: "refund-order",
    input: { orderId: "42" },
    // @ts-expect-error
    deduplication: { key: "order:42", scope: "incomplete" },
  });

  // A result field of a middleware the chain type does not list.
  const reindexed = await client.createChain({
    ...txCtx,
    typeName: "reindex-document",
    input: { documentId: "d1" },
    identityKey: "document:d1",
  });
  // @ts-expect-error
  reindexed.deduplicated satisfies boolean;

  // A filter without a chain type names an identity key.
  // @ts-expect-error
  await client.listChains({ status: "pending" });

  // A name with `:`, or one of core's fields.
  // @ts-expect-error
  createDeduplicationMiddleware({ name: "sync:order" });
  // @ts-expect-error
  createDeduplicationMiddleware({ name: "priority" });

  // A list as an array loses which middleware is where.
  const list = [syncOrder, activeTenant];
  defineJobTypes({
    // @ts-expect-error
    "sync-order": { entry: true, input: typed<{ orderId: string }>(), middlewares: list },
  });

  // A middleware never returns another type's chain: a read without the create's type is of any.
  createChainMiddleware({
    name: "latest",
    options: typed<Empty>(),
    result: typed<Empty>(),
    identityKey: typed<string>(),
    // @ts-expect-error
    wrapCreate: async ({ identityKey, client: middlewareClient, txCtx: tx, next }) => {
      const [newest] = (await middlewareClient.listChains({ ...tx, identityKey, limit: 1 })).items;
      return newest ?? next();
    },
  });

  // A client whose transaction context lacks a middleware's.
  // @ts-expect-error
  createClient({ stateAdapter: {} as StateAdapter<Empty>, jobTypes });
};

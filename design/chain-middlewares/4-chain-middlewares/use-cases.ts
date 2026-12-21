import { type PgTxContext, type StateAdapter, typed } from "../core.ts";
import {
  type HookContext,
  createChainMiddleware,
  createClient,
  defineChainMiddleware,
  defineJobTypes,
} from "./api.ts";

declare const stateAdapter: StateAdapter<PgTxContext, "async">;
declare const syncStateAdapter: StateAdapter<{ database: unknown }, "sync">;

// The definition: imported by job types, knows no adapter or client.
const tag = defineChainMiddleware({
  name: "tag",
  options: typed<{ tag: string }>(),
  result: typed<{ tagged: boolean }>(),
});
const audit = defineChainMiddleware({ name: "audit" });

const jobTypes = defineJobTypes({
  render: { entry: true, input: typed<{ sceneId: string }>(), middlewares: [tag, audit] },
  other: { entry: true, input: typed<null>() },
});

// The implementation: over the client's adapter, in its mode.
const tagMiddleware = createChainMiddleware(tag, {
  stateAdapter,
  wrapCreateChains: async ({ items, txCtx, next }) => {
    const handed = await next(items);
    await txCtx.poolClient.query(`INSERT INTO chain_tag ...`);
    return handed.map((created) => ({ ...created, result: { tagged: created.created } }));
  },
  methods: {
    untag: async (
      { txCtx }: HookContext<typeof stateAdapter>,
      { chainId }: { chainId: string },
    ) => {
      await txCtx.poolClient.query(`DELETE FROM chain_tag WHERE chain_id = $1`, [chainId]);
    },
  },
});
const auditMiddleware = createChainMiddleware(audit, {
  stateAdapter,
  wrapApplyJobOutcomes: async ({ items, next }) => {
    items.forEach((item) => item.job.chainId satisfies string);
    return next();
  },
});

const client = createClient({
  stateAdapter,
  jobTypes,
  chainMiddlewares: [tagMiddleware, auditMiddleware],
});

export const useCases = async (txCtx: PgTxContext) => {
  const chain = await client.createChain({
    ...txCtx,
    typeName: "render",
    input: { sceneId: "s1" },
    tag: { tag: "preview" },
  });
  chain.tagged satisfies boolean;
  await client.middlewares.tag.untag({ ...txCtx, chainId: chain.id });

  // @ts-expect-error the options are required on a type that lists it
  await client.createChain({ ...txCtx, typeName: "render", input: { sceneId: "s1" } });

  // @ts-expect-error not on a type that does not list it
  await client.createChain({ ...txCtx, typeName: "other", input: null, tag: { tag: "x" } });

  // @ts-expect-error a middleware without methods has no entry
  client.middlewares.audit;

  // @ts-expect-error a listed definition without its implementation
  createClient({ stateAdapter, jobTypes, chainMiddlewares: [tagMiddleware] });

  createClient({
    stateAdapter: syncStateAdapter,
    jobTypes,
    // @ts-expect-error an implementation over an async adapter on a sync client
    chainMiddlewares: [tagMiddleware, auditMiddleware],
  });

  createChainMiddleware(audit, {
    stateAdapter: syncStateAdapter,
    // @ts-expect-error an async hook over a sync adapter
    wrapCreateChains: async ({ items, next }) => next(items).map((h) => ({ ...h, result: {} })),
  });
};

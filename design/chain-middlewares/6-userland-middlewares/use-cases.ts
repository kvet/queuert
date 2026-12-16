/*
 * How an application lists its own limiting middlewares on chain types. Every invalid call is
 * marked `@ts-expect-error`.
 */

import { createDeduplicationMiddleware } from "../2-chain-middlewares/middlewares.ts";
import {
  type AttemptContext,
  type DefinitionsOf,
  type StateAdapter,
  createClient,
  defineJobTypes,
  typed,
} from "../5-admission/api.ts";
import { cost } from "./cost.ts";
import { createUploadsMiddleware } from "./deferred.ts";
import { createLimitsMiddleware } from "./limits.ts";

type Sql = <T>(strings: TemplateStringsArray, ...values: unknown[]) => Promise<T[]>;
type TxContext = { sql: Sql };

declare const stateAdapter: StateAdapter<TxContext>;

const limits = createLimitsMiddleware({ perTenant: 5, openai: 60 });
const renderOnce = createDeduplicationMiddleware({ name: "renderOnce" });
const uploads = createUploadsMiddleware({
  limit: 50,
  enqueue: async (txCtx) =>
    client.createChain({ ...txCtx, typeName: "admit-uploads", input: null }),
});

const jobTypes = defineJobTypes({
  // A: tenant cap only. B: tenant cap and the OpenAI account. C: the OpenAI account, under a
  // tenant too, since one middleware owns both limits.
  "import-data": { entry: true, input: typed<{ tenantId: string }>(), middlewares: [limits] },
  "summarize-data": { entry: true, input: typed<{ tenantId: string }>(), middlewares: [limits] },
  "classify-ticket": { entry: true, input: typed<{ tenantId: string }>(), middlewares: [limits] },
  // A cost budget, inside deduplication so a deduplicated create takes no room.
  "render-video": {
    entry: true,
    input: typed<{ tenantId: string; videoId: string }>(),
    middlewares: [renderOnce, cost],
  },
  // A limit admitted in a job: the admit chain's type lists the middleware too.
  "upload-file": { entry: true, input: typed<{ fileId: string }>(), middlewares: [uploads] },
  "admit-uploads": { entry: true, input: typed<null>(), middlewares: [uploads] },
});

const client = createClient({ stateAdapter, jobTypes });

type Definitions = DefinitionsOf<typeof jobTypes>;

// The admit job only completes: its completion runs the middleware's admission.
export const admitUploads = async ({
  applyJobOutcome,
}: AttemptContext<Definitions, "admit-uploads", TxContext>) =>
  stateAdapter.withTransaction(async (txCtx) => applyJobOutcome({ ...txCtx, output: null }));

export const upload = async (fileId: string) =>
  stateAdapter.withTransaction(async (txCtx) => {
    const chain = await client.createChain({
      ...txCtx,
      typeName: "upload-file",
      input: { fileId },
    });
    // Always `uploads` at create, `null` once the admit job admits it.
    chain.gate satisfies string | null;
    return chain;
  });

export const summarize = async (tenantId: string) =>
  stateAdapter.withTransaction(async (txCtx) => {
    const chain = await client.createChain({
      ...txCtx,
      typeName: "summarize-data",
      input: { tenantId },
      limits: { tenantId, openai: true },
    });
    // `limits:tenant:t1`, then `limits:openai`, then `null` once admitted.
    chain.gate satisfies string | null;
    return chain;
  });

export const render = async (tenantId: string, videoId: string) =>
  stateAdapter.withTransaction(async (txCtx) => {
    const chain = await client.createChain({
      ...txCtx,
      typeName: "render-video",
      input: { tenantId, videoId },
      identityKey: `video:${videoId}`,
      cost: { tenantId, cpu: 4, memoryMb: 8192 },
    });
    chain.deduplicated satisfies boolean;
    chain.cost satisfies { tenantId: string; cpu: number; memoryMb: number };
    return chain;
  });

// What waits for the OpenAI account, from every tenant, in the order it will be admitted.
export const openaiQueue = async () => client.listChains({ gate: "limits:openai", limit: 20 });

export const invalid = async (txCtx: TxContext) => {
  // A cost names its tenant, CPU and memory.
  await client.createChain({
    ...txCtx,
    typeName: "render-video",
    input: { tenantId: "t1", videoId: "v1" },
    identityKey: "video:v1",
    // @ts-expect-error
    cost: { tenantId: "t1", cpu: 4 },
  });

  // An admit chain takes no input.
  // @ts-expect-error
  await client.createChain({ ...txCtx, typeName: "admit-uploads", input: { fileId: "f1" } });
};

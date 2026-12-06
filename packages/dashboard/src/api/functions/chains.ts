import { RpcError } from "@queuert/rpc";
import type { ServerFn } from "@queuert/rpc/server";
import { step, syncAsync } from "@queuert/sync-async";
import {
  BlockerReferenceError,
  ChainNotFoundError,
  type Client,
  type HealthDefinitions,
  type Page,
} from "queuert";
import { helpersSymbol } from "queuert/internal";
import * as v from "valibot";

import type { UnknownChain, UnknownJob } from "../../shared/types.ts";
import { createServerFn } from "../createServerFn.ts";
import {
  checkCursor,
  DEFAULT_PAGE_LIMIT,
  id,
  ids,
  orderByFor,
  orderDirection,
  pageLimit,
  typeNames,
  type PageArguments,
  pageArguments,
} from "./arguments.ts";
import { withChainHealth, withJobHealth } from "./health.ts";
import { lookupEachOrNotFound, lookupOrNotFound } from "./lookup.ts";

type ChainJobsPage = {
  jobs: UnknownJob[];
  jobBlockers: Record<string, UnknownChain[]>;
  nextCursor: string | null;
};

type DeleteChainOutcome = { outcome: "deleted"; count: number } | { outcome: "blocked" };

const chainNotFound = () => new RpcError("Chain not found", { status: 404 });

const listChainJobsWithBlockers = async (
  client: Client<any, any>,
  healthDefinitions: HealthDefinitions | undefined,
  chainId: string,
  options: { cursor?: string; limit: number },
): Promise<ChainJobsPage> => {
  const jobs = await client.listChainJobs({
    chainId,
    orderDirection: "asc",
    cursor: options.cursor,
    limit: options.limit,
  });

  const jobBlockers = await Promise.all(
    jobs.items.map(async (job) => {
      const blockers = await client.getJobBlockers({ jobId: job.id });
      return [
        job.id,
        blockers.map((blocker) => withChainHealth(healthDefinitions, blocker)),
      ] as const;
    }),
  );

  return {
    jobs: jobs.items.map((job) => withJobHealth(healthDefinitions, job)),
    jobBlockers: Object.fromEntries(jobBlockers),
    nextCursor: jobs.nextCursor,
  };
};

export const listChains: ServerFn<
  {
    typeName: string;
    status?: "running" | "completed";
    blocking?: boolean;
    health?: "overdue";
    orderBy?: string;
    orderDirection?: "asc" | "desc";
  } & PageArguments,
  Page<UnknownChain>
> = createServerFn()
  .inputValidator(
    v.strictObject({
      typeName: id,
      status: v.optional(v.picklist(["running", "completed"])),
      blocking: v.optional(v.boolean()),
      health: v.optional(v.picklist(["overdue"])),
      orderBy: v.optional(v.string()),
      orderDirection: v.optional(orderDirection, "desc"),
      ...pageArguments,
    }),
  )
  .handler(async ({ data, client, healthDefinitions }) => {
    if (data.health === "overdue" && data.status === "completed") {
      return { items: [], nextCursor: null };
    }
    const chainOverdueMs = healthDefinitions?.[data.typeName]?.chainOverdueMs;
    if (data.health === "overdue" && chainOverdueMs === undefined) {
      throw new RpcError(`No chainOverdueMs is defined for chain type "${data.typeName}"`, {
        status: 400,
      });
    }
    const overdueTo =
      data.health === "overdue" ? new Date(Date.now() - chainOverdueMs!).getTime() : undefined;
    const listing =
      data.status === "completed"
        ? ({
            status: data.status,
            orderBy: orderByFor(data.orderBy, ["completedAt", "createdAt"]),
          } as const)
        : overdueTo === undefined
          ? ({ status: data.status, orderBy: orderByFor(data.orderBy, ["createdAt"]) } as const)
          : ({
              status: "running",
              orderBy: orderByFor(data.orderBy, ["dueSince"]),
              to: new Date(overdueTo),
            } as const);

    const result = await client.listChains({
      typeName: data.typeName,
      blocking: data.blocking,
      orderDirection: data.orderDirection,
      cursor: checkCursor(data.cursor, { type: "timestampWithId", sortKey: listing.orderBy }),
      limit: data.limit,
      ...listing,
    });
    return {
      ...result,
      items: result.items.map((chain) => withChainHealth(healthDefinitions, chain)),
    };
  });

export const getChainDetail: ServerFn<
  { id: string; limit?: number },
  { chain: UnknownChain; currentJob: UnknownJob | null } & ChainJobsPage
> = createServerFn()
  .inputValidator(v.strictObject({ id, limit: v.optional(pageLimit, DEFAULT_PAGE_LIMIT) }))
  .handler(async ({ data, client, healthDefinitions }) => {
    const chain = await lookupOrNotFound(client, async () => client.getChain({ id: data.id }));
    if (!chain) throw chainNotFound();

    const page = await listChainJobsWithBlockers(client, healthDefinitions, data.id, {
      limit: data.limit,
    });

    let currentJob: UnknownJob | null = null;
    if (chain.status !== "completed") {
      const tailJob =
        page.nextCursor === null
          ? page.jobs.at(-1)
          : (await client.listChainJobs({ chainId: data.id, orderDirection: "desc", limit: 1 }))
              .items[0];
      currentJob = tailJob === undefined ? null : withJobHealth(healthDefinitions, tailJob);
    }

    return { chain: withChainHealth(healthDefinitions, chain), currentJob, ...page };
  });

export const listChainJobs: ServerFn<{ chainId: string } & PageArguments, ChainJobsPage> =
  createServerFn()
    .inputValidator(
      v.strictObject({
        chainId: id,
        ...pageArguments,
      }),
    )
    .handler(async ({ data, client, healthDefinitions }) => {
      const validCursor = checkCursor(data.cursor, { type: "id" });
      const page = await lookupOrNotFound(client, async () =>
        listChainJobsWithBlockers(client, healthDefinitions, data.chainId, {
          cursor: validCursor,
          limit: data.limit,
        }),
      );
      if (!page) throw chainNotFound();
      return page;
    });

export const listBlockedJobs: ServerFn<
  { chainId: string } & PageArguments,
  Page<UnknownJob>
> = createServerFn()
  .inputValidator(
    v.strictObject({
      chainId: id,
      ...pageArguments,
    }),
  )
  .handler(async ({ data, client, healthDefinitions }) => {
    const validCursor = checkCursor(data.cursor, {
      type: "timestampWithId",
      sortKey: "createdAt",
    });
    const result = await lookupOrNotFound(client, async () =>
      client.listBlockedJobs({
        chainId: data.chainId,
        orderDirection: "desc",
        cursor: validCursor,
        limit: data.limit,
      }),
    );
    if (!result) throw chainNotFound();
    return { ...result, items: result.items.map((job) => withJobHealth(healthDefinitions, job)) };
  });

const deleteChainInTransaction = syncAsync(function* (
  client: Client<any, any>,
  chainId: string,
  txCtx: object,
) {
  return yield* step(client.deleteChains({ ...txCtx, ids: [chainId] }));
});

const deleteChainNow = async (
  client: Client<any, any>,
  chainId: string,
): Promise<DeleteChainOutcome> => {
  const helpers = client[helpersSymbol];
  try {
    // oxlint-disable-next-line typescript/promise-function-async -- runs in the client's mode: a sync state adapter rejects an async callback
    const deleted = await helpers.stateAdapter.withTransaction((txCtx) =>
      helpers.sync
        ? deleteChainInTransaction.sync(client, chainId, txCtx)
        : deleteChainInTransaction.async(client, chainId, txCtx),
    );
    return { outcome: "deleted", count: deleted.length };
  } catch (err) {
    if (err instanceof BlockerReferenceError) return { outcome: "blocked" };
    throw err;
  }
};

export const deleteChain: ServerFn<{ id: string }, { deleted: Promise<DeleteChainOutcome> }> =
  createServerFn()
    .inputValidator(v.strictObject({ id }))
    .handler(async ({ data, client }) => {
      const chain = await lookupOrNotFound(client, async () => client.getChain({ id: data.id }));
      if (!chain) throw chainNotFound();
      return { deleted: deleteChainNow(client, data.id) };
    });

const setChainPriorityInTransaction = syncAsync(function* (
  client: Client<any, any>,
  chainId: string,
  priority: number,
  txCtx: object,
) {
  return yield* step(client.setChainPriority({ ...txCtx, id: chainId, priority }));
});

export const setChainPriority: ServerFn<{ id: string; priority: number }, UnknownChain> =
  createServerFn()
    .inputValidator(
      v.strictObject({
        id,
        priority: v.pipe(v.number(), v.integer(), v.minValue(-5), v.maxValue(5)),
      }),
    )
    .handler(async ({ data, client, healthDefinitions }) => {
      const helpers = client[helpersSymbol];
      try {
        // oxlint-disable-next-line typescript/promise-function-async -- runs in the client's mode: a sync state adapter rejects an async callback
        const chain = await helpers.stateAdapter.withTransaction((txCtx) =>
          helpers.sync
            ? setChainPriorityInTransaction.sync(client, data.id, data.priority, txCtx)
            : setChainPriorityInTransaction.async(client, data.id, data.priority, txCtx),
        );
        return withChainHealth(healthDefinitions, chain);
      } catch (err) {
        if (err instanceof ChainNotFoundError) throw chainNotFound();
        throw err;
      }
    });

export const getChainTypeNames: ServerFn<undefined, string[]> = createServerFn().handler(
  async ({ client }) => client.getChainTypeNames(),
);

export const countChains: ServerFn<
  { typeNames: string[] },
  {
    typeName: string;
    running: { count: number; hasMore: boolean };
    completed: { count: number; hasMore: boolean };
    overdue: { count: number; hasMore: boolean } | null;
  }[]
> = createServerFn()
  .inputValidator(v.strictObject({ typeNames }))
  .handler(async ({ data, client, healthDefinitions }) => {
    if (data.typeNames.length === 0) return [];
    const now = Date.now();
    const perType = data.typeNames.map((typeName) => {
      const chainOverdueMs = healthDefinitions?.[typeName]?.chainOverdueMs;
      return {
        typeName,
        filters: [
          { typeName, status: "running" as const },
          { typeName, status: "completed" as const },
          ...(chainOverdueMs === undefined
            ? []
            : [
                {
                  typeName,
                  status: "running" as const,
                  orderBy: "dueSince" as const,
                  to: new Date(now - chainOverdueMs),
                },
              ]),
        ],
        overdue: chainOverdueMs !== undefined,
      };
    });
    const counts = await client.countChains({ filters: perType.flatMap((type) => type.filters) });
    let offset = 0;
    return perType.map(({ typeName, filters, overdue }) => {
      const [running, completed, overdueCount] = counts.slice(offset, offset + filters.length);
      offset += filters.length;
      return { typeName, running, completed, overdue: overdue ? overdueCount : null };
    });
  });

export const getChains: ServerFn<{ ids: string[] }, UnknownChain[]> = createServerFn()
  .inputValidator(v.strictObject({ ids }))
  .handler(async ({ data, client, healthDefinitions }) => {
    if (data.ids.length === 0) return [];
    const chains = await lookupEachOrNotFound(client, data.ids, async (batch) =>
      client.getChains({ ids: batch }),
    );
    return chains.map((chain) => withChainHealth(healthDefinitions, chain));
  });

import { RpcError } from "@queuert/rpc";
import type { ServerFn } from "@queuert/rpc/server";
import { step, syncAsync } from "@queuert/sync-async";
import type { Client, Page } from "queuert";
import { helpersSymbol } from "queuert/internal";
import * as v from "valibot";

import type { UnknownChain, UnknownJob } from "../../shared/types.ts";
import { createServerFn } from "../createServerFn.ts";
import {
  checkCursor,
  id,
  ids,
  orderByFor,
  orderDirection,
  typeNames,
  type PageArguments,
  pageArguments,
} from "./arguments.ts";
import { definitionOf, withChainHealth, withJobHealth } from "./health.ts";
import { lookupEachOrNotFound, lookupOrNotFound } from "./lookup.ts";

const jobNotFound = () => new RpcError("Job not found", { status: 404 });

export const listJobs: ServerFn<
  {
    typeName: string;
    status?: "blocked" | "pending" | "running" | "completed";
    health?: "failing";
    orderBy?: string;
    orderDirection?: "asc" | "desc";
  } & PageArguments,
  Page<UnknownJob>
> = createServerFn()
  .inputValidator(
    v.strictObject({
      typeName: id,
      status: v.optional(v.picklist(["blocked", "pending", "running", "completed"])),
      health: v.optional(v.picklist(["failing"])),
      orderBy: v.optional(v.string()),
      orderDirection: v.optional(orderDirection, "desc"),
      ...pageArguments,
    }),
  )
  .handler(async ({ data, client, healthDefinitions }) => {
    const minConsecutiveFailures = definitionOf(
      healthDefinitions,
      data.typeName,
    )?.minConsecutiveFailures;
    if (data.health === "failing" && minConsecutiveFailures === undefined) {
      throw new RpcError(`No minConsecutiveFailures is defined for job type "${data.typeName}"`, {
        status: 400,
      });
    }
    const listing =
      data.health === "failing"
        ? ({
            status: data.status,
            orderBy: "createdAt",
            minConsecutiveFailures: minConsecutiveFailures!,
          } as const)
        : data.status === "blocked" || data.status === "pending"
          ? ({
              status: data.status,
              orderBy: orderByFor(data.orderBy, ["scheduledAt", "createdAt"]),
            } as const)
          : data.status === "running"
            ? ({
                status: data.status,
                orderBy: orderByFor(data.orderBy, ["attemptAt", "createdAt"]),
              } as const)
            : data.status === "completed"
              ? ({
                  status: data.status,
                  orderBy: orderByFor(data.orderBy, ["completedAt", "createdAt"]),
                } as const)
              : ({ status: undefined, orderBy: orderByFor(data.orderBy, ["createdAt"]) } as const);

    const result = await client.listJobs({
      typeName: data.typeName,
      orderDirection: data.orderDirection,
      cursor: checkCursor(data.cursor, { type: "timestampWithId", sortKey: listing.orderBy }),
      limit: data.limit,
      ...listing,
    });
    return { ...result, items: result.items.map((job) => withJobHealth(healthDefinitions, job)) };
  });

export const getJobTypeNames: ServerFn<undefined, string[]> = createServerFn().handler(
  async ({ client }) => client.getJobTypeNames(),
);

export const countJobs: ServerFn<
  { typeNames: string[] },
  {
    typeName: string;
    blocked: { count: number; hasMore: boolean };
    pending: { count: number; hasMore: boolean };
    running: { count: number; hasMore: boolean };
    completed: { count: number; hasMore: boolean };
    due: { count: number; hasMore: boolean };
    oldestDueAgeMs: number | null;
    failing: { count: number; hasMore: boolean } | null;
    workers: { live: number; expired: number };
  }[]
> = createServerFn()
  .inputValidator(v.strictObject({ typeNames }))
  .handler(async ({ data, client, healthDefinitions }) => {
    if (data.typeNames.length === 0) return [];
    const now = new Date();
    const perType = data.typeNames.map((typeName) => {
      const minConsecutiveFailures = definitionOf(
        healthDefinitions,
        typeName,
      )?.minConsecutiveFailures;
      return {
        typeName,
        failing: minConsecutiveFailures !== undefined,
        filters: [
          { typeName, status: "blocked" } as const,
          { typeName, status: "pending" } as const,
          { typeName, status: "running" } as const,
          { typeName, status: "completed" } as const,
          { typeName, status: "pending", orderBy: "scheduledAt", to: now } as const,
          ...(minConsecutiveFailures === undefined ? [] : [{ typeName, minConsecutiveFailures }]),
        ],
      };
    });
    const [counts, oldestPending, workerCounts] = await Promise.all([
      client.countJobs({ filters: perType.flatMap((type) => type.filters) }),
      Promise.all(
        data.typeNames.map(async (typeName) =>
          client.listJobs({
            typeName,
            status: "pending",
            orderBy: "scheduledAt",
            to: now,
            orderDirection: "asc",
            limit: 1,
          }),
        ),
      ),
      client.countWorkers({
        filters: data.typeNames.flatMap((typeName) => [
          { typeName, expired: false },
          { typeName, expired: true },
        ]),
      }),
    ]);
    let offset = 0;
    return perType.map(({ typeName, filters, failing }, index) => {
      const [blocked, pending, running, completed, due, failingCount] = counts.slice(
        offset,
        offset + filters.length,
      );
      offset += filters.length;
      const oldest = oldestPending[index].items[0];
      return {
        typeName,
        blocked,
        pending,
        running,
        completed,
        due,
        oldestDueAgeMs: oldest === undefined ? null : now.getTime() - oldest.scheduledAt.getTime(),
        failing: failing ? failingCount : null,
        workers: {
          live: workerCounts[index * 2].count,
          expired: workerCounts[index * 2 + 1].count,
        },
      };
    });
  });

export const getJobs: ServerFn<{ ids: string[] }, UnknownJob[]> = createServerFn()
  .inputValidator(v.strictObject({ ids }))
  .handler(async ({ data, client, healthDefinitions }) => {
    if (data.ids.length === 0) return [];
    const jobs = await lookupEachOrNotFound(client, data.ids, async (batch) =>
      client.getJobs({ ids: batch }),
    );
    return jobs.map((job) => withJobHealth(healthDefinitions, job));
  });

export const getJobDetail: ServerFn<
  { id: string },
  { job: UnknownJob; continuation: UnknownJob | null; blockers: UnknownChain[] }
> = createServerFn()
  .inputValidator(v.strictObject({ id }))
  .handler(async ({ data, client, healthDefinitions }) => {
    const job = await lookupOrNotFound(client, async () => client.getJob({ id: data.id }));
    if (!job) throw jobNotFound();

    const continuationId =
      job.status === "completed" && job.continuedToId !== null ? job.continuedToId : null;

    const [blockers, continuation] = await Promise.all([
      Promise.resolve(client.getJobBlockers({ jobId: job.id })),
      continuationId ? client.getJob({ id: continuationId }) : Promise.resolve(undefined),
    ]);

    return {
      job: withJobHealth(healthDefinitions, job),
      continuation:
        continuation === undefined ? null : withJobHealth(healthDefinitions, continuation),
      blockers: blockers.map((blocker) => withChainHealth(healthDefinitions, blocker)),
    };
  });

const rescheduleLockedJob = syncAsync(function* (
  client: Client<any, any>,
  jobId: string,
  txCtx: object,
) {
  const job = yield* step(client.getJob({ ...txCtx, id: jobId, lock: "exclusive" }));
  if (job === undefined) throw jobNotFound();
  if (job.status === "running" || job.status === "completed") {
    throw new RpcError(`Cannot reschedule job ${jobId}: job is ${job.status}`, { status: 409 });
  }
  return yield* step(client.applyJobOutcome({ ...txCtx, job, reschedule: { afterMs: 0 } }));
});

export const rescheduleJob: ServerFn<{ id: string }, UnknownJob> = createServerFn()
  .inputValidator(v.strictObject({ id }))
  .handler(async ({ data, client, healthDefinitions }) => {
    const helpers = client[helpersSymbol];
    try {
      // oxlint-disable-next-line typescript/promise-function-async -- runs in the client's mode: a sync state adapter rejects an async callback
      const job = await helpers.stateAdapter.withTransaction((txCtx) =>
        helpers.sync
          ? rescheduleLockedJob.sync(client, data.id, txCtx)
          : rescheduleLockedJob.async(client, data.id, txCtx),
      );
      return withJobHealth(healthDefinitions, job);
    } catch (err) {
      if (err instanceof RpcError) throw err;
      const current = await lookupOrNotFound(client, async () => client.getJob({ id: data.id }));
      if (current !== undefined) {
        // oxlint-disable-next-line typescript/only-throw-error -- re-throwing the original adapter error
        throw err;
      }
      throw jobNotFound();
    }
  });

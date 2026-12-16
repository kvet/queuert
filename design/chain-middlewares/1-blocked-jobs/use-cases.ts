/*
 * How an application uses chains after slice 1. Every invalid call is marked `@ts-expect-error`.
 */

import { type JobStatus, type StateAdapter, createClient, defineJobTypes, typed } from "./api.ts";

type Sql = <T>(strings: TemplateStringsArray, ...values: unknown[]) => Promise<T[]>;
type TxContext = { sql: Sql };

declare const stateAdapter: StateAdapter<TxContext>;

const jobTypes = defineJobTypes({
  "send-welcome": {
    entry: true,
    input: typed<{ userId: string }>(),
  },
  "export-tenant": {
    entry: true,
    input: typed<{ tenantId: string }>(),
    continueWith: typed<{ typeName: "upload-export" }>(),
  },
  "upload-export": {
    input: typed<{ tenantId: string }>(),
  },
  "notify-export": {
    entry: true,
    input: typed<{ tenantId: string }>(),
    blockers: typed<[{ typeName: "export-tenant" }]>(),
  },
});

const client = createClient({ stateAdapter, jobTypes });

// ---------------------------------------------------------------------------------------------
// 1. Blockers: the job is blocked when it comes due, not before
// ---------------------------------------------------------------------------------------------

export const exportThenNotify = async (tenantId: string) =>
  stateAdapter.withTransaction(async (txCtx) => {
    const exported = await client.createChain({
      ...txCtx,
      typeName: "export-tenant",
      input: { tenantId },
    });

    // Due now, its blocker incomplete: the create makes the chain running and its head job blocked.
    const notifyNow = await client.createChain({
      ...txCtx,
      typeName: "notify-export",
      input: { tenantId },
      blockers: [exported],
    });
    const head = await client.getJob({ ...txCtx, id: notifyNow.id, typeName: "notify-export" });
    head?.status satisfies JobStatus | undefined;

    // Scheduled later: the chain is pending and its head job pending. Once the head is due and a
    // worker claims it, the chain is running and the job blocked, with no attempt counted.
    const notifyLater = await client.createChain({
      ...txCtx,
      typeName: "notify-export",
      input: { tenantId },
      blockers: [{ id: exported.id }],
      schedule: { afterMs: 60_000 },
    });
    notifyLater.status satisfies "pending" | "running" | "completed";

    // A pending chain's priority: its jobs are claimed in their new order.
    await client.setChainPriority({ ...txCtx, id: notifyLater.id, priority: 5 });
    return { notifyNow, notifyLater };
  });

// ---------------------------------------------------------------------------------------------
// 2. Reads: the backlog's lag, blocked chains through their jobs
// ---------------------------------------------------------------------------------------------

export const dashboard = async () => {
  const now = new Date();

  // The backlog's lag: the earliest due job that waits for a worker.
  const oldest = await client.listJobs({
    typeName: "export-tenant",
    status: "pending",
    orderBy: "scheduledAt",
    to: now,
    limit: 1,
  });
  oldest.items[0]?.scheduledAt satisfies Date | undefined;

  // Blocked chains: a chain has at most one blocked job, its current one, so a page of blocked
  // jobs names a page of blocked chains.
  const blocked = await client.listJobs({ typeName: "notify-export", status: "blocked" });
  blocked.items[0]?.chainId satisfies string | undefined;

  const [pending, running] = await client.countChains({
    filters: [
      { typeName: "export-tenant", status: "pending" },
      { typeName: "export-tenant", status: "running" },
    ],
  });
  (pending.count + running.count) satisfies number;
};

// ---------------------------------------------------------------------------------------------
// 3. What does not compile
// ---------------------------------------------------------------------------------------------

export const invalid = async (txCtx: TxContext) => {
  // A chain is never `blocked`: its current job is.
  // @ts-expect-error
  await client.listChains({ typeName: "notify-export", status: "blocked" });

  // A chain has no `blocked` to read.
  const welcome = await client.createChain({
    ...txCtx,
    typeName: "send-welcome",
    input: { userId: "u1" },
  });
  // @ts-expect-error
  welcome.blocked satisfies boolean;

  // A chain filter names its chain type.
  // @ts-expect-error
  await client.listChains({ status: "pending" });

  // A continuation type does not start a chain.
  // @ts-expect-error
  await client.createChain({ ...txCtx, typeName: "upload-export", input: { tenantId: "t1" } });

  // A write outside a transaction.
  // @ts-expect-error
  await client.createChain({ typeName: "send-welcome", input: { userId: "u1" } });
};

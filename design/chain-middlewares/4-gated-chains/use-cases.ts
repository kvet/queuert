/*
 * How an application gates chains on a fact in its own table, after slice 4. Every invalid call
 * is marked `@ts-expect-error`.
 */

import { type StateAdapter, createClient, defineJobTypes, typed } from "./api.ts";

type Sql = <T>(strings: TemplateStringsArray, ...values: unknown[]) => Promise<T[]>;
type TxContext = { sql: Sql };

declare const stateAdapter: StateAdapter<TxContext>;

const jobTypes = defineJobTypes({
  "export-tenant": {
    entry: true,
    input: typed<{ tenantId: string }>(),
  },
  "finish-onboarding": {
    entry: true,
    input: typed<{ tenantId: string }>(),
    continueWith: typed<{ typeName: "admit-exports" }>(),
  },
  "admit-exports": {
    input: typed<{ tenantId: string }>(),
    continueWith: typed<{ typeName: "admit-exports" }>(),
  },
});

const client = createClient({ stateAdapter, jobTypes });

// ---------------------------------------------------------------------------------------------
// 1. A tenant's exports wait until its onboarding completes
// ---------------------------------------------------------------------------------------------

/**
 * The tenant row read `FOR SHARE` orders the create against onboarding's update of it: either the
 * create sees the tenant onboarded and does not gate, or onboarding sees the gated export.
 */
export const requestExport = async (tenantId: string) =>
  stateAdapter.withTransaction(async (txCtx) => {
    const [tenant] = await txCtx.sql<{ onboarded: boolean }>`
      SELECT onboarded FROM tenant WHERE id = ${tenantId} FOR SHARE`;
    const chain = await client.createChain({
      ...txCtx,
      typeName: "export-tenant",
      input: { tenantId },
      gate: tenant?.onboarded ? undefined : `onboarding:${tenantId}`,
    });
    chain.gate satisfies string | null;
    chain.status satisfies "pending" | "running" | "completed";
    return chain;
  });

/**
 * Onboarding's last step, and each step after it: one page of the gated exports in the claim's
 * order, admitted; while more are gated, the step continues itself.
 */
export const admitExportsPage = async (tenantId: string) =>
  stateAdapter.withTransaction(async (txCtx) => {
    await txCtx.sql`UPDATE tenant SET onboarded = true WHERE id = ${tenantId}`;
    const page = await client.listChains({
      ...txCtx,
      gate: `onboarding:${tenantId}`,
      limit: 100,
    });
    await client.admit({ ...txCtx, ids: page.items.map((chain) => chain.id) });
    return { more: page.nextCursor !== null };
  });

// ---------------------------------------------------------------------------------------------
// 2. Reads: what waits at a gate, and why a chain waits
// ---------------------------------------------------------------------------------------------

export const waiting = async (tenantId: string) => {
  const [gated] = await client.countChains({ filters: [{ gate: `onboarding:${tenantId}` }] });
  gated.hasMore satisfies boolean;

  const chain = await client.getChain({ id: "c1", typeName: "export-tenant" });
  chain?.gate satisfies string | null | undefined;
};

// ---------------------------------------------------------------------------------------------
// 3. What does not compile
// ---------------------------------------------------------------------------------------------

export const invalid = async () => {
  // A gate's chains are always in the claim's order.
  // @ts-expect-error
  await client.listChains({ gate: "onboarding:t1", orderBy: "createdAt" });

  // Gated chains are pending: a gate filter takes no status.
  // @ts-expect-error
  await client.listChains({ gate: "onboarding:t1", status: "running" });

  // `admit` is a write.
  // @ts-expect-error
  await client.admit({ ids: ["c1"] });
};

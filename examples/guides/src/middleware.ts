import assert from "node:assert/strict";

import {
  type AttemptMiddleware,
  createClient,
  createInProcessStateAdapter,
  createProcessors,
  createWorkerRunner,
  defineJobTypes,
  typed,
} from "queuert";

const billingJobTypes = defineJobTypes({
  /*
   * issue-invoice --> output { invoiceId }
   *
   * Middleware nesting for one issue-invoice attempt:
   *
   *   tracing      --> { traceId }
   *     loadTenant --> { tenantOf }
   *       audit    --> { audit }
   *         attemptHandler
   */
  "issue-invoice": {
    entry: true,
    input: typed<{ tenantId: string; amountCents: number }>(),
    output: typed<{ invoiceId: string }>(),
  },
});

const notificationJobTypes = defineJobTypes({
  /*
   * send-receipt --> output { delivered }
   */
  "send-receipt": {
    entry: true,
    input: typed<{ tenantId: string; invoiceId: string }>(),
    output: typed<{ delivered: true }>(),
  },
});

type TxContext = Parameters<typeof stateAdapter.onTransactionRollback>[0];
type Tenant = { id: string; name: string; billingEmail: string };
type Span = { traceId: string; name: string; status: "ok" | "error" };

const tenants = new Map<string, Tenant>([
  ["acme", { id: "acme", name: "Acme Inc", billingEmail: "billing@acme.example" }],
]);
const spans: Span[] = [];
const auditEvents: { jobId: string; event: string }[] = [];
const invoices: { id: string; tenantId: string; amountCents: number; traceId: string }[] = [];
const receipts: string[] = [];

const insertRow = <TRow>(txCtx: TxContext, table: TRow[], row: TRow): void => {
  table.push(row);
  stateAdapter.onTransactionRollback(txCtx, () => {
    table.splice(table.indexOf(row), 1);
  });
};
const invoiceStoreFailures = [new Error("could not serialize access due to concurrent update")];
const insertInvoice = (txCtx: TxContext, invoice: (typeof invoices)[number]): void => {
  insertRow(txCtx, invoices, invoice);
  const failure = invoiceStoreFailures.shift();
  if (failure !== undefined) throw failure;
};

await using stateAdapter = createInProcessStateAdapter({ mode: "async" });
const client = createClient({
  stateAdapter,
  jobTypes: [billingJobTypes, notificationJobTypes],
});

// #region tracing
const tracing: AttemptMiddleware<typeof stateAdapter, { traceId: string }> = {
  wrapHandler: async ({ jobs, next }) => {
    const traceId = crypto.randomUUID();
    const name = jobs.map((job) => `${job.typeName} #${job.attempt}`).join(", ");
    try {
      await next({ traceId });
      spans.push({ traceId, name, status: "ok" });
    } catch (error) {
      spans.push({ traceId, name, status: "error" });
      throw error;
    }
  },
};
// #endregion

// #region load-tenant
const loadTenant: AttemptMiddleware<
  typeof stateAdapter,
  { tenantOf: (job: { id: string }) => Tenant }
> = {
  wrapHandler: async ({ jobs, next }) => {
    const tenantsByJobId = new Map(
      jobs.map((job) => {
        const { tenantId } = job.input as { tenantId: string };
        const tenant = tenants.get(tenantId);
        if (tenant === undefined) throw new Error(`Unknown tenant ${tenantId}`);
        return [job.id, tenant];
      }),
    );
    return next({ tenantOf: (job) => tenantsByJobId.get(job.id)! });
  },
};
// #endregion

// #region audit
const audit: AttemptMiddleware<
  typeof stateAdapter,
  { audit: (txCtx: TxContext, job: { id: string }, event: string) => void }
> = {
  wrapHandler: async ({ next }) =>
    next({
      audit: (txCtx, job, event) => {
        insertRow(txCtx, auditEvents, { jobId: job.id, event });
      },
    }),
};
// #endregion

// #region registries
const billingProcessors = createProcessors({
  client,
  jobTypes: billingJobTypes,
  attemptMiddleware: [tracing, loadTenant, audit],
  // #hide
  backoffConfig: { initialDelayMs: 10, maxDelayMs: 10 },
  processors: {
    // #region issue-invoice
    "issue-invoice": {
      attemptHandler: async ({ job, traceId, tenantOf, audit, applyJobOutcome }) => {
        const invoiceId = `inv-${job.id}`;
        await stateAdapter.withTransaction(async (txCtx) => {
          audit(txCtx, job, "invoice-issued");
          insertInvoice(txCtx, {
            id: invoiceId,
            tenantId: tenantOf(job).id,
            amountCents: job.input.amountCents,
            traceId,
          });
          return applyJobOutcome({ ...txCtx, output: { invoiceId } });
        });
      },
    },
    // #endregion
  },
  // #endhide
});

const notificationProcessors = createProcessors({
  client,
  jobTypes: notificationJobTypes,
  attemptMiddleware: [tracing, loadTenant],
  // #hide
  processors: {
    "send-receipt": {
      attemptHandler: async ({ job, tenantOf, applyJobOutcome }) => {
        await stateAdapter.withTransaction(async (txCtx) => {
          receipts.push(`${job.input.invoiceId} to ${tenantOf(job).billingEmail}`);
          return applyJobOutcome({ ...txCtx, output: { delivered: true } });
        });
      },
    },
  },
  // #endhide
});
// #endregion

// #region worker
await using workerRunner = createWorkerRunner({
  client,
  processors: [billingProcessors, notificationProcessors],
});
// #endregion
await workerRunner.start();

const invoiceChain = await stateAdapter.withTransaction(async (txCtx) =>
  client.createChain({
    ...txCtx,
    typeName: "issue-invoice",
    input: { tenantId: "acme", amountCents: 9900 },
  }),
);
const { invoiceId } = (await client.awaitChain({ chain: invoiceChain, timeoutMs: 5000 })).output;
assert.equal(invoiceId, `inv-${invoiceChain.id}`);

const receiptChain = await stateAdapter.withTransaction(async (txCtx) =>
  client.createChain({
    ...txCtx,
    typeName: "send-receipt",
    input: { tenantId: "acme", invoiceId },
  }),
);
const receipt = await client.awaitChain({ chain: receiptChain, timeoutMs: 5000 });
assert.deepEqual(receipt.output, { delivered: true });
await workerRunner.stop();

assert.deepEqual(
  spans.map((span) => [span.name, span.status]),
  [
    ["issue-invoice #1", "error"],
    ["issue-invoice #2", "ok"],
    ["send-receipt #1", "ok"],
  ],
);
assert.deepEqual(auditEvents, [{ jobId: invoiceChain.id, event: "invoice-issued" }]);
assert.deepEqual(invoices, [
  { id: invoiceId, tenantId: "acme", amountCents: 9900, traceId: spans[1].traceId },
]);
assert.deepEqual(receipts, [`${invoiceId} to billing@acme.example`]);

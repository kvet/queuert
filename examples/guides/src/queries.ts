import assert from "node:assert/strict";

import {
  createClient,
  createInProcessStateAdapter,
  createProcessors,
  createWorkerRunner,
  defineJobTypes,
  typed,
} from "queuert";

const jobTypes = defineJobTypes({
  /*
   * reserve-stock --> process-order --> ship-order
   */
  "reserve-stock": {
    entry: true,
    input: typed<{ orderId: string }>(),
    output: typed<{ reserved: true }>(),
  },
  "process-order": {
    entry: true,
    input: typed<{ orderId: string }>(),
    blockers: typed<[{ typeName: "reserve-stock" }]>(),
    continueWith: typed<{ typeName: "ship-order" }>(),
  },
  "ship-order": {
    input: typed<{ orderId: string }>(),
    output: typed<{ trackingNumber: string }>(),
  },
});

await using stateAdapter = createInProcessStateAdapter({ mode: "async" });
const client = createClient({ stateAdapter, jobTypes });

await using workerRunner = createWorkerRunner({
  client,
  processors: createProcessors({
    client,
    jobTypes,
    processors: {
      "reserve-stock": {
        attemptHandler: async ({ applyJobOutcome }) => {
          await stateAdapter.withTransaction(async (txCtx) =>
            applyJobOutcome({ ...txCtx, output: { reserved: true } }),
          );
        },
      },
      "process-order": {
        attemptHandler: async ({ job, applyJobOutcome }) => {
          await stateAdapter.withTransaction(async (txCtx) =>
            applyJobOutcome({
              ...txCtx,
              continueWith: { typeName: "ship-order", input: { orderId: job.input.orderId } },
            }),
          );
        },
      },
      "ship-order": {
        attemptHandler: async ({ job, applyJobOutcome }) => {
          await stateAdapter.withTransaction(async (txCtx) =>
            applyJobOutcome({ ...txCtx, output: { trackingNumber: `track-${job.input.orderId}` } }),
          );
        },
      },
    },
  }),
});
await workerRunner.start();

const createOrder = async (orderId: string) =>
  stateAdapter.withTransaction(async (txCtx) => {
    const stockChain = await client.createChain({
      ...txCtx,
      typeName: "reserve-stock",
      input: { orderId },
    });
    const orderChain = await client.createChain({
      ...txCtx,
      typeName: "process-order",
      input: { orderId },
      blockers: [stockChain],
    });
    return { stockChain, orderChain };
  });
const { stockChain, orderChain } = await createOrder("order-1");
const { orderChain: secondOrderChain } = await createOrder("order-2");
await client.awaitChain({ chain: orderChain, timeoutMs: 5000 });
await client.awaitChain({ chain: secondOrderChain, timeoutMs: 5000 });

// #region lookups
const chain = await client.getChain({ id: orderChain.id, typeName: "process-order" });
const job = await client.getJob({ id: orderChain.id });

const chains = await client.getChains({ ids: [orderChain.id, stockChain.id, "missing-id"] });
const jobs = await client.getJobs({ ids: [orderChain.id, stockChain.id] });
// #endregion

assert.equal(chain?.status, "completed");
assert.equal(chain.status === "completed" && chain.output.trackingNumber, "track-order-1");
assert.equal(job?.typeName, "process-order");
assert.equal(chains[2], undefined);
assert.equal(jobs.length, 2);

// #region in-transaction
const chainInTransaction = await stateAdapter.withTransaction(async (txCtx) =>
  client.getChain({ ...txCtx, id: orderChain.id }),
);
// #endregion

assert.equal(chainInTransaction?.id, orderChain.id);

// #region type-counts
const chainTypeNames = await client.getChainTypeNames();
const jobTypeNames = await client.getJobTypeNames();

const [completedOrders, runningOrders] = await client.countChains({
  filters: [
    { typeName: "process-order", status: "completed" },
    { typeName: "process-order", status: "running" },
  ],
});
const [completedShipJobs] = await client.countJobs({
  filters: [{ typeName: "ship-order", status: "completed" }],
});
// #endregion

assert.deepEqual([...chainTypeNames].sort(), ["process-order", "reserve-stock"]);
assert.ok(jobTypeNames.includes("ship-order"));
assert.deepEqual(completedOrders, { count: 2, hasMore: false });
assert.deepEqual(runningOrders, { count: 0, hasMore: false });
assert.deepEqual(completedShipJobs, { count: 2, hasMore: false });

// #region lists
const firstPage = await client.listChains({
  typeName: "process-order",
  status: "completed",
  limit: 1,
});
const secondPage = await client.listChains({
  typeName: "process-order",
  status: "completed",
  cursor: firstPage.nextCursor ?? undefined,
  limit: 1,
});

const shipJobs = await client.listJobs({
  typeName: "ship-order",
  status: "completed",
  orderBy: "createdAt",
});
// #endregion

assert.notEqual(firstPage.items[0].id, secondPage.items[0].id);
assert.equal(shipJobs.items.length, 2);

// #region failing-and-overdue
const failingShipJobs = await client.listJobs({
  typeName: "ship-order",
  minConsecutiveFailures: 3,
});
const overdueOrders = await client.listChains({
  typeName: "process-order",
  status: "running",
  orderBy: "dueSince",
  to: new Date(Date.now() - 60 * 60 * 1000),
});
const [overdueOrderCount] = await client.countChains({
  filters: [
    {
      typeName: "process-order",
      status: "running",
      orderBy: "dueSince",
      to: new Date(Date.now() - 60 * 60 * 1000),
    },
  ],
});
// #endregion

assert.deepEqual(failingShipJobs.items, []);
assert.deepEqual(overdueOrders.items, []);
assert.deepEqual(overdueOrderCount, { count: 0, hasMore: false });

// #region chain-jobs
const chainJobs = await client.listChainJobs({
  chainId: orderChain.id,
  chainTypeName: "process-order",
});

const tailJob = await client.getChainTailJob({ chainId: orderChain.id });
const tailJobs = await client.getChainTailJobs({ chainIds: [orderChain.id, stockChain.id] });
// #endregion

assert.deepEqual(
  chainJobs.items.map((chainJob) => chainJob.typeName),
  ["process-order", "ship-order"],
);
assert.equal(tailJob?.typeName, "ship-order");
assert.equal(tailJobs[1]?.id, stockChain.id);

// #region locked-reads
const lockedTail = await stateAdapter.withTransaction(async (txCtx) => {
  const tail = await client.getChainTailJob({
    ...txCtx,
    chainId: secondOrderChain.id,
    chainTypeName: "process-order",
    lock: "exclusive",
  });
  if (tail?.status === "pending") {
    await client.applyJobOutcome({ ...txCtx, job: tail, reschedule: { afterMs: 60 * 60 * 1000 } });
  }
  return tail;
});
// #endregion

assert.equal(lockedTail?.typeName, "ship-order");
assert.equal(lockedTail.status, "completed");

// #region blockers
const blockers = await client.getJobBlockers({ jobId: orderChain.id, typeName: "process-order" });
const blockedJobs = await client.listBlockedJobs({ chainId: stockChain.id });
// #endregion

assert.equal(blockers[0].status === "completed" && blockers[0].output.reserved, true);
assert.equal(blockedJobs.items[0].id, orderChain.id);

// #region workers
const workerPage = await client.listWorkers({ expired: false, limit: 20 });
const workerId = workerPage.items[0].id;

const worker = await client.getWorker({ id: workerId });
const [liveWorkers, expiredWorkers, shipWorkers] = await client.countWorkers({
  filters: [{ expired: false }, { expired: true }, { typeName: "ship-order", expired: false }],
});
const [runningJobCount] = await client.countWorkerJobs({ filters: [{ workerId }] });
const runningJobs = await client.listWorkerJobs({ workerId });
// #endregion

assert.equal(worker?.id, workerId);
assert.equal(liveWorkers.count, 1);
assert.equal(expiredWorkers.count, 0);
assert.equal(shipWorkers.count, 1);
assert.equal(runningJobCount.count, 0);
assert.equal(runningJobs.items.length, 0);

import { sleep } from "@queuert/helpers/sleep";
import {
  type Client,
  type JobTypesDefinitions,
  type StateAdapter,
  type TxHooks,
  createHealthDefinitions,
  createProcessors,
  createWorkerRunner,
  defineJobTypes,
  withTxHooks,
} from "queuert";

export const jobTypes = defineJobTypes<{
  /*
   * Scenario 1 - Single Job:
   *   greet → "Hello, {name}!"
   */
  greet: { entry: true; input: { name: string }; output: { greeting: string } };

  /*
   * Scenario 2 - Continuations:
   *   order:validate → order:process → order:complete
   */
  "order:validate": {
    entry: true;
    input: { orderId: string };
    output: { orderId: string; validated: true };
    continueWith: { typeName: "order:process" };
  };
  "order:process": {
    input: { orderId: string; validated: true };
    output: { orderId: string; processed: true };
    continueWith: { typeName: "order:complete" };
  };
  "order:complete": {
    input: { orderId: string; processed: true };
    output: { orderId: string; status: "completed" };
  };

  /*
   * Scenario 3 - Blockers (fan-out):
   *   fetch-user -------+
   *                     +--> process-with-blockers
   *   fetch-permissions-+
   */
  "fetch-user": {
    entry: true;
    input: { userId: string };
    output: { userId: string; name: string };
  };
  "fetch-permissions": {
    entry: true;
    input: { userId: string };
    output: { userId: string; permissions: string[] };
  };
  "process-with-blockers": {
    entry: true;
    input: { taskId: string };
    output: { taskId: string; result: string };
    blockers: [{ typeName: "fetch-user" }, { typeName: "fetch-permissions" }];
  };

  /*
   * Scenario 4 - Retries:
   *   might-fail (attempt #1: fail) → (attempt #2: success)
   */
  "might-fail": { entry: true; input: { shouldFail: boolean }; output: { success: true } };

  /*
   * Scenario 5 - Scheduled Job:
   *   scheduled-report (scheduled 1 hour in the future — use "Run now" in the dashboard)
   */
  "scheduled-report": {
    entry: true;
    input: { reportType: string };
    output: { generatedAt: string };
  };

  /*
   * Scenario 6 - Long chain (pagination volume):
   *   count-step continues to itself until it reaches `total`, producing a single
   *   chain with many jobs — exercises the chain-detail job-list pagination.
   */
  "count-step": {
    entry: true;
    input: { n: number; total: number };
    output: { total: number };
    continueWith: { typeName: "count-step" };
  };

  /*
   * Scenario 7 - Blocker fan-in (pagination volume):
   *   one `signal` chain (left pending) blocks many `blocked-task` chains —
   *   exercises the chain-detail "Blocked jobs" pagination.
   */
  signal: {
    entry: true;
    input: { name: string };
    output: { fired: true };
  };
  "blocked-task": {
    entry: true;
    input: { index: number };
    output: { index: number; done: true };
    blockers: [{ typeName: "signal" }];
  };

  /*
   * Scenario 9 - Leftover workers:
   *   long-task never completes — each one stays `running` under a worker the
   *   populator leaves behind, so the Workers page has rows to show.
   */
  "long-task": {
    entry: true;
    input: { label: string };
    output: { done: true };
  };

  /*
   * Scenario 10 - Failures in a row:
   *   sync-to-crm (attempt #1: fail) → (attempt #2: fail, next attempt an hour ahead)
   */
  "sync-to-crm": { entry: true; input: { accountId: string }; output: { synced: true } };

  /*
   * Scenario 11 - Reschedule reason:
   *   render-invoice-pdf reschedules itself an hour ahead with a reason
   */
  "render-invoice-pdf": { entry: true; input: { invoiceId: string }; output: { url: string } };
}>();

export const healthDefinitions = createHealthDefinitions({
  jobTypes,
  definitions: {
    "sync-to-crm": { minConsecutiveFailures: 2 },
    "render-invoice-pdf": { chainOverdueMs: 1_000 },
  },
});

const DASHBOARD_PAGE_SIZE = 100;
const HOUR_MS = 60 * 60 * 1000;
const LOST_LEASE_MS = 200;

/**
 * Generates UUID v4-shaped IDs from a seeded PRNG, so a populated database gets the same IDs on
 * every run. Pass it as the state adapter's `generateJobId` and `generateWorkerId`.
 */
export const createIdGenerator = (seed: number): (() => string) => {
  let state = seed;
  const nextWord = () => {
    state = (state + 0x6d2b79f5) | 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0).toString(16).padStart(8, "0");
  };
  return () => {
    const hex = nextWord() + nextWord() + nextWord() + nextWord();
    const variant = ((parseInt(hex[16], 16) & 0x3) | 0x8).toString(16);
    return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-4${hex.slice(13, 16)}-${variant}${hex.slice(17, 20)}-${hex.slice(20, 32)}`;
  };
};

/**
 * Runs every scenario against `client`, whichever state adapter it uses: the chains of 1-4 and 6
 * run to completion under a worker runner, 5 stays scheduled an hour ahead and 7 leaves its hub
 * pending with its dependents blocked, the bulk chains of 8 are left pending with no worker, and
 * 9 leaves two workers registered with a `long-task` running under each, one of them with its
 * lease already lost. 10 leaves a job pending after two failures in a row and 11 one its handler
 * rescheduled with a reason, both an hour ahead. `withTransaction` runs a callback in a transaction of `stateAdapter`.
 */
export const populateScenarios = async ({
  client,
  stateAdapter,
  withTransaction,
}: {
  client: Client<JobTypesDefinitions<typeof jobTypes>, StateAdapter<any, string, string, "sync">>;
  stateAdapter: StateAdapter<any, string, string, "sync">;
  withTransaction: <T>(fn: (ctx: object) => T) => T;
}) => {
  const transaction = <T>(fn: (ctx: { txHooks: TxHooks }) => T) =>
    withTxHooks((txHooks) => withTransaction((ctx) => fn({ ...ctx, txHooks })));

  await using workerRunner = createWorkerRunner({
    client,
    processors: createProcessors({
      client,
      jobTypes,
      processors: {
        greet: {
          attemptHandler: async ({ job, applyJobOutcome }) => {
            await sleep(20);
            transaction((ctx) =>
              applyJobOutcome({ ...ctx, output: { greeting: `Hello, ${job.input.name}!` } }),
            );
          },
        },

        "order:validate": {
          attemptHandler: async ({ job, applyJobOutcome }) => {
            await sleep(50);
            transaction((ctx) =>
              applyJobOutcome({
                ...ctx,
                continueWith: {
                  typeName: "order:process",
                  input: { orderId: job.input.orderId, validated: true },
                },
              }),
            );
          },
        },
        "order:process": {
          attemptHandler: async ({ job, applyJobOutcome }) => {
            await sleep(100);
            transaction((ctx) =>
              applyJobOutcome({
                ...ctx,
                continueWith: {
                  typeName: "order:complete",
                  input: { orderId: job.input.orderId, processed: true },
                },
              }),
            );
          },
        },
        "order:complete": {
          attemptHandler: async ({ job, applyJobOutcome }) => {
            await sleep(30);
            transaction((ctx) =>
              applyJobOutcome({
                ...ctx,
                output: { orderId: job.input.orderId, status: "completed" },
              }),
            );
          },
        },

        "fetch-user": {
          attemptHandler: async ({ job, applyJobOutcome }) => {
            await sleep(80);
            transaction((ctx) =>
              applyJobOutcome({ ...ctx, output: { userId: job.input.userId, name: "Alice" } }),
            );
          },
        },
        "fetch-permissions": {
          attemptHandler: async ({ job, applyJobOutcome }) => {
            await sleep(60);
            transaction((ctx) =>
              applyJobOutcome({
                ...ctx,
                output: { userId: job.input.userId, permissions: ["read", "write"] },
              }),
            );
          },
        },
        "process-with-blockers": {
          attemptHandler: async ({ job, applyJobOutcome }) => {
            const [userBlocker, permBlocker] = job.blockers;
            await sleep(40);
            transaction((ctx) =>
              applyJobOutcome({
                ...ctx,
                output: {
                  taskId: job.input.taskId,
                  result: `${userBlocker.output.name} has ${permBlocker.output.permissions.join(", ")}`,
                },
              }),
            );
          },
        },

        "might-fail": {
          attemptHandler: async ({ job, applyJobOutcome }) => {
            if (job.input.shouldFail && job.attempt < 2) {
              throw new Error("Simulated failure");
            }
            transaction((ctx) => applyJobOutcome({ ...ctx, output: { success: true } }));
          },
          backoffConfig: { initialDelayMs: 100, maxDelayMs: 100 },
        },

        "scheduled-report": {
          attemptHandler: async ({ applyJobOutcome }) => {
            await sleep(50);
            transaction((ctx) =>
              applyJobOutcome({ ...ctx, output: { generatedAt: new Date().toISOString() } }),
            );
          },
        },

        "count-step": {
          attemptHandler: async ({ job, applyJobOutcome }) => {
            transaction((ctx) =>
              job.input.n >= job.input.total
                ? applyJobOutcome({ ...ctx, output: { total: job.input.total } })
                : applyJobOutcome({
                    ...ctx,
                    continueWith: {
                      typeName: "count-step",
                      input: { n: job.input.n + 1, total: job.input.total },
                    },
                  }),
            );
          },
        },

        signal: {
          attemptHandler: async ({ applyJobOutcome }) => {
            transaction((ctx) => applyJobOutcome({ ...ctx, output: { fired: true } }));
          },
        },

        "blocked-task": {
          attemptHandler: async ({ job, applyJobOutcome }) => {
            transaction((ctx) =>
              applyJobOutcome({ ...ctx, output: { index: job.input.index, done: true } }),
            );
          },
        },

        "sync-to-crm": {
          attemptHandler: async () => {
            throw new Error("CRM rejected the update: 503 Service Unavailable");
          },
          backoffConfig: { initialDelayMs: 10, multiplier: HOUR_MS / 10, maxDelayMs: HOUR_MS },
        },

        "render-invoice-pdf": {
          attemptHandler: async ({ applyJobOutcome }) => {
            transaction((ctx) =>
              applyJobOutcome({
                ...ctx,
                reschedule: { afterMs: HOUR_MS },
                reason: "Renderer at capacity",
              }),
            );
          },
        },
      },
    }),
  });

  await workerRunner.start();

  // Scenario 1: Single Job
  const greetChain = transaction((ctx) =>
    client.createChain({ ...ctx, typeName: "greet", input: { name: "World" } }),
  );
  await client.awaitChain({ chain: greetChain, timeoutMs: 5000 });

  // Scenario 2: Continuations
  const orderChain = transaction((ctx) =>
    client.createChain({ ...ctx, typeName: "order:validate", input: { orderId: "ORD-123" } }),
  );
  await client.awaitChain({ chain: orderChain, timeoutMs: 5000 });

  // Scenario 3: Blockers (fan-out)
  const blockerChain = transaction((ctx) =>
    client.createChain({
      ...ctx,
      typeName: "process-with-blockers",
      input: { taskId: "TASK-456" },
      blockers: client.createChains({
        ...ctx,
        items: [
          { typeName: "fetch-user", input: { userId: "user-1" } },
          { typeName: "fetch-permissions", input: { userId: "user-1" } },
        ],
      }),
    }),
  );
  await client.awaitChain({ chain: blockerChain, timeoutMs: 5000 });

  // Scenario 4: Retries
  const retryChain = transaction((ctx) =>
    client.createChain({ ...ctx, typeName: "might-fail", input: { shouldFail: true } }),
  );
  await client.awaitChain({ chain: retryChain, timeoutMs: 5000 });

  // Scenario 5: Scheduled Job (1 hour in the future — trigger it from the dashboard)
  transaction((ctx) =>
    client.createChain({
      ...ctx,
      typeName: "scheduled-report",
      input: { reportType: "daily-summary" },
      schedule: { afterMs: HOUR_MS },
    }),
  );

  // Scenario 6: Long chain — one chain with many jobs (chain-detail job pagination)
  const longChain = transaction((ctx) =>
    client.createChain({
      ...ctx,
      typeName: "count-step",
      input: { n: 1, total: DASHBOARD_PAGE_SIZE * 2 + 1 },
    }),
  );
  await client.awaitChain({ chain: longChain, timeoutMs: 5000 });

  // Scenario 7: Blocker fan-in — one pending chain blocking many jobs (chain-detail "Blocked jobs" pagination)
  const hub = transaction((ctx) =>
    client.createChain({
      ...ctx,
      typeName: "signal",
      input: { name: "release-gate" },
      // Scheduled far ahead so it never fires here — its dependents stay blocked.
      schedule: { afterMs: HOUR_MS },
    }),
  );
  transaction((ctx) =>
    client.createChains({
      ...ctx,
      items: Array.from({ length: DASHBOARD_PAGE_SIZE * 2 + 1 }, (_, index) => ({
        typeName: "blocked-task",
        input: { index },
        blockers: [hub],
      })),
    }),
  );

  // Scenario 10: Failures in a row — two failed attempts, the next one an hour ahead; the job is
  // failing from the second
  const failingChain = transaction((ctx) =>
    client.createChain({ ...ctx, typeName: "sync-to-crm", input: { accountId: "acct-42" } }),
  );
  while (client.getJob({ id: failingChain.id })?.consecutiveFailures !== 2) {
    await sleep(10);
  }

  // Scenario 11: Reschedule reason — the handler asks to come back in an hour; the chain is overdue
  // a second after it starts
  const rescheduledChain = transaction((ctx) =>
    client.createChain({ ...ctx, typeName: "render-invoice-pdf", input: { invoiceId: "INV-7" } }),
  );
  while (client.getJob({ id: rescheduledChain.id })?.lastRescheduleReason == null) {
    await sleep(10);
  }

  await workerRunner.close();

  // Scenario 8: Bulk volume — many root chains/jobs (chain-list + job-list pagination)
  transaction((ctx) =>
    client.createChains({
      ...ctx,
      items: Array.from({ length: DASHBOARD_PAGE_SIZE * 2 + 1 }, (_, index) => ({
        typeName: "greet",
        input: { name: `User ${index + 1}` },
      })),
    }),
  );

  // Scenario 9: Leftover workers — worker rows with a job running under each and no worker runner
  // to renew their leases (Workers page, worker detail, lease-lost warning)
  const leaveWorkerRunning = (options: { label: string; leaseMs: number }) => {
    transaction((ctx) =>
      client.createChain({ ...ctx, typeName: "long-task", input: { label: options.label } }),
    );
    const workerId = stateAdapter.config.generateWorkerId();
    const worker = stateAdapter.startWorker({
      workerId,
      typeNames: ["long-task"],
      concurrency: 1,
      leaseMs: options.leaseMs,
    });
    stateAdapter.startJobAttempts({
      batchLimits: { "long-task": 1 },
      workerId,
      workerToken: worker.token,
      limit: 1,
    });
    return workerId;
  };
  const liveWorkerId = leaveWorkerRunning({ label: "long-runner-live", leaseMs: HOUR_MS });
  leaveWorkerRunning({ label: "long-runner-lost", leaseMs: LOST_LEASE_MS });
  await sleep(LOST_LEASE_MS);

  return { orderChain, blockerChain, failingChain, liveWorkerId };
};

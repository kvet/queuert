import { sleep } from "@queuert/helpers/sleep";
import { createZodJobTypes } from "example-validation-zod/adapter";
import {
  type Client,
  type JobTypesDefinitions,
  type StateAdapter,
  type TxHooks,
  createHealthDefinitions,
  createProcessors,
  createWorkerRunner,
  withTxHooks,
} from "queuert";
import { z } from "zod";

export const jobTypes = createZodJobTypes({
  /*
   * Scenario 1 - Single Job:
   *   greet → "Hello, {name}!"
   */
  greet: {
    entry: true,
    input: z.object({ name: z.string() }),
    output: z.object({ greeting: z.string() }),
  },

  /*
   * Scenario 2 - Continuations:
   *   order:validate → order:process → order:complete
   */
  "order:validate": {
    entry: true,
    input: z.object({ orderId: z.string() }),
    output: z.object({ orderId: z.string(), validated: z.literal(true) }),
    continueWith: z.object({ typeName: z.literal("order:process") }),
  },
  "order:process": {
    input: z.object({ orderId: z.string(), validated: z.literal(true) }),
    output: z.object({ orderId: z.string(), processed: z.literal(true) }),
    continueWith: z.object({ typeName: z.literal("order:complete") }),
  },
  "order:complete": {
    input: z.object({ orderId: z.string(), processed: z.literal(true) }),
    output: z.object({ orderId: z.string(), status: z.literal("completed") }),
  },

  /*
   * Scenario 3 - Blockers (fan-out):
   *   fetch-user -------+
   *                     +--> process-with-blockers
   *   fetch-permissions-+
   */
  "fetch-user": {
    entry: true,
    input: z.object({ userId: z.string() }),
    output: z.object({ userId: z.string(), name: z.string() }),
  },
  "fetch-permissions": {
    entry: true,
    input: z.object({ userId: z.string() }),
    output: z.object({ userId: z.string(), permissions: z.array(z.string()) }),
  },
  "process-with-blockers": {
    entry: true,
    input: z.object({ taskId: z.string() }),
    output: z.object({ taskId: z.string(), result: z.string() }),
    blockers: z.tuple([
      z.object({ typeName: z.literal("fetch-user") }),
      z.object({ typeName: z.literal("fetch-permissions") }),
    ]),
  },

  /*
   * Scenario 4 - Retries:
   *   might-fail (attempt #1: fail) → (attempt #2: success)
   */
  "might-fail": {
    entry: true,
    input: z.object({ shouldFail: z.boolean() }),
    output: z.object({ success: z.literal(true) }),
  },

  /*
   * Scenario 5 - Scheduled Job:
   *   scheduled-report (scheduled 1 hour in the future — use "Run now" in the dashboard)
   */
  "scheduled-report": {
    entry: true,
    input: z.object({ reportType: z.string() }),
    output: z.object({ generatedAt: z.string() }),
  },

  /*
   * Scenario 6 - Long chain (pagination volume):
   *   count-step continues to itself until it reaches `total`, producing a single
   *   chain with many jobs — exercises the chain-detail job-list pagination.
   */
  "count-step": {
    entry: true,
    input: z.object({ n: z.number(), total: z.number() }),
    output: z.object({ total: z.number() }),
    continueWith: z.object({ typeName: z.literal("count-step") }),
  },

  /*
   * Scenario 7 - Blocker fan-in (pagination volume):
   *   one `signal` chain (left pending) blocks many `blocked-task` chains —
   *   exercises the chain-detail "Blocked jobs" pagination.
   */
  signal: {
    entry: true,
    input: z.object({ name: z.string() }),
    output: z.object({ fired: z.literal(true) }),
  },
  "blocked-task": {
    entry: true,
    input: z.object({ index: z.number() }),
    output: z.object({ index: z.number(), done: z.literal(true) }),
    blockers: z.tuple([z.object({ typeName: z.literal("signal") })]),
  },

  /*
   * Scenario 9 - Leftover workers:
   *   long-task never completes — each one stays `running` under a worker the
   *   populator leaves behind, so the Workers page has rows to show.
   */
  "long-task": {
    entry: true,
    input: z.object({ label: z.string() }),
    output: z.object({ done: z.literal(true) }),
  },

  /*
   * Scenario 10 - Failures in a row:
   *   sync-to-crm (attempt #1: fail) → (attempt #2: fail, next attempt an hour ahead)
   */
  "sync-to-crm": {
    entry: true,
    input: z.object({ accountId: z.string() }),
    output: z.object({ synced: z.literal(true) }),
  },

  /*
   * Scenario 11 - Reschedule reason:
   *   render-invoice-pdf reschedules itself an hour ahead with a reason
   */
  "render-invoice-pdf": {
    entry: true,
    input: z.object({ invoiceId: z.string() }),
    output: z.object({ url: z.string() }),
  },

  /*
   * Scenario 12 - Branching:
   *   payment:authorize --> payment:capture
   *                     \-> payment:review --> payment:capture
   *                                       \-> payment:decline
   */
  "payment:authorize": {
    entry: true,
    input: z.object({ orderId: z.string(), amount: z.number() }),
    continueWith: z.object({ typeName: z.enum(["payment:capture", "payment:review"]) }),
  },
  "payment:review": {
    input: z.object({ orderId: z.string(), amount: z.number() }),
    continueWith: z.object({ typeName: z.enum(["payment:capture", "payment:decline"]) }),
  },
  "payment:capture": {
    input: z.object({ orderId: z.string(), amount: z.number() }),
    output: z.object({ orderId: z.string(), captured: z.literal(true) }),
  },
  "payment:decline": {
    input: z.object({ orderId: z.string(), amount: z.number() }),
    output: z.object({ orderId: z.string(), declined: z.literal(true) }),
  },

  /*
   * Scenario 13 - Loop:
   *   import:start → import:fetch-page → import:store-page → import:finalize
   *                         ^                    |
   *                         +--- next page ------+
   *   (the second page fails its first attempt)
   */
  "import:start": {
    entry: true,
    input: z.object({ source: z.string(), pages: z.number() }),
    continueWith: z.object({ typeName: z.literal("import:fetch-page") }),
  },
  "import:fetch-page": {
    input: z.object({ source: z.string(), page: z.number(), pages: z.number() }),
    continueWith: z.object({ typeName: z.literal("import:store-page") }),
  },
  "import:store-page": {
    input: z.object({ source: z.string(), page: z.number(), pages: z.number(), rows: z.number() }),
    continueWith: z.object({ typeName: z.enum(["import:fetch-page", "import:finalize"]) }),
  },
  "import:finalize": {
    input: z.object({ source: z.string(), pages: z.number() }),
    output: z.object({ source: z.string(), pages: z.number() }),
  },

  /*
   * Scenario 14 - Polling self-loop:
   *   deploy:start → deploy:wait-healthy ⟲ → deploy:finish
   *   (one deploy is left rescheduled an hour ahead mid-chain)
   */
  "deploy:start": {
    entry: true,
    input: z.object({ service: z.string() }),
    continueWith: z.object({ typeName: z.literal("deploy:wait-healthy") }),
  },
  "deploy:wait-healthy": {
    input: z.object({ service: z.string(), check: z.number() }),
    continueWith: z.object({ typeName: z.enum(["deploy:wait-healthy", "deploy:finish"]) }),
  },
  "deploy:finish": {
    input: z.object({ service: z.string(), checks: z.number() }),
    output: z.object({ service: z.string(), healthyAfterChecks: z.number() }),
  },

  /*
   * Scenario 15 - Continuation by input shape:
   *   notify:route → any job type taking { userId, message } (notify:email, notify:sms)
   */
  "notify:route": {
    entry: true,
    input: z.object({ userId: z.string(), channel: z.enum(["email", "sms"]) }),
    continueWith: z.object({ input: z.object({ userId: z.string(), message: z.string() }) }),
  },
  "notify:email": {
    input: z.object({ userId: z.string(), message: z.string() }),
    output: z.object({ delivered: z.literal(true) }),
  },
  "notify:sms": {
    input: z.object({ userId: z.string(), message: z.string() }),
    output: z.object({ delivered: z.literal(true) }),
  },

  /*
   * Scenario 16 - Fan-in mid-chain:
   *   report:plan → report:aggregate, which waits on any number of report:shard chains the
   *   plan step starts
   */
  "report:plan": {
    entry: true,
    input: z.object({ month: z.string(), regions: z.array(z.string()) }),
    continueWith: z.object({ typeName: z.literal("report:aggregate") }),
  },
  "report:aggregate": {
    input: z.object({ month: z.string() }),
    output: z.object({ month: z.string(), rows: z.number() }),
    blockers: z.array(z.object({ typeName: z.literal("report:shard") })),
  },
  "report:shard": {
    entry: true,
    input: z.object({ region: z.string() }),
    output: z.object({ region: z.string(), rows: z.number() }),
  },

  /*
   * Scenario 17 - Cross-domain dependency:
   *   payment:authorize ---> fulfillment:pack → fulfillment:ship
   */
  "fulfillment:pack": {
    entry: true,
    input: z.object({ orderId: z.string() }),
    continueWith: z.object({ typeName: z.literal("fulfillment:ship") }),
    blockers: z.tuple([z.object({ typeName: z.literal("payment:authorize") })]),
  },
  "fulfillment:ship": {
    input: z.object({ orderId: z.string() }),
    output: z.object({ trackingNumber: z.string() }),
  },
});

export const healthDefinitions = createHealthDefinitions({
  jobTypes,
  definitions: {
    "sync-to-crm": { minConsecutiveFailures: 2, chainOverdueMs: 1_000 },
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
 * rescheduled with a reason, both an hour ahead. 12-17 run multi-step chains to completion, except
 * one `billing-api` deploy whose health check is rescheduled an hour ahead mid-chain.
 * `withTransaction` runs a callback in a transaction of `stateAdapter`.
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

        "payment:authorize": {
          attemptHandler: async ({ job, applyJobOutcome }) => {
            await sleep(40);
            transaction((ctx) =>
              applyJobOutcome({
                ...ctx,
                continueWith: {
                  typeName: job.input.amount > 500 ? "payment:review" : "payment:capture",
                  input: job.input,
                },
              }),
            );
          },
        },
        "payment:review": {
          attemptHandler: async ({ job, applyJobOutcome }) => {
            await sleep(120);
            transaction((ctx) =>
              applyJobOutcome({
                ...ctx,
                continueWith: {
                  typeName: job.input.amount > 2_000 ? "payment:decline" : "payment:capture",
                  input: job.input,
                },
              }),
            );
          },
        },
        "payment:capture": {
          attemptHandler: async ({ job, applyJobOutcome }) => {
            await sleep(60);
            transaction((ctx) =>
              applyJobOutcome({ ...ctx, output: { orderId: job.input.orderId, captured: true } }),
            );
          },
        },
        "payment:decline": {
          attemptHandler: async ({ job, applyJobOutcome }) => {
            await sleep(20);
            transaction((ctx) =>
              applyJobOutcome({ ...ctx, output: { orderId: job.input.orderId, declined: true } }),
            );
          },
        },

        "import:start": {
          attemptHandler: async ({ job, applyJobOutcome }) => {
            await sleep(20);
            transaction((ctx) =>
              applyJobOutcome({
                ...ctx,
                continueWith: { typeName: "import:fetch-page", input: { ...job.input, page: 1 } },
              }),
            );
          },
        },
        "import:fetch-page": {
          attemptHandler: async ({ job, applyJobOutcome }) => {
            await sleep(70);
            if (job.input.page === 2 && job.attempt < 2) {
              throw new Error("Partner API timed out after 30s");
            }
            transaction((ctx) =>
              applyJobOutcome({
                ...ctx,
                continueWith: {
                  typeName: "import:store-page",
                  input: { ...job.input, rows: 250 },
                },
              }),
            );
          },
          backoffConfig: { initialDelayMs: 100, maxDelayMs: 100 },
        },
        "import:store-page": {
          attemptHandler: async ({ job, applyJobOutcome }) => {
            await sleep(40);
            const { source, page, pages } = job.input;
            transaction((ctx) =>
              applyJobOutcome({
                ...ctx,
                continueWith:
                  page < pages
                    ? { typeName: "import:fetch-page", input: { source, page: page + 1, pages } }
                    : { typeName: "import:finalize", input: { source, pages } },
              }),
            );
          },
        },
        "import:finalize": {
          attemptHandler: async ({ job, applyJobOutcome }) => {
            await sleep(30);
            transaction((ctx) => applyJobOutcome({ ...ctx, output: job.input }));
          },
        },

        "deploy:start": {
          attemptHandler: async ({ job, applyJobOutcome }) => {
            await sleep(30);
            transaction((ctx) =>
              applyJobOutcome({
                ...ctx,
                continueWith: {
                  typeName: "deploy:wait-healthy",
                  input: { service: job.input.service, check: 1 },
                },
              }),
            );
          },
        },
        "deploy:wait-healthy": {
          attemptHandler: async ({ job, applyJobOutcome }) => {
            await sleep(25);
            const { service, check } = job.input;
            transaction((ctx) =>
              service === "billing-api"
                ? applyJobOutcome({
                    ...ctx,
                    reschedule: { afterMs: HOUR_MS },
                    reason: "Health check returned 503",
                  })
                : applyJobOutcome({
                    ...ctx,
                    continueWith:
                      check < 4
                        ? { typeName: "deploy:wait-healthy", input: { service, check: check + 1 } }
                        : { typeName: "deploy:finish", input: { service, checks: check } },
                  }),
            );
          },
        },
        "deploy:finish": {
          attemptHandler: async ({ job, applyJobOutcome }) => {
            await sleep(20);
            transaction((ctx) =>
              applyJobOutcome({
                ...ctx,
                output: { service: job.input.service, healthyAfterChecks: job.input.checks },
              }),
            );
          },
        },

        "notify:route": {
          attemptHandler: async ({ job, applyJobOutcome }) => {
            await sleep(15);
            const input = { userId: job.input.userId, message: "Your order has shipped" };
            transaction((ctx) =>
              applyJobOutcome({
                ...ctx,
                continueWith:
                  job.input.channel === "email"
                    ? { typeName: "notify:email", input }
                    : { typeName: "notify:sms", input },
              }),
            );
          },
        },
        "notify:email": {
          attemptHandler: async ({ applyJobOutcome }) => {
            await sleep(50);
            transaction((ctx) => applyJobOutcome({ ...ctx, output: { delivered: true } }));
          },
        },
        "notify:sms": {
          attemptHandler: async ({ applyJobOutcome }) => {
            await sleep(35);
            transaction((ctx) => applyJobOutcome({ ...ctx, output: { delivered: true } }));
          },
        },

        "report:plan": {
          attemptHandler: async ({ job, applyJobOutcome }) => {
            await sleep(20);
            transaction((ctx) =>
              applyJobOutcome({
                ...ctx,
                continueWith: {
                  typeName: "report:aggregate",
                  input: { month: job.input.month },
                  blockers: client.createChains({
                    ...ctx,
                    items: job.input.regions.map((region) => ({
                      typeName: "report:shard",
                      input: { region },
                    })),
                  }),
                },
              }),
            );
          },
        },
        "report:aggregate": {
          attemptHandler: async ({ job, applyJobOutcome }) => {
            await sleep(40);
            transaction((ctx) =>
              applyJobOutcome({
                ...ctx,
                output: {
                  month: job.input.month,
                  rows: job.blockers.reduce((sum, blocker) => sum + blocker.output.rows, 0),
                },
              }),
            );
          },
        },
        "report:shard": {
          attemptHandler: async ({ job, applyJobOutcome }) => {
            await sleep(30 + job.input.region.length * 20);
            transaction((ctx) =>
              applyJobOutcome({
                ...ctx,
                output: { region: job.input.region, rows: job.input.region.length * 1_000 },
              }),
            );
          },
        },

        "fulfillment:pack": {
          attemptHandler: async ({ job, applyJobOutcome }) => {
            await sleep(60);
            transaction((ctx) =>
              applyJobOutcome({
                ...ctx,
                continueWith: { typeName: "fulfillment:ship", input: job.input },
              }),
            );
          },
        },
        "fulfillment:ship": {
          attemptHandler: async ({ job, applyJobOutcome }) => {
            await sleep(45);
            transaction((ctx) =>
              applyJobOutcome({
                ...ctx,
                output: { trackingNumber: `TRK-${job.input.orderId}` },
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
  // failing from the second, and the backoff leaves the chain's dueSince unchanged, so it is overdue a second
  // after it starts
  const failingChain = transaction((ctx) =>
    client.createChain({ ...ctx, typeName: "sync-to-crm", input: { accountId: "acct-42" } }),
  );
  while (client.getJob({ id: failingChain.id })?.consecutiveFailures !== 2) {
    await sleep(10);
  }

  // Scenario 11: Reschedule reason — the handler asks to come back in an hour, which moves the
  // chain's dueSince, so it is not overdue
  const rescheduledChain = transaction((ctx) =>
    client.createChain({ ...ctx, typeName: "render-invoice-pdf", input: { invoiceId: "INV-7" } }),
  );
  while (client.getJob({ id: rescheduledChain.id })?.lastRescheduleReason == null) {
    await sleep(10);
  }

  // Scenarios 12-17: multi-step chains — branches, loops, a self-loop, a continuation by input
  // shape, a fan-in started mid-chain and a dependency across domains (registry map, steps, run)
  const multiStep = transaction((ctx) => {
    const payments = [
      { orderId: "ORD-201", amount: 40 },
      { orderId: "ORD-202", amount: 120 },
      { orderId: "ORD-203", amount: 900 },
      { orderId: "ORD-204", amount: 5_000 },
    ].map((input) => client.createChain({ ...ctx, typeName: "payment:authorize", input }));
    const fulfillment = client.createChain({
      ...ctx,
      typeName: "fulfillment:pack",
      input: { orderId: "ORD-201" },
      blockers: [payments[0]],
    });
    const imports = [
      { source: "partner-feed", pages: 4 },
      { source: "crm-export", pages: 2 },
    ].map((input) => client.createChain({ ...ctx, typeName: "import:start", input }));
    const deploys = ["checkout-api", "billing-api"].map((service) =>
      client.createChain({ ...ctx, typeName: "deploy:start", input: { service } }),
    );
    const notifications = (["email", "sms", "email"] as const).map((channel, index) =>
      client.createChain({
        ...ctx,
        typeName: "notify:route",
        input: { userId: `user-${index + 1}`, channel },
      }),
    );
    const report = client.createChain({
      ...ctx,
      typeName: "report:plan",
      input: { month: "2026-11", regions: ["eu", "us-east", "apac", "latam"] },
    });
    return {
      importChain: imports[0],
      paymentChain: payments[2],
      stalledDeployChain: deploys[1],
      completing: [...payments, fulfillment, ...imports, deploys[0], ...notifications, report],
    };
  });
  await Promise.all(
    multiStep.completing.map(async (chain) => client.awaitChain({ chain, timeoutMs: 5000 })),
  );
  while (
    client.getChainTailJob({ chainId: multiStep.stalledDeployChain.id })?.lastRescheduleReason ==
    null
  ) {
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

  return {
    orderChain,
    blockerChain,
    failingChain,
    liveWorkerId,
    importChain: multiStep.importChain,
    paymentChain: multiStep.paymentChain,
  };
};

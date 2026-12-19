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
   * sync-user (one incomplete chain per user)
   */
  "sync-user": {
    entry: true,
    input: typed<{ userId: string }>(),
    output: typed<{ syncedAt: string }>(),
  },
  /*
   * send-welcome-email (once per user, ever)
   */
  "send-welcome-email": {
    entry: true,
    input: typed<{ userId: string }>(),
    output: typed<{ sentAt: string }>(),
  },
  /*
   * health-check #1 --> creates health-check #2, scheduled 5 minutes later --> ...
   */
  "health-check": {
    entry: true,
    input: typed<{ serviceId: string }>(),
    output: typed<{ checkedAt: string }>(),
  },
});

await using stateAdapter = createInProcessStateAdapter({ mode: "async" });
const client = createClient({ stateAdapter, jobTypes });

// #region deduplicate
const firstSync = await stateAdapter.withTransaction(async (txCtx) =>
  client.createChain({
    ...txCtx,
    typeName: "sync-user",
    input: { userId: "123" },
    deduplication: { key: "sync:user:123", scope: "incomplete" },
  }),
);

const secondSync = await stateAdapter.withTransaction(async (txCtx) =>
  client.createChain({
    ...txCtx,
    typeName: "sync-user",
    input: { userId: "123" },
    deduplication: { key: "sync:user:123", scope: "incomplete" },
  }),
);
// #endregion
assert.equal(firstSync.deduplicated, false);
assert.equal(firstSync.identityKey, "sync:user:123");
assert.equal(secondSync.deduplicated, true);
assert.equal(secondSync.id, firstSync.id);

await using workerRunner = createWorkerRunner({
  client,
  processors: createProcessors({
    client,
    jobTypes,
    processors: {
      "sync-user": {
        attemptHandler: async ({ applyJobOutcome }) => {
          await stateAdapter.withTransaction(async (txCtx) =>
            applyJobOutcome({ ...txCtx, output: { syncedAt: new Date().toISOString() } }),
          );
        },
      },
      "send-welcome-email": {
        attemptHandler: async ({ applyJobOutcome }) => {
          await stateAdapter.withTransaction(async (txCtx) =>
            applyJobOutcome({ ...txCtx, output: { sentAt: new Date().toISOString() } }),
          );
        },
      },
      // #region self-scheduling
      "health-check": {
        attemptHandler: async ({ job, applyJobOutcome }) => {
          await stateAdapter.withTransaction(async (txCtx) => {
            await applyJobOutcome({
              ...txCtx,
              output: { checkedAt: new Date().toISOString() },
            });

            await client.createChain({
              ...txCtx,
              typeName: "health-check",
              input: { serviceId: job.input.serviceId },
              schedule: { afterMs: 5 * 60 * 1000 },
              deduplication: { key: `health:${job.input.serviceId}`, scope: "incomplete" },
            });
          });
        },
      },
      // #endregion
    },
  }),
});
await workerRunner.start();

await client.awaitChain({ chain: firstSync, timeoutMs: 5000 });
const syncAfterCompletion = await stateAdapter.withTransaction(async (txCtx) =>
  client.createChain({
    ...txCtx,
    typeName: "sync-user",
    input: { userId: "123" },
    deduplication: { key: "sync:user:123", scope: "incomplete" },
  }),
);
assert.equal(syncAfterCompletion.deduplicated, false);
assert.notEqual(syncAfterCompletion.id, firstSync.id);

// #region scope-any
const sendWelcomeEmail = async (userId: string) =>
  stateAdapter.withTransaction(async (txCtx) =>
    client.createChain({
      ...txCtx,
      typeName: "send-welcome-email",
      input: { userId },
      deduplication: { key: `welcome:${userId}`, scope: "any" },
    }),
  );
// #endregion
const welcomeEmail = await sendWelcomeEmail("123");
await client.awaitChain({ chain: welcomeEmail, timeoutMs: 5000 });
const repeatedWelcomeEmail = await sendWelcomeEmail("123");
assert.equal(repeatedWelcomeEmail.deduplicated, true);
assert.equal(repeatedWelcomeEmail.id, welcomeEmail.id);

const startHealthCheck = async () =>
  stateAdapter.withTransaction(async (txCtx) =>
    client.createChain({
      ...txCtx,
      typeName: "health-check",
      input: { serviceId: "api-server" },
      deduplication: { key: "health:api-server", scope: "incomplete" },
    }),
  );
const firstHealthCheck = await startHealthCheck();
await client.awaitChain({ chain: firstHealthCheck, timeoutMs: 5000 });
const nextHealthCheck = await startHealthCheck();
assert.equal(nextHealthCheck.deduplicated, true);
assert.notEqual(nextHealthCheck.id, firstHealthCheck.id);

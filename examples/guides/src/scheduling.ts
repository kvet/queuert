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
   * send-reminder (starts at a given time; can be pushed back or run now)
   */
  "send-reminder": {
    entry: true,
    input: typed<{ userId: string; message: string }>(),
    output: typed<{ sentAt: string }>(),
  },
  /*
   * start-trial --(24 hours later)--> send-trial-follow-up
   */
  "start-trial": {
    entry: true,
    input: typed<{ userId: string }>(),
    continueWith: typed<{ typeName: "send-trial-follow-up" }>(),
  },
  "send-trial-follow-up": {
    input: typed<{ userId: string }>(),
    output: typed<{ sentAt: string }>(),
  },
  /*
   * call-rate-limited-api <--+ (reschedule while rate limited)
   *        |                 |
   *        +-----------------+
   *        v
   *   output { data }
   */
  "call-rate-limited-api": {
    entry: true,
    input: typed<{ endpoint: string }>(),
    output: typed<{ data: string }>(),
  },
  /*
   * daily-digest #1 --> creates daily-digest #2, scheduled a day later --> ...
   */
  "daily-digest": {
    entry: true,
    input: typed<{ userId: string }>(),
    output: typed<{ sentAt: string }>(),
  },
});

const subscribedUserIds = new Set(["user-1"]);
const sentEmails: string[] = [];

const rateLimitedResponses = new Set(["/reports"]);
const callApi = async (endpoint: string) => {
  if (rateLimitedResponses.delete(endpoint)) {
    return { status: 429, retryAfterMs: 50 } as const;
  }
  return { status: 200, data: `response from ${endpoint}` } as const;
};

await using stateAdapter = createInProcessStateAdapter({ mode: "async" });
const client = createClient({ stateAdapter, jobTypes });

await using workerRunner = createWorkerRunner({
  client,
  processors: createProcessors({
    client,
    jobTypes,
    processors: {
      "send-reminder": {
        attemptHandler: async ({ job, applyJobOutcome }) => {
          await stateAdapter.withTransaction(async (txCtx) => {
            sentEmails.push(job.input.message);
            return applyJobOutcome({ ...txCtx, output: { sentAt: new Date().toISOString() } });
          });
        },
      },
      // #region continue-with-schedule
      "start-trial": {
        attemptHandler: async ({ job, applyJobOutcome }) => {
          await stateAdapter.withTransaction(async (txCtx) =>
            applyJobOutcome({
              ...txCtx,
              continueWith: {
                typeName: "send-trial-follow-up",
                input: { userId: job.input.userId },
                schedule: { afterMs: 24 * 60 * 60 * 1000 },
              },
            }),
          );
        },
      },
      // #endregion
      "send-trial-follow-up": {
        attemptHandler: async ({ applyJobOutcome }) => {
          await stateAdapter.withTransaction(async (txCtx) =>
            applyJobOutcome({ ...txCtx, output: { sentAt: new Date().toISOString() } }),
          );
        },
      },
      // #region reschedule-from-handler
      "call-rate-limited-api": {
        attemptHandler: async ({ job, applyJobOutcome }) => {
          const response = await callApi(job.input.endpoint);

          if (response.status === 429) {
            await stateAdapter.withTransaction(async (txCtx) =>
              applyJobOutcome({
                ...txCtx,
                reschedule: { afterMs: response.retryAfterMs },
                reason: "rate limited",
              }),
            );
            return;
          }

          await stateAdapter.withTransaction(async (txCtx) =>
            applyJobOutcome({ ...txCtx, output: { data: response.data } }),
          );
        },
      },
      // #endregion
      // #region recurring
      "daily-digest": {
        attemptHandler: async ({ job, applyJobOutcome }) => {
          await stateAdapter.withTransaction(async (txCtx) => {
            sentEmails.push(`digest for ${job.input.userId}`);

            await applyJobOutcome({
              ...txCtx,
              output: { sentAt: new Date().toISOString() },
            });

            if (subscribedUserIds.has(job.input.userId)) {
              await client.createChain({
                ...txCtx,
                typeName: "daily-digest",
                input: { userId: job.input.userId },
                schedule: { afterMs: 24 * 60 * 60 * 1000 },
              });
            }
          });
        },
      },
      // #endregion
    },
  }),
});
await workerRunner.start();

// #region deferred-start
const reminder = await stateAdapter.withTransaction(async (txCtx) =>
  client.createChain({
    ...txCtx,
    typeName: "send-reminder",
    input: { userId: "user-1", message: "Weekly standup" },
    schedule: { at: new Date(Date.now() + 60 * 60 * 1000) },
  }),
);
// #endregion

// #region push-back
const pushedBack = await stateAdapter.withTransaction(async (txCtx) =>
  client.applyJobOutcome({
    ...txCtx,
    job: { id: reminder.id },
    reschedule: { afterMs: 2 * 60 * 60 * 1000 },
    reason: "snoozed by user",
  }),
);
// #endregion
assert.equal(pushedBack.status, "pending");
assert.equal(pushedBack.lastRescheduleReason, "snoozed by user");
assert.ok(pushedBack.scheduledAt.getTime() > Date.now() + 60 * 60 * 1000);

// #region run-now
await stateAdapter.withTransaction(async (txCtx) => {
  const job = await client.getChainTailJob({
    ...txCtx,
    chainId: reminder.id,
    lock: "exclusive",
  });
  if (job?.status === "pending" || job?.status === "blocked") {
    await client.applyJobOutcome({ ...txCtx, job, reschedule: { afterMs: 0 } });
  }
});
// #endregion
await client.awaitChain({ chain: reminder, timeoutMs: 5000 });
assert.deepEqual(sentEmails, ["Weekly standup"]);

const trial = await stateAdapter.withTransaction(async (txCtx) =>
  client.createChain({ ...txCtx, typeName: "start-trial", input: { userId: "user-1" } }),
);
const followUpIsScheduled = async () => {
  const followUp = await client.getChainTailJob({ chainId: trial.id });
  return followUp?.typeName === "send-trial-follow-up" && followUp.status === "pending";
};
while (!(await followUpIsScheduled())) {
  await new Promise((resolve) => setTimeout(resolve, 10));
}
const followUp = await client.getChainTailJob({ chainId: trial.id });
assert.ok(followUp!.scheduledAt.getTime() > Date.now() + 23 * 60 * 60 * 1000);

const apiCall = await stateAdapter.withTransaction(async (txCtx) =>
  client.createChain({
    ...txCtx,
    typeName: "call-rate-limited-api",
    input: { endpoint: "/reports" },
  }),
);
const apiResult = await client.awaitChain({ chain: apiCall, timeoutMs: 5000 });
assert.equal(apiResult.output.data, "response from /reports");

const firstDigest = await stateAdapter.withTransaction(async (txCtx) =>
  client.createChain({ ...txCtx, typeName: "daily-digest", input: { userId: "user-1" } }),
);
await client.awaitChain({ chain: firstDigest, timeoutMs: 5000 });
const pendingDigests = async () =>
  (await client.listChains({ typeName: "daily-digest", status: "pending" })).items;
const [secondDigest] = await pendingDigests();
assert.notEqual(secondDigest.id, firstDigest.id);

await stateAdapter.withTransaction(async (txCtx) => {
  subscribedUserIds.delete("user-1");
  await client.applyJobOutcome({
    ...txCtx,
    job: { id: secondDigest.id },
    reschedule: { afterMs: 0 },
  });
});
await client.awaitChain({ chain: secondDigest, timeoutMs: 5000 });
assert.deepEqual(await pendingDigests(), []);
assert.deepEqual(sentEmails, ["Weekly standup", "digest for user-1", "digest for user-1"]);

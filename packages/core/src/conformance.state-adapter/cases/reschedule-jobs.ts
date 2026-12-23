import assert from "node:assert/strict";

import { raceWithSleep, sleep } from "@queuert/helpers/sleep";
import { dynamicSyncAsync, resource, step } from "@queuert/sync-async";

import type { ConformanceGroup } from "../../conformance/runner.ts";
import type { LockWaitConformanceContext, StateAdapterConformanceContext } from "../types.ts";

const LOCK_BLOCK_OBSERVATION_MS = 100;

export const rescheduleJobsGroup: ConformanceGroup<StateAdapterConformanceContext> = {
  name: "rescheduleJobs",
  cases: [
    {
      name: "postpones a pending job or sets its scheduledAt to now, leaving its chain pending and moving its dueSince along, which a later failure of the chain's tail leaves",
      run: dynamicSyncAsync(function* ({ createStateAdapter }) {
        const stateAdapter = yield* resource(createStateAdapter());

        const futureDate = new Date(Date.now() + 60_000);
        const [createdChain] = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.createJobs({
              txCtx,
              jobs: [
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "trigger-test",
                  input: null,
                  schedule: { at: futureDate },
                  priority: 0,
                },
              ],
            }),
          ),
        );

        assert.ok(Math.abs(createdChain.head.scheduledAt.getTime() - futureDate.getTime()) < 1000);

        const laterDate = new Date(futureDate.getTime() + 60_000);
        const [postponed] = yield* step(
          stateAdapter.rescheduleJobs({
            jobs: [{ jobId: createdChain.head.id, schedule: { at: laterDate } }],
          }),
        );
        assert.equal(postponed!.status, "pending");
        assert.equal(postponed!.chain.status, "pending");
        assert.equal(postponed!.chain.dueSince.getTime(), postponed!.scheduledAt.getTime());
        assert.ok(postponed!.chain.dueSince.getTime() > futureDate.getTime());
        const [postponedChain] = yield* step(
          stateAdapter.getChains({ chainIds: [createdChain.id] }),
        );
        assert.equal(postponedChain!.status, "pending");
        assert.equal(postponedChain!.dueSince.getTime(), postponed!.scheduledAt.getTime());

        const before = Date.now();
        const triggered = yield* step(
          stateAdapter.rescheduleJobs({
            jobs: [{ jobId: createdChain.head.id }],
          }),
        );

        assert.equal(triggered.length, 1);
        assert.equal(triggered[0]!.completedAt, null);
        assert.equal(triggered[0]!.attemptAt, null);
        assert.ok(triggered[0]!.scheduledAt.getTime() >= before - 1000);
        assert.ok(triggered[0]!.scheduledAt.getTime() <= Date.now() + 1000);
        assert.equal(triggered[0]!.chain.dueSince.getTime(), triggered[0]!.scheduledAt.getTime());

        const [continued] = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.continueJobs({
              txCtx,
              jobs: [
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "trigger-test-next",
                  continueFromId: createdChain.head.id,
                  input: null,
                  schedule: { at: futureDate },
                },
              ],
            }),
          ),
        );
        const [triggeredContinuation] = yield* step(
          stateAdapter.rescheduleJobs({ jobs: [{ jobId: continued!.continuation.id }] }),
        );
        assert.ok(triggeredContinuation!.scheduledAt.getTime() < futureDate.getTime());
        assert.equal(
          triggeredContinuation!.chain.dueSince.getTime(),
          triggeredContinuation!.scheduledAt.getTime(),
        );
        const [storedChain] = yield* step(stateAdapter.getChains({ chainIds: [createdChain.id] }));
        assert.equal(storedChain!.dueSince.getTime(), triggeredContinuation!.scheduledAt.getTime());

        const worker = yield* step(
          stateAdapter.startWorker({
            workerId: stateAdapter.config.generateWorkerId(),
            typeNames: ["trigger-test-next"],
            concurrency: 1,
            leaseMs: 60_000,
          }),
        );
        const [attempt] = yield* step(
          stateAdapter.startJobAttempts({
            workerId: worker.id,
            workerToken: worker.token,
            batchLimits: { "trigger-test-next": 1 },
            limit: 1,
          }),
        );
        assert.equal(attempt.id, continued!.continuation.id);
        const [failedContinuation] = yield* step(
          stateAdapter.rescheduleJobs({
            jobs: [
              {
                jobId: attempt.id,
                schedule: { afterMs: 60_000 },
                error: "failed",
                attemptToken: attempt.attemptToken!,
              },
            ],
          }),
        );
        assert.equal(failedContinuation!.consecutiveFailures, 1);
        assert.equal(
          failedContinuation!.chain.dueSince.getTime(),
          triggeredContinuation!.scheduledAt.getTime(),
        );
        const [storedFailedChain] = yield* step(
          stateAdapter.getChains({ chainIds: [createdChain.id] }),
        );
        assert.equal(
          storedFailedChain!.dueSince.getTime(),
          triggeredContinuation!.scheduledAt.getTime(),
        );
      }),
    },
    {
      name: "makes a future-scheduled job acquirable",
      run: dynamicSyncAsync(function* ({ createStateAdapter }) {
        const stateAdapter = yield* resource(createStateAdapter());

        const worker = yield* step(
          stateAdapter.startWorker({
            workerId: stateAdapter.config.generateWorkerId(),
            typeNames: ["trigger-acquire"],
            concurrency: 1,
            leaseMs: 60_000,
          }),
        );
        const futureDate = new Date(Date.now() + 60_000);
        const [createdChain] = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.createJobs({
              txCtx,
              jobs: [
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "trigger-acquire",
                  input: null,
                  schedule: { at: futureDate },
                  priority: 0,
                },
              ],
            }),
          ),
        );

        const [beforeTrigger] = yield* step(
          stateAdapter.startJobAttempts({
            workerId: worker.id,
            workerToken: worker.token,
            batchLimits: { "trigger-acquire": 1 },
            limit: 1,
          }),
        );
        assert.equal(beforeTrigger, undefined);

        yield* step(stateAdapter.rescheduleJobs({ jobs: [{ jobId: createdChain.head.id }] }));

        const [afterTrigger] = yield* step(
          stateAdapter.startJobAttempts({
            workerId: worker.id,
            workerToken: worker.token,
            batchLimits: { "trigger-acquire": 1 },
            limit: 1,
          }),
        );
        assert.notEqual(afterTrigger, undefined);
        assert.equal(afterTrigger.id, createdChain.head.id);
      }),
    },
    {
      name: "preserves other job fields",
      run: dynamicSyncAsync(function* ({ createStateAdapter }) {
        const stateAdapter = yield* resource(createStateAdapter());

        const futureDate = new Date(Date.now() + 60_000);
        const [createdChain] = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.createJobs({
              txCtx,
              jobs: [
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "trigger-fields",
                  input: { key: "value" },
                  schedule: { at: futureDate },
                  priority: 0,
                },
              ],
            }),
          ),
        );

        const triggered = yield* step(
          stateAdapter.rescheduleJobs({
            jobs: [{ jobId: createdChain.head.id }],
          }),
        );

        assert.equal(triggered[0]!.id, createdChain.head.id);
        assert.equal(triggered[0]!.typeName, "trigger-fields");
        assert.deepEqual(triggered[0]!.input, { key: "value" });
        assert.equal(triggered[0]!.chainId, createdChain.head.chainId);
        assert.equal(triggered[0]!.attempt, createdChain.head.attempt);
      }),
    },
    {
      name: "triggers multiple jobs in input order",
      run: dynamicSyncAsync(function* ({ createStateAdapter }) {
        const stateAdapter = yield* resource(createStateAdapter());

        const futureDate = new Date(Date.now() + 60_000);
        const created = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.createJobs({
              txCtx,
              jobs: [
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "trigger-batch",
                  input: { i: 1 },
                  schedule: { at: futureDate },
                  priority: 0,
                },
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "trigger-batch",
                  input: { i: 2 },
                  schedule: { at: futureDate },
                  priority: 0,
                },
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "trigger-batch",
                  input: { i: 3 },
                  schedule: { at: futureDate },
                  priority: 0,
                },
              ],
            }),
          ),
        );
        const ids = created.map((c) => c.head.id);

        const triggered = yield* step(
          stateAdapter.rescheduleJobs({
            jobs: ids.map((jobId) => ({ jobId })),
          }),
        );

        assert.deepEqual(
          triggered.map((j) => j!.id),
          ids,
        );

        const reversed = [...ids].reverse();
        const reversedTriggered = yield* step(
          stateAdapter.rescheduleJobs({
            jobs: reversed.map((jobId) => ({ jobId })),
          }),
        );
        assert.deepEqual(
          reversedTriggered.map((j) => j!.id),
          reversed,
        );
      }),
    },
    {
      name: "returns the rescheduled job at every position of a repeated id",
      run: dynamicSyncAsync(function* ({ createStateAdapter }) {
        const stateAdapter = yield* resource(createStateAdapter());

        const futureDate = new Date(Date.now() + 60_000);
        const [createdChain] = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.createJobs({
              txCtx,
              jobs: [
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "trigger-duplicate",
                  input: null,
                  schedule: { at: futureDate },
                  priority: 0,
                },
              ],
            }),
          ),
        );

        const triggered = yield* step(
          stateAdapter.rescheduleJobs({
            jobs: [{ jobId: createdChain.head.id }, { jobId: createdChain.head.id }],
          }),
        );

        assert.equal(triggered.length, 2);
        assert.equal(triggered[0]!.id, createdChain.head.id);
        assert.equal(triggered[1]!.id, createdChain.head.id);
        assert.equal(triggered[0]!.status, "pending");
        assert.equal(triggered[1]!.status, "pending");
        assert.ok(triggered[0]!.scheduledAt.getTime() < futureDate.getTime());
        assert.equal(triggered[1]!.scheduledAt.getTime(), triggered[0]!.scheduledAt.getTime());
      }),
    },
    {
      name: "returns empty array for empty jobIds",
      run: dynamicSyncAsync(function* ({ createStateAdapter }) {
        const stateAdapter = yield* resource(createStateAdapter());

        const triggered = yield* step(stateAdapter.rescheduleJobs({ jobs: [] }));
        assert.deepEqual(triggered, []);
      }),
    },
    {
      name: "skips missing ids",
      run: dynamicSyncAsync(function* ({ createStateAdapter }) {
        const stateAdapter = yield* resource(createStateAdapter());

        const futureDate = new Date(Date.now() + 60_000);
        const [createdChain] = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.createJobs({
              txCtx,
              jobs: [
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "trigger-missing",
                  input: null,
                  schedule: { at: futureDate },
                  priority: 0,
                },
              ],
            }),
          ),
        );

        const missingId = crypto.randomUUID();
        const triggered = yield* step(
          stateAdapter.rescheduleJobs({
            jobs: [{ jobId: createdChain.head.id }, { jobId: missingId }],
          }),
        );

        assert.equal(triggered[0]!.id, createdChain.head.id);
        assert.equal(triggered[1], undefined);
      }),
    },
    {
      name: "skips completed ids",
      run: dynamicSyncAsync(function* ({ createStateAdapter }) {
        const stateAdapter = yield* resource(createStateAdapter());

        const futureDate = new Date(Date.now() + 60_000);
        const created = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.createJobs({
              txCtx,
              jobs: [
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "trigger-not-pending",
                  input: null,
                  schedule: { at: futureDate },
                  priority: 0,
                },
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "trigger-not-pending",
                  input: null,
                  schedule: { at: futureDate },
                  priority: 0,
                },
              ],
            }),
          ),
        );
        const [pending, toComplete] = created.map((c) => c.head);

        yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.completeJobs({
              txCtx,
              jobs: [{ jobId: toComplete.id, output: null }],
            }),
          ),
        );

        const triggered = yield* step(
          stateAdapter.rescheduleJobs({
            jobs: [{ jobId: pending.id }, { jobId: toComplete.id }],
          }),
        );

        assert.equal(triggered[0]!.id, pending.id);
        assert.equal(triggered[1], undefined);
      }),
    },
    {
      name: "clears a running attempt and records the error, leaving its chain's dueSince while another chain rescheduled in the same call moves",
      run: dynamicSyncAsync(function* ({ createStateAdapter }) {
        const stateAdapter = yield* resource(createStateAdapter());

        const worker = yield* step(
          stateAdapter.startWorker({
            workerId: stateAdapter.config.generateWorkerId(),
            typeNames: ["resched-fail-test"],
            concurrency: 1,
            leaseMs: 60_000,
          }),
        );
        const [createdChain, otherChain] = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.createJobs({
              txCtx,
              jobs: [
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "resched-fail-test",
                  input: null,
                  priority: 0,
                },
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "resched-fail-other",
                  input: null,
                  priority: 0,
                },
              ],
            }),
          ),
        );

        const [claimed] = yield* step(
          stateAdapter.startJobAttempts({
            workerId: worker.id,
            workerToken: worker.token,
            batchLimits: { "resched-fail-test": 1 },
            limit: 1,
          }),
        );

        const before = Date.now();
        const [failed, moved] = yield* step(
          stateAdapter.rescheduleJobs({
            jobs: [
              {
                jobId: createdChain.head.id,
                schedule: { afterMs: 5000 },
                error: "transient failure",
                attemptToken: claimed.attemptToken!,
              },
              { jobId: otherChain.head.id, schedule: { afterMs: 5000 } },
            ],
          }),
        );

        assert.equal(failed!.status, "pending");
        assert.equal(failed!.completedAt, null);
        assert.equal(failed!.attemptAt, null);
        assert.equal(failed!.attemptBy, null);
        assert.equal(failed!.attemptToken, null);
        assert.equal(failed!.lastAttemptError, "transient failure");
        assert.equal(failed!.lastRescheduleReason, null);
        assert.equal(failed!.consecutiveFailures, 1);
        assert.ok(failed!.lastAttemptAt instanceof Date);
        assert.ok(failed!.scheduledAt.getTime() >= before + 4000);
        assert.equal(failed!.chain.dueSince.getTime(), createdChain.dueSince.getTime());
        assert.equal(moved!.chain.dueSince.getTime(), moved!.scheduledAt.getTime());
        const [storedFailed, storedMoved] = yield* step(
          stateAdapter.getChains({ chainIds: [createdChain.id, otherChain.id] }),
        );
        assert.equal(storedFailed!.dueSince.getTime(), createdChain.dueSince.getTime());
        assert.equal(storedMoved!.dueSince.getTime(), moved!.scheduledAt.getTime());
      }),
    },
    {
      name: "clears a running attempt without recording an error",
      run: dynamicSyncAsync(function* ({ createStateAdapter }) {
        const stateAdapter = yield* resource(createStateAdapter());

        const worker = yield* step(
          stateAdapter.startWorker({
            workerId: stateAdapter.config.generateWorkerId(),
            typeNames: ["resched-running-test"],
            concurrency: 1,
            leaseMs: 60_000,
          }),
        );
        const [createdChain] = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.createJobs({
              txCtx,
              jobs: [
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "resched-running-test",
                  input: null,
                  priority: 0,
                },
              ],
            }),
          ),
        );

        yield* step(
          stateAdapter.startJobAttempts({
            workerId: worker.id,
            workerToken: worker.token,
            batchLimits: { "resched-running-test": 1 },
            limit: 1,
          }),
        );

        const before = Date.now();
        const [rescheduled] = yield* step(
          stateAdapter.rescheduleJobs({
            jobs: [{ jobId: createdChain.head.id, schedule: { afterMs: 5000 } }],
          }),
        );

        assert.equal(rescheduled!.completedAt, null);
        assert.equal(rescheduled!.attemptAt, null);
        assert.equal(rescheduled!.attemptBy, null);
        assert.equal(rescheduled!.attemptToken, null);
        assert.equal(rescheduled!.lastAttemptError, null);
        assert.equal(rescheduled!.lastRescheduleReason, null);
        assert.equal(rescheduled!.consecutiveFailures, 0);
        assert.ok(rescheduled!.lastAttemptAt instanceof Date);
        assert.ok(rescheduled!.scheduledAt.getTime() >= before + 4000);
      }),
    },
    {
      name: "counts failures in a row, resets the count on any other reschedule and keeps the attempt error on a client reschedule",
      run: dynamicSyncAsync(function* ({ createStateAdapter }) {
        const stateAdapter = yield* resource(createStateAdapter());

        const worker = yield* step(
          stateAdapter.startWorker({
            workerId: stateAdapter.config.generateWorkerId(),
            typeNames: ["resched-count-test"],
            concurrency: 1,
            leaseMs: 60_000,
          }),
        );
        const [createdChain] = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.createJobs({
              txCtx,
              jobs: [
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "resched-count-test",
                  input: null,
                  priority: 0,
                },
              ],
            }),
          ),
        );
        const jobId = createdChain.head.id;

        const [firstAttempt] = yield* step(
          stateAdapter.startJobAttempts({
            workerId: worker.id,
            workerToken: worker.token,
            batchLimits: { "resched-count-test": 1 },
            limit: 1,
          }),
        );
        yield* step(
          stateAdapter.rescheduleJobs({
            jobs: [{ jobId, error: "first", attemptToken: firstAttempt.attemptToken! }],
          }),
        );
        const [secondAttempt] = yield* step(
          stateAdapter.startJobAttempts({
            workerId: worker.id,
            workerToken: worker.token,
            batchLimits: { "resched-count-test": 1 },
            limit: 1,
          }),
        );
        assert.equal(secondAttempt.consecutiveFailures, 1);
        const [failedTwice] = yield* step(
          stateAdapter.rescheduleJobs({
            jobs: [{ jobId, error: "second", attemptToken: secondAttempt.attemptToken! }],
          }),
        );
        assert.equal(failedTwice!.consecutiveFailures, 2);
        assert.equal(failedTwice!.lastAttemptError, "second");
        assert.equal(failedTwice!.lastRescheduleReason, null);
        assert.equal(failedTwice!.chain.dueSince.getTime(), createdChain.dueSince.getTime());

        const [thirdAttempt] = yield* step(
          stateAdapter.startJobAttempts({
            workerId: worker.id,
            workerToken: worker.token,
            batchLimits: { "resched-count-test": 1 },
            limit: 1,
          }),
        );
        const [requested] = yield* step(
          stateAdapter.rescheduleJobs({
            jobs: [{ jobId, reason: "waiting", attemptToken: thirdAttempt.attemptToken! }],
          }),
        );
        assert.equal(requested!.consecutiveFailures, 0);
        assert.equal(requested!.lastAttemptError, null);
        assert.equal(requested!.lastRescheduleReason, "waiting");
        assert.equal(requested!.chain.dueSince.getTime(), requested!.scheduledAt.getTime());
        const handlerAttemptAt = requested!.lastAttemptAt;
        assert.ok(handlerAttemptAt instanceof Date);

        const [fourthAttempt] = yield* step(
          stateAdapter.startJobAttempts({
            workerId: worker.id,
            workerToken: worker.token,
            batchLimits: { "resched-count-test": 1 },
            limit: 1,
          }),
        );
        const [failedAgain] = yield* step(
          stateAdapter.rescheduleJobs({
            jobs: [{ jobId, error: "third", attemptToken: fourthAttempt.attemptToken! }],
          }),
        );
        assert.equal(failedAgain!.consecutiveFailures, 1);
        assert.equal(failedAgain!.chain.dueSince.getTime(), requested!.scheduledAt.getTime());

        const [clientWithReason] = yield* step(
          stateAdapter.rescheduleJobs({ jobs: [{ jobId, reason: "manual" }] }),
        );
        assert.equal(clientWithReason!.status, "pending");
        assert.equal(clientWithReason!.consecutiveFailures, 0);
        assert.equal(clientWithReason!.lastAttemptError, "third");
        assert.equal(clientWithReason!.lastRescheduleReason, "manual");
        assert.equal(
          clientWithReason!.lastAttemptAt?.getTime(),
          failedAgain!.lastAttemptAt?.getTime(),
        );

        const [clientWithoutReason] = yield* step(
          stateAdapter.rescheduleJobs({ jobs: [{ jobId }] }),
        );
        assert.equal(clientWithoutReason!.consecutiveFailures, 0);
        assert.equal(clientWithoutReason!.lastAttemptError, "third");
        assert.equal(clientWithoutReason!.lastRescheduleReason, null);
        assert.equal(
          clientWithoutReason!.chain.dueSince.getTime(),
          clientWithoutReason!.scheduledAt.getTime(),
        );
      }),
    },
    {
      name: "leaves attempt bookkeeping untouched when there is no attempt to clear, and moves the chain's dueSince despite an error",
      run: dynamicSyncAsync(function* ({ createStateAdapter }) {
        const stateAdapter = yield* resource(createStateAdapter());

        const [createdChain] = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.createJobs({
              txCtx,
              jobs: [
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "resched-no-attempt",
                  input: null,
                  priority: 0,
                },
              ],
            }),
          ),
        );

        const [rescheduled] = yield* step(
          stateAdapter.rescheduleJobs({
            jobs: [
              {
                jobId: createdChain.head.id,
                schedule: { afterMs: 5000 },
                error: "should-not-apply",
              },
            ],
          }),
        );

        assert.equal(rescheduled!.lastAttemptError, null);
        assert.equal(rescheduled!.lastRescheduleReason, null);
        assert.equal(rescheduled!.consecutiveFailures, 0);
        assert.equal(rescheduled!.lastAttemptAt, null);
        assert.ok(rescheduled!.scheduledAt.getTime() > Date.now() + 4000);
        assert.equal(rescheduled!.chain.dueSince.getTime(), rescheduled!.scheduledAt.getTime());
        const [storedChain] = yield* step(stateAdapter.getChains({ chainIds: [createdChain.id] }));
        assert.equal(storedChain!.dueSince.getTime(), rescheduled!.scheduledAt.getTime());
      }),
    },
    {
      name: "reschedules to a future absolute date with schedule.at",
      run: dynamicSyncAsync(function* ({ createStateAdapter }) {
        const stateAdapter = yield* resource(createStateAdapter());

        const [createdChain] = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.createJobs({
              txCtx,
              jobs: [
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "resched-at",
                  input: null,
                  priority: 0,
                },
              ],
            }),
          ),
        );

        const futureDate = new Date(Date.now() + 60_000);
        const rescheduled = yield* step(
          stateAdapter.rescheduleJobs({
            jobs: [{ jobId: createdChain.head.id, schedule: { at: futureDate } }],
          }),
        );

        assert.equal(rescheduled.length, 1);
        assert.equal(rescheduled[0]!.completedAt, null);
        assert.equal(rescheduled[0]!.attemptAt, null);
        assert.ok(Math.abs(rescheduled[0]!.scheduledAt.getTime() - futureDate.getTime()) < 1000);
      }),
    },
    {
      name: "reschedules into the future with schedule.afterMs",
      run: dynamicSyncAsync(function* ({ createStateAdapter }) {
        const stateAdapter = yield* resource(createStateAdapter());

        const [createdChain] = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.createJobs({
              txCtx,
              jobs: [
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "resched-after",
                  input: null,
                  priority: 0,
                },
              ],
            }),
          ),
        );

        const before = Date.now();
        const rescheduled = yield* step(
          stateAdapter.rescheduleJobs({
            jobs: [{ jobId: createdChain.head.id, schedule: { afterMs: 60_000 } }],
          }),
        );

        assert.ok(rescheduled[0]!.scheduledAt.getTime() >= before + 59_000);
      }),
    },
    {
      name: "reschedules with a schedule.afterMs of 30 days",
      run: dynamicSyncAsync(function* ({ createStateAdapter }) {
        const stateAdapter = yield* resource(createStateAdapter());

        const thirtyDaysMs = 30 * 24 * 60 * 60 * 1000;
        const [createdChain] = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.createJobs({
              txCtx,
              jobs: [
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "resched-far",
                  input: null,
                  priority: 0,
                },
              ],
            }),
          ),
        );

        const before = Date.now();
        const rescheduled = yield* step(
          stateAdapter.rescheduleJobs({
            jobs: [{ jobId: createdChain.head.id, schedule: { afterMs: thirtyDaysMs } }],
          }),
        );

        const diff = rescheduled[0]!.scheduledAt.getTime() - before;
        assert.ok(diff >= thirtyDaysMs - 1000);
        assert.ok(diff < thirtyDaysMs + 1000);
      }),
    },
    {
      name: "reschedules with a fractional schedule.afterMs",
      run: dynamicSyncAsync(function* ({ createStateAdapter }) {
        const stateAdapter = yield* resource(createStateAdapter());

        const fractionalMs = 60_000.5;
        const [createdChain] = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.createJobs({
              txCtx,
              jobs: [
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "resched-fractional",
                  input: null,
                  priority: 0,
                },
              ],
            }),
          ),
        );

        const before = Date.now();
        const rescheduled = yield* step(
          stateAdapter.rescheduleJobs({
            jobs: [{ jobId: createdChain.head.id, schedule: { afterMs: fractionalMs } }],
          }),
        );

        const diff = rescheduled[0]!.scheduledAt.getTime() - before;
        assert.ok(diff >= fractionalMs - 1000);
        assert.ok(diff < fractionalMs + 1000);
      }),
    },
    {
      name: "clamps a past schedule.at to now",
      run: dynamicSyncAsync(function* ({ createStateAdapter }) {
        const stateAdapter = yield* resource(createStateAdapter());

        const [createdChain] = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.createJobs({
              txCtx,
              jobs: [
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "resched-past",
                  input: null,
                  schedule: { at: new Date(Date.now() + 60_000) },
                  priority: 0,
                },
              ],
            }),
          ),
        );

        const past = new Date(Date.now() - 60 * 60 * 1000);
        const before = Date.now();
        const rescheduled = yield* step(
          stateAdapter.rescheduleJobs({
            jobs: [{ jobId: createdChain.head.id, schedule: { at: past } }],
          }),
        );

        assert.ok(rescheduled[0]!.scheduledAt.getTime() >= before - 1000);
        assert.ok(rescheduled[0]!.scheduledAt.getTime() <= Date.now() + 1000);
      }),
    },
    {
      name: "reschedules a blocked job to a later time or to now, keeping it blocked and unclaimable and moving its chain's dueSince",
      run: dynamicSyncAsync(function* ({ createStateAdapter }) {
        const stateAdapter = yield* resource(createStateAdapter());

        const [blockerChain, laterChain, nowChain] = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.createJobs({
              txCtx,
              jobs: [
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "resched-blocker",
                  input: null,
                  priority: 0,
                },
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "resched-blocked",
                  input: null,
                  priority: 0,
                },
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "resched-blocked",
                  input: null,
                  priority: 0,
                },
              ],
            }),
          ),
        );

        yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.addJobsBlockers({
              txCtx,
              jobBlockers: [
                { jobId: laterChain.id, blockedByChainIds: [blockerChain.id] },
                { jobId: nowChain.id, blockedByChainIds: [blockerChain.id] },
              ],
            }),
          ),
        );

        const blockedJobs = yield* step(
          stateAdapter.getJobs({ jobIds: [laterChain.id, nowChain.id] }),
        );
        assert.deepEqual(
          blockedJobs.map((job) => [job!.status, job!.chain.status]),
          [
            ["blocked", "running"],
            ["blocked", "running"],
          ],
        );

        const futureDate = new Date(Date.now() + 120_000);
        const rescheduled = yield* step(
          stateAdapter.rescheduleJobs({
            jobs: [
              { jobId: laterChain.id, schedule: { at: futureDate }, reason: "later" },
              { jobId: nowChain.id, schedule: { afterMs: 0 } },
            ],
          }),
        );

        assert.equal(rescheduled.length, 2);
        assert.equal(rescheduled[0]!.status, "blocked");
        assert.equal(rescheduled[0]!.chain.status, "running");
        assert.equal(rescheduled[0]!.lastAttemptError, null);
        assert.equal(rescheduled[0]!.lastRescheduleReason, "later");
        assert.equal(rescheduled[0]!.consecutiveFailures, 0);
        assert.equal(rescheduled[0]!.lastAttemptAt, null);
        assert.equal(rescheduled[0]!.attempt, 0);
        assert.ok(Math.abs(rescheduled[0]!.scheduledAt.getTime() - futureDate.getTime()) < 1000);
        assert.equal(
          rescheduled[0]!.chain.dueSince.getTime(),
          rescheduled[0]!.scheduledAt.getTime(),
        );
        assert.equal(rescheduled[1]!.status, "blocked");
        assert.equal(rescheduled[1]!.chain.status, "running");

        const [storedChain] = yield* step(stateAdapter.getChains({ chainIds: [laterChain.id] }));
        assert.equal(storedChain!.status, "running");
        assert.equal(storedChain!.head.status, "blocked");
        assert.equal(storedChain!.dueSince.getTime(), rescheduled[0]!.scheduledAt.getTime());

        const worker = yield* step(
          stateAdapter.startWorker({
            workerId: stateAdapter.config.generateWorkerId(),
            typeNames: ["resched-blocked"],
            concurrency: 2,
            leaseMs: 60_000,
          }),
        );
        const claimed = yield* step(
          stateAdapter.startJobAttempts({
            batchLimits: { "resched-blocked": 2 },
            workerId: worker.id,
            workerToken: worker.token,
            limit: 2,
          }),
        );
        assert.deepEqual(claimed, []);
        assert.equal(
          yield* step(stateAdapter.getStartAttemptDelayMs({ typeNames: ["resched-blocked"] })),
          null,
        );
      }),
    },
    {
      name: "omitted schedule reschedules to now",
      run: dynamicSyncAsync(function* ({ createStateAdapter }) {
        const stateAdapter = yield* resource(createStateAdapter());

        const [createdChain] = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.createJobs({
              txCtx,
              jobs: [
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "resched-now",
                  input: null,
                  schedule: { at: new Date(Date.now() + 60_000) },
                  priority: 0,
                },
              ],
            }),
          ),
        );

        const before = Date.now();
        const rescheduled = yield* step(
          stateAdapter.rescheduleJobs({
            jobs: [{ jobId: createdChain.head.id }],
          }),
        );

        assert.ok(rescheduled[0]!.scheduledAt.getTime() >= before - 1000);
        assert.ok(rescheduled[0]!.scheduledAt.getTime() <= Date.now() + 1000);
      }),
    },
    {
      name: "reports an undefined result for a token no attempt holds",
      run: dynamicSyncAsync(function* ({ createStateAdapter }) {
        const stateAdapter = yield* resource(createStateAdapter());

        const worker = yield* step(
          stateAdapter.startWorker({
            workerId: stateAdapter.config.generateWorkerId(),
            typeNames: ["resched-token-unknown"],
            concurrency: 1,
            leaseMs: 60_000,
          }),
        );
        const [createdChain] = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.createJobs({
              txCtx,
              jobs: [
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "resched-token-unknown",
                  input: null,
                  priority: 0,
                },
              ],
            }),
          ),
        );
        const [job] = yield* step(
          stateAdapter.startJobAttempts({
            workerId: worker.id,
            workerToken: worker.token,
            batchLimits: { "resched-token-unknown": 1 },
            limit: 1,
          }),
        );
        const [before] = yield* step(stateAdapter.getJobs({ jobIds: [createdChain.head.id] }));

        const [rescheduled] = yield* step(
          stateAdapter.rescheduleJobs({
            jobs: [
              {
                jobId: job.id,
                error: "boom",
                attemptToken: crypto.randomUUID(),
              },
            ],
          }),
        );

        assert.equal(rescheduled, undefined);
        const [after] = yield* step(stateAdapter.getJobs({ jobIds: [createdChain.head.id] }));
        assert.deepEqual(after, before);
      }),
    },
    {
      name: "reports an undefined result for the token of an attempt the same worker has since replaced",
      run: dynamicSyncAsync(function* ({ createStateAdapter }) {
        const stateAdapter = yield* resource(createStateAdapter());

        const worker = yield* step(
          stateAdapter.startWorker({
            workerId: stateAdapter.config.generateWorkerId(),
            typeNames: ["resched-token-replaced"],
            concurrency: 1,
            leaseMs: 60_000,
          }),
        );
        const [createdChain] = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.createJobs({
              txCtx,
              jobs: [
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "resched-token-replaced",
                  input: null,
                  priority: 0,
                },
              ],
            }),
          ),
        );
        const [job] = yield* step(
          stateAdapter.startJobAttempts({
            workerId: worker.id,
            workerToken: worker.token,
            batchLimits: { "resched-token-replaced": 1 },
            limit: 1,
          }),
        );
        yield* step(stateAdapter.rescheduleJobs({ jobs: [{ jobId: job.id }] }));
        yield* step(
          stateAdapter.startJobAttempts({
            workerId: worker.id,
            workerToken: worker.token,
            batchLimits: { "resched-token-replaced": 1 },
            limit: 1,
          }),
        );
        const [before] = yield* step(stateAdapter.getJobs({ jobIds: [createdChain.head.id] }));

        const [rescheduled] = yield* step(
          stateAdapter.rescheduleJobs({
            jobs: [
              {
                jobId: job.id,
                error: "boom",
                attemptToken: job.attemptToken!,
              },
            ],
          }),
        );

        assert.equal(rescheduled, undefined);
        const [after] = yield* step(stateAdapter.getJobs({ jobIds: [createdChain.head.id] }));
        assert.deepEqual(after, before);
      }),
    },
    {
      name: "reports an undefined result for the token of an attempt whose chain was deleted and recreated under the same id",
      run: dynamicSyncAsync(function* ({ createStateAdapter }) {
        const stateAdapter = yield* resource(createStateAdapter());

        const worker = yield* step(
          stateAdapter.startWorker({
            workerId: stateAdapter.config.generateWorkerId(),
            typeNames: ["resched-token-recreated"],
            concurrency: 2,
            leaseMs: 60_000,
          }),
        );
        const chainId = stateAdapter.config.generateJobId();
        yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.createJobs({
              txCtx,
              jobs: [
                { id: chainId, typeName: "resched-token-recreated", input: null, priority: 0 },
              ],
            }),
          ),
        );
        const [job] = yield* step(
          stateAdapter.startJobAttempts({
            workerId: worker.id,
            workerToken: worker.token,
            batchLimits: { "resched-token-recreated": 1 },
            limit: 1,
          }),
        );
        yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.deleteChains({ txCtx, chainIds: [chainId] }),
          ),
        );
        yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.createJobs({
              txCtx,
              jobs: [
                { id: chainId, typeName: "resched-token-recreated", input: null, priority: 0 },
              ],
            }),
          ),
        );
        const [recreated] = yield* step(
          stateAdapter.startJobAttempts({
            workerId: worker.id,
            workerToken: worker.token,
            batchLimits: { "resched-token-recreated": 1 },
            limit: 1,
          }),
        );
        assert.equal(recreated.id, job.id);
        assert.equal(recreated.attempt, job.attempt);
        assert.equal(recreated.attemptBy, job.attemptBy);

        const [rescheduled] = yield* step(
          stateAdapter.rescheduleJobs({
            jobs: [
              {
                jobId: chainId,
                error: "boom",
                attemptToken: job.attemptToken!,
              },
            ],
          }),
        );

        assert.equal(rescheduled, undefined);
        const [stored] = yield* step(stateAdapter.getJobs({ jobIds: [chainId] }));
        assert.equal(stored!.status, "running");
        assert.equal(stored!.attemptToken, recreated.attemptToken);
      }),
    },
    {
      name: "setChainPriorities sets the priority on every job of each chain and returns the chains",
      run: dynamicSyncAsync(function* ({ createStateAdapter }) {
        const stateAdapter = yield* resource(createStateAdapter());

        const [continuedChain, singleChain] = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.createJobs({
              txCtx,
              jobs: [
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "set-priority",
                  input: null,
                  priority: 2,
                },
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "set-priority",
                  input: null,
                  priority: 0,
                },
              ],
            }),
          ),
        );
        const [continued] = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.continueJobs({
              txCtx,
              jobs: [
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "set-priority",
                  continueFromId: continuedChain.id,
                  input: null,
                },
              ],
            }),
          ),
        );

        const results = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.setChainPriorities({
              txCtx,
              chains: [
                { chainId: continuedChain.id, priority: -4 },
                { chainId: singleChain.id, priority: 5 },
              ],
            }),
          ),
        );
        const stored = yield* step(
          stateAdapter.getJobs({
            jobIds: [continuedChain.id, continued!.continuation.id, singleChain.id],
          }),
        );

        assert.deepEqual(
          results.map((chain) => chain!.id),
          [continuedChain.id, singleChain.id],
        );
        assert.equal(results[0]!.head.priority, -4);
        assert.equal(results[0]!.tail!.priority, -4);
        assert.equal(results[1]!.head.priority, 5);
        assert.deepEqual(
          stored.map((job) => job!.priority),
          [-4, -4, 5],
        );
      }),
    },
    {
      name: "setChainPriorities returns undefined for an id that names no chain head",
      run: dynamicSyncAsync(function* ({ createStateAdapter }) {
        const stateAdapter = yield* resource(createStateAdapter());

        const [chain] = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.createJobs({
              txCtx,
              jobs: [
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "set-priority",
                  input: null,
                  priority: 0,
                },
              ],
            }),
          ),
        );
        const [continued] = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.continueJobs({
              txCtx,
              jobs: [
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "set-priority",
                  continueFromId: chain.id,
                  input: null,
                },
              ],
            }),
          ),
        );

        const results = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.setChainPriorities({
              txCtx,
              chains: [
                { chainId: stateAdapter.config.generateJobId(), priority: 3 },
                { chainId: continued!.continuation.id, priority: 3 },
                { chainId: chain.id, priority: 3 },
              ],
            }),
          ),
        );
        const stored = yield* step(
          stateAdapter.getJobs({ jobIds: [chain.id, continued!.continuation.id] }),
        );

        assert.equal(results[0], undefined);
        assert.equal(results[1], undefined);
        assert.equal(results[2]!.id, chain.id);
        assert.deepEqual(
          stored.map((job) => job!.priority),
          [3, 3],
        );
      }),
    },
    {
      name: "reschedules without a txCtx, committing on its own",
      run: dynamicSyncAsync(function* ({ createStateAdapter }) {
        const stateAdapter = yield* resource(createStateAdapter());

        const worker = yield* step(
          stateAdapter.startWorker({
            workerId: stateAdapter.config.generateWorkerId(),
            typeNames: ["resched-autocommit"],
            concurrency: 1,
            leaseMs: 60_000,
          }),
        );
        const [createdChain] = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.createJobs({
              txCtx,
              jobs: [
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "resched-autocommit",
                  input: null,
                  priority: 0,
                },
              ],
            }),
          ),
        );
        const [acquired] = yield* step(
          stateAdapter.startJobAttempts({
            workerId: worker.id,
            workerToken: worker.token,
            batchLimits: { "resched-autocommit": 1 },
            limit: 1,
          }),
        );

        const [rescheduled] = yield* step(
          stateAdapter.rescheduleJobs({
            jobs: [
              {
                jobId: createdChain.head.id,
                schedule: { afterMs: 60_000 },
                error: "boom",
                attemptToken: acquired.attemptToken!,
              },
            ],
          }),
        );
        assert.equal(rescheduled!.status, "pending");

        const [stored] = yield* step(stateAdapter.getJobs({ jobIds: [createdChain.head.id] }));
        assert.equal(stored!.status, "pending");
        assert.equal(stored!.lastAttemptError, "boom");
        assert.equal(stored!.lastRescheduleReason, null);
        assert.equal(stored!.consecutiveFailures, 1);
        assert.equal(stored!.attemptBy, null);
        assert.equal(stored!.attemptToken, null);
      }),
    },
  ],
};

export const rescheduleJobsLockWaitGroup: ConformanceGroup<LockWaitConformanceContext> = {
  name: "rescheduleJobs",
  cases: [
    {
      name: "setChainPriorities holds no later head while it waits on an earlier one",
      run: async ({ createHolderStateAdapter, createWaiterStateAdapter }) => {
        await using holder = await createHolderStateAdapter();
        await using waiter = await createWaiterStateAdapter();
        const [lowerChainId, upperChainId] = [
          holder.config.generateJobId(),
          holder.config.generateJobId(),
        ].toSorted((a, b) => (a < b ? -1 : 1));
        for (const id of [upperChainId, lowerChainId]) {
          await holder.withTransaction(async (txCtx) =>
            holder.createJobs({
              txCtx,
              jobs: [{ id, typeName: "priority-lock-order", input: null, priority: 0 }],
            }),
          );
        }

        const { promise: locked, resolve: signalLocked } = Promise.withResolvers<void>();
        const { promise: lockGate, resolve: releaseLock } = Promise.withResolvers<void>();
        const lockTx = holder.withTransaction(async (txCtx) => {
          await holder.getChains({ txCtx, chainIds: [lowerChainId], lock: "exclusive" });
          signalLocked();
          await lockGate;
        });
        await locked;

        let prioritySettled = false;
        const priorityTx = Promise.resolve(
          waiter.withTransaction(async (txCtx) =>
            waiter.setChainPriorities({
              txCtx,
              chains: [
                { chainId: upperChainId, priority: 3 },
                { chainId: lowerChainId, priority: 3 },
              ],
            }),
          ),
        ).finally(() => {
          prioritySettled = true;
        });
        await sleep(LOCK_BLOCK_OBSERVATION_MS);
        assert.equal(prioritySettled, false);

        const upperLockTx = Promise.resolve(
          holder.withTransaction(async (txCtx) =>
            holder.getChains({ txCtx, chainIds: [upperChainId], lock: "exclusive" }),
          ),
        );
        const upperLocked = await raceWithSleep(
          upperLockTx.then(() => "locked"),
          5 * LOCK_BLOCK_OBSERVATION_MS,
        );

        releaseLock();
        const [, chains] = await Promise.all([lockTx, priorityTx, upperLockTx]);
        assert.equal(upperLocked, "locked");
        assert.deepEqual(
          chains.map((chain) => [chain?.id, chain?.head.priority]),
          [
            [upperChainId, 3],
            [lowerChainId, 3],
          ],
        );
      },
    },
  ],
};

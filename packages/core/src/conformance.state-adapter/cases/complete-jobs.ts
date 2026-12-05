import assert from "node:assert/strict";

import { assertRejects } from "@queuert/helpers/assert-rejects";
import { sleep } from "@queuert/helpers/sleep";
import { dynamicSyncAsync, syncAsync, resource, step } from "@queuert/sync-async";

import { runInModeOf } from "../../conformance/adapters.ts";
import type { ConformanceGroup } from "../../conformance/runner.ts";
import type { StateAdapterConformanceContext } from "../types.ts";

const LOCK_BLOCK_OBSERVATION_MS = 100;

export const completeJobsGroup: ConformanceGroup<StateAdapterConformanceContext> = {
  name: "completeJobs",
  cases: [
    {
      name: "completes a job with output",
      run: dynamicSyncAsync(function* ({ createStateAdapter }) {
        const stateAdapter = yield* resource(createStateAdapter());

        const worker = yield* step(
          stateAdapter.startWorker({
            workerId: stateAdapter.config.generateWorkerId(),
            typeNames: ["complete-test"],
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
                  typeName: "complete-test",
                  input: { value: 1 },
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
            batchLimits: { "complete-test": 1 },
            limit: 1,
          }),
        );

        const [completed] = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.completeJobs({
              txCtx,
              jobs: [
                {
                  jobId: createdChain.head.id,
                  output: { result: 42 },
                  attemptToken: claimed.attemptToken!,
                  workerId: claimed.attemptBy!,
                },
              ],
            }),
          ),
        );

        assert.deepEqual(completed!.output, { result: 42 });
        assert.equal(completed!.continuedToId, null);
        assert.ok(completed!.completedAt instanceof Date);
        assert.equal(completed!.completedBy, worker.id);
        assert.equal(completed!.attemptBy, null);
        assert.equal(completed!.attemptToken, null);
        assert.equal(completed!.attemptAt, null);
      }),
    },
    {
      name: "completes multiple jobs in one call, returning results in input order",
      run: dynamicSyncAsync(function* ({ createStateAdapter }) {
        const stateAdapter = yield* resource(createStateAdapter());

        const createdChains = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.createJobs({
              txCtx,
              jobs: [
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "batch-test",
                  input: { n: 1 },
                  priority: 0,
                },
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "batch-test",
                  input: { n: 2 },
                  priority: 0,
                },
              ],
            }),
          ),
        );
        const [firstChain, secondChain] = createdChains;

        const completed = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.completeJobs({
              txCtx,
              jobs: [
                { jobId: secondChain.head.id, output: { done: 2 } },
                { jobId: firstChain.head.id, output: { done: 1 } },
              ],
            }),
          ),
        );

        assert.deepEqual(
          completed.map((c) => c!.id),
          [secondChain.head.id, firstChain.head.id],
        );
        assert.deepEqual(completed[0]!.output, { done: 2 });
        assert.deepEqual(completed[1]!.output, { done: 1 });
      }),
    },
    {
      name: "reports an undefined result for a missing or already-completed job",
      run: dynamicSyncAsync(function* ({ createStateAdapter }) {
        const stateAdapter = yield* resource(createStateAdapter());

        const [createdChain] = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.createJobs({
              txCtx,
              jobs: [
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "batch-fail-test",
                  input: null,
                  priority: 0,
                },
              ],
            }),
          ),
        );

        const [completedChain] = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.createJobs({
              txCtx,
              jobs: [
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "batch-fail-test",
                  input: null,
                  priority: 0,
                },
              ],
            }),
          ),
        );
        yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.completeJobs({
              txCtx,
              jobs: [{ jobId: completedChain.head.id, output: { first: true } }],
            }),
          ),
        );

        const missingJobId =
          createdChain.head.id.slice(0, -1) + (createdChain.head.id.endsWith("0") ? "1" : "0");

        yield* step(
          assertRejects(
            () =>
              stateAdapter.withTransaction((txCtx) =>
                runInModeOf(
                  stateAdapter,
                  syncAsync(function* () {
                    const results = yield* step(
                      stateAdapter.completeJobs({
                        txCtx,
                        jobs: [
                          { jobId: createdChain.head.id, output: { ok: true } },
                          { jobId: missingJobId, output: { ok: true } },
                          {
                            jobId: completedChain.head.id,
                            output: { second: true },
                          },
                        ],
                      }),
                    );
                    assert.equal(results.length, 3);
                    assert.ok(results[0]?.completedAt instanceof Date);
                    assert.equal(results[1], undefined);
                    assert.equal(results[2], undefined);
                    throw new Error("caller aborts");
                  }),
                ),
              ),
            /caller aborts/,
          ),
        );

        const [after, alreadyCompleted] = yield* step(
          stateAdapter.getJobs({
            jobIds: [createdChain.head.id, completedChain.head.id],
          }),
        );
        assert.equal(after!.completedAt, null);
        assert.deepEqual(alreadyCompleted!.output, { first: true });
      }),
    },
    {
      name: "completes a job without an attempt token with a null completedBy",
      run: dynamicSyncAsync(function* ({ createStateAdapter }) {
        const stateAdapter = yield* resource(createStateAdapter());

        const [createdChain] = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.createJobs({
              txCtx,
              jobs: [
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "workerless-test",
                  input: null,
                  priority: 0,
                },
              ],
            }),
          ),
        );

        const [completed] = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.completeJobs({
              txCtx,
              jobs: [{ jobId: createdChain.head.id, output: { done: true } }],
            }),
          ),
        );

        assert.ok(completed!.completedAt instanceof Date);
        assert.equal(completed!.completedBy, null);
      }),
    },
    {
      name: "completes a job whose output is undefined, storing it as null",
      run: dynamicSyncAsync(function* ({ createStateAdapter }) {
        const stateAdapter = yield* resource(createStateAdapter());

        const [createdChain] = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.createJobs({
              txCtx,
              jobs: [
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "undefined-output",
                  input: null,
                  priority: 0,
                },
              ],
            }),
          ),
        );

        const [completed] = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.completeJobs({
              txCtx,
              jobs: [{ jobId: createdChain.head.id, output: undefined }],
            }),
          ),
        );

        assert.ok(completed!.completedAt instanceof Date);
        assert.equal(completed!.output, null);

        const [stored] = yield* step(
          stateAdapter.getJobs({
            jobIds: [createdChain.head.id],
          }),
        );
        assert.ok(stored!.completedAt instanceof Date);
        assert.equal(stored!.output, null);
      }),
    },
    {
      name: "leaves an already-completed job untouched on double-completion",
      run: dynamicSyncAsync(function* ({ createStateAdapter }) {
        const stateAdapter = yield* resource(createStateAdapter());

        const worker = yield* step(
          stateAdapter.startWorker({
            workerId: stateAdapter.config.generateWorkerId(),
            typeNames: ["double-complete-test"],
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
                  typeName: "double-complete-test",
                  input: { v: 1 },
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
            batchLimits: { "double-complete-test": 1 },
            limit: 1,
          }),
        );

        const [completed] = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.completeJobs({
              txCtx,
              jobs: [
                {
                  jobId: createdChain.head.id,
                  output: { first: true },
                  attemptToken: claimed.attemptToken!,
                  workerId: claimed.attemptBy!,
                },
              ],
            }),
          ),
        );

        assert.ok(completed!.completedAt instanceof Date);
        assert.deepEqual(completed!.output, { first: true });

        const [secondCompletion] = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.completeJobs({
              txCtx,
              jobs: [{ jobId: createdChain.head.id, output: { second: true } }],
            }),
          ),
        );
        assert.equal(secondCompletion, undefined);

        const [after] = yield* step(
          stateAdapter.getJobs({
            jobIds: [createdChain.head.id],
          }),
        );
        assert.deepEqual(after!.output, { first: true });
        assert.equal(after!.completedBy, worker.id);
        assert.equal(after!.attemptToken, null);
      }),
    },
    {
      name: "clears the attempt error, reschedule reason and failure count when completing a job that previously failed",
      run: dynamicSyncAsync(function* ({ createStateAdapter }) {
        const stateAdapter = yield* resource(createStateAdapter());

        const worker = yield* step(
          stateAdapter.startWorker({
            workerId: stateAdapter.config.generateWorkerId(),
            typeNames: ["complete-clears-error"],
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
                  typeName: "complete-clears-error",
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
            batchLimits: { "complete-clears-error": 1 },
            limit: 1,
          }),
        );

        const [failed] = yield* step(
          stateAdapter.rescheduleJobs({
            jobs: [
              {
                jobId: createdChain.head.id,
                schedule: { afterMs: 5000 },
                error: "first attempt failed",
              },
            ],
          }),
        );
        assert.equal(failed!.lastAttemptError, "first attempt failed");
        assert.equal(failed!.lastRescheduleReason, null);
        assert.equal(failed!.consecutiveFailures, 1);

        yield* step(
          stateAdapter.startJobAttempts({
            workerId: worker.id,
            workerToken: worker.token,
            batchLimits: { "complete-clears-error": 1 },
            limit: 1,
          }),
        );

        const [completed] = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.completeJobs({
              txCtx,
              jobs: [{ jobId: createdChain.head.id, output: { ok: true } }],
            }),
          ),
        );

        assert.ok(completed!.completedAt instanceof Date);
        assert.equal(completed!.lastAttemptError, null);
        assert.equal(completed!.lastRescheduleReason, null);
        assert.equal(completed!.consecutiveFailures, 0);
        assert.equal(completed!.attemptAt, null);
      }),
    },
    {
      name: "completing the only job in a chain completes the chain",
      run: dynamicSyncAsync(function* ({ createStateAdapter }) {
        const stateAdapter = yield* resource(createStateAdapter());

        const [createdChain] = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.createJobs({
              txCtx,
              jobs: [
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "one-job-chain",
                  input: null,
                  priority: 0,
                },
              ],
            }),
          ),
        );

        const [completed] = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.completeJobs({
              txCtx,
              jobs: [{ jobId: createdChain.head.id, output: { done: true } }],
            }),
          ),
        );

        assert.equal(completed!.id, createdChain.head.id);
        assert.equal(completed!.status, "completed");
        assert.ok(completed!.completedAt instanceof Date);
        assert.equal(completed!.chain.id, createdChain.head.chainId);
        assert.equal(completed!.chain.status, "completed");
        assert.ok(completed!.chain.completedAt instanceof Date);
        assert.equal(completed!.chain.blocking, false);

        const [chain] = yield* step(
          stateAdapter.getChains({
            chainIds: [createdChain.head.chainId],
          }),
        );
        assert.equal(chain!.tail, undefined);
        assert.ok(chain!.head.completedAt instanceof Date);
        assert.equal(chain!.head.completedBy, null);
        assert.deepEqual(chain!.head.output, { done: true });
        assert.ok(chain!.completedAt instanceof Date);
      }),
    },
    {
      name: "completing the tail of a multi-job chain completes the chain",
      run: dynamicSyncAsync(function* ({ createStateAdapter }) {
        const stateAdapter = yield* resource(createStateAdapter());

        const [headChain] = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.createJobs({
              txCtx,
              jobs: [
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "multi-job-chain",
                  input: null,
                  priority: 0,
                },
              ],
            }),
          ),
        );

        const [continuedTail] = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.continueJobs({
              txCtx,
              jobs: [
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "multi-job-chain",
                  input: null,
                  continueFromId: headChain.head.id,
                },
              ],
            }),
          ),
        );
        const { continuation: tail } = continuedTail!;

        const [chainBeforeCompletion] = yield* step(
          stateAdapter.getChains({
            chainIds: [headChain.head.chainId],
          }),
        );
        assert.equal(chainBeforeCompletion!.status, "running");
        assert.equal(chainBeforeCompletion!.completedAt, null);

        const [completed] = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.completeJobs({
              txCtx,
              jobs: [{ jobId: tail.id, output: { final: true } }],
            }),
          ),
        );

        assert.equal(completed!.id, tail.id);
        assert.equal(completed!.chain.id, headChain.head.chainId);
        assert.equal(completed!.chain.status, "completed");
        assert.ok(completed!.chain.completedAt instanceof Date);
        assert.equal(completed!.chain.blocking, false);

        const [chain] = yield* step(
          stateAdapter.getChains({
            chainIds: [headChain.head.chainId],
          }),
        );
        assert.equal(chain!.status, "completed");
        assert.ok(chain!.completedAt instanceof Date);
        assert.equal(chain!.tail!.id, tail.id);
        assert.deepEqual(chain!.tail!.output, { final: true });
      }),
    },
    {
      name: "reports blocking for a chain a blocker row references, completed by its head or by its tail",
      run: dynamicSyncAsync(function* ({ createStateAdapter }) {
        const stateAdapter = yield* resource(createStateAdapter());

        const [singleJobChain, multiJobChain, dependentChain] = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.createJobs({
              txCtx,
              jobs: [
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "single-blocker",
                  input: null,
                  priority: 0,
                },
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "multi-blocker",
                  input: null,
                  priority: 0,
                },
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "dependent",
                  input: null,
                  priority: 0,
                },
              ],
            }),
          ),
        );
        const [continuedTail] = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.continueJobs({
              txCtx,
              jobs: [
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "multi-blocker",
                  input: null,
                  continueFromId: multiJobChain.head.id,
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
                {
                  jobId: dependentChain.head.id,
                  blockedByChainIds: [singleJobChain.id, multiJobChain.id],
                },
              ],
            }),
          ),
        );

        const [completedHead, completedTail] = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.completeJobs({
              txCtx,
              jobs: [
                { jobId: singleJobChain.head.id, output: null },
                { jobId: continuedTail!.continuation.id, output: null },
              ],
            }),
          ),
        );

        assert.equal(completedHead!.chain.blocking, true);
        assert.equal(completedTail!.chain.blocking, true);
      }),
    },
    {
      name: "reports an undefined result for a token no attempt holds, leaving the job and its chain head untouched",
      run: dynamicSyncAsync(function* ({ createStateAdapter }) {
        const stateAdapter = yield* resource(createStateAdapter());

        const worker = yield* step(
          stateAdapter.startWorker({
            workerId: stateAdapter.config.generateWorkerId(),
            typeNames: ["complete-token-unknown"],
            concurrency: 1,
            leaseMs: 60_000,
          }),
        );
        const [headChain] = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.createJobs({
              txCtx,
              jobs: [
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "complete-token-head",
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
                  typeName: "complete-token-unknown",
                  input: null,
                  continueFromId: headChain.head.id,
                },
              ],
            }),
          ),
        );
        const [job] = yield* step(
          stateAdapter.startJobAttempts({
            workerId: worker.id,
            workerToken: worker.token,
            batchLimits: { "complete-token-unknown": 1 },
            limit: 1,
          }),
        );
        const jobIds = [continued!.continuation.id, headChain.head.id];
        const before = yield* step(stateAdapter.getJobs({ jobIds }));

        const [completed] = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.completeJobs({
              txCtx,
              jobs: [
                {
                  jobId: job.id,
                  output: null,
                  attemptToken: crypto.randomUUID(),
                },
              ],
            }),
          ),
        );

        assert.equal(completed, undefined);
        assert.deepEqual(yield* step(stateAdapter.getJobs({ jobIds })), before);
      }),
    },
    {
      name: "reports an undefined result for the token of an attempt the same worker has since replaced",
      run: dynamicSyncAsync(function* ({ createStateAdapter }) {
        const stateAdapter = yield* resource(createStateAdapter());

        const worker = yield* step(
          stateAdapter.startWorker({
            workerId: stateAdapter.config.generateWorkerId(),
            typeNames: ["complete-token-replaced"],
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
                  typeName: "complete-token-replaced",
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
            batchLimits: { "complete-token-replaced": 1 },
            limit: 1,
          }),
        );
        yield* step(stateAdapter.rescheduleJobs({ jobs: [{ jobId: job.id }] }));
        yield* step(
          stateAdapter.startJobAttempts({
            workerId: worker.id,
            workerToken: worker.token,
            batchLimits: { "complete-token-replaced": 1 },
            limit: 1,
          }),
        );
        const [before] = yield* step(
          stateAdapter.getJobs({
            jobIds: [createdChain.head.id],
          }),
        );

        const [completed] = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.completeJobs({
              txCtx,
              jobs: [
                {
                  jobId: job.id,
                  output: null,
                  attemptToken: job.attemptToken!,
                  workerId: job.attemptBy!,
                },
              ],
            }),
          ),
        );

        assert.equal(completed, undefined);
        const [after] = yield* step(
          stateAdapter.getJobs({
            jobIds: [createdChain.head.id],
          }),
        );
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
            typeNames: ["complete-token-recreated"],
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
                {
                  id: chainId,
                  typeName: "complete-token-recreated",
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
            batchLimits: { "complete-token-recreated": 1 },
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
                {
                  id: chainId,
                  typeName: "complete-token-recreated",
                  input: null,
                  priority: 0,
                },
              ],
            }),
          ),
        );
        const [recreated] = yield* step(
          stateAdapter.startJobAttempts({
            workerId: worker.id,
            workerToken: worker.token,
            batchLimits: { "complete-token-recreated": 1 },
            limit: 1,
          }),
        );
        assert.equal(recreated.id, job.id);
        assert.equal(recreated.attempt, job.attempt);
        assert.equal(recreated.attemptBy, job.attemptBy);

        const [completed] = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.completeJobs({
              txCtx,
              jobs: [
                {
                  jobId: chainId,
                  output: null,
                  attemptToken: job.attemptToken!,
                  workerId: job.attemptBy!,
                },
              ],
            }),
          ),
        );

        assert.equal(completed, undefined);
        const [stored] = yield* step(stateAdapter.getJobs({ jobIds: [chainId] }));
        assert.equal(stored!.status, "running");
        assert.equal(stored!.attemptToken, recreated.attemptToken);
      }),
    },
    {
      name: "reports blocking false for a chain whose dependents were deleted",
      run: dynamicSyncAsync(function* ({ createStateAdapter }) {
        const stateAdapter = yield* resource(createStateAdapter());

        const [blockerChain, dependentChain] = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.createJobs({
              txCtx,
              jobs: [
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "blocker",
                  input: null,
                  priority: 0,
                },
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "dependent",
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
                { jobId: dependentChain.head.id, blockedByChainIds: [blockerChain.id] },
              ],
            }),
          ),
        );
        yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.deleteChains({ txCtx, chainIds: [dependentChain.id] }),
          ),
        );

        const [completed] = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.completeJobs({
              txCtx,
              jobs: [{ jobId: blockerChain.head.id, output: null }],
            }),
          ),
        );
        assert.equal(completed!.chain.blocking, false);
      }),
    },
  ],
};

export const completeJobsHeldTransactionLockWaitGroup: ConformanceGroup<StateAdapterConformanceContext> =
  {
    name: "completeJobs",
    cases: [
      {
        name: "completing a tail waits while another transaction holds its chain head lock",
        run: async ({ createStateAdapter }) => {
          await using stateAdapter = await createStateAdapter();

          const [headChain] = await stateAdapter.withTransaction((txCtx) =>
            stateAdapter.createJobs({
              txCtx,
              jobs: [
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "complete-head-held",
                  input: null,
                  priority: 0,
                },
              ],
            }),
          );

          const [continued] = await stateAdapter.withTransaction((txCtx) =>
            stateAdapter.continueJobs({
              txCtx,
              jobs: [
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "complete-head-held-step2",
                  continueFromId: headChain.head.id,
                  input: null,
                },
              ],
            }),
          );
          const { continuation } = continued!;

          const { promise: holderGate, resolve: releaseHolder } = Promise.withResolvers<void>();
          const { promise: lockHeld, resolve: signalLockHeld } = Promise.withResolvers<void>();

          const holderTx = stateAdapter.withTransaction(async (txCtx) => {
            await stateAdapter.getChains({
              txCtx,
              chainIds: [headChain.head.chainId],
              lock: "exclusive",
            });
            signalLockHeld();
            await holderGate;
          });

          await lockHeld;

          const completerTx = Promise.resolve(
            stateAdapter.withTransaction((txCtx) =>
              stateAdapter.completeJobs({
                txCtx,
                jobs: [{ jobId: continuation.id, output: { done: true } }],
              }),
            ),
          );

          assert.equal(
            await Promise.race([
              completerTx.then(() => "completed"),
              sleep(LOCK_BLOCK_OBSERVATION_MS).then(() => "waiting"),
            ]),
            "waiting",
          );

          releaseHolder();
          await holderTx;

          const [completed] = await completerTx;
          assert.equal(completed!.id, continuation.id);
          assert.equal(completed!.status, "completed");
          assert.equal(completed!.chain.status, "completed");
        },
      },
    ],
  };

import assert from "node:assert/strict";

import { sleep } from "@queuert/helpers/sleep";
import { dynamicSyncAsync, syncAsync, resource, step, wait } from "@queuert/sync-async";

import type { ConformanceGroup } from "../../conformance/runner.ts";
import type { StateAdapterConformanceContext } from "../types.ts";

export const listWorkerJobsGroup: ConformanceGroup<StateAdapterConformanceContext> = {
  name: "listWorkerJobs",
  cases: [
    {
      name: "lists the jobs running under the worker across types, ordered by attemptAt",
      run: dynamicSyncAsync(function* ({ createStateAdapter }) {
        const stateAdapter = yield* resource(createStateAdapter());

        const worker = yield* step(
          stateAdapter.startWorker({
            workerId: stateAdapter.config.generateWorkerId(),
            typeNames: ["reserve-stock", "ship-order"],
            concurrency: 3,
            leaseMs: 60_000,
          }),
        );
        const otherWorker = yield* step(
          stateAdapter.startWorker({
            workerId: stateAdapter.config.generateWorkerId(),
            typeNames: ["reserve-stock"],
            concurrency: 1,
            leaseMs: 60_000,
          }),
        );
        yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.createJobs({
              txCtx,
              jobs: [
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "reserve-stock",
                  input: null,
                  priority: 0,
                },
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "ship-order",
                  input: null,
                  priority: 0,
                },
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "reserve-stock",
                  input: null,
                  priority: 0,
                },
              ],
            }),
          ),
        );
        const [first] = yield* step(
          stateAdapter.startJobAttempts({
            workerId: worker.id,
            workerToken: worker.token,
            batchLimits: { "reserve-stock": 1 },
            limit: 1,
          }),
        );
        yield* wait(sleep(5));
        const [second] = yield* step(
          stateAdapter.startJobAttempts({
            workerId: worker.id,
            workerToken: worker.token,
            batchLimits: { "ship-order": 1 },
            limit: 1,
          }),
        );
        yield* step(
          stateAdapter.startJobAttempts({
            workerId: otherWorker.id,
            workerToken: otherWorker.token,
            batchLimits: { "reserve-stock": 1 },
            limit: 1,
          }),
        );

        const { items: jobs } = yield* step(
          stateAdapter.listWorkerJobs({
            workerId: worker.id,
            orderDirection: "asc",
            page: { limit: 10 },
          }),
        );

        assert.deepEqual(
          jobs.map((job) => job.id),
          [first.id, second.id],
        );
        assert.deepEqual(
          jobs.map((job) => [job.status, job.attemptBy, job.chain.id]),
          [
            ["running", worker.id, first.chainId],
            ["running", worker.id, second.chainId],
          ],
        );
      }),
    },
    {
      name: "orders jobs attempted at the same time by id",
      run: dynamicSyncAsync(function* ({ createStateAdapter }) {
        const stateAdapter = yield* resource(createStateAdapter());

        const worker = yield* step(
          stateAdapter.startWorker({
            workerId: stateAdapter.config.generateWorkerId(),
            typeNames: ["daily-digest"],
            concurrency: 3,
            leaseMs: 60_000,
          }),
        );
        yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.createJobs({
              txCtx,
              jobs: [
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "daily-digest",
                  input: null,
                  priority: 0,
                },
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "daily-digest",
                  input: null,
                  priority: 0,
                },
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "daily-digest",
                  input: null,
                  priority: 0,
                },
              ],
            }),
          ),
        );
        const claimed = yield* step(
          stateAdapter.startJobAttempts({
            workerId: worker.id,
            workerToken: worker.token,
            batchLimits: { "daily-digest": 1 },
            limit: 3,
          }),
        );

        const { items: jobs } = yield* step(
          stateAdapter.listWorkerJobs({
            workerId: worker.id,
            orderDirection: "asc",
            page: { limit: 10 },
          }),
        );

        assert.deepEqual(
          jobs.map((job) => job.id),
          claimed.map((job) => job.id).toSorted(),
        );
      }),
    },
    {
      name: "paginates jobs attempted at the same time by id in both directions",
      run: dynamicSyncAsync(function* ({ createStateAdapter }) {
        const stateAdapter = yield* resource(createStateAdapter());

        const worker = yield* step(
          stateAdapter.startWorker({
            workerId: stateAdapter.config.generateWorkerId(),
            typeNames: ["daily-digest"],
            concurrency: 3,
            leaseMs: 60_000,
          }),
        );
        yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.createJobs({
              txCtx,
              jobs: [0, 1, 2].map(() => ({
                id: stateAdapter.config.generateJobId(),
                typeName: "daily-digest",
                input: null,
                priority: 0,
              })),
            }),
          ),
        );
        const claimed = yield* step(
          stateAdapter.startJobAttempts({
            workerId: worker.id,
            workerToken: worker.token,
            batchLimits: { "daily-digest": 1 },
            limit: 3,
          }),
        );
        const [firstId, secondId, thirdId] = claimed.map((job) => job.id).toSorted();
        const listSameTimeWorkerJobs = syncAsync(function* (
          orderDirection: "asc" | "desc",
          cursor?: string,
        ) {
          return yield* step(
            stateAdapter.listWorkerJobs({
              workerId: worker.id,
              orderDirection,
              page: { limit: 2, cursor },
            }),
          );
        });

        const ascPage = yield* listSameTimeWorkerJobs.steps("asc");
        assert.deepEqual(
          ascPage.items.map((job) => job.id),
          [firstId, secondId],
        );
        assert.deepEqual(
          (yield* listSameTimeWorkerJobs.steps("asc", ascPage.nextCursor!)).items.map(
            (job) => job.id,
          ),
          [thirdId],
        );

        const descPage = yield* listSameTimeWorkerJobs.steps("desc");
        assert.deepEqual(
          descPage.items.map((job) => job.id),
          [thirdId, secondId],
        );
        assert.deepEqual(
          (yield* listSameTimeWorkerJobs.steps("desc", descPage.nextCursor!)).items.map(
            (job) => job.id,
          ),
          [firstId],
        );
      }),
    },
    {
      name: "excludes jobs the worker completed and jobs reclaimed from it",
      run: dynamicSyncAsync(function* ({ createStateAdapter }) {
        const stateAdapter = yield* resource(createStateAdapter());

        const worker = yield* step(
          stateAdapter.startWorker({
            workerId: stateAdapter.config.generateWorkerId(),
            typeNames: ["capture-payment"],
            concurrency: 3,
            leaseMs: 60_000,
          }),
        );
        yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.createJobs({
              txCtx,
              jobs: [
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "capture-payment",
                  input: null,
                  priority: 0,
                },
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "capture-payment",
                  input: null,
                  priority: 0,
                },
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "capture-payment",
                  input: null,
                  priority: 0,
                },
              ],
            }),
          ),
        );
        const [completed, rescheduled, running] = yield* step(
          stateAdapter.startJobAttempts({
            workerId: worker.id,
            workerToken: worker.token,
            batchLimits: { "capture-payment": 1 },
            limit: 3,
          }),
        );
        yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.completeJobs({
              txCtx,
              jobs: [
                {
                  jobId: completed.id,
                  output: null,
                  attemptToken: completed.attemptToken!,
                  workerId: completed.attemptBy!,
                },
              ],
            }),
          ),
        );
        yield* step(
          stateAdapter.rescheduleJobs({
            jobs: [
              {
                jobId: rescheduled.id,
                error: "JobAttemptReclaimedError",
                attemptToken: rescheduled.attemptToken!,
              },
            ],
          }),
        );

        const { items: jobs } = yield* step(
          stateAdapter.listWorkerJobs({
            workerId: worker.id,
            orderDirection: "asc",
            page: { limit: 10 },
          }),
        );

        assert.deepEqual(
          jobs.map((job) => job.id),
          [running.id],
        );
      }),
    },
    {
      name: "lists a running job whose worker row is gone",
      run: dynamicSyncAsync(function* ({ createStateAdapter }) {
        const stateAdapter = yield* resource(createStateAdapter());

        const worker = yield* step(
          stateAdapter.startWorker({
            workerId: stateAdapter.config.generateWorkerId(),
            typeNames: ["provision-account"],
            concurrency: 2,
            leaseMs: 60_000,
          }),
        );
        yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.createJobs({
              txCtx,
              jobs: [
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "provision-account",
                  input: null,
                  priority: 0,
                },
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "provision-account",
                  input: null,
                  priority: 0,
                },
              ],
            }),
          ),
        );
        const claimed = yield* step(
          stateAdapter.startJobAttempts({
            workerId: worker.id,
            workerToken: worker.token,
            batchLimits: { "provision-account": 1 },
            limit: 2,
          }),
        );
        yield* step(
          stateAdapter.stopWorker({
            workerId: worker.id,
            workerToken: worker.token,
          }),
        );

        const { items: jobs } = yield* step(
          stateAdapter.listWorkerJobs({
            workerId: worker.id,
            orderDirection: "asc",
            page: { limit: 10 },
          }),
        );

        assert.deepEqual(yield* step(stateAdapter.getWorkers({ workerIds: [worker.id] })), [
          undefined,
        ]);
        assert.deepEqual(
          jobs.map((job) => job.id).toSorted(),
          claimed.map((job) => job.id).toSorted(),
        );
      }),
    },
    {
      name: "returns an empty page for an unknown worker",
      run: dynamicSyncAsync(function* ({ createStateAdapter }) {
        const stateAdapter = yield* resource(createStateAdapter());

        assert.deepEqual(
          yield* step(
            stateAdapter.listWorkerJobs({
              workerId: stateAdapter.config.generateWorkerId(),
              orderDirection: "asc",
              page: { limit: 10 },
            }),
          ),
          { items: [], nextCursor: null },
        );
      }),
    },
    {
      name: "orders jobs descending when orderDirection is desc",
      run: dynamicSyncAsync(function* ({ createStateAdapter }) {
        const stateAdapter = yield* resource(createStateAdapter());

        const worker = yield* step(
          stateAdapter.startWorker({
            workerId: stateAdapter.config.generateWorkerId(),
            typeNames: ["daily-digest"],
            concurrency: 3,
            leaseMs: 60_000,
          }),
        );
        yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.createJobs({
              txCtx,
              jobs: [
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "daily-digest",
                  input: null,
                  priority: 0,
                },
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "daily-digest",
                  input: null,
                  priority: 0,
                },
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "daily-digest",
                  input: null,
                  priority: 0,
                },
              ],
            }),
          ),
        );
        const claimed = yield* step(
          stateAdapter.startJobAttempts({
            workerId: worker.id,
            workerToken: worker.token,
            batchLimits: { "daily-digest": 1 },
            limit: 3,
          }),
        );
        const [firstJobId, secondJobId, thirdJobId] = claimed.map((job) => job.id).toSorted();

        const { items: jobs } = yield* step(
          stateAdapter.listWorkerJobs({
            workerId: worker.id,
            orderDirection: "desc",
            page: { limit: 10 },
          }),
        );

        assert.deepEqual(
          jobs.map((job) => job.id),
          [thirdJobId, secondJobId, firstJobId],
        );
      }),
    },
    {
      name: "paginates with cursor",
      run: dynamicSyncAsync(function* ({ createStateAdapter }) {
        const stateAdapter = yield* resource(createStateAdapter());

        const worker = yield* step(
          stateAdapter.startWorker({
            workerId: stateAdapter.config.generateWorkerId(),
            typeNames: ["daily-digest"],
            concurrency: 3,
            leaseMs: 60_000,
          }),
        );
        yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.createJobs({
              txCtx,
              jobs: [
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "daily-digest",
                  input: null,
                  priority: 0,
                },
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "daily-digest",
                  input: null,
                  priority: 0,
                },
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "daily-digest",
                  input: null,
                  priority: 0,
                },
              ],
            }),
          ),
        );
        const claimed = yield* step(
          stateAdapter.startJobAttempts({
            workerId: worker.id,
            workerToken: worker.token,
            batchLimits: { "daily-digest": 1 },
            limit: 3,
          }),
        );
        const [firstJobId, secondJobId, thirdJobId] = claimed.map((job) => job.id).toSorted();

        const firstPage = yield* step(
          stateAdapter.listWorkerJobs({
            workerId: worker.id,
            orderDirection: "asc",
            page: { limit: 2 },
          }),
        );
        assert.deepEqual(
          firstPage.items.map((job) => job.id),
          [firstJobId, secondJobId],
        );
        assert.notEqual(firstPage.nextCursor, null);

        const secondPage = yield* step(
          stateAdapter.listWorkerJobs({
            workerId: worker.id,
            orderDirection: "asc",
            page: { limit: 2, cursor: firstPage.nextCursor! },
          }),
        );
        assert.deepEqual(
          secondPage.items.map((job) => job.id),
          [thirdJobId],
        );
        assert.equal(secondPage.nextCursor, null);
      }),
    },
    {
      name: "paginates with cursor in desc order",
      run: dynamicSyncAsync(function* ({ createStateAdapter }) {
        const stateAdapter = yield* resource(createStateAdapter());

        const worker = yield* step(
          stateAdapter.startWorker({
            workerId: stateAdapter.config.generateWorkerId(),
            typeNames: ["daily-digest"],
            concurrency: 3,
            leaseMs: 60_000,
          }),
        );
        yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.createJobs({
              txCtx,
              jobs: [
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "daily-digest",
                  input: null,
                  priority: 0,
                },
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "daily-digest",
                  input: null,
                  priority: 0,
                },
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "daily-digest",
                  input: null,
                  priority: 0,
                },
              ],
            }),
          ),
        );
        const claimed = yield* step(
          stateAdapter.startJobAttempts({
            workerId: worker.id,
            workerToken: worker.token,
            batchLimits: { "daily-digest": 1 },
            limit: 3,
          }),
        );
        const [firstJobId, secondJobId, thirdJobId] = claimed.map((job) => job.id).toSorted();

        const firstPage = yield* step(
          stateAdapter.listWorkerJobs({
            workerId: worker.id,
            orderDirection: "desc",
            page: { limit: 2 },
          }),
        );
        assert.deepEqual(
          firstPage.items.map((job) => job.id),
          [thirdJobId, secondJobId],
        );
        assert.notEqual(firstPage.nextCursor, null);

        const secondPage = yield* step(
          stateAdapter.listWorkerJobs({
            workerId: worker.id,
            orderDirection: "desc",
            page: { limit: 2, cursor: firstPage.nextCursor! },
          }),
        );
        assert.deepEqual(
          secondPage.items.map((job) => job.id),
          [firstJobId],
        );
        assert.equal(secondPage.nextCursor, null);
      }),
    },
  ],
};

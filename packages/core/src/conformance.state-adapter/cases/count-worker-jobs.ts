import assert from "node:assert/strict";

import { dynamicSyncAsync, resource, step } from "@queuert/sync-async";

import type { ConformanceGroup } from "../../conformance/runner.ts";
import type { StateAdapterConformanceContext } from "../types.ts";

export const countWorkerJobsGroup: ConformanceGroup<StateAdapterConformanceContext> = {
  name: "countWorkerJobs",
  cases: [
    {
      name: "returns an empty array for no filters",
      run: dynamicSyncAsync(function* ({ createStateAdapter }) {
        const stateAdapter = yield* resource(createStateAdapter());

        assert.deepEqual(yield* step(stateAdapter.countWorkerJobs({ filters: [] })), []);
      }),
    },
    {
      name: "counts only the jobs running under each worker, in input order",
      run: dynamicSyncAsync(function* ({ createStateAdapter }) {
        const stateAdapter = yield* resource(createStateAdapter());

        const worker = yield* step(
          stateAdapter.startWorker({
            workerId: stateAdapter.config.generateWorkerId(),
            typeNames: ["get-count"],
            concurrency: 5,
            leaseMs: 60_000,
          }),
        );
        const otherWorker = yield* step(
          stateAdapter.startWorker({
            workerId: stateAdapter.config.generateWorkerId(),
            typeNames: ["get-count-other"],
            concurrency: 5,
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
                  typeName: "get-count",
                  input: null,
                  priority: 0,
                },
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "get-count",
                  input: null,
                  priority: 0,
                },
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "get-count",
                  input: null,
                  priority: 0,
                },
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "get-count-other",
                  input: null,
                  priority: 0,
                },
              ],
            }),
          ),
        );
        const [completed] = yield* step(
          stateAdapter.startJobAttempts({
            workerId: worker.id,
            workerToken: worker.token,
            batchLimits: { "get-count": 1 },
            limit: 3,
          }),
        );
        yield* step(
          stateAdapter.startJobAttempts({
            workerId: otherWorker.id,
            workerToken: otherWorker.token,
            batchLimits: { "get-count-other": 1 },
            limit: 1,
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

        assert.deepEqual(
          yield* step(
            stateAdapter.countWorkerJobs({
              filters: [
                { workerId: worker.id },
                { workerId: otherWorker.id },
                { workerId: stateAdapter.config.generateWorkerId() },
              ],
            }),
          ),
          [
            { count: 2, hasMore: false },
            { count: 1, hasMore: false },
            { count: 0, hasMore: false },
          ],
        );
      }),
    },
    {
      name: "counts a running job whose worker row is gone",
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
        yield* step(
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

        assert.deepEqual(yield* step(stateAdapter.getWorkers({ workerIds: [worker.id] })), [
          undefined,
        ]);
        assert.deepEqual(
          yield* step(stateAdapter.countWorkerJobs({ filters: [{ workerId: worker.id }] })),
          [{ count: 2, hasMore: false }],
        );
      }),
    },
  ],
};

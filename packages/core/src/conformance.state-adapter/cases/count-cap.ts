import assert from "node:assert/strict";

import { dynamicSyncAsync, resource, step } from "@queuert/sync-async";

import type { ConformanceGroup } from "../../conformance/runner.ts";
import type { StateAdapterConformanceContext } from "../types.ts";

const MAX_EXERCISED_COUNT_CAP = 50;

export const countCapGroup: ConformanceGroup<StateAdapterConformanceContext> = {
  name: "countCap",
  cases: [
    {
      name: "countChains and countJobs stop counting each filter at config.countCap",
      run: dynamicSyncAsync(function* ({ createStateAdapter }) {
        const stateAdapter = yield* resource(createStateAdapter());

        const { countCap } = stateAdapter.config;
        if (countCap > MAX_EXERCISED_COUNT_CAP) {
          throw new Error(
            `countCap is ${countCap}: run the countCap cases against an adapter created with countCap <= ${MAX_EXERCISED_COUNT_CAP}`,
          );
        }
        yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.createJobs({
              txCtx,
              jobs: [
                ...Array.from({ length: countCap + 1 }, () => ({
                  id: stateAdapter.config.generateJobId(),
                  typeName: "over-cap",
                  input: null,
                  priority: 0 as const,
                })),
                ...Array.from({ length: countCap }, () => ({
                  id: stateAdapter.config.generateJobId(),
                  typeName: "at-cap",
                  input: null,
                  priority: 0 as const,
                })),
              ],
            }),
          ),
        );

        assert.deepEqual(
          yield* step(
            stateAdapter.countChains({
              filters: [
                { typeName: "over-cap", orderBy: "createdAt" },
                { typeName: "at-cap", orderBy: "createdAt" },
                { typeName: "over-cap", status: "pending", orderBy: "createdAt", to: new Date() },
              ],
            }),
          ),
          [
            { count: countCap, hasMore: true },
            { count: countCap, hasMore: false },
            { count: countCap, hasMore: true },
          ],
        );
        assert.deepEqual(
          yield* step(
            stateAdapter.countJobs({
              filters: [
                { typeName: "over-cap", status: "pending", orderBy: "createdAt" },
                { typeName: "at-cap", status: "pending", orderBy: "createdAt" },
                { typeName: "over-cap", orderBy: "createdAt", from: new Date(0) },
              ],
            }),
          ),
          [
            { count: countCap, hasMore: true },
            { count: countCap, hasMore: false },
            { count: countCap, hasMore: true },
          ],
        );
      }),
    },
    {
      name: "countWorkers and countWorkerJobs stop counting each filter at config.countCap",
      run: dynamicSyncAsync(function* ({ createStateAdapter }) {
        const stateAdapter = yield* resource(createStateAdapter());

        const { countCap } = stateAdapter.config;
        if (countCap > MAX_EXERCISED_COUNT_CAP) {
          throw new Error(
            `countCap is ${countCap}: run the countCap cases against an adapter created with countCap <= ${MAX_EXERCISED_COUNT_CAP}`,
          );
        }
        const workers = [];
        for (let index = 0; index < countCap + 1; index++) {
          workers.push(
            yield* step(
              stateAdapter.startWorker({
                workerId: stateAdapter.config.generateWorkerId(),
                typeNames: ["over-cap"],
                concurrency: countCap + 1,
                leaseMs: 60_000,
              }),
            ),
          );
        }
        for (let index = 0; index < countCap; index++) {
          yield* step(
            stateAdapter.startWorker({
              workerId: stateAdapter.config.generateWorkerId(),
              typeNames: ["at-cap"],
              concurrency: 1,
              leaseMs: 60_000,
            }),
          );
        }
        yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.createJobs({
              txCtx,
              jobs: Array.from({ length: countCap + 1 }, () => ({
                id: stateAdapter.config.generateJobId(),
                typeName: "over-cap",
                input: null,
                priority: 0 as const,
              })),
            }),
          ),
        );
        yield* step(
          stateAdapter.startJobAttempts({
            workerId: workers[0].id,
            workerToken: workers[0].token,
            batchLimits: { "over-cap": 1 },
            limit: countCap + 1,
          }),
        );

        assert.deepEqual(
          yield* step(
            stateAdapter.countWorkers({
              filters: [
                { typeName: "over-cap" },
                { typeName: "at-cap" },
                { typeName: "over-cap", expired: false },
              ],
            }),
          ),
          [
            { count: countCap, hasMore: true },
            { count: countCap, hasMore: false },
            { count: countCap, hasMore: true },
          ],
        );
        assert.deepEqual(
          yield* step(stateAdapter.countWorkerJobs({ filters: [{ workerId: workers[0].id }] })),
          [{ count: countCap, hasMore: true }],
        );
      }),
    },
  ],
};

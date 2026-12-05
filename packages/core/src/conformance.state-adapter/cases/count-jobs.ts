import assert from "node:assert/strict";

import { dynamicSyncAsync, resource, step } from "@queuert/sync-async";

import type { ConformanceGroup } from "../../conformance/runner.ts";
import type { StateAdapterConformanceContext } from "../types.ts";

export const countJobsGroup: ConformanceGroup<StateAdapterConformanceContext> = {
  name: "countJobs",
  cases: [
    {
      name: "countJobs returns an empty array for no filters",
      run: dynamicSyncAsync(function* ({ createStateAdapter }) {
        const stateAdapter = yield* resource(createStateAdapter());

        assert.deepEqual(yield* step(stateAdapter.countJobs({ filters: [] })), []);
      }),
    },
    {
      name: "countJobs counts the jobs of each status filter in input order",
      run: dynamicSyncAsync(function* ({ createStateAdapter }) {
        const stateAdapter = yield* resource(createStateAdapter());

        const worker = yield* step(
          stateAdapter.startWorker({
            workerId: stateAdapter.config.generateWorkerId(),
            typeNames: ["count-run"],
            concurrency: 2,
            leaseMs: 60_000,
          }),
        );
        const [blockerChain, blockedChain] = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.createJobs({
              txCtx,
              jobs: [
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "count-run",
                  input: null,
                  priority: 0,
                },
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "count-run",
                  input: null,
                  priority: 0,
                },
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "count-run",
                  input: null,
                  priority: 0,
                },
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "count-run",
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
                { jobId: blockedChain.head.id, blockedByChainIds: [blockerChain.head.chainId] },
              ],
            }),
          ),
        );
        const attempts = yield* step(
          stateAdapter.startJobAttempts({
            batchLimits: { "count-run": 1 },
            workerId: worker.id,
            workerToken: worker.token,
            limit: 2,
          }),
        );
        yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.completeJobs({
              txCtx,
              jobs: [{ jobId: attempts[0].id, output: null }],
            }),
          ),
        );

        const result = yield* step(
          stateAdapter.countJobs({
            filters: [
              { typeName: "count-run", status: "completed", orderBy: "createdAt" },
              { typeName: "count-run", status: "running", orderBy: "createdAt" },
              { typeName: "count-run", status: "pending", orderBy: "createdAt" },
              { typeName: "count-run", status: "blocked", orderBy: "createdAt" },
              { typeName: "count-run", orderBy: "createdAt" },
              { typeName: "count-missing", orderBy: "createdAt" },
            ],
          }),
        );

        const capped = (count: number) => ({
          count: Math.min(count, stateAdapter.config.countCap),
          hasMore: count > stateAdapter.config.countCap,
        });
        assert.deepEqual(result, [
          capped(1),
          capped(1),
          capped(1),
          capped(1),
          capped(4),
          capped(0),
        ]);
      }),
    },
    {
      name: "countJobs bounds the orderBy timestamp by from and to",
      run: dynamicSyncAsync(function* ({ createStateAdapter }) {
        const stateAdapter = yield* resource(createStateAdapter());

        const [early, , late] = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.createJobs({
              txCtx,
              jobs: [0, 60_000, 120_000].map((delayMs) => ({
                id: stateAdapter.config.generateJobId(),
                typeName: "count-range",
                input: null,
                schedule: { afterMs: delayMs },
                priority: 0,
              })),
            }),
          ),
        );

        const result = yield* step(
          stateAdapter.countJobs({
            filters: [
              {
                typeName: "count-range",
                status: "pending",
                orderBy: "scheduledAt",
                from: early.head.scheduledAt,
              },
              {
                typeName: "count-range",
                status: "pending",
                orderBy: "scheduledAt",
                from: new Date(early.head.scheduledAt.getTime() + 1),
                to: new Date(late.head.scheduledAt.getTime() - 1),
              },
              {
                typeName: "count-range",
                status: "pending",
                orderBy: "scheduledAt",
                to: late.head.scheduledAt,
              },
            ],
          }),
        );

        const capped = (count: number) => ({
          count: Math.min(count, stateAdapter.config.countCap),
          hasMore: count > stateAdapter.config.countCap,
        });
        assert.deepEqual(result, [capped(3), capped(1), capped(3)]);
      }),
    },
    {
      name: "countJobs counts jobs whose consecutive failures are at or above minConsecutiveFailures",
      run: dynamicSyncAsync(function* ({ createStateAdapter }) {
        const stateAdapter = yield* resource(createStateAdapter());

        const worker = yield* step(
          stateAdapter.startWorker({
            workerId: stateAdapter.config.generateWorkerId(),
            typeNames: ["count-failures"],
            concurrency: 2,
            leaseMs: 60_000,
          }),
        );
        const chains = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.createJobs({
              txCtx,
              jobs: [
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "count-failures",
                  input: null,
                  priority: 0,
                },
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "count-failures",
                  input: null,
                  priority: 0,
                },
              ],
            }),
          ),
        );
        const attempts = yield* step(
          stateAdapter.startJobAttempts({
            workerId: worker.id,
            workerToken: worker.token,
            batchLimits: { "count-failures": 1 },
            limit: 2,
          }),
        );
        yield* step(
          stateAdapter.rescheduleJobs({
            jobs: attempts.map((attempt) => ({
              jobId: attempt.id,
              ...(attempt.id === chains[0].head.id ? { error: "boom" } : { reason: "waiting" }),
              attemptToken: attempt.attemptToken!,
            })),
          }),
        );

        const result = yield* step(
          stateAdapter.countJobs({
            filters: [
              { typeName: "count-failures", orderBy: "createdAt", minConsecutiveFailures: 1 },
              { typeName: "count-failures", orderBy: "createdAt", minConsecutiveFailures: 2 },
              {
                typeName: "count-failures",
                status: "pending",
                orderBy: "createdAt",
                minConsecutiveFailures: 1,
              },
              {
                typeName: "count-failures",
                status: "running",
                orderBy: "createdAt",
                minConsecutiveFailures: 1,
              },
            ],
          }),
        );

        const capped = (count: number) => ({
          count: Math.min(count, stateAdapter.config.countCap),
          hasMore: count > stateAdapter.config.countCap,
        });
        assert.deepEqual(result, [capped(1), capped(0), capped(1), capped(0)]);
      }),
    },
  ],
};

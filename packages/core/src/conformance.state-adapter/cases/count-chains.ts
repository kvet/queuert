import assert from "node:assert/strict";

import { dynamicSyncAsync, resource, step } from "@queuert/sync-async";

import type { ConformanceGroup } from "../../conformance/runner.ts";
import type { StateAdapterConformanceContext } from "../types.ts";

export const countChainsGroup: ConformanceGroup<StateAdapterConformanceContext> = {
  name: "countChains",
  cases: [
    {
      name: "countChains returns an empty array for no filters",
      run: dynamicSyncAsync(function* ({ createStateAdapter }) {
        const stateAdapter = yield* resource(createStateAdapter());

        assert.deepEqual(yield* step(stateAdapter.countChains({ filters: [] })), []);
      }),
    },
    {
      name: "countChains counts the chains of each status, blocking filter and dueSince in input order",
      run: dynamicSyncAsync(function* ({ createStateAdapter }) {
        const stateAdapter = yield* resource(createStateAdapter());

        const worker = yield* step(
          stateAdapter.startWorker({
            workerId: stateAdapter.config.generateWorkerId(),
            typeNames: ["chain-count"],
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
                  typeName: "chain-count",
                  input: null,
                  priority: 0,
                },
              ],
            }),
          ),
        );
        const [acquired] = yield* step(
          stateAdapter.startJobAttempts({
            batchLimits: { "chain-count": 1 },
            workerId: worker.id,
            workerToken: worker.token,
            limit: 1,
          }),
        );
        yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.completeJobs({ txCtx, jobs: [{ jobId: acquired.id, output: null }] }),
          ),
        );
        const [blockerChain, blockedChain, runningChain] = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.createJobs({
              txCtx,
              jobs: [
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "chain-count",
                  input: null,
                  priority: 0,
                },
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "chain-count",
                  input: null,
                  priority: 0,
                },
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "chain-count",
                  input: null,
                  priority: 0,
                },
              ],
            }),
          ),
        );
        yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.continueJobs({
              txCtx,
              jobs: [
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "chain-count:step",
                  input: null,
                  continueFromId: runningChain.id,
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

        const result = yield* step(
          stateAdapter.countChains({
            filters: [
              { typeName: "chain-count", status: "completed", orderBy: "completedAt" },
              { typeName: "chain-count", status: "pending", orderBy: "createdAt" },
              { typeName: "chain-count", status: "blocked", orderBy: "createdAt" },
              { typeName: "chain-count", status: "running", orderBy: "createdAt" },
              { typeName: "chain-count", orderBy: "createdAt" },
              { typeName: "chain-count", orderBy: "dueSince" },
              { typeName: "chain-count", orderBy: "createdAt", blocking: true },
              { typeName: "chain-count", status: "blocked", orderBy: "createdAt", blocking: false },
              { typeName: "chain-count", status: "pending", orderBy: "createdAt", blocking: false },
              { typeName: "chain-missing", orderBy: "createdAt" },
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
          capped(3),
          capped(1),
          capped(1),
          capped(0),
          capped(0),
        ]);
      }),
    },
    {
      name: "countChains bounds the orderBy timestamp by from and to, and a completed chain leaves the dueSince count and list",
      run: dynamicSyncAsync(function* ({ createStateAdapter }) {
        const stateAdapter = yield* resource(createStateAdapter());

        const [chain] = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.createJobs({
              txCtx,
              jobs: [
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "chain-range",
                  input: null,
                  priority: 0,
                },
              ],
            }),
          ),
        );
        const [deferredChain] = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.createJobs({
              txCtx,
              jobs: [
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "chain-due-range",
                  input: null,
                  schedule: { afterMs: 60_000 },
                  priority: 0,
                },
              ],
            }),
          ),
        );

        const result = yield* step(
          stateAdapter.countChains({
            filters: [
              { typeName: "chain-range", status: "pending", orderBy: "createdAt", to: new Date(0) },
              {
                typeName: "chain-range",
                status: "pending",
                orderBy: "createdAt",
                to: chain.createdAt,
              },
              {
                typeName: "chain-range",
                orderBy: "createdAt",
                from: new Date(chain.createdAt.getTime() + 1),
              },
              {
                typeName: "chain-due-range",
                status: "pending",
                orderBy: "createdAt",
                to: deferredChain.createdAt,
              },
              {
                typeName: "chain-due-range",
                orderBy: "dueSince",
                to: deferredChain.createdAt,
              },
              {
                typeName: "chain-due-range",
                orderBy: "dueSince",
                to: deferredChain.dueSince,
              },
            ],
          }),
        );

        const capped = (count: number) => ({
          count: Math.min(count, stateAdapter.config.countCap),
          hasMore: count > stateAdapter.config.countCap,
        });
        assert.deepEqual(result, [
          capped(0),
          capped(1),
          capped(0),
          capped(1),
          capped(0),
          capped(1),
        ]);

        yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.completeJobs({
              txCtx,
              jobs: [{ jobId: deferredChain.head.id, output: null }],
            }),
          ),
        );
        assert.deepEqual(
          yield* step(
            stateAdapter.countChains({
              filters: [
                {
                  typeName: "chain-due-range",
                  orderBy: "dueSince",
                  to: deferredChain.dueSince,
                },
              ],
            }),
          ),
          [capped(0)],
        );
        assert.deepEqual(
          (yield* step(
            stateAdapter.listChains({
              typeName: "chain-due-range",
              orderBy: "dueSince",
              orderDirection: "asc",
              page: { limit: 10 },
            }),
          )).items,
          [],
        );
      }),
    },
  ],
};

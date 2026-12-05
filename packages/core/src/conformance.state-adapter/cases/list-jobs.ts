import assert from "node:assert/strict";

import { sleep } from "@queuert/helpers/sleep";
import { dynamicSyncAsync, syncAsync, resource, step, wait } from "@queuert/sync-async";

import type { ConformanceGroup } from "../../conformance/runner.ts";
import type { StateAdapterConformanceContext } from "../types.ts";

export const listJobsGroup: ConformanceGroup<StateAdapterConformanceContext> = {
  name: "listJobs",
  cases: [
    {
      name: "listJobs returns empty page when no jobs exist",
      run: dynamicSyncAsync(function* ({ createStateAdapter }) {
        const stateAdapter = yield* resource(createStateAdapter());

        const result = yield* step(
          stateAdapter.listJobs({
            typeName: "task",
            orderBy: "createdAt",
            orderDirection: "desc",
            page: { limit: 10 },
          }),
        );
        assert.deepEqual(result.items, []);
        assert.equal(result.nextCursor, null);
      }),
    },
    {
      name: "listJobs returns all jobs across chains",
      run: dynamicSyncAsync(function* ({ createStateAdapter }) {
        const stateAdapter = yield* resource(createStateAdapter());

        const [headChain] = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.createJobs({
              txCtx,
              jobs: [
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "chain-type",
                  input: { step: 1 },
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
                  typeName: "chain-type",
                  continueFromId: headChain.head.id,
                  input: { step: 2 },
                },
              ],
            }),
          ),
        );
        yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.createJobs({
              txCtx,
              jobs: [
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "chain-type",
                  input: null,
                  priority: 0,
                },
              ],
            }),
          ),
        );

        const result = yield* step(
          stateAdapter.listJobs({
            typeName: "chain-type",
            orderBy: "createdAt",
            orderDirection: "desc",
            page: { limit: 10 },
          }),
        );
        assert.equal(result.items.length, 3);
      }),
    },
    {
      name: "listJobs filters by status completed",
      run: dynamicSyncAsync(function* ({ createStateAdapter }) {
        const stateAdapter = yield* resource(createStateAdapter());

        const worker = yield* step(
          stateAdapter.startWorker({
            workerId: stateAdapter.config.generateWorkerId(),
            typeNames: ["test-type"],
            concurrency: 1,
            leaseMs: 60_000,
          }),
        );
        const [stateChain] = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.createJobs({
              txCtx,
              jobs: [
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "test-type",
                  input: null,
                  priority: 0,
                },
              ],
            }),
          ),
        );
        yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.createJobs({
              txCtx,
              jobs: [
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "test-type",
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
            batchLimits: { "test-type": 1 },
            limit: 1,
          }),
        );
        yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.completeJobs({
              txCtx,
              jobs: [{ jobId: stateChain.head.id, output: null }],
            }),
          ),
        );

        const result = yield* step(
          stateAdapter.listJobs({
            typeName: "test-type",
            orderBy: "completedAt",
            status: "completed",
            orderDirection: "desc",
            page: { limit: 10 },
          }),
        );
        assert.equal(result.items.length, 1);
        assert.equal(result.items[0].id, stateChain.head.id);
      }),
    },
    {
      name: "listJobs filters by status pending",
      run: dynamicSyncAsync(function* ({ createStateAdapter }) {
        const stateAdapter = yield* resource(createStateAdapter());

        const worker = yield* step(
          stateAdapter.startWorker({
            workerId: stateAdapter.config.generateWorkerId(),
            typeNames: ["pending-type"],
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
                  typeName: "pending-type",
                  input: null,
                  priority: 0,
                },
              ],
            }),
          ),
        );
        yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.createJobs({
              txCtx,
              jobs: [
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "pending-type",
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
            batchLimits: { "pending-type": 1 },
            limit: 1,
          }),
        );

        const result = yield* step(
          stateAdapter.listJobs({
            typeName: "pending-type",
            orderBy: "scheduledAt",
            status: "pending",
            orderDirection: "desc",
            page: { limit: 10 },
          }),
        );
        assert.equal(result.items.length, 1);
        assert.equal(result.items[0].completedAt, null);
        assert.equal(result.items[0].attemptAt, null);
      }),
    },
    {
      name: "listJobs filters by status running",
      run: dynamicSyncAsync(function* ({ createStateAdapter }) {
        const stateAdapter = yield* resource(createStateAdapter());

        const worker = yield* step(
          stateAdapter.startWorker({
            workerId: stateAdapter.config.generateWorkerId(),
            typeNames: ["running-type"],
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
                  typeName: "running-type",
                  input: null,
                  priority: 0,
                },
              ],
            }),
          ),
        );
        yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.createJobs({
              txCtx,
              jobs: [
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "running-type",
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
            batchLimits: { "running-type": 1 },
            limit: 1,
          }),
        );

        const result = yield* step(
          stateAdapter.listJobs({
            typeName: "running-type",
            orderBy: "attemptAt",
            status: "running",
            orderDirection: "desc",
            page: { limit: 10 },
          }),
        );
        assert.equal(result.items.length, 1);
        assert.equal(result.items[0].id, acquired.id);
        assert.notEqual(result.items[0].attemptAt, null);
      }),
    },
    {
      name: "listJobs separates blocked jobs from pending ones by status",
      run: dynamicSyncAsync(function* ({ createStateAdapter }) {
        const stateAdapter = yield* resource(createStateAdapter());

        const [blockerChain] = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.createJobs({
              txCtx,
              jobs: [
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "blocker-filter",
                  input: null,
                  priority: 0,
                },
              ],
            }),
          ),
        );
        const [unblockedChain] = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.createJobs({
              txCtx,
              jobs: [
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "blocked-filter",
                  input: { kind: "unblocked" },
                  priority: 0,
                },
              ],
            }),
          ),
        );
        const [blockedChain] = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.createJobs({
              txCtx,
              jobs: [
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "blocked-filter",
                  input: { kind: "blocked" },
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

        const blockedResult = yield* step(
          stateAdapter.listJobs({
            orderBy: "scheduledAt",
            status: "blocked",
            typeName: "blocked-filter",
            orderDirection: "desc",
            page: { limit: 10 },
          }),
        );
        assert.equal(blockedResult.items.length, 1);
        assert.equal(blockedResult.items[0].id, blockedChain.head.id);
        assert.equal(blockedResult.items[0].status, "blocked");

        const pendingResult = yield* step(
          stateAdapter.listJobs({
            orderBy: "scheduledAt",
            status: "pending",
            typeName: "blocked-filter",
            orderDirection: "desc",
            page: { limit: 10 },
          }),
        );
        assert.equal(pendingResult.items.length, 1);
        assert.equal(pendingResult.items[0].id, unblockedChain.head.id);
        assert.equal(pendingResult.items[0].status, "pending");
      }),
    },
    {
      name: "listJobs completed status includes both terminal and continued jobs",
      run: dynamicSyncAsync(function* ({ createStateAdapter }) {
        const stateAdapter = yield* resource(createStateAdapter());

        const worker = yield* step(
          stateAdapter.startWorker({
            workerId: stateAdapter.config.generateWorkerId(),
            typeNames: ["completed-mixed"],
            concurrency: 1,
            leaseMs: 60_000,
          }),
        );
        const [stateChain1] = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.createJobs({
              txCtx,
              jobs: [
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "completed-mixed",
                  input: null,
                  priority: 0,
                },
              ],
            }),
          ),
        );
        const [stateChain2] = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.createJobs({
              txCtx,
              jobs: [
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "completed-mixed",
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
            batchLimits: { "completed-mixed": 1 },
            limit: 1,
          }),
        );
        yield* step(
          stateAdapter.startJobAttempts({
            workerId: worker.id,
            workerToken: worker.token,
            batchLimits: { "completed-mixed": 1 },
            limit: 1,
          }),
        );

        yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.completeJobs({
              txCtx,
              jobs: [{ jobId: stateChain1.head.id, output: null }],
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
                  typeName: "next-step",
                  continueFromId: stateChain2.head.id,
                  input: null,
                },
              ],
            }),
          ),
        );

        const result = yield* step(
          stateAdapter.listJobs({
            typeName: "completed-mixed",
            orderBy: "completedAt",
            status: "completed",
            orderDirection: "asc",
            page: { limit: 10 },
          }),
        );
        const continuedById = new Map(
          result.items.map((job) => [job.id, job.continuedToId !== null]),
        );
        assert.equal(result.items.length, 2);
        assert.equal(continuedById.get(stateChain1.head.id), false);
        assert.equal(continuedById.get(stateChain2.head.id), true);
      }),
    },
    {
      name: "listJobs sorts completed jobs by completedAt when orderBy is completedAt",
      run: dynamicSyncAsync(function* ({ createStateAdapter }) {
        const stateAdapter = yield* resource(createStateAdapter());

        const worker = yield* step(
          stateAdapter.startWorker({
            workerId: stateAdapter.config.generateWorkerId(),
            typeNames: ["sort-complete"],
            concurrency: 1,
            leaseMs: 60_000,
          }),
        );
        const [chainA] = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.createJobs({
              txCtx,
              jobs: [
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "sort-complete",
                  input: null,
                  priority: 0,
                },
              ],
            }),
          ),
        );
        yield* wait(sleep(5));
        const [chainB] = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.createJobs({
              txCtx,
              jobs: [
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "sort-complete",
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
            batchLimits: { "sort-complete": 1 },
            limit: 1,
          }),
        );
        yield* step(
          stateAdapter.startJobAttempts({
            workerId: worker.id,
            workerToken: worker.token,
            batchLimits: { "sort-complete": 1 },
            limit: 1,
          }),
        );
        yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.completeJobs({
              txCtx,
              jobs: [{ jobId: chainB.head.id, output: null }],
            }),
          ),
        );
        yield* wait(sleep(5));
        yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.completeJobs({
              txCtx,
              jobs: [{ jobId: chainA.head.id, output: null }],
            }),
          ),
        );

        const byCreatedAt = yield* step(
          stateAdapter.listJobs({
            typeName: "sort-complete",
            status: "completed",
            orderBy: "createdAt",
            orderDirection: "desc",
            page: { limit: 10 },
          }),
        );
        assert.equal(byCreatedAt.items[0].id, chainB.head.id);
        assert.equal(byCreatedAt.items[1].id, chainA.head.id);

        const byCompletedAt = yield* step(
          stateAdapter.listJobs({
            typeName: "sort-complete",
            status: "completed",
            orderBy: "completedAt",
            orderDirection: "desc",
            page: { limit: 10 },
          }),
        );
        assert.equal(byCompletedAt.items[0].id, chainA.head.id);
        assert.equal(byCompletedAt.items[1].id, chainB.head.id);
      }),
    },
    {
      name: "listJobs sorts running jobs by attemptAt when orderBy is attemptAt",
      run: dynamicSyncAsync(function* ({ createStateAdapter }) {
        const stateAdapter = yield* resource(createStateAdapter());

        const worker = yield* step(
          stateAdapter.startWorker({
            workerId: stateAdapter.config.generateWorkerId(),
            typeNames: ["sort-running"],
            concurrency: 1,
            leaseMs: 60_000,
          }),
        );
        const [chainA] = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.createJobs({
              txCtx,
              jobs: [
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "sort-running",
                  input: null,
                  priority: 0,
                },
              ],
            }),
          ),
        );
        yield* wait(sleep(5));
        const [chainB] = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.createJobs({
              txCtx,
              jobs: [
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "sort-running",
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
            batchLimits: { "sort-running": 1 },
            limit: 1,
          }),
        );
        yield* wait(sleep(5));
        yield* step(
          stateAdapter.startJobAttempts({
            workerId: worker.id,
            workerToken: worker.token,
            batchLimits: { "sort-running": 1 },
            limit: 1,
          }),
        );

        const byCreatedAt = yield* step(
          stateAdapter.listJobs({
            typeName: "sort-running",
            status: "running",
            orderBy: "createdAt",
            orderDirection: "desc",
            page: { limit: 10 },
          }),
        );
        assert.equal(byCreatedAt.items[0].id, chainB.head.id);
        assert.equal(byCreatedAt.items[1].id, chainA.head.id);

        const byAttemptAt = yield* step(
          stateAdapter.listJobs({
            typeName: "sort-running",
            status: "running",
            orderBy: "attemptAt",
            orderDirection: "desc",
            page: { limit: 10 },
          }),
        );
        assert.equal(byAttemptAt.items[0].id, chainB.head.id);
        assert.equal(byAttemptAt.items[1].id, chainA.head.id);
      }),
    },
    {
      name: "listJobs sorts pending jobs by scheduledAt when orderBy is scheduledAt",
      run: dynamicSyncAsync(function* ({ createStateAdapter }) {
        const stateAdapter = yield* resource(createStateAdapter());

        const future1 = new Date(Date.now() + 60_000);
        const future2 = new Date(Date.now() + 120_000);

        yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.createJobs({
              txCtx,
              jobs: [
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "sort-sched",
                  input: null,
                  schedule: { at: future2 },
                  priority: 0,
                },
              ],
            }),
          ),
        );
        yield* wait(sleep(5));
        yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.createJobs({
              txCtx,
              jobs: [
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "sort-sched",
                  input: null,
                  schedule: { at: future1 },
                  priority: 0,
                },
              ],
            }),
          ),
        );

        const byCreatedAt = yield* step(
          stateAdapter.listJobs({
            typeName: "sort-sched",
            status: "pending",
            orderBy: "createdAt",
            orderDirection: "desc",
            page: { limit: 10 },
          }),
        );
        assert.equal(byCreatedAt.items[0].typeName, "sort-sched");
        assert.equal(byCreatedAt.items[1].typeName, "sort-sched");

        const byScheduledAt = yield* step(
          stateAdapter.listJobs({
            typeName: "sort-sched",
            status: "pending",
            orderBy: "scheduledAt",
            orderDirection: "desc",
            page: { limit: 10 },
          }),
        );
        assert.equal(byScheduledAt.items.length, 2);
        assert.ok(
          byScheduledAt.items[0].scheduledAt.getTime() >
            byScheduledAt.items[1].scheduledAt.getTime(),
        );
      }),
    },
    {
      name: "listJobs and countJobs order and range pending jobs by scheduledAt and id regardless of priority",
      run: dynamicSyncAsync(function* ({ createStateAdapter }) {
        const stateAdapter = yield* resource(createStateAdapter());

        const base = Math.ceil(Date.now() / 1000) * 1000 + 60_000;
        const [tieLowId, tieHighId, ...restIds] = [0, 1, 2, 3, 4]
          .map(() => stateAdapter.config.generateJobId())
          .toSorted((a, b) => (a < b ? -1 : 1));
        const jobs = [
          { id: tieLowId, at: base, priority: -5 },
          { id: tieHighId, at: base, priority: 5 },
          { id: restIds[0], at: base + 1000, priority: 3 },
          { id: restIds[1], at: base + 2000, priority: 0 },
          { id: restIds[2], at: base + 3000, priority: 5 },
        ] as const;
        yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.createJobs({
              txCtx,
              jobs: jobs.map((job) => ({
                id: job.id,
                typeName: "pending-priority",
                input: null,
                priority: job.priority,
                schedule: { at: new Date(job.at) },
              })),
            }),
          ),
        );
        const listAllPages = syncAsync(function* (orderDirection: "asc" | "desc") {
          const listPage = syncAsync(function* (cursor?: string) {
            return yield* step(
              stateAdapter.listJobs({
                typeName: "pending-priority",
                status: "pending",
                orderBy: "scheduledAt",
                orderDirection,
                page: { limit: 2, cursor },
              }),
            );
          });
          const page1 = yield* listPage.steps();
          const page2 = yield* listPage.steps(page1.nextCursor!);
          const page3 = yield* listPage.steps(page2.nextCursor!);
          assert.equal(page3.nextCursor, null);
          return [page1, page2, page3].flatMap((page) => page.items.map((job) => job.id));
        });

        const ascIds = jobs.map((job) => job.id);
        assert.deepEqual(yield* listAllPages.steps("asc"), ascIds);
        assert.deepEqual(yield* listAllPages.steps("desc"), ascIds.toReversed());

        const range = {
          typeName: "pending-priority",
          status: "pending",
          orderBy: "scheduledAt",
          from: new Date(base + 500),
          to: new Date(base + 2500),
        } as const;
        const inRange = yield* step(
          stateAdapter.listJobs({ ...range, orderDirection: "asc", page: { limit: 10 } }),
        );
        assert.deepEqual(
          inRange.items.map((job) => job.id),
          [restIds[0], restIds[1]],
        );
        assert.deepEqual(yield* step(stateAdapter.countJobs({ filters: [range] })), [
          { count: 2, hasMore: false },
        ]);
      }),
    },
    {
      name: "listJobs paginates correctly with completedAt ordering",
      run: dynamicSyncAsync(function* ({ createStateAdapter }) {
        const stateAdapter = yield* resource(createStateAdapter());

        const worker = yield* step(
          stateAdapter.startWorker({
            workerId: stateAdapter.config.generateWorkerId(),
            typeNames: ["page-type"],
            concurrency: 1,
            leaseMs: 60_000,
          }),
        );
        const jobIds: string[] = [];
        for (let i = 0; i < 3; i++) {
          const [stateChain] = yield* step(
            stateAdapter.withTransaction((txCtx) =>
              stateAdapter.createJobs({
                txCtx,
                jobs: [
                  {
                    id: stateAdapter.config.generateJobId(),
                    typeName: "page-type",
                    input: null,
                    priority: 0,
                  },
                ],
              }),
            ),
          );
          jobIds.push(stateChain.head.id);
        }

        for (const id of jobIds) {
          yield* step(
            stateAdapter.startJobAttempts({
              workerId: worker.id,
              workerToken: worker.token,
              batchLimits: { "page-type": 1 },
              limit: 1,
            }),
          );
          yield* step(
            stateAdapter.withTransaction((txCtx) =>
              stateAdapter.completeJobs({
                txCtx,
                jobs: [{ jobId: id, output: null }],
              }),
            ),
          );
          yield* wait(sleep(5));
        }

        const page1 = yield* step(
          stateAdapter.listJobs({
            typeName: "page-type",
            status: "completed",
            orderBy: "completedAt",
            orderDirection: "desc",
            page: { limit: 2 },
          }),
        );
        assert.equal(page1.items.length, 2);
        assert.notEqual(page1.nextCursor, null);

        const page2 = yield* step(
          stateAdapter.listJobs({
            typeName: "page-type",
            status: "completed",
            orderBy: "completedAt",
            orderDirection: "desc",
            page: { limit: 2, cursor: page1.nextCursor! },
          }),
        );
        assert.equal(page2.items.length, 1);
        assert.equal(page2.nextCursor, null);

        const allIds = [
          ...page1.items.map((view) => view.id),
          ...page2.items.map((view) => view.id),
        ];
        assert.equal(new Set(allIds).size, 3);
      }),
    },
    {
      name: "listJobs paginates with cursor",
      run: dynamicSyncAsync(function* ({ createStateAdapter }) {
        const stateAdapter = yield* resource(createStateAdapter());

        for (let i = 0; i < 4; i++) {
          yield* step(
            stateAdapter.withTransaction((txCtx) =>
              stateAdapter.createJobs({
                txCtx,
                jobs: [
                  {
                    id: stateAdapter.config.generateJobId(),
                    typeName: "paginate-type",
                    input: { i },
                    priority: 0,
                  },
                ],
              }),
            ),
          );
        }

        const page1 = yield* step(
          stateAdapter.listJobs({
            typeName: "paginate-type",
            orderBy: "createdAt",
            orderDirection: "desc",
            page: { limit: 2 },
          }),
        );
        assert.equal(page1.items.length, 2);
        assert.notEqual(page1.nextCursor, null);

        const page2 = yield* step(
          stateAdapter.listJobs({
            typeName: "paginate-type",
            orderBy: "createdAt",
            orderDirection: "desc",
            page: { limit: 2, cursor: page1.nextCursor! },
          }),
        );
        assert.equal(page2.items.length, 2);
        assert.equal(page2.nextCursor, null);

        const allIds = [
          ...page1.items.map((view) => view.id),
          ...page2.items.map((view) => view.id),
        ];
        assert.equal(new Set(allIds).size, 4);
      }),
    },
    {
      name: "listJobs sorts asc when orderDirection is asc",
      run: dynamicSyncAsync(function* ({ createStateAdapter }) {
        const stateAdapter = yield* resource(createStateAdapter());

        const [chain1] = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.createJobs({
              txCtx,
              jobs: [
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "sort-asc",
                  input: null,
                  priority: 0,
                },
              ],
            }),
          ),
        );
        yield* wait(sleep(5));
        const [chain2] = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.createJobs({
              txCtx,
              jobs: [
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "sort-asc",
                  input: null,
                  priority: 0,
                },
              ],
            }),
          ),
        );

        const result = yield* step(
          stateAdapter.listJobs({
            typeName: "sort-asc",
            orderBy: "createdAt",
            orderDirection: "asc",
            page: { limit: 10 },
          }),
        );
        assert.equal(result.items.length, 2);
        assert.equal(result.items[0].id, chain1.head.id);
        assert.equal(result.items[1].id, chain2.head.id);
      }),
    },
    {
      name: "listJobs filters by from/to date range",
      run: dynamicSyncAsync(function* ({ createStateAdapter }) {
        const stateAdapter = yield* resource(createStateAdapter());

        const [chainA] = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.createJobs({
              txCtx,
              jobs: [
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "range-type",
                  input: null,
                  priority: 0,
                },
              ],
            }),
          ),
        );
        yield* wait(sleep(50));
        const [chainB] = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.createJobs({
              txCtx,
              jobs: [
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "range-type",
                  input: null,
                  priority: 0,
                },
              ],
            }),
          ),
        );
        const midpoint = new Date(
          (chainA.head.createdAt.getTime() + chainB.head.createdAt.getTime()) / 2,
        );

        const after = yield* step(
          stateAdapter.listJobs({
            typeName: "range-type",
            orderBy: "createdAt",
            from: midpoint,
            orderDirection: "desc",
            page: { limit: 10 },
          }),
        );
        assert.equal(after.items.length, 1);
        assert.equal(after.items[0].typeName, "range-type");

        const before = yield* step(
          stateAdapter.listJobs({
            typeName: "range-type",
            orderBy: "createdAt",
            to: midpoint,
            orderDirection: "desc",
            page: { limit: 10 },
          }),
        );
        assert.equal(before.items.length, 1);
        assert.equal(before.items[0].typeName, "range-type");
      }),
    },
    {
      name: "listJobs filters pending by from/to date range",
      run: dynamicSyncAsync(function* ({ createStateAdapter }) {
        const stateAdapter = yield* resource(createStateAdapter());

        const [chainA] = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.createJobs({
              txCtx,
              jobs: [
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "pending-range",
                  input: null,
                  priority: 0,
                },
              ],
            }),
          ),
        );
        yield* wait(sleep(50));
        const [chainB] = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.createJobs({
              txCtx,
              jobs: [
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "pending-range",
                  input: null,
                  priority: 0,
                },
              ],
            }),
          ),
        );
        const midpoint = new Date(
          (chainA.head.createdAt.getTime() + chainB.head.createdAt.getTime()) / 2,
        );

        const after = yield* step(
          stateAdapter.listJobs({
            typeName: "pending-range",
            status: "pending",
            from: midpoint,
            orderBy: "scheduledAt",
            orderDirection: "desc",
            page: { limit: 10 },
          }),
        );
        assert.equal(after.items.length, 1);
        assert.equal(after.items[0].typeName, "pending-range");

        const before = yield* step(
          stateAdapter.listJobs({
            typeName: "pending-range",
            status: "pending",
            to: midpoint,
            orderBy: "scheduledAt",
            orderDirection: "desc",
            page: { limit: 10 },
          }),
        );
        assert.equal(before.items.length, 1);
        assert.equal(before.items[0].typeName, "pending-range");
      }),
    },
    {
      name: "listJobs returns continuation jobs with correct status in multi-job chains",
      run: dynamicSyncAsync(function* ({ createStateAdapter }) {
        const stateAdapter = yield* resource(createStateAdapter());

        const worker = yield* step(
          stateAdapter.startWorker({
            workerId: stateAdapter.config.generateWorkerId(),
            typeNames: ["multi-step"],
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
                  typeName: "multi-step",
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
            batchLimits: { "multi-step": 1 },
            limit: 1,
          }),
        );
        const [continuedTail] = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.continueJobs({
              txCtx,
              jobs: [
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "multi-step",
                  continueFromId: headChain.head.id,
                  input: null,
                },
              ],
            }),
          ),
        );
        const { continuation: tail } = continuedTail!;

        const completed = yield* step(
          stateAdapter.listJobs({
            typeName: "multi-step",
            orderBy: "completedAt",
            status: "completed",
            orderDirection: "desc",
            page: { limit: 10 },
          }),
        );
        assert.equal(completed.items.length, 1);
        assert.equal(completed.items[0].id, headChain.head.id);
        assert.equal(completed.items[0].continuedToId, tail.id);

        const pending = yield* step(
          stateAdapter.listJobs({
            typeName: "multi-step",
            orderBy: "createdAt",
            status: "pending",
            orderDirection: "desc",
            page: { limit: 10 },
          }),
        );
        assert.equal(
          pending.items.some((item) => item.id === tail.id),
          true,
        );

        yield* wait(sleep(5));
        yield* step(
          stateAdapter.startJobAttempts({
            workerId: worker.id,
            workerToken: worker.token,
            batchLimits: { "multi-step": 1 },
            limit: 1,
          }),
        );
        yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.completeJobs({
              txCtx,
              jobs: [{ jobId: tail.id, output: null }],
            }),
          ),
        );

        const allCompleted = yield* step(
          stateAdapter.listJobs({
            typeName: "multi-step",
            orderBy: "completedAt",
            status: "completed",
            orderDirection: "desc",
            page: { limit: 10 },
          }),
        );
        assert.equal(allCompleted.items.length, 2);
        assert.equal(allCompleted.items[0].id, tail.id);
        assert.equal(allCompleted.items[1].id, headChain.head.id);
      }),
    },
    {
      name: "listJobs paginates jobs created at the same time by id in both directions",
      run: dynamicSyncAsync(function* ({ createStateAdapter }) {
        const stateAdapter = yield* resource(createStateAdapter());

        const created = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.createJobs({
              txCtx,
              jobs: [0, 1, 2].map(() => ({
                id: stateAdapter.config.generateJobId(),
                typeName: "same-time-job",
                input: null,
                priority: 0,
              })),
            }),
          ),
        );
        const [firstId, secondId, thirdId] = created.map((chain) => chain.head.id).toSorted();
        const listSameTimeJobs = syncAsync(function* (
          orderDirection: "asc" | "desc",
          cursor?: string,
        ) {
          return yield* step(
            stateAdapter.listJobs({
              typeName: "same-time-job",
              orderBy: "createdAt",
              orderDirection,
              page: { limit: 2, cursor },
            }),
          );
        });

        const ascPage = yield* listSameTimeJobs.steps("asc");
        assert.deepEqual(
          ascPage.items.map((job) => job.id),
          [firstId, secondId],
        );
        assert.deepEqual(
          (yield* listSameTimeJobs.steps("asc", ascPage.nextCursor!)).items.map((job) => job.id),
          [thirdId],
        );

        const descPage = yield* listSameTimeJobs.steps("desc");
        assert.deepEqual(
          descPage.items.map((job) => job.id),
          [thirdId, secondId],
        );
        assert.deepEqual(
          (yield* listSameTimeJobs.steps("desc", descPage.nextCursor!)).items.map((job) => job.id),
          [firstId],
        );
      }),
    },
    {
      name: "listJobs filters by consecutive failures at or above minConsecutiveFailures",
      run: dynamicSyncAsync(function* ({ createStateAdapter }) {
        const stateAdapter = yield* resource(createStateAdapter());

        const worker = yield* step(
          stateAdapter.startWorker({
            workerId: stateAdapter.config.generateWorkerId(),
            typeNames: ["failing-filter"],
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
                  typeName: "failing-filter",
                  input: null,
                  priority: 0,
                },
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "failing-filter",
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
            batchLimits: { "failing-filter": 1 },
            limit: 2,
          }),
        );
        const failingJobId = chains[0].head.id;
        yield* step(
          stateAdapter.rescheduleJobs({
            jobs: attempts.map((attempt) => ({
              jobId: attempt.id,
              ...(attempt.id === failingJobId ? { error: "boom" } : { reason: "waiting" }),
              attemptToken: attempt.attemptToken!,
            })),
          }),
        );

        const listFailing = syncAsync(function* (minimum: number, status?: "pending" | "running") {
          const page = yield* step(
            stateAdapter.listJobs({
              typeName: "failing-filter",
              minConsecutiveFailures: minimum,
              status,
              orderBy: "createdAt",
              orderDirection: "desc",
              page: { limit: 10 },
            }),
          );
          return page.items.map((job) => job.id);
        });
        assert.deepEqual(yield* listFailing.steps(1), [failingJobId]);
        assert.deepEqual(yield* listFailing.steps(1, "pending"), [failingJobId]);
        assert.deepEqual(yield* listFailing.steps(1, "running"), []);
        assert.deepEqual(yield* listFailing.steps(2), []);
      }),
    },
  ],
};

export const listJobsConcurrentTransactionsGroup: ConformanceGroup<StateAdapterConformanceContext> =
  {
    name: "listJobs",
    cases: [
      {
        name: "non-transactional listJobs does not observe an uncommitted insert",
        run: async ({ createStateAdapter }) => {
          await using stateAdapter = await createStateAdapter();

          const { promise: gate, resolve: release } = Promise.withResolvers<void>();
          const { promise: txReady, resolve: signalTxReady } = Promise.withResolvers<void>();

          const txPromise = stateAdapter
            .withTransaction(async (txCtx) => {
              await stateAdapter.createJobs({
                txCtx,
                jobs: [
                  {
                    id: stateAdapter.config.generateJobId(),
                    typeName: "iso-list",
                    input: null,
                    priority: 0,
                  },
                ],
              });
              signalTxReady();
              await gate;
              throw new Error("rollback");
            })
            .catch(() => {});

          await txReady;
          const listPromise = stateAdapter.listJobs({
            orderBy: "createdAt",
            typeName: "iso-list",
            orderDirection: "desc",
            page: { limit: 10 },
          });
          release();
          await txPromise;

          const { items } = await listPromise;
          assert.equal(items.length, 0);
        },
      },
    ],
  };

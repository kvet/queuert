import assert from "node:assert/strict";

import { raceWithSleep, sleep } from "@queuert/helpers/sleep";
import { dynamicSyncAsync, resource, step, syncAsync, wait } from "@queuert/sync-async";

import { runInModeOf } from "../../conformance/adapters.ts";
import type { ConformanceGroup } from "../../conformance/runner.ts";
import type { StateAdapterConformanceContext } from "../types.ts";

const LOCK_BLOCK_OBSERVATION_MS = 100;

export const unblockJobsGroup: ConformanceGroup<StateAdapterConformanceContext> = {
  name: "unblockJobs",
  cases: [
    {
      name: "schedules a blocked job when all blockers complete, leaving its chain running",
      run: dynamicSyncAsync(function* ({ createStateAdapter }) {
        const stateAdapter = yield* resource(createStateAdapter());

        const [blockerChain] = yield* step(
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
              ],
            }),
          ),
        );

        const [mainChain] = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.createJobs({
              txCtx,
              jobs: [
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "main",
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
                { jobId: mainChain.head.id, blockedByChainIds: [blockerChain.head.chainId] },
              ],
            }),
          ),
        );

        yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.completeJobs({
              txCtx,
              jobs: [{ jobId: blockerChain.head.id, output: null }],
            }),
          ),
        );

        const result = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.unblockJobs({
              txCtx,
              blockedByChainIds: [blockerChain.head.chainId],
            }),
          ),
        );

        assert.equal(result.length, 1);
        assert.equal(result[0].job.id, mainChain.head.id);
        assert.equal(result[0].job.status, "pending");
        assert.equal(result[0].job.chain.status, "running");
        assert.equal(result[0].unblocked, true);
        assert.equal(result[0].job.completedAt, null);
        assert.equal(result[0].job.attemptAt, null);
        const [storedChain] = yield* step(stateAdapter.getChains({ chainIds: [mainChain.id] }));
        assert.equal(storedChain!.status, "running");
      }),
    },
    {
      name: "returns each dependent job with its own chain, which stays running past its head",
      run: dynamicSyncAsync(function* ({ createStateAdapter }) {
        const stateAdapter = yield* resource(createStateAdapter());

        const [blockerChain, mainChain] = yield* step(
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
                  typeName: "main",
                  input: null,
                  priority: 0,
                },
              ],
            }),
          ),
        );

        const continuation = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            runInModeOf(
              stateAdapter,
              syncAsync(function* () {
                const [continued] = yield* step(
                  stateAdapter.continueJobs({
                    txCtx,
                    jobs: [
                      {
                        id: stateAdapter.config.generateJobId(),
                        typeName: "main:step",
                        continueFromId: mainChain.id,
                        input: null,
                      },
                    ],
                  }),
                );
                yield* step(
                  stateAdapter.addJobsBlockers({
                    txCtx,
                    jobBlockers: [
                      { jobId: continued!.continuation.id, blockedByChainIds: [blockerChain.id] },
                    ],
                  }),
                );
                return continued!.continuation;
              }),
            ),
          ),
        );

        yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.completeJobs({
              txCtx,
              jobs: [{ jobId: blockerChain.head.id, output: null }],
            }),
          ),
        );

        const result = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.unblockJobs({ txCtx, blockedByChainIds: [blockerChain.id] }),
          ),
        );

        assert.equal(result.length, 1);
        assert.equal(result[0].job.id, continuation.id);
        assert.equal(result[0].job.status, "pending");
        assert.equal(result[0].job.chain.id, mainChain.id);
        assert.equal(result[0].job.chain.typeName, "main");
        assert.equal(result[0].job.chain.status, "running");
        const [storedChain] = yield* step(stateAdapter.getChains({ chainIds: [mainChain.id] }));
        assert.equal(storedChain!.status, "running");
      }),
    },
    {
      name: "unblocks a dependent that lists one blocker chain at two positions when that chain completes",
      run: dynamicSyncAsync(function* ({ createStateAdapter }) {
        const stateAdapter = yield* resource(createStateAdapter());

        const [blockerChain, mainChain] = yield* step(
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
                  typeName: "main",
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
                { jobId: mainChain.head.id, blockedByChainIds: [blockerChain.id, blockerChain.id] },
              ],
            }),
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
        assert.equal(completed!.blocking, true);

        const result = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.unblockJobs({ txCtx, blockedByChainIds: [blockerChain.id] }),
          ),
        );

        assert.deepEqual(
          result
            .toSorted((left, right) => left.index - right.index)
            .map((entry) => [entry.jobId, entry.index, entry.job.status, entry.unblocked]),
          [
            [mainChain.head.id, 0, "pending", true],
            [mainChain.head.id, 1, "pending", true],
          ],
        );
        const [stored] = yield* step(stateAdapter.getJobs({ jobIds: [mainChain.head.id] }));
        assert.equal(stored!.status, "pending");
      }),
    },
    {
      name: "keeps a dependent of three blockers blocked until the last one completes, in any order",
      run: dynamicSyncAsync(function* ({ createStateAdapter }) {
        const stateAdapter = yield* resource(createStateAdapter());

        for (const completionOrder of [
          [0, 1, 2],
          [2, 0, 1],
          [1, 2, 0],
        ]) {
          const [mainChain, ...blockerChains] = yield* step(
            stateAdapter.withTransaction((txCtx) =>
              stateAdapter.createJobs({
                txCtx,
                jobs: [
                  {
                    id: stateAdapter.config.generateJobId(),
                    typeName: "main",
                    input: null,
                    priority: 0,
                  },
                  ...[0, 1, 2].map(() => ({
                    id: stateAdapter.config.generateJobId(),
                    typeName: "blocker",
                    input: null,
                    priority: 0 as const,
                  })),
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
                    jobId: mainChain.head.id,
                    blockedByChainIds: blockerChains.map((blockerChain) => blockerChain.id),
                  },
                ],
              }),
            ),
          );

          const statuses: string[] = [];
          for (const blockerIndex of completionOrder) {
            const blockerChain = blockerChains[blockerIndex];
            const result = yield* step(
              stateAdapter.withTransaction((txCtx) =>
                runInModeOf(
                  stateAdapter,
                  syncAsync(function* () {
                    const [completed] = yield* step(
                      stateAdapter.completeJobs({
                        txCtx,
                        jobs: [{ jobId: blockerChain.head.id, output: null }],
                      }),
                    );
                    assert.equal(completed!.blocking, true);
                    return yield* step(
                      stateAdapter.unblockJobs({ txCtx, blockedByChainIds: [blockerChain.id] }),
                    );
                  }),
                ),
              ),
            );
            const last = blockerIndex === completionOrder.at(-1);
            assert.deepEqual(
              result.map((entry) => [
                entry.jobId,
                entry.index,
                entry.job.status,
                entry.job.chain.status,
                entry.unblocked,
              ]),
              [[mainChain.head.id, blockerIndex, last ? "pending" : "blocked", "running", last]],
            );
            const [stored] = yield* step(stateAdapter.getJobs({ jobIds: [mainChain.head.id] }));
            assert.equal(stored!.completedAt, null);
            assert.equal(stored!.attemptAt, null);
            statuses.push(stored!.status);
          }

          assert.deepEqual(statuses, ["blocked", "blocked", "pending"]);
        }
      }),
    },
    {
      name: "unblocks the dependents of several completed chains in one call, one entry per blocker row",
      run: dynamicSyncAsync(function* ({ createStateAdapter }) {
        const stateAdapter = yield* resource(createStateAdapter());

        const [firstChain, secondChain, ...blockerChains] = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.createJobs({
              txCtx,
              jobs: [0, 1, 2, 3, 4].map((index) => ({
                id: stateAdapter.config.generateJobId(),
                typeName: index < 2 ? "main" : "blocker",
                input: null,
                priority: 0 as const,
              })),
            }),
          ),
        );
        const [blockerA, blockerB, blockerC] = blockerChains;

        yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.addJobsBlockers({
              txCtx,
              jobBlockers: [
                { jobId: firstChain.head.id, blockedByChainIds: [blockerA.id, blockerB.id] },
                {
                  jobId: secondChain.head.id,
                  blockedByChainIds: [blockerA.id, blockerB.id, blockerC.id],
                },
              ],
            }),
          ),
        );

        const result = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            runInModeOf(
              stateAdapter,
              syncAsync(function* () {
                yield* step(
                  stateAdapter.completeJobs({
                    txCtx,
                    jobs: [
                      { jobId: blockerB.head.id, output: null },
                      { jobId: blockerA.head.id, output: null },
                    ],
                  }),
                );
                return yield* step(
                  stateAdapter.unblockJobs({
                    txCtx,
                    blockedByChainIds: [blockerB.id, blockerA.id],
                  }),
                );
              }),
            ),
          ),
        );

        assert.deepEqual(
          result.map((entry) => [entry.jobId, entry.blockedByChainId, entry.index]),
          [
            [firstChain.head.id, blockerA.id, 0],
            [firstChain.head.id, blockerB.id, 1],
            [secondChain.head.id, blockerA.id, 0],
            [secondChain.head.id, blockerB.id, 1],
          ].toSorted(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)),
        );
        const statusesById = new Map(
          result.map((entry) => [
            entry.jobId,
            [entry.job.status, entry.job.chain.status, entry.unblocked],
          ]),
        );
        assert.deepEqual(statusesById.get(firstChain.head.id), ["pending", "running", true]);
        assert.deepEqual(statusesById.get(secondChain.head.id), ["blocked", "running", false]);
      }),
    },
    {
      name: "returns empty array when no blocked jobs exist for chain ID",
      run: dynamicSyncAsync(function* ({ createStateAdapter }) {
        const stateAdapter = yield* resource(createStateAdapter());

        const [stateChain] = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.createJobs({
              txCtx,
              jobs: [
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "standalone",
                  input: null,
                  priority: 0,
                },
              ],
            }),
          ),
        );

        const result = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.unblockJobs({
              txCtx,
              blockedByChainIds: [stateChain.head.chainId],
            }),
          ),
        );

        assert.equal(result.length, 0);
      }),
    },
    {
      name: "returns the stored blocker rows for a blocker chain",
      run: dynamicSyncAsync(function* ({ createStateAdapter }) {
        const stateAdapter = yield* resource(createStateAdapter());

        const [blockerChain] = yield* step(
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
              ],
            }),
          ),
        );

        const [mainChain] = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.createJobs({
              txCtx,
              jobs: [
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "main",
                  input: null,
                  priority: 0,
                },
              ],
            }),
          ),
        );

        const traceContext = "00-test-span-123-01";

        yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.addJobsBlockers({
              txCtx,
              jobBlockers: [
                {
                  jobId: mainChain.head.id,
                  blockedByChainIds: [blockerChain.head.chainId],
                  blockerTraceContexts: [traceContext],
                },
              ],
            }),
          ),
        );

        const result = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.unblockJobs({
              txCtx,
              blockedByChainIds: [blockerChain.head.chainId],
            }),
          ),
        );

        assert.equal(result.length, 1);
        assert.equal(result[0].jobId, mainChain.head.id);
        assert.equal(result[0].blockedByChainId, blockerChain.head.chainId);
        assert.equal(result[0].index, 0);
        assert.deepEqual(result[0].traceContext, traceContext);
      }),
    },
    {
      name: "returns no blocker rows when nothing references the chain",
      run: dynamicSyncAsync(function* ({ createStateAdapter }) {
        const stateAdapter = yield* resource(createStateAdapter());

        const [stateChain] = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.createJobs({
              txCtx,
              jobs: [
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "standalone",
                  input: null,
                  priority: 0,
                },
              ],
            }),
          ),
        );

        const result = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.unblockJobs({
              txCtx,
              blockedByChainIds: [stateChain.head.chainId],
            }),
          ),
        );

        assert.equal(result.length, 0);
      }),
    },
    {
      name: "raises stale past scheduledAt to current time when unblocking, leaving the chain's dueSince",
      run: dynamicSyncAsync(function* ({ createStateAdapter }) {
        const stateAdapter = yield* resource(createStateAdapter());

        const past = new Date(Date.now() - 60 * 60 * 1000);

        const [blockerChain] = yield* step(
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
              ],
            }),
          ),
        );

        const [mainChain] = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.createJobs({
              txCtx,
              jobs: [
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "main",
                  input: null,
                  schedule: { at: past },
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
                { jobId: mainChain.head.id, blockedByChainIds: [blockerChain.head.chainId] },
              ],
            }),
          ),
        );

        yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.completeJobs({
              txCtx,
              jobs: [{ jobId: blockerChain.head.id, output: null }],
            }),
          ),
        );

        const result = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.unblockJobs({
              txCtx,
              blockedByChainIds: [blockerChain.head.chainId],
            }),
          ),
        );

        assert.equal(result.length, 1);
        const unblockedAt = result[0].job.scheduledAt.getTime();
        assert.ok(unblockedAt - past.getTime() > 30 * 60 * 1000);
        assert.ok(Math.abs(unblockedAt - Date.now()) < 60 * 1000);
        const [storedChain] = yield* step(stateAdapter.getChains({ chainIds: [mainChain.id] }));
        assert.equal(storedChain!.dueSince.getTime(), mainChain.dueSince.getTime());
      }),
    },
    {
      name: "preserves future scheduledAt when unblocking",
      run: dynamicSyncAsync(function* ({ createStateAdapter }) {
        const stateAdapter = yield* resource(createStateAdapter());

        const future = new Date(Date.now() + 60 * 60 * 1000);

        const [blockerChain] = yield* step(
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
              ],
            }),
          ),
        );

        const [mainChain] = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.createJobs({
              txCtx,
              jobs: [
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "main",
                  input: null,
                  schedule: { at: future },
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
                { jobId: mainChain.head.id, blockedByChainIds: [blockerChain.head.chainId] },
              ],
            }),
          ),
        );

        yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.completeJobs({
              txCtx,
              jobs: [{ jobId: blockerChain.head.id, output: null }],
            }),
          ),
        );

        const result = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.unblockJobs({
              txCtx,
              blockedByChainIds: [blockerChain.head.chainId],
            }),
          ),
        );

        assert.equal(result.length, 1);
        assert.equal(result[0].job.scheduledAt.getTime(), future.getTime());
      }),
    },
    {
      name: "unblocked job with stale past scheduledAt does not jump ahead of already-ready jobs",
      run: dynamicSyncAsync(function* ({ createStateAdapter }) {
        const stateAdapter = yield* resource(createStateAdapter());

        const worker = yield* step(
          stateAdapter.startWorker({
            workerId: stateAdapter.config.generateWorkerId(),
            typeNames: ["fairness-main"],
            concurrency: 1,
            leaseMs: 60_000,
          }),
        );
        const longPast = new Date(Date.now() - 60 * 60 * 1000);
        const recentPast = new Date(Date.now() - 60 * 1000);

        const [blockerChain] = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.createJobs({
              txCtx,
              jobs: [
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "fairness-blocker",
                  input: null,
                  priority: 0,
                },
              ],
            }),
          ),
        );

        const [blockedMainChain] = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.createJobs({
              txCtx,
              jobs: [
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "fairness-main",
                  input: { kind: "blocked-since-creation" },
                  schedule: { at: longPast },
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
                { jobId: blockedMainChain.head.id, blockedByChainIds: [blockerChain.head.chainId] },
              ],
            }),
          ),
        );

        const [readyMainChain] = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.createJobs({
              txCtx,
              jobs: [
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "fairness-main",
                  input: { kind: "ready" },
                  schedule: { at: recentPast },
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
              jobs: [{ jobId: blockerChain.head.id, output: null }],
            }),
          ),
        );

        yield* wait(sleep(10));

        yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.unblockJobs({
              txCtx,
              blockedByChainIds: [blockerChain.head.chainId],
            }),
          ),
        );

        const [first] = yield* step(
          stateAdapter.startJobAttempts({
            workerId: worker.id,
            workerToken: worker.token,
            batchLimits: { "fairness-main": 1 },
            limit: 1,
          }),
        );
        const [second] = yield* step(
          stateAdapter.startJobAttempts({
            workerId: worker.id,
            workerToken: worker.token,
            batchLimits: { "fairness-main": 1 },
            limit: 1,
          }),
        );

        assert.equal(first.id, readyMainChain.head.id);
        assert.equal(second.id, blockedMainChain.head.id);
      }),
    },
    {
      name: "returns blocker rows with a null trace context when none was stored",
      run: dynamicSyncAsync(function* ({ createStateAdapter }) {
        const stateAdapter = yield* resource(createStateAdapter());

        const [blockerChain] = yield* step(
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
              ],
            }),
          ),
        );

        const [mainChain] = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.createJobs({
              txCtx,
              jobs: [
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "main",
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
                { jobId: mainChain.head.id, blockedByChainIds: [blockerChain.head.chainId] },
              ],
            }),
          ),
        );

        const result = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.unblockJobs({
              txCtx,
              blockedByChainIds: [blockerChain.head.chainId],
            }),
          ),
        );

        assert.equal(result.length, 1);
        assert.equal(result[0].jobId, mainChain.head.id);
        assert.equal(result[0].traceContext, null);
      }),
    },
    {
      name: "completing a blocked job clears blocked so it never resurfaces",
      run: dynamicSyncAsync(function* ({ createStateAdapter }) {
        const stateAdapter = yield* resource(createStateAdapter());

        const [blockerChain] = yield* step(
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
              ],
            }),
          ),
        );

        const [mainChain] = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.createJobs({
              txCtx,
              jobs: [
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "main",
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
                { jobId: mainChain.head.id, blockedByChainIds: [blockerChain.head.chainId] },
              ],
            }),
          ),
        );

        yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.completeJobs({
              txCtx,
              jobs: [{ jobId: mainChain.head.id, output: "done" }],
            }),
          ),
        );

        const [completedJob] = yield* step(stateAdapter.getJobs({ jobIds: [mainChain.head.id] }));
        assert.equal(completedJob!.status, "completed");

        yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.completeJobs({
              txCtx,
              jobs: [{ jobId: blockerChain.head.id, output: null }],
            }),
          ),
        );

        const result = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.unblockJobs({
              txCtx,
              blockedByChainIds: [blockerChain.head.chainId],
            }),
          ),
        );

        assert.equal(result.length, 1);
        assert.equal(result[0].jobId, mainChain.head.id);
        assert.equal(result[0].job.status, "completed");
        assert.equal(result[0].unblocked, false);
        assert.notEqual(result[0].job.completedAt, null);

        const [job] = yield* step(stateAdapter.getJobs({ jobIds: [mainChain.head.id] }));
        assert.equal(job!.status, "completed");
        assert.notEqual(job!.completedAt, null);
      }),
    },
    {
      name: "counts down a pending dependent scheduled later, keeping its scheduledAt, and the worker claims it once due",
      run: dynamicSyncAsync(function* ({ createStateAdapter }) {
        const stateAdapter = yield* resource(createStateAdapter());

        const worker = yield* step(
          stateAdapter.startWorker({
            workerId: stateAdapter.config.generateWorkerId(),
            typeNames: ["later-main"],
            concurrency: 1,
            leaseMs: 60_000,
          }),
        );
        const later = new Date(Date.now() + 60_000);
        const [firstBlocker, secondBlocker, mainChain] = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.createJobs({
              txCtx,
              jobs: [
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "later-blocker",
                  input: null,
                  priority: 0,
                },
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "later-blocker",
                  input: null,
                  priority: 0,
                },
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "later-main",
                  input: null,
                  priority: 0,
                  schedule: { at: later },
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
                { jobId: mainChain.id, blockedByChainIds: [firstBlocker.id, secondBlocker.id] },
              ],
            }),
          ),
        );

        const completeAndUnblock = (blockerChainId: string) =>
          stateAdapter.withTransaction((txCtx) =>
            runInModeOf(
              stateAdapter,
              syncAsync(function* () {
                yield* step(
                  stateAdapter.completeJobs({
                    txCtx,
                    jobs: [{ jobId: blockerChainId, output: null }],
                  }),
                );
                return yield* step(
                  stateAdapter.unblockJobs({ txCtx, blockedByChainIds: [blockerChainId] }),
                );
              }),
            ),
          );

        const [first] = yield* step(completeAndUnblock(firstBlocker.id));
        assert.equal(first.job.status, "pending");
        assert.equal(first.unblocked, false);

        const [second] = yield* step(completeAndUnblock(secondBlocker.id));
        assert.equal(second.job.status, "pending");
        assert.equal(second.job.chain.status, "pending");
        assert.equal(second.unblocked, false);
        assert.equal(second.job.scheduledAt.getTime(), later.getTime());

        yield* step(
          stateAdapter.rescheduleJobs({
            jobs: [{ jobId: mainChain.id, schedule: { afterMs: 0 } }],
          }),
        );
        const [claimed] = yield* step(
          stateAdapter.startJobAttempts({
            batchLimits: { "later-main": 1 },
            workerId: worker.id,
            workerToken: worker.token,
            limit: 1,
          }),
        );
        assert.equal(claimed.id, mainChain.id);
        assert.equal(claimed.status, "running");
        assert.equal(claimed.chain.status, "running");
      }),
    },
    {
      name: "counts down a claimed running dependent, leaving it running",
      run: dynamicSyncAsync(function* ({ createStateAdapter }) {
        const stateAdapter = yield* resource(createStateAdapter());

        const worker = yield* step(
          stateAdapter.startWorker({
            workerId: stateAdapter.config.generateWorkerId(),
            typeNames: ["claimed-main"],
            concurrency: 1,
            leaseMs: 60_000,
          }),
        );
        const [blockerChain, mainChain] = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.createJobs({
              txCtx,
              jobs: [
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "claimed-blocker",
                  input: null,
                  priority: 0,
                },
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "claimed-main",
                  input: null,
                  priority: 0,
                  schedule: { at: new Date(Date.now() + 60_000) },
                },
              ],
            }),
          ),
        );
        yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.addJobsBlockers({
              txCtx,
              jobBlockers: [{ jobId: mainChain.id, blockedByChainIds: [blockerChain.id] }],
            }),
          ),
        );
        yield* step(
          stateAdapter.rescheduleJobs({
            jobs: [{ jobId: mainChain.id, schedule: { afterMs: 0 } }],
          }),
        );
        const [claimed] = yield* step(
          stateAdapter.startJobAttempts({
            batchLimits: { "claimed-main": 1 },
            workerId: worker.id,
            workerToken: worker.token,
            limit: 1,
          }),
        );
        assert.equal(claimed.status, "running");

        const [entry] = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            runInModeOf(
              stateAdapter,
              syncAsync(function* () {
                yield* step(
                  stateAdapter.completeJobs({
                    txCtx,
                    jobs: [{ jobId: blockerChain.id, output: null }],
                  }),
                );
                return yield* step(
                  stateAdapter.unblockJobs({ txCtx, blockedByChainIds: [blockerChain.id] }),
                );
              }),
            ),
          ),
        );
        assert.equal(entry.jobId, mainChain.id);
        assert.equal(entry.unblocked, false);
        assert.equal(entry.job.status, "running");
        assert.equal(entry.job.attemptToken, claimed.attemptToken);
        assert.equal(entry.job.chain.status, "running");
      }),
    },
  ],
};

export const unblockJobsConcurrentTransactionsGroup: ConformanceGroup<StateAdapterConformanceContext> =
  {
    name: "unblockJobs",
    cases: [
      {
        name: "concurrent completions of 16 blocker chains in 8 lanes unblock each of 200 dependents exactly when its last blocker completes",
        run: async ({ createStateAdapter }) => {
          await using stateAdapter = await createStateAdapter();
          const blockerChains = await stateAdapter.withTransaction(async (txCtx) =>
            stateAdapter.createJobs({
              txCtx,
              jobs: Array.from({ length: 16 }, (_, index) => ({
                id: stateAdapter.config.generateJobId(),
                typeName: "fan-in-blocker",
                input: { index },
                priority: 0,
              })),
            }),
          );
          const dependents = await stateAdapter.withTransaction(async (txCtx) =>
            stateAdapter.createJobs({
              txCtx,
              jobs: Array.from({ length: 200 }, (_, index) => ({
                id: stateAdapter.config.generateJobId(),
                typeName: "fan-in-dependent",
                input: { index },
                priority: 0,
              })),
            }),
          );
          const blockerIndexes = (dependentIndex: number) =>
            [0, 3, 7, 12].map((offset) => (dependentIndex + offset) % 16);
          await stateAdapter.withTransaction(async (txCtx) =>
            stateAdapter.addJobsBlockers({
              txCtx,
              jobBlockers: dependents.map((dependent, dependentIndex) => ({
                jobId: dependent.head.id,
                blockedByChainIds: blockerIndexes(dependentIndex).map(
                  (blockerIndex) => blockerChains[blockerIndex].head.chainId,
                ),
              })),
            }),
          );

          const complete = async (blockerIndex: number) => {
            const blocker = blockerChains[blockerIndex].head;
            await stateAdapter.withTransaction(async (txCtx) => {
              await stateAdapter.completeJobs({
                txCtx,
                jobs: [{ jobId: blocker.id, output: null }],
              });
              await stateAdapter.unblockJobs({ txCtx, blockedByChainIds: [blocker.chainId] });
            });
          };
          const completeInLanes = async (blockerIndexesToComplete: number[]) => {
            const failed: number[] = [];
            await Promise.all(
              Array.from({ length: 8 }, async (_, lane) => {
                for (const blockerIndex of blockerIndexesToComplete.filter(
                  (_, position) => position % 8 === lane,
                )) {
                  await complete(blockerIndex).catch(() => {
                    failed.push(blockerIndex);
                  });
                }
              }),
            );
            for (const blockerIndex of failed) await complete(blockerIndex);
          };
          const statuses = async () =>
            (
              await stateAdapter.getJobs({
                jobIds: dependents.map((dependent) => dependent.head.id),
              })
            ).map((job) => job?.status);

          await completeInLanes([0, 1, 2, 3, 4, 5, 6, 7]);
          assert.deepEqual(
            await statuses(),
            dependents.map((_, dependentIndex) =>
              blockerIndexes(dependentIndex).every((blockerIndex) => blockerIndex < 8)
                ? "pending"
                : "blocked",
            ),
          );

          await completeInLanes([8, 9, 10, 11, 12, 13, 14, 15]);
          assert.deepEqual(
            await statuses(),
            dependents.map(() => "pending"),
          );
        },
      },
      {
        name: "unblocks a dependent whose blocker was added before the chain completed, without a caller pre-lock",
        run: async ({ createStateAdapter }) => {
          await using stateAdapter = await createStateAdapter();

          const [{ id: chainId }] = await stateAdapter.withTransaction((txCtx) =>
            stateAdapter.createJobs({
              txCtx,
              jobs: [
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "race-add-first",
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
                  typeName: "race-add-first:step",
                  input: null,
                  continueFromId: chainId,
                },
              ],
            }),
          );

          const added = Promise.withResolvers<void>();
          const adderGate = Promise.withResolvers<void>();
          const adderTx = stateAdapter.withTransaction(async (txCtx) => {
            const [blockerChain] = await stateAdapter.getChains({
              txCtx,
              chainIds: [chainId],
              lock: "exclusive",
            });
            assert.equal(blockerChain!.status, "running");
            const [dependent] = await stateAdapter.createJobs({
              txCtx,
              jobs: [
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "race-add-first:dependent",
                  input: null,
                  priority: 0,
                },
              ],
            });
            const [blocked] = await stateAdapter.addJobsBlockers({
              txCtx,
              jobBlockers: [{ jobId: dependent.id, blockedByChainIds: [chainId] }],
            });
            assert.equal(blocked.status, "blocked");
            added.resolve();
            await adderGate.promise;
            return dependent;
          });
          await added.promise;

          const completerTx = stateAdapter.withTransaction(async (txCtx) => {
            const [completed] = await stateAdapter.completeJobs({
              txCtx,
              jobs: [{ jobId: continued!.continuation.id, output: null }],
            });
            assert.notEqual(completed, undefined);
            return stateAdapter.unblockJobs({ txCtx, blockedByChainIds: [chainId] });
          });
          await sleep(LOCK_BLOCK_OBSERVATION_MS);
          adderGate.resolve();
          const dependent = await adderTx;
          const unblocked = await completerTx;

          assert.deepEqual(
            unblocked.map((entry) => entry.job.id),
            [dependent.id],
          );
          const [unblockedDependent] = await stateAdapter.getJobs({ jobIds: [dependent.id] });
          assert.equal(unblockedDependent!.status, "pending");
          const [chain] = await stateAdapter.getChains({ chainIds: [chainId] });
          assert.equal(chain!.status, "completed");
        },
      },
      {
        name: "leaves a dependent pending when its blocker completed before the blocker was added, without a caller pre-lock",
        run: async ({ createStateAdapter }) => {
          await using stateAdapter = await createStateAdapter();

          const [{ id: chainId }] = await stateAdapter.withTransaction((txCtx) =>
            stateAdapter.createJobs({
              txCtx,
              jobs: [
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "race-complete-first",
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
                  typeName: "race-complete-first:step",
                  input: null,
                  continueFromId: chainId,
                },
              ],
            }),
          );

          const completed = Promise.withResolvers<void>();
          const completerGate = Promise.withResolvers<void>();
          const completerTx = stateAdapter.withTransaction(async (txCtx) => {
            const [completedJob] = await stateAdapter.completeJobs({
              txCtx,
              jobs: [{ jobId: continued!.continuation.id, output: null }],
            });
            assert.notEqual(completedJob, undefined);
            assert.deepEqual(
              await stateAdapter.unblockJobs({ txCtx, blockedByChainIds: [chainId] }),
              [],
            );
            completed.resolve();
            await completerGate.promise;
          });
          await completed.promise;

          const adderTx = stateAdapter.withTransaction(async (txCtx) => {
            const [blockerChain] = await stateAdapter.getChains({
              txCtx,
              chainIds: [chainId],
              lock: "exclusive",
            });
            assert.equal(blockerChain!.status, "completed");
            const [dependent] = await stateAdapter.createJobs({
              txCtx,
              jobs: [
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "race-complete-first:dependent",
                  input: null,
                  priority: 0,
                },
              ],
            });
            const [withBlockers] = await stateAdapter.addJobsBlockers({
              txCtx,
              jobBlockers: [{ jobId: dependent.id, blockedByChainIds: [chainId] }],
            });
            assert.equal(withBlockers.status, "pending");
            return dependent;
          });
          await sleep(LOCK_BLOCK_OBSERVATION_MS);
          completerGate.resolve();
          await completerTx;
          const dependent = await adderTx;

          const [pendingDependent] = await stateAdapter.getJobs({ jobIds: [dependent.id] });
          assert.equal(pendingDependent!.status, "pending");
          const [blockers] = await stateAdapter.getJobsBlockers({ jobIds: [dependent.id] });
          assert.deepEqual(
            blockers.map((blocker) => blocker.id),
            [chainId],
          );
        },
      },
      {
        name: "unblocking a continuation waits on the head a locked tail read holds, and neither retries",
        run: async ({ createStateAdapter }) => {
          await using stateAdapter = await createStateAdapter();

          const [blockerChain, dependentChain] = await stateAdapter.withTransaction((txCtx) =>
            stateAdapter.createJobs({
              txCtx,
              jobs: [
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "unblock-vs-read-blocker",
                  input: null,
                  priority: 0,
                },
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "unblock-vs-read-dependent",
                  input: null,
                  priority: 0,
                },
              ],
            }),
          );
          const continuationId = await stateAdapter.withTransaction(async (txCtx) => {
            const [continued] = await stateAdapter.continueJobs({
              txCtx,
              jobs: [
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "unblock-vs-read-dependent-step2",
                  continueFromId: dependentChain.head.id,
                  input: null,
                },
              ],
            });
            await stateAdapter.addJobsBlockers({
              txCtx,
              jobBlockers: [
                {
                  jobId: continued!.continuation.id,
                  blockedByChainIds: [blockerChain.id],
                },
              ],
            });
            return continued!.continuation.id;
          });

          const headLocked = Promise.withResolvers<void>();
          const readerGate = Promise.withResolvers<void>();
          let readerTries = 0;
          const reader = stateAdapter.withTransaction(async (txCtx) => {
            readerTries++;
            await stateAdapter.getChains({
              txCtx,
              chainIds: [dependentChain.id],
              lock: "exclusive",
            });
            headLocked.resolve();
            await readerGate.promise;
            return stateAdapter.getChainTails({
              txCtx,
              chainIds: [dependentChain.id],
              lock: "exclusive",
            });
          });
          await headLocked.promise;

          let unblockTries = 0;
          let unblockSettled = false;
          const unblock = Promise.resolve(
            stateAdapter.withTransaction(async (txCtx) => {
              unblockTries++;
              await stateAdapter.completeJobs({
                txCtx,
                jobs: [{ jobId: blockerChain.head.id, output: null }],
              });
              return stateAdapter.unblockJobs({ txCtx, blockedByChainIds: [blockerChain.id] });
            }),
          ).finally(() => {
            unblockSettled = true;
          });

          try {
            await sleep(LOCK_BLOCK_OBSERVATION_MS);
            assert.equal(unblockSettled, false);
          } finally {
            readerGate.resolve();
          }
          const [tail] = await reader;
          const dependents = await unblock;
          assert.equal(tail!.id, continuationId);
          assert.equal(tail!.status, "blocked");
          assert.deepEqual(
            dependents.map((dependent) => dependent.job.id),
            [continuationId],
          );
          assert.deepEqual([readerTries, unblockTries], [1, 1]);
          const [chain] = await stateAdapter.getChains({ chainIds: [dependentChain.id] });
          assert.equal(chain!.status, "running");
        },
      },
      {
        name: "two batches whose completed chains share dependents in crossing order unblock both dependents",
        run: async ({ createStateAdapter }) => {
          await using stateAdapter = await createStateAdapter();

          const [firstDependent, secondDependent, ...blockerChains] =
            await stateAdapter.withTransaction((txCtx) =>
              stateAdapter.createJobs({
                txCtx,
                jobs: [0, 1, 2, 3, 4, 5].map((index) => ({
                  id: stateAdapter.config.generateJobId(),
                  typeName: index < 2 ? "crossing-dependent" : "crossing-blocker",
                  input: null,
                  priority: 0 as const,
                })),
              }),
            );
          const [blockerA, blockerB, blockerC, blockerD] = blockerChains;
          await stateAdapter.withTransaction((txCtx) =>
            stateAdapter.addJobsBlockers({
              txCtx,
              jobBlockers: [
                { jobId: firstDependent.head.id, blockedByChainIds: [blockerA.id, blockerD.id] },
                { jobId: secondDependent.head.id, blockedByChainIds: [blockerB.id, blockerC.id] },
              ],
            }),
          );

          const firstCompleted = Promise.withResolvers<void>();
          const secondCompleted = Promise.withResolvers<void>();
          const completeBatch = async (
            batch: (typeof blockerChains)[number][],
            completed: PromiseWithResolvers<void>,
            otherCompleted: PromiseWithResolvers<void>,
          ) =>
            stateAdapter.withTransaction(async (txCtx) => {
              await stateAdapter.completeJobs({
                txCtx,
                jobs: batch.map((chain) => ({ jobId: chain.head.id, output: null })),
              });
              completed.resolve();
              await raceWithSleep(otherCompleted.promise, LOCK_BLOCK_OBSERVATION_MS);
              return stateAdapter.unblockJobs({
                txCtx,
                blockedByChainIds: batch.map((chain) => chain.id),
              });
            });

          await Promise.all([
            completeBatch([blockerA, blockerB], firstCompleted, secondCompleted),
            completeBatch([blockerC, blockerD], secondCompleted, firstCompleted),
          ]);

          const dependents = await stateAdapter.getJobs({
            jobIds: [firstDependent.head.id, secondDependent.head.id],
          });
          assert.deepEqual(
            dependents.map((job) => [job!.status, job!.chain.status]),
            [
              ["pending", "running"],
              ["pending", "running"],
            ],
          );
        },
      },
      {
        name: "leaves out a dependent whose chain was deleted while unblocking waited on its head",
        run: async ({ createStateAdapter }) => {
          await using stateAdapter = await createStateAdapter();

          const [blockerChain, dependentChain] = await stateAdapter.withTransaction((txCtx) =>
            stateAdapter.createJobs({
              txCtx,
              jobs: ["deleted-dependent-blocker", "deleted-dependent"].map((typeName) => ({
                id: stateAdapter.config.generateJobId(),
                typeName,
                input: null,
                priority: 0 as const,
              })),
            }),
          );
          await stateAdapter.withTransaction((txCtx) =>
            stateAdapter.addJobsBlockers({
              txCtx,
              jobBlockers: [
                { jobId: dependentChain.head.id, blockedByChainIds: [blockerChain.id] },
              ],
            }),
          );

          const deleted = Promise.withResolvers<void>();
          const deleterGate = Promise.withResolvers<void>();
          const deleter = stateAdapter.withTransaction(async (txCtx) => {
            await stateAdapter.deleteChains({ txCtx, chainIds: [dependentChain.id] });
            deleted.resolve();
            await deleterGate.promise;
          });
          await deleted.promise;

          let unblockSettled = false;
          const unblock = Promise.resolve(
            stateAdapter.withTransaction(async (txCtx) => {
              await stateAdapter.completeJobs({
                txCtx,
                jobs: [{ jobId: blockerChain.head.id, output: null }],
              });
              return stateAdapter.unblockJobs({ txCtx, blockedByChainIds: [blockerChain.id] });
            }),
          ).finally(() => {
            unblockSettled = true;
          });

          try {
            await sleep(LOCK_BLOCK_OBSERVATION_MS);
            assert.equal(unblockSettled, false);
          } finally {
            deleterGate.resolve();
          }
          await deleter;
          assert.deepEqual(await unblock, []);
        },
      },
    ],
  };

export const unblockJobsConcurrentTransactionsTwoConnectionGroup: ConformanceGroup<StateAdapterConformanceContext> =
  {
    name: "unblockJobs",
    cases: [
      {
        name: "concurrent blocker chain completions unblock all jobs sharing those blockers",
        run: async ({ createStateAdapter }) => {
          await using stateAdapter = await createStateAdapter();
          const blockerCount = 5;
          const mainCount = 5;

          const blockerJobs = (
            await stateAdapter.withTransaction((txCtx) =>
              stateAdapter.createJobs({
                txCtx,
                jobs: Array.from({ length: blockerCount }, (_, index) => ({
                  id: stateAdapter.config.generateJobId(),
                  typeName: "shared-blocker",
                  input: { index },
                  priority: 0,
                })),
              }),
            )
          ).map((r) => r.head);

          const mainJobs = (
            await stateAdapter.withTransaction((txCtx) =>
              stateAdapter.createJobs({
                txCtx,
                jobs: Array.from({ length: mainCount }, (_, index) => ({
                  id: stateAdapter.config.generateJobId(),
                  typeName: "shared-main",
                  input: { index },
                  priority: 0,
                })),
              }),
            )
          ).map((r) => r.head);

          await stateAdapter.withTransaction((txCtx) =>
            stateAdapter.addJobsBlockers({
              txCtx,
              jobBlockers: mainJobs.map((main) => ({
                jobId: main.id,
                blockedByChainIds: blockerJobs.map((b) => b.chainId),
              })),
            }),
          );

          let readyCount = 0;
          const allReady = Promise.withResolvers<void>();
          const release = Promise.withResolvers<void>();

          const allDone = Promise.all(
            blockerJobs.map(async (blocker) =>
              stateAdapter.withTransaction(async (txCtx) => {
                readyCount++;
                if (readyCount === blockerCount) allReady.resolve();
                await release.promise;
                await stateAdapter.completeJobs({
                  txCtx,
                  jobs: [{ jobId: blocker.id, output: null }],
                });
                await stateAdapter.unblockJobs({ txCtx, blockedByChainIds: [blocker.chainId] });
              }),
            ),
          );

          await allReady.promise;
          release.resolve();
          await allDone;

          const finalStates = await Promise.all(
            mainJobs.map(async (main) => stateAdapter.getJobs({ jobIds: [main.id] })),
          );

          const stranded = finalStates.filter(([job]) => job?.status === "blocked");
          assert.equal(stranded.length, 0);
        },
      },
    ],
  };

import assert from "node:assert/strict";

import { assertRejects } from "@queuert/helpers/assert-rejects";
import { raceWithSleep, sleep } from "@queuert/helpers/sleep";
import { dynamicSyncAsync, syncAsync, resource, step } from "@queuert/sync-async";

import { runInModeOf } from "../../conformance/adapters.ts";
import type { ConformanceGroup } from "../../conformance/runner.ts";
import type { LockWaitConformanceContext, StateAdapterConformanceContext } from "../types.ts";

const LOCK_BLOCK_OBSERVATION_MS = 100;

export const deleteChainsGroup: ConformanceGroup<StateAdapterConformanceContext> = {
  name: "deleteChains",
  cases: [
    {
      name: "deletes all jobs in the given chains",
      run: dynamicSyncAsync(function* ({ createStateAdapter }) {
        const stateAdapter = yield* resource(createStateAdapter());

        const [stateChain] = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.createJobs({
              txCtx,
              jobs: [
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "delete-test",
                  input: null,
                  priority: 0,
                },
              ],
            }),
          ),
        );

        const [deleted] = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.deleteChains({
              txCtx,
              chainIds: [stateChain.head.chainId],
            }),
          ),
        );
        assert.equal(deleted!.referenced, false);

        const deletedChain = deleted!;
        assert.equal(deletedChain.id, stateChain.id);
        assert.equal(deletedChain.head.id, stateChain.head.id);
        assert.equal(deletedChain.tail, undefined);
        assert.deepEqual(yield* step(stateAdapter.getJobs({ jobIds: [stateChain.head.id] })), [
          undefined,
        ]);
      }),
    },
    {
      name: "does not delete jobs from other chains",
      run: dynamicSyncAsync(function* ({ createStateAdapter }) {
        const stateAdapter = yield* resource(createStateAdapter());

        const [chainA] = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.createJobs({
              txCtx,
              jobs: [
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "chain-a",
                  input: null,
                  priority: 0,
                },
              ],
            }),
          ),
        );

        const [chainB] = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.createJobs({
              txCtx,
              jobs: [
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "chain-b",
                  input: null,
                  priority: 0,
                },
              ],
            }),
          ),
        );

        yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.deleteChains({
              txCtx,
              chainIds: [chainA.head.chainId],
            }),
          ),
        );

        assert.deepEqual(yield* step(stateAdapter.getJobs({ jobIds: [chainA.head.id] })), [
          undefined,
        ]);
        const [jobB] = yield* step(stateAdapter.getJobs({ jobIds: [chainB.head.id] }));
        assert.equal(jobB?.id, chainB.head.id);
      }),
    },
    {
      name: "deletes every job of a multi-job chain and reports its continuation as the tail",
      run: dynamicSyncAsync(function* ({ createStateAdapter }) {
        const stateAdapter = yield* resource(createStateAdapter());

        const [stateChain] = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.createJobs({
              txCtx,
              jobs: [
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "delete-multi",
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
                  typeName: "delete-multi-step",
                  continueFromId: stateChain.id,
                  input: null,
                },
              ],
            }),
          ),
        );
        const continuationId = continued!.continuation.id;

        const [deleted] = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.deleteChains({ txCtx, chainIds: [stateChain.id] }),
          ),
        );

        const deletedChain = deleted!;
        assert.equal(deletedChain.id, stateChain.id);
        assert.equal(deletedChain.head.id, stateChain.id);
        assert.equal(deletedChain.tail?.id, continuationId);
        assert.deepEqual(
          yield* step(stateAdapter.getJobs({ jobIds: [stateChain.id, continuationId] })),
          [undefined, undefined],
        );
        const chainJobs = yield* step(
          stateAdapter.listChainJobs({
            chainId: stateChain.id,
            orderDirection: "asc",
            page: { limit: 10 },
          }),
        );
        assert.deepEqual(chainJobs.items, []);
      }),
    },
    {
      name: "deleting a dependent chain alone releases its blocker references, so completing the blocker unblocks nothing",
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
              jobBlockers: [{ jobId: mainChain.id, blockedByChainIds: [blockerChain.id] }],
            }),
          ),
        );

        const [deletedMain] = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.deleteChains({ txCtx, chainIds: [mainChain.id] }),
          ),
        );
        assert.equal(deletedMain!.id, mainChain.id);

        const blockedJobs = yield* step(
          stateAdapter.listBlockedJobs({
            chainId: blockerChain.id,
            orderDirection: "desc",
            page: { limit: 10 },
          }),
        );
        assert.deepEqual(blockedJobs.items, []);
        assert.deepEqual(
          yield* step(
            stateAdapter.withTransaction((txCtx) =>
              runInModeOf(
                stateAdapter,
                syncAsync(function* () {
                  yield* step(
                    stateAdapter.completeJobs({
                      txCtx,
                      jobs: [{ jobId: blockerChain.head.id, output: null }],
                    }),
                  );
                  return yield* step(
                    stateAdapter.unblockJobs({ txCtx, blockedByChainIds: [blockerChain.id] }),
                  );
                }),
              ),
            ),
          ),
          [],
        );

        const [deletedBlocker] = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.deleteChains({ txCtx, chainIds: [blockerChain.id] }),
          ),
        );
        assert.equal(deletedBlocker!.referenced, false);
        assert.equal(deletedBlocker!.id, blockerChain.id);
      }),
    },
    {
      name: "deletes a blocker chain together with the chain that waits on it",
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

        const results = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.deleteChains({
              txCtx,
              chainIds: [mainChain.head.chainId, blockerChain.head.chainId],
            }),
          ),
        );

        assert.equal(results.length, 2);
        assert.deepEqual(
          results.map((chain) => chain!.referenced),
          [false, false],
        );
        assert.equal(results[0]!.id, mainChain.id);
        assert.equal(results[1]!.id, blockerChain.id);
        assert.deepEqual(
          yield* step(stateAdapter.getJobs({ jobIds: [mainChain.id, blockerChain.id] })),
          [undefined, undefined],
        );
      }),
    },
    {
      name: "deletes a repeated id once, reporting it at every position, and rolls back cleanly",
      run: dynamicSyncAsync(function* ({ createStateAdapter }) {
        const stateAdapter = yield* resource(createStateAdapter());

        const worker = yield* step(
          stateAdapter.startWorker({
            workerId: stateAdapter.config.generateWorkerId(),
            typeNames: ["delete-repeated:step"],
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
                  typeName: "delete-repeated",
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
                  typeName: "delete-repeated:step",
                  continueFromId: stateChain.id,
                  input: null,
                },
              ],
            }),
          ),
        );
        const continuationId = continued!.continuation.id;

        yield* step(
          assertRejects(
            () =>
              stateAdapter.withTransaction((txCtx) =>
                runInModeOf(
                  stateAdapter,
                  syncAsync(function* () {
                    const results = yield* step(
                      stateAdapter.deleteChains({
                        txCtx,
                        chainIds: [stateChain.id, stateChain.id],
                      }),
                    );
                    assert.deepEqual(
                      results.map((result) => result!.id),
                      [stateChain.id, stateChain.id],
                    );
                    throw new Error("rollback after deleting a repeated id");
                  }),
                ),
              ),
            /rollback after deleting a repeated id/,
          ),
        );

        const runningChains = yield* step(
          stateAdapter.listChains({
            typeName: "delete-repeated",
            status: "running",
            orderBy: "createdAt",
            orderDirection: "asc",
            page: { limit: 10 },
          }),
        );
        assert.deepEqual(
          runningChains.items.map((chain) => chain.id),
          [stateChain.id],
        );
        assert.deepEqual(
          yield* step(
            stateAdapter.countChains({
              filters: [
                { typeName: "delete-repeated", status: "running", orderBy: "createdAt" },
                { typeName: "delete-repeated", status: "completed", orderBy: "completedAt" },
              ],
            }),
          ),
          [
            { count: 1, hasMore: false },
            { count: 0, hasMore: false },
          ],
        );
        assert.deepEqual(
          yield* step(
            stateAdapter.countJobs({
              filters: [
                { typeName: "delete-repeated:step", status: "blocked", orderBy: "createdAt" },
                { typeName: "delete-repeated:step", status: "pending", orderBy: "createdAt" },
                { typeName: "delete-repeated:step", status: "running", orderBy: "createdAt" },
                { typeName: "delete-repeated:step", status: "completed", orderBy: "completedAt" },
              ],
            }),
          ),
          [
            { count: 0, hasMore: false },
            { count: 1, hasMore: false },
            { count: 0, hasMore: false },
            { count: 0, hasMore: false },
          ],
        );

        const acquired = yield* step(
          stateAdapter.startJobAttempts({
            workerId: worker.id,
            workerToken: worker.token,
            batchLimits: { "delete-repeated:step": 1 },
            limit: 2,
          }),
        );
        assert.deepEqual(
          acquired.map((job) => job.id),
          [continuationId],
        );

        const results = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.deleteChains({ txCtx, chainIds: [stateChain.id, stateChain.id] }),
          ),
        );
        assert.deepEqual(
          results.map((result) => result!.id),
          [stateChain.id, stateChain.id],
        );
        assert.deepEqual(
          yield* step(stateAdapter.getJobs({ jobIds: [stateChain.id, continuationId] })),
          [undefined, undefined],
        );
      }),
    },
    {
      name: "reports undefined for a missing id and deletes the rest",
      run: dynamicSyncAsync(function* ({ createStateAdapter }) {
        const stateAdapter = yield* resource(createStateAdapter());

        const [stateChain] = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.createJobs({
              txCtx,
              jobs: [
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "delete-missing",
                  input: null,
                  priority: 0,
                },
              ],
            }),
          ),
        );
        const missingId = stateAdapter.config.generateJobId();

        const [deleted, missing] = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.deleteChains({ txCtx, chainIds: [stateChain.id, missingId] }),
          ),
        );

        assert.equal(deleted!.id, stateChain.id);
        assert.equal(missing, undefined);
        assert.deepEqual(yield* step(stateAdapter.getJobs({ jobIds: [stateChain.id] })), [
          undefined,
        ]);
      }),
    },
    {
      name: "reports undefined for a continuation id and deletes nothing",
      run: dynamicSyncAsync(function* ({ createStateAdapter }) {
        const stateAdapter = yield* resource(createStateAdapter());

        const [stateChain] = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.createJobs({
              txCtx,
              jobs: [
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "delete-continuation-id",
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
                  typeName: "delete-continuation-id:step",
                  continueFromId: stateChain.id,
                  input: null,
                },
              ],
            }),
          ),
        );
        const continuationId = continued!.continuation.id;

        const [result] = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.deleteChains({ txCtx, chainIds: [continuationId] }),
          ),
        );

        assert.equal(result, undefined);
        const jobs = yield* step(stateAdapter.getJobs({ jobIds: [stateChain.id, continuationId] }));
        assert.deepEqual(
          jobs.map((job) => job?.id),
          [stateChain.id, continuationId],
        );
      }),
    },
    {
      name: "refuses a chain a job outside the call waits on, deleting nothing, until its last dependent is deleted",
      run: dynamicSyncAsync(function* ({ createStateAdapter }) {
        const stateAdapter = yield* resource(createStateAdapter());

        const [blockerChain, firstDependent, secondDependent] = yield* step(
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
                { jobId: firstDependent.head.id, blockedByChainIds: [blockerChain.id] },
                {
                  jobId: secondDependent.head.id,
                  blockedByChainIds: [blockerChain.id, blockerChain.id],
                },
              ],
            }),
          ),
        );

        const refused = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.deleteChains({ txCtx, chainIds: [blockerChain.id, firstDependent.id] }),
          ),
        );
        assert.deepEqual(
          refused.map((chain) => [chain!.id, chain!.referenced]),
          [
            [blockerChain.id, true],
            [firstDependent.id, false],
          ],
        );
        assert.deepEqual(
          (yield* step(stateAdapter.getJobs({ jobIds: [blockerChain.id, firstDependent.id] }))).map(
            (job) => job?.id,
          ),
          [blockerChain.id, firstDependent.id],
        );

        yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.deleteChains({ txCtx, chainIds: [firstDependent.id] }),
          ),
        );
        const [stillReferenced] = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.deleteChains({ txCtx, chainIds: [blockerChain.id] }),
          ),
        );
        assert.equal(stillReferenced!.referenced, true);

        yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.deleteChains({ txCtx, chainIds: [secondDependent.id] }),
          ),
        );
        const [deleted] = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.deleteChains({ txCtx, chainIds: [blockerChain.id] }),
          ),
        );
        assert.equal(deleted!.referenced, false);
        assert.equal(deleted!.id, blockerChain.id);
        assert.deepEqual(yield* step(stateAdapter.getJobs({ jobIds: [blockerChain.id] })), [
          undefined,
        ]);
      }),
    },
    {
      name: "refuses a chain a continuation outside the call waits on",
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
        const [continued] = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.continueJobs({
              txCtx,
              jobs: [
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "dependent",
                  input: null,
                  continueFromId: dependentChain.head.id,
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
                { jobId: continued!.continuation.id, blockedByChainIds: [blockerChain.id] },
              ],
            }),
          ),
        );

        const [refused] = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.deleteChains({ txCtx, chainIds: [blockerChain.id] }),
          ),
        );
        assert.equal(refused!.referenced, true);

        yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.deleteChains({ txCtx, chainIds: [dependentChain.id] }),
          ),
        );
        const [deleted] = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.deleteChains({ txCtx, chainIds: [blockerChain.id] }),
          ),
        );
        assert.equal(deleted!.referenced, false);
      }),
    },
    {
      name: "keeps a reference when the dependent's delete rolls back",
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
          assertRejects(
            () =>
              stateAdapter.withTransaction((txCtx) =>
                runInModeOf(
                  stateAdapter,
                  syncAsync(function* () {
                    yield* step(
                      stateAdapter.deleteChains({ txCtx, chainIds: [dependentChain.id] }),
                    );
                    throw new Error("Intentional rollback");
                  }),
                ),
              ),
            /Intentional rollback/,
          ),
        );

        const [refused] = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.deleteChains({ txCtx, chainIds: [blockerChain.id] }),
          ),
        );
        assert.equal(refused!.referenced, true);
      }),
    },
    {
      name: "deletes the chains of a deduplication key one at a time, and a create under the key after the last delete is not deduplicated",
      run: dynamicSyncAsync(function* ({ createStateAdapter }) {
        const stateAdapter = yield* resource(createStateAdapter());
        const createUnderKey = (typeName: string) =>
          stateAdapter.withTransaction((txCtx) =>
            runInModeOf(
              stateAdapter,
              syncAsync(function* () {
                yield* step(
                  stateAdapter.lockIdentityKeys({ txCtx, identityKeys: ["delete-identity"] }),
                );
                const [chain] = yield* step(
                  stateAdapter.createJobs({
                    txCtx,
                    jobs: [
                      {
                        id: stateAdapter.config.generateJobId(),
                        typeName,
                        input: null,
                        deduplication: { key: "delete-identity", scope: "any" },
                        priority: 0,
                      },
                    ],
                  }),
                );
                return chain;
              }),
            ),
          );

        const firstChain = yield* step(createUnderKey("delete-identity-a"));
        const secondChain = yield* step(createUnderKey("delete-identity-b"));

        const [deletedFirst] = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.deleteChains({ txCtx, chainIds: [firstChain.id] }),
          ),
        );
        assert.equal(deletedFirst!.identityKey, "delete-identity");
        const secondAgain = yield* step(createUnderKey("delete-identity-b"));
        assert.equal(secondAgain.deduplicated, true);
        assert.equal(secondAgain.id, secondChain.id);

        yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.deleteChains({ txCtx, chainIds: [secondChain.id] }),
          ),
        );

        const recreatedFirst = yield* step(createUnderKey("delete-identity-a"));
        const recreatedSecond = yield* step(createUnderKey("delete-identity-b"));
        assert.equal(recreatedFirst.deduplicated, false);
        assert.equal(recreatedSecond.deduplicated, false);
        assert.equal(recreatedSecond.identityKey, "delete-identity");
      }),
    },
  ],
};

export const deleteChainsConcurrentTransactionsGroup: ConformanceGroup<StateAdapterConformanceContext> =
  {
    name: "deleteChains",
    cases: [
      {
        name: "concurrent deletes of a blocker chain's last dependents leave it deletable",
        run: async ({ createStateAdapter }) => {
          await using stateAdapter = await createStateAdapter();

          const [blockerChain] = await stateAdapter.withTransaction((txCtx) =>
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
          );
          const dependentChains = await stateAdapter.withTransaction(async (txCtx) => {
            const created = await stateAdapter.createJobs({
              txCtx,
              jobs: Array.from({ length: 6 }, () => ({
                id: stateAdapter.config.generateJobId(),
                typeName: "dependent",
                input: null,
                priority: 0,
              })),
            });
            await stateAdapter.addJobsBlockers({
              txCtx,
              jobBlockers: created.map((chain) => ({
                jobId: chain.head.id,
                blockedByChainIds: [blockerChain.id],
              })),
            });
            return created;
          });

          const deletes = await Promise.all(
            dependentChains.map(async (dependentChain) =>
              stateAdapter.withTransaction(async (txCtx) =>
                stateAdapter.deleteChains({ txCtx, chainIds: [dependentChain.id] }),
              ),
            ),
          );
          assert.deepEqual(
            deletes.map(([chain]) => chain!.referenced),
            dependentChains.map(() => false),
          );

          const [deleted] = await stateAdapter.withTransaction(async (txCtx) =>
            stateAdapter.deleteChains({ txCtx, chainIds: [blockerChain.id] }),
          );
          assert.equal(deleted!.referenced, false);
          assert.equal(deleted!.id, blockerChain.id);
        },
      },
      {
        name: "deletes racing attaches on the same blocker chain keep it referenced while a dependent remains",
        run: async ({ createStateAdapter }) => {
          await using stateAdapter = await createStateAdapter();

          const [blockerChain] = await stateAdapter.withTransaction((txCtx) =>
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
          );
          const existingDependents = await stateAdapter.withTransaction(async (txCtx) => {
            const created = await stateAdapter.createJobs({
              txCtx,
              jobs: Array.from({ length: 6 }, () => ({
                id: stateAdapter.config.generateJobId(),
                typeName: "dependent",
                input: null,
                priority: 0,
              })),
            });
            await stateAdapter.addJobsBlockers({
              txCtx,
              jobBlockers: created.map((chain) => ({
                jobId: chain.head.id,
                blockedByChainIds: [blockerChain.id],
              })),
            });
            return created;
          });

          const [, attached] = await Promise.all([
            Promise.all(
              existingDependents.map(async (dependentChain) =>
                stateAdapter.withTransaction(async (txCtx) =>
                  stateAdapter.deleteChains({ txCtx, chainIds: [dependentChain.id] }),
                ),
              ),
            ),
            Promise.all(
              Array.from({ length: 6 }, async () =>
                stateAdapter.withTransaction(async (txCtx) => {
                  const [created] = await stateAdapter.createJobs({
                    txCtx,
                    jobs: [
                      {
                        id: stateAdapter.config.generateJobId(),
                        typeName: "dependent",
                        input: null,
                        priority: 0,
                      },
                    ],
                  });
                  await stateAdapter.addJobsBlockers({
                    txCtx,
                    jobBlockers: [{ jobId: created.head.id, blockedByChainIds: [blockerChain.id] }],
                  });
                  return created;
                }),
              ),
            ),
          ]);

          const [whileAttached] = await stateAdapter.withTransaction(async (txCtx) =>
            stateAdapter.deleteChains({ txCtx, chainIds: [blockerChain.id] }),
          );
          assert.equal(whileAttached!.referenced, true);

          await Promise.all(
            attached.map(async (dependentChain) =>
              stateAdapter.withTransaction(async (txCtx) =>
                stateAdapter.deleteChains({ txCtx, chainIds: [dependentChain.id] }),
              ),
            ),
          );
          const [afterAll] = await stateAdapter.withTransaction(async (txCtx) =>
            stateAdapter.deleteChains({ txCtx, chainIds: [blockerChain.id] }),
          );
          assert.equal(afterAll!.referenced, false);
        },
      },
      {
        name: "deleting dependents while their blocker chain completes neither deadlocks nor strands the rest",
        run: async ({ createStateAdapter }) => {
          await using stateAdapter = await createStateAdapter();

          const [blockerChain] = await stateAdapter.withTransaction((txCtx) =>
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
          );
          const dependentChains = await stateAdapter.withTransaction(async (txCtx) => {
            const created = await stateAdapter.createJobs({
              txCtx,
              jobs: Array.from({ length: 6 }, () => ({
                id: stateAdapter.config.generateJobId(),
                typeName: "dependent",
                input: null,
                priority: 0,
              })),
            });
            await stateAdapter.addJobsBlockers({
              txCtx,
              jobBlockers: created.map((chain) => ({
                jobId: chain.head.id,
                blockedByChainIds: [blockerChain.id],
              })),
            });
            return created;
          });
          const deletedChains = dependentChains.slice(0, 3);
          const keptChains = dependentChains.slice(3);

          await Promise.all([
            ...deletedChains.map(async (dependentChain) =>
              stateAdapter.withTransaction(async (txCtx) =>
                stateAdapter.deleteChains({ txCtx, chainIds: [dependentChain.id] }),
              ),
            ),
            stateAdapter.withTransaction(async (txCtx) => {
              const [completed] = await stateAdapter.completeJobs({
                txCtx,
                jobs: [{ jobId: blockerChain.head.id, output: null }],
              });
              if (completed!.blocking) {
                await stateAdapter.unblockJobs({ txCtx, blockedByChainIds: [blockerChain.id] });
              }
            }),
          ]);

          const kept = await stateAdapter.getJobs({
            jobIds: keptChains.map((chain) => chain.head.id),
          });
          assert.deepEqual(
            kept.map((job) => job!.status),
            keptChains.map(() => "pending"),
          );
          assert.deepEqual(
            kept.map((job) => job!.chain.status),
            keptChains.map(() => "running"),
          );
        },
      },
      {
        name: "concurrent deletes and completions across a blocker graph neither deadlock nor leave the blocking filter stale",
        run: async ({ createStateAdapter }) => {
          await using stateAdapter = await createStateAdapter();

          const rounds = await Promise.allSettled(
            Array.from({ length: 6 }, async () => {
              const [rootChain, middleChain, leafChain, fanChain, otherFanChain] =
                await stateAdapter.withTransaction((txCtx) =>
                  stateAdapter.createJobs({
                    txCtx,
                    jobs: [
                      "graph-root",
                      "graph-middle",
                      "graph-leaf",
                      "graph-fan",
                      "graph-fan",
                    ].map((typeName) => ({
                      id: stateAdapter.config.generateJobId(),
                      typeName,
                      input: null,
                      priority: 0,
                    })),
                  }),
                );
              await stateAdapter.withTransaction((txCtx) =>
                stateAdapter.addJobsBlockers({
                  txCtx,
                  jobBlockers: [
                    { jobId: middleChain.head.id, blockedByChainIds: [rootChain.id] },
                    { jobId: leafChain.head.id, blockedByChainIds: [middleChain.id, rootChain.id] },
                    { jobId: fanChain.head.id, blockedByChainIds: [rootChain.id] },
                    { jobId: otherFanChain.head.id, blockedByChainIds: [middleChain.id] },
                  ],
                }),
              );

              const settled = await Promise.allSettled([
                stateAdapter.withTransaction(async (txCtx) =>
                  stateAdapter.deleteChains({ txCtx, chainIds: [leafChain.id] }),
                ),
                stateAdapter.withTransaction(async (txCtx) =>
                  stateAdapter.deleteChains({ txCtx, chainIds: [fanChain.id, otherFanChain.id] }),
                ),
                stateAdapter.withTransaction(async (txCtx) =>
                  stateAdapter.deleteChains({
                    txCtx,
                    chainIds: [middleChain.id, otherFanChain.id],
                  }),
                ),
                stateAdapter.withTransaction(async (txCtx) => {
                  const [completed] = await stateAdapter.completeJobs({
                    txCtx,
                    jobs: [{ jobId: rootChain.head.id, output: null }],
                  });
                  if (completed!.blocking) {
                    await stateAdapter.unblockJobs({ txCtx, blockedByChainIds: [rootChain.id] });
                  }
                }),
              ]);
              for (const outcome of settled) {
                if (outcome.status === "rejected") throw outcome.reason;
              }
              return [rootChain, middleChain, leafChain, fanChain, otherFanChain];
            }),
          );
          for (const outcome of rounds) {
            if (outcome.status === "rejected") throw outcome.reason;
            const remaining = (
              await stateAdapter.getChains({ chainIds: outcome.value.map((chain) => chain.id) })
            ).filter((chain) => chain !== undefined);
            for (const chain of remaining) {
              const blockedJobs = await stateAdapter.listBlockedJobs({
                chainId: chain.id,
                orderDirection: "asc",
                page: { limit: 10 },
              });
              const blockingChains = await stateAdapter.listChains({
                typeName: chain.typeName,
                blocking: true,
                orderBy: "createdAt",
                orderDirection: "asc",
                page: { limit: 100 },
              });
              assert.equal(
                blockingChains.items.some((item) => item.id === chain.id),
                blockedJobs.items.length > 0,
                chain.typeName,
              );
            }
          }
        },
      },
      {
        name: "refuses a blocker chain whose new reference committed while it waited on the blocker's head",
        run: async ({ createStateAdapter }) => {
          await using stateAdapter = await createStateAdapter();

          const [blockerChain] = await stateAdapter.withTransaction((txCtx) =>
            stateAdapter.createJobs({
              txCtx,
              jobs: [
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "late-blocker",
                  input: null,
                  priority: 0,
                },
              ],
            }),
          );

          const { promise: blockerAdded, resolve: signalBlockerAdded } =
            Promise.withResolvers<void>();
          const { promise: adderGate, resolve: releaseAdder } = Promise.withResolvers<void>();

          const adderTx = stateAdapter.withTransaction(async (txCtx) => {
            const [lateChain] = await stateAdapter.createJobs({
              txCtx,
              jobs: [
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "late-dependent",
                  input: null,
                  priority: 0,
                },
              ],
            });
            await stateAdapter.addJobsBlockers({
              txCtx,
              jobBlockers: [{ jobId: lateChain.head.id, blockedByChainIds: [blockerChain.id] }],
            });
            signalBlockerAdded();
            await adderGate;
            return lateChain;
          });

          await blockerAdded;

          let deleteSettled = false;
          const deleteTx = Promise.resolve(
            stateAdapter.withTransaction(async (txCtx) =>
              stateAdapter.deleteChains({ txCtx, chainIds: [blockerChain.id] }),
            ),
          ).finally(() => {
            deleteSettled = true;
          });

          try {
            await sleep(LOCK_BLOCK_OBSERVATION_MS);
            assert.equal(deleteSettled, false);
          } finally {
            releaseAdder();
          }
          const lateChain = await adderTx;

          const [refused] = await deleteTx;
          assert.equal(refused!.referenced, true);
          const blockedJobs = await stateAdapter.listBlockedJobs({
            chainId: blockerChain.id,
            orderDirection: "asc",
            page: { limit: 10 },
          });
          assert.deepEqual(
            blockedJobs.items.map((job) => job.id),
            [lateChain.id],
          );
        },
      },
      {
        name: "deletes a continuation committed while the caller waited on the chain lock",
        run: async ({ createStateAdapter }) => {
          await using stateAdapter = await createStateAdapter();

          const [stateChain] = await stateAdapter.withTransaction((txCtx) =>
            stateAdapter.createJobs({
              txCtx,
              jobs: [
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "late-continuation",
                  input: null,
                  priority: 0,
                },
              ],
            }),
          );

          const { promise: continued, resolve: signalContinued } = Promise.withResolvers<void>();
          const { promise: continuerGate, resolve: releaseContinuer } =
            Promise.withResolvers<void>();

          const continuerTx = stateAdapter.withTransaction(async (txCtx) => {
            const [result] = await stateAdapter.continueJobs({
              txCtx,
              jobs: [
                {
                  id: stateAdapter.config.generateJobId(),
                  typeName: "late-continuation:step",
                  input: null,
                  continueFromId: stateChain.head.id,
                },
              ],
            });
            signalContinued();
            await continuerGate;
            return result!.continuation;
          });

          await continued;

          let deleteSettled = false;
          const deleteTx = Promise.resolve(
            stateAdapter.withTransaction(async (txCtx) =>
              stateAdapter.deleteChains({ txCtx, chainIds: [stateChain.id] }),
            ),
          ).finally(() => {
            deleteSettled = true;
          });

          try {
            await sleep(LOCK_BLOCK_OBSERVATION_MS);
            assert.equal(deleteSettled, false);
          } finally {
            releaseContinuer();
          }
          const continuation = await continuerTx;

          const [deleted] = await deleteTx;
          assert.equal(deleted?.tail?.id, continuation.id);
          assert.deepEqual(
            await stateAdapter.getJobs({ jobIds: [stateChain.head.id, continuation.id] }),
            [undefined, undefined],
          );
        },
      },
    ],
  };

export const deleteChainsLockWaitGroup: ConformanceGroup<LockWaitConformanceContext> = {
  name: "deleteChains",
  cases: [
    {
      name: "deletes a dependent together with a chain it waits on without deadlocking against the completion of their shared blocker",
      run: async ({ createHolderStateAdapter, createWaiterStateAdapter }) => {
        await using holder = await createHolderStateAdapter();
        await using waiter = await createWaiterStateAdapter();
        const [lowerDependentId, upperDependentId] = [
          holder.config.generateJobId(),
          holder.config.generateJobId(),
        ].toSorted((a, b) => (a < b ? -1 : 1));
        const [gateChain] = await holder.withTransaction(async (txCtx) =>
          holder.createJobs({
            txCtx,
            jobs: [
              {
                id: holder.config.generateJobId(),
                typeName: "delete-level-gate",
                input: null,
                priority: 0,
              },
              {
                id: lowerDependentId,
                typeName: "delete-level",
                input: null,
                priority: 0,
              },
              {
                id: upperDependentId,
                typeName: "delete-level",
                input: null,
                priority: 0,
              },
            ],
          }),
        );
        await holder.withTransaction(async (txCtx) =>
          holder.addJobsBlockers({
            txCtx,
            jobBlockers: [
              { jobId: upperDependentId, blockedByChainIds: [gateChain.id] },
              { jobId: lowerDependentId, blockedByChainIds: [gateChain.id, upperDependentId] },
            ],
          }),
        );

        const { promise: locked, resolve: signalLocked } = Promise.withResolvers<void>();
        const { promise: lockGate, resolve: releaseLock } = Promise.withResolvers<void>();
        const lockTx = holder.withTransaction(async (txCtx) => {
          await holder.getChains({ txCtx, chainIds: [upperDependentId], lock: "exclusive" });
          signalLocked();
          await lockGate;
        });
        await locked;

        let deleteSettled = false;
        const deleteTx = Promise.resolve(
          holder.withTransaction(async (txCtx) =>
            holder.deleteChains({ txCtx, chainIds: [lowerDependentId, upperDependentId] }),
          ),
        ).finally(() => {
          deleteSettled = true;
        });
        await sleep(LOCK_BLOCK_OBSERVATION_MS);

        let unblockSettled = false;
        const unblockTx = Promise.resolve(
          waiter.withTransaction(async (txCtx) => {
            await waiter.completeJobs({ txCtx, jobs: [{ jobId: gateChain.id, output: null }] });
            return waiter.unblockJobs({ txCtx, blockedByChainIds: [gateChain.id] });
          }),
        ).finally(() => {
          unblockSettled = true;
        });
        await sleep(LOCK_BLOCK_OBSERVATION_MS);
        assert.equal(deleteSettled, false);
        assert.equal(unblockSettled, false);

        releaseLock();
        assert.notEqual(
          await raceWithSleep(
            Promise.all([lockTx, deleteTx, unblockTx]).then(() => "settled"),
            5 * LOCK_BLOCK_OBSERVATION_MS,
          ),
          undefined,
        );
        assert.deepEqual(
          (await deleteTx).map((chain) => [chain?.head.id, chain?.referenced]),
          [
            [lowerDependentId, false],
            [upperDependentId, false],
          ],
        );
        assert.deepEqual(await unblockTx, []);
        const [gate] = await holder.getChains({ chainIds: [gateChain.id] });
        assert.equal(gate!.head.status, "completed");
      },
    },
    {
      name: "waits for a create that holds the identity key of a chain it deletes, without deadlocking when the create then locks that chain",
      run: async ({ createHolderStateAdapter, createWaiterStateAdapter }) => {
        await using holder = await createHolderStateAdapter();
        await using waiter = await createWaiterStateAdapter();
        const [existingChain] = await holder.withTransaction(async (txCtx) => {
          await holder.lockIdentityKeys({ txCtx, identityKeys: ["delete-key-wait"] });
          return holder.createJobs({
            txCtx,
            jobs: [
              {
                id: holder.config.generateJobId(),
                typeName: "delete-key-wait",
                input: null,
                deduplication: { key: "delete-key-wait", scope: "any" },
                priority: 0,
              },
            ],
          });
        });

        const { promise: locked, resolve: signalLocked } = Promise.withResolvers<void>();
        const { promise: gate, resolve: release } = Promise.withResolvers<void>();
        const createTx = holder.withTransaction(async (txCtx) => {
          await holder.lockIdentityKeys({ txCtx, identityKeys: ["delete-key-wait"] });
          signalLocked();
          await gate;
          await holder.getChains({ txCtx, chainIds: [existingChain.id], lock: "exclusive" });
          const [createdChain] = await holder.createJobs({
            txCtx,
            jobs: [
              {
                id: holder.config.generateJobId(),
                typeName: "delete-key-wait-next",
                input: null,
                deduplication: { key: "delete-key-wait", scope: "any" },
                priority: 0,
              },
            ],
          });
          return createdChain;
        });
        await locked;

        const deleteTx = Promise.resolve(
          waiter.withTransaction(async (txCtx) =>
            waiter.deleteChains({ txCtx, chainIds: [existingChain.id] }),
          ),
        );
        assert.equal(
          await raceWithSleep(
            deleteTx.then(() => "resolved"),
            LOCK_BLOCK_OBSERVATION_MS,
          ),
          undefined,
        );

        release();
        const createdChain = await createTx;
        const [deleted] = await deleteTx;
        assert.equal(deleted!.id, existingChain.id);
        assert.equal(deleted!.referenced, false);
        const listed = await waiter.listChains({
          typeName: "delete-key-wait-next",
          orderBy: "createdAt",
          orderDirection: "desc",
          page: { limit: 10 },
        });
        assert.deepEqual(
          listed.items.map((chain) => chain.id),
          [createdChain.id],
        );
      },
    },
  ],
};

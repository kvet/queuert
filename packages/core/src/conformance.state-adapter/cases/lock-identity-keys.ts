import assert from "node:assert/strict";

import { raceWithSleep } from "@queuert/helpers/sleep";
import { dynamicSyncAsync, resource, step, syncAsync } from "@queuert/sync-async";

import { runInModeOf } from "../../conformance/adapters.ts";
import type { ConformanceGroup } from "../../conformance/runner.ts";
import type { LockWaitConformanceContext, StateAdapterConformanceContext } from "../types.ts";

const LOCK_BLOCK_OBSERVATION_MS = 100;

export const lockIdentityKeysGroup: ConformanceGroup<StateAdapterConformanceContext> = {
  name: "lockIdentityKeys",
  cases: [
    {
      name: "returns the database time of the lock for one key and for several keys",
      run: dynamicSyncAsync(function* ({ createStateAdapter }) {
        const stateAdapter = yield* resource(createStateAdapter());

        const [single, several] = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            runInModeOf(
              stateAdapter,
              syncAsync(function* () {
                return [
                  yield* step(
                    stateAdapter.lockIdentityKeys({ txCtx, identityKeys: ["lock-single"] }),
                  ),
                  yield* step(
                    stateAdapter.lockIdentityKeys({
                      txCtx,
                      identityKeys: ["lock-several-a", "lock-several-b", "lock-several-c"],
                    }),
                  ),
                ] as const;
              }),
            ),
          ),
        );

        assert.ok(single.now instanceof Date);
        assert.ok(several.now instanceof Date);
        assert.ok(Math.abs(single.now.getTime() - Date.now()) < 60_000);
        assert.ok(several.now.getTime() >= single.now.getTime());
      }),
    },
    {
      name: "locks the same key again in one transaction and again after the transaction committed",
      run: dynamicSyncAsync(function* ({ createStateAdapter }) {
        const stateAdapter = yield* resource(createStateAdapter());

        const [first, second] = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            runInModeOf(
              stateAdapter,
              syncAsync(function* () {
                return [
                  yield* step(
                    stateAdapter.lockIdentityKeys({ txCtx, identityKeys: ["lock-repeat"] }),
                  ),
                  yield* step(
                    stateAdapter.lockIdentityKeys({ txCtx, identityKeys: ["lock-repeat"] }),
                  ),
                ] as const;
              }),
            ),
          ),
        );
        const third = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.lockIdentityKeys({ txCtx, identityKeys: ["lock-repeat"] }),
          ),
        );

        assert.ok(second.now.getTime() >= first.now.getTime());
        assert.ok(third.now.getTime() >= second.now.getTime());
      }),
    },
    {
      name: "locks a batch of 100 keys in one call",
      run: dynamicSyncAsync(function* ({ createStateAdapter }) {
        const stateAdapter = yield* resource(createStateAdapter());

        const { now } = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            stateAdapter.lockIdentityKeys({
              txCtx,
              identityKeys: Array.from(
                { length: 100 },
                (_, index) => `lock-batch-${String(index).padStart(3, "0")}`,
              ),
            }),
          ),
        );

        assert.ok(now instanceof Date);
      }),
    },
  ],
};

export const lockIdentityKeysLockWaitGroup: ConformanceGroup<LockWaitConformanceContext> = {
  name: "lockIdentityKeys",
  cases: [
    {
      name: "a second lock of a key waits for the holder, then sees the chain the holder created",
      run: async ({ createHolderStateAdapter, createWaiterStateAdapter }) => {
        await using holder = await createHolderStateAdapter();
        await using waiter = await createWaiterStateAdapter();

        const { promise: created, resolve: signalCreated } = Promise.withResolvers<void>();
        const { promise: gate, resolve: release } = Promise.withResolvers<void>();
        const holderTx = holder.withTransaction(async (txCtx) => {
          await holder.lockIdentityKeys({ txCtx, identityKeys: ["lock-wait"] });
          const [stateChain] = await holder.createJobs({
            txCtx,
            jobs: [
              {
                id: holder.config.generateJobId(),
                typeName: "lock-wait",
                input: null,
                deduplication: { key: "lock-wait", scope: "incomplete" },
                priority: 0,
              },
            ],
          });
          signalCreated();
          await gate;
          return stateChain;
        });
        await created;

        const waiterTx = Promise.resolve(
          waiter.withTransaction(async (txCtx) => {
            await waiter.listChains({
              txCtx,
              typeName: "lock-wait",
              orderBy: "createdAt",
              orderDirection: "desc",
              page: { limit: 10 },
            });
            await waiter.lockIdentityKeys({ txCtx, identityKeys: ["lock-wait"] });
            return waiter.listChains({
              txCtx,
              typeName: "lock-wait",
              orderBy: "createdAt",
              orderDirection: "desc",
              page: { limit: 10 },
            });
          }),
        );
        assert.equal(
          await raceWithSleep(
            waiterTx.then(() => "resolved"),
            LOCK_BLOCK_OBSERVATION_MS,
          ),
          undefined,
        );

        release();
        const holderChain = await holderTx;
        const listed = await waiterTx;
        assert.deepEqual(
          listed.items.map((chain) => chain.id),
          [holderChain.id],
        );
      },
    },
    {
      name: "locks of different keys do not wait for each other",
      run: async ({ createHolderStateAdapter, createWaiterStateAdapter }) => {
        await using holder = await createHolderStateAdapter();
        await using waiter = await createWaiterStateAdapter();

        const { promise: locked, resolve: signalLocked } = Promise.withResolvers<void>();
        const { promise: gate, resolve: release } = Promise.withResolvers<void>();
        const holderTx = holder.withTransaction(async (txCtx) => {
          await holder.lockIdentityKeys({ txCtx, identityKeys: ["lock-held-a"] });
          signalLocked();
          await gate;
        });
        await locked;

        const waiterTx = Promise.resolve(
          waiter.withTransaction(async (txCtx) =>
            waiter.lockIdentityKeys({ txCtx, identityKeys: ["lock-held-b"] }),
          ),
        );
        const result = await raceWithSleep(waiterTx, LOCK_BLOCK_OBSERVATION_MS * 5);

        release();
        await holderTx;
        assert.ok(result?.now instanceof Date);
      },
    },
  ],
};

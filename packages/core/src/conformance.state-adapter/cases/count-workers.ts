import assert from "node:assert/strict";

import { dynamicSyncAsync, resource, step } from "@queuert/sync-async";

import type { ConformanceGroup } from "../../conformance/runner.ts";
import type { StateAdapterConformanceContext } from "../types.ts";

export const countWorkersGroup: ConformanceGroup<StateAdapterConformanceContext> = {
  name: "countWorkers",
  cases: [
    {
      name: "returns an empty array for no filters",
      run: dynamicSyncAsync(function* ({ createStateAdapter }) {
        const stateAdapter = yield* resource(createStateAdapter());

        assert.deepEqual(yield* step(stateAdapter.countWorkers({ filters: [] })), []);
      }),
    },
    {
      name: "returns zeros when no worker has a row",
      run: dynamicSyncAsync(function* ({ createStateAdapter }) {
        const stateAdapter = yield* resource(createStateAdapter());

        assert.deepEqual(
          yield* step(
            stateAdapter.countWorkers({ filters: [{}, { expired: false }, { expired: true }] }),
          ),
          [
            { count: 0, hasMore: false },
            { count: 0, hasMore: false },
            { count: 0, hasMore: false },
          ],
        );
      }),
    },
    {
      name: "counts a worker that lists a type twice once, for every time the type is asked",
      run: dynamicSyncAsync(function* ({ createStateAdapter }) {
        const stateAdapter = yield* resource(createStateAdapter());

        yield* step(
          stateAdapter.startWorker({
            workerId: stateAdapter.config.generateWorkerId(),
            typeNames: ["sync-to-crm", "sync-to-crm"],
            concurrency: 1,
            leaseMs: 60_000,
          }),
        );

        assert.deepEqual(
          yield* step(
            stateAdapter.countWorkers({
              filters: [{ typeName: "sync-to-crm" }, { typeName: "sync-to-crm" }],
            }),
          ),
          [
            { count: 1, hasMore: false },
            { count: 1, hasMore: false },
          ],
        );
      }),
    },
    {
      name: "counts the workers each filter matches by type name and lease, in input order",
      run: dynamicSyncAsync(function* ({ createStateAdapter }) {
        const stateAdapter = yield* resource(createStateAdapter());

        yield* step(
          stateAdapter.startWorker({
            workerId: stateAdapter.config.generateWorkerId(),
            typeNames: ["send-welcome-email", "sync-to-crm"],
            concurrency: 1,
            leaseMs: 60_000,
          }),
        );
        yield* step(
          stateAdapter.startWorker({
            workerId: stateAdapter.config.generateWorkerId(),
            typeNames: ["sync-to-crm"],
            concurrency: 1,
            leaseMs: 60_000,
          }),
        );
        yield* step(
          stateAdapter.startWorker({
            workerId: stateAdapter.config.generateWorkerId(),
            typeNames: ["sync-to-crm"],
            concurrency: 2,
            leaseMs: 0,
          }),
        );

        assert.deepEqual(
          yield* step(
            stateAdapter.countWorkers({
              filters: [
                {},
                { expired: false },
                { expired: true },
                { typeName: "sync-to-crm" },
                { typeName: "sync-to-crm", expired: false },
                { typeName: "ship-order" },
                { typeName: "send-welcome-email", expired: true },
                { typeName: "send-welcome-email" },
              ],
            }),
          ),
          [
            { count: 3, hasMore: false },
            { count: 2, hasMore: false },
            { count: 1, hasMore: false },
            { count: 3, hasMore: false },
            { count: 2, hasMore: false },
            { count: 0, hasMore: false },
            { count: 0, hasMore: false },
            { count: 1, hasMore: false },
          ],
        );
      }),
    },
    {
      name: "counts a lease as live by the database clock while the process clock runs ahead",
      run: dynamicSyncAsync(function* ({ createStateAdapter, sharesProcessClock }) {
        if (sharesProcessClock === true) return;
        const stateAdapter = yield* resource(createStateAdapter());

        yield* step(
          stateAdapter.startWorker({
            workerId: stateAdapter.config.generateWorkerId(),
            typeNames: ["sync-to-crm"],
            concurrency: 1,
            leaseMs: 60_000,
          }),
        );

        const processNow = Date.now;
        Date.now = () => processNow() + 600_000;
        try {
          assert.deepEqual(
            yield* step(
              stateAdapter.countWorkers({ filters: [{ expired: false }, { expired: true }] }),
            ),
            [
              { count: 1, hasMore: false },
              { count: 0, hasMore: false },
            ],
          );
        } finally {
          Date.now = processNow;
        }
      }),
    },
    {
      name: "does not count a stopped worker",
      run: dynamicSyncAsync(function* ({ createStateAdapter }) {
        const stateAdapter = yield* resource(createStateAdapter());

        const worker = yield* step(
          stateAdapter.startWorker({
            workerId: stateAdapter.config.generateWorkerId(),
            typeNames: ["capture-payment"],
            concurrency: 1,
            leaseMs: 60_000,
          }),
        );
        yield* step(
          stateAdapter.stopWorker({
            workerId: worker.id,
            workerToken: worker.token,
          }),
        );

        assert.deepEqual(
          yield* step(
            stateAdapter.countWorkers({ filters: [{}, { typeName: "capture-payment" }] }),
          ),
          [
            { count: 0, hasMore: false },
            { count: 0, hasMore: false },
          ],
        );
      }),
    },
  ],
};

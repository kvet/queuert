import assert from "node:assert/strict";

import { assertRejects } from "@queuert/helpers/assert-rejects";
import { raceWithSleep } from "@queuert/helpers/sleep";
import { dynamicSyncAsync, syncAsync, resource, step } from "@queuert/sync-async";

import { createClient } from "../../client/client.ts";
import type { StateAdapterConformanceContext } from "../../conformance.state-adapter/types.ts";
import { runInModeOf } from "../../conformance/adapters.ts";
import type { ConformanceGroup } from "../../conformance/runner.ts";
import { defineJobTypes } from "../../job-types/define-job-types.ts";
import { typed } from "../../typed.ts";
import { createCaseNotifyAdapter } from "../support/create-case-notify-adapter.ts";
import { createCaseStateAdapter } from "../support/create-case-state-adapter.ts";

export const deduplicationGroup: ConformanceGroup<StateAdapterConformanceContext> = {
  name: "deduplication",
  cases: [
    {
      name: "deduplicates chains with same deduplication key",
      run: dynamicSyncAsync(function* ({ createStateAdapter, createNotifyAdapter }) {
        const stateAdapter = yield* resource(createCaseStateAdapter(createStateAdapter));
        const notifyAdapter = yield* resource(
          createCaseNotifyAdapter(createNotifyAdapter, stateAdapter),
        );
        const jobTypes = defineJobTypes({
          test: {
            entry: true,
            input: typed<{ value: number }>(),
            output: typed<{ result: number }>(),
          },
        });

        const client = createClient({ stateAdapter, notifyAdapter, jobTypes });

        const [chain1, chain2, chain3] = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            runInModeOf(
              stateAdapter,
              syncAsync(function* () {
                return [
                  yield* step(
                    client.createChain({
                      ...txCtx,
                      typeName: "test",
                      input: { value: 1 },
                      deduplication: { key: "same-key", scope: "incomplete" },
                    }),
                  ),
                  yield* step(
                    client.createChain({
                      ...txCtx,
                      typeName: "test",
                      input: { value: 2 },
                      deduplication: { key: "same-key", scope: "incomplete" },
                    }),
                  ),
                  yield* step(
                    client.createChain({
                      ...txCtx,
                      typeName: "test",
                      input: { value: 3 },
                      deduplication: { key: "different-key", scope: "incomplete" },
                    }),
                  ),
                ];
              }),
            ),
          ),
        );

        assert.equal(chain1.deduplicated, false);
        assert.equal(chain2.deduplicated, true);
        assert.equal(chain2.id, chain1.id);
        assert.equal(chain3.deduplicated, false);
        assert.notEqual(chain3.id, chain1.id);

        const completed1 = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.applyJobOutcome({
              ...txCtx,
              job: { id: chain1.id, typeName: "test" },
              output: { result: chain1.input.value },
            }),
          ),
        );

        const completed3 = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.applyJobOutcome({
              ...txCtx,
              job: { id: chain3.id, typeName: "test" },
              output: { result: chain3.input.value },
            }),
          ),
        );

        assert.equal(completed1.status, "completed");
        assert.equal(completed3.status, "completed");
        assert.deepEqual(completed1.output, { result: 1 });
        assert.deepEqual(completed3.output, { result: 3 });

        const fetched2 = yield* step(
          stateAdapter.withTransaction((txCtx) => client.getChain({ ...txCtx, ...chain2 })),
        );
        assert.deepEqual("output" in fetched2! && fetched2.output, { result: 1 });
      }),
    },
    {
      name: "scope 'incomplete' deduplicates against multi-step chains that have continued",
      run: dynamicSyncAsync(function* ({ createStateAdapter, createNotifyAdapter }) {
        const stateAdapter = yield* resource(createCaseStateAdapter(createStateAdapter));
        const notifyAdapter = yield* resource(
          createCaseNotifyAdapter(createNotifyAdapter, stateAdapter),
        );
        const jobTypes = defineJobTypes({
          step1: {
            entry: true,
            input: typed<{ value: number }>(),
            continueWith: typed<{ typeName: "step2" }>(),
          },
          step2: {
            input: typed<{ continued: boolean }>(),
            output: typed<{ result: number }>(),
          },
        });

        const client = createClient({ stateAdapter, notifyAdapter, jobTypes });

        const chain1 = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChain({
              ...txCtx,
              typeName: "step1",
              input: { value: 1 },
              deduplication: { key: "multi-step-key", scope: "incomplete" },
            }),
          ),
        );

        assert.equal(chain1.deduplicated, false);

        const step2Job = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.applyJobOutcome({
              ...txCtx,
              job: { id: chain1.id, typeName: "step1" },
              continueWith: { typeName: "step2", input: { continued: true } },
            }),
          ),
        );

        const chain2 = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChain({
              ...txCtx,
              typeName: "step1",
              input: { value: 2 },
              deduplication: { key: "multi-step-key", scope: "incomplete" },
            }),
          ),
        );

        assert.equal(chain2.deduplicated, true);
        assert.equal(chain2.id, chain1.id);

        yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.applyJobOutcome({
              ...txCtx,
              job: { id: step2Job.continuedTo.id, typeName: "step2" },
              output: { result: 42 },
            }),
          ),
        );

        const chain3 = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChain({
              ...txCtx,
              typeName: "step1",
              input: { value: 3 },
              deduplication: { key: "multi-step-key", scope: "incomplete" },
            }),
          ),
        );

        assert.equal(chain3.deduplicated, false);
        assert.notEqual(chain3.id, chain1.id);
      }),
    },
    {
      name: "scope 'any' returns the output of a completed multi-step chain it matches",
      run: dynamicSyncAsync(function* ({ createStateAdapter, createNotifyAdapter }) {
        const stateAdapter = yield* resource(createCaseStateAdapter(createStateAdapter));
        const notifyAdapter = yield* resource(
          createCaseNotifyAdapter(createNotifyAdapter, stateAdapter),
        );
        const jobTypes = defineJobTypes({
          step1: {
            entry: true,
            input: typed<{ value: number }>(),
            continueWith: typed<{ typeName: "step2" }>(),
          },
          step2: {
            input: typed<{ value: number }>(),
            output: typed<{ result: number }>(),
          },
        });

        const client = createClient({ stateAdapter, notifyAdapter, jobTypes });

        const chain = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChain({
              ...txCtx,
              typeName: "step1",
              input: { value: 1 },
              deduplication: { key: "any-multi-step-key", scope: "any" },
            }),
          ),
        );

        yield* step(
          stateAdapter.withTransaction((txCtx) =>
            runInModeOf(
              stateAdapter,
              syncAsync(function* () {
                const step1Job = yield* step(
                  client.applyJobOutcome({
                    ...txCtx,
                    job: { id: chain.id, typeName: "step1" },
                    continueWith: { typeName: "step2", input: { value: 42 } },
                  }),
                );
                return yield* step(
                  client.applyJobOutcome({
                    ...txCtx,
                    job: { id: step1Job.continuedTo.id, typeName: "step2" },
                    output: { result: 42 },
                  }),
                );
              }),
            ),
          ),
        );

        const matched = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChain({
              ...txCtx,
              typeName: "step1",
              input: { value: 2 },
              deduplication: { key: "any-multi-step-key", scope: "any" },
            }),
          ),
        );

        assert.equal(matched.deduplicated, true);
        assert.equal(matched.id, chain.id);
        assert.equal(matched.status, "completed");
        assert.deepEqual("output" in matched && matched.output, { result: 42 });
      }),
    },
    {
      name: "scope 'incomplete' picks the incomplete chain when a completed chain exists with the same key",
      run: dynamicSyncAsync(function* ({ createStateAdapter, createNotifyAdapter }) {
        const stateAdapter = yield* resource(createCaseStateAdapter(createStateAdapter));
        const notifyAdapter = yield* resource(
          createCaseNotifyAdapter(createNotifyAdapter, stateAdapter),
        );
        const jobTypes = defineJobTypes({
          test: {
            entry: true,
            input: typed<{ value: number }>(),
            output: typed<{ result: number }>(),
          },
        });

        const client = createClient({ stateAdapter, notifyAdapter, jobTypes });

        const chain1 = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChain({
              ...txCtx,
              typeName: "test",
              input: { value: 1 },
              deduplication: { key: "coexist-key", scope: "incomplete" },
            }),
          ),
        );

        yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.applyJobOutcome({
              ...txCtx,
              job: { id: chain1.id, typeName: "test" },
              output: { result: 1 },
            }),
          ),
        );

        const chain2 = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChain({
              ...txCtx,
              typeName: "test",
              input: { value: 2 },
              deduplication: { key: "coexist-key", scope: "incomplete" },
            }),
          ),
        );

        assert.equal(chain2.deduplicated, false);
        assert.notEqual(chain2.id, chain1.id);

        const chain3 = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChain({
              ...txCtx,
              typeName: "test",
              input: { value: 3 },
              deduplication: { key: "coexist-key", scope: "incomplete" },
            }),
          ),
        );

        assert.equal(chain3.deduplicated, true);
        assert.equal(chain3.id, chain2.id);
      }),
    },
    {
      name: "deduplication scopes: 'any' vs 'incomplete'",
      run: dynamicSyncAsync(function* ({ createStateAdapter, createNotifyAdapter }) {
        const stateAdapter = yield* resource(createCaseStateAdapter(createStateAdapter));
        const notifyAdapter = yield* resource(
          createCaseNotifyAdapter(createNotifyAdapter, stateAdapter),
        );
        const jobTypes = defineJobTypes({
          test: {
            entry: true,
            input: typed<{ value: number }>(),
            output: typed<{ result: number }>(),
          },
        });

        const client = createClient({ stateAdapter, notifyAdapter, jobTypes });

        const allChain1 = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChain({
              ...txCtx,
              typeName: "test",
              input: { value: 1 },
              deduplication: { key: "all-key", scope: "any" },
            }),
          ),
        );

        yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.applyJobOutcome({
              ...txCtx,
              job: { id: allChain1.id, typeName: "test" },
              output: { result: allChain1.input.value },
            }),
          ),
        );

        const allChain2 = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChain({
              ...txCtx,
              typeName: "test",
              input: { value: 2 },
              deduplication: { key: "all-key", scope: "any" },
            }),
          ),
        );

        assert.equal(allChain2.deduplicated, true);
        assert.equal(allChain2.id, allChain1.id);

        const completedChain1 = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChain({
              ...txCtx,
              typeName: "test",
              input: { value: 3 },
              deduplication: { key: "completed-key", scope: "incomplete" },
            }),
          ),
        );

        yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.applyJobOutcome({
              ...txCtx,
              job: { id: completedChain1.id, typeName: "test" },
              output: { result: completedChain1.input.value },
            }),
          ),
        );

        const completedChain2 = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChain({
              ...txCtx,
              typeName: "test",
              input: { value: 4 },
              deduplication: { key: "completed-key", scope: "incomplete" },
            }),
          ),
        );

        assert.equal(completedChain2.deduplicated, false);
        assert.notEqual(completedChain2.id, completedChain1.id);

        const completed2 = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.applyJobOutcome({
              ...txCtx,
              job: { id: completedChain2.id, typeName: "test" },
              output: { result: completedChain2.input.value },
            }),
          ),
        );
        assert.equal(completed2.status, "completed");
        assert.deepEqual(completed2.output, { result: 4 });
      }),
    },
    {
      name: "does not deduplicate across different chain types with the same key",
      run: dynamicSyncAsync(function* ({ createStateAdapter, createNotifyAdapter }) {
        const stateAdapter = yield* resource(createCaseStateAdapter(createStateAdapter));
        const notifyAdapter = yield* resource(
          createCaseNotifyAdapter(createNotifyAdapter, stateAdapter),
        );
        const jobTypes = defineJobTypes({
          typeA: {
            entry: true,
            input: typed<{ value: number }>(),
            output: typed<{ result: number }>(),
          },
          typeB: {
            entry: true,
            input: typed<{ value: number }>(),
            output: typed<{ result: number }>(),
          },
        });

        const client = createClient({ stateAdapter, notifyAdapter, jobTypes });

        const [chainA, chainB] = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            runInModeOf(
              stateAdapter,
              syncAsync(function* () {
                return [
                  yield* step(
                    client.createChain({
                      ...txCtx,
                      typeName: "typeA",
                      input: { value: 1 },
                      deduplication: { key: "shared-key", scope: "incomplete" },
                    }),
                  ),
                  yield* step(
                    client.createChain({
                      ...txCtx,
                      typeName: "typeB",
                      input: { value: 2 },
                      deduplication: { key: "shared-key", scope: "incomplete" },
                    }),
                  ),
                ];
              }),
            ),
          ),
        );

        assert.equal(chainA.deduplicated, false);
        assert.equal(chainB.deduplicated, false);
        assert.notEqual(chainB.id, chainA.id);
      }),
    },
    {
      name: "deduplicates within a batch",
      run: dynamicSyncAsync(function* ({ createStateAdapter, createNotifyAdapter }) {
        const stateAdapter = yield* resource(createCaseStateAdapter(createStateAdapter));
        const notifyAdapter = yield* resource(
          createCaseNotifyAdapter(createNotifyAdapter, stateAdapter),
        );
        const jobTypes = defineJobTypes({
          test: {
            entry: true,
            input: typed<{ value: number }>(),
            output: typed<{ result: number }>(),
          },
        });

        const client = createClient({ stateAdapter, notifyAdapter, jobTypes });

        const [chain1, chain2, chain3] = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChains({
              ...txCtx,
              items: [
                {
                  typeName: "test",
                  input: { value: 1 },
                  deduplication: { key: "same-key", scope: "incomplete" },
                },
                {
                  typeName: "test",
                  input: { value: 2 },
                  deduplication: { key: "same-key", scope: "incomplete" },
                },
                {
                  typeName: "test",
                  input: { value: 3 },
                  deduplication: { key: "different-key", scope: "incomplete" },
                },
              ],
            }),
          ),
        );

        assert.equal(chain1.deduplicated, false);
        assert.equal(chain2.deduplicated, true);
        assert.equal(chain2.id, chain1.id);
        assert.equal(chain3.deduplicated, false);
        assert.notEqual(chain3.id, chain1.id);
      }),
    },
    {
      name: "reports a chain deduplicated within a batch with the status its first item left it in",
      run: dynamicSyncAsync(function* ({ createStateAdapter, createNotifyAdapter }) {
        const stateAdapter = yield* resource(createCaseStateAdapter(createStateAdapter));
        const notifyAdapter = yield* resource(
          createCaseNotifyAdapter(createNotifyAdapter, stateAdapter),
        );
        const jobTypes = defineJobTypes({
          blocker: {
            entry: true,
            input: typed<null>(),
            output: typed<null>(),
          },
          main: {
            entry: true,
            input: typed<{ value: number }>(),
            output: typed<null>(),
            blockers: typed<[{ typeName: "blocker" }]>(),
          },
        });

        const client = createClient({ stateAdapter, notifyAdapter, jobTypes });

        const blockerChain = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChain({ ...txCtx, typeName: "blocker", input: null }),
          ),
        );
        const [chain1, chain2] = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChains({
              ...txCtx,
              items: [
                {
                  typeName: "main",
                  input: { value: 1 },
                  blockers: [blockerChain],
                  deduplication: { key: "same-key", scope: "incomplete" },
                },
                {
                  typeName: "main",
                  input: { value: 2 },
                  blockers: [blockerChain],
                  deduplication: { key: "same-key", scope: "incomplete" },
                },
              ],
            }),
          ),
        );

        assert.equal(chain2.id, chain1.id);
        assert.equal(chain2.deduplicated, true);
        assert.equal(chain1.status, "running");
        assert.equal(chain2.status, "running");
      }),
    },
    {
      name: "deduplicates against pre-existing chains",
      run: dynamicSyncAsync(function* ({ createStateAdapter, createNotifyAdapter }) {
        const stateAdapter = yield* resource(createCaseStateAdapter(createStateAdapter));
        const notifyAdapter = yield* resource(
          createCaseNotifyAdapter(createNotifyAdapter, stateAdapter),
        );
        const jobTypes = defineJobTypes({
          test: {
            entry: true,
            input: typed<{ value: number }>(),
            output: typed<{ result: number }>(),
          },
        });

        const client = createClient({ stateAdapter, notifyAdapter, jobTypes });

        const existing = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChain({
              ...txCtx,
              typeName: "test",
              input: { value: 100 },
              deduplication: { key: "existing-key", scope: "incomplete" },
            }),
          ),
        );

        const [chain1, chain2] = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChains({
              ...txCtx,
              items: [
                {
                  typeName: "test",
                  input: { value: 1 },
                  deduplication: { key: "existing-key", scope: "incomplete" },
                },
                {
                  typeName: "test",
                  input: { value: 2 },
                  deduplication: { key: "fresh-key", scope: "incomplete" },
                },
              ],
            }),
          ),
        );

        assert.equal(chain1.deduplicated, true);
        assert.equal(chain1.id, existing.id);
        assert.equal(chain2.deduplicated, false);
        assert.notEqual(chain2.id, existing.id);
      }),
    },
    {
      name: "deduplication scopes: 'any' vs 'incomplete' in a createChains batch",
      run: dynamicSyncAsync(function* ({ createStateAdapter, createNotifyAdapter }) {
        const stateAdapter = yield* resource(createCaseStateAdapter(createStateAdapter));
        const notifyAdapter = yield* resource(
          createCaseNotifyAdapter(createNotifyAdapter, stateAdapter),
        );
        const jobTypes = defineJobTypes({
          test: {
            entry: true,
            input: typed<{ value: number }>(),
            output: typed<{ result: number }>(),
          },
        });

        const client = createClient({ stateAdapter, notifyAdapter, jobTypes });

        const anyChain = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChain({
              ...txCtx,
              typeName: "test",
              input: { value: 1 },
              deduplication: { key: "any-key", scope: "any" },
            }),
          ),
        );

        yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.applyJobOutcome({
              ...txCtx,
              job: { id: anyChain.id, typeName: "test" },
              output: { result: anyChain.input.value },
            }),
          ),
        );

        const incompleteChain = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChain({
              ...txCtx,
              typeName: "test",
              input: { value: 2 },
              deduplication: { key: "incomplete-key", scope: "incomplete" },
            }),
          ),
        );

        yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.applyJobOutcome({
              ...txCtx,
              job: { id: incompleteChain.id, typeName: "test" },
              output: { result: incompleteChain.input.value },
            }),
          ),
        );

        const [anyResult, incompleteResult] = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChains({
              ...txCtx,
              items: [
                {
                  typeName: "test",
                  input: { value: 3 },
                  deduplication: { key: "any-key", scope: "any" },
                },
                {
                  typeName: "test",
                  input: { value: 4 },
                  deduplication: { key: "incomplete-key", scope: "incomplete" },
                },
              ],
            }),
          ),
        );

        assert.equal(anyResult.deduplicated, true);
        assert.equal(anyResult.id, anyChain.id);
        assert.equal(incompleteResult.deduplicated, false);
        assert.notEqual(incompleteResult.id, incompleteChain.id);
      }),
    },
    {
      name: "does not deduplicate across different chain types with the same key in a createChains batch",
      run: dynamicSyncAsync(function* ({ createStateAdapter, createNotifyAdapter }) {
        const stateAdapter = yield* resource(createCaseStateAdapter(createStateAdapter));
        const notifyAdapter = yield* resource(
          createCaseNotifyAdapter(createNotifyAdapter, stateAdapter),
        );
        const jobTypes = defineJobTypes({
          typeA: {
            entry: true,
            input: typed<{ value: number }>(),
            output: typed<{ result: number }>(),
          },
          typeB: {
            entry: true,
            input: typed<{ value: number }>(),
            output: typed<{ result: number }>(),
          },
        });

        const client = createClient({ stateAdapter, notifyAdapter, jobTypes });

        const [chainA, chainB] = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChains({
              ...txCtx,
              items: [
                {
                  typeName: "typeA",
                  input: { value: 1 },
                  deduplication: { key: "shared-key", scope: "incomplete" },
                },
                {
                  typeName: "typeB",
                  input: { value: 2 },
                  deduplication: { key: "shared-key", scope: "incomplete" },
                },
              ],
            }),
          ),
        );

        assert.equal(chainA.deduplicated, false);
        assert.equal(chainB.deduplicated, false);
        assert.notEqual(chainB.id, chainA.id);
      }),
    },
    {
      name: "rejects a missing or unknown deduplication scope",
      run: dynamicSyncAsync(function* ({ createStateAdapter, createNotifyAdapter }) {
        const stateAdapter = yield* resource(createCaseStateAdapter(createStateAdapter));
        const notifyAdapter = yield* resource(
          createCaseNotifyAdapter(createNotifyAdapter, stateAdapter),
        );
        const jobTypes = defineJobTypes({
          test: {
            entry: true,
            input: typed<null>(),
            output: typed<null>(),
          },
        });

        const client = createClient({ stateAdapter, notifyAdapter, jobTypes });

        for (const deduplication of [{ key: "k" }, { key: "k", scope: "running" }]) {
          yield* step(
            assertRejects(
              () =>
                stateAdapter.withTransaction((txCtx) =>
                  client.createChain({
                    ...txCtx,
                    typeName: "test",
                    input: null,
                    deduplication: deduplication as any,
                  }),
                ),
              /Invalid deduplication scope/,
            ),
          );
        }
      }),
    },
  ],
};

export const deduplicationConcurrentTransactionsGroup: ConformanceGroup<StateAdapterConformanceContext> =
  {
    name: "deduplication",
    cases: [
      {
        name: "a create waits for a concurrent create under the same identity key and gets its chain back",
        run: async ({ createStateAdapter, createNotifyAdapter }) => {
          await using stateAdapter = await createCaseStateAdapter(createStateAdapter);
          await using notifyAdapter = await createCaseNotifyAdapter(
            createNotifyAdapter,
            stateAdapter,
          );
          const jobTypes = defineJobTypes({
            test: {
              entry: true,
              input: typed<{ value: number }>(),
              output: typed<null>(),
            },
          });
          const client = createClient({ stateAdapter, notifyAdapter, jobTypes });

          const created = Promise.withResolvers<void>();
          const release = Promise.withResolvers<void>();
          const holderTx = stateAdapter.withTransaction(async (txCtx) => {
            const chain = await client.createChain({
              ...txCtx,
              typeName: "test",
              input: { value: 1 },
              deduplication: { key: "same-key", scope: "incomplete" },
            });
            created.resolve();
            await release.promise;
            return chain;
          });
          await created.promise;

          const waiterTx = Promise.resolve(
            stateAdapter.withTransaction((txCtx) =>
              client.createChain({
                ...txCtx,
                typeName: "test",
                input: { value: 2 },
                deduplication: { key: "same-key", scope: "incomplete" },
              }),
            ),
          );
          assert.equal(
            await raceWithSleep(
              waiterTx.then(() => "settled"),
              100,
            ),
            undefined,
          );

          release.resolve();
          const holderChain = await holderTx;
          const waiterChain = await waiterTx;

          assert.equal(holderChain.deduplicated, false);
          assert.equal(waiterChain.deduplicated, true);
          assert.equal(waiterChain.id, holderChain.id);
          const chains = await client.listChains({ typeName: "test" });
          assert.equal(chains.items.length, 1);
        },
      },
      {
        name: "concurrent creates under one identity key make one chain",
        run: async ({ createStateAdapter, createNotifyAdapter }) => {
          await using stateAdapter = await createCaseStateAdapter(createStateAdapter);
          await using notifyAdapter = await createCaseNotifyAdapter(
            createNotifyAdapter,
            stateAdapter,
          );
          const jobTypes = defineJobTypes({
            test: {
              entry: true,
              input: typed<{ value: number }>(),
              output: typed<null>(),
            },
          });
          const client = createClient({ stateAdapter, notifyAdapter, jobTypes });

          const chains = await Promise.all(
            Array.from({ length: 3 }, async (_, value) =>
              stateAdapter.withTransaction((txCtx) =>
                client.createChain({
                  ...txCtx,
                  typeName: "test",
                  input: { value },
                  deduplication: { key: "same-key", scope: "incomplete" },
                }),
              ),
            ),
          );

          assert.equal(chains.filter((chain) => !chain.deduplicated).length, 1);
          assert.equal(new Set(chains.map((chain) => chain.id)).size, 1);
          const stored = await client.listChains({ typeName: "test" });
          assert.equal(stored.items.length, 1);
        },
      },
    ],
  };

import assert from "node:assert/strict";

import { assertRejects } from "@queuert/helpers/assert-rejects";
import { raceWithSleep, sleep } from "@queuert/helpers/sleep";
import { dynamicSyncAsync, syncAsync, resource, step, wait } from "@queuert/sync-async";

import { createClient } from "../../client/client.ts";
import type { StateAdapterConformanceContext } from "../../conformance.state-adapter/types.ts";
import { runInModeOf } from "../../conformance/adapters.ts";
import { retryUntilPasses } from "../../conformance/retry-until-passes.ts";
import type { ConformanceGroup } from "../../conformance/runner.ts";
import {
  ChainTypeMismatchError,
  ChainsTypeMismatchError,
  JobTypeMismatchError,
  JobsTypeMismatchError,
} from "../../errors.ts";
import { createProcessors } from "../../job-type-processors/create-job-type-processors.ts";
import { defineJobTypes } from "../../job-types/define-job-types.ts";
import { typed } from "../../typed.ts";
import { createWorkerRunner } from "../../worker/worker-runner.ts";
import { createCaseNotifyAdapter } from "../support/create-case-notify-adapter.ts";
import { createCaseStateAdapter } from "../support/create-case-state-adapter.ts";
import { createSpyNotifyAdapter } from "../support/spy-notify-adapter.ts";
import type { EndToEndSavepointContext } from "../types.ts";

const completionOptions = {
  pollIntervalMs: 100,
  timeoutMs: 5000,
};

const jobTypes = defineJobTypes({
  order: {
    entry: true,
    input: typed<{ amount: number }>(),
    output: typed<{ receipt: string }>(),
    continueWith: typed<{ typeName: "order_fulfill" }>(),
  },
  order_fulfill: {
    input: typed<{ orderId: string }>(),
    output: typed<{ shipped: boolean }>(),
  },
  notification: {
    entry: true,
    input: typed<{ message: string }>(),
    output: typed<{ sent: boolean }>(),
  },
  report: {
    entry: true,
    input: typed<{ type: string }>(),
    output: typed<{ data: string }>(),
    blockers: typed<[{ typeName: "order" }]>(),
  },
});

export const clientQueriesGroup: ConformanceGroup<StateAdapterConformanceContext> = {
  name: "client-queries",
  cases: [
    {
      name: "getChain > getChain returns undefined for nonexistent chain",
      run: dynamicSyncAsync(function* ({ createStateAdapter, createNotifyAdapter }) {
        const stateAdapter = yield* resource(createCaseStateAdapter(createStateAdapter));
        const notifyAdapter = yield* resource(
          createCaseNotifyAdapter(createNotifyAdapter, stateAdapter),
        );
        const client = createClient({
          stateAdapter,
          notifyAdapter,
          jobTypes,
        });

        const chain = yield* step(
          client.getChain({
            typeName: "order",
            id: "00000000-0000-0000-0000-000000000000",
          }),
        );

        assert.equal(chain, undefined);
      }),
    },

    {
      name: "getChain > getChain returns chain by id",
      run: dynamicSyncAsync(function* ({ createStateAdapter, createNotifyAdapter }) {
        const stateAdapter = yield* resource(createCaseStateAdapter(createStateAdapter));
        const notifyAdapter = yield* resource(
          createCaseNotifyAdapter(createNotifyAdapter, stateAdapter),
        );
        const client = createClient({
          stateAdapter,
          notifyAdapter,
          jobTypes,
        });

        const created = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChain({
              ...txCtx,
              typeName: "order",
              input: { amount: 42 },
            }),
          ),
        );

        const chain = yield* step(client.getChain({ id: created.id }));

        assert.notEqual(chain, null);
        assert.equal(chain!.id, created.id);
        assert.equal(chain!.typeName, "order");
        assert.deepEqual(chain!.input, { amount: 42 });
        assert.equal(chain!.status, "pending");
      }),
    },

    {
      name: "getChain > getChain narrows return type by typeName",
      run: dynamicSyncAsync(function* ({ createStateAdapter, createNotifyAdapter }) {
        const stateAdapter = yield* resource(createCaseStateAdapter(createStateAdapter));
        const notifyAdapter = yield* resource(
          createCaseNotifyAdapter(createNotifyAdapter, stateAdapter),
        );
        const client = createClient({
          stateAdapter,
          notifyAdapter,
          jobTypes,
        });

        const created = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChain({
              ...txCtx,
              typeName: "notification",
              input: { message: "hello" },
            }),
          ),
        );

        const chain = yield* step(client.getChain({ typeName: "notification", id: created.id }));

        assert.notEqual(chain, null);
      }),
    },

    {
      name: "getChain > getChain returns without typeName",
      run: dynamicSyncAsync(function* ({ createStateAdapter, createNotifyAdapter }) {
        const stateAdapter = yield* resource(createCaseStateAdapter(createStateAdapter));
        const notifyAdapter = yield* resource(
          createCaseNotifyAdapter(createNotifyAdapter, stateAdapter),
        );
        const client = createClient({
          stateAdapter,
          notifyAdapter,
          jobTypes,
        });

        const created = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChain({
              ...txCtx,
              typeName: "order",
              input: { amount: 42 },
            }),
          ),
        );

        const chain = yield* step(client.getChain({ id: created.id }));

        assert.notEqual(chain, null);
        assert.equal(chain!.typeName, "order");
      }),
    },

    {
      name: "getChain > getChain throws on typeName mismatch",
      run: dynamicSyncAsync(function* ({ createStateAdapter, createNotifyAdapter }) {
        const stateAdapter = yield* resource(createCaseStateAdapter(createStateAdapter));
        const notifyAdapter = yield* resource(
          createCaseNotifyAdapter(createNotifyAdapter, stateAdapter),
        );
        const client = createClient({
          stateAdapter,
          notifyAdapter,
          jobTypes,
        });

        const created = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChain({
              ...txCtx,
              typeName: "order",
              input: { amount: 42 },
            }),
          ),
        );

        yield* step(
          assertRejects(
            () => client.getChain({ typeName: "notification", id: created.id }),
            ChainTypeMismatchError,
          ),
        );
      }),
    },

    {
      name: "getChains > getChains returns empty array for empty ids",
      run: dynamicSyncAsync(function* ({ createStateAdapter, createNotifyAdapter }) {
        const stateAdapter = yield* resource(createCaseStateAdapter(createStateAdapter));
        const notifyAdapter = yield* resource(
          createCaseNotifyAdapter(createNotifyAdapter, stateAdapter),
        );
        const client = createClient({
          stateAdapter,
          notifyAdapter,
          jobTypes,
        });

        const chains = yield* step(client.getChains({ ids: [] }));

        assert.deepEqual(chains, []);
      }),
    },

    {
      name: "getChains > getChains returns undefined for nonexistent ids",
      run: dynamicSyncAsync(function* ({ createStateAdapter, createNotifyAdapter }) {
        const stateAdapter = yield* resource(createCaseStateAdapter(createStateAdapter));
        const notifyAdapter = yield* resource(
          createCaseNotifyAdapter(createNotifyAdapter, stateAdapter),
        );
        const client = createClient({
          stateAdapter,
          notifyAdapter,
          jobTypes,
        });

        const chains = yield* step(
          client.getChains({
            ids: ["00000000-0000-0000-0000-000000000000"],
          }),
        );

        assert.deepEqual(chains, [undefined]);
      }),
    },

    {
      name: "getChains > getChains returns chains in input order",
      run: dynamicSyncAsync(function* ({ createStateAdapter, createNotifyAdapter }) {
        const stateAdapter = yield* resource(createCaseStateAdapter(createStateAdapter));
        const notifyAdapter = yield* resource(
          createCaseNotifyAdapter(createNotifyAdapter, stateAdapter),
        );
        const client = createClient({
          stateAdapter,
          notifyAdapter,
          jobTypes,
        });

        const order = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChain({
              ...txCtx,
              typeName: "order",
              input: { amount: 42 },
            }),
          ),
        );
        const notification = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChain({
              ...txCtx,
              typeName: "notification",
              input: { message: "hello" },
            }),
          ),
        );

        const chains = yield* step(client.getChains({ ids: [notification.id, order.id] }));

        assert.equal(chains.length, 2);
        assert.equal(chains[0]!.id, notification.id);
        assert.equal(chains[1]!.id, order.id);
      }),
    },

    {
      name: "getChains > getChains returns mix of found and undefined",
      run: dynamicSyncAsync(function* ({ createStateAdapter, createNotifyAdapter }) {
        const stateAdapter = yield* resource(createCaseStateAdapter(createStateAdapter));
        const notifyAdapter = yield* resource(
          createCaseNotifyAdapter(createNotifyAdapter, stateAdapter),
        );
        const client = createClient({
          stateAdapter,
          notifyAdapter,
          jobTypes,
        });

        const created = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChain({
              ...txCtx,
              typeName: "order",
              input: { amount: 42 },
            }),
          ),
        );

        const chains = yield* step(
          client.getChains({
            ids: ["00000000-0000-0000-0000-000000000000", created.id],
          }),
        );

        assert.equal(chains.length, 2);
        assert.equal(chains[0], undefined);
        assert.equal(chains[1]!.id, created.id);
      }),
    },

    {
      name: "getChains > getChains narrows return type by typeName",
      run: dynamicSyncAsync(function* ({ createStateAdapter, createNotifyAdapter }) {
        const stateAdapter = yield* resource(createCaseStateAdapter(createStateAdapter));
        const notifyAdapter = yield* resource(
          createCaseNotifyAdapter(createNotifyAdapter, stateAdapter),
        );
        const client = createClient({
          stateAdapter,
          notifyAdapter,
          jobTypes,
        });

        const created = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChain({
              ...txCtx,
              typeName: "notification",
              input: { message: "hello" },
            }),
          ),
        );

        const chains = yield* step(
          client.getChains({
            typeName: "notification",
            ids: [created.id],
          }),
        );

        assert.equal(chains.length, 1);
      }),
    },

    {
      name: "getChains > getChains throws ChainsTypeMismatchError listing every chain whose type differs",
      run: dynamicSyncAsync(function* ({ createStateAdapter, createNotifyAdapter }) {
        const stateAdapter = yield* resource(createCaseStateAdapter(createStateAdapter));
        const notifyAdapter = yield* resource(
          createCaseNotifyAdapter(createNotifyAdapter, stateAdapter),
        );
        const client = createClient({
          stateAdapter,
          notifyAdapter,
          jobTypes,
        });

        const [first, matching, second] = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChains({
              ...txCtx,
              items: [
                { typeName: "order", input: { amount: 42 } },
                { typeName: "notification", input: { message: "hello" } },
                { typeName: "order", input: { amount: 42 } },
              ],
            }),
          ),
        );

        yield* step(
          assertRejects(
            () =>
              client.getChains({
                typeName: "notification",
                ids: [first.id, matching.id, second.id],
              }),
            (error) => {
              assert.ok(error instanceof ChainsTypeMismatchError);
              assert.deepEqual(error.chainIds, [first.id, second.id]);
              assert.deepEqual(error.actualTypeNames, ["order", "order"]);
              return true;
            },
          ),
        );
      }),
    },

    {
      name: "getChains > getChains skips typeName check for undefined entries",
      run: dynamicSyncAsync(function* ({ createStateAdapter, createNotifyAdapter }) {
        const stateAdapter = yield* resource(createCaseStateAdapter(createStateAdapter));
        const notifyAdapter = yield* resource(
          createCaseNotifyAdapter(createNotifyAdapter, stateAdapter),
        );
        const client = createClient({
          stateAdapter,
          notifyAdapter,
          jobTypes,
        });

        const chains = yield* step(
          client.getChains({
            typeName: "order",
            ids: ["00000000-0000-0000-0000-000000000000"],
          }),
        );

        assert.deepEqual(chains, [undefined]);
      }),
    },

    {
      name: "getJob > getJob returns undefined for nonexistent job",
      run: dynamicSyncAsync(function* ({ createStateAdapter, createNotifyAdapter }) {
        const stateAdapter = yield* resource(createCaseStateAdapter(createStateAdapter));
        const notifyAdapter = yield* resource(
          createCaseNotifyAdapter(createNotifyAdapter, stateAdapter),
        );
        const client = createClient({
          stateAdapter,
          notifyAdapter,
          jobTypes,
        });

        const job = yield* step(
          client.getJob({
            typeName: "order",
            id: "00000000-0000-0000-0000-000000000000",
          }),
        );

        assert.equal(job, undefined);
      }),
    },

    {
      name: "getJob > getJob returns job by id",
      run: dynamicSyncAsync(function* ({ createStateAdapter, createNotifyAdapter }) {
        const stateAdapter = yield* resource(createCaseStateAdapter(createStateAdapter));
        const notifyAdapter = yield* resource(
          createCaseNotifyAdapter(createNotifyAdapter, stateAdapter),
        );
        const client = createClient({
          stateAdapter,
          notifyAdapter,
          jobTypes,
        });

        const chain = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChain({
              ...txCtx,
              typeName: "notification",
              input: { message: "hello" },
            }),
          ),
        );

        const job = yield* step(client.getJob({ id: chain.id }));

        assert.notEqual(job, null);
        assert.equal(job!.id, chain.id);
        assert.equal(job!.typeName, "notification");
        assert.deepEqual(job!.input, { message: "hello" });
        assert.equal(job!.status, "pending");
      }),
    },

    {
      name: "getJob > getJob returns without typeName",
      run: dynamicSyncAsync(function* ({ createStateAdapter, createNotifyAdapter }) {
        const stateAdapter = yield* resource(createCaseStateAdapter(createStateAdapter));
        const notifyAdapter = yield* resource(
          createCaseNotifyAdapter(createNotifyAdapter, stateAdapter),
        );
        const client = createClient({
          stateAdapter,
          notifyAdapter,
          jobTypes,
        });

        const chain = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChain({
              ...txCtx,
              typeName: "notification",
              input: { message: "hello" },
            }),
          ),
        );

        const job = yield* step(client.getJob({ id: chain.id }));

        assert.notEqual(job, null);
        assert.equal(job!.typeName, "notification");
      }),
    },

    {
      name: "getJob > getJob throws on typeName mismatch",
      run: dynamicSyncAsync(function* ({ createStateAdapter, createNotifyAdapter }) {
        const stateAdapter = yield* resource(createCaseStateAdapter(createStateAdapter));
        const notifyAdapter = yield* resource(
          createCaseNotifyAdapter(createNotifyAdapter, stateAdapter),
        );
        const client = createClient({
          stateAdapter,
          notifyAdapter,
          jobTypes,
        });

        const chain = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChain({
              ...txCtx,
              typeName: "notification",
              input: { message: "hello" },
            }),
          ),
        );

        yield* step(
          assertRejects(
            () => client.getJob({ typeName: "order", id: chain.id }),
            JobTypeMismatchError,
          ),
        );
      }),
    },

    {
      name: "getJobs > getJobs returns empty array for empty ids",
      run: dynamicSyncAsync(function* ({ createStateAdapter, createNotifyAdapter }) {
        const stateAdapter = yield* resource(createCaseStateAdapter(createStateAdapter));
        const notifyAdapter = yield* resource(
          createCaseNotifyAdapter(createNotifyAdapter, stateAdapter),
        );
        const client = createClient({
          stateAdapter,
          notifyAdapter,
          jobTypes,
        });

        const jobs = yield* step(client.getJobs({ ids: [] }));

        assert.deepEqual(jobs, []);
      }),
    },

    {
      name: "getJobs > getJobs returns undefined for nonexistent ids",
      run: dynamicSyncAsync(function* ({ createStateAdapter, createNotifyAdapter }) {
        const stateAdapter = yield* resource(createCaseStateAdapter(createStateAdapter));
        const notifyAdapter = yield* resource(
          createCaseNotifyAdapter(createNotifyAdapter, stateAdapter),
        );
        const client = createClient({
          stateAdapter,
          notifyAdapter,
          jobTypes,
        });

        const jobs = yield* step(
          client.getJobs({
            ids: ["00000000-0000-0000-0000-000000000000"],
          }),
        );

        assert.deepEqual(jobs, [undefined]);
      }),
    },

    {
      name: "getJobs > getJobs returns jobs in input order",
      run: dynamicSyncAsync(function* ({ createStateAdapter, createNotifyAdapter }) {
        const stateAdapter = yield* resource(createCaseStateAdapter(createStateAdapter));
        const notifyAdapter = yield* resource(
          createCaseNotifyAdapter(createNotifyAdapter, stateAdapter),
        );
        const client = createClient({
          stateAdapter,
          notifyAdapter,
          jobTypes,
        });

        const order = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChain({
              ...txCtx,
              typeName: "order",
              input: { amount: 42 },
            }),
          ),
        );
        const notification = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChain({
              ...txCtx,
              typeName: "notification",
              input: { message: "hello" },
            }),
          ),
        );

        const jobs = yield* step(client.getJobs({ ids: [notification.id, order.id] }));

        assert.equal(jobs.length, 2);
        assert.equal(jobs[0]!.id, notification.id);
        assert.equal(jobs[1]!.id, order.id);
      }),
    },

    {
      name: "getJobs > getJobs returns mix of found and undefined",
      run: dynamicSyncAsync(function* ({ createStateAdapter, createNotifyAdapter }) {
        const stateAdapter = yield* resource(createCaseStateAdapter(createStateAdapter));
        const notifyAdapter = yield* resource(
          createCaseNotifyAdapter(createNotifyAdapter, stateAdapter),
        );
        const client = createClient({
          stateAdapter,
          notifyAdapter,
          jobTypes,
        });

        const created = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChain({
              ...txCtx,
              typeName: "notification",
              input: { message: "hello" },
            }),
          ),
        );

        const jobs = yield* step(
          client.getJobs({
            ids: ["00000000-0000-0000-0000-000000000000", created.id],
          }),
        );

        assert.equal(jobs.length, 2);
        assert.equal(jobs[0], undefined);
        assert.equal(jobs[1]!.id, created.id);
      }),
    },

    {
      name: "getJobs > getJobs narrows return type by typeName",
      run: dynamicSyncAsync(function* ({ createStateAdapter, createNotifyAdapter }) {
        const stateAdapter = yield* resource(createCaseStateAdapter(createStateAdapter));
        const notifyAdapter = yield* resource(
          createCaseNotifyAdapter(createNotifyAdapter, stateAdapter),
        );
        const client = createClient({
          stateAdapter,
          notifyAdapter,
          jobTypes,
        });

        const created = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChain({
              ...txCtx,
              typeName: "notification",
              input: { message: "hello" },
            }),
          ),
        );

        const jobs = yield* step(
          client.getJobs({
            typeName: "notification",
            ids: [created.id],
          }),
        );

        assert.equal(jobs.length, 1);
      }),
    },

    {
      name: "getJobs > getJobs throws JobsTypeMismatchError listing every job whose type differs",
      run: dynamicSyncAsync(function* ({ createStateAdapter, createNotifyAdapter }) {
        const stateAdapter = yield* resource(createCaseStateAdapter(createStateAdapter));
        const notifyAdapter = yield* resource(
          createCaseNotifyAdapter(createNotifyAdapter, stateAdapter),
        );
        const client = createClient({
          stateAdapter,
          notifyAdapter,
          jobTypes,
        });

        const [first, matching, second] = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChains({
              ...txCtx,
              items: [
                { typeName: "notification", input: { message: "hello" } },
                { typeName: "order", input: { amount: 42 } },
                { typeName: "notification", input: { message: "hello" } },
              ],
            }),
          ),
        );

        yield* step(
          assertRejects(
            () => client.getJobs({ typeName: "order", ids: [first.id, matching.id, second.id] }),
            (error) => {
              assert.ok(error instanceof JobsTypeMismatchError);
              assert.deepEqual(error.jobIds, [first.id, second.id]);
              assert.deepEqual(error.actualTypeNames, ["notification", "notification"]);
              return true;
            },
          ),
        );
      }),
    },

    {
      name: "getJobs > getJobs skips typeName check for undefined entries",
      run: dynamicSyncAsync(function* ({ createStateAdapter, createNotifyAdapter }) {
        const stateAdapter = yield* resource(createCaseStateAdapter(createStateAdapter));
        const notifyAdapter = yield* resource(
          createCaseNotifyAdapter(createNotifyAdapter, stateAdapter),
        );
        const client = createClient({
          stateAdapter,
          notifyAdapter,
          jobTypes,
        });

        const jobs = yield* step(
          client.getJobs({
            typeName: "order",
            ids: ["00000000-0000-0000-0000-000000000000"],
          }),
        );

        assert.deepEqual(jobs, [undefined]);
      }),
    },

    {
      name: "getChainTypeNames > getChainTypeNames returns empty array when no chains exist",
      run: dynamicSyncAsync(function* ({ createStateAdapter, createNotifyAdapter }) {
        const stateAdapter = yield* resource(createCaseStateAdapter(createStateAdapter));
        const notifyAdapter = yield* resource(
          createCaseNotifyAdapter(createNotifyAdapter, stateAdapter),
        );
        const client = createClient({
          stateAdapter,
          notifyAdapter,
          jobTypes,
        });

        const names = yield* step(client.getChainTypeNames());

        assert.deepEqual(names, []);
      }),
    },

    {
      name: "getChainTypeNames > getChainTypeNames returns sorted distinct chain type names",
      run: dynamicSyncAsync(function* ({ createStateAdapter, createNotifyAdapter }) {
        const stateAdapter = yield* resource(createCaseStateAdapter(createStateAdapter));
        const notifyAdapter = yield* resource(
          createCaseNotifyAdapter(createNotifyAdapter, stateAdapter),
        );
        const client = createClient({
          stateAdapter,
          notifyAdapter,
          jobTypes,
        });

        yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChain({
              ...txCtx,
              typeName: "notification",
              input: { message: "hi" },
            }),
          ),
        );
        yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChain({
              ...txCtx,
              typeName: "order",
              input: { amount: 1 },
            }),
          ),
        );
        yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChain({
              ...txCtx,
              typeName: "order",
              input: { amount: 2 },
            }),
          ),
        );

        const names = yield* step(client.getChainTypeNames());

        assert.deepEqual(names, ["notification", "order"]);
      }),
    },

    {
      name: "getChainTypeNames > getChainTypeNames does not include continuation-only type names",
      run: dynamicSyncAsync(function* ({ createStateAdapter, createNotifyAdapter }) {
        const stateAdapter = yield* resource(createCaseStateAdapter(createStateAdapter));
        const notifyAdapter = yield* resource(
          createCaseNotifyAdapter(createNotifyAdapter, stateAdapter),
        );
        const client = createClient({
          stateAdapter,
          notifyAdapter,
          jobTypes,
        });

        const order = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChain({
              ...txCtx,
              typeName: "order",
              input: { amount: 1 },
            }),
          ),
        );

        yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.applyJobOutcome({
              ...txCtx,
              job: { id: order.id, typeName: "order" },
              continueWith: { typeName: "order_fulfill", input: { orderId: "o1" } },
            }),
          ),
        );

        const names = yield* step(client.getChainTypeNames());

        assert.deepEqual(names, ["order"]);
      }),
    },

    {
      name: "getJobTypeNames > getJobTypeNames returns empty array when no jobs exist",
      run: dynamicSyncAsync(function* ({ createStateAdapter, createNotifyAdapter }) {
        const stateAdapter = yield* resource(createCaseStateAdapter(createStateAdapter));
        const notifyAdapter = yield* resource(
          createCaseNotifyAdapter(createNotifyAdapter, stateAdapter),
        );
        const client = createClient({
          stateAdapter,
          notifyAdapter,
          jobTypes,
        });

        const names = yield* step(client.getJobTypeNames());

        assert.deepEqual(names, []);
      }),
    },

    {
      name: "getJobTypeNames > getJobTypeNames returns sorted distinct job type names",
      run: dynamicSyncAsync(function* ({ createStateAdapter, createNotifyAdapter }) {
        const stateAdapter = yield* resource(createCaseStateAdapter(createStateAdapter));
        const notifyAdapter = yield* resource(
          createCaseNotifyAdapter(createNotifyAdapter, stateAdapter),
        );
        const client = createClient({
          stateAdapter,
          notifyAdapter,
          jobTypes,
        });

        yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChain({
              ...txCtx,
              typeName: "notification",
              input: { message: "hi" },
            }),
          ),
        );
        yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChain({
              ...txCtx,
              typeName: "order",
              input: { amount: 1 },
            }),
          ),
        );
        yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChain({
              ...txCtx,
              typeName: "order",
              input: { amount: 2 },
            }),
          ),
        );

        const names = yield* step(client.getJobTypeNames());

        assert.deepEqual(names, ["notification", "order"]);
      }),
    },

    {
      name: "getJobTypeNames > getJobTypeNames includes continuation job type names",
      run: dynamicSyncAsync(function* ({ createStateAdapter, createNotifyAdapter }) {
        const stateAdapter = yield* resource(createCaseStateAdapter(createStateAdapter));
        const notifyAdapter = yield* resource(
          createCaseNotifyAdapter(createNotifyAdapter, stateAdapter),
        );
        const client = createClient({
          stateAdapter,
          notifyAdapter,
          jobTypes,
        });

        const order = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChain({
              ...txCtx,
              typeName: "order",
              input: { amount: 1 },
            }),
          ),
        );

        yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.applyJobOutcome({
              ...txCtx,
              job: { id: order.id, typeName: "order" },
              continueWith: { typeName: "order_fulfill", input: { orderId: "o1" } },
            }),
          ),
        );

        const names = yield* step(client.getJobTypeNames());

        assert.deepEqual(names, ["order", "order_fulfill"]);
      }),
    },

    {
      name: "countChains > returns empty array for empty input",
      run: dynamicSyncAsync(function* ({ createStateAdapter, createNotifyAdapter }) {
        const stateAdapter = yield* resource(createCaseStateAdapter(createStateAdapter));
        const notifyAdapter = yield* resource(
          createCaseNotifyAdapter(createNotifyAdapter, stateAdapter),
        );
        const client = createClient({
          stateAdapter,
          notifyAdapter,
          jobTypes,
        });

        const counts = yield* step(client.countChains({ filters: [] }));
        assert.deepEqual(counts, []);
      }),
    },

    {
      name: "countChains > counts pending chains",
      run: dynamicSyncAsync(function* ({ createStateAdapter, createNotifyAdapter }) {
        const stateAdapter = yield* resource(createCaseStateAdapter(createStateAdapter));
        const notifyAdapter = yield* resource(
          createCaseNotifyAdapter(createNotifyAdapter, stateAdapter),
        );
        const client = createClient({
          stateAdapter,
          notifyAdapter,
          jobTypes,
        });

        yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChain({ ...txCtx, typeName: "order", input: { amount: 1 } }),
          ),
        );
        yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChain({
              ...txCtx,
              typeName: "notification",
              input: { message: "hi" },
            }),
          ),
        );

        const counts = yield* step(
          client.countChains({
            filters: [
              { typeName: "order", status: "pending" },
              { typeName: "notification", status: "pending" },
              { typeName: "report", status: "pending" },
              { typeName: "order", status: "completed" },
            ],
          }),
        );

        assert.deepEqual(counts, [
          { count: 1, hasMore: false },
          { count: 1, hasMore: false },
          { count: 0, hasMore: false },
          { count: 0, hasMore: false },
        ]);
      }),
    },

    {
      name: "countChains > counts completed chains",
      run: dynamicSyncAsync(function* ({ createStateAdapter, createNotifyAdapter }) {
        const stateAdapter = yield* resource(createCaseStateAdapter(createStateAdapter));
        const notifyAdapter = yield* resource(
          createCaseNotifyAdapter(createNotifyAdapter, stateAdapter),
        );
        const jobTypes = defineJobTypes({
          task_a: {
            entry: true,
            input: typed<null>(),
            output: typed<null>(),
          },
          task_b: {
            entry: true,
            input: typed<null>(),
            output: typed<null>(),
          },
        });
        const client = createClient({
          stateAdapter,
          notifyAdapter,
          jobTypes,
        });

        const chainA = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChain({ ...txCtx, typeName: "task_a", input: null }),
          ),
        );
        yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChain({ ...txCtx, typeName: "task_a", input: null }),
          ),
        );
        yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChain({ ...txCtx, typeName: "task_b", input: null }),
          ),
        );

        const workerRunner = yield* resource(
          createWorkerRunner({
            client,
            concurrency: 1,
            processors: createProcessors({
              client,
              jobTypes,
              processors: {
                task_a: {
                  attemptHandler: async ({ applyJobOutcome }) => {
                    await stateAdapter.withTransaction((txCtx) =>
                      applyJobOutcome({ ...txCtx, output: null }),
                    );
                  },
                },
                task_b: {
                  attemptHandler: async ({ applyJobOutcome }) => {
                    await stateAdapter.withTransaction((txCtx) =>
                      applyJobOutcome({ ...txCtx, output: null }),
                    );
                  },
                },
              },
            }),
          }),
        );

        yield* wait(workerRunner.start());
        yield* wait(client.awaitChain({ chain: chainA, ...completionOptions }));
        yield* wait(workerRunner.close());

        const [aCompleted, aAll, bAll] = yield* step(
          client.countChains({
            filters: [
              { typeName: "task_a", status: "completed" },
              { typeName: "task_a" },
              { typeName: "task_b" },
            ],
          }),
        );

        assert.ok(aCompleted.count >= 1);
        assert.equal(aAll.count, 2);
        assert.ok(bAll.count >= 1);
      }),
    },

    {
      name: "countJobs > returns empty array for empty input",
      run: dynamicSyncAsync(function* ({ createStateAdapter, createNotifyAdapter }) {
        const stateAdapter = yield* resource(createCaseStateAdapter(createStateAdapter));
        const notifyAdapter = yield* resource(
          createCaseNotifyAdapter(createNotifyAdapter, stateAdapter),
        );
        const client = createClient({
          stateAdapter,
          notifyAdapter,
          jobTypes,
        });

        const counts = yield* step(client.countJobs({ filters: [] }));
        assert.deepEqual(counts, []);
      }),
    },

    {
      name: "countJobs > counts pending jobs",
      run: dynamicSyncAsync(function* ({ createStateAdapter, createNotifyAdapter }) {
        const stateAdapter = yield* resource(createCaseStateAdapter(createStateAdapter));
        const notifyAdapter = yield* resource(
          createCaseNotifyAdapter(createNotifyAdapter, stateAdapter),
        );
        const client = createClient({
          stateAdapter,
          notifyAdapter,
          jobTypes,
        });

        yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChain({ ...txCtx, typeName: "order", input: { amount: 1 } }),
          ),
        );
        yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChain({ ...txCtx, typeName: "order", input: { amount: 2 } }),
          ),
        );
        yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChain({
              ...txCtx,
              typeName: "notification",
              input: { message: "hi" },
            }),
          ),
        );

        const counts = yield* step(
          client.countJobs({
            filters: [
              { typeName: "order", status: "pending" },
              { typeName: "notification", status: "pending" },
              { typeName: "report", status: "pending" },
              { typeName: "order", status: "running" },
              { typeName: "order" },
            ],
          }),
        );

        assert.deepEqual(counts, [
          { count: 2, hasMore: false },
          { count: 1, hasMore: false },
          { count: 0, hasMore: false },
          { count: 0, hasMore: false },
          { count: 2, hasMore: false },
        ]);
      }),
    },

    {
      name: "countJobs > counts running and completed jobs",
      run: dynamicSyncAsync(function* ({ createStateAdapter, createNotifyAdapter }) {
        const stateAdapter = yield* resource(createCaseStateAdapter(createStateAdapter));
        const notifyAdapter = yield* resource(
          createCaseNotifyAdapter(createNotifyAdapter, stateAdapter),
        );
        const jobTypes = defineJobTypes({
          task_a: {
            entry: true,
            input: typed<null>(),
            output: typed<null>(),
          },
          task_b: {
            entry: true,
            input: typed<null>(),
            output: typed<null>(),
          },
        });
        const client = createClient({
          stateAdapter,
          notifyAdapter,
          jobTypes,
        });

        yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChain({ ...txCtx, typeName: "task_a", input: null }),
          ),
        );
        const toComplete = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChain({ ...txCtx, typeName: "task_a", input: null }),
          ),
        );
        yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChain({ ...txCtx, typeName: "task_b", input: null }),
          ),
        );

        const workerRunner = yield* resource(
          createWorkerRunner({
            client,
            concurrency: 1,
            processors: createProcessors({
              client,
              jobTypes,
              processors: {
                task_a: {
                  attemptHandler: async ({ applyJobOutcome }) => {
                    await stateAdapter.withTransaction((txCtx) =>
                      applyJobOutcome({ ...txCtx, output: null }),
                    );
                  },
                },
                task_b: {
                  attemptHandler: async ({ applyJobOutcome }) => {
                    await stateAdapter.withTransaction((txCtx) =>
                      applyJobOutcome({ ...txCtx, output: null }),
                    );
                  },
                },
              },
            }),
          }),
        );

        yield* wait(workerRunner.start());
        yield* wait(client.awaitChain({ chain: toComplete, ...completionOptions }));
        yield* wait(workerRunner.close());

        const [aCompleted, aAll, bAll] = yield* step(
          client.countJobs({
            filters: [
              { typeName: "task_a", status: "completed" },
              { typeName: "task_a" },
              { typeName: "task_b" },
            ],
          }),
        );

        assert.ok(aCompleted.count >= 1);
        assert.equal(aAll.count, 2);
        assert.ok(bAll.count >= 1);
      }),
    },

    {
      name: "listChains > listChains returns empty page when no chains exist",
      run: dynamicSyncAsync(function* ({ createStateAdapter, createNotifyAdapter }) {
        const stateAdapter = yield* resource(createCaseStateAdapter(createStateAdapter));
        const notifyAdapter = yield* resource(
          createCaseNotifyAdapter(createNotifyAdapter, stateAdapter),
        );
        const client = createClient({
          stateAdapter,
          notifyAdapter,
          jobTypes,
        });

        const page = yield* step(client.listChains({ typeName: "order" }));

        assert.deepEqual(page.items, []);
        assert.equal(page.nextCursor, null);
      }),
    },

    {
      name: "listChains > listChains returns chains of the given type",
      run: dynamicSyncAsync(function* ({ createStateAdapter, createNotifyAdapter }) {
        const stateAdapter = yield* resource(createCaseStateAdapter(createStateAdapter));
        const notifyAdapter = yield* resource(
          createCaseNotifyAdapter(createNotifyAdapter, stateAdapter),
        );
        const client = createClient({
          stateAdapter,
          notifyAdapter,
          jobTypes,
        });

        const chain1 = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChain({
              ...txCtx,
              typeName: "order",
              input: { amount: 100 },
            }),
          ),
        );
        yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChain({
              ...txCtx,
              typeName: "notification",
              input: { message: "hi" },
            }),
          ),
        );

        const page = yield* step(client.listChains({ typeName: "order" }));

        assert.equal(page.items.length, 1);
        assert.equal(page.items[0].id, chain1.id);
      }),
    },

    {
      name: "listChains > listChains filters root-only (excludes blocker chains)",
      run: dynamicSyncAsync(function* ({ createStateAdapter, createNotifyAdapter }) {
        const stateAdapter = yield* resource(createCaseStateAdapter(createStateAdapter));
        const notifyAdapter = yield* resource(
          createCaseNotifyAdapter(createNotifyAdapter, stateAdapter),
        );
        const client = createClient({
          stateAdapter,
          notifyAdapter,
          jobTypes,
        });

        const order = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChain({
              ...txCtx,
              typeName: "order",
              input: { amount: 50 },
            }),
          ),
        );
        yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChain({
              ...txCtx,
              typeName: "report",
              input: { type: "summary" },
              blockers: [order],
            }),
          ),
        );

        const allChains = yield* step(client.listChains({ typeName: "order" }));
        const rootChains = yield* step(client.listChains({ typeName: "order", blocking: false }));

        assert.equal(allChains.items.length, 1);
        assert.equal(rootChains.items.length, 0);
      }),
    },

    {
      name: "listChains > listChains filters by status",
      run: dynamicSyncAsync(function* ({ createStateAdapter, createNotifyAdapter }) {
        const stateAdapter = yield* resource(createCaseStateAdapter(createStateAdapter));
        const notifyAdapter = yield* resource(
          createCaseNotifyAdapter(createNotifyAdapter, stateAdapter),
        );
        const client = createClient({
          stateAdapter,
          notifyAdapter,
          jobTypes,
        });

        yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChain({
              ...txCtx,
              typeName: "order",
              input: { amount: 50 },
            }),
          ),
        );
        yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChain({
              ...txCtx,
              typeName: "notification",
              input: { message: "hi" },
            }),
          ),
        );

        const pending = yield* step(client.listChains({ typeName: "order", status: "pending" }));
        const running = yield* step(client.listChains({ typeName: "order", status: "running" }));

        assert.equal(pending.items.length, 1);
        assert.equal(running.items.length, 0);
      }),
    },

    {
      name: "listJobs and countJobs reject a minConsecutiveFailures that is not a positive integer",
      run: dynamicSyncAsync(function* ({ createStateAdapter, createNotifyAdapter }) {
        const stateAdapter = yield* resource(createCaseStateAdapter(createStateAdapter));
        const notifyAdapter = yield* resource(
          createCaseNotifyAdapter(createNotifyAdapter, stateAdapter),
        );
        const client = createClient({ stateAdapter, notifyAdapter, jobTypes });

        for (const minimum of [0, 1.5, -1]) {
          yield* step(
            assertRejects(
              () => client.listJobs({ typeName: "order", minConsecutiveFailures: minimum }),
              Error,
            ),
          );
          yield* step(
            assertRejects(
              () =>
                client.countJobs({
                  filters: [{ typeName: "order", minConsecutiveFailures: minimum }],
                }),
              Error,
            ),
          );
        }
      }),
    },

    {
      name: "listJobs and countJobs match by consecutive failures until the job completes",
      run: dynamicSyncAsync(function* ({ createStateAdapter, createNotifyAdapter }) {
        const stateAdapter = yield* resource(createCaseStateAdapter(createStateAdapter));
        const notifyAdapter = yield* resource(
          createCaseNotifyAdapter(createNotifyAdapter, stateAdapter),
        );
        const flakyJobTypes = defineJobTypes({
          flaky: {
            entry: true,
            input: typed<null>(),
            output: typed<null>(),
          },
        });
        const client = createClient({ stateAdapter, notifyAdapter, jobTypes: flakyJobTypes });
        const release = new AbortController();
        const workerRunner = yield* resource(
          createWorkerRunner({
            client,
            concurrency: 1,
            processors: createProcessors({
              client,
              jobTypes: flakyJobTypes,
              processors: {
                flaky: {
                  backoffConfig: { initialDelayMs: 1, multiplier: 1, maxDelayMs: 1 },
                  attemptHandler: async ({ applyJobOutcome }) => {
                    if (!release.signal.aborted) {
                      throw new Error("not released");
                    }
                    await stateAdapter.withTransaction((txCtx) =>
                      applyJobOutcome({ ...txCtx, output: null }),
                    );
                  },
                },
              },
            }),
          }),
        );

        const chain = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChain({ ...txCtx, typeName: "flaky", input: null }),
          ),
        );
        yield* wait(workerRunner.start());
        yield* wait(
          retryUntilPasses(
            async () => {
              const job = await client.getJob({ id: chain.id });
              assert.ok(job !== undefined && job.consecutiveFailures >= 2);
            },
            { timeoutMs: 5000, intervalMs: 5 },
          ),
        );

        const failingJobs = yield* step(
          client.listJobs({ typeName: "flaky", minConsecutiveFailures: 2 }),
        );
        assert.deepEqual(
          failingJobs.items.map((job) => job.id),
          [chain.id],
        );
        assert.deepEqual(
          yield* step(
            client.countJobs({ filters: [{ typeName: "flaky", minConsecutiveFailures: 2 }] }),
          ),
          [{ count: 1, hasMore: false }],
        );

        release.abort();
        yield* wait(client.awaitChain({ chain, ...completionOptions }));

        assert.equal((yield* step(client.getJob({ id: chain.id })))?.consecutiveFailures, 0);
        assert.deepEqual(
          (yield* step(client.listJobs({ typeName: "flaky", minConsecutiveFailures: 1 }))).items,
          [],
        );
        assert.deepEqual(
          yield* step(
            client.countJobs({ filters: [{ typeName: "flaky", minConsecutiveFailures: 1 }] }),
          ),
          [{ count: 0, hasMore: false }],
        );
      }),
    },

    {
      name: "listChains > listChains orders ascending",
      run: dynamicSyncAsync(function* ({ createStateAdapter, createNotifyAdapter }) {
        const stateAdapter = yield* resource(createCaseStateAdapter(createStateAdapter));
        const notifyAdapter = yield* resource(
          createCaseNotifyAdapter(createNotifyAdapter, stateAdapter),
        );
        const client = createClient({
          stateAdapter,
          notifyAdapter,
          jobTypes,
        });

        yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChain({
              ...txCtx,
              typeName: "order",
              input: { amount: 1 },
            }),
          ),
        );
        yield* wait(sleep(5));
        yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChain({
              ...txCtx,
              typeName: "order",
              input: { amount: 2 },
            }),
          ),
        );

        const desc = yield* step(client.listChains({ typeName: "order" }));
        const asc = yield* step(client.listChains({ typeName: "order", orderDirection: "asc" }));

        assert.equal(desc.items.length, 2);
        assert.equal(asc.items.length, 2);
        assert.equal(asc.items[0].id, desc.items[1].id);
        assert.equal(asc.items[1].id, desc.items[0].id);
      }),
    },

    {
      name: "listChains > listChains paginates with cursor",
      run: dynamicSyncAsync(function* ({ createStateAdapter, createNotifyAdapter }) {
        const stateAdapter = yield* resource(createCaseStateAdapter(createStateAdapter));
        const notifyAdapter = yield* resource(
          createCaseNotifyAdapter(createNotifyAdapter, stateAdapter),
        );
        const client = createClient({
          stateAdapter,
          notifyAdapter,
          jobTypes,
        });

        yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChain({
              ...txCtx,
              typeName: "order",
              input: { amount: 1 },
            }),
          ),
        );
        yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChain({
              ...txCtx,
              typeName: "order",
              input: { amount: 2 },
            }),
          ),
        );
        yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChain({
              ...txCtx,
              typeName: "order",
              input: { amount: 3 },
            }),
          ),
        );

        const page1 = yield* step(client.listChains({ typeName: "order", limit: 2 }));
        assert.equal(page1.items.length, 2);
        assert.notEqual(page1.nextCursor, null);

        const page2 = yield* step(
          client.listChains({
            typeName: "order",
            limit: 2,
            cursor: page1.nextCursor!,
          }),
        );
        assert.equal(page2.items.length, 1);
        assert.equal(page2.nextCursor, null);

        const allIds = [...page1.items, ...page2.items].map((c) => c.id);
        assert.equal(new Set(allIds).size, 3);
      }),
    },

    {
      name: "listChains > listChains filters by date range",
      run: dynamicSyncAsync(function* ({ createStateAdapter, createNotifyAdapter }) {
        const stateAdapter = yield* resource(createCaseStateAdapter(createStateAdapter));
        const notifyAdapter = yield* resource(
          createCaseNotifyAdapter(createNotifyAdapter, stateAdapter),
        );
        const client = createClient({
          stateAdapter,
          notifyAdapter,
          jobTypes,
        });

        const first = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChain({
              ...txCtx,
              typeName: "order",
              input: { amount: 1 },
            }),
          ),
        );
        const second = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChain({
              ...txCtx,
              typeName: "order",
              input: { amount: 2 },
            }),
          ),
        );

        const createdMs = [first.createdAt.getTime(), second.createdAt.getTime()];
        const earliest = Math.min(...createdMs);
        const latest = Math.max(...createdMs);

        const page = yield* step(
          client.listChains({
            typeName: "order",
            from: new Date(earliest - 1000),
            to: new Date(latest + 1000),
          }),
        );

        assert.equal(page.items.length, 2);

        const empty = yield* step(
          client.listChains({
            typeName: "order",
            from: new Date(latest + 60_000),
          }),
        );
        assert.equal(empty.items.length, 0);
      }),
    },

    {
      name: "listChains > listChains sorts completed chains by completedAt when orderBy is completedAt",
      run: dynamicSyncAsync(function* ({ createStateAdapter, createNotifyAdapter }) {
        const stateAdapter = yield* resource(createCaseStateAdapter(createStateAdapter));
        const notifyAdapter = yield* resource(
          createCaseNotifyAdapter(createNotifyAdapter, stateAdapter),
        );
        const jobTypes = defineJobTypes({
          task_a: {
            entry: true,
            input: typed<null>(),
            output: typed<null>(),
          },
          task_b: {
            entry: true,
            input: typed<null>(),
            output: typed<null>(),
          },
        });

        const client = createClient({
          stateAdapter,
          notifyAdapter,
          jobTypes,
        });

        const workerRunner = yield* resource(
          createWorkerRunner({
            client,
            concurrency: 1,
            processors: createProcessors({
              client,
              jobTypes,
              processors: {
                task_a: {
                  attemptHandler: async ({ applyJobOutcome }) => {
                    await stateAdapter.withTransaction((txCtx) =>
                      applyJobOutcome({ ...txCtx, output: null }),
                    );
                  },
                },
                task_b: {
                  attemptHandler: async ({ applyJobOutcome }) => {
                    await stateAdapter.withTransaction((txCtx) =>
                      applyJobOutcome({ ...txCtx, output: null }),
                    );
                  },
                },
              },
            }),
          }),
        );

        const chainA = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChain({ ...txCtx, typeName: "task_a", input: null }),
          ),
        );
        yield* wait(sleep(5));
        const chainB = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChain({ ...txCtx, typeName: "task_a", input: null }),
          ),
        );

        yield* wait(workerRunner.start());
        yield* wait(client.awaitChain({ chain: chainA, ...completionOptions }));
        yield* wait(client.awaitChain({ chain: chainB, ...completionOptions }));

        const byCreatedAt = yield* step(
          client.listChains({
            typeName: "task_a",
            orderBy: "createdAt",
            orderDirection: "asc",
          }),
        );
        assert.equal(byCreatedAt.items[0].id, chainA.id);
        assert.equal(byCreatedAt.items[1].id, chainB.id);

        const byCompletedAt = yield* step(
          client.listChains({
            typeName: "task_a",
            status: "completed",
            orderBy: "completedAt",
            orderDirection: "desc",
          }),
        );
        assert.equal(byCompletedAt.items.length, 2);
        const [first, second] = byCompletedAt.items;
        assert.equal(first.status, "completed");
        assert.equal(second.status, "completed");
        if (first.status === "completed" && second.status === "completed") {
          assert.ok(first.completedAt.getTime() >= second.completedAt.getTime());
        }
      }),
    },

    {
      name: "listChains > listChains returns correct chain shape",
      run: dynamicSyncAsync(function* ({ createStateAdapter, createNotifyAdapter }) {
        const stateAdapter = yield* resource(createCaseStateAdapter(createStateAdapter));
        const notifyAdapter = yield* resource(
          createCaseNotifyAdapter(createNotifyAdapter, stateAdapter),
        );
        const client = createClient({
          stateAdapter,
          notifyAdapter,
          jobTypes,
        });

        const chain = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChain({
              ...txCtx,
              typeName: "order",
              input: { amount: 42 },
            }),
          ),
        );

        const page = yield* step(
          client.listChains({
            typeName: "order",
          }),
        );

        const result = page.items[0];
        assert.equal(result.id, chain.id);
        assert.equal(result.typeName, "order");
        assert.deepEqual(result.input, { amount: 42 });
        assert.equal(result.status, "pending");
        const resultJob = yield* step(client.getJob({ id: chain.id }));
        assert.equal(resultJob!.status, "pending");
        assert.ok(result.createdAt instanceof Date);
      }),
    },

    {
      name: "listJobs > listJobs returns empty page when no jobs exist",
      run: dynamicSyncAsync(function* ({ createStateAdapter, createNotifyAdapter }) {
        const stateAdapter = yield* resource(createCaseStateAdapter(createStateAdapter));
        const notifyAdapter = yield* resource(
          createCaseNotifyAdapter(createNotifyAdapter, stateAdapter),
        );
        const client = createClient({
          stateAdapter,
          notifyAdapter,
          jobTypes,
        });

        const page = yield* step(client.listJobs({ typeName: "order" }));

        assert.deepEqual(page.items, []);
        assert.equal(page.nextCursor, null);
      }),
    },

    {
      name: "listJobs > listJobs returns jobs of the given type",
      run: dynamicSyncAsync(function* ({ createStateAdapter, createNotifyAdapter }) {
        const stateAdapter = yield* resource(createCaseStateAdapter(createStateAdapter));
        const notifyAdapter = yield* resource(
          createCaseNotifyAdapter(createNotifyAdapter, stateAdapter),
        );
        const client = createClient({
          stateAdapter,
          notifyAdapter,
          jobTypes,
        });

        yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChain({
              ...txCtx,
              typeName: "order",
              input: { amount: 100 },
            }),
          ),
        );
        yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChain({
              ...txCtx,
              typeName: "notification",
              input: { message: "hi" },
            }),
          ),
        );

        const page = yield* step(client.listJobs({ typeName: "order" }));

        assert.equal(page.items.length, 1);
      }),
    },

    {
      name: "listJobs > listJobs filters by status",
      run: dynamicSyncAsync(function* ({ createStateAdapter, createNotifyAdapter }) {
        const stateAdapter = yield* resource(createCaseStateAdapter(createStateAdapter));
        const notifyAdapter = yield* resource(
          createCaseNotifyAdapter(createNotifyAdapter, stateAdapter),
        );
        const client = createClient({
          stateAdapter,
          notifyAdapter,
          jobTypes,
        });

        const order = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChain({
              ...txCtx,
              typeName: "order",
              input: { amount: 50 },
            }),
          ),
        );
        yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChain({
              ...txCtx,
              typeName: "notification",
              input: { message: "hi" },
            }),
          ),
        );
        yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChain({
              ...txCtx,
              typeName: "report",
              input: { type: "summary" },
              blockers: [order],
            }),
          ),
        );

        const pending = yield* step(client.listJobs({ typeName: "report", status: "pending" }));
        const blocked = yield* step(client.listJobs({ typeName: "report", status: "blocked" }));
        const runnable = yield* step(client.listJobs({ typeName: "order", status: "pending" }));

        assert.equal(pending.items.length, 0);

        assert.equal(blocked.items.length, 1);
        assert.equal(blocked.items[0].typeName, "report");
        assert.equal(blocked.items[0].status, "blocked");

        assert.equal(runnable.items.length, 1);
        assert.equal(runnable.items[0].typeName, "order");
      }),
    },

    {
      name: "listJobs > listJobs orders ascending",
      run: dynamicSyncAsync(function* ({ createStateAdapter, createNotifyAdapter }) {
        const stateAdapter = yield* resource(createCaseStateAdapter(createStateAdapter));
        const notifyAdapter = yield* resource(
          createCaseNotifyAdapter(createNotifyAdapter, stateAdapter),
        );
        const client = createClient({
          stateAdapter,
          notifyAdapter,
          jobTypes,
        });

        yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChain({
              ...txCtx,
              typeName: "order",
              input: { amount: 1 },
            }),
          ),
        );
        yield* wait(sleep(5));
        yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChain({
              ...txCtx,
              typeName: "order",
              input: { amount: 2 },
            }),
          ),
        );

        const desc = yield* step(client.listJobs({ typeName: "order" }));
        const asc = yield* step(client.listJobs({ typeName: "order", orderDirection: "asc" }));

        assert.equal(desc.items.length, 2);
        assert.equal(asc.items.length, 2);
        assert.equal(asc.items[0].id, desc.items[1].id);
        assert.equal(asc.items[1].id, desc.items[0].id);
      }),
    },

    {
      name: "listJobs > listJobs paginates with cursor",
      run: dynamicSyncAsync(function* ({ createStateAdapter, createNotifyAdapter }) {
        const stateAdapter = yield* resource(createCaseStateAdapter(createStateAdapter));
        const notifyAdapter = yield* resource(
          createCaseNotifyAdapter(createNotifyAdapter, stateAdapter),
        );
        const client = createClient({
          stateAdapter,
          notifyAdapter,
          jobTypes,
        });

        yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChain({
              ...txCtx,
              typeName: "order",
              input: { amount: 1 },
            }),
          ),
        );
        yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChain({
              ...txCtx,
              typeName: "order",
              input: { amount: 2 },
            }),
          ),
        );
        yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChain({
              ...txCtx,
              typeName: "order",
              input: { amount: 3 },
            }),
          ),
        );

        const page1 = yield* step(client.listJobs({ typeName: "order", limit: 2 }));
        assert.equal(page1.items.length, 2);
        assert.notEqual(page1.nextCursor, null);

        const page2 = yield* step(
          client.listJobs({
            typeName: "order",
            limit: 2,
            cursor: page1.nextCursor!,
          }),
        );
        assert.equal(page2.items.length, 1);
        assert.equal(page2.nextCursor, null);
      }),
    },

    {
      name: "listJobs > listJobs filters by date range",
      run: dynamicSyncAsync(function* ({ createStateAdapter, createNotifyAdapter }) {
        const stateAdapter = yield* resource(createCaseStateAdapter(createStateAdapter));
        const notifyAdapter = yield* resource(
          createCaseNotifyAdapter(createNotifyAdapter, stateAdapter),
        );
        const client = createClient({
          stateAdapter,
          notifyAdapter,
          jobTypes,
        });

        const first = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChain({
              ...txCtx,
              typeName: "order",
              input: { amount: 1 },
            }),
          ),
        );
        const second = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChain({
              ...txCtx,
              typeName: "order",
              input: { amount: 2 },
            }),
          ),
        );

        const createdMs = [first.createdAt.getTime(), second.createdAt.getTime()];
        const earliest = Math.min(...createdMs);
        const latest = Math.max(...createdMs);

        const page = yield* step(
          client.listJobs({
            typeName: "order",
            from: new Date(earliest - 1000),
            to: new Date(latest + 1000),
          }),
        );
        assert.equal(page.items.length, 2);

        const futureOnly = yield* step(
          client.listJobs({
            typeName: "order",
            from: new Date(latest + 60_000),
          }),
        );
        assert.equal(futureOnly.items.length, 0);

        const pastOnly = yield* step(
          client.listJobs({
            typeName: "order",
            to: new Date(earliest - 60_000),
          }),
        );
        assert.equal(pastOnly.items.length, 0);
      }),
    },

    {
      name: "listJobs > listJobs sorts completed jobs by completedAt when orderBy is completedAt",
      run: dynamicSyncAsync(function* ({ createStateAdapter, createNotifyAdapter }) {
        const stateAdapter = yield* resource(createCaseStateAdapter(createStateAdapter));
        const notifyAdapter = yield* resource(
          createCaseNotifyAdapter(createNotifyAdapter, stateAdapter),
        );
        const jobTypes = defineJobTypes({
          job_a: {
            entry: true,
            input: typed<null>(),
            output: typed<null>(),
          },
          job_b: {
            entry: true,
            input: typed<null>(),
            output: typed<null>(),
          },
        });

        const client = createClient({
          stateAdapter,
          notifyAdapter,
          jobTypes,
        });

        const workerRunner = yield* resource(
          createWorkerRunner({
            client,
            concurrency: 1,
            processors: createProcessors({
              client,
              jobTypes,
              processors: {
                job_a: {
                  attemptHandler: async ({ applyJobOutcome }) => {
                    await stateAdapter.withTransaction((txCtx) =>
                      applyJobOutcome({ ...txCtx, output: null }),
                    );
                  },
                },
                job_b: {
                  attemptHandler: async ({ applyJobOutcome }) => {
                    await stateAdapter.withTransaction((txCtx) =>
                      applyJobOutcome({ ...txCtx, output: null }),
                    );
                  },
                },
              },
            }),
          }),
        );

        const chainA = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChain({ ...txCtx, typeName: "job_a", input: null }),
          ),
        );
        yield* wait(sleep(5));
        const chainB = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChain({ ...txCtx, typeName: "job_a", input: null }),
          ),
        );

        yield* wait(workerRunner.start());
        yield* wait(client.awaitChain({ chain: chainA, ...completionOptions }));
        yield* wait(client.awaitChain({ chain: chainB, ...completionOptions }));

        const byCreatedAt = yield* step(
          client.listJobs({
            typeName: "job_a",
            orderBy: "createdAt",
            orderDirection: "asc",
          }),
        );
        assert.equal(byCreatedAt.items[0].id, chainA.id);
        assert.equal(byCreatedAt.items[1].id, chainB.id);

        const byCompletedAt = yield* step(
          client.listJobs({
            typeName: "job_a",
            status: "completed",
            orderBy: "completedAt",
            orderDirection: "desc",
          }),
        );
        assert.equal(byCompletedAt.items.length, 2);
        const [first, second] = byCompletedAt.items;
        assert.equal(first.status, "completed");
        assert.equal(second.status, "completed");
        if (first.status === "completed" && second.status === "completed") {
          assert.ok(first.completedAt.getTime() >= second.completedAt.getTime());
        }
      }),
    },

    {
      name: "listJobs > listJobs sorts pending jobs by scheduledAt when orderBy is scheduledAt",
      run: dynamicSyncAsync(function* ({ createStateAdapter, createNotifyAdapter }) {
        const stateAdapter = yield* resource(createCaseStateAdapter(createStateAdapter));
        const notifyAdapter = yield* resource(
          createCaseNotifyAdapter(createNotifyAdapter, stateAdapter),
        );
        const client = createClient({
          stateAdapter,
          notifyAdapter,
          jobTypes,
        });

        yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChain({
              ...txCtx,
              typeName: "order",
              input: { amount: 1 },
            }),
          ),
        );
        yield* wait(sleep(5));
        yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChain({
              ...txCtx,
              typeName: "order",
              input: { amount: 2 },
            }),
          ),
        );

        const byScheduledAt = yield* step(
          client.listJobs({
            typeName: "order",
            status: "pending",
            orderBy: "scheduledAt",
            orderDirection: "asc",
          }),
        );
        assert.equal(byScheduledAt.items.length, 2);
        assert.ok(
          byScheduledAt.items[0].scheduledAt.getTime() <=
            byScheduledAt.items[1].scheduledAt.getTime(),
        );
      }),
    },

    {
      name: "listJobs > listJobs returns correct job shape",
      run: dynamicSyncAsync(function* ({ createStateAdapter, createNotifyAdapter }) {
        const stateAdapter = yield* resource(createCaseStateAdapter(createStateAdapter));
        const notifyAdapter = yield* resource(
          createCaseNotifyAdapter(createNotifyAdapter, stateAdapter),
        );
        const client = createClient({
          stateAdapter,
          notifyAdapter,
          jobTypes,
        });

        yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChain({
              ...txCtx,
              typeName: "notification",
              input: { message: "test" },
            }),
          ),
        );

        const page = yield* step(client.listJobs({ typeName: "notification" }));
        const job = page.items[0];

        assert.equal(job.typeName, "notification");
        assert.deepEqual(job.input, { message: "test" });
        assert.equal(job.status, "pending");
        assert.ok(job.createdAt instanceof Date);
        assert.ok(job.scheduledAt instanceof Date);
        assert.equal(job.id, job.chainId);
        assert.equal(job.chainIndex, 0);
        assert.equal(job.attempt, 0);
      }),
    },

    {
      name: "listChainJobs > listChainJobs returns empty page for nonexistent chain",
      run: dynamicSyncAsync(function* ({ createStateAdapter, createNotifyAdapter }) {
        const stateAdapter = yield* resource(createCaseStateAdapter(createStateAdapter));
        const notifyAdapter = yield* resource(
          createCaseNotifyAdapter(createNotifyAdapter, stateAdapter),
        );
        const client = createClient({
          stateAdapter,
          notifyAdapter,
          jobTypes,
        });

        const page = yield* step(
          client.listChainJobs({
            chainId: "00000000-0000-0000-0000-000000000000",
          }),
        );

        assert.deepEqual(page.items, []);
      }),
    },

    {
      name: "listChainJobs > listChainJobs returns jobs in chain in continuedToId order",
      run: dynamicSyncAsync(function* ({ createStateAdapter, createNotifyAdapter }) {
        const stateAdapter = yield* resource(createCaseStateAdapter(createStateAdapter));
        const notifyAdapter = yield* resource(
          createCaseNotifyAdapter(createNotifyAdapter, stateAdapter),
        );
        const jobTypes = defineJobTypes({
          step: {
            entry: true,
            input: typed<{ n: number }>(),
            output: typed<{ done: boolean }>(),
            continueWith: typed<{ typeName: "step" }>(),
          },
        });

        const client = createClient({
          stateAdapter,
          notifyAdapter,
          jobTypes,
        });

        const workerRunner = yield* resource(
          createWorkerRunner({
            client,
            concurrency: 1,
            processors: createProcessors({
              client,
              jobTypes,
              processors: {
                step: {
                  attemptHandler: async ({ job, applyJobOutcome }) => {
                    await (job.input.n < 2
                      ? stateAdapter.withTransaction((txCtx) =>
                          applyJobOutcome({
                            ...txCtx,
                            continueWith: { typeName: "step", input: { n: job.input.n + 1 } },
                          }),
                        )
                      : stateAdapter.withTransaction((txCtx) =>
                          applyJobOutcome({ ...txCtx, output: { done: true } }),
                        ));
                  },
                },
              },
            }),
          }),
        );

        const chain = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChain({ ...txCtx, typeName: "step", input: { n: 0 } }),
          ),
        );

        yield* wait(workerRunner.start());
        yield* wait(client.awaitChain({ chain, ...completionOptions }));

        const page = yield* step(client.listChainJobs({ chainId: chain.id }));

        assert.equal(page.items.length, 3);
        const [first, second, third] = page.items;
        assert.deepEqual(first.input, { n: 0 });
        assert.deepEqual(second.input, { n: 1 });
        assert.deepEqual(third.input, { n: 2 });
        assert.equal(first.id, chain.id);
        assert.deepEqual(
          page.items.map((job) => job.chainIndex),
          [0, 1, 2],
        );
        for (const job of page.items) {
          assert.equal(job.chainId, chain.id);
          assert.equal(job.status, "completed");
        }
        assert.partialDeepStrictEqual(first, { status: "completed", continuedToId: second.id });
        assert.partialDeepStrictEqual(second, { status: "completed", continuedToId: third.id });
        assert.partialDeepStrictEqual(third, { status: "completed", continuedToId: null });
        assert.equal("output" in first, false);
        assert.equal("output" in second, false);
        assert.partialDeepStrictEqual(third, { output: { done: true } });
      }),
    },

    {
      name: "listChainJobs > listChainJobs orders descending",
      run: dynamicSyncAsync(function* ({ createStateAdapter, createNotifyAdapter }) {
        const stateAdapter = yield* resource(createCaseStateAdapter(createStateAdapter));
        const notifyAdapter = yield* resource(
          createCaseNotifyAdapter(createNotifyAdapter, stateAdapter),
        );
        const jobTypes = defineJobTypes({
          step: {
            entry: true,
            input: typed<{ n: number }>(),
            output: typed<{ done: boolean }>(),
            continueWith: typed<{ typeName: "step" }>(),
          },
        });

        const client = createClient({
          stateAdapter,
          notifyAdapter,
          jobTypes,
        });

        const workerRunner = yield* resource(
          createWorkerRunner({
            client,
            concurrency: 1,
            processors: createProcessors({
              client,
              jobTypes,
              processors: {
                step: {
                  attemptHandler: async ({ job, applyJobOutcome }) => {
                    await (job.input.n < 1
                      ? stateAdapter.withTransaction((txCtx) =>
                          applyJobOutcome({
                            ...txCtx,
                            continueWith: { typeName: "step", input: { n: job.input.n + 1 } },
                          }),
                        )
                      : stateAdapter.withTransaction((txCtx) =>
                          applyJobOutcome({ ...txCtx, output: { done: true } }),
                        ));
                  },
                },
              },
            }),
          }),
        );

        const chain = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChain({ ...txCtx, typeName: "step", input: { n: 0 } }),
          ),
        );

        yield* wait(workerRunner.start());
        yield* wait(client.awaitChain({ chain, ...completionOptions }));

        const asc = yield* step(client.listChainJobs({ chainId: chain.id }));
        const desc = yield* step(
          client.listChainJobs({
            chainId: chain.id,
            orderDirection: "desc",
          }),
        );

        assert.equal(asc.items[0].id, chain.id);
        assert.notEqual(asc.items[1].id, chain.id);
        assert.equal(asc.items[0].chainIndex, 0);
        assert.equal(asc.items[1].chainIndex, 1);
        assert.notEqual(desc.items[0].id, chain.id);
        assert.equal(desc.items[1].id, chain.id);
        assert.equal(desc.items[0].chainIndex, 1);
        assert.equal(desc.items[1].chainIndex, 0);
      }),
    },

    {
      name: "listChainJobs > listChainJobs paginates",
      run: dynamicSyncAsync(function* ({ createStateAdapter, createNotifyAdapter }) {
        const stateAdapter = yield* resource(createCaseStateAdapter(createStateAdapter));
        const notifyAdapter = yield* resource(
          createCaseNotifyAdapter(createNotifyAdapter, stateAdapter),
        );
        const jobTypes = defineJobTypes({
          step: {
            entry: true,
            input: typed<{ n: number }>(),
            output: typed<{ done: boolean }>(),
            continueWith: typed<{ typeName: "step" }>(),
          },
        });

        const client = createClient({
          stateAdapter,
          notifyAdapter,
          jobTypes,
        });

        const workerRunner = yield* resource(
          createWorkerRunner({
            client,
            concurrency: 1,
            processors: createProcessors({
              client,
              jobTypes,
              processors: {
                step: {
                  attemptHandler: async ({ job, applyJobOutcome }) => {
                    await (job.input.n < 2
                      ? stateAdapter.withTransaction((txCtx) =>
                          applyJobOutcome({
                            ...txCtx,
                            continueWith: { typeName: "step", input: { n: job.input.n + 1 } },
                          }),
                        )
                      : stateAdapter.withTransaction((txCtx) =>
                          applyJobOutcome({ ...txCtx, output: { done: true } }),
                        ));
                  },
                },
              },
            }),
          }),
        );

        const chain = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChain({ ...txCtx, typeName: "step", input: { n: 0 } }),
          ),
        );

        yield* wait(workerRunner.start());
        yield* wait(client.awaitChain({ chain, ...completionOptions }));

        const page1 = yield* step(client.listChainJobs({ chainId: chain.id, limit: 2 }));
        assert.equal(page1.items.length, 2);
        assert.notEqual(page1.nextCursor, null);
        assert.equal(page1.items[0].id, chain.id);
        assert.deepEqual(
          page1.items.map((job) => job.chainIndex),
          [0, 1],
        );

        const page2 = yield* step(
          client.listChainJobs({
            chainId: chain.id,
            limit: 2,
            cursor: page1.nextCursor!,
          }),
        );
        assert.equal(page2.items.length, 1);
        assert.equal(page2.nextCursor, null);
        assert.deepEqual(page2.items[0].input, { n: 2 });
        assert.equal(page2.items[0].chainIndex, 2);
      }),
    },

    {
      name: "listChainJobs > listChainJobs only returns jobs from the specified chain",
      run: dynamicSyncAsync(function* ({ createStateAdapter, createNotifyAdapter }) {
        const stateAdapter = yield* resource(createCaseStateAdapter(createStateAdapter));
        const notifyAdapter = yield* resource(
          createCaseNotifyAdapter(createNotifyAdapter, stateAdapter),
        );
        const client = createClient({
          stateAdapter,
          notifyAdapter,
          jobTypes,
        });

        const chain1 = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChain({
              ...txCtx,
              typeName: "order",
              input: { amount: 1 },
            }),
          ),
        );
        yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChain({
              ...txCtx,
              typeName: "notification",
              input: { message: "hi" },
            }),
          ),
        );

        const page = yield* step(client.listChainJobs({ chainId: chain1.id }));

        assert.equal(page.items.length, 1);
        assert.equal(page.items[0].chainId, chain1.id);
      }),
    },

    {
      name: "listChainJobs > listChainJobs narrows return type when typeName is provided",
      run: dynamicSyncAsync(function* ({ createStateAdapter, createNotifyAdapter }) {
        const stateAdapter = yield* resource(createCaseStateAdapter(createStateAdapter));
        const notifyAdapter = yield* resource(
          createCaseNotifyAdapter(createNotifyAdapter, stateAdapter),
        );
        const client = createClient({
          stateAdapter,
          notifyAdapter,
          jobTypes,
        });

        const chain = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChain({
              ...txCtx,
              typeName: "order",
              input: { amount: 42 },
            }),
          ),
        );

        const page = yield* step(
          client.listChainJobs({ chainId: chain.id, chainTypeName: "order" }),
        );

        assert.equal(page.items.length, 1);
        assert.equal(page.items[0].typeName, "order");
      }),
    },

    {
      name: "listChainJobs > listChainJobs throws on typeName mismatch",
      run: dynamicSyncAsync(function* ({ createStateAdapter, createNotifyAdapter }) {
        const stateAdapter = yield* resource(createCaseStateAdapter(createStateAdapter));
        const notifyAdapter = yield* resource(
          createCaseNotifyAdapter(createNotifyAdapter, stateAdapter),
        );
        const client = createClient({
          stateAdapter,
          notifyAdapter,
          jobTypes,
        });

        const chain = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChain({
              ...txCtx,
              typeName: "order",
              input: { amount: 42 },
            }),
          ),
        );

        yield* step(
          assertRejects(
            () => client.listChainJobs({ chainId: chain.id, chainTypeName: "notification" }),
            ChainTypeMismatchError,
          ),
        );
      }),
    },

    {
      name: "getChainTailJob > getChainTailJob returns the tail job or undefined for nonexistent chain",
      run: dynamicSyncAsync(function* ({ createStateAdapter, createNotifyAdapter }) {
        const stateAdapter = yield* resource(createCaseStateAdapter(createStateAdapter));
        const notifyAdapter = yield* resource(
          createCaseNotifyAdapter(createNotifyAdapter, stateAdapter),
        );
        const client = createClient({
          stateAdapter,
          notifyAdapter,
          jobTypes,
        });

        const chain = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChain({
              ...txCtx,
              typeName: "order",
              input: { amount: 42 },
            }),
          ),
        );

        const tailJob = yield* step(
          client.getChainTailJob({ chainId: chain.id, chainTypeName: "order" }),
        );
        const missingTailJob = yield* step(
          client.getChainTailJob({ chainId: "00000000-0000-0000-0000-000000000000" }),
        );

        assert.partialDeepStrictEqual(tailJob, {
          id: chain.id,
          typeName: "order",
          chainIndex: 0,
          status: "pending",
        });
        assert.equal(missingTailJob, undefined);
      }),
    },

    {
      name: "getChainTailJob > getChainTailJob throws on chainTypeName mismatch",
      run: dynamicSyncAsync(function* ({ createStateAdapter, createNotifyAdapter }) {
        const stateAdapter = yield* resource(createCaseStateAdapter(createStateAdapter));
        const notifyAdapter = yield* resource(
          createCaseNotifyAdapter(createNotifyAdapter, stateAdapter),
        );
        const client = createClient({
          stateAdapter,
          notifyAdapter,
          jobTypes,
        });

        const chain = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChain({
              ...txCtx,
              typeName: "order",
              input: { amount: 42 },
            }),
          ),
        );

        yield* step(
          assertRejects(
            () => client.getChainTailJob({ chainId: chain.id, chainTypeName: "notification" }),
            ChainTypeMismatchError,
          ),
        );
      }),
    },

    {
      name: "getChainTailJobs > getChainTailJobs returns empty array for empty chainIds",
      run: dynamicSyncAsync(function* ({ createStateAdapter, createNotifyAdapter }) {
        const stateAdapter = yield* resource(createCaseStateAdapter(createStateAdapter));
        const notifyAdapter = yield* resource(
          createCaseNotifyAdapter(createNotifyAdapter, stateAdapter),
        );
        const client = createClient({
          stateAdapter,
          notifyAdapter,
          jobTypes,
        });

        const tailJobs = yield* step(client.getChainTailJobs({ chainIds: [] }));

        assert.deepEqual(tailJobs, []);
      }),
    },

    {
      name: "getChainTailJobs > getChainTailJobs returns each chain's tail job in input order",
      run: dynamicSyncAsync(function* ({ createStateAdapter, createNotifyAdapter }) {
        const stateAdapter = yield* resource(createCaseStateAdapter(createStateAdapter));
        const notifyAdapter = yield* resource(
          createCaseNotifyAdapter(createNotifyAdapter, stateAdapter),
        );
        const client = createClient({
          stateAdapter,
          notifyAdapter,
          jobTypes,
        });

        const order = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChain({
              ...txCtx,
              typeName: "order",
              input: { amount: 42 },
            }),
          ),
        );
        yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.applyJobOutcome({
              ...txCtx,
              job: { id: order.id, typeName: "order" },
              continueWith: { typeName: "order_fulfill", input: { orderId: order.id } },
            }),
          ),
        );
        const notification = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChain({
              ...txCtx,
              typeName: "notification",
              input: { message: "hello" },
            }),
          ),
        );
        yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.applyJobOutcome({
              ...txCtx,
              job: { id: notification.id, typeName: "notification" },
              output: { sent: true },
            }),
          ),
        );

        const tailJobs = yield* step(
          client.getChainTailJobs({
            chainIds: [notification.id, "00000000-0000-0000-0000-000000000000", order.id],
          }),
        );

        assert.equal(tailJobs.length, 3);
        assert.partialDeepStrictEqual(tailJobs[0], {
          id: notification.id,
          chainId: notification.id,
          chainIndex: 0,
          typeName: "notification",
          status: "completed",
          output: { sent: true },
        });
        assert.equal(tailJobs[1], undefined);
        assert.partialDeepStrictEqual(tailJobs[2], {
          chainId: order.id,
          chainTypeName: "order",
          chainIndex: 1,
          typeName: "order_fulfill",
          status: "pending",
          input: { orderId: order.id },
        });
      }),
    },

    {
      name: "getChainTailJobs > getChainTailJobs throws ChainsTypeMismatchError listing every chain whose type differs",
      run: dynamicSyncAsync(function* ({ createStateAdapter, createNotifyAdapter }) {
        const stateAdapter = yield* resource(createCaseStateAdapter(createStateAdapter));
        const notifyAdapter = yield* resource(
          createCaseNotifyAdapter(createNotifyAdapter, stateAdapter),
        );
        const client = createClient({
          stateAdapter,
          notifyAdapter,
          jobTypes,
        });

        const [first, matching, second] = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChains({
              ...txCtx,
              items: [
                { typeName: "order", input: { amount: 42 } },
                { typeName: "notification", input: { message: "hello" } },
                { typeName: "order", input: { amount: 42 } },
              ],
            }),
          ),
        );

        yield* step(
          assertRejects(
            () =>
              client.getChainTailJobs({
                chainIds: [
                  "00000000-0000-0000-0000-000000000000",
                  first.id,
                  matching.id,
                  second.id,
                ],
                chainTypeName: "notification",
              }),
            (error) => {
              assert.ok(error instanceof ChainsTypeMismatchError);
              assert.deepEqual(error.chainIds, [first.id, second.id]);
              return true;
            },
          ),
        );
      }),
    },

    {
      name: "getJobBlockers > getJobBlockers returns empty array when job has no blockers",
      run: dynamicSyncAsync(function* ({ createStateAdapter, createNotifyAdapter }) {
        const stateAdapter = yield* resource(createCaseStateAdapter(createStateAdapter));
        const notifyAdapter = yield* resource(
          createCaseNotifyAdapter(createNotifyAdapter, stateAdapter),
        );
        const client = createClient({
          stateAdapter,
          notifyAdapter,
          jobTypes,
        });

        const chain = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChain({
              ...txCtx,
              typeName: "order",
              input: { amount: 100 },
            }),
          ),
        );

        const blockers = yield* step(client.getJobBlockers({ jobId: chain.id }));

        assert.deepEqual(blockers, []);
      }),
    },

    {
      name: "getJobBlockers > getJobBlockers returns blocker chains",
      run: dynamicSyncAsync(function* ({ createStateAdapter, createNotifyAdapter }) {
        const stateAdapter = yield* resource(createCaseStateAdapter(createStateAdapter));
        const notifyAdapter = yield* resource(
          createCaseNotifyAdapter(createNotifyAdapter, stateAdapter),
        );
        const client = createClient({
          stateAdapter,
          notifyAdapter,
          jobTypes,
        });

        const order = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChain({
              ...txCtx,
              typeName: "order",
              input: { amount: 50 },
            }),
          ),
        );
        const report = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChain({
              ...txCtx,
              typeName: "report",
              input: { type: "summary" },
              blockers: [order],
            }),
          ),
        );

        const blockers = yield* step(client.getJobBlockers({ jobId: report.id }));

        assert.equal(blockers.length, 1);
        assert.equal(blockers[0].id, order.id);
        assert.equal(blockers[0].typeName, "order");
        assert.deepEqual(blockers[0].input, { amount: 50 });
      }),
    },

    {
      name: "getJobBlockers > getJobBlockers resolves typed blockers when typeName is provided",
      run: dynamicSyncAsync(function* ({ createStateAdapter, createNotifyAdapter }) {
        const stateAdapter = yield* resource(createCaseStateAdapter(createStateAdapter));
        const notifyAdapter = yield* resource(
          createCaseNotifyAdapter(createNotifyAdapter, stateAdapter),
        );
        const client = createClient({
          stateAdapter,
          notifyAdapter,
          jobTypes,
        });

        const order = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChain({
              ...txCtx,
              typeName: "order",
              input: { amount: 50 },
            }),
          ),
        );
        const report = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChain({
              ...txCtx,
              typeName: "report",
              input: { type: "summary" },
              blockers: [order],
            }),
          ),
        );

        const blockers = yield* step(
          client.getJobBlockers({
            jobId: report.id,
            typeName: "report",
          }),
        );

        assert.equal(blockers.length, 1);
        assert.equal(blockers[0].typeName, "order");
        assert.deepEqual(blockers[0].input, { amount: 50 });
      }),
    },

    {
      name: "getJobBlockers > getJobBlockers throws on typeName mismatch",
      run: dynamicSyncAsync(function* ({ createStateAdapter, createNotifyAdapter }) {
        const stateAdapter = yield* resource(createCaseStateAdapter(createStateAdapter));
        const notifyAdapter = yield* resource(
          createCaseNotifyAdapter(createNotifyAdapter, stateAdapter),
        );
        const client = createClient({
          stateAdapter,
          notifyAdapter,
          jobTypes,
        });

        const order = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChain({
              ...txCtx,
              typeName: "order",
              input: { amount: 50 },
            }),
          ),
        );
        const report = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChain({
              ...txCtx,
              typeName: "report",
              input: { type: "summary" },
              blockers: [order],
            }),
          ),
        );

        yield* step(
          assertRejects(
            () => client.getJobBlockers({ jobId: report.id, typeName: "order" }),
            JobTypeMismatchError,
          ),
        );
      }),
    },

    {
      name: "getJobBlockers > getJobBlockers reflects blocker completion status",
      run: dynamicSyncAsync(function* ({ createStateAdapter, createNotifyAdapter }) {
        const stateAdapter = yield* resource(createCaseStateAdapter(createStateAdapter));
        const notifyAdapter = yield* resource(
          createCaseNotifyAdapter(createNotifyAdapter, stateAdapter),
        );
        const jobTypes = defineJobTypes({
          dep: {
            entry: true,
            input: typed<{ v: number }>(),
            output: typed<{ ok: boolean }>(),
          },
          main: {
            entry: true,
            input: typed<{ start: boolean }>(),
            output: typed<{ result: string }>(),
            blockers: typed<[{ typeName: "dep" }]>(),
          },
        });

        const client = createClient({
          stateAdapter,
          notifyAdapter,
          jobTypes,
        });

        const workerRunner = yield* resource(
          createWorkerRunner({
            client,
            concurrency: 1,
            processors: createProcessors({
              client,
              jobTypes,
              processors: {
                dep: {
                  attemptHandler: async ({ applyJobOutcome }) => {
                    await stateAdapter.withTransaction((txCtx) =>
                      applyJobOutcome({ ...txCtx, output: { ok: true } }),
                    );
                  },
                },
                main: {
                  attemptHandler: async ({ applyJobOutcome }) => {
                    await stateAdapter.withTransaction((txCtx) =>
                      applyJobOutcome({ ...txCtx, output: { result: "done" } }),
                    );
                  },
                },
              },
            }),
          }),
        );

        const { mainChain } = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            runInModeOf(
              stateAdapter,
              syncAsync(function* () {
                const depChain = yield* step(
                  client.createChain({
                    ...txCtx,
                    typeName: "dep",
                    input: { v: 1 },
                  }),
                );
                const mainChain = yield* step(
                  client.createChain({
                    ...txCtx,
                    typeName: "main",
                    input: { start: true },
                    blockers: [depChain],
                  }),
                );
                return { depChain, mainChain };
              }),
            ),
          ),
        );

        const blockersBefore = yield* step(client.getJobBlockers({ jobId: mainChain.id }));
        assert.notEqual(blockersBefore[0].status, "completed");

        yield* wait(workerRunner.start());
        yield* wait(client.awaitChain({ chain: mainChain, ...completionOptions }));

        const blockersAfter = yield* step(client.getJobBlockers({ jobId: mainChain.id }));
        assert.equal(blockersAfter[0].status, "completed");
      }),
    },

    {
      name: "listBlockedJobs > listBlockedJobs returns empty page when chain has no dependents",
      run: dynamicSyncAsync(function* ({ createStateAdapter, createNotifyAdapter }) {
        const stateAdapter = yield* resource(createCaseStateAdapter(createStateAdapter));
        const notifyAdapter = yield* resource(
          createCaseNotifyAdapter(createNotifyAdapter, stateAdapter),
        );
        const client = createClient({
          stateAdapter,
          notifyAdapter,
          jobTypes,
        });

        const chain = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChain({
              ...txCtx,
              typeName: "order",
              input: { amount: 100 },
            }),
          ),
        );

        const page = yield* step(client.listBlockedJobs({ chainId: chain.id }));

        assert.deepEqual(page.items, []);
        assert.equal(page.nextCursor, null);
      }),
    },

    {
      name: "listBlockedJobs > listBlockedJobs returns jobs blocked by chain",
      run: dynamicSyncAsync(function* ({ createStateAdapter, createNotifyAdapter }) {
        const stateAdapter = yield* resource(createCaseStateAdapter(createStateAdapter));
        const notifyAdapter = yield* resource(
          createCaseNotifyAdapter(createNotifyAdapter, stateAdapter),
        );
        const client = createClient({
          stateAdapter,
          notifyAdapter,
          jobTypes,
        });

        const order = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChain({
              ...txCtx,
              typeName: "order",
              input: { amount: 50 },
            }),
          ),
        );
        const report = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChain({
              ...txCtx,
              typeName: "report",
              input: { type: "summary" },
              blockers: [order],
            }),
          ),
        );

        const page = yield* step(client.listBlockedJobs({ chainId: order.id }));

        assert.equal(page.items.length, 1);
        assert.equal(page.items[0].id, report.id);
        assert.equal(page.items[0].typeName, "report");
        assert.equal(page.items[0].status, "blocked");
      }),
    },

    {
      name: "listBlockedJobs > listBlockedJobs paginates",
      run: dynamicSyncAsync(function* ({ createStateAdapter, createNotifyAdapter }) {
        const stateAdapter = yield* resource(createCaseStateAdapter(createStateAdapter));
        const notifyAdapter = yield* resource(
          createCaseNotifyAdapter(createNotifyAdapter, stateAdapter),
        );
        const client = createClient({
          stateAdapter,
          notifyAdapter,
          jobTypes,
        });

        const order = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChain({
              ...txCtx,
              typeName: "order",
              input: { amount: 50 },
            }),
          ),
        );
        yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChain({
              ...txCtx,
              typeName: "report",
              input: { type: "a" },
              blockers: [order],
            }),
          ),
        );
        yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChain({
              ...txCtx,
              typeName: "report",
              input: { type: "b" },
              blockers: [order],
            }),
          ),
        );
        yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChain({
              ...txCtx,
              typeName: "report",
              input: { type: "c" },
              blockers: [order],
            }),
          ),
        );

        const page1 = yield* step(client.listBlockedJobs({ chainId: order.id, limit: 2 }));
        assert.equal(page1.items.length, 2);
        assert.notEqual(page1.nextCursor, null);

        const page2 = yield* step(
          client.listBlockedJobs({
            chainId: order.id,
            limit: 2,
            cursor: page1.nextCursor!,
          }),
        );
        assert.equal(page2.items.length, 1);
        assert.equal(page2.nextCursor, null);
      }),
    },

    {
      name: "listBlockedJobs > listBlockedJobs narrows return type when chainTypeName is provided",
      run: dynamicSyncAsync(function* ({ createStateAdapter, createNotifyAdapter }) {
        const stateAdapter = yield* resource(createCaseStateAdapter(createStateAdapter));
        const notifyAdapter = yield* resource(
          createCaseNotifyAdapter(createNotifyAdapter, stateAdapter),
        );
        const client = createClient({
          stateAdapter,
          notifyAdapter,
          jobTypes,
        });

        const order = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChain({
              ...txCtx,
              typeName: "order",
              input: { amount: 50 },
            }),
          ),
        );
        const report = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChain({
              ...txCtx,
              typeName: "report",
              input: { type: "summary" },
              blockers: [order],
            }),
          ),
        );

        const page = yield* step(
          client.listBlockedJobs({
            chainId: order.id,
            chainTypeName: "order",
          }),
        );

        assert.equal(page.items.length, 1);
        assert.equal(page.items[0].id, report.id);
        assert.equal(page.items[0].typeName, "report");
      }),
    },

    {
      name: "listBlockedJobs > listBlockedJobs throws on chainTypeName mismatch",
      run: dynamicSyncAsync(function* ({ createStateAdapter, createNotifyAdapter }) {
        const stateAdapter = yield* resource(createCaseStateAdapter(createStateAdapter));
        const notifyAdapter = yield* resource(
          createCaseNotifyAdapter(createNotifyAdapter, stateAdapter),
        );
        const client = createClient({
          stateAdapter,
          notifyAdapter,
          jobTypes,
        });

        const order = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChain({
              ...txCtx,
              typeName: "order",
              input: { amount: 50 },
            }),
          ),
        );
        yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChain({
              ...txCtx,
              typeName: "report",
              input: { type: "summary" },
              blockers: [order],
            }),
          ),
        );

        yield* step(
          assertRejects(
            () => client.listBlockedJobs({ chainId: order.id, chainTypeName: "notification" }),
            ChainTypeMismatchError,
          ),
        );
      }),
    },

    {
      name: "listBlockedJobs > listBlockedJobs orders ascending",
      run: dynamicSyncAsync(function* ({ createStateAdapter, createNotifyAdapter }) {
        const stateAdapter = yield* resource(createCaseStateAdapter(createStateAdapter));
        const notifyAdapter = yield* resource(
          createCaseNotifyAdapter(createNotifyAdapter, stateAdapter),
        );
        const client = createClient({
          stateAdapter,
          notifyAdapter,
          jobTypes,
        });

        const order = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChain({
              ...txCtx,
              typeName: "order",
              input: { amount: 50 },
            }),
          ),
        );
        yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChain({
              ...txCtx,
              typeName: "report",
              input: { type: "a" },
              blockers: [order],
            }),
          ),
        );
        yield* wait(sleep(5));
        yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChain({
              ...txCtx,
              typeName: "report",
              input: { type: "b" },
              blockers: [order],
            }),
          ),
        );

        const desc = yield* step(client.listBlockedJobs({ chainId: order.id }));
        const asc = yield* step(
          client.listBlockedJobs({ chainId: order.id, orderDirection: "asc" }),
        );

        assert.equal(desc.items.length, 2);
        assert.equal(asc.items.length, 2);
        assert.equal(asc.items[0].id, desc.items[1].id);
        assert.equal(asc.items[1].id, desc.items[0].id);
      }),
    },

    {
      name: "getWorker > returns a worker with its type names and concurrency",
      run: dynamicSyncAsync(function* ({ createStateAdapter, createNotifyAdapter }) {
        const stateAdapter = yield* resource(createCaseStateAdapter(createStateAdapter));
        const notifyAdapter = yield* resource(
          createCaseNotifyAdapter(createNotifyAdapter, stateAdapter),
        );
        const jobTypes = defineJobTypes({
          send_email: {
            entry: true,
            input: typed<null>(),
            output: typed<null>(),
          },
          sync_crm: {
            entry: true,
            input: typed<null>(),
            output: typed<null>(),
          },
        });
        const client = createClient({
          stateAdapter,
          notifyAdapter,
          jobTypes,
        });
        const attemptStarted = Promise.withResolvers<void>();
        const releaseAttempt = Promise.withResolvers<void>();
        const workerRunner = yield* resource(
          createWorkerRunner({
            client,
            concurrency: 2,
            processors: createProcessors({
              client,
              jobTypes,
              processors: {
                send_email: {
                  attemptHandler: async ({ applyJobOutcome }) => {
                    attemptStarted.resolve();
                    await releaseAttempt.promise;
                    await stateAdapter.withTransaction((txCtx) =>
                      applyJobOutcome({ ...txCtx, output: null }),
                    );
                  },
                },
                sync_crm: {
                  attemptHandler: async ({ applyJobOutcome }) => {
                    await stateAdapter.withTransaction((txCtx) =>
                      applyJobOutcome({ ...txCtx, output: null }),
                    );
                  },
                },
              },
            }),
          }),
        );
        const chain = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChain({ ...txCtx, typeName: "send_email", input: null }),
          ),
        );

        yield* wait(workerRunner.start());
        yield* wait(attemptStarted.promise);
        const job = yield* step(client.getJob({ id: chain.id, typeName: "send_email" }));
        if (job?.status !== "running") {
          throw new Error("job is not running");
        }

        const worker = yield* step(client.getWorker({ id: job.attemptBy }));
        assert.ok(worker);
        const { startedAt, leaseUntil, ...rest } = worker;
        assert.ok(startedAt instanceof Date);
        assert.ok(leaseUntil instanceof Date);
        assert.deepEqual(rest, {
          id: job.attemptBy,
          typeNames: ["send_email", "sync_crm"],
          concurrency: 2,
          expired: false,
        });

        releaseAttempt.resolve();
        yield* wait(client.awaitChain({ chain, ...completionOptions }));
      }),
    },

    {
      name: "getWorker > returns undefined once the worker stops",
      run: dynamicSyncAsync(function* ({ createStateAdapter, createNotifyAdapter }) {
        const stateAdapter = yield* resource(createCaseStateAdapter(createStateAdapter));
        const notifyAdapter = yield* resource(
          createCaseNotifyAdapter(createNotifyAdapter, stateAdapter),
        );
        const jobTypes = defineJobTypes({
          send_email: {
            entry: true,
            input: typed<null>(),
            output: typed<null>(),
          },
          sync_crm: {
            entry: true,
            input: typed<null>(),
            output: typed<null>(),
          },
        });
        const client = createClient({
          stateAdapter,
          notifyAdapter,
          jobTypes,
        });
        const attemptStarted = Promise.withResolvers<void>();
        const releaseAttempt = Promise.withResolvers<void>();
        const workerRunner = yield* resource(
          createWorkerRunner({
            client,
            concurrency: 2,
            processors: createProcessors({
              client,
              jobTypes,
              processors: {
                send_email: {
                  attemptHandler: async ({ applyJobOutcome }) => {
                    attemptStarted.resolve();
                    await releaseAttempt.promise;
                    await stateAdapter.withTransaction((txCtx) =>
                      applyJobOutcome({ ...txCtx, output: null }),
                    );
                  },
                },
                sync_crm: {
                  attemptHandler: async ({ applyJobOutcome }) => {
                    await stateAdapter.withTransaction((txCtx) =>
                      applyJobOutcome({ ...txCtx, output: null }),
                    );
                  },
                },
              },
            }),
          }),
        );
        const chain = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChain({ ...txCtx, typeName: "send_email", input: null }),
          ),
        );

        yield* wait(workerRunner.start());
        yield* wait(attemptStarted.promise);
        const job = yield* step(client.getJob({ id: chain.id, typeName: "send_email" }));
        releaseAttempt.resolve();
        yield* wait(client.awaitChain({ chain, ...completionOptions }));
        yield* wait(workerRunner.close());

        if (job?.status !== "running") {
          throw new Error("job is not running");
        }
        assert.equal(yield* step(client.getWorker({ id: job.attemptBy })), undefined);
      }),
    },

    {
      name: "getWorkers > returns workers in input order with undefined for missing ids",
      run: dynamicSyncAsync(function* ({ createStateAdapter, createNotifyAdapter }) {
        const stateAdapter = yield* resource(createCaseStateAdapter(createStateAdapter));
        const notifyAdapter = yield* resource(
          createCaseNotifyAdapter(createNotifyAdapter, stateAdapter),
        );
        const jobTypes = defineJobTypes({
          send_email: {
            entry: true,
            input: typed<null>(),
            output: typed<null>(),
          },
          sync_crm: {
            entry: true,
            input: typed<null>(),
            output: typed<null>(),
          },
        });
        const client = createClient({
          stateAdapter,
          notifyAdapter,
          jobTypes,
        });
        const attemptStarted = Promise.withResolvers<void>();
        const releaseAttempt = Promise.withResolvers<void>();
        const workerRunner = yield* resource(
          createWorkerRunner({
            client,
            concurrency: 2,
            processors: createProcessors({
              client,
              jobTypes,
              processors: {
                send_email: {
                  attemptHandler: async ({ applyJobOutcome }) => {
                    attemptStarted.resolve();
                    await releaseAttempt.promise;
                    await stateAdapter.withTransaction((txCtx) =>
                      applyJobOutcome({ ...txCtx, output: null }),
                    );
                  },
                },
                sync_crm: {
                  attemptHandler: async ({ applyJobOutcome }) => {
                    await stateAdapter.withTransaction((txCtx) =>
                      applyJobOutcome({ ...txCtx, output: null }),
                    );
                  },
                },
              },
            }),
          }),
        );
        const chain = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChain({ ...txCtx, typeName: "send_email", input: null }),
          ),
        );

        yield* wait(workerRunner.start());
        yield* wait(attemptStarted.promise);
        const job = yield* step(client.getJob({ id: chain.id, typeName: "send_email" }));
        if (job?.status !== "running") {
          throw new Error("job is not running");
        }

        assert.deepEqual(
          (yield* step(
            client.getWorkers({
              ids: [job.attemptBy, stateAdapter.config.generateWorkerId()],
            }),
          )).map((found) => found?.id),
          [job.attemptBy, undefined],
        );
        assert.deepEqual(yield* step(client.getWorkers({ ids: [] })), []);

        releaseAttempt.resolve();
        yield* wait(client.awaitChain({ chain, ...completionOptions }));
      }),
    },

    {
      name: "listWorkers > lists workers with their running job count",
      run: dynamicSyncAsync(function* ({ createStateAdapter, createNotifyAdapter }) {
        const stateAdapter = yield* resource(createCaseStateAdapter(createStateAdapter));
        const notifyAdapter = yield* resource(
          createCaseNotifyAdapter(createNotifyAdapter, stateAdapter),
        );
        const jobTypes = defineJobTypes({
          send_email: {
            entry: true,
            input: typed<null>(),
            output: typed<null>(),
          },
          sync_crm: {
            entry: true,
            input: typed<null>(),
            output: typed<null>(),
          },
        });
        const client = createClient({
          stateAdapter,
          notifyAdapter,
          jobTypes,
        });
        const attemptStarted = Promise.withResolvers<void>();
        const releaseAttempt = Promise.withResolvers<void>();
        const workerRunner = yield* resource(
          createWorkerRunner({
            client,
            concurrency: 2,
            processors: createProcessors({
              client,
              jobTypes,
              processors: {
                send_email: {
                  attemptHandler: async ({ applyJobOutcome }) => {
                    attemptStarted.resolve();
                    await releaseAttempt.promise;
                    await stateAdapter.withTransaction((txCtx) =>
                      applyJobOutcome({ ...txCtx, output: null }),
                    );
                  },
                },
                sync_crm: {
                  attemptHandler: async ({ applyJobOutcome }) => {
                    await stateAdapter.withTransaction((txCtx) =>
                      applyJobOutcome({ ...txCtx, output: null }),
                    );
                  },
                },
              },
            }),
          }),
        );
        const chain = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChain({ ...txCtx, typeName: "send_email", input: null }),
          ),
        );

        yield* wait(workerRunner.start());
        yield* wait(attemptStarted.promise);
        const job = yield* step(client.getJob({ id: chain.id, typeName: "send_email" }));
        if (job?.status !== "running") {
          throw new Error("job is not running");
        }

        assert.deepEqual(
          (yield* step(client.listWorkers())).items.map((listed) => [
            listed.id,
            listed.concurrency,
          ]),
          [[job.attemptBy, 2]],
        );

        releaseAttempt.resolve();
        yield* wait(client.awaitChain({ chain, ...completionOptions }));
      }),
    },

    {
      name: "listWorkers > narrows by typeName and status",
      run: dynamicSyncAsync(function* ({ createStateAdapter, createNotifyAdapter }) {
        const stateAdapter = yield* resource(createCaseStateAdapter(createStateAdapter));
        const notifyAdapter = yield* resource(
          createCaseNotifyAdapter(createNotifyAdapter, stateAdapter),
        );
        const jobTypes = defineJobTypes({
          send_email: {
            entry: true,
            input: typed<null>(),
            output: typed<null>(),
          },
          sync_crm: {
            entry: true,
            input: typed<null>(),
            output: typed<null>(),
          },
          ship_order: {
            entry: true,
            input: typed<null>(),
            output: typed<null>(),
          },
        });
        const client = createClient({
          stateAdapter,
          notifyAdapter,
          jobTypes,
        });
        const attemptStarted = Promise.withResolvers<void>();
        const releaseAttempt = Promise.withResolvers<void>();
        const workerRunner = yield* resource(
          createWorkerRunner({
            client,
            concurrency: 2,
            processors: createProcessors({
              client,
              jobTypes,
              processors: {
                send_email: {
                  attemptHandler: async ({ applyJobOutcome }) => {
                    attemptStarted.resolve();
                    await releaseAttempt.promise;
                    await stateAdapter.withTransaction((txCtx) =>
                      applyJobOutcome({ ...txCtx, output: null }),
                    );
                  },
                },
                sync_crm: {
                  attemptHandler: async ({ applyJobOutcome }) => {
                    await stateAdapter.withTransaction((txCtx) =>
                      applyJobOutcome({ ...txCtx, output: null }),
                    );
                  },
                },
              },
            }),
          }),
        );
        const chain = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChain({ ...txCtx, typeName: "send_email", input: null }),
          ),
        );

        yield* wait(workerRunner.start());
        yield* wait(attemptStarted.promise);
        const job = yield* step(client.getJob({ id: chain.id, typeName: "send_email" }));
        if (job?.status !== "running") {
          throw new Error("job is not running");
        }

        assert.deepEqual(
          (yield* step(client.listWorkers({ typeName: "sync_crm" }))).items.map(
            (listed) => listed.id,
          ),
          [job.attemptBy],
        );
        assert.deepEqual(yield* step(client.listWorkers({ typeName: "ship_order" })), {
          items: [],
          nextCursor: null,
        });
        assert.deepEqual(
          (yield* step(client.listWorkers({ typeName: "sync_crm", expired: false }))).items.map(
            (listed) => listed.id,
          ),
          [job.attemptBy],
        );
        assert.deepEqual(yield* step(client.listWorkers({ expired: true })), {
          items: [],
          nextCursor: null,
        });

        releaseAttempt.resolve();
        yield* wait(client.awaitChain({ chain, ...completionOptions }));
      }),
    },

    {
      name: "listWorkers > pages through workers with cursor and limit",
      run: dynamicSyncAsync(function* ({ createStateAdapter, createNotifyAdapter }) {
        const stateAdapter = yield* resource(createCaseStateAdapter(createStateAdapter));
        const notifyAdapter = yield* resource(
          createCaseNotifyAdapter(createNotifyAdapter, stateAdapter),
        );
        const jobTypes = defineJobTypes({
          send_email: {
            entry: true,
            input: typed<{ index: number }>(),
            output: typed<null>(),
          },
        });
        const client = createClient({
          stateAdapter,
          notifyAdapter,
          jobTypes,
        });
        const attemptsStarted = [
          Promise.withResolvers<void>(),
          Promise.withResolvers<void>(),
          Promise.withResolvers<void>(),
        ];
        const releaseAttempts = Promise.withResolvers<void>();
        const processors = createProcessors({
          client,
          jobTypes,
          processors: {
            send_email: {
              attemptHandler: async ({ job, applyJobOutcome }) => {
                attemptsStarted[job.input.index].resolve();
                await releaseAttempts.promise;
                await stateAdapter.withTransaction((txCtx) =>
                  applyJobOutcome({ ...txCtx, output: null }),
                );
              },
            },
          },
        });
        const stack = yield* resource(new AsyncDisposableStack());
        const workerRunners = [0, 1, 2].map(() =>
          stack.use(createWorkerRunner({ client, concurrency: 1, processors })),
        );
        const chains = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChains({
              ...txCtx,
              items: [0, 1, 2].map((index) => ({ typeName: "send_email", input: { index } })),
            }),
          ),
        );

        yield* wait(Promise.all(workerRunners.map(async (workerRunner) => workerRunner.start())));
        yield* wait(
          Promise.all(attemptsStarted.map(async (attemptStarted) => attemptStarted.promise)),
        );
        const allWorkerIds = (yield* step(client.listWorkers())).items.map((listed) => listed.id);
        assert.equal(allWorkerIds.length, 3);

        const firstPage = yield* step(client.listWorkers({ limit: 2 }));
        assert.deepEqual(
          firstPage.items.map((listed) => listed.id),
          allWorkerIds.slice(0, 2),
        );
        const secondPage = yield* step(
          client.listWorkers({
            limit: 2,
            cursor: firstPage.nextCursor!,
          }),
        );
        assert.deepEqual(
          secondPage.items.map((listed) => listed.id),
          allWorkerIds.slice(2),
        );
        assert.equal(secondPage.nextCursor, null);
        assert.deepEqual(
          (yield* step(client.listWorkers({ orderDirection: "asc" }))).items.map(
            (listed) => listed.id,
          ),
          allWorkerIds.toReversed(),
        );

        releaseAttempts.resolve();
        yield* wait(client.awaitChains({ chains, ...completionOptions }));
      }),
    },

    {
      name: "worker counts > counts the workers and the jobs running under a worker each filter matches",
      run: dynamicSyncAsync(function* ({ createStateAdapter, createNotifyAdapter }) {
        const stateAdapter = yield* resource(createCaseStateAdapter(createStateAdapter));
        const notifyAdapter = yield* resource(
          createCaseNotifyAdapter(createNotifyAdapter, stateAdapter),
        );
        const jobTypes = defineJobTypes({
          send_email: {
            entry: true,
            input: typed<null>(),
            output: typed<null>(),
          },
          sync_crm: {
            entry: true,
            input: typed<null>(),
            output: typed<null>(),
          },
          ship_order: {
            entry: true,
            input: typed<null>(),
            output: typed<null>(),
          },
        });
        const client = createClient({
          stateAdapter,
          notifyAdapter,
          jobTypes,
        });
        const attemptStarted = Promise.withResolvers<void>();
        const releaseAttempt = Promise.withResolvers<void>();
        const workerRunner = yield* resource(
          createWorkerRunner({
            client,
            concurrency: 2,
            processors: createProcessors({
              client,
              jobTypes,
              processors: {
                send_email: {
                  attemptHandler: async ({ applyJobOutcome }) => {
                    attemptStarted.resolve();
                    await releaseAttempt.promise;
                    await stateAdapter.withTransaction((txCtx) =>
                      applyJobOutcome({ ...txCtx, output: null }),
                    );
                  },
                },
                sync_crm: {
                  attemptHandler: async ({ applyJobOutcome }) => {
                    await stateAdapter.withTransaction((txCtx) =>
                      applyJobOutcome({ ...txCtx, output: null }),
                    );
                  },
                },
              },
            }),
          }),
        );
        const chain = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChain({ ...txCtx, typeName: "send_email", input: null }),
          ),
        );

        yield* wait(workerRunner.start());
        yield* wait(attemptStarted.promise);
        const job = yield* step(client.getJob({ id: chain.id, typeName: "send_email" }));
        if (job?.status !== "running") {
          throw new Error("job is not running");
        }

        assert.deepEqual(yield* step(client.countWorkers({ filters: [] })), []);
        assert.deepEqual(
          yield* step(
            client.countWorkers({
              filters: [
                { expired: false },
                { expired: true },
                { typeName: "sync_crm" },
                { typeName: "ship_order" },
                { typeName: "send_email", expired: false },
              ],
            }),
          ),
          [
            { count: 1, hasMore: false },
            { count: 0, hasMore: false },
            { count: 1, hasMore: false },
            { count: 0, hasMore: false },
            { count: 1, hasMore: false },
          ],
        );
        assert.deepEqual(yield* step(client.countWorkerJobs({ filters: [] })), []);
        assert.deepEqual(
          yield* step(
            client.countWorkerJobs({
              filters: [
                { workerId: job.attemptBy },
                { workerId: stateAdapter.config.generateWorkerId() },
              ],
            }),
          ),
          [
            { count: 1, hasMore: false },
            { count: 0, hasMore: false },
          ],
        );

        releaseAttempt.resolve();
        yield* wait(client.awaitChain({ chain, ...completionOptions }));
      }),
    },

    {
      name: "listWorkerJobs > returns the running job, then nothing once it completes",
      run: dynamicSyncAsync(function* ({ createStateAdapter, createNotifyAdapter }) {
        const stateAdapter = yield* resource(createCaseStateAdapter(createStateAdapter));
        const notifyAdapter = yield* resource(
          createCaseNotifyAdapter(createNotifyAdapter, stateAdapter),
        );
        const jobTypes = defineJobTypes({
          send_email: {
            entry: true,
            input: typed<null>(),
            output: typed<null>(),
          },
          sync_crm: {
            entry: true,
            input: typed<null>(),
            output: typed<null>(),
          },
        });
        const client = createClient({
          stateAdapter,
          notifyAdapter,
          jobTypes,
        });
        const attemptStarted = Promise.withResolvers<void>();
        const releaseAttempt = Promise.withResolvers<void>();
        const workerRunner = yield* resource(
          createWorkerRunner({
            client,
            concurrency: 2,
            processors: createProcessors({
              client,
              jobTypes,
              processors: {
                send_email: {
                  attemptHandler: async ({ applyJobOutcome }) => {
                    attemptStarted.resolve();
                    await releaseAttempt.promise;
                    await stateAdapter.withTransaction((txCtx) =>
                      applyJobOutcome({ ...txCtx, output: null }),
                    );
                  },
                },
                sync_crm: {
                  attemptHandler: async ({ applyJobOutcome }) => {
                    await stateAdapter.withTransaction((txCtx) =>
                      applyJobOutcome({ ...txCtx, output: null }),
                    );
                  },
                },
              },
            }),
          }),
        );
        const chain = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChain({ ...txCtx, typeName: "send_email", input: null }),
          ),
        );

        yield* wait(workerRunner.start());
        yield* wait(attemptStarted.promise);
        const job = yield* step(client.getJob({ id: chain.id, typeName: "send_email" }));
        if (job?.status !== "running") {
          throw new Error("job is not running");
        }

        assert.deepEqual(
          (yield* step(client.listWorkerJobs({ workerId: job.attemptBy }))).items.map((running) => [
            running.id,
            running.status,
          ]),
          [[chain.id, "running"]],
        );

        releaseAttempt.resolve();
        yield* wait(client.awaitChain({ chain, ...completionOptions }));

        assert.deepEqual(yield* step(client.listWorkerJobs({ workerId: job.attemptBy })), {
          items: [],
          nextCursor: null,
        });
      }),
    },

    {
      name: "listWorkerJobs > pages through a worker's running jobs with cursor and limit",
      run: dynamicSyncAsync(function* ({ createStateAdapter, createNotifyAdapter }) {
        const stateAdapter = yield* resource(createCaseStateAdapter(createStateAdapter));
        const notifyAdapter = yield* resource(
          createCaseNotifyAdapter(createNotifyAdapter, stateAdapter),
        );
        const jobTypes = defineJobTypes({
          send_email: {
            entry: true,
            input: typed<{ index: number }>(),
            output: typed<null>(),
          },
        });
        const client = createClient({
          stateAdapter,
          notifyAdapter,
          jobTypes,
        });
        const attemptsStarted = [
          Promise.withResolvers<void>(),
          Promise.withResolvers<void>(),
          Promise.withResolvers<void>(),
        ];
        const releaseAttempts = Promise.withResolvers<void>();
        const processors = createProcessors({
          client,
          jobTypes,
          processors: {
            send_email: {
              attemptHandler: async ({ job, applyJobOutcome }) => {
                attemptsStarted[job.input.index].resolve();
                await releaseAttempts.promise;
                await stateAdapter.withTransaction((txCtx) =>
                  applyJobOutcome({ ...txCtx, output: null }),
                );
              },
            },
          },
        });
        const workerRunner = yield* resource(
          createWorkerRunner({ client, concurrency: 3, processors }),
        );
        const chains = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChains({
              ...txCtx,
              items: [0, 1, 2].map((index) => ({ typeName: "send_email", input: { index } })),
            }),
          ),
        );

        yield* wait(workerRunner.start());
        yield* wait(
          Promise.all(attemptsStarted.map(async (attemptStarted) => attemptStarted.promise)),
        );
        const job = yield* step(client.getJob({ id: chains[0].id, typeName: "send_email" }));
        if (job?.status !== "running") {
          throw new Error("job is not running");
        }
        const allJobIds = (yield* step(
          client.listWorkerJobs({ workerId: job.attemptBy }),
        )).items.map((running) => running.id);
        assert.deepEqual(
          allJobIds.toSorted((a, b) => a.localeCompare(b)),
          chains.map((chain) => chain.id).toSorted((a, b) => a.localeCompare(b)),
        );

        const firstPage = yield* step(client.listWorkerJobs({ workerId: job.attemptBy, limit: 2 }));
        assert.deepEqual(
          firstPage.items.map((running) => running.id),
          allJobIds.slice(0, 2),
        );
        const secondPage = yield* step(
          client.listWorkerJobs({
            workerId: job.attemptBy,
            limit: 2,
            cursor: firstPage.nextCursor!,
          }),
        );
        assert.deepEqual(
          secondPage.items.map((running) => running.id),
          allJobIds.slice(2),
        );
        assert.equal(secondPage.nextCursor, null);
        assert.deepEqual(
          (yield* step(
            client.listWorkerJobs({ workerId: job.attemptBy, orderDirection: "desc" }),
          )).items.map((running) => running.id),
          allJobIds.toReversed(),
        );

        releaseAttempts.resolve();
        yield* wait(client.awaitChains({ chains, ...completionOptions }));
      }),
    },

    {
      name: "cross-method integration > query methods return consistent data after chain completion",
      run: dynamicSyncAsync(function* ({ createStateAdapter, createNotifyAdapter }) {
        const stateAdapter = yield* resource(createCaseStateAdapter(createStateAdapter));
        const notifyAdapter = yield* resource(
          createCaseNotifyAdapter(createNotifyAdapter, stateAdapter),
        );
        const jobTypes = defineJobTypes({
          task: {
            entry: true,
            input: typed<{ n: number }>(),
            output: typed<{ result: number }>(),
            continueWith: typed<{ typeName: "task_next" }>(),
          },
          task_next: {
            input: typed<{ n: number }>(),
            output: typed<{ final: number }>(),
          },
        });

        const client = createClient({
          stateAdapter,
          notifyAdapter,
          jobTypes,
        });

        const workerRunner = yield* resource(
          createWorkerRunner({
            client,
            concurrency: 1,
            processors: createProcessors({
              client,
              jobTypes,
              processors: {
                task: {
                  attemptHandler: async ({ job, applyJobOutcome }) => {
                    await stateAdapter.withTransaction((txCtx) =>
                      applyJobOutcome({
                        ...txCtx,
                        continueWith: { typeName: "task_next", input: { n: job.input.n + 1 } },
                      }),
                    );
                  },
                },
                task_next: {
                  attemptHandler: async ({ job, applyJobOutcome }) => {
                    await stateAdapter.withTransaction((txCtx) =>
                      applyJobOutcome({ ...txCtx, output: { final: job.input.n * 10 } }),
                    );
                  },
                },
              },
            }),
          }),
        );

        const chain = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChain({ ...txCtx, typeName: "task", input: { n: 1 } }),
          ),
        );

        yield* wait(workerRunner.start());
        yield* wait(client.awaitChain({ chain, ...completionOptions }));

        const headJob = yield* step(client.getJob({ id: chain.id }));
        assert.notEqual(headJob, null);
        assert.equal(headJob!.status, "completed");

        const chains = yield* step(client.listChains({ typeName: "task" }));
        assert.equal(chains.items.length, 1);
        const completedChain = chains.items[0];
        assert.equal(completedChain.status, "completed");
        assert.deepEqual((completedChain as { output: unknown }).output, { final: 20 });

        const jobs = yield* step(client.listJobs({ typeName: "task" }));
        assert.equal(jobs.items.length, 1);
        assert.equal(jobs.items[0].status, "completed");

        const chainJobs = yield* step(client.listChainJobs({ chainId: chain.id }));
        assert.equal(chainJobs.items.length, 2);
        assert.equal(chainJobs.items[0].typeName, "task");
        assert.equal(chainJobs.items[1].typeName, "task_next");
      }),
    },

    {
      name: "cross-method integration > query methods work with blockers across chains",
      run: dynamicSyncAsync(function* ({ createStateAdapter, createNotifyAdapter }) {
        const stateAdapter = yield* resource(createCaseStateAdapter(createStateAdapter));
        const notifyAdapter = yield* resource(
          createCaseNotifyAdapter(createNotifyAdapter, stateAdapter),
        );
        const jobTypes = defineJobTypes({
          dep: {
            entry: true,
            input: typed<{ v: number }>(),
            output: typed<{ ok: boolean }>(),
          },
          main: {
            entry: true,
            input: typed<{ start: boolean }>(),
            output: typed<{ result: string }>(),
            blockers: typed<[{ typeName: "dep" }]>(),
          },
        });

        const client = createClient({
          stateAdapter,
          notifyAdapter,
          jobTypes,
        });

        const workerRunner = yield* resource(
          createWorkerRunner({
            client,
            concurrency: 1,
            processors: createProcessors({
              client,
              jobTypes,
              processors: {
                dep: {
                  attemptHandler: async ({ applyJobOutcome }) => {
                    await stateAdapter.withTransaction((txCtx) =>
                      applyJobOutcome({ ...txCtx, output: { ok: true } }),
                    );
                  },
                },
                main: {
                  attemptHandler: async ({ applyJobOutcome }) => {
                    await stateAdapter.withTransaction((txCtx) =>
                      applyJobOutcome({ ...txCtx, output: { result: "done" } }),
                    );
                  },
                },
              },
            }),
          }),
        );

        const { depChain, mainChain } = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            runInModeOf(
              stateAdapter,
              syncAsync(function* () {
                const depChain = yield* step(
                  client.createChain({
                    ...txCtx,
                    typeName: "dep",
                    input: { v: 1 },
                  }),
                );
                const mainChain = yield* step(
                  client.createChain({
                    ...txCtx,
                    typeName: "main",
                    input: { start: true },
                    blockers: [depChain],
                  }),
                );
                return { depChain, mainChain };
              }),
            ),
          ),
        );

        const mainJob = yield* step(client.getJob({ id: mainChain.id }));
        assert.equal(mainJob!.status, "blocked");

        const blocked = yield* step(client.listBlockedJobs({ chainId: depChain.id }));
        assert.equal(blocked.items.length, 1);
        assert.equal(blocked.items[0].id, mainChain.id);

        const blockers = yield* step(client.getJobBlockers({ jobId: mainChain.id }));
        assert.equal(blockers.length, 1);
        assert.equal(blockers[0].id, depChain.id);

        yield* wait(workerRunner.start());
        yield* wait(client.awaitChain({ chain: mainChain, ...completionOptions }));

        const completedMain = yield* step(client.getJob({ id: mainChain.id }));
        assert.equal(completedMain!.status, "completed");

        const completedDep = yield* step(client.getJob({ id: depChain.id }));
        assert.equal(completedDep!.status, "completed");
      }),
    },

    {
      name: "cross-method integration > default limit is applied when not specified",
      run: dynamicSyncAsync(function* ({ createStateAdapter, createNotifyAdapter }) {
        const stateAdapter = yield* resource(createCaseStateAdapter(createStateAdapter));
        const notifyAdapter = yield* resource(
          createCaseNotifyAdapter(createNotifyAdapter, stateAdapter),
        );
        const client = createClient({
          stateAdapter,
          notifyAdapter,
          jobTypes,
        });

        yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChain({
              ...txCtx,
              typeName: "order",
              input: { amount: 1 },
            }),
          ),
        );

        const chains = yield* step(client.listChains({ typeName: "order" }));
        const jobs = yield* step(client.listJobs({ typeName: "order" }));

        assert.equal(chains.items.length, 1);
        assert.equal(jobs.items.length, 1);
      }),
    },
  ],
};

export const clientQueriesLockedReadsGroup: ConformanceGroup<StateAdapterConformanceContext> = {
  name: "client-queries-locked-reads",
  cases: [
    {
      name: "locked reads throw without a transaction context",
      run: dynamicSyncAsync(function* ({ createStateAdapter, createNotifyAdapter, ...context }) {
        const stateAdapter = yield* resource(createCaseStateAdapter(createStateAdapter));
        const notifyAdapter = yield* resource(
          createCaseNotifyAdapter(createNotifyAdapter, stateAdapter),
        );
        const client = createClient({ stateAdapter, notifyAdapter, jobTypes });

        const orderChain = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChain({ ...txCtx, typeName: "order", input: { amount: 3 } }),
          ),
        );
        const workerId = stateAdapter.config.generateWorkerId();

        yield* step(
          assertRejects(
            // @ts-expect-error lock: "exclusive" requires a transaction context
            () => client.getJob({ id: orderChain.id, lock: "exclusive" }),
            /requires a transaction context/,
          ),
        );
        yield* step(
          assertRejects(
            // @ts-expect-error lock: "exclusive" requires a transaction context
            () => client.getJobs({ ids: [orderChain.id], lock: "exclusive" }),
            /requires a transaction context/,
          ),
        );
        yield* step(
          assertRejects(
            // @ts-expect-error lock: "exclusive" requires a transaction context
            () => client.getChain({ id: orderChain.id, lock: "exclusive" }),
            /requires a transaction context/,
          ),
        );
        yield* step(
          assertRejects(
            // @ts-expect-error lock: "exclusive" requires a transaction context
            () => client.getChains({ ids: [orderChain.id], lock: "exclusive" }),
            /requires a transaction context/,
          ),
        );
        yield* step(
          assertRejects(
            // @ts-expect-error lock: "exclusive" requires a transaction context
            () => client.getChainTailJob({ chainId: orderChain.id, lock: "exclusive" }),
            /requires a transaction context/,
          ),
        );
        yield* step(
          assertRejects(
            // @ts-expect-error lock: "exclusive" requires a transaction context
            () => client.getChainTailJobs({ chainIds: [orderChain.id], lock: "exclusive" }),
            /requires a transaction context/,
          ),
        );
        yield* step(
          assertRejects(
            // @ts-expect-error lock: "exclusive" requires a transaction context
            () => client.getWorker({ id: workerId, lock: "exclusive" }),
            /requires a transaction context/,
          ),
        );
        yield* step(
          assertRejects(
            // @ts-expect-error lock: "exclusive" requires a transaction context
            () => client.getWorkers({ ids: [workerId], lock: "exclusive" }),
            /requires a transaction context/,
          ),
        );

        yield* step(
          context.withNonTransactionContext((txCtx) =>
            runInModeOf(
              stateAdapter,
              syncAsync(function* () {
                yield* step(
                  assertRejects(
                    () => client.getJob({ ...txCtx, id: orderChain.id, lock: "exclusive" }),
                    /not in a transaction/,
                  ),
                );
                yield* step(
                  assertRejects(
                    () => client.getJobs({ ...txCtx, ids: [orderChain.id], lock: "exclusive" }),
                    /not in a transaction/,
                  ),
                );
                yield* step(
                  assertRejects(
                    () => client.getChain({ ...txCtx, id: orderChain.id, lock: "exclusive" }),
                    /not in a transaction/,
                  ),
                );
                yield* step(
                  assertRejects(
                    () => client.getChains({ ...txCtx, ids: [orderChain.id], lock: "exclusive" }),
                    /not in a transaction/,
                  ),
                );
                yield* step(
                  assertRejects(
                    () =>
                      client.getChainTailJob({
                        ...txCtx,
                        chainId: orderChain.id,
                        lock: "exclusive",
                      }),
                    /not in a transaction/,
                  ),
                );
                yield* step(
                  assertRejects(
                    () =>
                      client.getChainTailJobs({
                        ...txCtx,
                        chainIds: [orderChain.id],
                        lock: "exclusive",
                      }),
                    /not in a transaction/,
                  ),
                );
                yield* step(
                  assertRejects(
                    () => client.getWorker({ ...txCtx, id: workerId, lock: "exclusive" }),
                    /not in a transaction/,
                  ),
                );
                yield* step(
                  assertRejects(
                    () => client.getWorkers({ ...txCtx, ids: [workerId], lock: "exclusive" }),
                    /not in a transaction/,
                  ),
                );
              }),
            ),
          ),
        );
      }),
    },
    {
      name: "locked reads inside a transaction return the same data as unlocked reads",
      run: dynamicSyncAsync(function* ({ createStateAdapter, createNotifyAdapter }) {
        const stateAdapter = yield* resource(createCaseStateAdapter(createStateAdapter));
        const notifyAdapter = yield* resource(
          createCaseNotifyAdapter(createNotifyAdapter, stateAdapter),
        );
        const client = createClient({ stateAdapter, notifyAdapter, jobTypes });

        const [orderChain, notificationChain] = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChains({
              ...txCtx,
              items: [
                { typeName: "order", input: { amount: 7 } },
                { typeName: "notification", input: { message: "hi" } },
              ],
            }),
          ),
        );
        const continued = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.applyJobOutcome({
              ...txCtx,
              job: { id: orderChain.id, typeName: "order" },
              continueWith: { typeName: "order_fulfill", input: { orderId: orderChain.id } },
            }),
          ),
        );
        const missingId = "00000000-0000-0000-0000-000000000000";
        const worker = yield* step(
          stateAdapter.startWorker({
            workerId: stateAdapter.config.generateWorkerId(),
            typeNames: ["order"],
            concurrency: 1,
            leaseMs: 60_000,
          }),
        );
        const missingWorkerId = stateAdapter.config.generateWorkerId();

        const unlockedJob = yield* step(client.getJob({ id: continued.continuedTo.id }));
        const unlockedJobs = yield* step(
          client.getJobs({ ids: [orderChain.id, notificationChain.id, missingId] }),
        );
        const unlockedChain = yield* step(client.getChain({ id: orderChain.id }));
        const unlockedChains = yield* step(
          client.getChains({ ids: [orderChain.id, notificationChain.id, missingId] }),
        );
        const unlockedTail = yield* step(client.getChainTailJob({ chainId: orderChain.id }));
        const unlockedTails = yield* step(
          client.getChainTailJobs({ chainIds: [orderChain.id, notificationChain.id, missingId] }),
        );
        const unlockedWorker = yield* step(client.getWorker({ id: worker.id }));
        const unlockedWorkers = yield* step(
          client.getWorkers({ ids: [worker.id, missingWorkerId] }),
        );

        yield* step(
          stateAdapter.withTransaction((txCtx) =>
            runInModeOf(
              stateAdapter,
              syncAsync(function* () {
                assert.deepEqual(
                  yield* step(
                    client.getJob({ ...txCtx, id: continued.continuedTo.id, lock: "exclusive" }),
                  ),
                  unlockedJob,
                );
                assert.deepEqual(
                  yield* step(
                    client.getJobs({
                      ...txCtx,
                      ids: [orderChain.id, notificationChain.id, missingId],
                      lock: "exclusive",
                    }),
                  ),
                  unlockedJobs,
                );
                assert.deepEqual(
                  yield* step(client.getChain({ ...txCtx, id: orderChain.id, lock: "exclusive" })),
                  unlockedChain,
                );
                assert.deepEqual(
                  yield* step(
                    client.getChains({
                      ...txCtx,
                      ids: [orderChain.id, notificationChain.id, missingId],
                      lock: "exclusive",
                    }),
                  ),
                  unlockedChains,
                );
                assert.deepEqual(
                  yield* step(
                    client.getChainTailJob({ ...txCtx, chainId: orderChain.id, lock: "exclusive" }),
                  ),
                  unlockedTail,
                );
                assert.deepEqual(
                  yield* step(
                    client.getChainTailJobs({
                      ...txCtx,
                      chainIds: [orderChain.id, notificationChain.id, missingId],
                      lock: "exclusive",
                    }),
                  ),
                  unlockedTails,
                );
                assert.deepEqual(
                  yield* step(client.getWorker({ ...txCtx, id: worker.id, lock: "exclusive" })),
                  unlockedWorker,
                );
                assert.deepEqual(
                  yield* step(
                    client.getWorkers({
                      ...txCtx,
                      ids: [worker.id, missingWorkerId],
                      lock: "exclusive",
                    }),
                  ),
                  unlockedWorkers,
                );
              }),
            ),
          ),
        );

        assert.equal(unlockedTail!.id, continued.continuedTo.id);
        assert.deepEqual(
          unlockedTails.map((job) => job?.id),
          [continued.continuedTo.id, notificationChain.id, undefined],
        );
        assert.deepEqual(
          unlockedWorkers.map((entry) => entry?.id),
          [worker.id, undefined],
        );
      }),
    },
    {
      name: "a locked read whose transaction commits wakes workers for the job it left pending",
      run: dynamicSyncAsync(function* ({ createStateAdapter, createNotifyAdapter }) {
        const stateAdapter = yield* resource(createCaseStateAdapter(createStateAdapter));
        const notifyAdapter = createSpyNotifyAdapter(
          yield* resource(createCaseNotifyAdapter(createNotifyAdapter, stateAdapter)),
        );
        const jobTypes = defineJobTypes({
          "await-approval": {
            entry: true,
            input: typed<null>(),
            output: typed<{ approved: boolean }>(),
            continueWith: typed<{ typeName: "process-request" }>(),
          },
          "process-request": {
            input: typed<null>(),
            output: typed<null>(),
          },
        });
        const client = createClient({ stateAdapter, notifyAdapter, jobTypes });

        const chain = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChain({ ...txCtx, typeName: "await-approval", input: null }),
          ),
        );
        notifyAdapter.calls.length = 0;

        yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.getChainTailJob({ ...txCtx, chainId: chain.id, lock: "exclusive" }),
          ),
        );

        assert.deepEqual(
          [
            ...new Set(
              notifyAdapter.calls.flatMap(({ name, args }) =>
                name === "notifyJobsScheduled" ? args : [],
              ),
            ),
          ],
          ["await-approval"],
        );
      }),
    },
    {
      name: "a locked read whose transaction rolls back wakes workers for the job it locked",
      run: dynamicSyncAsync(function* ({ createStateAdapter, createNotifyAdapter }) {
        const stateAdapter = yield* resource(createCaseStateAdapter(createStateAdapter));
        const notifyAdapter = createSpyNotifyAdapter(
          yield* resource(createCaseNotifyAdapter(createNotifyAdapter, stateAdapter)),
        );
        const jobTypes = defineJobTypes({
          "await-approval": {
            entry: true,
            input: typed<null>(),
            output: typed<{ approved: boolean }>(),
            continueWith: typed<{ typeName: "process-request" }>(),
          },
          "process-request": {
            input: typed<null>(),
            output: typed<null>(),
          },
        });
        const client = createClient({ stateAdapter, notifyAdapter, jobTypes });

        const chain = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChain({ ...txCtx, typeName: "await-approval", input: null }),
          ),
        );
        notifyAdapter.calls.length = 0;

        yield* step(
          assertRejects(
            () =>
              stateAdapter.withTransaction((txCtx) =>
                runInModeOf(
                  stateAdapter,
                  syncAsync(function* () {
                    yield* step(
                      client.getJob({
                        ...txCtx,
                        id: chain.id,
                        typeName: "await-approval",
                        lock: "exclusive",
                      }),
                    );
                    throw new Error("rollback");
                  }),
                ),
              ),
            Error,
          ),
        );

        assert.deepEqual(
          [
            ...new Set(
              notifyAdapter.calls.flatMap(({ name, args }) =>
                name === "notifyJobsScheduled" ? args : [],
              ),
            ),
          ],
          ["await-approval"],
        );
      }),
    },
  ],
};

export const clientQueriesLockedReadsConcurrentTransactionsGroup: ConformanceGroup<StateAdapterConformanceContext> =
  {
    name: "client-queries-locked-reads",
    cases: [
      {
        name: "a locked getJob blocks a concurrent applyJobOutcome until commit",
        run: dynamicSyncAsync(function* ({ createStateAdapter, createNotifyAdapter }) {
          const stateAdapter = yield* resource(createCaseStateAdapter(createStateAdapter));
          const notifyAdapter = yield* resource(
            createCaseNotifyAdapter(createNotifyAdapter, stateAdapter),
          );
          const client = createClient({ stateAdapter, notifyAdapter, jobTypes });

          const [, notificationChain] = yield* step(
            stateAdapter.withTransaction((txCtx) =>
              client.createChains({
                ...txCtx,
                items: [
                  { typeName: "order", input: { amount: 9 } },
                  { typeName: "notification", input: { message: "second" } },
                ],
              }),
            ),
          );

          const lockHeld = Promise.withResolvers<void>();
          const holderGate = Promise.withResolvers<void>();
          const holderTransaction = stateAdapter.withTransaction(async (txCtx) => {
            await client.getJob({ ...txCtx, id: notificationChain.id, lock: "exclusive" });
            lockHeld.resolve();
            await holderGate.promise;
          });
          yield* wait(lockHeld.promise);

          const waiterTransaction = Promise.resolve(
            stateAdapter.withTransaction(async (txCtx) =>
              client.applyJobOutcome({
                ...txCtx,
                job: { id: notificationChain.id },
                reschedule: { afterMs: 0 },
              }),
            ),
          );

          assert.equal(
            yield* wait(
              raceWithSleep(
                waiterTransaction.then(() => "settled"),
                100,
              ),
            ),
            undefined,
          );

          holderGate.resolve();
          yield* wait(holderTransaction);
          yield* wait(waiterTransaction);
        }),
      },
      {
        name: "a locked getJobs blocks a concurrent locked getJobs until commit",
        run: dynamicSyncAsync(function* ({ createStateAdapter, createNotifyAdapter }) {
          const stateAdapter = yield* resource(createCaseStateAdapter(createStateAdapter));
          const notifyAdapter = yield* resource(
            createCaseNotifyAdapter(createNotifyAdapter, stateAdapter),
          );
          const client = createClient({ stateAdapter, notifyAdapter, jobTypes });

          const [orderChain, notificationChain] = yield* step(
            stateAdapter.withTransaction((txCtx) =>
              client.createChains({
                ...txCtx,
                items: [
                  { typeName: "order", input: { amount: 9 } },
                  { typeName: "notification", input: { message: "second" } },
                ],
              }),
            ),
          );

          const lockHeld = Promise.withResolvers<void>();
          const holderGate = Promise.withResolvers<void>();
          const holderTransaction = stateAdapter.withTransaction(async (txCtx) => {
            await client.getJobs({
              ...txCtx,
              ids: [orderChain.id, notificationChain.id],
              lock: "exclusive",
            });
            lockHeld.resolve();
            await holderGate.promise;
          });
          yield* wait(lockHeld.promise);

          const waiterTransaction = Promise.resolve(
            stateAdapter.withTransaction(async (txCtx) =>
              client.getJobs({ ...txCtx, ids: [notificationChain.id], lock: "exclusive" }),
            ),
          );

          assert.equal(
            yield* wait(
              raceWithSleep(
                waiterTransaction.then(() => "settled"),
                100,
              ),
            ),
            undefined,
          );

          holderGate.resolve();
          yield* wait(holderTransaction);
          yield* wait(waiterTransaction);
        }),
      },
      {
        name: "a locked getChain blocks a concurrent applyJobOutcome of its head until commit",
        run: dynamicSyncAsync(function* ({ createStateAdapter, createNotifyAdapter }) {
          const stateAdapter = yield* resource(createCaseStateAdapter(createStateAdapter));
          const notifyAdapter = yield* resource(
            createCaseNotifyAdapter(createNotifyAdapter, stateAdapter),
          );
          const client = createClient({ stateAdapter, notifyAdapter, jobTypes });

          const [, notificationChain] = yield* step(
            stateAdapter.withTransaction((txCtx) =>
              client.createChains({
                ...txCtx,
                items: [
                  { typeName: "order", input: { amount: 9 } },
                  { typeName: "notification", input: { message: "second" } },
                ],
              }),
            ),
          );

          const lockHeld = Promise.withResolvers<void>();
          const holderGate = Promise.withResolvers<void>();
          const holderTransaction = stateAdapter.withTransaction(async (txCtx) => {
            await client.getChain({ ...txCtx, id: notificationChain.id, lock: "exclusive" });
            lockHeld.resolve();
            await holderGate.promise;
          });
          yield* wait(lockHeld.promise);

          const waiterTransaction = Promise.resolve(
            stateAdapter.withTransaction(async (txCtx) =>
              client.applyJobOutcome({
                ...txCtx,
                job: { id: notificationChain.id, typeName: "notification" },
                output: { sent: true },
              }),
            ),
          );

          assert.equal(
            yield* wait(
              raceWithSleep(
                waiterTransaction.then(() => "settled"),
                100,
              ),
            ),
            undefined,
          );

          holderGate.resolve();
          yield* wait(holderTransaction);
          yield* wait(waiterTransaction);
        }),
      },
      {
        name: "a locked getChains blocks a concurrent locked getChains until commit",
        run: dynamicSyncAsync(function* ({ createStateAdapter, createNotifyAdapter }) {
          const stateAdapter = yield* resource(createCaseStateAdapter(createStateAdapter));
          const notifyAdapter = yield* resource(
            createCaseNotifyAdapter(createNotifyAdapter, stateAdapter),
          );
          const client = createClient({ stateAdapter, notifyAdapter, jobTypes });

          const [orderChain, notificationChain] = yield* step(
            stateAdapter.withTransaction((txCtx) =>
              client.createChains({
                ...txCtx,
                items: [
                  { typeName: "order", input: { amount: 9 } },
                  { typeName: "notification", input: { message: "second" } },
                ],
              }),
            ),
          );

          const lockHeld = Promise.withResolvers<void>();
          const holderGate = Promise.withResolvers<void>();
          const holderTransaction = stateAdapter.withTransaction(async (txCtx) => {
            await client.getChains({
              ...txCtx,
              ids: [orderChain.id, notificationChain.id],
              lock: "exclusive",
            });
            lockHeld.resolve();
            await holderGate.promise;
          });
          yield* wait(lockHeld.promise);

          const waiterTransaction = Promise.resolve(
            stateAdapter.withTransaction(async (txCtx) =>
              client.getChains({ ...txCtx, ids: [notificationChain.id], lock: "exclusive" }),
            ),
          );

          assert.equal(
            yield* wait(
              raceWithSleep(
                waiterTransaction.then(() => "settled"),
                100,
              ),
            ),
            undefined,
          );

          holderGate.resolve();
          yield* wait(holderTransaction);
          yield* wait(waiterTransaction);
        }),
      },
      {
        name: "a locked getChainTailJob blocks a concurrent applyJobOutcome of the tail until commit",
        run: dynamicSyncAsync(function* ({ createStateAdapter, createNotifyAdapter }) {
          const stateAdapter = yield* resource(createCaseStateAdapter(createStateAdapter));
          const notifyAdapter = yield* resource(
            createCaseNotifyAdapter(createNotifyAdapter, stateAdapter),
          );
          const client = createClient({ stateAdapter, notifyAdapter, jobTypes });

          const [orderChain] = yield* step(
            stateAdapter.withTransaction((txCtx) =>
              client.createChains({
                ...txCtx,
                items: [
                  { typeName: "order", input: { amount: 9 } },
                  { typeName: "notification", input: { message: "second" } },
                ],
              }),
            ),
          );
          const continued = yield* step(
            stateAdapter.withTransaction((txCtx) =>
              client.applyJobOutcome({
                ...txCtx,
                job: { id: orderChain.id, typeName: "order" },
                continueWith: { typeName: "order_fulfill", input: { orderId: orderChain.id } },
              }),
            ),
          );

          const lockHeld = Promise.withResolvers<void>();
          const holderGate = Promise.withResolvers<void>();
          const holderTransaction = stateAdapter.withTransaction(async (txCtx) => {
            await client.getChainTailJob({ ...txCtx, chainId: orderChain.id, lock: "exclusive" });
            lockHeld.resolve();
            await holderGate.promise;
          });
          yield* wait(lockHeld.promise);

          const waiterTransaction = Promise.resolve(
            stateAdapter.withTransaction(async (txCtx) =>
              client.applyJobOutcome({
                ...txCtx,
                job: { id: continued.continuedTo.id, typeName: "order_fulfill" },
                output: { shipped: true },
              }),
            ),
          );

          assert.equal(
            yield* wait(
              raceWithSleep(
                waiterTransaction.then(() => "settled"),
                100,
              ),
            ),
            undefined,
          );

          holderGate.resolve();
          yield* wait(holderTransaction);
          yield* wait(waiterTransaction);
        }),
      },
      {
        name: "a locked getChainTailJobs blocks a concurrent locked getChainTailJobs until commit",
        run: dynamicSyncAsync(function* ({ createStateAdapter, createNotifyAdapter }) {
          const stateAdapter = yield* resource(createCaseStateAdapter(createStateAdapter));
          const notifyAdapter = yield* resource(
            createCaseNotifyAdapter(createNotifyAdapter, stateAdapter),
          );
          const client = createClient({ stateAdapter, notifyAdapter, jobTypes });

          const [orderChain, notificationChain] = yield* step(
            stateAdapter.withTransaction((txCtx) =>
              client.createChains({
                ...txCtx,
                items: [
                  { typeName: "order", input: { amount: 9 } },
                  { typeName: "notification", input: { message: "second" } },
                ],
              }),
            ),
          );

          const lockHeld = Promise.withResolvers<void>();
          const holderGate = Promise.withResolvers<void>();
          const holderTransaction = stateAdapter.withTransaction(async (txCtx) => {
            await client.getChainTailJobs({
              ...txCtx,
              chainIds: [orderChain.id, notificationChain.id],
              lock: "exclusive",
            });
            lockHeld.resolve();
            await holderGate.promise;
          });
          yield* wait(lockHeld.promise);

          const waiterTransaction = Promise.resolve(
            stateAdapter.withTransaction(async (txCtx) =>
              client.getChainTailJobs({ ...txCtx, chainIds: [orderChain.id], lock: "exclusive" }),
            ),
          );

          assert.equal(
            yield* wait(
              raceWithSleep(
                waiterTransaction.then(() => "settled"),
                100,
              ),
            ),
            undefined,
          );

          holderGate.resolve();
          yield* wait(holderTransaction);
          yield* wait(waiterTransaction);
        }),
      },
      {
        name: "a locked getChainTailJob returns the continuation a worker committed while it waited on the old tail",
        run: async ({ createStateAdapter, createNotifyAdapter }) => {
          await using stateAdapter = await createCaseStateAdapter(createStateAdapter);
          await using notifyAdapter = await createCaseNotifyAdapter(
            createNotifyAdapter,
            stateAdapter,
          );
          const client = createClient({ stateAdapter, notifyAdapter, jobTypes });

          const orderChain = await stateAdapter.withTransaction((txCtx) =>
            client.createChain({ ...txCtx, typeName: "order", input: { amount: 9 } }),
          );

          const continued = Promise.withResolvers<void>();
          const commitGate = Promise.withResolvers<void>();
          await using workerRunner = createWorkerRunner({
            client,
            concurrency: 1,
            processors: createProcessors({
              client,
              jobTypes,
              processors: {
                order: {
                  attemptHandler: async ({ job, applyJobOutcome }) => {
                    await stateAdapter.withTransaction(async (txCtx) => {
                      await applyJobOutcome({
                        ...txCtx,
                        continueWith: { typeName: "order_fulfill", input: { orderId: job.id } },
                      });
                      continued.resolve();
                      await commitGate.promise;
                    });
                  },
                },
              },
            }),
          });
          await workerRunner.start();
          await continued.promise;

          const completion = stateAdapter.withTransaction(async (txCtx) => {
            const job = await client.getChainTailJob({
              ...txCtx,
              chainId: orderChain.id,
              chainTypeName: "order",
              lock: "exclusive",
            });
            if (job?.typeName !== "order_fulfill" || job.status === "completed") {
              throw new Error(`unexpected tail ${job?.typeName} ${job?.status}`);
            }
            return client.applyJobOutcome({ ...txCtx, job, output: { shipped: true } });
          });
          assert.equal(
            await raceWithSleep(
              completion.then(() => "settled"),
              100,
            ),
            undefined,
          );
          commitGate.resolve();

          const completed = await completion;
          assert.equal(completed.status, "completed");
          assert.deepEqual(completed.output, { shipped: true });
        },
      },
    ],
  };

export const clientQueriesLockedReadsSavepointGroup: ConformanceGroup<EndToEndSavepointContext> = {
  name: "client-queries-locked-reads",
  cases: [
    {
      name: "a locked read in a savepoint that rolls back wakes workers for the job it locked again when the transaction commits",
      run: dynamicSyncAsync(function* ({ createStateAdapter, createNotifyAdapter, ...context }) {
        const stateAdapter = yield* resource(createCaseStateAdapter(createStateAdapter));
        const notifyAdapter = createSpyNotifyAdapter(
          yield* resource(createCaseNotifyAdapter(createNotifyAdapter, stateAdapter)),
        );
        const jobTypes = defineJobTypes({
          "await-approval": {
            entry: true,
            input: typed<null>(),
            output: typed<{ approved: boolean }>(),
            continueWith: typed<{ typeName: "process-request" }>(),
          },
          "process-request": {
            input: typed<null>(),
            output: typed<null>(),
          },
        });
        const client = createClient({ stateAdapter, notifyAdapter, jobTypes });

        const chain = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            client.createChain({ ...txCtx, typeName: "await-approval", input: null }),
          ),
        );
        notifyAdapter.calls.length = 0;

        const callsBeforeCommit = yield* step(
          stateAdapter.withTransaction((txCtx) =>
            runInModeOf(
              stateAdapter,
              syncAsync(function* () {
                try {
                  yield* step(
                    context.withSavepoint(txCtx, (txCtx) =>
                      runInModeOf(
                        stateAdapter,
                        syncAsync(function* () {
                          yield* step(
                            client.getChain({ ...txCtx, id: chain.id, lock: "exclusive" }),
                          );
                          throw new Error("rollback to savepoint");
                        }),
                      ),
                    ),
                  );
                } catch {}
                return notifyAdapter.calls.length;
              }),
            ),
          ),
        );

        assert.deepEqual(notifyAdapter.calls.slice(0, callsBeforeCommit), [
          { name: "notifyJobsScheduled", args: ["await-approval"] },
        ]);
        assert.deepEqual(notifyAdapter.calls.slice(callsBeforeCommit), [
          { name: "notifyJobsScheduled", args: ["await-approval"] },
        ]);
      }),
    },
  ],
};

import { step, syncAsync } from "@queuert/sync-async";
import { describe, expect, expectTypeOf, test } from "vitest";

import { defineJobTypes } from "../job-types/define-job-types.ts";
import { createInProcessStateAdapter } from "../state-adapter.in-process/state-adapter.in-process.ts";
import type { StateJob } from "../state-adapter/state-adapter.ts";
import { typed } from "../typed.ts";
import { type Client, createClient } from "./client.ts";
import { createHelpers, getHelpers } from "./helpers.ts";

const unreadableJob = new Proxy({} as StateJob, {
  get: () => {
    throw new Error("payload read");
  },
});

describe("createHelpers", () => {
  test("drops observability events before reading their payloads when neither log nor observability adapter is configured", () => {
    const { observabilityHelper } = createHelpers({
      stateAdapter: createInProcessStateAdapter({ mode: "async" }),
      jobTypes: defineJobTypes({
        foo: {
          entry: true,
          input: typed<null>(),
          output: typed<null>(),
        },
      }),
    });

    expect(() => {
      observabilityHelper.jobCreated(unreadableJob, { blockers: [] });
    }).not.toThrow();
  });

  test("builds observability event payloads when a log is configured", () => {
    const { observabilityHelper } = createHelpers({
      stateAdapter: createInProcessStateAdapter({ mode: "async" }),
      jobTypes: defineJobTypes({
        foo: {
          entry: true,
          input: typed<null>(),
          output: typed<null>(),
        },
      }),
      log: () => {},
    });

    expect(() => {
      observabilityHelper.jobCreated(unreadableJob, { blockers: [] });
    }).toThrow("payload read");
  });
});

const jobTypes = defineJobTypes({
  "send-welcome-email": {
    entry: true,
    input: typed<null>(),
    output: typed<null>(),
  },
});

describe("getHelpers", () => {
  test("returns the helpers of a client returned by createClient", () => {
    const stateAdapter = createInProcessStateAdapter({ mode: "sync" });
    const client = createClient({ stateAdapter, jobTypes });

    const helpers = getHelpers(client);

    expect(helpers.sync).toBe(true);
    expect(helpers.stateAdapter.config).toBe(stateAdapter.config);
  });

  test("throws for a copy of a client", () => {
    const client = createClient({ stateAdapter: createInProcessStateAdapter(), jobTypes });

    expect(() => getHelpers({ ...client })).toThrow(
      "Expected a client returned by createClient, not a copy or a wrapper",
    );
  });

  test("keeps the helpers off the client", () => {
    const client = createClient({ stateAdapter: createInProcessStateAdapter(), jobTypes });

    expect(Object.getOwnPropertySymbols(client)).toEqual([]);
    expectTypeOf<Extract<keyof Client<any, any>, symbol>>().toBeNever();
  });
});

const double = syncAsync(function* (value: number) {
  return (yield* step(value)) * 2;
});

const createChainInTransaction = syncAsync(function* (txCtx: object, client: Client<any, any>) {
  return yield* step(client.createChain({ ...txCtx, typeName: "send-welcome-email", input: null }));
});

const createChainThenThrow = syncAsync(function* (
  txCtx: object,
  client: Client<any, any>,
  created: { id: string },
) {
  const chain = yield* step(
    client.createChain({ ...txCtx, typeName: "send-welcome-email", input: null }),
  );
  created.id = chain.id;
  throw new Error("body failed");
});

describe.each(["sync", "async"] as const)("in %s mode", (mode) => {
  const createModeClient = () =>
    createClient({ stateAdapter: createInProcessStateAdapter({ mode }), jobTypes });

  test("runInMode runs a sync-async body and returns a promise only in async mode", async () => {
    const result = getHelpers(createModeClient()).runInMode(double, 21);

    expect(result instanceof Promise).toBe(mode === "async");
    expect(await result).toBe(42);
  });

  test("runInTransaction commits the writes of a sync-async body", async () => {
    const client = createModeClient();

    const result = getHelpers(client).runInTransaction(createChainInTransaction, client);

    expect(result instanceof Promise).toBe(mode === "async");
    const chain = await result;
    expect(await client.getChain({ id: chain.id })).toMatchObject({
      typeName: "send-welcome-email",
    });
  });

  test("runInTransaction rolls back the writes of a sync-async body that throws", async () => {
    const client = createModeClient();
    const created = { id: "" };

    await expect(
      (async () => getHelpers(client).runInTransaction(createChainThenThrow, client, created))(),
    ).rejects.toThrow("body failed");

    expect(created.id).not.toBe("");
    expect(await client.getChain({ id: created.id })).toBeUndefined();
  });
});

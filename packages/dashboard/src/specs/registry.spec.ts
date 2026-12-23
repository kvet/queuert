import {
  createClient,
  createInProcessStateAdapter,
  defineCustomJobTypes,
  defineJobTypes,
  typed,
} from "queuert";
import { describe, expect, it } from "vitest";

import { createDashboard } from "../api/dashboard.ts";
import { parseBody, rpcRequest } from "./dashboard.spec-helper.ts";

describe("registry server functions", () => {
  describe("getRegistry", () => {
    it("describes a defineJobTypes slice of typed<T>() values: entry, output, and no references", async () => {
      const dashboard = createDashboard({
        client: createClient({
          stateAdapter: createInProcessStateAdapter({ mode: "async" }),
          jobTypes: defineJobTypes({
            "orders.process": {
              entry: true,
              input: typed<null>(),
              output: typed<null>(),
            },
          }),
        }),
      });

      expect(
        await parseBody(await dashboard.fetch(rpcRequest("http://test/api/rpc", "getRegistry"))),
      ).toEqual([
        {
          typeName: "orders.process",
          entry: true,
          input: true,
          output: true,
          continueWith: [],
          blockers: [],
        },
      ]);
    });

    it("returns the job types the client's slices describe", async () => {
      const jobTypes = defineCustomJobTypes<{
        "orders.process": { entry: true; input: null; continueWith: { typeName: "orders.ship" } };
        "orders.ship": { input: null; output: null; blockers: [{ typeName: "payments.capture" }] };
        "payments.capture": { entry: true; input: null; output: null };
      }>({
        getTypeNames: () => ["orders.process", "orders.ship", "payments.capture"],
        validateEntry: () => {},
        encodeInput: (_typeName, value) => value,
        decodeInput: (_typeName, value) => value,
        encodeOutput: (_typeName, value) => value,
        decodeOutput: (_typeName, value) => value,
        validateContinueWith: () => {},
        validateBlockers: () => {},
        describeJobType: (typeName) =>
          typeName === "orders.ship"
            ? {
                entry: false,
                input: { type: "object", properties: { orderId: { type: "string" } } },
                output: { type: "object", properties: { trackingId: { type: "string" } } },
                continueWith: [],
                blockers: [{ references: [{ typeName: "payments.capture" }], rest: false }],
              }
            : {
                entry: true,
                input: { type: "object" },
                output: typeName === "payments.capture" ? { type: "object" } : null,
                continueWith: typeName === "orders.process" ? [{ typeName: "orders.ship" }] : [],
                blockers: [],
              },
      });
      const dashboard = createDashboard({
        client: createClient({
          stateAdapter: createInProcessStateAdapter({ mode: "async" }),
          jobTypes,
        }),
      });

      const registry = await parseBody(
        await dashboard.fetch(rpcRequest("http://test/api/rpc", "getRegistry")),
      );

      expect(registry).toHaveLength(3);
      expect(registry[1]).toEqual({
        typeName: "orders.ship",
        entry: false,
        input: { type: "object", properties: { orderId: { type: "string" } } },
        output: { type: "object", properties: { trackingId: { type: "string" } } },
        continueWith: [],
        blockers: [{ references: [{ typeName: "payments.capture" }], rest: false }],
      });
    });
  });
});

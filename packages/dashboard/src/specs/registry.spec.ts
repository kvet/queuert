import { createClient, createInProcessStateAdapter, createJobTypes } from "queuert";
import { describe, expect, it } from "vitest";

import { createDashboard } from "../api/dashboard.ts";
import { createTestDashboard, parseBody, rpcRequest } from "./dashboard.spec-helper.ts";

describe("registry server functions", () => {
  describe("getRegistry", () => {
    it("counts a registry declared only in TypeScript as hidden", async () => {
      const { call } = await createTestDashboard();

      expect(await parseBody(await call("getRegistry"))).toEqual({
        jobTypes: [],
        undescribedTypeNames: [],
        hasTypeScriptOnlySlices: true,
      });
    });

    it("returns the job types the client's slices describe", async () => {
      const jobTypes = createJobTypes<{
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

      expect(registry.undescribedTypeNames).toEqual([]);
      expect(registry.jobTypes[1]).toEqual({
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

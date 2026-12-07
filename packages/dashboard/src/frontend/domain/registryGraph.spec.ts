import { describe, expect, it } from "vitest";

import { ordersRegistry } from "./fixtures.spec-helper.ts";
import {
  buildRegistryGraph,
  domainOf,
  isNotInRegistry,
  ownJobTypeCount,
  shapeOf,
} from "./registryGraph.ts";

const graph = buildRegistryGraph({
  registry: ordersRegistry,
  storedChainTypeNames: ["orders.process", "legacy.import"],
  storedJobTypeNames: ["orders.process", "legacy.import"],
});

describe("buildRegistryGraph", () => {
  it("lists the entry types and the stored chain types as chain types, in name order", () => {
    expect([...graph.chainTypes.keys()]).toEqual([
      "inventory.reserve",
      "legacy.import",
      "orders.process",
      "payments.capture",
      "reports.fetch-region",
      "reports.fetch-region-archive",
      "reports.nightly",
      "webhooks.route",
    ]);
    expect(graph.chainTypes.get("legacy.import")).toMatchObject({ described: false, jobTypes: [] });
  });

  it("walks a chain type's continuations from its entry, loops and back-edges included once", () => {
    expect(graph.chainTypes.get("orders.process")?.jobTypes).toEqual([
      "orders.process",
      "orders.process.score-risk",
      "orders.process.manual-review",
      "orders.process.prepare-shipment",
      "orders.process.cancel",
      "orders.process.gift-wrap",
      "orders.process.ship",
      "notifications.send-email",
      "orders.process.await-delivery",
      "orders.process.notify-delivered",
    ]);
    expect(graph.chainTypes.get("payments.capture")?.jobTypes).toEqual([
      "payments.capture",
      "payments.capture.authorize",
      "payments.capture.confirm-3ds",
      "payments.capture.settle",
    ]);
  });

  it("records what a chain type waits on and, the other way round, what it unblocks", () => {
    expect(graph.chainTypes.get("orders.process")?.waitsOn).toEqual([
      {
        jobType: "orders.process.prepare-shipment",
        position: 0,
        rest: false,
        chainType: "payments.capture",
      },
      {
        jobType: "orders.process.prepare-shipment",
        position: 1,
        rest: false,
        chainType: "inventory.reserve",
      },
    ]);
    expect(graph.chainTypes.get("payments.capture")?.unblocks).toEqual([
      { chainType: "orders.process", jobType: "orders.process.prepare-shipment", position: 0 },
    ]);
    expect(graph.chainTypes.get("reports.fetch-region-archive")?.unblocks).toEqual([
      { chainType: "reports.nightly", jobType: "reports.nightly.build", position: 0 },
    ]);
  });

  it("lists every chain type that uses a shared job type", () => {
    expect(graph.jobTypes.get("notifications.send-email")?.usedBy).toEqual([
      "orders.process",
      "reports.nightly",
    ]);
  });

  it("sizes a chain type by the job types only it uses", () => {
    expect(ownJobTypeCount(graph, "orders.process")).toBe(9);
    expect(ownJobTypeCount(graph, "reports.nightly")).toBe(2);
    expect(ownJobTypeCount(graph, "legacy.import")).toBe(1);
  });

  it("marks a stored name the registry does not know", () => {
    expect(isNotInRegistry(graph, "legacy.import")).toBe(true);
    expect(isNotInRegistry(graph, "orders.process")).toBe(false);
  });

  it("lists a partly described entry type as a chain type without steps", () => {
    const partial = buildRegistryGraph({
      registry: [
        { typeName: "imports.run", entry: true, input: true, output: true },
        { typeName: "imports.step" },
      ],
      storedChainTypeNames: [],
      storedJobTypeNames: [],
    });

    expect(partial.chainTypes.get("imports.run")).toMatchObject({
      described: false,
      jobTypes: [],
    });
    expect([...partial.jobTypes.keys()]).toEqual(["imports.run", "imports.step"]);
    expect(isNotInRegistry(partial, "imports.step")).toBe(false);
  });

  it("marks nothing for a client without job types", () => {
    const empty = buildRegistryGraph({
      registry: [],
      storedChainTypeNames: ["legacy.import"],
      storedJobTypeNames: ["legacy.import"],
    });

    expect(isNotInRegistry(empty, "legacy.import")).toBe(false);
  });
});

describe("shapeOf", () => {
  it("gives no shape for a description without its references", () => {
    expect(
      shapeOf({ typeName: "imports.run", entry: true, input: true, output: true }),
    ).toBeUndefined();
  });
});

describe("references by input shape", () => {
  it("keeps names and flags input-shape references, which carry no names", () => {
    expect(
      shapeOf({
        typeName: "router",
        entry: true,
        input: { type: "object" },
        output: null,
        continueWith: [{ typeName: "handle-a" }, { input: true }],
        blockers: [
          { references: [{ input: { type: "object" } }, { typeName: "auth" }], rest: true },
        ],
      }),
    ).toEqual({
      typeName: "router",
      entry: true,
      input: { type: "object" },
      output: null,
      continueWith: ["handle-a"],
      continuesByInput: true,
      blockers: [{ chainTypeNames: ["auth"], inputs: [{ type: "object" }], rest: true }],
    });
  });

  it("lists a position by input shape apart from the chain types it names", () => {
    expect(graph.chainTypes.get("webhooks.route")).toMatchObject({
      jobTypes: ["webhooks.route"],
      waitsOn: [],
      waitsByInput: [{ jobType: "webhooks.route", position: 0, rest: true }],
    });
  });
});

describe("domainOf", () => {
  it("takes the first segment of a dotted, colon or slash name", () => {
    expect(domainOf("orders.process.ship")).toBe("orders");
    expect(domainOf("order:validate")).toBe("order");
    expect(domainOf("__queuert/cleanup")).toBe("__queuert");
    expect(domainOf("greet")).toBe("");
  });
});

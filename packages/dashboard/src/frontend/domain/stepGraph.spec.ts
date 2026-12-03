import { describe, expect, it } from "vitest";

import { ordersRegistry } from "./fixtures.spec-helper.ts";
import { type JobTypeShape, buildRegistryGraph, shapeOf } from "./registryGraph.ts";
import { layoutStepGraph, linkedTo, placeWaitLabels } from "./stepGraph.ts";

const descriptions = new Map(
  ordersRegistry.jobTypes.map((description) => [description.typeName, shapeOf(description)]),
);
const graph = buildRegistryGraph({
  registry: ordersRegistry,
  storedChainTypeNames: [],
  storedJobTypeNames: [],
});
const usedBy = new Map([...graph.jobTypes].map(([name, node]) => [name, node.usedBy]));
const layoutOf = (chainType: string) =>
  layoutStepGraph({
    entry: chainType,
    jobTypes: graph.chainTypes.get(chainType)!.jobTypes,
    descriptions,
    usedBy,
  });

const placement = (layout: ReturnType<typeof layoutStepGraph>) =>
  Object.fromEntries(layout.nodes.map((node) => [node.name, [node.column, node.row, node.band]]));

const step = (typeName: string, shape: Partial<JobTypeShape> = {}): [string, JobTypeShape] => [
  typeName,
  {
    typeName,
    entry: false,
    input: {},
    output: null,
    continueWith: [],
    continuesByInput: false,
    blockers: [],
    ...shape,
  },
];

describe("layoutStepGraph", () => {
  it("runs the main path along row 0 and puts skippable detours, then branches, in rows below", () => {
    const layout = layoutOf("orders.process");

    expect(placement(layout)).toEqual({
      "orders.process": [0, 0, "main"],
      "orders.process.score-risk": [1, 0, "main"],
      "orders.process.manual-review": [2, 1, "detour"],
      "orders.process.prepare-shipment": [3, 0, "main"],
      "orders.process.cancel": [3, 2, "branch"],
      "orders.process.gift-wrap": [4, 1, "detour"],
      "orders.process.ship": [5, 0, "main"],
      "notifications.send-email": [4, 2, "branch"],
      "orders.process.await-delivery": [6, 0, "main"],
      "orders.process.notify-delivered": [7, 0, "main"],
    });
    expect(layout).toMatchObject({ columns: 8, width: 8, rows: 3 });
  });

  it("marks the entry, the steps that complete the chain and the steps that repeat", () => {
    const nodes = new Map(layoutOf("orders.process").nodes.map((node) => [node.name, node]));

    expect(nodes.get("orders.process")?.entry).toBe(true);
    expect([...nodes.values()].filter((node) => node.completes).map((node) => node.name)).toEqual([
      "notifications.send-email",
      "orders.process.notify-delivered",
    ]);
    expect([...nodes.values()].filter((node) => node.selfLoop).map((node) => node.name)).toEqual([
      "orders.process.await-delivery",
    ]);
  });

  it("names the other chain types a shared step belongs to", () => {
    const nodes = new Map(layoutOf("orders.process").nodes.map((node) => [node.name, node]));

    expect(nodes.get("notifications.send-email")?.sharedWith).toEqual(["reports.nightly"]);
    expect(nodes.get("orders.process.ship")?.sharedWith).toEqual([]);
  });

  it("turns a loop back to an earlier step into a back edge", () => {
    const layout = layoutOf("payments.capture");

    expect(layout.edges).toContainEqual({
      from: "payments.capture.confirm-3ds",
      to: "payments.capture.authorize",
      kind: "back",
    });
    expect(placement(layout)).toEqual({
      "payments.capture": [0, 0, "main"],
      "payments.capture.authorize": [1, 0, "main"],
      "payments.capture.confirm-3ds": [2, 1, "branch"],
      "payments.capture.settle": [2, 0, "main"],
    });
  });

  it("follows the longest route when no step completes the chain", () => {
    const layout = layoutStepGraph({
      entry: "a",
      jobTypes: ["a", "b", "c"],
      descriptions: new Map([
        step("a", { entry: true, continueWith: ["b"] }),
        step("b", { continueWith: ["c"] }),
        step("c"),
      ]),
    });

    expect(layout.nodes.map((node) => node.row)).toEqual([0, 0, 0]);
  });

  it("centres a step's blockers in a lane above it, joined by wait edges, labelled by position shape", () => {
    const layout = layoutOf("orders.process");

    expect(layout.blockers).toEqual([
      {
        key: "orders.process.prepare-shipment#0:payments.capture",
        step: "orders.process.prepare-shipment",
        row: 0,
        x: 2.5,
        kind: "chain",
        chainType: "payments.capture",
      },
      {
        key: "orders.process.prepare-shipment#1:inventory.reserve",
        step: "orders.process.prepare-shipment",
        row: 0,
        x: 3.5,
        kind: "chain",
        chainType: "inventory.reserve",
      },
    ]);
    expect(layout.edges.filter((edge) => edge.kind === "wait")).toEqual([
      {
        from: "orders.process.prepare-shipment#0:payments.capture",
        to: "orders.process.prepare-shipment",
        kind: "wait",
      },
      {
        from: "orders.process.prepare-shipment#1:inventory.reserve",
        to: "orders.process.prepare-shipment",
        kind: "wait",
      },
    ]);
    expect(layout.waitLabels.get("orders.process.prepare-shipment")).toBe("waits for both");
  });

  it("labels rest positions as any number and shows input-shape references as their own card", () => {
    expect(layoutOf("reports.nightly").waitLabels.get("reports.nightly.build")).toBe(
      "waits for any number",
    );
    const webhooks = layoutOf("webhooks.route");
    expect(webhooks.waitLabels.get("webhooks.route")).toBe("waits for any number");
    expect(webhooks.blockers).toEqual([
      {
        key: "webhooks.route#0:input",
        step: "webhooks.route",
        row: 0,
        x: 0,
        kind: "input",
        inputs: [true],
      },
    ]);
  });

  it("labels single, union and wide position sets", () => {
    const labelFor = (blockers: JobTypeShape["blockers"]) =>
      layoutStepGraph({
        entry: "a",
        jobTypes: ["a"],
        descriptions: new Map([step("a", { entry: true, blockers })]),
      }).waitLabels.get("a");

    expect(labelFor([{ chainTypeNames: ["x"], inputs: [], rest: false }])).toBe("waits for it");
    expect(labelFor([{ chainTypeNames: ["x", "y"], inputs: [], rest: false }])).toBe(
      "waits for one of these",
    );
    expect(
      labelFor(
        ["x", "y", "z"].map((name) => ({ chainTypeNames: [name], inputs: [], rest: false })),
      ),
    ).toBe("waits for all 3");
    expect(
      labelFor([
        { chainTypeNames: ["x"], inputs: [], rest: false },
        { chainTypeNames: ["y"], inputs: [], rest: true },
      ]),
    ).toBe("waits for 1 + any number");
  });

  it("folds a long blocker list into a more card until the step is expanded", () => {
    const blockers = [
      { chainTypeNames: ["c1", "c2", "c3", "c4", "c5", "c6"], inputs: [], rest: true },
    ];
    const input = {
      entry: "a",
      jobTypes: ["a", "b"],
      descriptions: new Map([
        step("a", { entry: true, continueWith: ["b"] }),
        step("b", { blockers }),
      ]),
    };

    expect(layoutStepGraph(input).blockers.map((card) => [card.kind, card.x])).toEqual([
      ["chain", 0],
      ["chain", 1],
      ["chain", 2],
      ["more", 3],
    ]);
    expect(layoutStepGraph(input).blockers[3]).toMatchObject({ chainTypes: ["c4", "c5", "c6"] });
    expect(layoutStepGraph({ ...input, expanded: new Set(["b"]) }).blockers).toHaveLength(6);
    expect(layoutStepGraph({ ...input, expanded: new Set(["b"]) }).width).toBe(6);
  });

  it("keeps blocker cards of neighbouring steps in one lane from overlapping", () => {
    const blockers = [
      { chainTypeNames: ["x"], inputs: [], rest: false },
      { chainTypeNames: ["y"], inputs: [], rest: false },
    ];
    const layout = layoutStepGraph({
      entry: "a",
      jobTypes: ["a", "b"],
      descriptions: new Map([
        step("a", { entry: true, continueWith: ["b"], blockers }),
        step("b", { output: {}, blockers }),
      ]),
    });

    expect(layout.blockers.map((card) => [card.step, card.x])).toEqual([
      ["a", 0],
      ["a", 1],
      ["b", 2],
      ["b", 3],
    ]);
  });

  it("never places two steps in the same cell", () => {
    for (const chainType of graph.chainTypes.keys()) {
      const cells = layoutOf(chainType).nodes.map((node) => `${node.column}:${node.row}`);
      expect(new Set(cells).size).toBe(cells.length);
    }
  });
});

describe("linkedTo", () => {
  it("collects a step with its neighbours and the chain types it waits on", () => {
    const layout = layoutOf("orders.process");

    expect([...linkedTo(layout, "orders.process.prepare-shipment")].sort()).toEqual([
      "orders.process.gift-wrap",
      "orders.process.manual-review",
      "orders.process.prepare-shipment",
      "orders.process.prepare-shipment#0:payments.capture",
      "orders.process.prepare-shipment#1:inventory.reserve",
      "orders.process.score-risk",
      "orders.process.ship",
    ]);
    expect([...linkedTo(layout, "orders.process.prepare-shipment#0:payments.capture")]).toEqual([
      "orders.process.prepare-shipment#0:payments.capture",
      "orders.process.prepare-shipment",
    ]);
  });
});

describe("placeWaitLabels", () => {
  it("keeps labels that fit in place and lifts one that would overlap its neighbour", () => {
    const placed = placeWaitLabels([
      { key: "await-sunday", left: 1000, top: 300, width: 120 },
      { key: "await-nodes", left: 1060, top: 300, width: 120 },
      { key: "await-review", left: 1400, top: 300, width: 80 },
      { key: "await-copy", left: 1000, top: 600, width: 120 },
    ]);

    expect(Object.fromEntries(placed)).toEqual({
      "await-sunday": { left: 1000, top: 300 },
      "await-nodes": { left: 1060, top: 284 },
      "await-review": { left: 1400, top: 300 },
      "await-copy": { left: 1000, top: 600 },
    });
  });

  it("moves a label right of its neighbours when both levels are taken", () => {
    const placed = placeWaitLabels([
      { key: "first", left: 0, top: 100, width: 120 },
      { key: "second", left: 20, top: 100, width: 120 },
      { key: "third", left: 40, top: 100, width: 120 },
    ]);

    expect(placed.get("third")).toEqual({ left: 126, top: 100 });
  });
});

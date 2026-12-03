import { describe, expect, it } from "vitest";

import {
  FIT_VIEW,
  MAX_ZOOM,
  breadcrumbAt,
  chipRect,
  clampView,
  dependencyArc,
  fitLabel,
  interpolateView,
  layerSteps,
  panBy,
  placeSteps,
  projectRect,
  relatedTo,
  stepEdgePath,
  tileDetail,
  viewFromParams,
  viewToParams,
  visibleRect,
  zoomAt,
} from "./mapView.ts";
import { WORLD, layoutRegistryMap } from "./treemap.ts";

const size = { width: 1200, height: 600 };

describe("relatedTo", () => {
  const dependencies = [
    { from: "payments.capture", to: "orders.ship" },
    { from: "orders.process", to: "notifications.send" },
    { from: "users.verify", to: "payments.refund" },
  ];

  it("keeps a chain type with the chain types it waits on and unblocks", () => {
    expect(relatedTo(dependencies, new Set(["orders.ship"]))).toEqual(
      new Set(["orders.ship", "payments.capture"]),
    );
  });

  it("keeps every chain type of a domain with the chain types any of them depends on", () => {
    expect(relatedTo(dependencies, new Set(["orders.process", "orders.ship"]))).toEqual(
      new Set(["orders.process", "orders.ship", "payments.capture", "notifications.send"]),
    );
  });
});

describe("clampView", () => {
  it("keeps the zoom between fit and the maximum and the view inside the world", () => {
    expect(clampView({ zoom: 0.5, x: 0, y: 0 })).toEqual(FIT_VIEW);
    expect(clampView({ zoom: 500, x: 600, y: 450 }).zoom).toBe(MAX_ZOOM);
    expect(clampView({ zoom: 2, x: -100, y: 5000 })).toEqual({
      zoom: 2,
      x: WORLD.width / 4,
      y: WORLD.height - WORLD.height / 4,
    });
  });
});

describe("projectRect", () => {
  it("maps the whole world onto the viewport at fit and magnifies around the view centre", () => {
    expect(projectRect(FIT_VIEW, size, { x: 0, y: 0, ...WORLD })).toEqual({ x: 0, y: 0, ...size });
    const projected = projectRect({ zoom: 2, x: 600, y: 360 }, size, {
      x: 600,
      y: 360,
      width: 10,
      height: 10,
    });

    expect(projected.x).toBeCloseTo(600);
    expect(projected.y).toBeCloseTo(300);
    expect(projected.width).toBeCloseTo(20);
    expect(projected.height).toBeCloseTo(50 / 3);
  });
});

describe("zoomAt", () => {
  it("keeps the world point under the anchor in place", () => {
    const view = { zoom: 2, x: 500, y: 400 };
    const anchor = { x: 0.25, y: 0.75 };
    const before = visibleRect(view);
    const after = visibleRect(zoomAt(view, 1.5, anchor));

    expect(after.x + anchor.x * after.width).toBeCloseTo(before.x + anchor.x * before.width);
    expect(after.y + anchor.y * after.height).toBeCloseTo(before.y + anchor.y * before.height);
    expect(after.width).toBeCloseTo(before.width / 1.5);
  });

  it("does not zoom out past fit", () => {
    expect(zoomAt({ zoom: 1.2, x: 600, y: 450 }, 0.1, { x: 0, y: 0 })).toEqual(FIT_VIEW);
  });
});

describe("panBy", () => {
  it("moves the view against the drag by the visible share of the world", () => {
    expect(panBy({ zoom: 4, x: 600, y: 450 }, { x: 0.5, y: -0.25 })).toEqual({
      zoom: 4,
      x: 600 - WORLD.width / 8,
      y: 450 + WORLD.height / 16,
    });
  });

  it("does not pan at fit", () => {
    expect(panBy(FIT_VIEW, { x: 0.5, y: 0.5 })).toEqual(FIT_VIEW);
  });
});

describe("interpolateView", () => {
  it("starts at the origin, ends at the target and zooms on a log scale", () => {
    const from = FIT_VIEW;
    const to = { zoom: 16, x: 300, y: 200 };

    expect(interpolateView(from, to, 0)).toEqual(from);
    expect(interpolateView(from, to, 1)).toEqual(to);
    expect(interpolateView(from, to, 1 - 0.5 ** (1 / 3)).zoom).toBeCloseTo(4);
  });
});

describe("view search params", () => {
  it("round-trips a zoomed view and leaves the fit view out of the URL", () => {
    const view = { zoom: 3.25, x: 412, y: 377 };

    expect(viewFromParams(viewToParams(view))).toEqual(view);
    expect(viewToParams(FIT_VIEW)).toEqual({ zoom: undefined, x: undefined, y: undefined });
    expect(viewFromParams({})).toEqual(FIT_VIEW);
    expect(viewFromParams({ zoom: "abc", x: "1", y: "1" })).toEqual(FIT_VIEW);
    expect(viewFromParams({ zoom: "999", x: "-5", y: "0" })).toEqual(
      clampView({ zoom: MAX_ZOOM, x: 0, y: 0 }),
    );
  });
});

describe("breadcrumbAt", () => {
  const layout = layoutRegistryMap([
    { name: "orders.process", domain: "orders", weight: 9 },
    { name: "orders.refund", domain: "orders", weight: 3 },
    { name: "payments.capture", domain: "payments", weight: 4 },
  ]);
  const process = layout.tiles.get("orders.process")!;
  const centre = { x: process.x + process.width / 2, y: process.y + process.height / 2 };

  it("names the domain and then the chain type under the view centre as the zoom grows", () => {
    expect(breadcrumbAt({ zoom: 1, ...centre }, layout)).toEqual({
      domain: undefined,
      chainType: undefined,
    });
    expect(breadcrumbAt({ zoom: 2, ...centre }, layout)).toEqual({
      domain: "orders",
      chainType: undefined,
    });
    expect(breadcrumbAt({ zoom: 5, ...centre }, layout)).toEqual({
      domain: "orders",
      chainType: "orders.process",
    });
  });
});

describe("tileDetail", () => {
  it("shows the name, then the running count and health, as the tile grows on screen", () => {
    expect(tileDetail({ x: 0, y: 0, width: 30, height: 30 })).toEqual({ name: false, meta: false });
    expect(tileDetail({ x: 0, y: 0, width: 60, height: 20 })).toEqual({ name: true, meta: false });
    expect(tileDetail({ x: 0, y: 0, width: 80, height: 40 })).toEqual({ name: true, meta: true });
  });
});

describe("fitLabel", () => {
  it("keeps a label that fits and truncates one that does not", () => {
    expect(fitLabel("orders", 100, 7)).toBe("orders");
    expect(fitLabel("orders.process", 49, 7)).toBe("orders…");
    expect(fitLabel("orders", 7, 7)).toBe("");
  });
});

describe("layerSteps", () => {
  it("layers continuations left to right and marks loops back and self-loops", () => {
    const layers = layerSteps([
      { name: "capture", next: ["authorize"] },
      { name: "authorize", next: ["confirm-3ds", "settle"] },
      { name: "confirm-3ds", next: ["authorize"] },
      { name: "settle", next: ["settle"] },
    ]);

    expect(layers.columns).toEqual([["capture"], ["authorize"], ["confirm-3ds", "settle"]]);
    expect(layers.edges).toEqual([
      { from: "capture", to: "authorize", kind: "forward" },
      { from: "authorize", to: "confirm-3ds", kind: "forward" },
      { from: "authorize", to: "settle", kind: "forward" },
      { from: "confirm-3ds", to: "authorize", kind: "back" },
      { from: "settle", to: "settle", kind: "self" },
    ]);
  });

  it("puts a step after the longest path into it", () => {
    expect(
      layerSteps([
        { name: "process", next: ["review", "ship"] },
        { name: "review", next: ["ship"] },
        { name: "ship", next: [] },
      ]).columns,
    ).toEqual([["process"], ["review"], ["ship"]]);
  });

  it("ignores continuations to steps outside the chain type", () => {
    expect(layerSteps([{ name: "route", next: ["elsewhere"] }])).toEqual({
      columns: [["route"]],
      edges: [],
    });
  });
});

describe("placeSteps", () => {
  const columns = [["process"], ["review", "cancel"], ["ship"]];

  it("draws nothing while the tile is too small for the steps", () => {
    expect(placeSteps(columns, { x: 0, y: 0, width: 80, height: 60 })).toBeUndefined();
  });

  it("places every step inside the tile, columns left to right, with labels once they fit", () => {
    const tile = { x: 100, y: 50, width: 600, height: 240 };
    const placed = placeSteps(columns, tile)!;

    expect(placed.labels).toBe(true);
    for (const node of placed.nodes.values()) {
      expect(node.x).toBeGreaterThanOrEqual(tile.x);
      expect(node.y).toBeGreaterThanOrEqual(tile.y);
      expect(node.x + node.width).toBeLessThanOrEqual(tile.x + tile.width);
      expect(node.y + node.height).toBeLessThanOrEqual(tile.y + tile.height);
    }
    expect(placed.nodes.get("process")!.x).toBeLessThan(placed.nodes.get("review")!.x);
    expect(placed.nodes.get("review")!.x).toBe(placed.nodes.get("cancel")!.x);
    expect(placed.nodes.get("review")!.y).toBeLessThan(placed.nodes.get("cancel")!.y);
  });

  it("draws nodes without labels in between", () => {
    expect(placeSteps(columns, { x: 0, y: 0, width: 140, height: 90 })?.labels).toBe(false);
  });

  it("widens nodes to fit their input and output types when the tile has room", () => {
    const tile = { x: 0, y: 0, width: 1600, height: 300 };

    expect(placeSteps(columns, tile)!.nodes.get("process")!.width).toBe(220);
    expect(placeSteps(columns, tile, 380)!.nodes.get("process")!.width).toBe(380);
    expect(
      placeSteps(columns, { x: 0, y: 0, width: 900, height: 120 }, 380)!.nodes.get("process")!
        .width,
    ).toBeLessThan(380);
  });

  it("wraps a long strip into bands when the tile is too narrow for one row, keeping each band in order", () => {
    const strip = Array.from({ length: 10 }, (_, index) => [`step-${index}`]);
    const tile = { x: 0, y: 0, width: 760, height: 760 };
    const placed = placeSteps(strip, tile)!;
    const nodes = strip.map(([name]) => placed.nodes.get(name)!);
    const bands = [...new Set(nodes.map((node) => node.y))];

    expect(bands.length).toBeGreaterThan(1);
    expect(placed.types).toBe(true);
    expect(nodes[1].x).toBeGreaterThan(nodes[0].x);
    for (const node of nodes) {
      expect(node.x + node.width).toBeLessThanOrEqual(tile.width);
      expect(node.y + node.height).toBeLessThanOrEqual(tile.height);
    }
    const wide = placeSteps(strip, { x: 0, y: 0, width: 2400, height: 120 })!;
    expect(wide.nodes.get("step-9")!.y).toBe(wide.nodes.get("step-0")!.y);
  });
});

describe("stepEdgePath", () => {
  const from = { x: 0, y: 20, width: 40, height: 10 };
  const to = { x: 60, y: 40, width: 40, height: 10 };

  it("joins a continuation from the right edge to the left edge of the next step", () => {
    expect(stepEdgePath("forward", from, to)).toBe("M40,25 C50,25 50,45 59,45");
  });

  it("loops a continuation back under the steps and a self-continuation over the step", () => {
    expect(stepEdgePath("back", to, from)).toBe("M80,50 C80,64 20,44 20,30");
    expect(stepEdgePath("self", from, from)).toBe("M24,20 c0,-9 12,-9 12,0");
  });

  it("drops a continuation that wraps to the next band from the bottom of the step to the top of the next", () => {
    expect(stepEdgePath("forward", to, { x: 0, y: 80, width: 40, height: 10 })).toBe(
      "M80,50 C80,68 20,62 20,79",
    );
  });
});

describe("dependencyArc", () => {
  const blocker = { x: 10, y: 10, width: 100, height: 60 };
  const waiting = { x: 400, y: 200, width: 200, height: 120 };

  it("leaves the blocker tile's top edge above its name and lands on the waiting tile's top edge", () => {
    const arc = dependencyArc(blocker, { tile: waiting, node: undefined }, size)!;

    expect(arc.source).toEqual({ x: 22, y: 10, inView: true });
    expect(arc.target).toEqual({ x: 500, y: 200, inView: true, side: "top" });
    expect(arc.path.startsWith("M22,10 C22,")).toBe(true);
    expect(arc.path.endsWith("500,199")).toBe(true);
  });

  it("enters a waiting step from the side facing the blocker", () => {
    const step = { x: 420, y: 260, width: 40, height: 12 };

    expect(dependencyArc(blocker, { tile: waiting, node: step }, size)!.target).toMatchObject({
      x: 420,
      y: 266,
      side: "left",
    });
    expect(
      dependencyArc({ x: 700, y: 10, width: 100, height: 60 }, { tile: waiting, node: step }, size)!
        .target,
    ).toMatchObject({ x: 460, y: 266, side: "right" });
  });

  it("enters a waiting step from below when the blocker sits below it", () => {
    const step = { x: 420, y: 260, width: 40, height: 12 };
    const arc = dependencyArc(
      { x: 380, y: 400, width: 100, height: 60 },
      { tile: waiting, node: step },
      size,
    )!;

    expect(arc.target).toMatchObject({ x: 440, y: 272, side: "bottom" });
    expect(arc.path.endsWith("440,273")).toBe(true);
  });

  it("leaves the blocker's side facing the waiting tile when asked to", () => {
    const arc = dependencyArc(blocker, { tile: waiting, node: undefined }, size, "side")!;

    expect(arc.source).toEqual({ x: 110, y: 34, inView: true });
    expect(arc.path.startsWith("M110,34 C")).toBe(true);
    expect(
      dependencyArc(
        { x: 700, y: 10, width: 100, height: 60 },
        { tile: waiting, node: undefined },
        size,
        "side",
      )!.source.x,
    ).toBe(700);
  });

  it("marks the end that is off-screen and skips an arc with both ends off-screen", () => {
    const offscreen = { x: 2000, y: 100, width: 50, height: 50 };

    expect(dependencyArc(offscreen, { tile: waiting, node: undefined }, size)?.source.inView).toBe(
      false,
    );
    expect(
      dependencyArc(offscreen, { tile: { ...offscreen, y: -500 }, node: undefined }, size),
    ).toBeUndefined();
  });
});

describe("chipRect", () => {
  it("centres the chip on its anchor and keeps it inside the viewport", () => {
    const label = "← payments.capture";
    const width = label.length * 6.4 + 12;

    expect(chipRect({ x: 600, y: 300 }, label, size)).toEqual({
      x: 600 - width / 2,
      y: 291,
      width,
      height: 18,
    });
    expect(chipRect({ x: 1199, y: -40 }, label, size)).toEqual({
      x: size.width - width - 4,
      y: 4,
      width,
      height: 18,
    });
  });
});

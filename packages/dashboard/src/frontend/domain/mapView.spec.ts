import { describe, expect, it } from "vitest";

import {
  FIT_VIEW,
  MAX_ZOOM,
  breadcrumbAt,
  clampView,
  fitLabel,
  interpolateView,
  layerSteps,
  panBy,
  projectRect,
  relatedTo,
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
      { from: "capture", to: "authorize" },
      { from: "authorize", to: "confirm-3ds" },
      { from: "authorize", to: "settle" },
      { from: "confirm-3ds", to: "authorize" },
      { from: "settle", to: "settle" },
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

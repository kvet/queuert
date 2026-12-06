import { describe, expect, it } from "vitest";

import {
  type PlacedSteps,
  TILE_HEADER,
  arrowHead,
  chipRect,
  dependencyRoute,
  fitMiddle,
  placeSteps,
  stepBlockSize,
  stepBox,
  stepEdgeRoute,
} from "./mapSteps.ts";
import type { Rect } from "./treemap.ts";

const size = { width: 1200, height: 600 };
const compact = { width: 100, height: 18 };

const inside = (inner: Rect, outer: Rect) =>
  inner.x >= outer.x - 1e-6 &&
  inner.y >= outer.y - 1e-6 &&
  inner.x + inner.width <= outer.x + outer.width + 1e-6 &&
  inner.y + inner.height <= outer.y + outer.height + 1e-6;

const endOf = (path: string) => {
  const numbers = path.match(/-?\d+(\.\d+)?(e-?\d+)?/g)!.map(Number);
  return { x: numbers.at(-2)!, y: numbers.at(-1)! };
};

describe("fitMiddle", () => {
  it("keeps a name that fits and cuts a long one in the middle, keeping both ends", () => {
    expect(fitMiddle("billing.charge", 200, 6)).toBe("billing.charge");
    const cut = fitMiddle(
      "billing.reconcile-quarterly-ledger-entries-against-settlement-reports",
      120,
      6,
    );
    expect(cut).toHaveLength(20);
    expect(cut.startsWith("billing.re")).toBe(true);
    expect(cut.endsWith("reports")).toBe(true);
    expect(cut).toContain("…");
  });

  it("draws nothing once there is room for one character or less", () => {
    expect(fitMiddle("billing.charge", 6, 6)).toBe("");
  });
});

describe("stepBox", () => {
  const steps = [
    { label: "authorize", input: "in  { orderId: string }", output: "out continues", loops: false },
  ];

  it("sizes compact boxes to their longest label within bounds", () => {
    expect(stepBox([{ ...steps[0], label: "pack" }], false)).toEqual({ width: 56, height: 18 });
    expect(stepBox(steps, false).width).toBeCloseTo(9 * 6.1 + 12);
    expect(stepBox([{ ...steps[0], label: "x".repeat(100) }], false)).toEqual({
      width: 168,
      height: 18,
    });
  });

  it("makes room for input and output lines when types are shown", () => {
    const box = stepBox(steps, true);
    expect(box.height).toBe(42);
    expect(box.width).toBeGreaterThanOrEqual(120);
  });

  it("reserves room for the loop mark", () => {
    expect(stepBox([{ ...steps[0], label: "x".repeat(10), loops: true }], false).width).toBeCloseTo(
      10 * 6.1 + 12 + 12,
    );
  });
});

describe("placeSteps", () => {
  const columns = [["validate"], ["review", "cancel"], ["ship"]];
  const tile = { x: 100, y: 50, width: 600, height: 200 };

  it("places steps from the top left under the header, columns left to right, at full size", () => {
    const placed = placeSteps(columns, tile, compact, TILE_HEADER.meta)!;
    const validate = placed.nodes.get("validate")!;
    const review = placed.nodes.get("review")!;
    const cancel = placed.nodes.get("cancel")!;
    const ship = placed.nodes.get("ship")!;

    expect(placed.scale).toBe(1);
    expect(validate.rect.width).toBe(100);
    expect(validate.rect.y).toBeLessThan(tile.y + 70);
    expect(validate.rect.x).toBeLessThan(tile.x + 30);
    expect(review.rect.x).toBeGreaterThan(validate.rect.x + validate.rect.width);
    expect(review.rect.y).toBe(validate.rect.y);
    expect(cancel.rect.y).toBeGreaterThan(review.rect.y + review.rect.height);
    expect(ship.rect.x).toBeGreaterThan(review.rect.x + review.rect.width);
    for (const node of placed.nodes.values()) expect(inside(node.rect, tile)).toBe(true);
  });

  it("wraps into bands while the height allows, keeping boxes at full width", () => {
    const wrapped = placeSteps(columns, { ...tile, width: 300 }, compact, TILE_HEADER.meta)!;
    expect(wrapped.scale).toBe(1);
    expect(wrapped.nodes.get("ship")!.band).toBe(1);
    expect(wrapped.nodes.get("validate")!.rect.width).toBe(100);
    for (const node of wrapped.nodes.values()) {
      expect(inside(node.rect, { ...tile, width: 300 })).toBe(true);
    }
  });

  it("narrows boxes when one band is all the height allows, before scaling them", () => {
    const flat = [["a"], ["b"], ["c"]];
    const short = { x: 0, y: 0, width: 280, height: 80 };
    const placed = placeSteps(flat, short, compact, TILE_HEADER.meta)!;
    expect(placed.scale).toBe(1);
    expect(new Set([...placed.nodes.values()].map((node) => node.band)).size).toBe(1);
    expect(placed.nodes.get("a")!.rect.width).toBeLessThan(100);
    for (const node of placed.nodes.values()) expect(inside(node.rect, short)).toBe(true);
  });

  it("draws nothing while the tile is too small for the steps", () => {
    expect(
      placeSteps(columns, { x: 0, y: 0, width: 60, height: 50 }, compact, TILE_HEADER.meta),
    ).toBeUndefined();
  });

  it("measures a block the same way it places it", () => {
    const block = stepBlockSize(columns, compact, 1000);
    const placed = placeSteps(
      columns,
      { x: 0, y: 0, width: block.width + 16, height: block.height + TILE_HEADER.meta + 4 },
      compact,
      TILE_HEADER.meta,
    )!;
    expect(placed.scale).toBe(1);
    expect(placed.nodes.get("validate")!.rect.width).toBe(compact.width);
  });
});

describe("stepEdgeRoute", () => {
  const routeIn = (columns: string[][], width: number, from: string, to: string) => {
    const placed = placeSteps(
      columns,
      { x: 0, y: 0, width, height: 400 },
      compact,
      TILE_HEADER.meta,
    )!;
    return { placed, route: stepEdgeRoute(placed, from, to)! };
  };
  const crossesStep = (placed: PlacedSteps, path: string, from: string, to: string) => {
    const points = [...path.matchAll(/(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/g)].map((match) => ({
      x: Number(match[1]),
      y: Number(match[2]),
    }));
    return [...placed.nodes].some(
      ([name, node]) =>
        name !== from &&
        name !== to &&
        points.some(
          (point) =>
            point.x > node.rect.x &&
            point.x < node.rect.x + node.rect.width &&
            point.y > node.rect.y &&
            point.y < node.rect.y + node.rect.height,
        ),
    );
  };

  it("joins neighbouring columns from the right edge to the left edge, pointing right", () => {
    const { placed, route } = routeIn([["a"], ["b"]], 600, "a", "b");
    const b = placed.nodes.get("b")!.rect;
    expect(route.tip).toEqual({ x: b.x, y: b.y + b.height / 2 });
    expect(endOf(route.path)).toEqual(route.tip);
    expect(route.angle).toBe(0);
  });

  it("routes a skipped column through the channel above the band, around the step between", () => {
    const { placed, route } = routeIn([["a"], ["b"], ["c"]], 600, "a", "c");
    expect(crossesStep(placed, route.path, "a", "c")).toBe(false);
    expect(endOf(route.path)).toEqual(route.tip);
  });

  it("routes a loop back through the channel below the band", () => {
    const { placed, route } = routeIn([["a"], ["b"], ["c"]], 600, "c", "a");
    const a = placed.nodes.get("a")!.rect;
    expect(crossesStep(placed, route.path, "c", "a")).toBe(false);
    expect(route.tip).toEqual({ x: a.x, y: a.y + a.height / 2 });
  });

  it("drops straight down to the next band when a column wraps under itself", () => {
    const { placed, route } = routeIn([["a"], ["b"]], 140, "a", "b");
    const b = placed.nodes.get("b")!.rect;
    expect(placed.nodes.get("b")!.band).toBe(1);
    expect(route.tip).toEqual({ x: b.x + b.width / 2, y: b.y });
    expect(route.angle).toBeCloseTo(Math.PI / 2);
  });

  it("draws nothing for a step that continues with itself", () => {
    const placed = placeSteps([["a"]], { x: 0, y: 0, width: 300, height: 200 }, compact, 22)!;
    expect(stepEdgeRoute(placed, "a", "a")).toBeUndefined();
  });
});

describe("arrowHead", () => {
  it("puts the tip on the point and the base behind it along the angle", () => {
    const [tip, left, right] = arrowHead({ x: 10, y: 20 }, 0, 5)
      .split(" ")
      .map((pair) => pair.split(",").map(Number));
    expect(tip).toEqual([10, 20]);
    expect(left[0]).toBeCloseTo(5);
    expect(right[0]).toBeCloseTo(5);
    expect(left[1]).not.toBeCloseTo(right[1]);
  });
});

describe("dependencyRoute", () => {
  const source = { x: 100, y: 100, width: 200, height: 120 };
  const target = { x: 600, y: 100, width: 300, height: 120 };

  it("leaves the side of the blocker facing the waiting tile below its header", () => {
    const route = dependencyRoute(source, { tile: target, step: undefined }, size)!;
    expect(route.source).toEqual({ x: 300, y: 130, inView: true });
    expect(route.target).toMatchObject({ x: 600, y: 130 });
    expect(endOf(route.path)).toEqual(route.tip);
    expect(route.angle).toBeCloseTo(0);
  });

  it("enters a first-column step from its left side and a later step from the top", () => {
    const placed = placeSteps([["a"], ["b"]], target, compact, TILE_HEADER.meta)!;
    const first = dependencyRoute(source, { tile: target, step: placed.nodes.get("a") }, size)!;
    const a = placed.nodes.get("a")!.rect;
    expect(first.tip).toEqual({ x: a.x, y: a.y + a.height / 2 });

    const later = dependencyRoute(source, { tile: target, step: placed.nodes.get("b") }, size)!;
    const b = placed.nodes.get("b")!.rect;
    expect(later.tip).toEqual({ x: b.x + b.width / 2, y: b.y });
    expect(later.angle).toBeCloseTo(Math.PI / 2);
  });

  it("marks the end that is off-screen and skips an arc with both ends off-screen", () => {
    const off = { x: 1300, y: 100, width: 200, height: 120 };
    expect(dependencyRoute(source, { tile: off, step: undefined }, size)!.target.inView).toBe(
      false,
    );
    expect(dependencyRoute(off, { tile: { ...off, x: 1600 }, step: undefined }, size)).toBe(
      undefined,
    );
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

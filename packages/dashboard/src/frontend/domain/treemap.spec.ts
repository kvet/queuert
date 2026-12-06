import { describe, expect, it } from "vitest";

import { MIN_TILE, WORLD, layoutFocus, layoutRegistryMap, squarify } from "./treemap.ts";

const area = (rect: { width: number; height: number }) => rect.width * rect.height;

describe("squarify", () => {
  it("fills the rectangle with areas proportional to the weights, in the given order", () => {
    const rects = squarify(
      [
        { key: "a", weight: 6 },
        { key: "b", weight: 6 },
        { key: "c", weight: 4 },
        { key: "d", weight: 3 },
        { key: "e", weight: 2 },
        { key: "f", weight: 2 },
        { key: "g", weight: 1 },
      ],
      { x: 0, y: 0, width: 600, height: 400 },
    );

    expect([...rects.keys()]).toEqual(["a", "b", "c", "d", "e", "f", "g"]);
    expect(area(rects.get("a")!)).toBeCloseTo((600 * 400 * 6) / 24);
    expect(area(rects.get("g")!)).toBeCloseTo((600 * 400) / 24);
    expect([...rects.values()].reduce((sum, rect) => sum + area(rect), 0)).toBeCloseTo(600 * 400);
  });
});

describe("layoutRegistryMap", () => {
  const chainTypes = [
    { name: "orders.process", domain: "orders", weight: 9 },
    { name: "orders.refund", domain: "orders", weight: 3 },
    { name: "payments.capture", domain: "payments", weight: 4 },
    { name: "inventory.reserve", domain: "inventory", weight: 3 },
    { name: "reports.nightly", domain: "reports", weight: 2 },
  ];

  it("groups chain types into domains in name order and keeps every tile inside its domain", () => {
    const layout = layoutRegistryMap(chainTypes);

    expect(layout.domains.map((domain) => domain.name)).toEqual([
      "inventory",
      "orders",
      "payments",
      "reports",
    ]);
    for (const chainType of chainTypes) {
      const tile = layout.tiles.get(chainType.name)!;
      const domain = layout.domains.find((candidate) => candidate.name === chainType.domain)!;
      expect(tile.x).toBeGreaterThanOrEqual(domain.rect.x);
      expect(tile.y).toBeGreaterThanOrEqual(domain.rect.y + (domain.header?.height ?? 0));
      expect(tile.x + tile.width).toBeLessThanOrEqual(domain.rect.x + domain.rect.width + 1e-9);
      expect(tile.y + tile.height).toBeLessThanOrEqual(WORLD.height + 1e-9);
    }
  });

  it("gives the same layout for the same registry, whatever order the chain types come in", () => {
    expect(layoutRegistryMap([...chainTypes].reverse())).toEqual(layoutRegistryMap(chainTypes));
  });

  it("keeps the domain order when one chain type grows", () => {
    const grown = layoutRegistryMap(
      chainTypes.map((chainType) =>
        chainType.name === "payments.capture" ? { ...chainType, weight: 8 } : chainType,
      ),
    );

    expect(grown.domains.map((domain) => domain.name)).toEqual(
      layoutRegistryMap(chainTypes).domains.map((domain) => domain.name),
    );
  });

  it("gives a domain with one chain type no header, so its tile fills the domain", () => {
    const layout = layoutRegistryMap(chainTypes);
    const payments = layout.domains.find((domain) => domain.name === "payments")!;

    expect(payments.header).toBeUndefined();
    expect(layout.domains.find((domain) => domain.name === "orders")!.header).toBeDefined();
    expect(layout.tiles.get("payments.capture")!.y).toBeCloseTo(payments.rect.y + 1);
  });

  it("folds the lightest chain types of a domain into one tile once they would be smaller than a readable tile", () => {
    const crowded = [
      { name: "big.main", domain: "big", weight: 40 },
      { name: "small.only", domain: "small", weight: 1 },
      ...Array.from({ length: 300 }, (_, index) => ({
        name: `big.small-${String(index).padStart(3, "0")}`,
        domain: "big",
        weight: 1,
      })),
    ];
    const layout = layoutRegistryMap(crowded);
    const fold = layout.folds.find((candidate) => candidate.domain === "big")!;

    expect(layout.tiles.has("big.main")).toBe(true);
    expect(fold.names.length + layout.tiles.size).toBe(crowded.length);
    for (const name of fold.names) expect(layout.tiles.has(name)).toBe(false);
    for (const tile of [
      ...[...layout.tiles].filter(([name]) => name.startsWith("big.")).map(([, rect]) => rect),
      fold.rect,
    ]) {
      expect(tile.width).toBeGreaterThanOrEqual(MIN_TILE.width - 2);
      expect(tile.height).toBeGreaterThanOrEqual(MIN_TILE.height - 2);
    }
    expect(layoutRegistryMap(chainTypes).folds).toEqual([]);
  });

  it("never folds when only one domain is laid out, since the fold could only open that domain again", () => {
    const layout = layoutRegistryMap(
      Array.from({ length: 300 }, (_, index) => ({
        name: `big.small-${String(index).padStart(3, "0")}`,
        domain: "big",
        weight: 1,
      })),
    );

    expect(layout.folds).toEqual([]);
    expect(layout.tiles.size).toBe(300);
  });
});

describe("layoutFocus", () => {
  const compact = { width: 200, height: 40 };

  it("puts the chain types it waits on to the left, the focused one in the middle and those it unblocks to the right", () => {
    const layout = layoutFocus({
      name: "orders.process",
      waitsOn: ["payments.capture", "inventory.reserve"],
      unblocks: ["reports.nightly"],
      sizes: new Map([["orders.process", { width: 420, height: 160 }]]),
      compact,
    });
    const centre = layout.tiles.get("orders.process")!;
    const capture = layout.tiles.get("payments.capture")!;
    const reserve = layout.tiles.get("inventory.reserve")!;
    const nightly = layout.tiles.get("reports.nightly")!;

    expect(capture.x + capture.width).toBeLessThan(centre.x);
    expect(capture.x).toBe(reserve.x);
    expect(capture.y + capture.height).toBeLessThan(reserve.y);
    expect(nightly.x).toBeGreaterThan(centre.x + centre.width);
    expect(nightly.x + nightly.width).toBeLessThan(WORLD.width);
    expect(capture.x).toBeGreaterThan(0);
    expect(layout.captions.map((caption) => caption.label)).toEqual(["Waits on", "Unblocks"]);
  });

  it("sizes the focused chain type to its steps and centres the group", () => {
    const layout = layoutFocus({
      name: "orders.process",
      waitsOn: [],
      unblocks: [],
      sizes: new Map([["orders.process", { width: 420, height: 160 }]]),
      compact,
    });

    const tile = layout.tiles.get("orders.process")!;

    expect(tile.width).toBe(420);
    expect(tile.height).toBe(160);
    expect(tile.x + tile.width / 2).toBeCloseTo(WORLD.width / 2, 0);
    expect(tile.y + tile.height / 2).toBeCloseTo((WORLD.height + 20 - 4) / 2, 0);
    expect(layout.captions).toEqual([]);
  });

  it("puts each side's caption just above its first tile", () => {
    const layout = layoutFocus({
      name: "orders.process",
      waitsOn: ["payments.capture"],
      unblocks: [],
      sizes: new Map(),
      compact,
    });

    const capture = layout.tiles.get("payments.capture")!;

    expect(layout.captions).toEqual([{ label: "Waits on", x: capture.x, y: capture.y - 7 }]);
  });

  it("stacks many neighbours as headers in two columns and folds the rest into one tile", () => {
    const unblocks = Array.from({ length: 60 }, (_, index) => `consumers.c-${index}`);
    const layout = layoutFocus({
      name: "hub.source",
      waitsOn: [],
      unblocks,
      sizes: new Map(unblocks.map((name) => [name, { width: 260, height: 120 }])),
      compact,
    });

    const placed = unblocks.filter((name) => layout.tiles.has(name));
    const columns = new Set(placed.map((name) => layout.tiles.get(name)!.x));

    expect(columns.size).toBe(2);
    expect(placed.every((name) => layout.tiles.get(name)!.height === compact.height)).toBe(true);
    expect(layout.folds).toHaveLength(1);
    expect(layout.folds[0].names).toEqual(unblocks.slice(placed.length));
    expect(
      [...layout.tiles.values(), layout.folds[0].rect].every(
        (rect) => rect.y >= 0 && rect.y + rect.height <= WORLD.height,
      ),
    ).toBe(true);
  });
});

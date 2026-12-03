import { describe, expect, it } from "vitest";

import { WORLD, layoutRegistryMap, squarify } from "./treemap.ts";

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
      expect(tile.y).toBeGreaterThanOrEqual(domain.rect.y + domain.header.height);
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
});

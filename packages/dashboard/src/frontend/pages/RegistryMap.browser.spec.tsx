import { afterEach, describe, expect, it, vi } from "vitest";

import {
  type Mounted,
  centreOf,
  clickAt,
  geometryProblems,
  mapSvg,
  mountDashboard,
  settle,
  tileGroups,
} from "../browser.spec-helper.tsx";
import {
  type RegistrySpec,
  describedJobTypes,
  hubScenario,
  longNameScenario,
  longNames,
  manyChainTypesScenario,
  scaleScenario,
  shapesScenario,
  wideChainScenario,
} from "../stress.spec-helper.ts";

const scenarios: [string, RegistrySpec, string[]][] = [
  ["shapes", shapesScenario, ["payment:authorize", "import:start", "report:plan"]],
  ["long names", longNameScenario, [longNames.reconcile, longNames.returns, "billing.charge"]],
  ["a wide chain", wideChainScenario, ["pipeline.ingest"]],
  ["300 chain types", manyChainTypesScenario(300), ["domain-3.chain-type-3"]],
  ["a hub with many dependents", hubScenario, ["hub.source"]],
  ["250 chain types with 500 job types", scaleScenario(250, 500), ["area-2.flow-2"]],
];

const NAVIGATION = { timeout: 5000 };

let mounted: Mounted | undefined;

const mount = async (spec: RegistrySpec, path: string, width?: number) => {
  mounted = await mountDashboard({ jobTypes: describedJobTypes(spec), path, width });
  return mounted;
};

afterEach(() => {
  mounted?.unmount();
  mounted = undefined;
});

describe("chain map geometry", () => {
  for (const [label, spec, focused] of scenarios) {
    for (const types of [false, true]) {
      const query = types ? "?types=1" : "";
      it(`draws ${label}${types ? " with types" : ""} without overlaps, overflow or loose arrowheads`, async () => {
        const { host } = await mount(spec, `/${query}`);
        const svg = await mapSvg(host);
        await settle();
        expect(svg.querySelectorAll("g[data-tile]").length).toBeGreaterThan(0);
        expect(geometryProblems(svg)).toEqual([]);
      });

      for (const name of focused) {
        it(`focuses ${name} in ${label}${types ? " with types" : ""} without overlaps, overflow or loose arrowheads`, async () => {
          const { host } = await mount(
            spec,
            `/?sel=${encodeURIComponent(name)}${types ? "&types=1" : ""}`,
          );
          const svg = await mapSvg(host);
          await settle();
          expect(tileGroups(svg).has(name)).toBe(true);
          expect(
            tileGroups(svg).get(name)!.querySelectorAll("g[data-step]").length,
          ).toBeGreaterThan(spec[name].next?.length ? 1 : 0);
          expect(geometryProblems(svg)).toEqual([]);
        });
      }
    }
  }

  it("keeps every step of a focused chain type readable", async () => {
    const { host } = await mount(
      longNameScenario,
      `/?sel=${encodeURIComponent(longNames.reconcile)}`,
    );
    const svg = await mapSvg(host);
    await settle();
    const steps = [...tileGroups(svg).get(longNames.reconcile)!.querySelectorAll("g[data-step]")];
    expect(steps).toHaveLength(4);
    for (const step of steps) {
      expect(step.querySelector("text")?.textContent?.length ?? 0).toBeGreaterThan(8);
    }
  });

  it("draws an arrowhead into the waiting step for every dependency of the focused chain type", async () => {
    const { host } = await mount(
      longNameScenario,
      `/?sel=${encodeURIComponent(longNames.reconcile)}`,
    );
    const svg = await mapSvg(host);
    await settle();
    expect(svg.querySelectorAll('g[data-edge="dependency"] polygon')).toHaveLength(2);
  });

  for (const types of [false, true]) {
    it(`sizes the focus view to its tiles${types ? " with types" : ""}`, async () => {
      const { host } = await mount(
        longNameScenario,
        `/?sel=billing.charge${types ? "&types=1" : ""}`,
      );
      const svg = await mapSvg(host);
      await settle();
      const boxes = [...tileGroups(svg).values()].map((group) =>
        group.querySelector(":scope > rect")!.getBoundingClientRect(),
      );
      const top = Math.min(...boxes.map((box) => box.top));
      const bottom = Math.max(...boxes.map((box) => box.bottom));
      expect(svg.getBoundingClientRect().height - (bottom - top)).toBeLessThan(120);
    });
  }

  it("keeps the toolbar on one line with a 100-character chain type open", async () => {
    const { host } = await mount(
      longNameScenario,
      `/?sel=${encodeURIComponent(longNames.standalone)}`,
    );
    await mapSvg(host);
    const nav = host.querySelector('nav[aria-label="Map position"]')!;
    const zoomOut = host.querySelector('button[aria-label="Zoom out"]')!;
    expect(Math.abs(centreOf(nav).y - centreOf(zoomOut).y)).toBeLessThan(6);
  });
});

describe("chain map interaction", () => {
  const tileOf = (svg: SVGSVGElement, name: string) =>
    tileGroups(svg).get(name)!.querySelector(":scope > rect")!;
  const headerPoint = (svg: SVGSVGElement, name: string) => {
    const box = tileOf(svg, name).getBoundingClientRect();
    return { x: box.left + 20, y: box.top + box.height - 4 };
  };

  it("focuses a chain type on click and keeps it focused on a second, later click", async () => {
    const { host, location } = await mount(shapesScenario, "/");
    let svg = await mapSvg(host);
    clickAt(headerPoint(svg, "payment:authorize"));
    await vi.waitFor(() => {
      expect(location()).toContain("sel=payment%3Aauthorize");
    }, NAVIGATION);
    svg = await mapSvg(host);
    await new Promise((resolve) => setTimeout(resolve, 450));
    clickAt(headerPoint(svg, "payment:authorize"));
    await settle();
    expect(location()).toContain("sel=payment%3Aauthorize");
  });

  it("opens the chain type's page on a double click, even though the first click moves the tile", async () => {
    const { host, location } = await mount(shapesScenario, "/");
    const svg = await mapSvg(host);
    const point = headerPoint(svg, "payment:authorize");
    clickAt(point);
    await settle();
    clickAt(point);
    await vi.waitFor(() => {
      expect(location()).toBe("/chains?typeName=payment%3Aauthorize");
    }, NAVIGATION);
  });

  it("opens a job type's page from a step of the focused chain type", async () => {
    const { host, location } = await mount(shapesScenario, "/?sel=payment%3Aauthorize");
    const svg = await mapSvg(host);
    await settle();
    const step = svg.querySelector('g[data-step="payment:review"]')!;
    clickAt(centreOf(step.querySelector("rect")!));
    await vi.waitFor(() => {
      expect(location()).toBe("/jobs?typeName=payment%3Areview");
    }, NAVIGATION);
  });

  it("opens a chain type's page from its open link", async () => {
    const { host, location } = await mount(shapesScenario, "/");
    const svg = await mapSvg(host);
    const open = svg.querySelector('text[data-open="import:start"]')!;
    clickAt(centreOf(open));
    await vi.waitFor(() => {
      expect(location()).toBe("/chains?typeName=import%3Astart");
    }, NAVIGATION);
  });

  it("focuses a neighbour by clicking it in the focus view", async () => {
    const { host, location } = await mount(shapesScenario, "/?sel=payment%3Aauthorize");
    const svg = await mapSvg(host);
    await settle();
    clickAt(headerPoint(svg, "fulfillment:pack"));
    await vi.waitFor(() => {
      expect(location()).toContain("sel=fulfillment%3Apack");
    }, NAVIGATION);
  });

  it("goes back to all chain types on Escape", async () => {
    const { host, location } = await mount(shapesScenario, "/?sel=payment%3Aauthorize");
    const svg = await mapSvg(host);
    svg.querySelector<SVGGElement>("g[data-tile]")!.focus();
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    await vi.waitFor(() => {
      expect(location()).not.toContain("sel=");
    }, NAVIGATION);
  });

  it("lists chain types with links to their pages on a narrow screen", async () => {
    const { host } = await mount(longNameScenario, "/", 480);
    const link = await vi.waitFor(() => {
      const found = host.querySelector(`a[aria-label="Open ${longNames.returns}"]`);
      if (found === null) throw new Error("list not drawn yet");
      return found;
    });
    expect(link.getAttribute("href")).toBe(
      `/chains?typeName=${encodeURIComponent(longNames.returns)}`,
    );
  });
});

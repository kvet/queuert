import type { InProcessStateAdapter } from "queuert";
import { afterEach, describe, expect, it, vi } from "vitest";

import { type Mounted, mountDashboard } from "../browser.spec-helper.tsx";
import {
  chainOf,
  describedJobTypes,
  longNameScenario,
  longNames,
  scaleScenario,
  shapesScenario,
} from "../stress.spec-helper.ts";

let mounted: Mounted | undefined;

afterEach(() => {
  mounted?.unmount();
  mounted = undefined;
  vi.restoreAllMocks();
});

const waitForElement = async <T extends Element>(find: () => T | null): Promise<T> =>
  vi.waitFor(
    () => {
      const found = find();
      if (found === null) throw new Error("not drawn yet");
      return found;
    },
    { timeout: 5000 },
  );

describe("job type page", () => {
  it("links the chain type it belongs to and shows it on the map", async () => {
    mounted = await mountDashboard({
      jobTypes: describedJobTypes(shapesScenario),
      path: "/jobs?typeName=payment%3Areview",
    });
    const { host } = mounted;

    const title = await waitForElement(() =>
      host.querySelector<HTMLAnchorElement>('a[title="Open payment:authorize"]'),
    );
    expect(title.getAttribute("href")).toBe("/chains?typeName=payment%3Aauthorize");
    expect(
      [...host.querySelectorAll("a")].some(
        (link) => link.getAttribute("href") === "/?sel=payment%3Aauthorize",
      ),
    ).toBe(true);
  });

  it("does not grey out the rest of the chain around the job type it shows", async () => {
    mounted = await mountDashboard({
      jobTypes: describedJobTypes(shapesScenario),
      path: "/jobs?typeName=payment%3Areview",
    });
    const { host } = mounted;
    await waitForElement(() => host.querySelector('a[title="Open payment:authorize"]'));
    await waitForElement(() => host.querySelector('a[href="/jobs?typeName=payment%3Aauthorize"]'));

    expect(host.querySelectorAll(".opacity-45, .opacity-25")).toHaveLength(0);
  });
});

describe("chain type page", () => {
  it("shows a step's input and output on hover without moving the page", async () => {
    mounted = await mountDashboard({
      jobTypes: describedJobTypes(shapesScenario),
      path: "/chains?typeName=payment%3Aauthorize",
    });
    const { host } = mounted;
    const step = await waitForElement(() =>
      host.querySelector<HTMLAnchorElement>('a[href="/jobs?typeName=payment%3Areview"]'),
    );
    const panel = step.closest("section")!;
    const before = panel.getBoundingClientRect().height;

    step.dispatchEvent(new MouseEvent("mouseenter"));
    step.focus();

    const tooltip = await waitForElement(() => document.querySelector('[role="tooltip"]'));
    expect(tooltip.textContent).toContain("payment:review input");
    expect(panel.getBoundingClientRect().height).toBe(before);
  });

  it("draws its steps compactly without clipping any card's text", async () => {
    mounted = await mountDashboard({
      jobTypes: describedJobTypes(shapesScenario),
      path: "/chains?typeName=payment%3Aauthorize",
    });
    const { host } = mounted;
    const card = await waitForElement(() =>
      host.querySelector<HTMLAnchorElement>('a[href="/jobs?typeName=payment%3Areview"]'),
    );
    const panel = card.closest("section")!;
    const cards = [...panel.querySelectorAll<HTMLAnchorElement>('a[href^="/jobs?typeName="]')];

    expect(cards.length).toBeGreaterThan(2);
    for (const line of cards.flatMap((step) => [...step.querySelectorAll(":scope > span")])) {
      if (line.textContent?.trim()) {
        expect(line.scrollHeight).toBeLessThanOrEqual(line.clientHeight);
      }
    }
    expect(panel.getBoundingClientRect().height).toBeLessThan(360);
  });

  it("shows the chain type on the map and keeps a 100-character name inside the page", async () => {
    mounted = await mountDashboard({
      jobTypes: describedJobTypes(longNameScenario),
      path: `/chains?typeName=${encodeURIComponent(longNames.returns)}`,
    });
    const { host } = mounted;

    const onMap = await waitForElement(
      () =>
        [...host.querySelectorAll("a")].find(
          (link) => link.getAttribute("href") === `/?sel=${encodeURIComponent(longNames.returns)}`,
        ) ?? null,
    );
    expect(onMap.textContent).toContain("On map");
    expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(
      document.documentElement.clientWidth,
    );
  });
});

const seedWorker =
  (typeNames: string[]) => async (stateAdapter: InProcessStateAdapter<"async">) => {
    await stateAdapter.withTransaction(async (txCtx) =>
      stateAdapter.createJobs({
        txCtx,
        jobs: typeNames.slice(0, 3).map((typeName) => ({
          id: stateAdapter.config.generateJobId(),
          typeName,
          input: null,
          priority: 0,
        })),
      }),
    );
    const worker = await stateAdapter.startWorker({
      workerId: "worker-1",
      typeNames,
      concurrency: 10,
      leaseMs: 60_000,
    });
    await stateAdapter.startJobAttempts({
      workerId: "worker-1",
      workerToken: worker.token,
      batchLimits: Object.fromEntries(typeNames.slice(0, 3).map((typeName) => [typeName, 1])),
      limit: 3,
    });
  };

describe("worker with many job types", () => {
  const typeNames = Array.from(
    { length: 500 },
    (_, index) => `domain-${index % 7}.job-type-with-a-long-name-${index}`,
  );
  const jobTypes = describedJobTypes(
    Object.assign({}, ...typeNames.map((typeName) => chainOf(typeName))),
  );

  it("shows its running jobs within the first screen and folds the job type list", async () => {
    mounted = await mountDashboard({
      jobTypes,
      path: "/workers/worker-1",
      seed: seedWorker(typeNames),
      width: 1320,
    });
    const { host } = mounted;

    const running = await waitForElement(
      () =>
        [...host.querySelectorAll("legend, h2, h3, span, div")].find(
          (element) => element.childElementCount === 0 && element.textContent === "Running jobs",
        ) ?? null,
    );
    await waitForElement(() => host.querySelector(`a[title^="${typeNames[1]}"]`));

    expect(running.getBoundingClientRect().top).toBeLessThan(window.innerHeight);
    const chips = host.querySelectorAll('a[title$=": running jobs"]');
    expect(chips.length).toBeLessThan(typeNames.length);
    expect(host.textContent).toMatch(/\+\d+ more/);
  });

  it("finds a job type by filter", async () => {
    mounted = await mountDashboard({
      jobTypes,
      path: "/workers/worker-1",
      seed: seedWorker(typeNames),
    });
    const { host } = mounted;
    const filter = await waitForElement(() =>
      host.querySelector<HTMLInputElement>('input[aria-label="Filter job types"]'),
    );

    filter.value = "name-499";
    filter.dispatchEvent(new InputEvent("input", { bubbles: true }));

    await vi.waitFor(
      () => {
        const chips = [...host.querySelectorAll('a[title$=": running jobs"]')];
        expect(chips.map((chip) => chip.textContent)).toEqual([typeNames[499]]);
      },
      { timeout: 5000 },
    );
  });
});

describe("single-kind pages", () => {
  const statusBox = async (host: HTMLElement) =>
    waitForElement(
      () =>
        [...host.querySelectorAll("section > header h2")]
          .find((heading) => heading.textContent === "Status")
          ?.closest("section")
          ?.querySelector(":scope > div") ?? null,
    );

  it("does not repeat the page title inside the worker status", async () => {
    mounted = await mountDashboard({
      jobTypes: describedJobTypes(shapesScenario),
      path: "/workers",
      seed: seedWorker(["payment:authorize"]),
    });
    const status = await statusBox(mounted.host);
    await vi.waitFor(
      () => {
        expect(status.textContent).toContain("live");
      },
      { timeout: 5000 },
    );
    expect(status.textContent).not.toMatch(/workers/i);
  });

  it("shows the chain total without repeating the page title inside the status", async () => {
    mounted = await mountDashboard({
      jobTypes: describedJobTypes(shapesScenario),
      path: "/chains/types",
    });
    const status = await statusBox(mounted.host);
    await vi.waitFor(
      () => {
        expect(status.textContent).toContain("total");
      },
      { timeout: 5000 },
    );
    expect(status.textContent).not.toMatch(/chains/i);
  });
});

describe("type lists at scale", () => {
  const jobTypes = describedJobTypes(scaleScenario(250, 500));

  for (const [path, count] of [
    ["/chains/types", 250],
    ["/jobs/types", 500],
  ] as const) {
    it(`lists all ${count} declared types on ${path} for 250 chain types and 500 job types`, async () => {
      const warnings: string[] = [];
      const collect = (...messages: unknown[]) => {
        warnings.push(messages.map(String).join(" "));
      };
      vi.spyOn(console, "warn").mockImplementation(collect);
      vi.spyOn(console, "error").mockImplementation(collect);
      mounted = await mountDashboard({ jobTypes, path });
      const { host } = mounted;
      await vi.waitFor(
        () => {
          expect(host.querySelectorAll('li > a[aria-label^="Open "]')).toHaveLength(count);
        },
        { timeout: 5000 },
      );
      expect(host.querySelector('a[aria-label="Open area-0.flow-0"]')).not.toBeNull();
      expect(warnings.filter((warning) => warning.includes("HUGE_FAN_IN"))).toEqual([]);
      expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(
        document.documentElement.clientWidth,
      );
    });
  }
});

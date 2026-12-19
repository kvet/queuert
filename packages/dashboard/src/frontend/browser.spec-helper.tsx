import { createRouter, memoryHistory } from "@solidjs/router";
import { render } from "@solidjs/web";
import { QueryClientProvider } from "@tanstack/solid-query";
import {
  type InProcessStateAdapter,
  type JobTypes,
  createClient,
  createInProcessStateAdapter,
} from "queuert";
import { vi } from "vitest";

import { createDashboard } from "../api/dashboard.ts";
import { App } from "./App.tsx";
import { routes } from "./routes.tsx";
import { queryClient } from "./state/queries.ts";

import "./styles/index.css";

export type Mounted = {
  host: HTMLDivElement;
  location: () => string;
  unmount: () => void;
};

export const mountDashboard = async (options: {
  jobTypes: JobTypes<any>;
  path: string;
  width?: number;
  seed?: (stateAdapter: InProcessStateAdapter<"async">) => Promise<void>;
}): Promise<Mounted> => {
  const stateAdapter = createInProcessStateAdapter({ mode: "async" });
  await options.seed?.(stateAdapter);
  const dashboard = createDashboard({
    client: createClient({ stateAdapter, jobTypes: options.jobTypes }),
  });
  vi.stubGlobal("fetch", async (input: RequestInfo | URL, init?: RequestInit) =>
    dashboard.fetch(
      input instanceof Request ? input : new Request(new URL(String(input), "http://test/"), init),
    ),
  );
  queryClient.clear();
  queryClient.setDefaultOptions({
    ...queryClient.getDefaultOptions(),
    queries: { ...queryClient.getDefaultOptions().queries, refetchInterval: false },
  });
  const history = memoryHistory(options.path);
  const Router = createRouter({ routes, history });
  const host = document.createElement("div");
  host.style.width = `${options.width ?? 1320}px`;
  document.body.append(host);
  const dispose = render(
    () => (
      <QueryClientProvider client={queryClient}>
        <Router>{(props) => <App>{props.children}</App>}</Router>
      </QueryClientProvider>
    ),
    host,
  );
  return {
    host,
    location: () => history.get(),
    unmount: () => {
      dispose();
      host.remove();
      queryClient.clear();
      vi.unstubAllGlobals();
    },
  };
};

export const mapSvg = async (host: HTMLElement): Promise<SVGSVGElement> =>
  vi.waitFor(
    () => {
      const svg = host.querySelector<SVGSVGElement>('svg[aria-label="Map of chain types"]');
      if (svg === null || svg.querySelector("[data-title]") === null) {
        throw new Error("map not drawn yet");
      }
      return svg;
    },
    { timeout: 5000 },
  );

export const settle = async (): Promise<void> => {
  await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
};

export const clickAt = (point: { x: number; y: number }): void => {
  const target = document.elementFromPoint(point.x, point.y);
  if (target === null) throw new Error(`nothing at ${point.x},${point.y}`);
  const init = {
    bubbles: true,
    cancelable: true,
    composed: true,
    clientX: point.x,
    clientY: point.y,
    button: 0,
  };
  target.dispatchEvent(
    new PointerEvent("pointerdown", { ...init, pointerId: 1, pointerType: "mouse" }),
  );
  target.dispatchEvent(
    new PointerEvent("pointerup", { ...init, pointerId: 1, pointerType: "mouse" }),
  );
  target.dispatchEvent(new MouseEvent("click", { ...init, detail: 1 }));
};

export const centreOf = (element: Element): { x: number; y: number } => {
  const box = element.getBoundingClientRect();
  return { x: box.left + box.width / 2, y: box.top + box.height / 2 };
};

type Box = { left: number; top: number; right: number; bottom: number };

const boxOf = (element: Element): Box => {
  const box = element.getBoundingClientRect();
  return { left: box.left, top: box.top, right: box.right, bottom: box.bottom };
};

const inside = (inner: Box, outer: Box, slack = 0.75) =>
  inner.left >= outer.left - slack &&
  inner.top >= outer.top - slack &&
  inner.right <= outer.right + slack &&
  inner.bottom <= outer.bottom + slack;

const overlaps = (a: Box, b: Box, slack = 0.5) =>
  a.left < b.right - slack &&
  b.left < a.right - slack &&
  a.top < b.bottom - slack &&
  b.top < a.bottom - slack;

const describeElement = (element: Element) =>
  element.getAttribute("data-step") ??
  element.getAttribute("data-title") ??
  element.getAttribute("aria-label") ??
  element.textContent ??
  element.tagName;

export const tileGroups = (svg: SVGSVGElement): Map<string, SVGGElement> =>
  new Map(
    [...svg.querySelectorAll<SVGGElement>("g[data-tile]")].map((group) => [
      group.getAttribute("data-tile")!,
      group,
    ]),
  );

const tileRectOf = (group: SVGGElement) => group.querySelector(":scope > rect")!;

export const geometryProblems = (svg: SVGSVGElement): string[] => {
  const problems: string[] = [];
  const view = boxOf(svg);
  const tiles = tileGroups(svg);
  const tileBoxes = [...tiles].map(([name, group]) => ({ name, box: boxOf(tileRectOf(group)) }));

  for (const [index, tile] of tileBoxes.entries()) {
    for (const other of tileBoxes.slice(index + 1)) {
      if (overlaps(tile.box, other.box))
        problems.push(`tiles overlap: ${tile.name} / ${other.name}`);
    }
  }

  for (const title of svg.querySelectorAll<SVGTextElement>("text[data-title]")) {
    const name = title.getAttribute("data-title")!;
    const group = tiles.get(name);
    if (group === undefined) continue;
    const tile = boxOf(tileRectOf(group));
    const text = boxOf(title);
    if (text.right > Math.min(tile.right, view.right) + 0.75) {
      problems.push(`title overflows its tile: ${name}`);
    }
    const open = svg.querySelector(`text[data-open="${CSS.escape(name)}"]`);
    if (open !== null && overlaps(text, boxOf(open), 0)) {
      problems.push(`title runs into its open link: ${name}`);
    }
  }

  for (const [name, group] of tiles) {
    const tile = boxOf(tileRectOf(group));
    const steps = [...group.querySelectorAll<SVGGElement>("g[data-step]")];
    const stepBoxes = steps.map((step) => ({
      step,
      box: boxOf(step.querySelector("rect")!),
    }));
    for (const [index, { step, box }] of stepBoxes.entries()) {
      if (box.right > view.left && box.left < view.right && !inside(box, tile)) {
        problems.push(`step outside its tile: ${name} / ${describeElement(step)}`);
      }
      for (const text of step.querySelectorAll("text")) {
        if (!inside(boxOf(text), box, 1)) {
          problems.push(
            `label overflows its step: ${name} / ${describeElement(step)} "${text.textContent}"`,
          );
        }
      }
      for (const other of stepBoxes.slice(index + 1)) {
        if (overlaps(box, other.box)) {
          problems.push(
            `steps overlap: ${name} / ${describeElement(step)} / ${describeElement(other.step)}`,
          );
        }
      }
    }
    for (const edge of group.querySelectorAll<SVGGElement>('g[data-edge="step"]')) {
      const path = edge.querySelector("path")!;
      const length = path.getTotalLength();
      const matrix = path.getScreenCTM()!;
      const toScreen = (point: DOMPoint) => point.matrixTransform(matrix);
      for (let at = 3; at < length - 3; at += 2) {
        const point = toScreen(path.getPointAtLength(at));
        const hit = stepBoxes.find(
          ({ box }) =>
            point.x > box.left + 1 &&
            point.x < box.right - 1 &&
            point.y > box.top + 1 &&
            point.y < box.bottom - 1,
        );
        if (hit !== undefined) {
          problems.push(`edge crosses a step: ${name} / ${describeElement(hit.step)}`);
          break;
        }
      }
    }
  }

  for (const edge of svg.querySelectorAll<SVGGElement>("g[data-edge]")) {
    const path = edge.querySelector("path")!;
    const head = edge.querySelector("polygon");
    if (head === null) {
      problems.push("edge without an arrowhead");
      continue;
    }
    const length = path.getTotalLength();
    const end = path.getPointAtLength(length);
    const before = path.getPointAtLength(Math.max(0, length - 4));
    const [tip, left, right] = [...head.points];
    if (Math.hypot(tip.x - end.x, tip.y - end.y) > 0.75) {
      problems.push(
        `arrowhead off its line end by ${Math.hypot(tip.x - end.x, tip.y - end.y).toFixed(1)}px`,
      );
      continue;
    }
    const base = { x: (left.x + right.x) / 2, y: (left.y + right.y) / 2 };
    const headVector = { x: tip.x - base.x, y: tip.y - base.y };
    const line = { x: end.x - before.x, y: end.y - before.y };
    const cos =
      (headVector.x * line.x + headVector.y * line.y) /
      Math.max(1e-6, Math.hypot(headVector.x, headVector.y) * Math.hypot(line.x, line.y));
    if (cos < 0.9) problems.push(`arrowhead not along its line (cos ${cos.toFixed(2)})`);
  }

  return problems;
};

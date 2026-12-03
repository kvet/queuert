import { type Rect, WORLD } from "./treemap.ts";

export type MapView = { zoom: number; x: number; y: number };

export const MAX_ZOOM = 60;
export const DEEP_ZOOM = 2.2;
export const DOMAIN_MIN_ZOOM = 2.4;
export const MINIMAP_ZOOM = 1.2;
const FLY_PADDING = 0.08;

export const FIT_VIEW: MapView = { zoom: 1, x: WORLD.width / 2, y: WORLD.height / 2 };

export const clampView = (view: MapView): MapView => {
  const zoom = Math.min(MAX_ZOOM, Math.max(1, Number.isFinite(view.zoom) ? view.zoom : 1));
  const halfWidth = WORLD.width / zoom / 2;
  const halfHeight = WORLD.height / zoom / 2;
  return {
    zoom,
    x: Math.min(WORLD.width - halfWidth, Math.max(halfWidth, view.x)),
    y: Math.min(WORLD.height - halfHeight, Math.max(halfHeight, view.y)),
  };
};

export const visibleRect = (view: MapView): Rect => {
  const width = WORLD.width / view.zoom;
  const height = WORLD.height / view.zoom;
  return { x: view.x - width / 2, y: view.y - height / 2, width, height };
};

export const projectRect = (
  view: MapView,
  size: { width: number; height: number },
  rect: Rect,
): Rect => {
  const visible = visibleRect(view);
  const scaleX = size.width / visible.width;
  const scaleY = size.height / visible.height;
  return {
    x: (rect.x - visible.x) * scaleX,
    y: (rect.y - visible.y) * scaleY,
    width: rect.width * scaleX,
    height: rect.height * scaleY,
  };
};

export const intersects = (rect: Rect, size: { width: number; height: number }): boolean =>
  rect.x + rect.width > 0 &&
  rect.x < size.width &&
  rect.y + rect.height > 0 &&
  rect.y < size.height;

export const zoomAt = (
  view: MapView,
  factor: number,
  anchor: { x: number; y: number },
): MapView => {
  const visible = visibleRect(view);
  const zoom = Math.min(MAX_ZOOM, Math.max(1, view.zoom * factor));
  const width = WORLD.width / zoom;
  const height = WORLD.height / zoom;
  return clampView({
    zoom,
    x: visible.x + anchor.x * visible.width - anchor.x * width + width / 2,
    y: visible.y + anchor.y * visible.height - anchor.y * height + height / 2,
  });
};

export const panBy = (view: MapView, delta: { x: number; y: number }): MapView =>
  clampView({
    zoom: view.zoom,
    x: view.x - (delta.x * WORLD.width) / view.zoom,
    y: view.y - (delta.y * WORLD.height) / view.zoom,
  });

export const flyTarget = (rect: Rect, minZoom = 1): MapView =>
  clampView({
    zoom: Math.max(
      minZoom,
      Math.min(
        WORLD.width / (rect.width * (1 + 2 * FLY_PADDING)),
        WORLD.height / (rect.height * (1 + 2 * FLY_PADDING)),
      ),
    ),
    x: rect.x + rect.width / 2,
    y: rect.y + rect.height / 2,
  });

export const interpolateView = (from: MapView, to: MapView, progress: number): MapView => {
  if (progress >= 1) return clampView(to);
  const eased = 1 - (1 - Math.min(1, Math.max(0, progress))) ** 3;
  return clampView({
    zoom: Math.exp(Math.log(from.zoom) + (Math.log(to.zoom) - Math.log(from.zoom)) * eased),
    x: from.x + (to.x - from.x) * eased,
    y: from.y + (to.y - from.y) * eased,
  });
};

export const viewFromParams = (params: { zoom?: unknown; x?: unknown; y?: unknown }): MapView => {
  const zoom = typeof params.zoom === "string" ? Number(params.zoom) : Number.NaN;
  const x = typeof params.x === "string" ? Number(params.x) : Number.NaN;
  const y = typeof params.y === "string" ? Number(params.y) : Number.NaN;
  if (!Number.isFinite(zoom) || !Number.isFinite(x) || !Number.isFinite(y)) return FIT_VIEW;
  return clampView({ zoom, x, y });
};

export const viewToParams = (
  view: MapView,
): { zoom: string | undefined; x: string | undefined; y: string | undefined } =>
  view.zoom < 1.005
    ? { zoom: undefined, x: undefined, y: undefined }
    : {
        zoom: view.zoom.toFixed(2),
        x: String(Math.round(view.x)),
        y: String(Math.round(view.y)),
      };

export const breadcrumbAt = (
  view: MapView,
  layout: { domains: readonly { name: string; rect: Rect }[]; tiles: ReadonlyMap<string, Rect> },
): { domain: string | undefined; chainType: string | undefined } => {
  const contains = (rect: Rect) =>
    view.x >= rect.x &&
    view.x <= rect.x + rect.width &&
    view.y >= rect.y &&
    view.y <= rect.y + rect.height;
  return {
    domain:
      view.zoom > 1.4 ? layout.domains.find((domain) => contains(domain.rect))?.name : undefined,
    chainType:
      view.zoom > 4 ? [...layout.tiles].find(([, rect]) => contains(rect))?.[0] : undefined,
  };
};

export const tileDetail = (rect: Rect): { name: boolean; meta: boolean } => ({
  name: rect.width >= 34 && rect.height >= 16,
  meta: rect.width >= 70 && rect.height >= 34,
});

export const fitLabel = (text: string, pixels: number, charWidth: number): string => {
  const fits = Math.floor(pixels / charWidth);
  if (fits <= 1) return "";
  return text.length <= fits ? text : `${text.slice(0, Math.max(1, fits - 1))}…`;
};

export const layerSteps = (
  steps: readonly { name: string; next: readonly string[] }[],
): {
  columns: string[][];
  edges: { from: string; to: string; kind: "forward" | "back" | "self" }[];
} => {
  const next = new Map(steps.map((step) => [step.name, step.next]));
  const state = new Map<string, "visiting" | "done">();
  const order: string[] = [];
  const back = new Set<string>();
  const visit = (name: string) => {
    state.set(name, "visiting");
    for (const target of next.get(name) ?? []) {
      if (!next.has(target)) continue;
      if (state.get(target) === "visiting") back.add(`${name}>${target}`);
      else if (!state.has(target)) visit(target);
    }
    state.set(name, "done");
    order.unshift(name);
  };
  for (const step of steps) if (!state.has(step.name)) visit(step.name);

  const layer = new Map(steps.map((step) => [step.name, 0]));
  for (const name of order) {
    for (const target of next.get(name) ?? []) {
      if (target === name || back.has(`${name}>${target}`) || !layer.has(target)) continue;
      layer.set(target, Math.max(layer.get(target)!, layer.get(name)! + 1));
    }
  }
  const columns: string[][] = [];
  for (const step of steps) (columns[layer.get(step.name)!] ??= []).push(step.name);

  return {
    columns: columns.filter((column) => column !== undefined),
    edges: steps.flatMap((step) =>
      step.next
        .filter((target) => next.has(target))
        .map((target) => ({
          from: step.name,
          to: target,
          kind:
            target === step.name
              ? ("self" as const)
              : back.has(`${step.name}>${target}`)
                ? ("back" as const)
                : ("forward" as const),
        })),
    ),
  };
};

export const placeSteps = (
  columns: readonly (readonly string[])[],
  tile: Rect,
): { nodes: Map<string, Rect>; labels: boolean } | undefined => {
  if (columns.length === 0) return undefined;
  const area = { x: tile.x + 10, y: tile.y + 40, width: tile.width - 20, height: tile.height - 48 };
  const rows = Math.max(...columns.map((column) => column.length));
  const gapX = Math.max(14, Math.min(40, area.width * 0.05));
  const nodeWidth = Math.min(150, (area.width - (columns.length - 1) * gapX) / columns.length);
  const nodeHeight = Math.min(26, (area.height - (rows - 1) * 8) / rows);
  if (nodeWidth < 14 || nodeHeight < 7 || area.height <= 10) return undefined;
  const totalWidth = columns.length * nodeWidth + (columns.length - 1) * gapX;
  const originX = area.x + (area.width - totalWidth) / 2;
  const nodes = new Map<string, Rect>();
  columns.forEach((column, columnIndex) => {
    const columnHeight = column.length * nodeHeight + (column.length - 1) * 8;
    column.forEach((name, rowIndex) => {
      nodes.set(name, {
        x: originX + columnIndex * (nodeWidth + gapX),
        y: area.y + (area.height - columnHeight) / 2 + rowIndex * (nodeHeight + 8),
        width: nodeWidth,
        height: nodeHeight,
      });
    });
  });
  return { nodes, labels: nodeWidth >= 46 && nodeHeight >= 15 };
};

export const stepEdgePath = (kind: "forward" | "back" | "self", from: Rect, to: Rect): string => {
  if (kind === "self") {
    return `M${from.x + from.width * 0.6},${from.y} c0,-9 ${from.width * 0.3},-9 ${from.width * 0.3},0`;
  }
  if (kind === "back") {
    const fromX = from.x + from.width / 2;
    const toX = to.x + to.width / 2;
    const fromY = from.y + from.height;
    const toY = to.y + to.height;
    return `M${fromX},${fromY} C${fromX},${fromY + 14} ${toX},${toY + 14} ${toX},${toY}`;
  }
  const fromX = from.x + from.width;
  const fromY = from.y + from.height / 2;
  const toY = to.y + to.height / 2;
  const middle = (fromX + to.x) / 2;
  return `M${fromX},${fromY} C${middle},${fromY} ${middle},${toY} ${to.x - 1},${toY}`;
};

export const relatedTo = (
  dependencies: readonly { from: string; to: string }[],
  names: ReadonlySet<string>,
): Set<string> => {
  const related = new Set(names);
  for (const dependency of dependencies) {
    if (names.has(dependency.from)) related.add(dependency.to);
    if (names.has(dependency.to)) related.add(dependency.from);
  }
  return related;
};

export const dependencyArc = (
  source: { tile: Rect; node: Rect | undefined },
  target: { tile: Rect; node: Rect | undefined },
  size: { width: number; height: number },
):
  | {
      path: string;
      source: { x: number; y: number; inView: boolean };
      target: { x: number; y: number; inView: boolean };
    }
  | undefined => {
  const from =
    source.node === undefined
      ? {
          x: source.tile.x + source.tile.width / 2,
          y: source.tile.y + source.tile.height / 2,
          inView: intersects(source.tile, size),
        }
      : {
          x: source.node.x + source.node.width,
          y: source.node.y + source.node.height / 2,
          inView: intersects(source.node, size),
        };
  const to =
    target.node === undefined
      ? {
          x: target.tile.x + target.tile.width / 2,
          y: target.tile.y + Math.min(target.tile.height / 2, 24),
          inView: intersects(target.tile, size),
        }
      : {
          x: target.node.x + target.node.width / 2,
          y: target.node.y,
          inView: intersects(target.node, size),
        };
  if (!from.inView && !to.inView) return undefined;
  const dx = to.x - from.x;
  const lift = Math.min(120, Math.abs(dx) * 0.35 + 30);
  return {
    path: `M${from.x},${from.y} C${from.x + Math.max(30, dx * 0.4)},${from.y} ${to.x},${to.y - lift} ${to.x},${to.y - 1}`,
    source: from,
    target: to,
  };
};

export const chipRect = (
  anchor: { x: number; y: number },
  label: string,
  size: { width: number; height: number },
): Rect => {
  const width = label.length * 6.4 + 12;
  return {
    x: Math.max(4, Math.min(size.width - width - 4, anchor.x - width / 2)),
    y: Math.max(4, Math.min(size.height - 22, anchor.y - 9)),
    width,
    height: 18,
  };
};

import { type Rect, WORLD } from "./treemap.ts";

export type MapView = { zoom: number; x: number; y: number };

export const MAX_ZOOM = 60;
export const MINIMAP_ZOOM = 1.2;
const BAND_GAP = 18;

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
  maxZoom = MAX_ZOOM,
): MapView => {
  const visible = visibleRect(view);
  const zoom = Math.min(maxZoom, Math.max(1, view.zoom * factor));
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
  typesWidth = 220,
): { nodes: Map<string, Rect>; labels: boolean; types: boolean } | undefined => {
  if (columns.length === 0) return undefined;
  const area = { x: tile.x + 10, y: tile.y + 40, width: tile.width - 20, height: tile.height - 48 };
  const rows = Math.max(...columns.map((column) => column.length));
  const gapX = Math.max(14, Math.min(40, area.width * 0.05));
  let layout = { perBand: columns.length, bands: 1, widthRoom: 0, heightRoom: 0, scale: -1 };
  for (let perBand = columns.length; perBand >= 1; perBand--) {
    const bands = Math.ceil(columns.length / perBand);
    const widthRoom = (area.width - (perBand - 1) * gapX) / perBand;
    const heightRoom =
      (area.height - bands * (rows - 1) * 8 - (bands - 1) * BAND_GAP) / (bands * rows);
    const scale = Math.min(1, widthRoom / typesWidth, heightRoom / 52);
    if (scale > layout.scale + 1e-6) layout = { perBand, bands, widthRoom, heightRoom, scale };
  }
  const types = layout.widthRoom >= 120 && layout.heightRoom >= 52;
  const nodeWidth = Math.min(types ? Math.max(220, typesWidth) : 150, layout.widthRoom);
  const nodeHeight = Math.min(types ? 52 : 26, layout.heightRoom);
  if (nodeWidth < 14 || nodeHeight < 7 || area.height <= 10) return undefined;
  const perBand = layout.perBand;
  const totalWidth = perBand * nodeWidth + (perBand - 1) * gapX;
  const bandHeight = rows * nodeHeight + (rows - 1) * 8;
  const totalHeight = layout.bands * bandHeight + (layout.bands - 1) * BAND_GAP;
  const originX = area.x + (area.width - totalWidth) / 2;
  const originY = area.y + (area.height - totalHeight) / 2;
  const nodes = new Map<string, Rect>();
  columns.forEach((column, columnIndex) => {
    const columnHeight = column.length * nodeHeight + (column.length - 1) * 8;
    const bandY = originY + Math.floor(columnIndex / perBand) * (bandHeight + BAND_GAP);
    column.forEach((name, rowIndex) => {
      nodes.set(name, {
        x: originX + (columnIndex % perBand) * (nodeWidth + gapX),
        y: bandY + (bandHeight - columnHeight) / 2 + rowIndex * (nodeHeight + 8),
        width: nodeWidth,
        height: nodeHeight,
      });
    });
  });
  return { nodes, labels: nodeWidth >= 46 && nodeHeight >= 15, types };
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
  if (to.x < fromX && to.y >= from.y + from.height) {
    const startX = from.x + from.width / 2;
    const startY = from.y + from.height;
    const endX = to.x + to.width / 2;
    return `M${startX},${startY} C${startX},${startY + BAND_GAP} ${endX},${to.y - BAND_GAP} ${endX},${to.y - 1}`;
  }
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
  source: Rect,
  target: { tile: Rect; node: Rect | undefined },
  size: { width: number; height: number },
  leave: "top" | "side" = "top",
):
  | {
      path: string;
      source: { x: number; y: number; inView: boolean };
      target: { x: number; y: number; inView: boolean; side: "left" | "right" | "top" | "bottom" };
    }
  | undefined => {
  const towards = target.node ?? target.tile;
  const rightward = source.x + source.width <= towards.x + towards.width / 2;
  const from =
    leave === "top"
      ? {
          x: source.x + Math.min(12, source.width / 2),
          y: source.y,
          inView: intersects(source, size),
        }
      : {
          x: rightward ? source.x + source.width : source.x,
          y: source.y + Math.min(source.height / 2, 24),
          inView: intersects(source, size),
        };
  const node = target.node;
  const side: "left" | "right" | "top" | "bottom" =
    node === undefined || leave === "side"
      ? "top"
      : from.y >= node.y + node.height
        ? "bottom"
        : from.x <= node.x + node.width / 2
          ? "left"
          : "right";
  const landing = node ?? target.tile;
  const to = {
    x:
      side === "top" || side === "bottom"
        ? landing.x + landing.width / 2
        : side === "left"
          ? landing.x
          : landing.x + landing.width,
    y:
      side === "top"
        ? landing.y
        : side === "bottom"
          ? landing.y + landing.height
          : landing.y + landing.height / 2,
    inView: intersects(landing, size),
    side,
  };
  if (!from.inView && !to.inView) return undefined;
  const lift = Math.min(80, Math.abs(to.y - from.y) * 0.3 + 30);
  const reach = Math.min(80, Math.abs(to.x - from.x) * 0.4 + 24);
  const end =
    side === "top"
      ? `${to.x},${to.y - lift} ${to.x},${to.y - 1}`
      : side === "bottom"
        ? `${to.x},${to.y + lift} ${to.x},${to.y + 1}`
        : side === "left"
          ? `${to.x - reach},${to.y} ${to.x - 1},${to.y}`
          : `${to.x + reach},${to.y} ${to.x + 1},${to.y}`;
  const start =
    leave === "top"
      ? `${from.x},${from.y - lift}`
      : `${rightward ? from.x + reach : from.x - reach},${from.y}`;
  return {
    path: `M${from.x},${from.y} C${start} ${end}`,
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

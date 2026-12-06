import { intersects } from "./mapView.ts";
import type { Rect } from "./treemap.ts";

export const LABEL_CHAR = 6.1;
export const TYPE_CHAR = 5.5;
export const TILE_HEADER = { name: 22, meta: 38 };
const GAP_X = 18;
const ROW_GAP = 6;
const CHANNEL = 8;
const GUTTER = GAP_X / 2 + 2;
const PADDING = 8;
const MIN_SCALE = 0.6;
const MIN_BOX_WIDTH = 64;
const LOOP_MARK = 12;

export const fitMiddle = (text: string, pixels: number, charWidth: number): string => {
  const fits = Math.floor(pixels / charWidth);
  if (fits <= 1) return "";
  if (text.length <= fits) return text;
  if (fits <= 4) return `${text.slice(0, fits - 1)}…`;
  const tail = Math.floor((fits - 1) / 2);
  return `${text.slice(0, fits - 1 - tail)}…${text.slice(text.length - tail)}`;
};

export const stepBox = (
  steps: readonly { label: string; input: string; output: string; loops: boolean }[],
  types: boolean,
): { width: number; height: number } => {
  const widest = Math.max(
    0,
    ...steps.map((step) =>
      Math.max(
        step.label.length * LABEL_CHAR + (step.loops ? LOOP_MARK : 0),
        types ? Math.max(step.input.length, step.output.length) * TYPE_CHAR : 0,
      ),
    ),
  );
  return types
    ? { width: Math.min(260, Math.max(120, widest + 12)), height: 42 }
    : { width: Math.min(168, Math.max(56, widest + 12)), height: 18 };
};

const blockSize = (
  columns: readonly (readonly string[])[],
  box: { width: number; height: number },
  perBand: number,
) => {
  const rows = Math.max(1, ...columns.map((column) => column.length));
  const bands = Math.ceil(columns.length / perBand);
  const bandHeight = rows * box.height + (rows - 1) * ROW_GAP;
  return {
    rows,
    bands,
    bandHeight,
    width: GUTTER + perBand * box.width + (perBand - 1) * GAP_X + GAP_X / 2,
    height: bands * (CHANNEL + bandHeight) + CHANNEL,
  };
};

export const stepBlockSize = (
  columns: readonly (readonly string[])[],
  box: { width: number; height: number },
  maxWidth: number,
): { width: number; height: number } => {
  if (columns.length === 0) return { width: 0, height: 0 };
  for (let perBand = columns.length; perBand > 1; perBand--) {
    const size = blockSize(columns, box, perBand);
    if (size.width <= maxWidth) return { width: size.width, height: size.height };
  }
  const size = blockSize(columns, box, 1);
  return { width: size.width, height: size.height };
};

export const tileContentSize = (
  columns: readonly (readonly string[])[],
  box: { width: number; height: number },
  maxWidth: number,
): { width: number; height: number } => {
  const block = stepBlockSize(columns, box, maxWidth - PADDING * 2);
  return {
    width: block.width + PADDING * 2,
    height: TILE_HEADER.meta + block.height + PADDING / 2,
  };
};

export type PlacedStep = {
  rect: Rect;
  band: number;
  column: number;
  row: number;
  lastColumn: boolean;
  lastRow: boolean;
};

export type PlacedSteps = {
  nodes: Map<string, PlacedStep>;
  scale: number;
  lanes: { left: (step: PlacedStep) => number; right: (step: PlacedStep) => number };
  channels: { above: (band: number) => number; below: (band: number) => number };
};

export const placeSteps = (
  columns: readonly (readonly string[])[],
  tile: Rect,
  box: { width: number; height: number },
  header: number,
): PlacedSteps | undefined => {
  if (columns.length === 0) return undefined;
  const area = {
    x: tile.x + PADDING,
    y: tile.y + header,
    width: tile.width - PADDING * 2,
    height: tile.height - header - PADDING / 2,
  };
  if (area.width <= 0 || area.height <= 0) return undefined;
  const fitting: { perBand: number; width: number }[] = [];
  for (let perBand = columns.length; perBand >= 1; perBand--) {
    const size = blockSize(columns, box, perBand);
    if (size.height > area.height) continue;
    const room = (area.width - GUTTER - GAP_X / 2 - (perBand - 1) * GAP_X) / perBand;
    fitting.push({ perBand, width: Math.min(box.width, room) });
  }
  const widest = fitting.reduce<{ perBand: number; width: number } | undefined>(
    (best, candidate) =>
      best === undefined || candidate.width > best.width + 0.5 ? candidate : best,
    undefined,
  );
  let chosen: { perBand: number; scale: number; width: number } | undefined =
    widest !== undefined && widest.width >= Math.min(MIN_BOX_WIDTH, box.width)
      ? { perBand: widest.perBand, scale: 1, width: widest.width }
      : undefined;
  if (chosen === undefined) {
    for (let perBand = columns.length; perBand >= 1; perBand--) {
      const size = blockSize(columns, box, perBand);
      const scale = Math.min(1, area.width / size.width, area.height / size.height);
      if (chosen === undefined || scale > chosen.scale + 1e-6) {
        chosen = { perBand, scale, width: box.width * scale };
      }
    }
  }
  if (chosen === undefined || chosen.scale < MIN_SCALE) return undefined;
  const { perBand, scale } = chosen;
  const size = blockSize(columns, box, perBand);
  const width = chosen.width;
  const height = box.height * scale;
  const gapX = GAP_X * scale;
  const rowGap = ROW_GAP * scale;
  const channel = CHANNEL * scale;
  const bandHeight = size.bandHeight * scale;
  const originX = area.x + GUTTER * scale;
  const bandTop = (band: number) => area.y + channel + band * (bandHeight + channel);
  const nodes = new Map<string, PlacedStep>();
  columns.forEach((column, columnIndex) => {
    const band = Math.floor(columnIndex / perBand);
    const bandColumn = columnIndex % perBand;
    const bandColumns = Math.min(perBand, columns.length - band * perBand);
    column.forEach((name, row) => {
      nodes.set(name, {
        rect: {
          x: originX + bandColumn * (width + gapX),
          y: bandTop(band) + row * (height + rowGap),
          width,
          height,
        },
        band,
        column: bandColumn,
        row,
        lastColumn: bandColumn === bandColumns - 1,
        lastRow: row === column.length - 1,
      });
    });
  });
  return {
    nodes,
    scale,
    lanes: {
      left: (step) => step.rect.x - gapX / 2,
      right: (step) => step.rect.x + step.rect.width + gapX / 2,
    },
    channels: {
      above: (band) => bandTop(band) - channel / 2,
      below: (band) => bandTop(band) + bandHeight + channel / 2,
    },
  };
};

type Point = { x: number; y: number };

const roundedPath = (points: readonly Point[], radius = 4): string => {
  const unique = points.filter(
    (point, index) =>
      index === 0 ||
      Math.abs(point.x - points[index - 1].x) > 0.01 ||
      Math.abs(point.y - points[index - 1].y) > 0.01,
  );
  let path = `M${unique[0].x},${unique[0].y}`;
  for (let index = 1; index < unique.length - 1; index++) {
    const previous = unique[index - 1];
    const corner = unique[index];
    const next = unique[index + 1];
    const inLength = Math.hypot(corner.x - previous.x, corner.y - previous.y);
    const outLength = Math.hypot(next.x - corner.x, next.y - corner.y);
    const cornerRadius = Math.min(radius, inLength / 2, outLength / 2);
    const before = {
      x: corner.x - ((corner.x - previous.x) / inLength) * cornerRadius,
      y: corner.y - ((corner.y - previous.y) / inLength) * cornerRadius,
    };
    const after = {
      x: corner.x + ((next.x - corner.x) / outLength) * cornerRadius,
      y: corner.y + ((next.y - corner.y) / outLength) * cornerRadius,
    };
    path += ` L${before.x},${before.y} Q${corner.x},${corner.y} ${after.x},${after.y}`;
  }
  const last = unique.at(-1)!;
  return unique.length > 1 ? `${path} L${last.x},${last.y}` : path;
};

export const arrowHead = (tip: Point, angle: number, size = 5): string => {
  const back = { x: tip.x - Math.cos(angle) * size, y: tip.y - Math.sin(angle) * size };
  const spread = size * 0.55;
  const left = { x: back.x - Math.sin(angle) * spread, y: back.y + Math.cos(angle) * spread };
  const right = { x: back.x + Math.sin(angle) * spread, y: back.y - Math.cos(angle) * spread };
  return `${tip.x},${tip.y} ${left.x},${left.y} ${right.x},${right.y}`;
};

type Route = { path: string; tip: Point; angle: number };

export const stepEdgeRoute = (
  placed: PlacedSteps,
  fromName: string,
  toName: string,
): Route | undefined => {
  const from = placed.nodes.get(fromName);
  const to = placed.nodes.get(toName);
  if (from === undefined || to === undefined || fromName === toName) return undefined;
  const start = { x: from.rect.x + from.rect.width, y: from.rect.y + from.rect.height / 2 };
  const tip = { x: to.rect.x, y: to.rect.y + to.rect.height / 2 };
  const radius = 4 * placed.scale;
  const sameBand = from.band === to.band;
  if (sameBand && to.column === from.column + 1) {
    const lane = placed.lanes.right(from);
    return {
      path: roundedPath([start, { x: lane, y: start.y }, { x: lane, y: tip.y }, tip], radius),
      tip,
      angle: 0,
    };
  }
  if (
    to.band === from.band + 1 &&
    to.column === from.column &&
    to.row === 0 &&
    from.lastRow &&
    from.lastColumn
  ) {
    const x = from.rect.x + from.rect.width / 2;
    const top = { x, y: to.rect.y };
    return {
      path: roundedPath([{ x, y: from.rect.y + from.rect.height }, top], radius),
      tip: top,
      angle: Math.PI / 2,
    };
  }
  const exit = placed.lanes.right(from);
  const entry = placed.lanes.left(to);
  const forwardSkip = sameBand && to.column > from.column;
  const channel = forwardSkip ? placed.channels.above(from.band) : placed.channels.below(from.band);
  return {
    path: roundedPath(
      [
        start,
        { x: exit, y: start.y },
        { x: exit, y: channel },
        { x: entry, y: channel },
        { x: entry, y: tip.y },
        tip,
      ],
      radius,
    ),
    tip,
    angle: 0,
  };
};

type Side = "left" | "right" | "top" | "bottom";

const normals: Record<Side, Point> = {
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
  top: { x: 0, y: -1 },
  bottom: { x: 0, y: 1 },
};

const contains = (point: Point, size: { width: number; height: number }) =>
  point.x >= 0 && point.x <= size.width && point.y >= 0 && point.y <= size.height;

const centre = (rect: Rect): Point => ({ x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 });

const tileAnchor = (tile: Rect, towards: Point): { point: Point; side: Side } => {
  const middle = centre(tile);
  const horizontal = (towards.x - middle.x) / Math.max(1, tile.width);
  const vertical = (towards.y - middle.y) / Math.max(1, tile.height);
  if (Math.abs(horizontal) >= Math.abs(vertical)) {
    const side: Side = horizontal >= 0 ? "right" : "left";
    return {
      point: {
        x: side === "right" ? tile.x + tile.width : tile.x,
        y: tile.y + Math.min(30, tile.height / 2),
      },
      side,
    };
  }
  const side: Side = vertical >= 0 ? "bottom" : "top";
  return {
    point: {
      x: tile.x + Math.min(16, tile.width / 2),
      y: side === "bottom" ? tile.y + tile.height : tile.y,
    },
    side,
  };
};

const stepAnchor = (step: PlacedStep, from: Point): { point: Point; side: Side } => {
  const middle = step.rect.y + step.rect.height / 2;
  if (step.column === 0 && from.x <= step.rect.x) {
    return { point: { x: step.rect.x, y: middle }, side: "left" };
  }
  if (step.lastColumn && from.x >= step.rect.x + step.rect.width) {
    return { point: { x: step.rect.x + step.rect.width, y: middle }, side: "right" };
  }
  if (step.row === 0) {
    return { point: { x: step.rect.x + step.rect.width / 2, y: step.rect.y }, side: "top" };
  }
  return { point: { x: step.rect.x, y: middle }, side: "left" };
};

export const dependencyRoute = (
  source: Rect,
  target: { tile: Rect; step: PlacedStep | undefined },
  size: { width: number; height: number },
):
  | (Route & { source: Point & { inView: boolean }; target: Point & { inView: boolean } })
  | undefined => {
  const landing =
    target.step === undefined
      ? tileAnchor(target.tile, centre(source))
      : stepAnchor(target.step, centre(source));
  const leaving = tileAnchor(source, landing.point);
  const sourceInView = intersects(source, size) && contains(leaving.point, size);
  const targetInView = contains(landing.point, size);
  if (!sourceInView && !targetInView) return undefined;
  const span = Math.hypot(landing.point.x - leaving.point.x, landing.point.y - leaving.point.y);
  const reach = Math.max(16, Math.min(70, span * 0.4));
  const out = normals[leaving.side];
  const into = normals[landing.side];
  const first = { x: leaving.point.x + out.x * reach, y: leaving.point.y + out.y * reach };
  const second = { x: landing.point.x + into.x * reach, y: landing.point.y + into.y * reach };
  return {
    path: `M${leaving.point.x},${leaving.point.y} C${first.x},${first.y} ${second.x},${second.y} ${landing.point.x},${landing.point.y}`,
    tip: landing.point,
    angle: Math.atan2(-into.y, -into.x),
    source: { ...leaving.point, inView: sourceInView },
    target: { ...landing.point, inView: targetInView },
  };
};

export const chipRect = (
  anchor: Point,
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

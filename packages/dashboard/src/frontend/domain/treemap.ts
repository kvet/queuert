export type Rect = { x: number; y: number; width: number; height: number };

export const WORLD = { width: 1200, height: 720 };
export const DOMAIN_HEADER = 20;
const DOMAIN_GAP = 4;
const TILE_GAP = 2;
const FOCUS_GAP = 60;
export const MIN_TILE = { width: 96, height: 36 };
const TILE_ASPECT = 2.4;

const worstAspect = (areas: number[], side: number): number => {
  const sum = areas.reduce((total, area) => total + area, 0);
  const largest = Math.max(...areas);
  const smallest = Math.min(...areas);
  return Math.max((side * side * largest) / (sum * sum), (sum * sum) / (side * side * smallest));
};

export const squarify = <TKey>(
  items: readonly { key: TKey; weight: number }[],
  rect: Rect,
): Map<TKey, Rect> => {
  const result = new Map<TKey, Rect>();
  const total = items.reduce((sum, item) => sum + item.weight, 0);
  if (total <= 0 || rect.width <= 0 || rect.height <= 0) return result;
  const scale = (rect.width * rect.height) / total;
  const queue = items.map((item) => ({ key: item.key, area: item.weight * scale }));
  const remaining: Rect = { x: rect.x, y: rect.y, width: rect.width, height: rect.height };

  while (queue.length > 0) {
    const side = Math.min(remaining.width, remaining.height);
    const row = [queue.shift()!];
    while (
      queue.length > 0 &&
      worstAspect(
        [...row, queue[0]].map((item) => item.area),
        side,
      ) <=
        worstAspect(
          row.map((item) => item.area),
          side,
        )
    ) {
      row.push(queue.shift()!);
    }
    const rowArea = row.reduce((sum, item) => sum + item.area, 0);
    if (remaining.width >= remaining.height) {
      const width = queue.length === 0 ? remaining.width : rowArea / remaining.height;
      let y = remaining.y;
      for (const item of row) {
        const height = (item.area / rowArea) * remaining.height;
        result.set(item.key, { x: remaining.x, y, width, height });
        y += height;
      }
      remaining.x += width;
      remaining.width -= width;
    } else {
      const height = queue.length === 0 ? remaining.height : rowArea / remaining.width;
      let x = remaining.x;
      for (const item of row) {
        const width = (item.area / rowArea) * remaining.width;
        result.set(item.key, { x, y: remaining.y, width, height });
        x += width;
      }
      remaining.y += height;
      remaining.height -= height;
    }
  }
  return result;
};

const packRows = <TKey>(
  items: readonly { key: TKey; weight: number }[],
  rect: Rect,
  force = false,
): Map<TKey, Rect> | undefined => {
  const most = Math.max(1, Math.floor(rect.width / MIN_TILE.width));
  let perRow = force ? 1 : 0;
  let closest = Number.POSITIVE_INFINITY;
  for (let candidate = 1; candidate <= Math.min(most, items.length); candidate++) {
    const rows = Math.ceil(items.length / candidate);
    if (!force && rows * MIN_TILE.height > rect.height) continue;
    const distance = Math.abs(
      Math.log(rect.width / candidate / (rect.height / rows) / TILE_ASPECT),
    );
    if (distance < closest) {
      closest = distance;
      perRow = candidate;
    }
  }
  if (perRow === 0) return undefined;
  const rows = Array.from({ length: Math.ceil(items.length / perRow) }, (_, index) =>
    items.slice(index * perRow, (index + 1) * perRow),
  );
  const weightOf = (item: { weight: number }) => Math.max(item.weight, 0.5);
  const total = items.reduce((sum, item) => sum + weightOf(item), 0);
  const minHeight = Math.min(MIN_TILE.height, rect.height / rows.length);
  const spareHeight = rect.height - rows.length * minHeight;
  const result = new Map<TKey, Rect>();
  let y = rect.y;
  for (const row of rows) {
    const rowWeight = row.reduce((sum, item) => sum + weightOf(item), 0);
    const height = minHeight + (spareHeight * rowWeight) / total;
    const minWidth = Math.min(MIN_TILE.width, rect.width / row.length);
    const spareWidth = rect.width - row.length * minWidth;
    let x = rect.x;
    for (const item of row) {
      const width = minWidth + (spareWidth * weightOf(item)) / rowWeight;
      result.set(item.key, { x, y, width, height });
      x += width;
    }
    y += height;
  }
  return result;
};

const inset = (rect: Rect, by: number): Rect => ({
  x: rect.x + by,
  y: rect.y + by,
  width: Math.max(0, rect.width - by * 2),
  height: Math.max(0, rect.height - by * 2),
});

export type MapLayout = {
  domains: { name: string; rect: Rect; header: Rect | undefined }[];
  tiles: Map<string, Rect>;
  folds: { domain: string; rect: Rect; names: string[] }[];
  captions: { label: string; x: number; y: number }[];
};

export const layoutRegistryMap = (
  chainTypes: readonly { name: string; domain: string; weight: number }[],
): MapLayout => {
  const byDomain = new Map<string, { name: string; weight: number }[]>();
  for (const chainType of [...chainTypes].sort((a, b) => a.name.localeCompare(b.name))) {
    const members = byDomain.get(chainType.domain) ?? [];
    members.push(chainType);
    byDomain.set(chainType.domain, members);
  }
  const domainNames = [...byDomain.keys()].sort((a, b) => a.localeCompare(b));
  const weights = domainNames.map((name) =>
    byDomain.get(name)!.reduce((sum, chainType) => sum + chainType.weight, 0),
  );
  const unitArea = (WORLD.width * WORLD.height) / weights.reduce((sum, weight) => sum + weight, 0);
  const smallestDomain = (MIN_TILE.width * (MIN_TILE.height + DOMAIN_HEADER) * 1.5) / unitArea;
  const domainRects = squarify(
    domainNames.map((name, index) => ({
      key: name,
      weight: Math.max(weights[index], smallestDomain),
    })),
    { x: 0, y: 0, ...WORLD },
  );

  const domains: MapLayout["domains"] = [];
  const tiles = new Map<string, Rect>();
  const folds: MapLayout["folds"] = [];
  for (const name of domainNames) {
    const members = byDomain.get(name)!;
    const rect = inset(domainRects.get(name)!, DOMAIN_GAP / 2);
    const header =
      members.length > 1 && rect.height - DOMAIN_HEADER >= MIN_TILE.height
        ? { x: rect.x, y: rect.y, width: rect.width, height: DOMAIN_HEADER }
        : undefined;
    domains.push({ name, rect, header });
    const body =
      header === undefined
        ? rect
        : { ...rect, y: rect.y + DOMAIN_HEADER, height: rect.height - DOMAIN_HEADER };
    const heaviest = [...members].sort(
      (a, b) => b.weight - a.weight || a.name.localeCompare(b.name),
    );
    let kept = heaviest;
    const all = heaviest.map((chainType) => ({ key: chainType.name, weight: chainType.weight }));
    let placed =
      packRows(all, body) ??
      (members.length === 1 || domainNames.length === 1 ? packRows(all, body, true) : undefined);
    for (let count = members.length - 1; placed === undefined; count--) {
      kept = heaviest.slice(0, count - 1);
      const items = [
        ...kept.map((chainType) => ({ key: chainType.name, weight: chainType.weight })),
        { key: "", weight: 0 },
      ];
      placed = packRows(items, body) ?? (count === 1 ? packRows(items, body, true) : undefined);
    }
    for (const [chainType, tile] of placed) {
      if (chainType !== "") tiles.set(chainType, inset(tile, TILE_GAP / 2));
    }
    const fold = placed.get("");
    if (fold !== undefined) {
      folds.push({
        domain: name,
        rect: inset(fold, TILE_GAP / 2),
        names: members
          .filter((chainType) => !kept.includes(chainType))
          .map((chainType) => chainType.name),
      });
    }
  }
  return { domains, tiles, folds, captions: [] };
};

export const layoutFocus = (focus: {
  name: string;
  waitsOn: readonly string[];
  unblocks: readonly string[];
}): MapLayout => {
  const { waitsOn, unblocks } = focus;
  const sides = (waitsOn.length > 0 ? 1 : 0) + (unblocks.length > 0 ? 1 : 0);
  const sideWidth = sides === 2 ? 300 : 340;
  const centreWidth = WORLD.width - DOMAIN_GAP * 2 - sides * (sideWidth + FOCUS_GAP);
  const centreX = DOMAIN_GAP + (waitsOn.length > 0 ? sideWidth + FOCUS_GAP : 0);
  const top = DOMAIN_HEADER;
  const height = WORLD.height - top - DOMAIN_GAP;
  const tiles = new Map<string, Rect>([
    [focus.name, { x: centreX, y: top, width: centreWidth, height }],
  ]);
  const stack = (names: readonly string[], x: number) => {
    const perColumn = Math.max(
      1,
      Math.floor((height + TILE_GAP * 4) / (MIN_TILE.height + TILE_GAP * 4)),
    );
    const columns = Math.ceil(names.length / perColumn);
    const rows = Math.ceil(names.length / columns);
    const width = (sideWidth - (columns - 1) * TILE_GAP * 4) / columns;
    const tileHeight = Math.min(160, (height - (rows - 1) * TILE_GAP * 4) / rows);
    const originY = top + (height - (rows * tileHeight + (rows - 1) * TILE_GAP * 4)) / 2;
    names.forEach((name, index) => {
      tiles.set(name, {
        x: x + Math.floor(index / rows) * (width + TILE_GAP * 4),
        y: originY + (index % rows) * (tileHeight + TILE_GAP * 4),
        width,
        height: tileHeight,
      });
    });
  };
  stack(waitsOn, DOMAIN_GAP);
  stack(unblocks, centreX + centreWidth + FOCUS_GAP);
  return {
    domains: [],
    tiles,
    folds: [],
    captions: [
      ...(waitsOn.length > 0 ? [{ label: "Waits on", x: DOMAIN_GAP, y: 13 }] : []),
      ...(unblocks.length > 0
        ? [{ label: "Unblocks", x: centreX + centreWidth + FOCUS_GAP, y: 13 }]
        : []),
    ],
  };
};

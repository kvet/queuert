export type Rect = { x: number; y: number; width: number; height: number };

export const WORLD = { width: 1200, height: 720 };
export const DOMAIN_HEADER = 20;
const DOMAIN_GAP = 4;
const TILE_GAP = 2;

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

const inset = (rect: Rect, by: number): Rect => ({
  x: rect.x + by,
  y: rect.y + by,
  width: Math.max(0, rect.width - by * 2),
  height: Math.max(0, rect.height - by * 2),
});

export const layoutRegistryMap = (
  chainTypes: readonly { name: string; domain: string; weight: number }[],
): {
  domains: { name: string; rect: Rect; header: Rect }[];
  tiles: Map<string, Rect>;
} => {
  const byDomain = new Map<string, { name: string; weight: number }[]>();
  for (const chainType of [...chainTypes].sort((a, b) => a.name.localeCompare(b.name))) {
    const members = byDomain.get(chainType.domain) ?? [];
    members.push(chainType);
    byDomain.set(chainType.domain, members);
  }
  const domainNames = [...byDomain.keys()].sort((a, b) => a.localeCompare(b));
  const domainRects = squarify(
    domainNames.map((name) => ({
      key: name,
      weight: byDomain.get(name)!.reduce((sum, chainType) => sum + chainType.weight, 0),
    })),
    { x: 0, y: 0, ...WORLD },
  );

  const domains: { name: string; rect: Rect; header: Rect }[] = [];
  const tiles = new Map<string, Rect>();
  for (const name of domainNames) {
    const rect = inset(domainRects.get(name)!, DOMAIN_GAP / 2);
    const header = { x: rect.x, y: rect.y, width: rect.width, height: DOMAIN_HEADER };
    domains.push({ name, rect, header });
    const body = {
      x: rect.x,
      y: rect.y + DOMAIN_HEADER,
      width: rect.width,
      height: Math.max(0, rect.height - DOMAIN_HEADER),
    };
    const placed = squarify(
      byDomain.get(name)!.map((chainType) => ({ key: chainType.name, weight: chainType.weight })),
      body,
    );
    for (const [chainType, tile] of placed) tiles.set(chainType, inset(tile, TILE_GAP / 2));
  }
  return { domains, tiles };
};

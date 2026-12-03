import type { JsonSchema } from "queuert";

import type { JobTypeShape } from "./registryGraph.ts";

const BLOCKER_PREVIEW = 3;
const LABEL_LIFT = 16;
const LABEL_GAP = 6;

export type StepNode = {
  name: string;
  column: number;
  row: number;
  band: "main" | "detour" | "branch";
  entry: boolean;
  input: JsonSchema;
  output: JsonSchema | null;
  completes: boolean;
  selfLoop: boolean;
  continuesByInput: boolean;
  blockers: readonly {
    chainTypeNames: readonly string[];
    inputs: readonly JsonSchema[];
    rest: boolean;
  }[];
  sharedWith: string[];
};

export type BlockerCard = { key: string; step: string; row: number; x: number } & (
  | { kind: "chain"; chainType: string }
  | { kind: "input"; inputs: readonly JsonSchema[] }
  | { kind: "more"; chainTypes: string[] }
);

export type StepEdge = { from: string; to: string; kind: "next" | "back" | "wait" };

export type StepGraphLayout = {
  nodes: StepNode[];
  edges: StepEdge[];
  blockers: BlockerCard[];
  waitLabels: Map<string, string>;
  columns: number;
  width: number;
  rows: number;
};

const waitLabel = (positions: StepNode["blockers"]): string => {
  const rest = positions.filter((position) => position.rest).length;
  const fixed = positions.length - rest;
  if (rest > 0) return fixed === 0 ? "waits for any number" : `waits for ${fixed} + any number`;
  if (fixed === 1) {
    const only = positions[0];
    return only.chainTypeNames.length + (only.inputs.length > 0 ? 1 : 0) > 1
      ? "waits for one of these"
      : "waits for it";
  }
  return fixed === 2 ? "waits for both" : `waits for all ${fixed}`;
};

export const layoutStepGraph = (input: {
  entry: string;
  jobTypes: readonly string[];
  descriptions: ReadonlyMap<string, JobTypeShape>;
  usedBy?: ReadonlyMap<string, readonly string[]>;
  expanded?: ReadonlySet<string>;
}): StepGraphLayout => {
  const members = new Set(input.jobTypes);
  const targetsOf = (name: string) =>
    (input.descriptions.get(name)?.continueWith ?? []).filter((target) => members.has(target));

  const backEdges = new Set<string>();
  const onStack = new Set<string>();
  const visited = new Set<string>();
  const visit = (name: string) => {
    visited.add(name);
    onStack.add(name);
    for (const target of targetsOf(name)) {
      if (target === name) continue;
      if (onStack.has(target)) backEdges.add(`${name}>${target}`);
      else if (!visited.has(target)) visit(target);
    }
    onStack.delete(name);
  };
  visit(input.entry);

  const forward = input.jobTypes.flatMap((name) =>
    targetsOf(name)
      .filter((target) => target !== name && !backEdges.has(`${name}>${target}`))
      .map((target) => ({ from: name, to: target })),
  );
  const hasForward = (from: string, to: string) =>
    forward.some((edge) => edge.from === from && edge.to === to);

  const column = new Map<string, number>([[input.entry, 0]]);
  const order: string[] = [];
  const indegree = new Map(input.jobTypes.map((name) => [name, 0]));
  for (const edge of forward) indegree.set(edge.to, (indegree.get(edge.to) ?? 0) + 1);
  const ready = input.jobTypes.filter((name) => indegree.get(name) === 0);
  while (ready.length > 0) {
    const name = ready.shift()!;
    order.push(name);
    for (const edge of forward.filter((candidate) => candidate.from === name)) {
      column.set(edge.to, Math.max(column.get(edge.to) ?? 0, (column.get(name) ?? 0) + 1));
      indegree.set(edge.to, indegree.get(edge.to)! - 1);
      if (indegree.get(edge.to) === 0) ready.push(edge.to);
    }
  }

  const best = new Map<string, { completes: boolean; length: number; next: string | null }>();
  for (const name of [...order].reverse()) {
    let choice = {
      completes: (input.descriptions.get(name)?.output ?? null) !== null,
      length: 1,
      next: null as string | null,
    };
    for (const edge of forward.filter((candidate) => candidate.from === name)) {
      const candidate = best.get(edge.to)!;
      if (
        (candidate.completes && !choice.completes) ||
        (candidate.completes === choice.completes && candidate.length + 1 > choice.length)
      ) {
        choice = { completes: candidate.completes, length: candidate.length + 1, next: edge.to };
      }
    }
    best.set(name, choice);
  }

  const mainPath: string[] = [];
  for (
    let current: string | null = input.entry;
    current !== null;
    current = best.get(current)?.next ?? null
  ) {
    mainPath.push(current);
  }
  for (let index = 1; index < mainPath.length - 1;) {
    if (hasForward(mainPath[index - 1], mainPath[index + 1])) {
      mainPath.splice(index, 1);
      index = 1;
    } else index += 1;
  }
  const main = new Set(mainPath);

  const rejoins = new Set<string>();
  for (const name of [...order].reverse()) {
    if (
      !main.has(name) &&
      forward.some((edge) => edge.from === name && (main.has(edge.to) || rejoins.has(edge.to)))
    ) {
      rejoins.add(name);
    }
  }
  const bandOf = (name: string): StepNode["band"] =>
    main.has(name) ? "main" : rejoins.has(name) ? "detour" : "branch";

  const row = new Map<string, number>();
  const occupied = new Set<string>();
  const place = (name: string, at: number) => {
    row.set(name, at);
    occupied.add(`${column.get(name)}:${at}`);
  };
  for (const name of mainPath) place(name, 0);
  let base = 1;
  for (const band of ["detour", "branch"] as const) {
    let deepest = base - 1;
    for (const name of order) {
      if (row.has(name) || bandOf(name) !== band) continue;
      const at = column.get(name) ?? 0;
      const preferred = forward
        .filter((edge) => edge.to === name && row.has(edge.from) && bandOf(edge.from) === band)
        .map((edge) => row.get(edge.from)!);
      let free = preferred.find((candidate) => !occupied.has(`${at}:${candidate}`)) ?? base;
      while (occupied.has(`${at}:${free}`)) free += 1;
      place(name, free);
      deepest = Math.max(deepest, free);
    }
    base = deepest + 1;
  }

  const nodes = input.jobTypes.map((name): StepNode => ({
    name,
    column: column.get(name) ?? 0,
    row: row.get(name) ?? 0,
    band: bandOf(name),
    entry: name === input.entry,
    input: input.descriptions.get(name)?.input ?? true,
    output: input.descriptions.get(name)?.output ?? null,
    completes: (input.descriptions.get(name)?.output ?? null) !== null,
    selfLoop: targetsOf(name).includes(name),
    continuesByInput: input.descriptions.get(name)?.continuesByInput === true,
    blockers: input.descriptions.get(name)?.blockers ?? [],
    sharedWith: (input.usedBy?.get(name) ?? []).filter((chainType) => chainType !== input.entry),
  }));

  const blockers: BlockerCard[] = [];
  const waitLabels = new Map<string, string>();
  const rows = Math.max(0, ...nodes.map((node) => node.row)) + 1;
  for (let laneRow = 0; laneRow < rows; laneRow += 1) {
    let cursor = 0;
    for (const node of nodes
      .filter((candidate) => candidate.row === laneRow && candidate.blockers.length > 0)
      .sort((a, b) => a.column - b.column)) {
      const all = node.blockers.flatMap((position, positionIndex) => [
        ...position.chainTypeNames.map((chainType) => ({
          key: `${node.name}#${positionIndex}:${chainType}`,
          kind: "chain" as const,
          chainType,
        })),
        ...(position.inputs.length > 0
          ? [
              {
                key: `${node.name}#${positionIndex}:input`,
                kind: "input" as const,
                inputs: position.inputs,
              },
            ]
          : []),
      ]);
      const cards =
        all.length > BLOCKER_PREVIEW + 1 && input.expanded?.has(node.name) !== true
          ? [
              ...all.slice(0, BLOCKER_PREVIEW),
              {
                key: `${node.name}#more`,
                kind: "more" as const,
                chainTypes: all
                  .slice(BLOCKER_PREVIEW)
                  .flatMap((card) => (card.kind === "chain" ? [card.chainType] : [])),
              },
            ]
          : all;
      const start = Math.max(0, cursor, node.column - (cards.length - 1) / 2);
      cards.forEach((card, index) => {
        blockers.push({ ...card, step: node.name, row: laneRow, x: start + index });
      });
      cursor = start + cards.length;
      waitLabels.set(node.name, waitLabel(node.blockers));
    }
  }

  const edges: StepEdge[] = [
    ...forward.map((edge) => ({ ...edge, kind: "next" as const })),
    ...input.jobTypes.flatMap((name) =>
      targetsOf(name)
        .filter((target) => backEdges.has(`${name}>${target}`))
        .map((target) => ({ from: name, to: target, kind: "back" as const })),
    ),
    ...blockers.map((card) => ({ from: card.key, to: card.step, kind: "wait" as const })),
  ];
  const columns = Math.max(0, ...nodes.map((node) => node.column)) + 1;

  return {
    nodes,
    edges,
    blockers,
    waitLabels,
    columns,
    width: Math.max(columns, ...blockers.map((card) => card.x + 1)),
    rows,
  };
};

export const linkedTo = (layout: StepGraphLayout, key: string): Set<string> =>
  new Set([
    key,
    ...layout.edges.flatMap((edge) =>
      edge.from === key ? [edge.to] : edge.to === key ? [edge.from] : [],
    ),
  ]);

export const placeWaitLabels = (
  labels: readonly { key: string; left: number; top: number; width: number }[],
): Map<string, { left: number; top: number }> => {
  const placed = new Map<string, { left: number; top: number }>();
  const ends = new Map<number, number>();
  for (const label of [...labels].sort((a, b) => a.top - b.top || a.left - b.left)) {
    const lifted = [label.top, label.top - LABEL_LIFT].find(
      (top) => label.left >= (ends.get(top) ?? Number.NEGATIVE_INFINITY) + LABEL_GAP,
    );
    const position =
      lifted === undefined
        ? { left: ends.get(label.top)! + LABEL_GAP, top: label.top }
        : { left: label.left, top: lifted };
    placed.set(label.key, position);
    ends.set(position.top, position.left + label.width);
  }
  return placed;
};

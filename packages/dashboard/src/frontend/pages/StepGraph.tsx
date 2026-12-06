import { Tooltip } from "@kobalte/core/tooltip";
import type { AnyStatus } from "@queuert/ui/lib";
import { For, Show, createMemo, createSignal, createUniqueId, onSettled } from "solid-js";

import { appHref } from "../base.ts";
import { formatCount } from "../domain/counts.ts";
import { formatDuration } from "../domain/duration.ts";
import { schemaShape } from "../domain/jsonSchema.ts";
import {
  type StepGraphLayout,
  type StepNode,
  linkedTo,
  placeWaitLabels,
} from "../domain/stepGraph.ts";
import { TruncatedText } from "../ui/kit.tsx";
import { type TypeEntry, typeListHref } from "./typeData.ts";

const CARD_WIDTH = 152;
const CARD_HEIGHT = 62;
const COLUMN_GAP = 32;
const PITCH = CARD_WIDTH + COLUMN_GAP;
const LEFT = 30;
const TOP = 10;
const LOOP_TOP = 24;
const LANE_GAP = 36;
const ROW_GAP = 24;
const RIGHT = 32;
const BOTTOM = 22;
const CORNER = 8;
const DUE_AFTER_MS = 60_000;

export type CardHealth = { tone: "failing" | "overdue" | "waits" | "note"; text: string };

const edgeClass = {
  failing: "bg-error-dot",
  overdue: "bg-status-pending-dot",
  waits: "bg-status-blocked-dot",
  note: undefined,
} as const;

const healthClass = {
  failing: "text-error-fg",
  overdue: "text-status-pending-fg",
  waits: "text-status-blocked-fg",
  note: "text-fg-subtle",
} as const;

const LIVE_STATUSES = ["blocked", "running", "pending"] as const;

const barClass = {
  blocked: "bg-status-blocked-dot",
  pending: "bg-status-pending-dot",
  running: "bg-status-running-dot",
} as const;

const rounded = (points: [number, number][]): string =>
  points
    .map(([x, y], index) => {
      if (index === 0) return `M ${x} ${y}`;
      const next = points[index + 1];
      if (next === undefined) return `L ${x} ${y}`;
      const [px, py] = points[index - 1];
      const inLength = Math.abs(x - px) + Math.abs(y - py);
      const outLength = Math.abs(next[0] - x) + Math.abs(next[1] - y);
      const radius = Math.min(CORNER, inLength / 2, outLength / 2);
      const before = [x - Math.sign(x - px) * radius, y - Math.sign(y - py) * radius];
      const after = [x + Math.sign(next[0] - x) * radius, y + Math.sign(next[1] - y) * radius];
      return `L ${before[0]} ${before[1]} Q ${x} ${y} ${after[0]} ${after[1]}`;
    })
    .join(" ");

const StepSchemas = (props: { node: StepGraphLayout["nodes"][number] }) => (
  <dl class="grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5">
    <dt class="text-fg-muted">{props.node.name} input</dt>
    <dd class="min-w-0">
      <TruncatedText text={schemaShape(props.node.input)} class="font-mono text-fg" />
    </dd>
    <dt class="text-fg-muted">output</dt>
    <dd class="min-w-0">
      <Show
        when={props.node.output !== null}
        fallback={<span class="font-mono text-fg">none, it continues</span>}
      >
        <TruncatedText text={schemaShape(props.node.output!)} class="font-mono text-fg" />
      </Show>
    </dd>
  </dl>
);

export const StepGraph = (props: {
  layout: StepGraphLayout;
  chainTypeName: string;
  counts?: ReadonlyMap<string, TypeEntry<AnyStatus>>;
  chainCounts?: ReadonlyMap<string, TypeEntry<AnyStatus>>;
  chainNeedsAttention?: (chainTypeName: string) => boolean;
  chainHealth?: (chainTypeName: string) => CardHealth | undefined;
  selected?: string;
  onExpandBlockers?: (stepName: string) => void;
}) => {
  const id = createUniqueId();
  const [hovered, setHovered] = createSignal<string>();
  const [overflow, setOverflow] = createSignal(
    { left: false, right: false },
    { equals: (previous, next) => previous.left === next.left && previous.right === next.right },
  );
  let scroller!: HTMLDivElement;
  const measureOverflow = () => {
    setOverflow({
      left: scroller.scrollLeft > 1,
      right: scroller.scrollLeft + scroller.clientWidth < scroller.scrollWidth - 1,
    });
  };
  onSettled(() => {
    const observer = new ResizeObserver(measureOverflow);
    observer.observe(scroller);
    observer.observe(scroller.firstElementChild!);
    measureOverflow();
    return () => {
      observer.disconnect();
    };
  });
  const selected = () => props.selected;
  const active = () => hovered() ?? selected();
  const linked = createMemo(() => {
    const key = hovered();
    return key === undefined ? undefined : linkedTo(props.layout, key);
  });
  const dimmed = (key: string) => {
    const set = linked();
    return set !== undefined && !set.has(key);
  };
  const hover = (key: string) => ({
    onMouseEnter: () => {
      setHovered(key);
    },
    onMouseLeave: () => {
      setHovered(undefined);
    },
    onFocus: () => {
      setHovered(key);
    },
    onBlur: () => {
      setHovered(undefined);
    },
  });

  const geometry = createMemo(() => {
    const laneRows = new Set(props.layout.blockers.map((card) => card.row));
    const bandTops: number[] = [];
    const cardTops: number[] = [];
    let top = props.layout.nodes.some((node) => node.selfLoop && node.row === 0) ? LOOP_TOP : TOP;
    for (let row = 0; row < props.layout.rows; row += 1) {
      bandTops.push(top);
      cardTops.push(top + (laneRows.has(row) ? CARD_HEIGHT + LANE_GAP : 0));
      top = cardTops[row] + CARD_HEIGHT + ROW_GAP;
    }
    const steps = new Map(
      props.layout.nodes.map((node) => [
        node.name,
        { node, x: LEFT + node.column * PITCH, y: cardTops[node.row] },
      ]),
    );
    const blockers = new Map(
      props.layout.blockers.map((card) => [
        card.key,
        { card, x: LEFT + card.x * PITCH, y: bandTops[card.row] },
      ]),
    );
    return {
      bandTops,
      cardTops,
      steps,
      blockers,
      width: LEFT + props.layout.width * PITCH - COLUMN_GAP + RIGHT,
      height: top - ROW_GAP + BOTTOM,
    };
  });

  const nextPath = (from: string, to: string): string => {
    const geo = geometry();
    const source = geo.steps.get(from)!;
    const target = geo.steps.get(to)!;
    const x0 = source.x + CARD_WIDTH;
    const y0 = source.y + CARD_HEIGHT / 2;
    const x1 = target.x - 1;
    const y1 = target.y + CARD_HEIGHT / 2;
    const between = props.layout.nodes.some(
      (node) =>
        node.row === source.node.row &&
        node.column > source.node.column &&
        node.column < target.node.column,
    );
    if (y0 === y1 && !between)
      return rounded([
        [x0, y0],
        [x1, y1],
      ]);
    if (target.node.column === source.node.column + 1) {
      const middle = x0 + COLUMN_GAP / 2;
      return rounded([
        [x0, y0],
        [middle, y0],
        [middle, y1],
        [x1, y1],
      ]);
    }
    const channel =
      target.node.row > source.node.row
        ? geo.bandTops[target.node.row] - ROW_GAP / 2
        : geo.cardTops[target.node.row] + CARD_HEIGHT + ROW_GAP / 2;
    return rounded([
      [x0, y0],
      [x0 + COLUMN_GAP / 2, y0],
      [x0 + COLUMN_GAP / 2, channel],
      [x1 - COLUMN_GAP / 2, channel],
      [x1 - COLUMN_GAP / 2, y1],
      [x1, y1],
    ]);
  };

  const backPath = (from: string, to: string): string => {
    const geo = geometry();
    const source = geo.steps.get(from)!;
    const target = geo.steps.get(to)!;
    const below = Math.max(source.y, target.y) + CARD_HEIGHT + 16;
    return rounded([
      [source.x + CARD_WIDTH / 2 - 10, source.y + CARD_HEIGHT],
      [source.x + CARD_WIDTH / 2 - 10, below],
      [target.x + CARD_WIDTH / 2 + 10, below],
      [target.x + CARD_WIDTH / 2 + 10, target.y + CARD_HEIGHT + 1],
    ]);
  };

  const waitSpread = (stepName: string) => {
    const count = props.layout.blockers.filter((card) => card.step === stepName).length;
    return { count, spread: count > 1 ? Math.min(44, (CARD_WIDTH - 40) / (count - 1)) : 0 };
  };

  const waitLabels = createMemo(() =>
    placeWaitLabels(
      [...props.layout.waitLabels].map(([stepName, label]) => {
        const position = geometry().steps.get(stepName)!;
        const { count, spread } = waitSpread(stepName);
        return {
          key: stepName,
          left: position.x + CARD_WIDTH / 2 + ((count - 1) / 2) * spread + 8,
          top: position.y - 22,
          width: label.length * 6.2 + 8,
        };
      }),
    ),
  );

  const caption = createMemo(() => {
    for (const [row, bandTop] of geometry().bandTops.entries()) {
      const first = Math.min(
        ...props.layout.blockers.filter((card) => card.row === row).map((card) => card.x),
      );
      if (Number.isFinite(first) && first * PITCH >= 170) return { top: bandTop, first };
    }
    return undefined;
  });

  const waitPath = (key: string): string => {
    const geo = geometry();
    const blocker = geo.blockers.get(key)!;
    const target = geo.steps.get(blocker.card.step)!;
    const siblings = props.layout.blockers.filter((card) => card.step === blocker.card.step);
    const { count, spread } = waitSpread(blocker.card.step);
    const index = siblings.findIndex((card) => card.key === key);
    const x0 = blocker.x + CARD_WIDTH / 2;
    const y0 = blocker.y + CARD_HEIGHT;
    const x1 = target.x + CARD_WIDTH / 2 + (index - (count - 1) / 2) * spread;
    const y1 = target.y - 1;
    const middle = (y0 + y1) / 2;
    return `M ${x0} ${y0} C ${x0} ${middle} ${x1} ${middle} ${x1} ${y1}`;
  };

  const stepHealth = (node: StepNode): CardHealth | undefined => {
    const entry = props.counts?.get(node.name);
    const failing = entry?.health.find(
      (health) => health.health === "failing" && health.count.count > 0,
    );
    if (failing !== undefined)
      return { tone: "failing", text: `${formatCount(failing.count)} failing` };
    if (entry?.workers?.stranded === true) return { tone: "failing", text: "no live workers" };
    const due = entry?.due;
    if (due !== undefined && due.count.count > 0 && (due.oldestAgeMs ?? 0) >= DUE_AFTER_MS) {
      return {
        tone: "overdue",
        text: `${formatCount(due.count)} due · oldest ${formatDuration(due.oldestAgeMs!)}`,
      };
    }
    const waitsOnFailing = node.blockers.some((position) =>
      position.chainTypeNames.some((chainType) => props.chainNeedsAttention?.(chainType) === true),
    );
    if (waitsOnFailing) return { tone: "waits", text: "waits on a failing chain" };
    if (node.sharedWith.length > 0) {
      return {
        tone: "note",
        text: `shared · also in ${node.sharedWith[0]}${node.sharedWith.length > 1 ? ` +${node.sharedWith.length - 1}` : ""}`,
      };
    }
    return undefined;
  };

  const liveCounts = (entry: TypeEntry<AnyStatus> | undefined) =>
    LIVE_STATUSES.flatMap((status) => {
      const count = entry?.counts.find((statusCount) => statusCount.status === status)?.count;
      return count !== undefined && count.count > 0 ? [{ status, count }] : [];
    });

  const shortName = (name: string) =>
    name !== props.chainTypeName && name.startsWith(`${props.chainTypeName}.`)
      ? name.slice(props.chainTypeName.length + 1)
      : name;

  const CardBody = (body: {
    name: string;
    title: string | undefined;
    counts: {
      status: (typeof LIVE_STATUSES)[number];
      count: { count: number; hasMore: boolean };
    }[];
    idle: string;
    health: CardHealth | undefined;
  }) => (
    <>
      <span
        aria-hidden="true"
        class={[
          "absolute inset-y-0 left-0 w-[3px]",
          body.health === undefined ? undefined : edgeClass[body.health.tone],
        ]}
      />
      <span class="truncate font-mono text-[12.5px] font-medium text-fg" title={body.title}>
        {body.name}
      </span>
      <span
        aria-hidden="true"
        class="my-1 flex h-1.5 shrink-0 gap-px overflow-hidden rounded-xs bg-surface-2"
      >
        <For
          each={(["blocked", "pending", "running"] as const).flatMap((status) =>
            body.counts.filter((item) => item.status === status),
          )}
        >
          {(item) => <span class={barClass[item.status]} style={{ flex: `${item.count.count}` }} />}
        </For>
      </span>
      <span class="truncate text-xs text-fg-muted tabular-nums" title={body.health?.text}>
        <For each={body.counts}>
          {(item, index) => (
            <>
              {index() > 0 ? " · " : ""}
              <span class="font-semibold text-fg">{formatCount(item.count)}</span> {item.status}
            </>
          )}
        </For>
        <Show
          when={body.health}
          fallback={
            <Show when={body.counts.length === 0}>
              <span class="text-fg-subtle">{body.idle}</span>
            </Show>
          }
        >
          {(health) => (
            <>
              {body.counts.length > 0 ? " · " : ""}
              <span class={healthClass[health().tone]}>{health().text}</span>
            </>
          )}
        </Show>
      </span>
    </>
  );

  const cardClass =
    "absolute flex flex-col overflow-hidden rounded-xs border bg-surface py-1.5 pr-2.5 pl-3 text-left transition-opacity outline-offset-2 focus-visible:outline-2 focus-visible:outline-accent";

  const describe = (
    name: string,
    counts: ReturnType<typeof liveCounts>,
    idle: string,
    health: CardHealth | undefined,
    action: string,
  ) =>
    [
      name,
      counts.length > 0
        ? counts.map((item) => `${formatCount(item.count)} ${item.status}`).join(", ")
        : idle,
      health?.text,
      action,
    ]
      .filter((part) => part !== undefined)
      .join("; ");

  return (
    <>
      <div class="relative">
        <div
          class="overflow-x-auto"
          ref={(element) => {
            scroller = element;
          }}
          onScroll={measureOverflow}
        >
          <div
            role="group"
            aria-label={`Steps of ${props.chainTypeName}`}
            class="relative"
            style={{ width: `${geometry().width}px`, height: `${geometry().height}px` }}
          >
            <svg
              class="pointer-events-none absolute inset-0 overflow-visible"
              width={geometry().width}
              height={geometry().height}
              aria-hidden="true"
            >
              <defs>
                <For
                  each={[
                    ["rest", "fill-border-strong"],
                    ["hot", "fill-fg"],
                    ["wait", "fill-status-blocked-dot"],
                  ]}
                >
                  {([name, fill]) => (
                    <marker
                      id={`${id}-${name}`}
                      viewBox="0 0 8 8"
                      refX="7"
                      refY="4"
                      markerWidth="7"
                      markerHeight="7"
                      orient="auto"
                    >
                      <path d="M0,0 L8,4 L0,8 z" class={fill} />
                    </marker>
                  )}
                </For>
              </defs>
              <For
                each={props.layout.edges}
                keyed={(edge) => `${edge.from}>${edge.to}>${edge.kind}`}
              >
                {(edge) => {
                  const lit = () =>
                    active() !== undefined && (edge().from === active() || edge().to === active());
                  const marker = () => (edge().kind === "wait" ? "wait" : lit() ? "hot" : "rest");
                  return (
                    <path
                      d={
                        edge().kind === "next"
                          ? nextPath(edge().from, edge().to)
                          : edge().kind === "back"
                            ? backPath(edge().from, edge().to)
                            : waitPath(edge().from)
                      }
                      fill="none"
                      stroke-width={1.5}
                      stroke-dasharray={edge().kind === "wait" ? "4 3" : undefined}
                      class={[
                        "transition-opacity",
                        edge().kind === "wait"
                          ? "stroke-status-blocked-dot"
                          : lit()
                            ? "stroke-fg"
                            : "stroke-border-strong",
                        { "opacity-25": hovered() !== undefined && !lit() },
                      ]}
                      marker-end={`url(#${id}-${marker()})`}
                    />
                  );
                }}
              </For>
              <For each={props.layout.nodes} keyed={(node) => node.name}>
                {(node) => {
                  const position = () => geometry().steps.get(node().name)!;
                  const fade = () => ({ "opacity-25": dimmed(node().name) });
                  const continues = () =>
                    props.layout.edges.some(
                      (edge) => edge.kind === "next" && edge.from === node().name,
                    );
                  return (
                    <>
                      <Show when={node().entry}>
                        <circle
                          cx={LEFT - 22}
                          cy={position().y + CARD_HEIGHT / 2}
                          r={5}
                          class="fill-fg-muted"
                        />
                        <path
                          d={`M ${LEFT - 17} ${position().y + CARD_HEIGHT / 2} H ${position().x - 1}`}
                          fill="none"
                          stroke-width={1.5}
                          class="stroke-border-strong"
                          marker-end={`url(#${id}-rest)`}
                        />
                      </Show>
                      <Show when={node().completes}>
                        {(() => {
                          const cx = () =>
                            continues()
                              ? position().x + CARD_WIDTH - 18
                              : position().x + CARD_WIDTH + 14;
                          const cy = () =>
                            continues()
                              ? position().y + CARD_HEIGHT + 14
                              : position().y + CARD_HEIGHT / 2;
                          return (
                            <g class={["transition-opacity", fade()]}>
                              <path
                                d={
                                  continues()
                                    ? `M ${cx()} ${position().y + CARD_HEIGHT} V ${cy() - 6}`
                                    : `M ${position().x + CARD_WIDTH} ${cy()} H ${cx() - 6}`
                                }
                                fill="none"
                                stroke-width={1.5}
                                class="stroke-border-strong"
                              />
                              <circle
                                cx={cx()}
                                cy={cy()}
                                r={5.5}
                                fill="none"
                                stroke-width={1.5}
                                class="stroke-fg-muted"
                              />
                              <circle cx={cx()} cy={cy()} r={2.5} class="fill-fg-muted" />
                            </g>
                          );
                        })()}
                      </Show>
                      <Show when={node().selfLoop}>
                        <g class={["transition-opacity", fade()]}>
                          <path
                            d={`M ${position().x + CARD_WIDTH - 40} ${position().y} C ${position().x + CARD_WIDTH - 40} ${position().y - 18} ${position().x + CARD_WIDTH - 2} ${position().y - 18} ${position().x + CARD_WIDTH - 20} ${position().y - 1}`}
                            fill="none"
                            stroke-width={1.5}
                            class={active() === node().name ? "stroke-fg" : "stroke-border-strong"}
                            marker-end={`url(#${id}-${active() === node().name ? "hot" : "rest"})`}
                          />
                          <text
                            x={position().x + CARD_WIDTH - 2}
                            y={position().y - 9}
                            font-size="11"
                            class="fill-fg-subtle font-sans"
                          >
                            repeats
                          </text>
                        </g>
                      </Show>
                    </>
                  );
                }}
              </For>
            </svg>

            <Show when={caption()}>
              {(current) => (
                <div
                  class="absolute text-xs text-fg-subtle"
                  style={{
                    left: `${LEFT}px`,
                    top: `${current().top + 14}px`,
                    width: `${current().first * PITCH - 30}px`,
                  }}
                >
                  <span class="mb-0.5 block font-mono text-[11px] font-semibold tracking-wider text-status-blocked-fg uppercase">
                    Waits on
                  </span>
                  chain types a step needs finished before it runs
                </div>
              )}
            </Show>

            <For each={[...props.layout.waitLabels]}>
              {([stepName, label]) => {
                const position = () => waitLabels().get(stepName)!;
                return (
                  <span
                    class={[
                      "absolute bg-bg px-1 text-[11px] whitespace-nowrap text-status-blocked-fg transition-opacity",
                      { "opacity-25": dimmed(stepName) },
                    ]}
                    style={{
                      left: `${position().left}px`,
                      top: `${position().top}px`,
                    }}
                  >
                    {label}
                  </span>
                );
              }}
            </For>

            <For each={props.layout.nodes} keyed={(node) => node.name}>
              {(node) => {
                const position = () => geometry().steps.get(node().name)!;
                const counts = () => liveCounts(props.counts?.get(node().name));
                const health = () => stepHealth(node());
                const isSelected = () => selected() === node().name;
                const attributes = {
                  href: appHref(typeListHref("/jobs", node().name)),
                  get class() {
                    return [
                      cardClass,
                      isSelected()
                        ? "border-fg ring-1 ring-fg"
                        : linked()?.has(node().name) === true
                          ? "border-fg-muted"
                          : "border-border hover:border-fg-muted",
                      { "opacity-45": dimmed(node().name) },
                    ];
                  },
                  get style() {
                    return {
                      left: `${position().x}px`,
                      top: `${position().y}px`,
                      width: `${CARD_WIDTH}px`,
                      height: `${CARD_HEIGHT}px`,
                    };
                  },
                  get "aria-current"() {
                    return isSelected() ? ("true" as const) : undefined;
                  },
                  get "aria-label"() {
                    return describe(
                      node().name,
                      counts(),
                      "no jobs right now",
                      health(),
                      "open its jobs",
                    );
                  },
                  ...hover(node().name),
                };
                const body = (title: string | undefined) => (
                  <CardBody
                    name={shortName(node().name)}
                    title={title}
                    counts={counts()}
                    idle="no jobs right now"
                    health={health()}
                  />
                );
                return (
                  <Show
                    when={props.selected === undefined}
                    fallback={<a {...attributes}>{body(node().name)}</a>}
                  >
                    <Tooltip openDelay={200} placement="bottom-start">
                      <Tooltip.Trigger as="a" {...attributes}>
                        {body(undefined)}
                      </Tooltip.Trigger>
                      <Tooltip.Portal>
                        <Tooltip.Content class="z-40 max-w-md rounded-xs border border-border bg-surface px-2 py-1.5 text-xs text-fg shadow-lg">
                          <StepSchemas node={node()} />
                        </Tooltip.Content>
                      </Tooltip.Portal>
                    </Tooltip>
                  </Show>
                );
              }}
            </For>

            <For each={props.layout.blockers} keyed={(card) => card.key}>
              {(card) => {
                const position = () => geometry().blockers.get(card().key)!;
                const style = () => ({
                  left: `${position().x}px`,
                  top: `${position().y}px`,
                  width: `${CARD_WIDTH}px`,
                  height: `${CARD_HEIGHT}px`,
                });
                const classes = () => [
                  cardClass,
                  "border-dashed border-status-blocked-dot",
                  { "opacity-45": dimmed(card().key) },
                ];
                const initial = card();
                if (initial.kind === "chain") {
                  const counts = () => liveCounts(props.chainCounts?.get(initial.chainType));
                  const health = () => props.chainHealth?.(initial.chainType);
                  return (
                    <a
                      href={appHref(typeListHref("/chains", initial.chainType))}
                      class={classes()}
                      style={style()}
                      aria-label={describe(
                        `${initial.chainType}, waited on by ${shortName(initial.step)}`,
                        counts(),
                        "nothing running",
                        health(),
                        "open the chain type",
                      )}
                      {...hover(card().key)}
                    >
                      <CardBody
                        name={initial.chainType}
                        title={initial.chainType}
                        counts={counts()}
                        idle="nothing running"
                        health={health()}
                      />
                    </a>
                  );
                }
                if (initial.kind === "input") {
                  const shape = () =>
                    (card() as typeof initial).inputs.map(schemaShape).join(" | ");
                  return (
                    <Tooltip openDelay={300} placement="top">
                      <Tooltip.Trigger
                        as="div"
                        class={classes()}
                        style={style()}
                        tabindex="0"
                        aria-label={`any chain type whose input fits ${shape()}, by input`}
                        {...hover(card().key)}
                      >
                        <CardBody
                          name="any chain type"
                          title="Any chain type whose input fits"
                          counts={[]}
                          idle={shape()}
                          health={{ tone: "note", text: "by input" }}
                        />
                      </Tooltip.Trigger>
                      <Tooltip.Portal>
                        <Tooltip.Content class="z-40 max-w-md rounded-xs border border-border bg-surface px-2 py-1 font-mono text-xs wrap-break-word text-fg shadow-lg">
                          {shape()}
                        </Tooltip.Content>
                      </Tooltip.Portal>
                    </Tooltip>
                  );
                }
                const more = () => card() as typeof initial;
                const attention = () =>
                  more().chainTypes.filter(
                    (chainType) => props.chainNeedsAttention?.(chainType) === true,
                  ).length;
                return (
                  <button
                    type="button"
                    class={[...classes(), "cursor-pointer hover:border-solid"]}
                    style={style()}
                    title={more().chainTypes.join("\n")}
                    aria-label={`Show ${more().chainTypes.length} more chain types ${shortName(more().step)} waits on`}
                    onClick={() => props.onExpandBlockers?.(more().step)}
                    {...hover(card().key)}
                  >
                    <CardBody
                      name={`+${more().chainTypes.length} more`}
                      title={more().chainTypes.join("\n")}
                      counts={[]}
                      idle="show all chain types"
                      health={
                        attention() > 0
                          ? { tone: "failing", text: `${attention()} need attention` }
                          : undefined
                      }
                    />
                  </button>
                );
              }}
            </For>
          </div>
        </div>
        <Show when={overflow().left}>
          <div class="pointer-events-none absolute inset-y-0 left-0 flex w-14 items-center justify-start bg-linear-to-r from-bg to-transparent">
            <button
              type="button"
              aria-label="Scroll steps left"
              class="pointer-events-auto mx-1 size-7 rounded-full border border-border-strong bg-surface text-base leading-none text-fg-muted shadow-sm hover:text-fg"
              onClick={() => {
                scroller.scrollBy({ left: -0.8 * scroller.clientWidth, behavior: "smooth" });
              }}
            >
              ‹
            </button>
          </div>
        </Show>
        <Show when={overflow().right}>
          <div class="pointer-events-none absolute inset-y-0 right-0 flex w-14 items-center justify-end bg-linear-to-l from-bg to-transparent">
            <button
              type="button"
              aria-label="Scroll steps right"
              class="pointer-events-auto mx-1 size-7 rounded-full border border-border-strong bg-surface text-base leading-none text-fg-muted shadow-sm hover:text-fg"
              onClick={() => {
                scroller.scrollBy({ left: 0.8 * scroller.clientWidth, behavior: "smooth" });
              }}
            >
              ›
            </button>
          </div>
        </Show>
      </div>
      <Show
        when={
          props.selected === undefined
            ? undefined
            : props.layout.nodes.find((node) => node.name === active())
        }
      >
        {(node) => (
          <div class="mt-2 h-8.5 text-xs leading-4">
            <StepSchemas node={node()} />
          </div>
        )}
      </Show>
    </>
  );
};

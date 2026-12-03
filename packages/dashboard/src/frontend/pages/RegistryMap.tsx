import { Box, ChoiceChips, Chip } from "@queuert/ui/components";
import { useNavigate, useSearchParams } from "@solidjs/router";
import { For, Show, createEffect, createMemo, createSignal, onSettled } from "solid-js";

import { appHref } from "../base.ts";
import { formatCount } from "../domain/counts.ts";
import { schemaShape } from "../domain/jsonSchema.ts";
import {
  FIT_VIEW,
  MAX_ZOOM,
  MINIMAP_ZOOM,
  type MapView,
  breadcrumbAt,
  chipRect,
  dependencyArc,
  fitLabel,
  interpolateView,
  intersects,
  layerSteps,
  panBy,
  placeSteps,
  projectRect,
  relatedTo,
  stepEdgePath,
  tileDetail,
  viewFromParams,
  viewToParams,
  visibleRect,
  zoomAt,
} from "../domain/mapView.ts";
import { domainOf, isNotInRegistry, ownJobTypeCount } from "../domain/registryGraph.ts";
import {
  type MapLayout,
  type Rect,
  WORLD,
  layoutFocus,
  layoutRegistryMap,
} from "../domain/treemap.ts";
import { scoreTypeName } from "../domain/typeMatch.ts";
import { useRegistryGraph } from "../state/registryGraph.ts";
import { typeListHref } from "./typeData.ts";

type Cause = "failing" | "stranded" | "overdue";

const causeLabels: Record<Cause, string> = {
  failing: "failing",
  stranded: "no live workers",
  overdue: "overdue",
};

const MINIMAP_WIDTH = 180;

let cachedLayout: { key: string; layout: MapLayout } | undefined;

const stepLabel = (jobTypeName: string, chainTypeName: string) =>
  jobTypeName === chainTypeName
    ? undefined
    : jobTypeName.startsWith(`${chainTypeName}.`)
      ? jobTypeName.slice(chainTypeName.length + 1)
      : jobTypeName;

export const RegistryMap = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { graph, descriptions, chainEntries, jobEntries } = useRegistryGraph();
  const [width, setWidth] = createSignal(0);
  const [view, setView] = createSignal<MapView>(FIT_VIEW);
  const [hovered, setHovered] = createSignal<string | undefined>();
  const [hoveredDomain, setHoveredDomain] = createSignal<string | undefined>();
  const [focused, setFocused] = createSignal<string | undefined>();
  const [dragging, setDragging] = createSignal(false);
  let container!: HTMLDivElement;
  let measured!: HTMLDivElement;
  let liveView: MapView = FIT_VIEW;
  let written: string | undefined;
  let frameRequest = 0;
  let commitTimer: ReturnType<typeof setTimeout> | undefined;
  let suppressClick = false;
  let clickedTile: string | undefined;
  const pointers = new Map<number, { x: number; y: number }>();
  let drag: { x: number; y: number; view: MapView; moved: boolean } | undefined;
  let pinch: { distance: number; centre: { x: number; y: number }; view: MapView } | undefined;
  let gestureView: MapView | undefined;

  const narrow = () => width() > 0 && width() < 640;
  const height = () => Math.min(640, Math.max(320, width() * 0.6));
  const area = () => ({ width: width(), height: height() });

  const show = (next: MapView) => {
    liveView = next;
    setView(next);
  };

  const commit = () => {
    clearTimeout(commitTimer);
    const params = viewToParams(liveView);
    written = [params.zoom, params.x, params.y].join(" ");
    setSearchParams(params, { replace: true });
  };

  const commitSoon = () => {
    clearTimeout(commitTimer);
    commitTimer = setTimeout(commit, 250);
  };

  const animateTo = (target: MapView) => {
    cancelAnimationFrame(frameRequest);
    const from = liveView;
    const duration = matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 300;
    const start = performance.now();
    const step = (now: number) => {
      const progress = duration === 0 ? 1 : (now - start) / duration;
      show(interpolateView(from, target, progress));
      if (progress < 1) frameRequest = requestAnimationFrame(step);
      else commit();
    };
    frameRequest = requestAnimationFrame(step);
  };

  createEffect(
    () => [searchParams.zoom, searchParams.x, searchParams.y].join(" "),
    (key) => {
      if (key === written) return;
      written = key;
      cancelAnimationFrame(frameRequest);
      show(viewFromParams(searchParams));
    },
  );

  const anchorOf = (clientX: number, clientY: number) => {
    const bounds = container.getBoundingClientRect();
    return {
      x: (clientX - bounds.left) / Math.max(1, bounds.width),
      y: (clientY - bounds.top) / Math.max(1, bounds.height),
    };
  };

  onSettled(() => {
    const observer = new ResizeObserver(() => setWidth(measured.clientWidth));
    observer.observe(measured);
    setWidth(measured.clientWidth);
    const onWheel = (event: WheelEvent) => {
      if (!(event.ctrlKey || event.metaKey)) return;
      event.preventDefault();
      cancelAnimationFrame(frameRequest);
      show(
        zoomAt(
          liveView,
          Math.exp(
            -Math.max(-50, Math.min(50, event.deltaY * (event.deltaMode === 1 ? 16 : 1))) * 0.005,
          ),
          anchorOf(event.clientX, event.clientY),
          maxZoom(),
        ),
      );
      commitSoon();
    };
    const onGestureStart = (event: Event) => {
      event.preventDefault();
      gestureView = liveView;
    };
    const onGestureChange = (event: Event) => {
      event.preventDefault();
      const gesture = event as Event & { scale: number; clientX: number; clientY: number };
      if (gestureView === undefined || pointers.size >= 2) return;
      cancelAnimationFrame(frameRequest);
      show(
        zoomAt(gestureView, gesture.scale, anchorOf(gesture.clientX, gesture.clientY), maxZoom()),
      );
    };
    const onGestureEnd = (event: Event) => {
      event.preventDefault();
      gestureView = undefined;
      commitSoon();
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      if (!measured.matches(":hover") && !measured.contains(document.activeElement)) return;
      if (measured.contains(document.activeElement)) (document.activeElement as HTMLElement).blur();
      setFocused(undefined);
      if (pinned() !== undefined) pin(undefined);
      else if (openedDomain() !== undefined) openDomain(undefined);
      else animateTo(FIT_VIEW);
    };
    document.addEventListener("keydown", onKeyDown);
    container.addEventListener("wheel", onWheel, { passive: false });
    container.addEventListener("gesturestart", onGestureStart);
    container.addEventListener("gesturechange", onGestureChange);
    container.addEventListener("gestureend", onGestureEnd);
    return () => {
      observer.disconnect();
      document.removeEventListener("keydown", onKeyDown);
      container.removeEventListener("wheel", onWheel);
      container.removeEventListener("gesturestart", onGestureStart);
      container.removeEventListener("gesturechange", onGestureChange);
      container.removeEventListener("gestureend", onGestureEnd);
      cancelAnimationFrame(frameRequest);
      clearTimeout(commitTimer);
    };
  });

  const query = () => (typeof searchParams.q === "string" ? searchParams.q : "");
  const allDependencies = () => searchParams.deps === "all";
  const showing = (): "all" | "problems" | Cause =>
    searchParams.problems === "1"
      ? "problems"
      : typeof searchParams.cause === "string" && Object.hasOwn(causeLabels, searchParams.cause)
        ? (searchParams.cause as Cause)
        : "all";
  const pinned = () => (typeof searchParams.sel === "string" ? searchParams.sel : undefined);
  const openedDomain = () =>
    typeof searchParams.domain === "string"
      ? searchParams.domain === "."
        ? ""
        : searchParams.domain
      : undefined;
  const changeScene = (params: Record<string, string | undefined>, replace: boolean) => {
    cancelAnimationFrame(frameRequest);
    clearTimeout(commitTimer);
    written = "  ";
    show(FIT_VIEW);
    setSearchParams({ ...params, zoom: undefined, x: undefined, y: undefined }, { replace });
  };
  const pin = (name: string | undefined) => {
    if (name !== pinned()) changeScene({ sel: name }, false);
  };
  const openDomain = (name: string | undefined) => {
    if (name === openedDomain() && pinned() === undefined) return;
    changeScene({ domain: name === "" ? "." : name, sel: undefined }, false);
  };

  const chainTypes = createMemo(() => {
    const current = graph();
    if (current === undefined) return [];
    return [...current.chainTypes.values()]
      .filter((chain) => !isNotInRegistry(current, chain.name))
      .map((chain) => {
        const members = chain.described ? chain.jobTypes : [chain.name];
        const entries = members.flatMap((member) => {
          const entry = jobEntries().get(member);
          return entry === undefined ? [] : [{ member, entry }];
        });
        const chainEntry = chainEntries().get(chain.name);
        const causes = new Set<Cause>();
        if (
          entries.some(({ entry }) =>
            entry.health.some((health) => health.health === "failing" && health.count.count > 0),
          )
        ) {
          causes.add("failing");
        }
        if (entries.some(({ entry }) => entry.workers?.stranded === true)) causes.add("stranded");
        if (
          chainEntry?.health.some((health) => health.health === "overdue" && health.count.count > 0)
        ) {
          causes.add("overdue");
        }
        const steps = chain.described
          ? chain.jobTypes.map((member) => {
              const entry = jobEntries().get(member);
              const failing =
                entry !== undefined &&
                (entry.workers?.stranded === true ||
                  entry.health.some(
                    (health) => health.health === "failing" && health.count.count > 0,
                  ));
              const blocked =
                (entry?.counts.find((count) => count.status === "blocked")?.count.count ?? 0) > 0;
              return {
                name: member,
                label: member.startsWith(`${chain.name}.`)
                  ? member.slice(chain.name.length + 1)
                  : chain.domain !== "" && domainOf(member) === chain.domain
                    ? member.slice(chain.domain.length + 1)
                    : member,
                next: descriptions().get(member)?.continueWith ?? [],
                input: `in  ${schemaShape(descriptions().get(member)?.input ?? true)}`,
                output: `out ${(descriptions().get(member)?.output ?? null) === null ? "continues" : schemaShape(descriptions().get(member)!.output!)}`,
                state: failing ? ("failing" as const) : blocked ? ("blocked" as const) : undefined,
              };
            })
          : [];
        return {
          chain,
          causes,
          running: chainEntry?.counts.find((count) => count.status === "running")?.count,
          steps,
          layers: layerSteps(steps),
          typesWidth: Math.max(
            0,
            ...steps.map(
              (step) =>
                Math.max(
                  step.label.length * 6.4,
                  step.input.length * 5.8,
                  step.output.length * 5.8,
                ) + 12,
            ),
          ),
          matches:
            query() === "" ||
            [chain.name, ...members].some((name) => scoreTypeName(name, query()) !== undefined),
        };
      });
  });

  const byName = createMemo(
    () => new Map(chainTypes().map((chainType) => [chainType.chain.name, chainType])),
  );

  const health = (
    chainType: ReturnType<typeof chainTypes>[number],
  ): "attention" | "overdue" | "waits" | undefined => {
    if (chainType.causes.has("failing") || chainType.causes.has("stranded")) return "attention";
    if (chainType.causes.has("overdue")) return "overdue";
    return chainType.chain.waitsOn.some((wait) => {
      const blocker = byName().get(wait.chainType);
      return (
        blocker !== undefined && (blocker.causes.has("failing") || blocker.causes.has("stranded"))
      );
    })
      ? "waits"
      : undefined;
  };

  const filteredOut = (chainType: ReturnType<typeof chainTypes>[number]) => {
    if (!chainType.matches) return true;
    const active = showing();
    if (active === "problems") return chainType.causes.size === 0;
    return active !== "all" && !chainType.causes.has(active);
  };

  const shown = createMemo(() => {
    const domain = openedDomain();
    return chainTypes().filter(
      (chainType) =>
        !filteredOut(chainType) && (domain === undefined || chainType.chain.domain === domain),
    );
  });

  const focusTarget = createMemo(() => {
    const name = pinned();
    const chainType = name === undefined ? undefined : byName().get(name);
    if (chainType === undefined) return undefined;
    const waitsOn = [...new Set(chainType.chain.waitsOn.map((wait) => wait.chainType))].filter(
      (other) => other !== chainType.chain.name && byName().has(other),
    );
    const unblocks = [
      ...new Set(chainType.chain.unblocks.map((unblock) => unblock.chainType)),
    ].filter(
      (other) => other !== chainType.chain.name && byName().has(other) && !waitsOn.includes(other),
    );
    return { chainType, waitsOn, unblocks };
  });

  const layoutInput = createMemo(
    ():
      | { key: string; focus: Parameters<typeof layoutFocus>[0] }
      | { key: string; chainTypes: Parameters<typeof layoutRegistryMap>[0] }
      | undefined => {
      const current = graph();
      if (current === undefined) return undefined;
      const target = focusTarget();
      if (target !== undefined) {
        const focus = {
          name: target.chainType.chain.name,
          waitsOn: target.waitsOn,
          unblocks: target.unblocks,
        };
        return { key: JSON.stringify(focus), focus };
      }
      const items = shown().map(({ chain }) => ({
        name: chain.name,
        domain: chain.domain,
        weight: Math.sqrt(ownJobTypeCount(current, chain.name)),
      }));
      return { key: JSON.stringify(items), chainTypes: items };
    },
    { equals: (previous, next) => previous?.key === next?.key },
  );

  const layout = createMemo(() => {
    const input = layoutInput();
    if (input === undefined) return undefined;
    if (cachedLayout?.key !== input.key) {
      cachedLayout = {
        key: input.key,
        layout: "focus" in input ? layoutFocus(input.focus) : layoutRegistryMap(input.chainTypes),
      };
    }
    return cachedLayout.layout;
  });

  const maxZoom = createMemo(() =>
    Math.min(
      MAX_ZOOM,
      Math.max(
        1,
        ...[...(layout()?.tiles.values() ?? [])].map((tile) =>
          Math.min(WORLD.width / tile.width, WORLD.height / tile.height),
        ),
      ),
    ),
  );

  const dependencies = createMemo(() => {
    const tiles = layout()?.tiles;
    if (tiles === undefined) return [];
    const seen = new Set<string>();
    return chainTypes().flatMap(({ chain }) =>
      chain.waitsOn.flatMap((wait) => {
        const key = `${wait.chainType}>${chain.name}>${wait.jobType}`;
        if (!tiles.has(wait.chainType) || seen.has(key)) return [];
        seen.add(key);
        return [{ key, from: wait.chainType, to: chain.name, step: wait.jobType }];
      }),
    );
  });

  const notInRegistry = () => {
    const current = graph();
    if (current === undefined) return [];
    return [...current.chainTypes.keys()].filter((name) => isNotInRegistry(current, name));
  };

  const causeCounts = () =>
    (Object.keys(causeLabels) as Cause[]).map((cause) => ({
      cause,
      count: chainTypes().filter((chainType) => chainType.causes.has(cause)).length,
    }));

  const focus = createMemo(() => {
    const current = focusTarget()?.chainType.chain.name;
    if (current !== undefined) return { label: current, names: new Set([current]) };
    const tile = hovered();
    if (tile !== undefined) return { label: tile, names: new Set([tile]) };
    const domain = hoveredDomain();
    if (domain !== undefined) {
      return {
        label: domain || "other",
        names: new Set(
          chainTypes()
            .filter((chainType) => chainType.chain.domain === domain)
            .map((chainType) => chainType.chain.name),
        ),
      };
    }
    const name = focused();
    return name === undefined ? undefined : { label: name, names: new Set([name]) };
  });
  const showAll = () => allDependencies();

  const related = createMemo(() => {
    const current = focus();
    return current === undefined ? undefined : relatedTo(dependencies(), current.names);
  });

  const metaOf = (chainType: ReturnType<typeof chainTypes>[number]) => {
    const state = health(chainType);
    const base = `${chainType.running === undefined ? "0" : formatCount(chainType.running)} running`;
    return state === "attention"
      ? `${base} · ${chainType.causes.has("failing") ? "failing" : "no live workers"}`
      : state === "overdue"
        ? `${base} · overdue`
        : state === "waits"
          ? `${base} · waits on failing`
          : base;
  };

  const frame = createMemo(() => {
    const map = layout();
    const size = area();
    const current = view();
    if (map === undefined || size.width === 0 || narrow()) return undefined;
    const headed = new Set(
      map.domains.filter((domain) => domain.header !== undefined).map((domain) => domain.name),
    );
    const tiles = chainTypes().flatMap((chainType) => {
      const world = map.tiles.get(chainType.chain.name);
      if (world === undefined) return [];
      const rect = projectRect(current, size, world);
      if (!intersects(rect, size)) return [];
      const { chain } = chainType;
      const placed = chain.described
        ? placeSteps(chainType.layers.columns, rect, chainType.typesWidth)
        : undefined;
      return [
        {
          chainType,
          rect,
          detail: tileDetail(rect),
          steps: chainType.steps.length > 1 || placed?.types === true ? placed : undefined,
          state: health(chainType),
          label:
            headed.has(chain.domain) &&
            chain.domain !== "" &&
            chain.name.length > chain.domain.length + 1
              ? chain.name.slice(chain.domain.length + 1)
              : chain.name,
          meta: metaOf(chainType),
        },
      ];
    });
    const folds = map.folds.flatMap((fold) => {
      const rect = projectRect(current, size, fold.rect);
      return intersects(rect, size) ? [{ ...fold, rect }] : [];
    });
    const domains = map.domains.flatMap((domain) => {
      const rect = projectRect(current, size, domain.rect);
      return domain.header !== undefined && intersects(rect, size) && rect.width > 30
        ? [{ name: domain.name, rect }]
        : [];
    });
    const captions = map.captions.map((caption) => {
      const rect = projectRect(current, size, { x: caption.x, y: caption.y, width: 0, height: 0 });
      return { label: caption.label, x: rect.x + 2, y: rect.y };
    });
    return { map, size, view: current, tiles, folds, domains, captions };
  });

  const overlay = createMemo(() => {
    const current = frame();
    if (current === undefined) return { arcs: [], chips: [] };
    const nodes = new Map(
      current.tiles.map((tile) => [tile.chainType.chain.name, tile.steps?.nodes]),
    );
    const names = focus()?.names;
    const arcs: { key: string; path: string; faint: boolean; x: number; y: number }[] = [];
    const chips: { key: string; label: string; rect: Rect; target: string }[] = [];
    const incoming = new Map<
      string,
      {
        x: number;
        y: number;
        side: "left" | "right" | "top" | "bottom";
        waiting: string;
        from: string[];
      }
    >();
    const outgoing = new Map<string, { tile: Rect; to: { name: string; step: string }[] }>();
    for (const dependency of dependencies()) {
      const touches =
        names !== undefined && (names.has(dependency.from) || names.has(dependency.to));
      if (!showAll() && !touches) continue;
      const fromWorld = current.map.tiles.get(dependency.from);
      const toWorld = current.map.tiles.get(dependency.to);
      if (fromWorld === undefined || toWorld === undefined) continue;
      const fromTile = projectRect(current.view, current.size, fromWorld);
      const arc = dependencyArc(
        fromTile,
        {
          tile: projectRect(current.view, current.size, toWorld),
          node: nodes.get(dependency.to)?.get(dependency.step),
        },
        current.size,
        focusTarget() === undefined ? "top" : "side",
      );
      if (arc === undefined) continue;
      arcs.push({
        key: dependency.key,
        path: arc.path,
        faint: names !== undefined && !touches,
        x: arc.source.x,
        y: arc.source.y,
      });
      if (arc.target.inView && !arc.source.inView) {
        const spot = `${dependency.to}:${dependency.step}:${arc.target.side}`;
        const entry = incoming.get(spot) ?? {
          x: arc.target.x,
          y: arc.target.y,
          side: arc.target.side,
          waiting: dependency.to,
          from: [],
        };
        if (!entry.from.includes(dependency.from)) entry.from.push(dependency.from);
        incoming.set(spot, entry);
      }
      if (arc.source.inView && !arc.target.inView) {
        const entry = outgoing.get(dependency.from) ?? { tile: fromTile, to: [] };
        entry.to.push({ name: dependency.to, step: dependency.step });
        outgoing.set(dependency.from, entry);
      }
    }
    for (const [spot, entry] of incoming) {
      const label =
        entry.from.length === 1 ? `← ${entry.from[0]}` : `← ${entry.from.length} chain types`;
      const offset = (label.length * 6.4 + 12) / 2 + 6;
      chips.push({
        key: `${spot}<`,
        label,
        rect: chipRect(
          {
            x:
              entry.side === "left"
                ? entry.x - offset
                : entry.side === "right"
                  ? entry.x + offset
                  : entry.x,
            y: entry.side === "bottom" ? entry.y + 18 : entry.y - 18,
          },
          label,
          current.size,
        ),
        target: entry.from.length === 1 ? entry.from[0] : entry.waiting,
      });
    }
    for (const [from, entry] of outgoing) {
      const targets = [...new Set(entry.to.map((to) => to.name))];
      const step =
        entry.to.length === 1 ? stepLabel(entry.to[0].step, entry.to[0].name) : undefined;
      const label =
        targets.length === 1
          ? `→ ${targets[0]}${step === undefined ? "" : ` · ${step}`}`
          : `→ ${targets.length} chain types`;
      chips.push({
        key: `${from}>`,
        label,
        rect: chipRect(
          { x: entry.tile.x + entry.tile.width / 2, y: entry.tile.y + 46 },
          label,
          current.size,
        ),
        target: targets.length === 1 ? targets[0] : from,
      });
    }
    return { arcs, chips };
  });

  const crumbs = createMemo((): { domain: string | undefined; chainType: string | undefined } => {
    const target = focusTarget();
    if (target !== undefined) {
      return { domain: target.chainType.chain.domain, chainType: target.chainType.chain.name };
    }
    const map = layout();
    const atView =
      map === undefined ? { domain: undefined, chainType: undefined } : breadcrumbAt(view(), map);
    const opened = openedDomain();
    return opened === undefined ? atView : { domain: opened, chainType: atView.chainType };
  });

  const zoomBy = (factor: number) => {
    animateTo(zoomAt(liveView, factor, { x: 0.5, y: 0.5 }, maxZoom()));
  };

  const selection = createMemo(() => {
    const name = focusTarget()?.chainType.chain.name ?? hovered() ?? focused();
    return name === undefined ? undefined : byName().get(name);
  });

  const emptyMessage = () =>
    query() === "" && showing() === "problems"
      ? "Nothing needs attention."
      : query() === "" && showing() !== "all"
        ? `No chain types are ${causeLabels[showing() as Cause]}.`
        : "No chain types match the filter.";

  const listGroups = createMemo((): { label: string | undefined; names: string[] }[] => {
    const target = focusTarget();
    if (target !== undefined) {
      return [
        ...(target.waitsOn.length > 0 ? [{ label: "Waits on", names: target.waitsOn }] : []),
        { label: undefined, names: [target.chainType.chain.name] },
        ...(target.unblocks.length > 0 ? [{ label: "Unblocks", names: target.unblocks }] : []),
      ];
    }
    const groups = new Map<string, string[]>();
    for (const chainType of shown()) {
      const names = groups.get(chainType.chain.domain) ?? [];
      names.push(chainType.chain.name);
      groups.set(chainType.chain.domain, names);
    }
    return [...groups]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([domain, names]) => ({ label: domain || "other", names }));
  });

  return (
    <Box
      title={`Chain map · ${
        query() === "" && showing() === "all" && openedDomain() === undefined
          ? chainTypes().length
          : `${shown().length} of ${chainTypes().length}`
      }`}
      class="mb-6"
      actions={
        <input
          type="search"
          aria-label="Filter chain and job types"
          placeholder="Filter…"
          class="h-6 w-40 rounded-xs border border-border bg-surface px-2 font-mono text-xs"
          value={query()}
          onInput={(event) => {
            changeScene({ q: event.currentTarget.value || undefined, sel: undefined }, true);
          }}
        />
      }
    >
      <div class="mb-3">
        <ChoiceChips
          label="Show"
          value={showing()}
          options={[
            { value: "all", label: "All" },
            { value: "problems", label: "Problems" },
            ...causeCounts()
              .filter((entry) => entry.count > 0)
              .map((entry) => ({
                value: entry.cause,
                label: causeLabels[entry.cause],
                badge: String(entry.count),
              })),
          ]}
          onChange={(value) => {
            changeScene(
              {
                problems: value === "problems" ? "1" : undefined,
                cause: value === "all" || value === "problems" ? undefined : value,
                sel: undefined,
              },
              true,
            );
          }}
        />
      </div>

      <div class="mb-2 flex flex-wrap items-center gap-2 text-xs text-fg-muted">
        <nav aria-label="Map position" class="min-w-0 truncate font-mono">
          <Show
            when={view().zoom > 1.01 || pinned() !== undefined || openedDomain() !== undefined}
            fallback={
              <span>
                <span class="text-fg">All chain types</span> · {shown().length}
              </span>
            }
          >
            <button
              type="button"
              class="text-accent-fg hover:underline"
              onClick={() => {
                if (pinned() === undefined && openedDomain() === undefined) animateTo(FIT_VIEW);
                else changeScene({ sel: undefined, domain: undefined }, false);
              }}
            >
              All chain types
            </button>
          </Show>
          <Show when={crumbs().domain !== undefined}>
            {" › "}
            <Show
              when={crumbs().chainType !== undefined || openedDomain() !== crumbs().domain}
              fallback={
                <span class="text-fg">{crumbs().domain === "" ? "other" : crumbs().domain}</span>
              }
            >
              <button
                type="button"
                class="text-accent-fg hover:underline"
                onClick={() => {
                  openDomain(crumbs().domain ?? "");
                }}
              >
                {crumbs().domain === "" ? "other" : crumbs().domain}
              </button>
            </Show>
          </Show>
          <Show when={crumbs().chainType}>
            {(chainType) => <span class="text-fg">{` › ${chainType()}`}</span>}
          </Show>
        </nav>
        <span class="flex-1" />
        <Show when={!narrow()}>
          <span class="hidden text-fg-subtle lg:inline">
            Pinch or ⌘/Ctrl + scroll to zoom · drag to pan · click a domain to open it · click a
            chain type to focus it, double-click to open its chains
          </span>
          <label class="inline-flex cursor-pointer items-center gap-1.5 select-none">
            <input
              type="checkbox"
              checked={allDependencies()}
              onChange={(event) => {
                setSearchParams(
                  { deps: event.currentTarget.checked ? "all" : undefined },
                  { replace: true },
                );
              }}
            />
            All dependencies
          </label>
          <span class="inline-flex gap-2">
            <button
              type="button"
              aria-label="Zoom out"
              title="Zoom out"
              class="h-6 w-7 rounded-xs border border-border bg-surface text-fg hover:border-border-strong"
              onClick={() => {
                zoomBy(1 / 1.8);
              }}
            >
              −
            </button>
            <button
              type="button"
              aria-label="Zoom in"
              title="Zoom in"
              class="h-6 w-7 rounded-xs border border-border bg-surface text-fg hover:border-border-strong"
              onClick={() => {
                zoomBy(1.8);
              }}
            >
              +
            </button>
            <button
              type="button"
              class="h-6 rounded-xs border border-border bg-surface px-2 text-fg hover:border-border-strong"
              onClick={() => {
                animateTo(FIT_VIEW);
              }}
            >
              Fit
            </button>
          </span>
        </Show>
      </div>

      <div
        ref={(element) => {
          measured = element;
        }}
      >
        <Show when={narrow()}>
          <div class="max-h-[480px] overflow-y-auto rounded-xs border border-border bg-bg">
            <Show
              when={listGroups().length > 0}
              fallback={
                <p class="px-3 py-6 text-center text-xs text-fg-subtle">{emptyMessage()}</p>
              }
            >
              <For each={listGroups()}>
                {(group) => (
                  <div>
                    <Show when={group.label}>
                      {(label) => (
                        <p class="border-b border-border bg-surface-2 px-2 py-1 font-mono text-[11px] font-semibold tracking-wider text-fg-muted uppercase">
                          {label()}
                        </p>
                      )}
                    </Show>
                    <For each={group.names}>
                      {(name) => {
                        const chainType = () => byName().get(name)!;
                        return (
                          <button
                            type="button"
                            aria-pressed={pinned() === name ? "true" : "false"}
                            class={[
                              "flex w-full min-w-0 items-baseline gap-2 border-b border-l-[3px] border-b-border px-2 py-1.5 text-left",
                              health(chainType()) === "attention"
                                ? "border-l-error-dot"
                                : health(chainType()) === "overdue"
                                  ? "border-l-status-pending-dot"
                                  : health(chainType()) === "waits"
                                    ? "border-l-status-blocked-dot"
                                    : "border-l-transparent",
                              pinned() === name ? "bg-surface-2" : "bg-surface",
                            ]}
                            onClick={() => {
                              pin(pinned() === name ? undefined : name);
                            }}
                          >
                            <span class="min-w-0 flex-1 truncate font-mono text-xs text-fg">
                              {name}
                            </span>
                            <span class="shrink-0 text-[11px] text-fg-muted">
                              {metaOf(chainType())}
                            </span>
                          </button>
                        );
                      }}
                    </For>
                  </div>
                )}
              </For>
            </Show>
          </div>
        </Show>

        <div
          class={[
            "relative w-full overflow-hidden rounded-xs border border-border bg-bg select-none",
            dragging() ? "cursor-grabbing" : view().zoom > 1.01 ? "cursor-grab" : undefined,
            narrow() ? "hidden" : undefined,
          ]}
          style={{
            height: `${height()}px`,
            "touch-action": view().zoom > 1.01 ? "none" : "pan-y",
          }}
          ref={(element) => {
            container = element;
          }}
          onClick={(event) => {
            if (suppressClick || event.detail > 1) return;
            clickedTile = undefined;
            pin(undefined);
          }}
          onDblClick={() => {
            if (clickedTile !== undefined) navigate(appHref(typeListHref("/chains", clickedTile)));
          }}
          onPointerDown={(event) => {
            suppressClick = false;
            if (event.pointerType === "mouse" && event.button !== 0) return;
            const bounds = container.getBoundingClientRect();
            pointers.set(event.pointerId, {
              x: event.clientX - bounds.left,
              y: event.clientY - bounds.top,
            });
            if (pointers.size === 2) {
              const [first, second] = [...pointers.values()];
              pinch = {
                distance: Math.max(1, Math.hypot(first.x - second.x, first.y - second.y)),
                centre: { x: (first.x + second.x) / 2, y: (first.y + second.y) / 2 },
                view: liveView,
              };
              drag = undefined;
            } else if (pointers.size === 1) {
              drag = {
                x: event.clientX,
                y: event.clientY,
                view: liveView,
                moved: false,
              };
            }
          }}
          onPointerMove={(event) => {
            if (!pointers.has(event.pointerId)) return;
            const bounds = container.getBoundingClientRect();
            pointers.set(event.pointerId, {
              x: event.clientX - bounds.left,
              y: event.clientY - bounds.top,
            });
            if (pinch !== undefined && pointers.size >= 2) {
              const [first, second] = [...pointers.values()];
              const centre = { x: (first.x + second.x) / 2, y: (first.y + second.y) / 2 };
              cancelAnimationFrame(frameRequest);
              suppressClick = true;
              show(
                panBy(
                  zoomAt(
                    pinch.view,
                    Math.hypot(first.x - second.x, first.y - second.y) / pinch.distance,
                    { x: pinch.centre.x / bounds.width, y: pinch.centre.y / bounds.height },
                    maxZoom(),
                  ),
                  {
                    x: (centre.x - pinch.centre.x) / bounds.width,
                    y: (centre.y - pinch.centre.y) / bounds.height,
                  },
                ),
              );
              return;
            }
            if (drag === undefined || drag.view.zoom <= 1.01) return;
            const deltaX = event.clientX - drag.x;
            const deltaY = event.clientY - drag.y;
            if (!drag.moved && Math.abs(deltaX) + Math.abs(deltaY) > 3) {
              drag.moved = true;
              suppressClick = true;
              setDragging(true);
              setHovered(undefined);
              setHoveredDomain(undefined);
              container.setPointerCapture(event.pointerId);
            }
            if (drag.moved) {
              cancelAnimationFrame(frameRequest);
              show(panBy(drag.view, { x: deltaX / bounds.width, y: deltaY / bounds.height }));
            }
          }}
          onPointerUp={(event) => {
            if (!pointers.delete(event.pointerId)) return;
            if (suppressClick) commit();
            if (pointers.size < 2) pinch = undefined;
            if (pointers.size === 0) {
              drag = undefined;
              setDragging(false);
            }
          }}
          onPointerCancel={(event) => {
            if (!pointers.delete(event.pointerId)) return;
            if (suppressClick) commit();
            if (pointers.size < 2) pinch = undefined;
            if (pointers.size === 0) {
              drag = undefined;
              setDragging(false);
            }
          }}
        >
          <Show when={frame()}>
            {(current) => (
              <svg
                class="absolute inset-0"
                width={current().size.width}
                height={current().size.height}
                aria-label="Map of chain types"
              >
                <defs>
                  <marker
                    id="registry-map-dependency"
                    viewBox="0 0 8 8"
                    refX="7"
                    refY="4"
                    markerWidth="7"
                    markerHeight="7"
                    orient="auto"
                  >
                    <path d="M0,0 L8,4 L0,8 z" class="fill-status-blocked-dot" />
                  </marker>
                  <marker
                    id="registry-map-continuation"
                    viewBox="0 0 8 8"
                    refX="7"
                    refY="4"
                    markerWidth="5"
                    markerHeight="5"
                    orient="auto"
                  >
                    <path d="M0,0 L8,4 L0,8 z" class="fill-border-strong" />
                  </marker>
                </defs>

                <For each={current().tiles} keyed={(tile) => tile.chainType.chain.name}>
                  {(tile) => {
                    const name = () => tile().chainType.chain.name;
                    const dimmed = () => {
                      const near = related();
                      return near !== undefined && !near.has(name());
                    };
                    return (
                      <g
                        role="button"
                        tabindex="0"
                        aria-label={`${name()}, ${tile().meta}`}
                        aria-pressed={pinned() === name() ? "true" : "false"}
                        class={["cursor-pointer outline-none", dimmed() ? "opacity-30" : undefined]}
                        onPointerEnter={(event) => {
                          if (event.pointerType === "mouse" && drag?.moved !== true) {
                            setHovered(name());
                          }
                        }}
                        onPointerLeave={() => {
                          if (hovered() === name()) setHovered(undefined);
                        }}
                        onFocus={(event) => {
                          if (event.currentTarget.matches(":focus-visible")) setFocused(name());
                        }}
                        onBlur={() => {
                          if (focused() === name()) setFocused(undefined);
                        }}
                        onClick={(event) => {
                          event.stopPropagation();
                          if (suppressClick || event.detail > 1) return;
                          clickedTile = name();
                          pin(pinned() === name() ? undefined : name());
                        }}
                        onKeyDown={(event) => {
                          if (event.key !== "Enter" && event.key !== " ") return;
                          event.preventDefault();
                          pin(pinned() === name() ? undefined : name());
                        }}
                      >
                        <title>
                          {`${name()}${tile().chainType.causes.size > 0 ? ` · ${[...tile().chainType.causes].map((cause) => causeLabels[cause]).join(", ")}` : ""}`}
                        </title>
                        <rect
                          x={tile().rect.x}
                          y={tile().rect.y}
                          width={Math.max(0, tile().rect.width)}
                          height={Math.max(0, tile().rect.height)}
                          rx="2"
                          stroke-width={pinned() === name() || focused() === name() ? 2 : 1}
                          class={[
                            "fill-surface",
                            focused() === name()
                              ? "stroke-accent"
                              : pinned() === name()
                                ? "stroke-fg"
                                : hovered() === name()
                                  ? "stroke-fg-muted"
                                  : "stroke-border",
                          ]}
                        />
                        <Show when={tile().state}>
                          {(status) => (
                            <rect
                              x={tile().rect.x}
                              y={tile().rect.y}
                              width={Math.min(3, tile().rect.width)}
                              height={Math.max(0, tile().rect.height)}
                              class={[
                                "pointer-events-none",
                                status() === "attention"
                                  ? "fill-error-dot"
                                  : status() === "overdue"
                                    ? "fill-status-pending-dot"
                                    : "fill-status-blocked-dot",
                              ]}
                            />
                          )}
                        </Show>
                        <Show when={tile().steps}>
                          {(placed) => (
                            <g class="pointer-events-none">
                              <For each={tile().chainType.layers.edges}>
                                {(edge) => (
                                  <path
                                    d={stepEdgePath(
                                      edge.kind,
                                      placed().nodes.get(edge.from)!,
                                      placed().nodes.get(edge.to)!,
                                    )}
                                    class="fill-none stroke-border-strong"
                                    stroke-width="1.2"
                                    marker-end="url(#registry-map-continuation)"
                                  />
                                )}
                              </For>
                              <For each={tile().chainType.steps}>
                                {(step) => {
                                  const node = () => placed().nodes.get(step.name)!;
                                  return (
                                    <>
                                      <rect
                                        x={node().x}
                                        y={node().y}
                                        width={node().width}
                                        height={node().height}
                                        rx="2"
                                        stroke-width={step.state === undefined ? 1 : 1.5}
                                        class={
                                          step.state === "failing"
                                            ? "fill-error-bg stroke-error-dot"
                                            : step.state === "blocked"
                                              ? "fill-status-blocked-bg stroke-status-blocked-dot"
                                              : "fill-surface-2 stroke-border-strong"
                                        }
                                      />
                                      <Show
                                        when={placed().labels && tile().chainType.steps.length > 1}
                                      >
                                        <text
                                          class="fill-fg font-mono text-[10.5px]"
                                          x={node().x + 5}
                                          y={
                                            placed().types
                                              ? node().y + 14
                                              : node().y + node().height / 2 + 3.5
                                          }
                                        >
                                          {fitLabel(step.label, node().width - 8, 6.4)}
                                        </text>
                                      </Show>
                                      <Show when={placed().types}>
                                        <text
                                          class="fill-fg-muted font-mono text-[9.5px]"
                                          x={node().x + 5}
                                          y={
                                            node().y + (tile().chainType.steps.length > 1 ? 29 : 21)
                                          }
                                        >
                                          {fitLabel(step.input, node().width - 8, 5.8)}
                                        </text>
                                        <text
                                          class="fill-fg-muted font-mono text-[9.5px]"
                                          x={node().x + 5}
                                          y={
                                            node().y + (tile().chainType.steps.length > 1 ? 43 : 35)
                                          }
                                        >
                                          {fitLabel(step.output, node().width - 8, 5.8)}
                                        </text>
                                      </Show>
                                    </>
                                  );
                                }}
                              </For>
                            </g>
                          )}
                        </Show>
                      </g>
                    );
                  }}
                </For>

                <For each={current().folds} keyed={(fold) => `${fold.domain}+`}>
                  {(fold) => (
                    <g
                      role="button"
                      tabindex="0"
                      aria-label={`${fold().names.length} more chain types in ${fold().domain || "other"}`}
                      class="cursor-pointer outline-none"
                      onClick={(event) => {
                        event.stopPropagation();
                        if (!suppressClick) openDomain(fold().domain);
                      }}
                      onKeyDown={(event) => {
                        if (event.key !== "Enter" && event.key !== " ") return;
                        event.preventDefault();
                        openDomain(fold().domain);
                      }}
                    >
                      <title>{fold().names.join("\n")}</title>
                      <rect
                        x={fold().rect.x}
                        y={fold().rect.y}
                        width={Math.max(0, fold().rect.width)}
                        height={Math.max(0, fold().rect.height)}
                        rx="2"
                        stroke-dasharray="4 3"
                        class="fill-surface-2 stroke-border-strong"
                      />
                      <Show when={tileDetail(fold().rect).name}>
                        <text
                          class="fill-fg-muted font-mono text-[11.5px]"
                          x={fold().rect.x + 8}
                          y={fold().rect.y + 14}
                        >
                          {fitLabel(`+${fold().names.length} types`, fold().rect.width - 14, 6.9)}
                        </text>
                      </Show>
                    </g>
                  )}
                </For>

                <For each={current().captions}>
                  {(caption) => (
                    <text
                      class="pointer-events-none fill-fg-muted font-mono text-[11px] font-semibold tracking-wider uppercase"
                      x={caption.x}
                      y={caption.y}
                    >
                      {caption.label}
                    </text>
                  )}
                </For>

                <g class="pointer-events-none">
                  <For each={overlay().arcs} keyed={(arc) => arc.key}>
                    {(arc) => (
                      <g class={arc().faint ? "opacity-45" : undefined}>
                        <path
                          d={arc().path}
                          class="fill-none stroke-status-blocked-dot"
                          stroke-width="1.6"
                          stroke-dasharray="5 3"
                          marker-end="url(#registry-map-dependency)"
                        />
                        <circle cx={arc().x} cy={arc().y} r="3" class="fill-status-blocked-dot" />
                      </g>
                    )}
                  </For>
                </g>

                <g class="pointer-events-none">
                  <For each={current().tiles} keyed={(tile) => tile.chainType.chain.name}>
                    {(tile) => (
                      <g
                        class={
                          related() !== undefined && !related()!.has(tile().chainType.chain.name)
                            ? "opacity-30"
                            : undefined
                        }
                        stroke-width="3"
                        stroke-linejoin="round"
                        style={{ "paint-order": "stroke" }}
                      >
                        <Show when={tile().detail.name}>
                          <text
                            class="fill-fg stroke-surface font-mono text-[11.5px] font-medium"
                            x={tile().rect.x + 8}
                            y={tile().rect.y + 14}
                          >
                            {fitLabel(tile().label, tile().rect.width - 14, 6.9)}
                          </text>
                        </Show>
                        <Show when={tile().detail.meta}>
                          <text
                            class={[
                              "stroke-surface text-[10.5px]",
                              tile().state === "attention"
                                ? "fill-error-fg"
                                : tile().state === "overdue"
                                  ? "fill-status-pending-fg"
                                  : tile().state === "waits"
                                    ? "fill-status-blocked-fg"
                                    : "fill-fg-muted",
                            ]}
                            x={tile().rect.x + 8}
                            y={tile().rect.y + 29}
                          >
                            {fitLabel(tile().meta, tile().rect.width - 14, 5.9)}
                          </text>
                        </Show>
                      </g>
                    )}
                  </For>
                </g>

                <For each={current().domains} keyed={(domain) => domain.name}>
                  {(domain) => {
                    const attention = () =>
                      chainTypes().filter(
                        (chainType) =>
                          chainType.chain.domain === domain().name && chainType.causes.size > 0,
                      ).length;
                    const x = () => Math.max(domain().rect.x + 6, 6);
                    const room = () => domain().rect.x + domain().rect.width - x() - 4;
                    const y = () =>
                      Math.min(
                        Math.max(domain().rect.y + 13, 13),
                        domain().rect.y + domain().rect.height - 4,
                      );
                    return (
                      <g>
                        <Show when={domain().rect.y < 0}>
                          <rect
                            x={Math.max(domain().rect.x, 0)}
                            y={y() - 13}
                            width={Math.max(
                              0,
                              Math.min(
                                domain().rect.x + domain().rect.width,
                                current().size.width,
                              ) - Math.max(domain().rect.x, 0),
                            )}
                            height={18}
                            class="pointer-events-none fill-bg"
                          />
                        </Show>
                        <text
                          role="button"
                          tabindex="0"
                          aria-label={`Open ${domain().name || "other"}`}
                          class="cursor-zoom-in fill-fg-muted font-mono text-[11px] font-semibold tracking-wider uppercase outline-none focus-visible:underline"
                          x={x()}
                          y={y()}
                          onPointerEnter={(event) => {
                            if (event.pointerType === "mouse" && drag?.moved !== true)
                              setHoveredDomain(domain().name);
                          }}
                          onPointerLeave={() => {
                            if (hoveredDomain() === domain().name) setHoveredDomain(undefined);
                          }}
                          onClick={(event) => {
                            event.stopPropagation();
                            if (!suppressClick) openDomain(domain().name);
                          }}
                          onKeyDown={(event) => {
                            if (event.key !== "Enter" && event.key !== " ") return;
                            event.preventDefault();
                            openDomain(domain().name);
                          }}
                        >
                          {fitLabel(domain().name || "other", room(), 7.4)}
                        </text>
                        <Show
                          when={
                            attention() > 0 &&
                            (domain().name || "other").length * 7.6 +
                              10 +
                              `${attention()} need attention`.length * 6 <=
                              room()
                          }
                        >
                          <text
                            class="pointer-events-none fill-error-fg text-[10.5px]"
                            x={x() + (domain().name || "other").length * 7.6 + 10}
                            y={y()}
                          >
                            {attention()} need attention
                          </text>
                        </Show>
                      </g>
                    );
                  }}
                </For>

                <For each={overlay().chips} keyed={(chip) => chip.key}>
                  {(chip) => (
                    <g
                      role="button"
                      tabindex="0"
                      aria-label={`Focus ${chip().target}`}
                      class="cursor-pointer outline-none"
                      onClick={(event) => {
                        event.stopPropagation();
                        if (suppressClick) return;
                        pin(chip().target);
                      }}
                      onKeyDown={(event) => {
                        if (event.key !== "Enter" && event.key !== " ") return;
                        event.preventDefault();
                        pin(chip().target);
                      }}
                    >
                      <rect
                        x={chip().rect.x}
                        y={chip().rect.y}
                        width={chip().rect.width}
                        height={chip().rect.height}
                        rx="2"
                        class="fill-bg stroke-status-blocked-dot"
                      />
                      <text
                        class="fill-status-blocked-fg font-mono text-[10.5px]"
                        x={chip().rect.x + 6}
                        y={chip().rect.y + 12.5}
                      >
                        {chip().label}
                      </text>
                    </g>
                  )}
                </For>
              </svg>
            )}
          </Show>

          <Show when={focusTarget() === undefined && shown().length === 0}>
            <p class="absolute inset-0 flex items-center justify-center text-sm text-fg-subtle">
              {emptyMessage()}
            </p>
          </Show>

          <Show when={view().zoom > MINIMAP_ZOOM && layout()}>
            {(map) => {
              const minimapHeight = () => (MINIMAP_WIDTH * height()) / Math.max(1, width());
              const scaleX = MINIMAP_WIDTH / WORLD.width;
              const scaleY = () => minimapHeight() / WORLD.height;
              return (
                <svg
                  class="absolute right-2.5 bottom-2.5 cursor-pointer rounded-xs border border-border-strong bg-surface"
                  width={MINIMAP_WIDTH}
                  height={minimapHeight()}
                  aria-label="Overview of the map; click to move there"
                  onPointerDown={(event) => {
                    event.stopPropagation();
                    const bounds = event.currentTarget.getBoundingClientRect();
                    animateTo({
                      zoom: liveView.zoom,
                      x: (event.clientX - bounds.left) / scaleX,
                      y: (event.clientY - bounds.top) / scaleY(),
                    });
                  }}
                  onClick={(event) => {
                    event.stopPropagation();
                  }}
                >
                  <For
                    each={
                      map().domains.length > 0
                        ? map().domains.map((domain) => domain.rect)
                        : [...map().tiles.values()]
                    }
                  >
                    {(rect) => (
                      <rect
                        x={rect.x * scaleX}
                        y={rect.y * scaleY()}
                        width={rect.width * scaleX}
                        height={rect.height * scaleY()}
                        class="fill-surface-2 stroke-border-strong"
                        stroke-width="0.5"
                      />
                    )}
                  </For>
                  <For each={chainTypes().filter((chainType) => health(chainType) === "attention")}>
                    {(chainType) => (
                      <Show when={map().tiles.get(chainType.chain.name)}>
                        {(rect) => (
                          <rect
                            x={rect().x * scaleX}
                            y={rect().y * scaleY()}
                            width={Math.max(1.5, rect().width * scaleX)}
                            height={Math.max(1.5, rect().height * scaleY())}
                            class="fill-error-dot opacity-70"
                          />
                        )}
                      </Show>
                    )}
                  </For>
                  <rect
                    x={visibleRect(view()).x * scaleX}
                    y={visibleRect(view()).y * scaleY()}
                    width={visibleRect(view()).width * scaleX}
                    height={visibleRect(view()).height * scaleY()}
                    class="fill-none stroke-fg"
                    stroke-width="1.5"
                  />
                </svg>
              );
            }}
          </Show>
        </div>
      </div>

      <div
        class={[
          "mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-fg-muted",
          narrow() ? "hidden" : undefined,
        ]}
      >
        <span class="inline-flex items-center gap-1.5">
          <span class="h-3 w-[3px] bg-error-dot" />
          needs attention
        </span>
        <span class="inline-flex items-center gap-1.5">
          <span class="h-3 w-[3px] bg-status-pending-dot" />
          overdue
        </span>
        <span class="inline-flex items-center gap-1.5">
          <span class="h-3 w-[3px] bg-status-blocked-dot" />
          waits on a failing chain type
        </span>
        <span class="inline-flex items-center gap-1.5">
          <span class="size-1.5 rounded-full bg-status-blocked-dot" />
          <span class="-ml-1.5 w-5 border-t-[1.5px] border-dashed border-status-blocked-dot" />
          from a chain type to the step that waits for its chains
        </span>
        <span class="inline-flex items-center gap-1.5">
          <span class="h-2.5 w-4 rounded-[2px] border-[1.5px] border-status-blocked-dot bg-status-blocked-bg" />
          step with blocked jobs
        </span>
        <span class="inline-flex items-center gap-1.5">
          <span class="h-2.5 w-4 rounded-[2px] border-[1.5px] border-error-dot bg-error-bg" />
          failing step
        </span>
        <span class="ml-auto font-mono whitespace-nowrap text-fg-subtle tabular-nums">
          {`${view().zoom.toFixed(1)}× · ${
            showAll()
              ? "every dependency in view"
              : focus() !== undefined
                ? (related()?.size ?? 0) > focus()!.names.size
                  ? `dependencies of ${focus()!.label}`
                  : `${focus()!.label} has no dependencies`
                : "hover a tile for its dependencies"
          }`}
        </span>
      </div>

      <Show
        when={selection()}
        fallback={
          shown().length > 0 && (
            <p class="mt-4 border-t border-border pt-4 text-xs text-fg-subtle">
              {narrow()
                ? "Tap a chain type for its health and dependencies."
                : "Hover a chain type for its health and dependencies, click it to focus it, double-click to open its chains."}
            </p>
          )
        }
      >
        {(chainType) => {
          const chain = () => chainType().chain;
          const failingStep = () =>
            chainType().steps.find((step) => step.state === "failing")?.label;
          return (
            <div class="mt-4 grid gap-4 border-t border-border pt-4 md:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)_minmax(0,1fr)_auto]">
              <div class="min-w-0">
                <p class="truncate font-mono text-sm font-medium">{chain().name}</p>
                <p class="mt-1 text-xs">
                  <Show when={chain().described} fallback={<span>names only</span>}>
                    <span>
                      {chain().jobTypes.length === 1
                        ? "1 step"
                        : `${chain().jobTypes.length} steps`}
                    </span>
                  </Show>
                  {" · "}
                  <Show
                    when={health(chainType())}
                    fallback={<span class="text-fg-subtle">healthy</span>}
                  >
                    {(status) => (
                      <span
                        class={
                          status() === "attention"
                            ? "text-error-fg"
                            : status() === "overdue"
                              ? "text-status-pending-fg"
                              : "text-status-blocked-fg"
                        }
                      >
                        {status() === "attention"
                          ? chainType().causes.has("failing")
                            ? failingStep() === undefined
                              ? "failing"
                              : `failing in ${failingStep()}`
                            : "no live workers"
                          : status() === "overdue"
                            ? "overdue"
                            : "waits on a failing chain type"}
                      </span>
                    )}
                  </Show>
                </p>
                <div class="mt-2 flex flex-wrap gap-1.5">
                  <For
                    each={(chainEntries().get(chain().name)?.counts ?? []).filter(
                      (count) => count.count.count > 0,
                    )}
                  >
                    {(count) => (
                      <Chip status={count.status} class="tabular-nums">
                        <span class="font-medium text-fg">{formatCount(count.count)}</span>
                        {count.status}
                      </Chip>
                    )}
                  </For>
                </div>
                <Show when={!chain().described}>
                  <p class="mt-2 text-xs text-fg-muted">
                    Steps are not described for this chain type.
                  </p>
                </Show>
              </div>
              <div class="min-w-0">
                <p class="mb-1 font-mono text-xs text-fg-muted uppercase">Waits on</p>
                <Show
                  when={chain().waitsOn.length > 0 || chain().waitsByInput.length > 0}
                  fallback={<p class="text-xs text-fg-subtle">nothing</p>}
                >
                  <div class="flex flex-wrap gap-1">
                    <For each={chain().waitsOn}>
                      {(wait) => (
                        <button
                          type="button"
                          disabled={!byName().has(wait.chainType)}
                          class="inline-flex max-w-full items-center gap-1 rounded-xs border border-dashed border-status-blocked-dot px-1.5 py-0.5 font-mono text-xs text-status-blocked-fg hover:enabled:bg-status-blocked-bg"
                          onClick={() => {
                            pin(wait.chainType);
                          }}
                        >
                          <span class="truncate">{wait.chainType}</span>
                          <Show when={stepLabel(wait.jobType, chain().name)}>
                            {(step) => <span class="shrink-0 text-fg-subtle">→ {step()}</span>}
                          </Show>
                        </button>
                      )}
                    </For>
                    <For each={chain().waitsByInput}>
                      {(wait) => (
                        <span class="inline-flex items-center gap-1 rounded-xs border border-dashed border-border px-1.5 py-0.5 font-mono text-xs text-fg-muted">
                          by input
                          <Show when={stepLabel(wait.jobType, chain().name)}>
                            {(step) => <span class="text-fg-subtle">→ {step()}</span>}
                          </Show>
                        </span>
                      )}
                    </For>
                  </div>
                </Show>
              </div>
              <div class="min-w-0">
                <p class="mb-1 font-mono text-xs text-fg-muted uppercase">Unblocks</p>
                <Show
                  when={chain().unblocks.length > 0}
                  fallback={<p class="text-xs text-fg-subtle">nothing</p>}
                >
                  <div class="flex flex-wrap gap-1">
                    <For each={chain().unblocks}>
                      {(unblock) => (
                        <button
                          type="button"
                          disabled={!byName().has(unblock.chainType)}
                          class="inline-flex max-w-full items-center gap-1 rounded-xs border border-dashed border-status-blocked-dot px-1.5 py-0.5 font-mono text-xs text-status-blocked-fg hover:enabled:bg-status-blocked-bg"
                          onClick={() => {
                            pin(unblock.chainType);
                          }}
                        >
                          <span class="truncate">{unblock.chainType}</span>
                          <Show when={stepLabel(unblock.jobType, unblock.chainType)}>
                            {(step) => <span class="shrink-0 text-fg-subtle">→ {step()}</span>}
                          </Show>
                        </button>
                      )}
                    </For>
                  </div>
                </Show>
              </div>
              <a
                href={appHref(typeListHref("/chains", chain().name))}
                class="text-xs whitespace-nowrap text-accent-fg hover:underline"
              >
                Open chain type ›
              </a>
            </div>
          );
        }}
      </Show>

      <Show when={notInRegistry().length > 0}>
        <div class="mt-4 flex flex-wrap items-center gap-1.5 border-t border-border pt-3 text-xs text-fg-muted">
          Not in registry:
          <For each={notInRegistry()}>
            {(name) => (
              <Chip href={appHref(typeListHref("/chains", name))} mono>
                {name}
              </Chip>
            )}
          </For>
        </div>
      </Show>
    </Box>
  );
};

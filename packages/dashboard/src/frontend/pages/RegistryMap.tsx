import { Box, ChoiceChips, Chip } from "@queuert/ui/components";
import { useNavigate, useSearchParams } from "@solidjs/router";
import { For, Show, createEffect, createMemo, createSignal, onSettled } from "solid-js";

import { appHref } from "../base.ts";
import { formatCount, sumCounts } from "../domain/counts.ts";
import { schemaShape } from "../domain/jsonSchema.ts";
import {
  LABEL_CHAR,
  TILE_HEADER,
  TYPE_CHAR,
  arrowHead,
  chipRect,
  dependencyRoute,
  fitMiddle,
  placeSteps,
  stepBox,
  stepEdgeRoute,
  tileContentSize,
} from "../domain/mapSteps.ts";
import {
  FIT_VIEW,
  MAX_ZOOM,
  MINIMAP_ZOOM,
  type MapView,
  breadcrumbAt,
  fitLabel,
  interpolateView,
  intersects,
  layerSteps,
  panBy,
  projectRect,
  relatedTo,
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
const DOUBLE_CLICK_MS = 400;
const DOUBLE_CLICK_DISTANCE = 6;
const DRAG_THRESHOLD = 6;
const OPEN_LINK_WIDTH = 46;
const TITLE_CHAR = 6.9;
const FOCUS_MAX_HEIGHT = 640;
const FOCUS_CHROME = 56;

const fitWidth = (name: string) => Math.min(name.length, 48) * TITLE_CHAR;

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
  let lastTileClick: { name: string; x: number; y: number; time: number } | undefined;
  const pointers = new Map<number, { x: number; y: number }>();
  let drag: { x: number; y: number; view: MapView; moved: boolean } | undefined;
  let pinch: { distance: number; centre: { x: number; y: number }; view: MapView } | undefined;
  let gestureView: MapView | undefined;

  const narrow = () => width() > 0 && width() < 640;
  const height = () => focusHeight() ?? Math.min(640, Math.max(320, width() * 0.6));
  const area = () => ({ width: width(), height: height() });

  const openChainType = (name: string) => {
    navigate(appHref(typeListHref("/chains", name)));
  };
  const openJobType = (name: string) => {
    navigate(appHref(typeListHref("/jobs", name)));
  };
  const clickTile = (name: string, event: MouseEvent) => {
    lastTileClick = { name, x: event.clientX, y: event.clientY, time: event.timeStamp };
    pin(name);
  };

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
    const onClickCapture = (event: MouseEvent) => {
      const last = lastTileClick;
      if (suppressClick || last === undefined) return;
      if (
        event.timeStamp - last.time > DOUBLE_CLICK_MS ||
        Math.hypot(event.clientX - last.x, event.clientY - last.y) > DOUBLE_CLICK_DISTANCE
      ) {
        return;
      }
      event.stopPropagation();
      event.preventDefault();
      lastTileClick = undefined;
      openChainType(last.name);
    };
    document.addEventListener("click", onClickCapture, { capture: true });
    document.addEventListener("keydown", onKeyDown);
    container.addEventListener("wheel", onWheel, { passive: false });
    container.addEventListener("gesturestart", onGestureStart);
    container.addEventListener("gesturechange", onGestureChange);
    container.addEventListener("gestureend", onGestureEnd);
    return () => {
      observer.disconnect();
      document.removeEventListener("click", onClickCapture, { capture: true });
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
  const types = () => searchParams.types === "1";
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
                loops: (descriptions().get(member)?.continueWith ?? []).includes(member),
                input: `in  ${schemaShape(descriptions().get(member)?.input ?? true)}`,
                output: `out ${(descriptions().get(member)?.output ?? null) === null ? "continues" : schemaShape(descriptions().get(member)!.output!)}`,
                state: failing ? ("failing" as const) : blocked ? ("blocked" as const) : undefined,
              };
            })
          : [];
        return {
          chain,
          causes,
          incomplete:
            chainEntry === undefined
              ? undefined
              : sumCounts(
                  chainEntry.counts
                    .filter((count) => count.status !== "completed")
                    .map((count) => count.count),
                ),
          steps,
          layers: layerSteps(steps),
          boxes: { compact: stepBox(steps, false), typed: stepBox(steps, true) },
          matches:
            query() === "" ||
            [chain.name, ...members].some((name) => scoreTypeName(name, query()) !== undefined),
        };
      });
  });

  const boxOf = (chainType: ReturnType<typeof chainTypes>[number]) =>
    types() ? chainType.boxes.typed : chainType.boxes.compact;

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

  const focusNatural = createMemo(() => {
    const target = focusTarget();
    if (target === undefined || width() === 0) return undefined;
    const sides = (target.waitsOn.length > 0 ? 1 : 0) + (target.unblocks.length > 0 ? 1 : 0);
    const scaleX = width() / WORLD.width;
    const naturalSize = (name: string, maxWidth: number) => {
      const chainType = byName().get(name);
      const content =
        chainType === undefined ||
        !chainType.chain.described ||
        (chainType.steps.length <= 1 && !types())
          ? { width: 0, height: TILE_HEADER.meta }
          : tileContentSize(chainType.layers.columns, boxOf(chainType), maxWidth);
      return {
        width: Math.max(content.width, Math.min(maxWidth, fitWidth(name) + OPEN_LINK_WIDTH + 16)),
        height: content.height,
      };
    };
    const centreMax = (WORLD.width - 8 - sides * 360) * scaleX;
    const sideMax = 300 * scaleX;
    return new Map([
      [target.chainType.chain.name, naturalSize(target.chainType.chain.name, centreMax)],
      ...[...target.waitsOn, ...target.unblocks].map(
        (name) => [name, naturalSize(name, sideMax)] as const,
      ),
    ]);
  });

  const focusHeight = createMemo(() => {
    const target = focusTarget();
    const natural = focusNatural();
    if (target === undefined || natural === undefined) return undefined;
    const stackHeight = (heights: number[]) =>
      heights.reduce((sum, height, index) => sum + height + (index > 0 ? 8 : 0), 0);
    const sideHeight = (names: readonly string[]) => {
      const full = stackHeight(
        names.map((name) => Math.max(TILE_HEADER.meta, natural.get(name)?.height ?? 0)),
      );
      return full + FOCUS_CHROME <= FOCUS_MAX_HEIGHT
        ? full
        : stackHeight(names.map(() => TILE_HEADER.meta));
    };
    const needed = Math.max(
      natural.get(target.chainType.chain.name)?.height ?? TILE_HEADER.meta,
      sideHeight(target.waitsOn),
      sideHeight(target.unblocks),
    );
    return Math.min(FOCUS_MAX_HEIGHT, Math.max(240, Math.ceil(needed + FOCUS_CHROME)));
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
        const size = area();
        const natural = focusNatural();
        if (size.width === 0 || natural === undefined) return undefined;
        const scaleX = size.width / WORLD.width;
        const scaleY = size.height / WORLD.height;
        const toWorld = (px: { width: number; height: number }) => ({
          width: Math.ceil(px.width / scaleX),
          height: Math.ceil(px.height / scaleY),
        });
        const focus = {
          name: target.chainType.chain.name,
          waitsOn: target.waitsOn,
          unblocks: target.unblocks,
          sizes: new Map([...natural].map(([name, px]) => [name, toWorld(px)] as const)),
          compact: {
            width: Math.ceil(200 / scaleX),
            height: Math.ceil(TILE_HEADER.meta / scaleY),
          },
        };
        return {
          key: JSON.stringify({ ...focus, sizes: [...focus.sizes] }),
          focus,
        };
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

  const related = createMemo(() => {
    const current = focus();
    return current === undefined ? undefined : relatedTo(dependencies(), current.names);
  });

  const metaOf = (chainType: ReturnType<typeof chainTypes>[number]) => {
    const state = health(chainType);
    const base = `${chainType.incomplete === undefined ? "0" : formatCount(chainType.incomplete)} incomplete`;
    return state === "attention"
      ? `${base} · ${chainType.causes.has("failing") ? "failing" : "no live workers"}`
      : state === "overdue"
        ? `${base} · overdue`
        : state === "waits"
          ? `${base} · waits on failing`
          : base;
  };

  const focusedMetaOf = (chainType: ReturnType<typeof chainTypes>[number]) => {
    const { chain } = chainType;
    const counts = (chainEntries().get(chain.name)?.counts ?? [])
      .filter((count) => count.count.count > 0)
      .map((count) => `${formatCount(count.count)} ${count.status}`);
    const failingStep = chainType.steps.find((step) => step.state === "failing")?.label;
    const state = health(chainType);
    const healthText =
      state === "attention"
        ? chainType.causes.has("failing")
          ? failingStep === undefined
            ? "failing"
            : `failing in ${failingStep}`
          : "no live workers"
        : state === "overdue"
          ? "overdue"
          : state === "waits"
            ? "waits on a failing chain type"
            : undefined;
    const byInput = chain.waitsByInput.map(
      (wait) => stepLabel(wait.jobType, chain.name) ?? "entry",
    );
    return [
      counts.length > 0 ? counts.join(" · ") : "no chains yet",
      ...(healthText === undefined ? [] : [healthText]),
      ...(byInput.length > 0
        ? [`waits on chains by input in ${[...new Set(byInput)].join(", ")}`]
        : []),
      ...(chain.described ? [] : ["steps not described"]),
    ].join(" · ");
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
      const shown = tileDetail(rect);
      const drawsSteps = chain.described && (chainType.steps.length > 1 || types());
      const withMeta =
        drawsSteps && shown.meta
          ? placeSteps(chainType.layers.columns, rect, boxOf(chainType), TILE_HEADER.meta)
          : undefined;
      const steps =
        withMeta ??
        (drawsSteps && shown.name
          ? placeSteps(chainType.layers.columns, rect, boxOf(chainType), TILE_HEADER.name)
          : undefined);
      const detail = {
        name: shown.name,
        meta: shown.meta && (withMeta !== undefined || steps === undefined),
      };
      return [
        {
          chainType,
          rect,
          detail,
          steps,
          open: detail.name && rect.width >= 150,
          state: health(chainType),
          label:
            headed.has(chain.domain) &&
            chain.domain !== "" &&
            chain.name.length > chain.domain.length + 1
              ? chain.name.slice(chain.domain.length + 1)
              : chain.name,
          meta:
            focusTarget()?.chainType.chain.name === chain.name
              ? focusedMetaOf(chainType)
              : metaOf(chainType),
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
    const arcs: {
      key: string;
      path: string;
      head: string;
      faint: boolean;
      x: number;
      y: number;
    }[] = [];
    const chips: { key: string; label: string; rect: Rect; target: string }[] = [];
    const incoming = new Map<string, { x: number; y: number; waiting: string; from: string[] }>();
    const outgoing = new Map<string, { tile: Rect; to: { name: string; step: string }[] }>();
    for (const dependency of dependencies()) {
      const touches =
        names !== undefined && (names.has(dependency.from) || names.has(dependency.to));
      if (!allDependencies() && !touches) continue;
      const fromWorld = current.map.tiles.get(dependency.from);
      const toWorld = current.map.tiles.get(dependency.to);
      if (fromWorld === undefined || toWorld === undefined) continue;
      const fromTile = projectRect(current.view, current.size, fromWorld);
      const route = dependencyRoute(
        fromTile,
        {
          tile: projectRect(current.view, current.size, toWorld),
          step: nodes.get(dependency.to)?.get(dependency.step),
        },
        current.size,
      );
      if (route === undefined) continue;
      arcs.push({
        key: dependency.key,
        path: route.path,
        head: arrowHead(route.tip, route.angle, 6),
        faint: names !== undefined && !touches,
        x: route.source.x,
        y: route.source.y,
      });
      if (route.target.inView && !route.source.inView) {
        const spot = `${dependency.to}:${dependency.step}`;
        const entry = incoming.get(spot) ?? {
          x: route.target.x,
          y: route.target.y,
          waiting: dependency.to,
          from: [],
        };
        if (!entry.from.includes(dependency.from)) entry.from.push(dependency.from);
        incoming.set(spot, entry);
      }
      if (route.source.inView && !route.target.inView) {
        const entry = outgoing.get(dependency.from) ?? { tile: fromTile, to: [] };
        entry.to.push({ name: dependency.to, step: dependency.step });
        outgoing.set(dependency.from, entry);
      }
    }
    const chipLabel = (prefix: string, name: string) => `${prefix} ${fitMiddle(name, 220, 6.4)}`;
    for (const [spot, entry] of incoming) {
      const label =
        entry.from.length === 1
          ? chipLabel("←", entry.from[0])
          : `← ${entry.from.length} chain types`;
      chips.push({
        key: `${spot}<`,
        label,
        rect: chipRect({ x: entry.x, y: entry.y - 18 }, label, current.size),
        target: entry.from.length === 1 ? entry.from[0] : entry.waiting,
      });
    }
    for (const [from, entry] of outgoing) {
      const targets = [...new Set(entry.to.map((to) => to.name))];
      const label =
        targets.length === 1 ? chipLabel("→", targets[0]) : `→ ${targets.length} chain types`;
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
        <nav aria-label="Map position" class="min-w-0 flex-[1_1_0%] truncate font-mono">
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
            {(chainType) => (
              <span class="text-fg" title={chainType()}>
                {` › ${fitMiddle(chainType(), 420, 6.6)}`}
              </span>
            )}
          </Show>
        </nav>
        <Show when={!narrow()}>
          <span class="hidden shrink-0 text-fg-subtle xl:inline">
            ⌘/Ctrl + scroll to zoom · drag to pan · click to focus · double-click to open
          </span>
          <label class="inline-flex shrink-0 cursor-pointer items-center gap-1.5 select-none">
            <input
              type="checkbox"
              checked={types()}
              onChange={(event) => {
                setSearchParams(
                  { types: event.currentTarget.checked ? "1" : undefined },
                  { replace: true },
                );
              }}
            />
            Types
          </label>
          <label class="inline-flex shrink-0 cursor-pointer items-center gap-1.5 select-none">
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
          <span class="inline-flex shrink-0 gap-2">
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
                          <div
                            class={[
                              "flex w-full min-w-0 items-baseline gap-2 border-b border-l-[3px] border-b-border pr-2",
                              health(chainType()) === "attention"
                                ? "border-l-error-dot"
                                : health(chainType()) === "overdue"
                                  ? "border-l-status-pending-dot"
                                  : health(chainType()) === "waits"
                                    ? "border-l-status-blocked-dot"
                                    : "border-l-transparent",
                              pinned() === name ? "bg-surface-2" : "bg-surface",
                            ]}
                          >
                            <button
                              type="button"
                              aria-current={pinned() === name ? "true" : undefined}
                              class="flex min-w-0 flex-1 items-baseline gap-2 py-1.5 pl-2 text-left"
                              onClick={() => {
                                pin(name);
                              }}
                            >
                              <span class="min-w-0 flex-1 truncate font-mono text-xs text-fg">
                                {name}
                              </span>
                              <span class="shrink-0 text-[11px] text-fg-muted">
                                {pinned() === name
                                  ? focusedMetaOf(chainType())
                                  : metaOf(chainType())}
                              </span>
                            </button>
                            <a
                              href={appHref(typeListHref("/chains", name))}
                              aria-label={`Open ${name}`}
                              class="shrink-0 text-xs text-accent-fg hover:underline"
                            >
                              open ›
                            </a>
                          </div>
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
          onClick={() => {
            if (suppressClick) return;
            if (pinned() !== undefined) pin(undefined);
            else if (openedDomain() !== undefined) openDomain(undefined);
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
              lastTileClick = undefined;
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
            if (!drag.moved && Math.abs(deltaX) + Math.abs(deltaY) > DRAG_THRESHOLD) {
              drag.moved = true;
              lastTileClick = undefined;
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
                <For each={current().tiles} keyed={(tile) => tile.chainType.chain.name}>
                  {(tile) => {
                    const name = () => tile().chainType.chain.name;
                    const dimmed = () => {
                      const near = related();
                      return near !== undefined && !near.has(name());
                    };
                    return (
                      <g
                        data-tile={name()}
                        role="button"
                        tabindex="0"
                        aria-label={`${name()}, ${tile().meta}`}
                        aria-current={pinned() === name() ? "true" : undefined}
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
                          if (suppressClick) return;
                          clickTile(name(), event);
                        }}
                        onKeyDown={(event) => {
                          if (event.key !== "Enter" && event.key !== " ") return;
                          event.preventDefault();
                          if (pinned() === name()) openChainType(name());
                          else pin(name());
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
                          {(placed) => {
                            const linked = () => pinned() === name();
                            return (
                              <g class={linked() ? undefined : "pointer-events-none"}>
                                <For each={tile().chainType.layers.edges}>
                                  {(edge) => (
                                    <Show when={stepEdgeRoute(placed(), edge.from, edge.to)}>
                                      {(route) => (
                                        <g data-edge="step" class="pointer-events-none">
                                          <path
                                            d={route().path}
                                            class="fill-none stroke-border-strong"
                                            stroke-width="1.2"
                                          />
                                          <polygon
                                            points={arrowHead(
                                              route().tip,
                                              route().angle,
                                              4.5 * placed().scale,
                                            )}
                                            class="fill-border-strong"
                                          />
                                        </g>
                                      )}
                                    </Show>
                                  )}
                                </For>
                                <For each={tile().chainType.steps}>
                                  {(step) => {
                                    const node = () => placed().nodes.get(step.name)!.rect;
                                    const scale = () => placed().scale;
                                    const labelRoom = () =>
                                      node().width - 10 * scale() - (step.loops ? 12 * scale() : 0);
                                    return (
                                      <g
                                        data-step={step.name}
                                        role={linked() ? "link" : undefined}
                                        tabindex={linked() ? "0" : undefined}
                                        aria-label={linked() ? `Jobs of ${step.name}` : undefined}
                                        class={
                                          linked()
                                            ? "group/step cursor-pointer outline-none"
                                            : undefined
                                        }
                                        onClick={(event) => {
                                          if (!linked()) return;
                                          event.stopPropagation();
                                          if (!suppressClick) openJobType(step.name);
                                        }}
                                        onKeyDown={(event) => {
                                          if (!linked() || event.key !== "Enter") return;
                                          event.preventDefault();
                                          openJobType(step.name);
                                        }}
                                      >
                                        <Show when={linked()}>
                                          <title>{`${step.name}\n${step.input}\n${step.output}`}</title>
                                        </Show>
                                        <rect
                                          x={node().x}
                                          y={node().y}
                                          width={node().width}
                                          height={node().height}
                                          rx="2"
                                          stroke-width={step.state === undefined ? 1 : 1.5}
                                          class={[
                                            step.state === "failing"
                                              ? "fill-error-bg stroke-error-dot"
                                              : step.state === "blocked"
                                                ? "fill-status-blocked-bg stroke-status-blocked-dot"
                                                : "fill-surface-2 stroke-border-strong",
                                            linked()
                                              ? "group-hover/step:stroke-fg group-focus-visible/step:stroke-accent"
                                              : undefined,
                                          ]}
                                        />
                                        <Show when={node().height >= 11 && labelRoom() > 12}>
                                          <text
                                            class={[
                                              "fill-fg font-mono",
                                              linked() ? "group-hover/step:underline" : undefined,
                                            ]}
                                            style={{ "font-size": `${10 * scale()}px` }}
                                            x={node().x + 5 * scale()}
                                            y={
                                              types()
                                                ? node().y + 12 * scale()
                                                : node().y + node().height / 2 + 3.4 * scale()
                                            }
                                          >
                                            {fitMiddle(
                                              step.label,
                                              labelRoom(),
                                              LABEL_CHAR * scale(),
                                            )}
                                          </text>
                                        </Show>
                                        <Show when={step.loops && node().height >= 11}>
                                          <text
                                            class="fill-fg-muted"
                                            style={{ "font-size": `${10 * scale()}px` }}
                                            text-anchor="end"
                                            x={node().x + node().width - 4 * scale()}
                                            y={
                                              types()
                                                ? node().y + 12 * scale()
                                                : node().y + node().height / 2 + 3.4 * scale()
                                            }
                                          >
                                            ↻
                                          </text>
                                        </Show>
                                        <Show when={types() && node().height >= 30}>
                                          <text
                                            class="fill-fg-muted font-mono"
                                            style={{ "font-size": `${9 * scale()}px` }}
                                            x={node().x + 5 * scale()}
                                            y={node().y + 25 * scale()}
                                          >
                                            {fitLabel(
                                              step.input,
                                              node().width - 10 * scale(),
                                              TYPE_CHAR * scale(),
                                            )}
                                          </text>
                                          <text
                                            class="fill-fg-muted font-mono"
                                            style={{ "font-size": `${9 * scale()}px` }}
                                            x={node().x + 5 * scale()}
                                            y={node().y + 36 * scale()}
                                          >
                                            {fitLabel(
                                              step.output,
                                              node().width - 10 * scale(),
                                              TYPE_CHAR * scale(),
                                            )}
                                          </text>
                                        </Show>
                                      </g>
                                    );
                                  }}
                                </For>
                              </g>
                            );
                          }}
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
                      aria-label={
                        focusTarget() === undefined
                          ? `${fold().names.length} more chain types in ${fold().domain || "other"}`
                          : `${fold().names.length} more chain types`
                      }
                      class={
                        focusTarget() === undefined ? "cursor-pointer outline-none" : "outline-none"
                      }
                      onClick={(event) => {
                        event.stopPropagation();
                        if (!suppressClick && focusTarget() === undefined)
                          openDomain(fold().domain);
                      }}
                      onKeyDown={(event) => {
                        if (event.key !== "Enter" && event.key !== " ") return;
                        event.preventDefault();
                        if (focusTarget() === undefined) openDomain(fold().domain);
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
                      <g data-edge="dependency" class={arc().faint ? "opacity-45" : undefined}>
                        <path
                          d={arc().path}
                          class="fill-none stroke-status-blocked-dot"
                          stroke-width="1.6"
                          stroke-dasharray="5 3"
                        />
                        <polygon points={arc().head} class="fill-status-blocked-dot" />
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
                            data-title={tile().chainType.chain.name}
                            class="fill-fg stroke-surface font-mono text-[11.5px] font-medium"
                            x={tile().rect.x + 8}
                            y={tile().rect.y + 14}
                          >
                            {fitMiddle(
                              tile().label,
                              tile().rect.width - 16 - (tile().open ? OPEN_LINK_WIDTH : 0),
                              TITLE_CHAR,
                            )}
                          </text>
                        </Show>
                        <Show when={tile().open}>
                          <text
                            role="link"
                            tabindex="0"
                            aria-label={`Open ${tile().chainType.chain.name}`}
                            data-open={tile().chainType.chain.name}
                            class="pointer-events-auto cursor-pointer fill-accent-fg stroke-surface text-[10.5px] outline-none hover:underline focus-visible:underline"
                            text-anchor="end"
                            x={tile().rect.x + tile().rect.width - 8}
                            y={tile().rect.y + 14}
                            onClick={(event) => {
                              event.stopPropagation();
                              if (!suppressClick) openChainType(tile().chainType.chain.name);
                            }}
                            onKeyDown={(event) => {
                              if (event.key !== "Enter") return;
                              event.preventDefault();
                              openChainType(tile().chainType.chain.name);
                            }}
                          >
                            open ›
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
                            {fitLabel(tile().meta, tile().rect.width - 16, 5.9)}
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
        <span class="ml-auto max-w-full min-w-0 truncate font-mono text-fg-subtle tabular-nums">
          {`${view().zoom.toFixed(1)}× · ${
            allDependencies()
              ? "every dependency in view"
              : focus() !== undefined
                ? (related()?.size ?? 0) > focus()!.names.size
                  ? `dependencies of ${fitMiddle(focus()!.label, 360, 6.4)}`
                  : `${fitMiddle(focus()!.label, 360, 6.4)} has no dependencies`
                : "hover a tile for its dependencies"
          }`}
        </span>
      </div>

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

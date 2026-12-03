import { Box, Chip, ToggleChips } from "@queuert/ui/components";
import { useSearchParams } from "@solidjs/router";
import { For, Show, createEffect, createMemo, createSignal, onSettled } from "solid-js";

import { appHref } from "../base.ts";
import { formatCount } from "../domain/counts.ts";
import {
  DEEP_ZOOM,
  DOMAIN_MIN_ZOOM,
  FIT_VIEW,
  MINIMAP_ZOOM,
  type MapView,
  breadcrumbAt,
  chipRect,
  dependencyArc,
  fitLabel,
  flyTarget,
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
import { isNotInRegistry, ownJobTypeCount } from "../domain/registryGraph.ts";
import { type Rect, WORLD, layoutRegistryMap } from "../domain/treemap.ts";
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

const stepLabel = (jobTypeName: string, chainTypeName: string) =>
  jobTypeName === chainTypeName
    ? undefined
    : jobTypeName.startsWith(`${chainTypeName}.`)
      ? jobTypeName.slice(chainTypeName.length + 1)
      : jobTypeName;

export const RegistryMap = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const { graph, descriptions, chainEntries, jobEntries } = useRegistryGraph();
  const [width, setWidth] = createSignal(0);
  const [view, setView] = createSignal<MapView>(FIT_VIEW);
  const [hovered, setHovered] = createSignal<string | undefined>();
  const [hoveredDomain, setHoveredDomain] = createSignal<string | undefined>();
  const [focused, setFocused] = createSignal<string | undefined>();
  const [dragging, setDragging] = createSignal(false);
  let container!: HTMLDivElement;
  let liveView: MapView = FIT_VIEW;
  let written: string | undefined;
  let frameRequest = 0;
  let commitTimer: ReturnType<typeof setTimeout> | undefined;
  let suppressClick = false;
  const pointers = new Map<number, { x: number; y: number }>();
  let drag: { x: number; y: number; view: MapView; moved: boolean } | undefined;
  let pinch: { distance: number; centre: { x: number; y: number }; view: MapView } | undefined;
  let gestureView: MapView | undefined;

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
    const observer = new ResizeObserver(() => setWidth(container.clientWidth));
    observer.observe(container);
    setWidth(container.clientWidth);
    const onWheel = (event: WheelEvent) => {
      if (!(event.ctrlKey || event.metaKey)) return;
      event.preventDefault();
      cancelAnimationFrame(frameRequest);
      show(
        zoomAt(liveView, Math.exp(-event.deltaY * 0.01), anchorOf(event.clientX, event.clientY)),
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
      show(zoomAt(gestureView, gesture.scale, anchorOf(gesture.clientX, gesture.clientY)));
    };
    const onGestureEnd = (event: Event) => {
      event.preventDefault();
      gestureView = undefined;
      commitSoon();
    };
    container.addEventListener("wheel", onWheel, { passive: false });
    container.addEventListener("gesturestart", onGestureStart);
    container.addEventListener("gesturechange", onGestureChange);
    container.addEventListener("gestureend", onGestureEnd);
    return () => {
      observer.disconnect();
      container.removeEventListener("wheel", onWheel);
      container.removeEventListener("gesturestart", onGestureStart);
      container.removeEventListener("gesturechange", onGestureChange);
      container.removeEventListener("gestureend", onGestureEnd);
      cancelAnimationFrame(frameRequest);
      clearTimeout(commitTimer);
    };
  });

  const query = () => (typeof searchParams.q === "string" ? searchParams.q : "");
  const selected = () => (typeof searchParams.sel === "string" ? searchParams.sel : undefined);
  const allDependencies = () => searchParams.deps === "all";
  const toggles = (): string[] => [
    ...(searchParams.problems === "1" ? ["problems"] : []),
    ...(typeof searchParams.cause === "string" ? searchParams.cause.split(",") : []),
  ];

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
                label:
                  stepLabel(member, chain.name) ??
                  (chain.domain !== "" && member.length > chain.domain.length + 1
                    ? member.slice(chain.domain.length + 1)
                    : member),
                next: descriptions().get(member)?.continueWith ?? [],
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
          endStep:
            chain.jobTypes.findLast(
              (member) => (descriptions().get(member)?.output ?? null) !== null,
            ) ?? chain.jobTypes.at(-1),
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

  const layout = createMemo(() => {
    const current = graph();
    if (current === undefined) return undefined;
    return layoutRegistryMap(
      chainTypes().map(({ chain }) => ({
        name: chain.name,
        domain: chain.domain,
        weight: ownJobTypeCount(current, chain.name),
      })),
    );
  });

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

  const filteredOut = (chainType: ReturnType<typeof chainTypes>[number]) => {
    if (!chainType.matches) return true;
    const active = toggles();
    const causes = active.filter((value): value is Cause => Object.hasOwn(causeLabels, value));
    if (causes.length > 0 && !causes.some((cause) => chainType.causes.has(cause))) return true;
    return active.includes("problems") && chainType.causes.size === 0;
  };

  const focus = createMemo(() => {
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
    const name = focused() ?? selected();
    return name === undefined ? undefined : { label: name, names: new Set([name]) };
  });
  const deep = () => view().zoom >= DEEP_ZOOM;
  const showAll = () => deep() || allDependencies();

  const related = createMemo(() => {
    const current = focus();
    return current === undefined ? undefined : relatedTo(dependencies(), current.names);
  });

  const frame = createMemo(() => {
    const map = layout();
    const size = area();
    const current = view();
    if (map === undefined || size.width === 0) return undefined;
    const tiles = chainTypes().flatMap((chainType) => {
      const world = map.tiles.get(chainType.chain.name);
      if (world === undefined) return [];
      const rect = projectRect(current, size, world);
      if (!intersects(rect, size)) return [];
      return [
        {
          chainType,
          rect,
          detail: tileDetail(rect),
          steps: chainType.chain.described ? placeSteps(chainType.layers.columns, rect) : undefined,
        },
      ];
    });
    const domains = map.domains.flatMap((domain) => {
      const rect = projectRect(current, size, domain.rect);
      return intersects(rect, size) && rect.width > 30 ? [{ name: domain.name, rect }] : [];
    });
    return { map, size, view: current, tiles, domains };
  });

  const overlay = createMemo(() => {
    const current = frame();
    if (current === undefined) return { arcs: [], chips: [] };
    const nodes = new Map(
      current.tiles.map((tile) => [tile.chainType.chain.name, tile.steps?.nodes]),
    );
    const names = focus()?.names;
    const arcs: { key: string; path: string; faint: boolean }[] = [];
    const chips: { key: string; label: string; rect: Rect; target: string }[] = [];
    for (const dependency of dependencies()) {
      const touches =
        names !== undefined && (names.has(dependency.from) || names.has(dependency.to));
      if (!showAll() && !touches) continue;
      const fromWorld = current.map.tiles.get(dependency.from);
      const toWorld = current.map.tiles.get(dependency.to);
      if (fromWorld === undefined || toWorld === undefined) continue;
      const endStep = byName().get(dependency.from)?.endStep;
      const arc = dependencyArc(
        {
          tile: projectRect(current.view, current.size, fromWorld),
          node: endStep === undefined ? undefined : nodes.get(dependency.from)?.get(endStep),
        },
        {
          tile: projectRect(current.view, current.size, toWorld),
          node: nodes.get(dependency.to)?.get(dependency.step),
        },
        current.size,
      );
      if (arc === undefined) continue;
      arcs.push({
        key: dependency.key,
        path: arc.path,
        faint: names !== undefined && !touches,
      });
      if (arc.target.inView && !arc.source.inView) {
        const label = `← ${dependency.from}`;
        chips.push({
          key: `${dependency.key}<`,
          label,
          rect: chipRect({ x: arc.target.x, y: arc.target.y - 16 }, label, current.size),
          target: dependency.from,
        });
      }
      if (arc.source.inView && !arc.target.inView) {
        const step = stepLabel(dependency.step, dependency.to);
        const label = `→ ${dependency.to}${step === undefined ? "" : ` · ${step}`}`;
        chips.push({
          key: `${dependency.key}>`,
          label,
          rect: chipRect({ x: arc.source.x + 6, y: arc.source.y - 8 }, label, current.size),
          target: dependency.to,
        });
      }
    }
    return { arcs, chips };
  });

  const crumbs = createMemo(() => {
    const map = layout();
    return map === undefined
      ? { domain: undefined, chainType: undefined }
      : breadcrumbAt(view(), map);
  });

  const select = (name: string | undefined) => {
    if (name !== selected()) setSearchParams({ sel: name }, { replace: true });
  };

  const flyToChainType = (name: string) => {
    const rect = layout()?.tiles.get(name);
    if (rect !== undefined) animateTo(flyTarget(rect));
  };

  const flyToDomain = (name: string) => {
    const domain = layout()?.domains.find((candidate) => candidate.name === name);
    if (domain !== undefined) animateTo(flyTarget(domain.rect, DOMAIN_MIN_ZOOM));
  };

  const jumpTo = (name: string) => {
    select(name);
    flyToChainType(name);
  };

  const zoomBy = (factor: number) => {
    animateTo(zoomAt(liveView, factor, { x: 0.5, y: 0.5 }));
  };

  const selection = createMemo(() => {
    const name = selected();
    return name === undefined ? undefined : byName().get(name);
  });

  return (
    <Box
      title={`Chain types · ${chainTypes().length}`}
      class="mb-6"
      actions={
        <input
          type="search"
          aria-label="Filter chain and job types"
          placeholder="Filter…"
          class="h-6 w-40 rounded-xs border border-border bg-surface px-2 font-mono text-xs"
          value={query()}
          onInput={(event) => {
            setSearchParams({ q: event.currentTarget.value || undefined }, { replace: true });
          }}
        />
      }
    >
      <div class="mb-3">
        <ToggleChips
          label="Show"
          value={toggles()}
          options={[
            { value: "problems", label: "Problems only" },
            ...causeCounts()
              .filter((entry) => entry.count > 0)
              .map((entry) => ({
                value: entry.cause,
                label: causeLabels[entry.cause],
                badge: String(entry.count),
              })),
          ]}
          onChange={(values) => {
            setSearchParams(
              {
                problems: values.includes("problems") ? "1" : undefined,
                cause: values.filter((value) => value !== "problems").join(",") || undefined,
              },
              { replace: true },
            );
          }}
        />
      </div>

      <div class="mb-2 flex flex-wrap items-center gap-2 text-xs text-fg-muted">
        <nav aria-label="Map position" class="min-w-0 truncate font-mono">
          <Show
            when={view().zoom > 1.01}
            fallback={
              <span>
                <span class="text-fg">All chain types</span> · {chainTypes().length}
              </span>
            }
          >
            <button
              type="button"
              class="text-accent-fg hover:underline"
              onClick={() => {
                animateTo(FIT_VIEW);
              }}
            >
              All chain types
            </button>
          </Show>
          <Show when={crumbs().domain !== undefined}>
            {" › "}
            <Show
              when={crumbs().chainType}
              fallback={
                <span class="text-fg">{crumbs().domain === "" ? "other" : crumbs().domain}</span>
              }
            >
              <button
                type="button"
                class="text-accent-fg hover:underline"
                onClick={() => {
                  flyToDomain(crumbs().domain ?? "");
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
        <span class="hidden text-fg-subtle lg:inline">
          Pinch or ⌘/Ctrl + scroll to zoom · drag to pan · click a domain to zoom to it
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
      </div>

      <div
        class={[
          "relative w-full overflow-hidden rounded-xs border border-border bg-bg select-none",
          dragging() ? "cursor-grabbing" : view().zoom > 1.01 ? "cursor-grab" : undefined,
        ]}
        style={{
          height: `${height()}px`,
          "touch-action": view().zoom > 1.01 ? "none" : "pan-y",
        }}
        ref={(element) => {
          container = element;
        }}
        onKeyDown={(event) => {
          if (event.key !== "Escape") return;
          select(undefined);
          animateTo(FIT_VIEW);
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
        onClick={() => {
          if (!suppressClick) select(undefined);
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
                  const state = () => health(tile().chainType);
                  const dimmed = () => {
                    if (filteredOut(tile().chainType)) return true;
                    const near = related();
                    return near !== undefined && !deep() && !near.has(name());
                  };
                  const label = () => {
                    const { chain } = tile().chainType;
                    return current().view.zoom < 1.6 &&
                      chain.domain !== "" &&
                      chain.name.length > chain.domain.length + 1
                      ? chain.name.slice(chain.domain.length + 1)
                      : chain.name;
                  };
                  const meta = () => {
                    const { running } = tile().chainType;
                    const base = `${running === undefined ? "0" : formatCount(running)} running`;
                    const status = state();
                    return status === "attention"
                      ? `${base} · ${tile().chainType.causes.has("failing") ? "failing" : "no live workers"}`
                      : status === "overdue"
                        ? `${base} · overdue`
                        : status === "waits"
                          ? `${base} · waits on failing`
                          : base;
                  };
                  return (
                    <g
                      role="button"
                      tabindex="0"
                      aria-label={`${name()}, ${meta()}`}
                      aria-pressed={selected() === name() ? "true" : "false"}
                      class={["cursor-pointer outline-none", dimmed() ? "opacity-30" : undefined]}
                      onPointerEnter={(event) => {
                        if (event.pointerType === "mouse" && drag?.moved !== true)
                          setHovered(name());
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
                        if (!suppressClick) select(name());
                      }}
                      onDblClick={() => {
                        flyToChainType(name());
                      }}
                      onKeyDown={(event) => {
                        if (event.key !== "Enter" && event.key !== " ") return;
                        event.preventDefault();
                        select(name());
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
                        stroke-width={selected() === name() || focused() === name() ? 2 : 1}
                        class={[
                          "fill-surface",
                          focused() === name()
                            ? "stroke-accent"
                            : selected() === name()
                              ? "stroke-fg"
                              : hovered() === name()
                                ? "stroke-fg-muted"
                                : "stroke-border",
                        ]}
                      />
                      <Show when={state()}>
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
                      <Show when={tile().detail.name}>
                        <text
                          class="pointer-events-none fill-fg font-mono text-[11.5px] font-medium"
                          x={tile().rect.x + 8}
                          y={tile().rect.y + 14}
                        >
                          {fitLabel(label(), tile().rect.width - 14, 6.9)}
                        </text>
                      </Show>
                      <Show when={tile().detail.meta}>
                        <text
                          class={[
                            "pointer-events-none text-[10.5px]",
                            state() === "attention"
                              ? "fill-error-fg"
                              : state() === "overdue"
                                ? "fill-status-pending-fg"
                                : state() === "waits"
                                  ? "fill-status-blocked-fg"
                                  : "fill-fg-muted",
                          ]}
                          x={tile().rect.x + 8}
                          y={tile().rect.y + 29}
                        >
                          {fitLabel(meta(), tile().rect.width - 14, 5.9)}
                        </text>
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
                                    <Show when={placed().labels}>
                                      <text
                                        class="fill-fg font-mono text-[10.5px]"
                                        x={node().x + 5}
                                        y={node().y + node().height / 2 + 3.5}
                                      >
                                        {fitLabel(step.label, node().width - 8, 6.4)}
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

              <For each={current().domains} keyed={(domain) => domain.name}>
                {(domain) => {
                  const attention = () =>
                    chainTypes().filter(
                      (chainType) =>
                        chainType.chain.domain === domain().name && chainType.causes.size > 0,
                    ).length;
                  const x = () => Math.max(domain().rect.x + 6, 6);
                  const y = () =>
                    Math.min(
                      Math.max(domain().rect.y + 13, 13),
                      domain().rect.y + domain().rect.height - 4,
                    );
                  return (
                    <g>
                      <text
                        role="button"
                        tabindex="0"
                        aria-label={`Zoom to ${domain().name || "other"}`}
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
                          if (!suppressClick) flyToDomain(domain().name);
                        }}
                        onKeyDown={(event) => {
                          if (event.key !== "Enter" && event.key !== " ") return;
                          event.preventDefault();
                          flyToDomain(domain().name);
                        }}
                      >
                        {fitLabel(domain().name || "other", domain().rect.width - 10, 7.4)}
                      </text>
                      <Show when={attention() > 0 && domain().rect.width > 200}>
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

              <g class="pointer-events-none">
                <For each={overlay().arcs} keyed={(arc) => arc.key}>
                  {(arc) => (
                    <path
                      d={arc().path}
                      class={[
                        "fill-none stroke-status-blocked-dot",
                        arc().faint ? "opacity-45" : undefined,
                      ]}
                      stroke-width="1.6"
                      stroke-dasharray="5 3"
                      marker-end="url(#registry-map-dependency)"
                    />
                  )}
                </For>
              </g>

              <For each={overlay().chips} keyed={(chip) => chip.key}>
                {(chip) => (
                  <g
                    role="button"
                    tabindex="0"
                    aria-label={`Go to ${chip().target}`}
                    class="cursor-pointer outline-none"
                    onClick={(event) => {
                      event.stopPropagation();
                      if (!suppressClick) jumpTo(chip().target);
                    }}
                    onKeyDown={(event) => {
                      if (event.key !== "Enter" && event.key !== " ") return;
                      event.preventDefault();
                      jumpTo(chip().target);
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

        <span class="pointer-events-none absolute bottom-2.5 left-2.5 rounded-xs border border-border bg-bg px-1.5 font-mono text-[11px] text-fg-subtle">
          {`${view().zoom.toFixed(1)}× · ${
            showAll()
              ? "every dependency in view"
              : focus() !== undefined
                ? `dependencies of ${focus()!.label}`
                : "hover a tile for its dependencies"
          }`}
        </span>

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
                <For each={map().domains}>
                  {(domain) => (
                    <rect
                      x={domain.rect.x * scaleX}
                      y={domain.rect.y * scaleY()}
                      width={domain.rect.width * scaleX}
                      height={domain.rect.height * scaleY()}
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

      <div class="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-fg-muted">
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
          <span class="w-5 border-t-[1.5px] border-dashed border-status-blocked-dot" />
          waits on, arrow at the waiting step
        </span>
        <span class="inline-flex items-center gap-1.5">
          <span class="h-2.5 w-4 rounded-[2px] border-[1.5px] border-status-blocked-dot bg-status-blocked-bg" />
          step with blocked jobs
        </span>
        <span class="inline-flex items-center gap-1.5">
          <span class="h-2.5 w-4 rounded-[2px] border-[1.5px] border-error-dot bg-error-bg" />
          failing step
        </span>
      </div>

      <Show
        when={selection()}
        fallback={
          <p class="mt-4 border-t border-border pt-4 text-xs text-fg-subtle">
            Select a chain type for its health and dependencies. Double-click to zoom to it.
          </p>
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
                            jumpTo(wait.chainType);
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
                            jumpTo(unblock.chainType);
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

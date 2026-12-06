import {
  InfiniteQueryObserver,
  QueryClient,
  QueryObserver,
  environmentManager,
  focusManager,
} from "@tanstack/solid-query";
import { flush } from "solid-js";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  MAX_REFRESHED_PAGES,
  createAutoRefresh,
  createManualRefresh,
  parseAutoRefresh,
} from "./createRefresh.ts";

const storageKey = "queuert-dashboard:/:auto-refresh";
const intervalMs = 5_000;

const observeCountingQuery = (queryClient: QueryClient, staleTime = 0) => {
  let fetches = 0;
  const observer = new QueryObserver(queryClient, {
    queryKey: ["counting"],
    queryFn: async () => ++fetches,
    staleTime,
  });
  const unsubscribe = observer.subscribe(() => {});
  return { fetches: () => fetches, unsubscribe };
};

beforeEach(() => {
  const items = new Map<string, string>();
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => {
      items.set(key, value);
    },
  });
  environmentManager.setIsServer(() => false);
  vi.useFakeTimers();
});

afterEach(() => {
  focusManager.setFocused(undefined);
  environmentManager.setIsServer(() => true);
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("auto-refresh", () => {
  it("is on unless it was turned off", () => {
    expect(parseAutoRefresh(null)).toBe(true);
    expect(parseAutoRefresh("on")).toBe(true);
    expect(parseAutoRefresh("off")).toBe(false);
  });

  it("keeps the setting across page loads", () => {
    const first = createAutoRefresh({ storageKey, queryClient: new QueryClient(), intervalMs });
    first.setEnabled(false);

    const second = createAutoRefresh({ storageKey, queryClient: new QueryClient(), intervalMs });
    flush();

    expect(localStorage.getItem(storageKey)).toBe("off");
    expect(second.enabled()).toBe(false);
  });

  it("refetches the queries on screen every interval while on and stops while off", async () => {
    const queryClient = new QueryClient();
    const autoRefresh = createAutoRefresh({ storageKey, queryClient, intervalMs });
    const query = observeCountingQuery(queryClient);
    await vi.advanceTimersByTimeAsync(0);
    expect(query.fetches()).toBe(1);

    await vi.advanceTimersByTimeAsync(intervalMs * 2);
    expect(query.fetches()).toBe(3);

    autoRefresh.setEnabled(false);
    await vi.advanceTimersByTimeAsync(intervalMs * 3);
    expect(query.fetches()).toBe(3);

    autoRefresh.setEnabled(true);
    await vi.advanceTimersByTimeAsync(intervalMs);
    expect(query.fetches()).toBe(4);

    query.unsubscribe();
    await vi.advanceTimersByTimeAsync(intervalMs * 3);
    expect(query.fetches()).toBe(4);
  });

  it("stops refetching a list once more pages are loaded than it refreshes", async () => {
    const queryClient = new QueryClient();
    createAutoRefresh({ storageKey, queryClient, intervalMs });
    let fetches = 0;
    const observer = new InfiniteQueryObserver(queryClient, {
      queryKey: ["list"],
      queryFn: async ({ pageParam }) => {
        fetches += 1;
        return pageParam;
      },
      initialPageParam: 0,
      getNextPageParam: (last: number) => last + 1,
    });
    const unsubscribe = observer.subscribe(() => {});
    await vi.advanceTimersByTimeAsync(0);
    for (let page = 1; page < MAX_REFRESHED_PAGES; page += 1) await observer.fetchNextPage();
    fetches = 0;

    await vi.advanceTimersByTimeAsync(intervalMs);
    expect(fetches).toBe(MAX_REFRESHED_PAGES);

    await observer.fetchNextPage();
    fetches = 0;
    await vi.advanceTimersByTimeAsync(intervalMs * 3);
    expect(fetches).toBe(0);
    unsubscribe();
  });

  it("leaves a query that sets its own interval alone", async () => {
    const queryClient = new QueryClient();
    createAutoRefresh({ storageKey, queryClient, intervalMs });
    let fetches = 0;
    const observer = new QueryObserver(queryClient, {
      queryKey: ["registry"],
      queryFn: async () => ++fetches,
      refetchInterval: false,
    });
    const unsubscribe = observer.subscribe(() => {});
    await vi.advanceTimersByTimeAsync(intervalMs * 3);
    expect(fetches).toBe(1);
    unsubscribe();
  });

  it("skips refetches while the tab is hidden", async () => {
    const queryClient = new QueryClient();
    createAutoRefresh({ storageKey, queryClient, intervalMs });
    const query = observeCountingQuery(queryClient, Infinity);
    await vi.advanceTimersByTimeAsync(0);

    focusManager.setFocused(false);
    await vi.advanceTimersByTimeAsync(intervalMs * 3);
    expect(query.fetches()).toBe(1);

    focusManager.setFocused(true);
    await vi.advanceTimersByTimeAsync(intervalMs);
    expect(query.fetches()).toBe(2);
    query.unsubscribe();
  });

  it("follows the setting changed in another tab", async () => {
    vi.stubGlobal("window", new EventTarget());
    const queryClient = new QueryClient();
    const autoRefresh = createAutoRefresh({ storageKey, queryClient, intervalMs });
    const stopSyncing = autoRefresh.syncAcrossTabs();
    const query = observeCountingQuery(queryClient);
    await vi.advanceTimersByTimeAsync(0);

    window.dispatchEvent(Object.assign(new Event("storage"), { key: storageKey, newValue: "off" }));
    flush();
    await vi.advanceTimersByTimeAsync(intervalMs * 2);

    expect(autoRefresh.enabled()).toBe(false);
    expect(query.fetches()).toBe(1);
    stopSyncing();
    query.unsubscribe();
  });
});

describe("manual refresh", () => {
  it("refetches fresh queries on screen once, however often it is pressed meanwhile", async () => {
    const queryClient = new QueryClient();
    createAutoRefresh({ storageKey, queryClient, intervalMs }).setEnabled(false);
    const manualRefresh = createManualRefresh(queryClient);
    const query = observeCountingQuery(queryClient, Infinity);
    await vi.advanceTimersByTimeAsync(0);

    const refreshed = Promise.all([manualRefresh.refresh(), manualRefresh.refresh()]);
    flush();
    expect(manualRefresh.refreshing()).toBe(true);
    await vi.advanceTimersByTimeAsync(0);
    await refreshed;
    flush();

    expect(manualRefresh.refreshing()).toBe(false);
    expect(query.fetches()).toBe(2);
    query.unsubscribe();
  });
});

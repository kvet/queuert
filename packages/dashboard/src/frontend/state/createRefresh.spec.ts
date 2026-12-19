import {
  InfiniteQueryObserver,
  QueryClient,
  QueryObserver,
  environmentManager,
  focusManager,
} from "@tanstack/solid-query";
import { flush } from "solid-js";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { MAX_REFRESHED_PAGES, createRefresh, refetchEvery } from "./createRefresh.ts";

const intervalMs = 5_000;

const createQueryClient = () =>
  new QueryClient({
    defaultOptions: {
      queries: { refetchInterval: refetchEvery(intervalMs), refetchIntervalInBackground: false },
    },
  });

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
  environmentManager.setIsServer(() => false);
  vi.useFakeTimers();
});

afterEach(() => {
  focusManager.setFocused(undefined);
  environmentManager.setIsServer(() => true);
  vi.useRealTimers();
});

describe("auto-refresh", () => {
  it("refetches the queries on screen every interval", async () => {
    const queryClient = createQueryClient();
    const query = observeCountingQuery(queryClient);
    await vi.advanceTimersByTimeAsync(0);
    expect(query.fetches()).toBe(1);

    await vi.advanceTimersByTimeAsync(intervalMs * 2);
    expect(query.fetches()).toBe(3);

    query.unsubscribe();
    await vi.advanceTimersByTimeAsync(intervalMs * 3);
    expect(query.fetches()).toBe(3);
  });

  it("stops refetching a list once more pages are loaded than it refreshes", async () => {
    const queryClient = createQueryClient();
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
    const queryClient = createQueryClient();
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
    const queryClient = createQueryClient();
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
});

describe("refresh", () => {
  it("refetches fresh queries on screen once, however often it is pressed meanwhile", async () => {
    const queryClient = new QueryClient();
    const refresh = createRefresh(queryClient);
    const query = observeCountingQuery(queryClient, Infinity);
    await vi.advanceTimersByTimeAsync(0);

    const refreshed = Promise.all([refresh.now(), refresh.now()]);
    flush();
    expect(refresh.refreshing()).toBe(true);
    await vi.advanceTimersByTimeAsync(0);
    await refreshed;
    flush();

    expect(refresh.refreshing()).toBe(false);
    expect(query.fetches()).toBe(2);
    query.unsubscribe();
  });

  it("tracks when data was last loaded, by auto-refresh or on demand", async () => {
    const queryClient = createQueryClient();
    const refresh = createRefresh(queryClient);
    expect(refresh.updatedAt()).toBeUndefined();

    const query = observeCountingQuery(queryClient, Infinity);
    await vi.advanceTimersByTimeAsync(0);
    flush();
    const firstLoad = Date.now();
    expect(refresh.updatedAt()).toBe(firstLoad);

    await vi.advanceTimersByTimeAsync(intervalMs);
    flush();
    expect(refresh.updatedAt()).toBe(firstLoad + intervalMs);

    await vi.advanceTimersByTimeAsync(1_000);
    await refresh.now();
    flush();
    expect(refresh.updatedAt()).toBe(firstLoad + intervalMs + 1_000);
    query.unsubscribe();
  });
});

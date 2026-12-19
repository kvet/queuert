import type { Query, QueryClient } from "@tanstack/solid-query";
import { type Accessor, createSignal } from "solid-js";

export const MAX_REFRESHED_PAGES = 3;

const loadedPages = (data: unknown): number =>
  typeof data === "object" && data !== null && "pages" in data && Array.isArray(data.pages)
    ? data.pages.length
    : 0;

export const refetchEvery =
  (intervalMs: number) =>
  (query: Query): number | false =>
    loadedPages(query.state.data) <= MAX_REFRESHED_PAGES ? intervalMs : false;

export type Refresh = {
  refreshing: Accessor<boolean>;
  updatedAt: Accessor<number | undefined>;
  now: () => Promise<void>;
};

export const createRefresh = (queryClient: QueryClient): Refresh => {
  let inFlight: Promise<void> | undefined;
  const [refreshing, setRefreshing] = createSignal(false);
  const [updatedAt, setUpdatedAt] = createSignal<number | undefined>(undefined);
  queryClient.getQueryCache().subscribe((event) => {
    if (event.type === "updated" && event.action.type === "success") {
      const at = event.query.state.dataUpdatedAt;
      setUpdatedAt((previous) => Math.max(previous ?? 0, at));
    }
  });
  return {
    refreshing,
    updatedAt,
    now: async () => {
      inFlight ??= (async () => {
        setRefreshing(true);
        try {
          await queryClient.invalidateQueries();
        } finally {
          inFlight = undefined;
          setRefreshing(false);
        }
      })();
      return inFlight;
    },
  };
};

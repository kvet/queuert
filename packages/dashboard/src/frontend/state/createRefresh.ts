import type { QueryClient } from "@tanstack/solid-query";
import { type Accessor, createSignal } from "solid-js";

export const MAX_REFRESHED_PAGES = 3;

const loadedPages = (data: unknown): number =>
  typeof data === "object" && data !== null && "pages" in data && Array.isArray(data.pages)
    ? data.pages.length
    : 0;

export const parseAutoRefresh = (stored: string | null): boolean => stored !== "off";

export type AutoRefresh = {
  intervalMs: number;
  enabled: Accessor<boolean>;
  setEnabled: (next: boolean) => void;
  syncAcrossTabs: () => () => void;
};

export const createAutoRefresh = (options: {
  storageKey: string;
  queryClient: QueryClient;
  intervalMs: number;
}): AutoRefresh => {
  let current = true;
  try {
    current = parseAutoRefresh(localStorage.getItem(options.storageKey));
  } catch {}
  const [enabled, setEnabledSignal] = createSignal(current);

  const defaults = options.queryClient.getDefaultOptions();
  options.queryClient.setDefaultOptions({
    ...defaults,
    queries: {
      ...defaults.queries,
      refetchInterval: (query) =>
        current && loadedPages(query.state.data) <= MAX_REFRESHED_PAGES
          ? options.intervalMs
          : false,
      refetchIntervalInBackground: false,
    },
  });

  const apply = (next: boolean) => {
    current = next;
    setEnabledSignal(next);
    for (const query of options.queryClient.getQueryCache().getAll()) {
      for (const observer of query.observers) observer.setOptions(observer.options);
    }
  };

  return {
    intervalMs: options.intervalMs,
    enabled,
    setEnabled: (next) => {
      try {
        localStorage.setItem(options.storageKey, next ? "on" : "off");
      } catch {}
      apply(next);
    },
    syncAcrossTabs: () => {
      const onStorage = (event: { key: string | null; newValue: string | null }) => {
        if (event.key === options.storageKey || event.key === null) {
          apply(parseAutoRefresh(event.newValue));
        }
      };
      window.addEventListener("storage", onStorage);
      return () => {
        window.removeEventListener("storage", onStorage);
      };
    },
  };
};

export type ManualRefresh = {
  refreshing: Accessor<boolean>;
  refresh: () => Promise<void>;
};

export const createManualRefresh = (queryClient: QueryClient): ManualRefresh => {
  let inFlight: Promise<void> | undefined;
  const [refreshing, setRefreshing] = createSignal(false);
  return {
    refreshing,
    refresh: async () => {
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

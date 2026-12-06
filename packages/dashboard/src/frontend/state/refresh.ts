import { dashboardStorageKey } from "@queuert/ui/lib";

import { basePath } from "../base.ts";
import {
  type AutoRefresh,
  type ManualRefresh,
  createAutoRefresh,
  createManualRefresh,
} from "./createRefresh.ts";
import { queryClient } from "./queries.ts";

export const autoRefresh: AutoRefresh = createAutoRefresh({
  storageKey: dashboardStorageKey(basePath, "auto-refresh"),
  queryClient,
  intervalMs: 5_000,
});

export const manualRefresh: ManualRefresh = createManualRefresh(queryClient);

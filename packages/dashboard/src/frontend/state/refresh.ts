import { type Refresh, createRefresh } from "./createRefresh.ts";
import { queryClient } from "./queries.ts";

export const refresh: Refresh = createRefresh(queryClient);

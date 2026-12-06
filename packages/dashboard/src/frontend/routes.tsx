import { useNavigate, useSearchParams } from "@solidjs/router";
import { type Component, Show, createEffect, lazy } from "solid-js";

import { appHref } from "./base.ts";

const ChainDetail = lazy(async () => ({
  default: (await import("./pages/ChainDetail.tsx")).ChainDetail,
}));
const ChainList = lazy(async () => ({
  default: (await import("./pages/ChainList.tsx")).ChainList,
}));
const Find = lazy(async () => ({ default: (await import("./pages/Find.tsx")).Find }));
const JobDetail = lazy(async () => ({
  default: (await import("./pages/JobDetail.tsx")).JobDetail,
}));
const JobList = lazy(async () => ({ default: (await import("./pages/JobList.tsx")).JobList }));
const Overview = lazy(async () => ({ default: (await import("./pages/Overview.tsx")).Overview }));
const ChainTypes = lazy(async () => ({ default: (await import("./pages/Types.tsx")).ChainTypes }));
const JobTypes = lazy(async () => ({ default: (await import("./pages/Types.tsx")).JobTypes }));
const WorkerDetail = lazy(async () => ({
  default: (await import("./pages/WorkerDetail.tsx")).WorkerDetail,
}));
const WorkerList = lazy(async () => ({
  default: (await import("./pages/WorkerList.tsx")).WorkerList,
}));

const redirectIds = (List: Component) => () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const ids = () => searchParams.ids as string | undefined;
  createEffect(ids, (value) => {
    if (value) navigate(appHref(`/find?ids=${encodeURIComponent(value)}`), { replace: true });
  });
  return (
    <Show when={!ids()}>
      <List />
    </Show>
  );
};

export const routes = [
  { path: "/", component: Overview },
  { path: "/chains/types", component: ChainTypes },
  { path: "/chains", component: redirectIds(ChainList) },
  { path: "/chains/:id", component: ChainDetail },
  { path: "/jobs/types", component: JobTypes },
  { path: "/jobs", component: redirectIds(JobList) },
  { path: "/jobs/:id", component: JobDetail },
  { path: "/workers", component: WorkerList },
  { path: "/workers/:id", component: WorkerDetail },
  { path: "/find", component: Find },
];

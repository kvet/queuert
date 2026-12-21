import { lazy } from "solid-js";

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

export const routes = [
  { path: "/", component: Overview },
  { path: "/chains/types", component: ChainTypes },
  { path: "/chains", component: ChainList },
  { path: "/chains/:id", component: ChainDetail },
  { path: "/jobs/types", component: JobTypes },
  { path: "/jobs", component: JobList },
  { path: "/jobs/:id", component: JobDetail },
  { path: "/workers", component: WorkerList },
  { path: "/workers/:id", component: WorkerDetail },
  { path: "/find", component: Find },
];

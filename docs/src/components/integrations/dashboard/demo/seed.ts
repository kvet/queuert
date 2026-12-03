import {
  createIdGenerator,
  healthDefinitions,
  jobTypes,
  populateScenarios,
} from "example-observability-dashboard/scenarios";
import {
  type Client,
  createClient,
  type InProcessStateAdapter,
  createInProcessStateAdapter,
} from "queuert";

export type DashboardDemoView =
  | "overview"
  | "chain-types"
  | "job-types"
  | "chains-list"
  | "chain-detail"
  | "jobs-list"
  | "job-detail"
  | "workers-list"
  | "worker-detail"
  | "find";

export const seedDashboardDemo = async (): Promise<{
  client: Client<any, InProcessStateAdapter>;
  healthDefinitions: typeof healthDefinitions;
  paths: Record<DashboardDemoView, string>;
}> => {
  const generateId = createIdGenerator(1);
  const stateAdapter = createInProcessStateAdapter({
    generateJobId: generateId,
    generateWorkerId: generateId,
  });
  const client = createClient({ stateAdapter, jobTypes });

  const { orderChain, importChain, failingChain, liveWorkerId } = await populateScenarios({
    client,
    stateAdapter,
    withTransaction: (fn) => stateAdapter.withTransaction((ctx) => fn(ctx)),
  });

  return {
    client,
    healthDefinitions,
    paths: {
      overview: "/",
      "chain-types": "/chains/types",
      "job-types": "/jobs/types",
      "chains-list": "/chains?typeName=payment:authorize",
      "chain-detail": `/chains/${importChain.id}`,
      "jobs-list": "/jobs?typeName=payment:capture",
      "job-detail": `/jobs/${failingChain.id}`,
      "workers-list": "/workers",
      "worker-detail": `/workers/${liveWorkerId}`,
      find: `/find?ids=${[orderChain.id, liveWorkerId, generateId()].join(",")}`,
    },
  };
};

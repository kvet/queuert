import { reportErrors } from "@queuert/helpers/report-errors";
import type { Mode } from "@queuert/sync-async";

import type { ObservabilityHelper } from "../observability-adapter/observability-helper.ts";
import type { StateAdapter } from "./state-adapter.ts";

export const wrapStateAdapterWithLogging = <
  TStateAdapter extends StateAdapter<any, any, any, Mode>,
>({
  stateAdapter,
  observabilityHelper,
}: {
  stateAdapter: TStateAdapter;
  observabilityHelper: ObservabilityHelper;
}): TStateAdapter => {
  const sync = stateAdapter.sync === true;
  const wrap = <T extends (...args: never[]) => unknown>(
    operationName: Extract<keyof StateAdapter<any, any, any, Mode>, string>,
    fn: T,
  ): T =>
    reportErrors(
      fn,
      (error) => {
        observabilityHelper.stateAdapterError(operationName, error);
      },
      { sync },
    );

  return {
    ...stateAdapter,

    getChains: wrap("getChains", stateAdapter.getChains),
    getChainTails: wrap("getChainTails", stateAdapter.getChainTails),
    getJobs: wrap("getJobs", stateAdapter.getJobs),
    getWorkers: wrap("getWorkers", stateAdapter.getWorkers),
    lockIdentityKeys: wrap("lockIdentityKeys", stateAdapter.lockIdentityKeys),
    createJobs: wrap("createJobs", stateAdapter.createJobs),
    continueJobs: wrap("continueJobs", stateAdapter.continueJobs),
    completeJobs: wrap("completeJobs", stateAdapter.completeJobs),
    rescheduleJobs: wrap("rescheduleJobs", stateAdapter.rescheduleJobs),
    setChainPriorities: wrap("setChainPriorities", stateAdapter.setChainPriorities),
    deleteChains: wrap("deleteChains", stateAdapter.deleteChains),
    startJobAttempts: wrap("startJobAttempts", stateAdapter.startJobAttempts),
    getStartAttemptDelayMs: wrap("getStartAttemptDelayMs", stateAdapter.getStartAttemptDelayMs),
    addJobsBlockers: wrap("addJobsBlockers", stateAdapter.addJobsBlockers),
    getJobsBlockers: wrap("getJobsBlockers", stateAdapter.getJobsBlockers),
    blockJobs: wrap("blockJobs", stateAdapter.blockJobs),
    unblockJobs: wrap("unblockJobs", stateAdapter.unblockJobs),
    startWorker: wrap("startWorker", stateAdapter.startWorker),
    extendWorkerLease: wrap("extendWorkerLease", stateAdapter.extendWorkerLease),
    stopWorker: wrap("stopWorker", stateAdapter.stopWorker),
    getChainTypeNames: wrap("getChainTypeNames", stateAdapter.getChainTypeNames),
    getJobTypeNames: wrap("getJobTypeNames", stateAdapter.getJobTypeNames),
    countChains: wrap("countChains", stateAdapter.countChains),
    countJobs: wrap("countJobs", stateAdapter.countJobs),
    countWorkers: wrap("countWorkers", stateAdapter.countWorkers),
    countWorkerJobs: wrap("countWorkerJobs", stateAdapter.countWorkerJobs),
    listChains: wrap("listChains", stateAdapter.listChains),
    listJobs: wrap("listJobs", stateAdapter.listJobs),
    listChainJobs: wrap("listChainJobs", stateAdapter.listChainJobs),
    listBlockedJobs: wrap("listBlockedJobs", stateAdapter.listBlockedJobs),
    listWorkers: wrap("listWorkers", stateAdapter.listWorkers),
    listWorkerJobs: wrap("listWorkerJobs", stateAdapter.listWorkerJobs),
  };
};

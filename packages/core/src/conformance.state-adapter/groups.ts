import type { ConformanceGroup } from "../conformance/runner.ts";
import {
  addJobsBlockersGroup,
  addJobsBlockersConcurrentTransactionsGroup,
  addJobsBlockersConcurrentTransactionsTwoConnectionGroup,
  addJobsBlockersLockWaitGroup,
} from "./cases/add-jobs-blockers.ts";
import { blockJobsGroup, blockJobsLockWaitGroup } from "./cases/block-jobs.ts";
import { closeGroup } from "./cases/close.ts";
import { completeJobsGroup, completeJobsHeldTransactionGroup } from "./cases/complete-jobs.ts";
import { continueJobsGroup } from "./cases/continue-jobs.ts";
import { countCapGroup } from "./cases/count-cap.ts";
import { countChainsGroup } from "./cases/count-chains.ts";
import { countJobsGroup } from "./cases/count-jobs.ts";
import { countWorkerJobsGroup } from "./cases/count-worker-jobs.ts";
import { countWorkersGroup } from "./cases/count-workers.ts";
import { createJobsGroup } from "./cases/create-jobs.ts";
import {
  deleteChainsGroup,
  deleteChainsConcurrentTransactionsGroup,
  deleteChainsLockWaitGroup,
} from "./cases/delete-chains.ts";
import {
  extendWorkerLeaseGroup,
  extendWorkerLeaseConcurrentTransactionsGroup,
} from "./cases/extend-worker-lease.ts";
import {
  getChainTailsGroup,
  getChainTailsHeldTransactionGroup,
  getChainTailsConcurrentTransactionsGroup,
} from "./cases/get-chain-tails.ts";
import { getChainTypeNamesGroup } from "./cases/get-chain-type-names.ts";
import {
  getChainsGroup,
  getChainsHeldTransactionGroup,
  getChainsConcurrentTransactionsGroup,
} from "./cases/get-chains.ts";
import { getJobTypeNamesGroup } from "./cases/get-job-type-names.ts";
import {
  getJobsBlockersGroup,
  getJobsBlockersConcurrentTransactionsGroup,
} from "./cases/get-jobs-blockers.ts";
import {
  getJobsGroup,
  getJobsHeldTransactionGroup,
  getJobsConcurrentTransactionsGroup,
} from "./cases/get-jobs.ts";
import {
  getStartAttemptDelayMsGroup,
  getStartAttemptDelayMsConcurrentTransactionsGroup,
} from "./cases/get-start-attempt-delay-ms.ts";
import { getTransactionGroup } from "./cases/get-transaction.ts";
import { getWorkersGroup, getWorkersHeldTransactionGroup } from "./cases/get-workers.ts";
import {
  listBlockedJobsGroup,
  listBlockedJobsConcurrentTransactionsGroup,
} from "./cases/list-blocked-jobs.ts";
import {
  listChainJobsGroup,
  listChainJobsConcurrentTransactionsGroup,
} from "./cases/list-chain-jobs.ts";
import { listChainsGroup, listChainsConcurrentTransactionsGroup } from "./cases/list-chains.ts";
import { listJobsGroup, listJobsConcurrentTransactionsGroup } from "./cases/list-jobs.ts";
import { listWorkerJobsGroup } from "./cases/list-worker-jobs.ts";
import { listWorkersGroup } from "./cases/list-workers.ts";
import {
  lockIdentityKeysGroup,
  lockIdentityKeysLockWaitGroup,
} from "./cases/lock-identity-keys.ts";
import { rescheduleJobsGroup } from "./cases/reschedule-jobs.ts";
import { schemaFenceConcurrentTransactionsGroup, schemaFenceGroup } from "./cases/schema-fence.ts";
import {
  startJobAttemptGroup,
  startJobAttemptHeldTransactionGroup,
  startJobAttemptConcurrentTransactionsGroup,
  startJobAttemptConcurrentTransactionsTwoConnectionGroup,
  startJobAttemptLockWaitGroup,
} from "./cases/start-job-attempt.ts";
import { startWorkerGroup } from "./cases/start-worker.ts";
import { stopWorkerGroup } from "./cases/stop-worker.ts";
import {
  txCallbacksAsyncCallbackGroup,
  txCallbacksGroup,
  txCallbacksSavepointGroup,
} from "./cases/tx-callbacks.ts";
import {
  unblockJobsGroup,
  unblockJobsConcurrentTransactionsGroup,
  unblockJobsConcurrentTransactionsTwoConnectionGroup,
} from "./cases/unblock-jobs.ts";
import {
  withTransactionGroup,
  withTransactionHeldTransactionGroup,
  withTransactionConcurrentTransactionsGroup,
} from "./cases/with-transaction.ts";
import type {
  IsolationLevelConformanceContext,
  LockWaitConformanceContext,
  SavepointConformanceContext,
  SchemaFenceConformanceContext,
  StateAdapterConformanceContext,
} from "./types.ts";

const stateAdapterLockWaitGroups: ConformanceGroup<LockWaitConformanceContext>[] = [
  addJobsBlockersLockWaitGroup,
  blockJobsLockWaitGroup,
  deleteChainsLockWaitGroup,
  lockIdentityKeysLockWaitGroup,
  startJobAttemptLockWaitGroup,
];

export const stateAdapterBaseGroups: ConformanceGroup<StateAdapterConformanceContext>[] = [
  withTransactionGroup,
  getTransactionGroup,
  txCallbacksGroup,
  getChainsGroup,
  getChainTailsGroup,
  getJobsGroup,
  getWorkersGroup,
  createJobsGroup,
  lockIdentityKeysGroup,
  continueJobsGroup,
  addJobsBlockersGroup,
  getJobsBlockersGroup,
  blockJobsGroup,
  unblockJobsGroup,
  startWorkerGroup,
  extendWorkerLeaseGroup,
  stopWorkerGroup,
  startJobAttemptGroup,
  completeJobsGroup,
  getStartAttemptDelayMsGroup,
  rescheduleJobsGroup,
  deleteChainsGroup,
  getJobTypeNamesGroup,
  getChainTypeNamesGroup,
  countJobsGroup,
  countChainsGroup,
  countWorkersGroup,
  countWorkerJobsGroup,
  listChainsGroup,
  listJobsGroup,
  listChainJobsGroup,
  listBlockedJobsGroup,
  listWorkersGroup,
  listWorkerJobsGroup,
  closeGroup,
];

export const stateAdapterAsyncGroups: ConformanceGroup<StateAdapterConformanceContext>[] = [
  withTransactionHeldTransactionGroup,
  txCallbacksAsyncCallbackGroup,
  getWorkersHeldTransactionGroup,
  startJobAttemptHeldTransactionGroup,
  getChainsHeldTransactionGroup,
  getChainTailsHeldTransactionGroup,
  getJobsHeldTransactionGroup,
  completeJobsHeldTransactionGroup,
];

export const stateAdapterConcurrentTransactionGroups: ConformanceGroup<StateAdapterConformanceContext>[] =
  [
    withTransactionConcurrentTransactionsGroup,
    getChainsConcurrentTransactionsGroup,
    getJobsConcurrentTransactionsGroup,
    addJobsBlockersConcurrentTransactionsGroup,
    getJobsBlockersConcurrentTransactionsGroup,
    unblockJobsConcurrentTransactionsGroup,
    extendWorkerLeaseConcurrentTransactionsGroup,
    startJobAttemptConcurrentTransactionsGroup,
    getStartAttemptDelayMsConcurrentTransactionsGroup,
    deleteChainsConcurrentTransactionsGroup,
    listChainsConcurrentTransactionsGroup,
    listJobsConcurrentTransactionsGroup,
    listChainJobsConcurrentTransactionsGroup,
    listBlockedJobsConcurrentTransactionsGroup,
    getChainTailsConcurrentTransactionsGroup,
  ];

export const stateAdapterConcurrentTransactionTwoConnectionGroups: ConformanceGroup<StateAdapterConformanceContext>[] =
  [
    addJobsBlockersConcurrentTransactionsTwoConnectionGroup,
    unblockJobsConcurrentTransactionsTwoConnectionGroup,
    startJobAttemptConcurrentTransactionsTwoConnectionGroup,
    ...stateAdapterLockWaitGroups.map(
      (group): ConformanceGroup<StateAdapterConformanceContext> => ({
        name: group.name,
        cases: group.cases.map((conformanceCase) => ({
          name: conformanceCase.name,
          run: async ({ createStateAdapter }) => {
            await using stateAdapter = await createStateAdapter();
            await conformanceCase.run({
              createHolderStateAdapter: () => stateAdapter,
              createWaiterStateAdapter: () => stateAdapter,
            });
          },
        })),
      }),
    ),
  ];

export const stateAdapterIsolationLevelGroups: ConformanceGroup<IsolationLevelConformanceContext>[] =
  (
    [
      ["READ COMMITTED", "REPEATABLE READ"],
      ["READ COMMITTED", "SERIALIZABLE"],
      ["SERIALIZABLE", "REPEATABLE READ"],
    ] as const
  ).flatMap(([holderIsolationLevel, waiterIsolationLevel]) =>
    stateAdapterLockWaitGroups.map((group) => ({
      name: `${group.name} (holder at ${holderIsolationLevel}, waiter at ${waiterIsolationLevel})`,
      cases: group.cases.map((conformanceCase) => ({
        name: conformanceCase.name,
        run: async ({ createIsolationLevelStateAdapter }) =>
          conformanceCase.run({
            createHolderStateAdapter: () => createIsolationLevelStateAdapter(holderIsolationLevel),
            createWaiterStateAdapter: () => createIsolationLevelStateAdapter(waiterIsolationLevel),
          }),
      })),
    })),
  );

export const stateAdapterSchemaFenceGroups: ConformanceGroup<SchemaFenceConformanceContext>[] = [
  schemaFenceGroup,
];

export const stateAdapterSchemaFenceConcurrentTransactionGroups: ConformanceGroup<SchemaFenceConformanceContext>[] =
  [schemaFenceConcurrentTransactionsGroup];

export const stateAdapterCountCapGroups: ConformanceGroup<StateAdapterConformanceContext>[] = [
  countCapGroup,
];

export const stateAdapterSavepointGroups: ConformanceGroup<SavepointConformanceContext>[] = [
  txCallbacksSavepointGroup,
];

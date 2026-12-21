import { createClient, defineJobTypes } from "../3-chain-middlewares/api.ts";
import { type PgTxContext, type StateAdapter, typed } from "../core.ts";
import {
  type RecurrenceStateAdapter,
  createRecurrenceJobTypes,
  createRecurrenceMiddleware,
  createRecurrenceProcessors,
  defineRecurrenceMiddleware,
} from "./api.ts";

declare const stateAdapter: StateAdapter<PgTxContext, "async"> &
  RecurrenceStateAdapter<PgTxContext, "async">;
declare const syncStateAdapter: StateAdapter<{ database: unknown }, "sync"> &
  RecurrenceStateAdapter<{ database: unknown }, "sync">;
declare const nextCron: (cron: string, after: Date) => Date;

const recurrence = defineRecurrenceMiddleware({ name: "recurrence" });
const cronRecurrence = defineRecurrenceMiddleware({
  name: "cronRecurrence",
  rule: typed<{ cron: string }>(),
});

const jobTypes = defineJobTypes({
  "send-digest": { entry: true, input: typed<{ userId: string }>(), middlewares: [recurrence] },
  "nightly-report": { entry: true, input: typed<null>(), middlewares: [cronRecurrence] },
});

const client = createClient({
  stateAdapter,
  // Each tick is a `queuert/recurrence/tick` chain, due when its run is.
  jobTypes: [
    jobTypes,
    createRecurrenceJobTypes(recurrence),
    createRecurrenceJobTypes(cronRecurrence),
  ],
  chainMiddlewares: [
    createRecurrenceMiddleware(recurrence, { stateAdapter }),
    createRecurrenceMiddleware(cronRecurrence, {
      stateAdapter,
      nextRun: ({ rule, after }) => nextCron(rule.cron, after),
    }),
  ],
});

export const recurrenceProcessors = [
  createRecurrenceProcessors({ definition: recurrence, client }),
  createRecurrenceProcessors({ definition: cronRecurrence, client }),
];

export const useCases = async (txCtx: PgTxContext) => {
  // At every boot: under a running recurrence the last run comes back, with the request stored
  // for the next ticks.
  const digest = await client.createChain({
    ...txCtx,
    typeName: "send-digest",
    input: { userId: "u1" },
    recurrence: { key: "digest:u1", rule: { afterMs: 86_400_000 } },
  });
  digest.recurrenceExisted satisfies boolean;

  // A one-off run beside it.
  await client.createChain({ ...txCtx, typeName: "send-digest", input: { userId: "u1" } });

  await client.createChain({
    ...txCtx,
    typeName: "nightly-report",
    input: null,
    cronRecurrence: { key: "nightly", rule: { cron: "0 3 * * *" } },
  });

  const current = await client.middlewares.recurrence.getRecurrence({ ...txCtx, key: "digest:u1" });
  current?.nextAt satisfies Date | undefined;
  await client.middlewares.recurrence.stopRecurrence({ ...txCtx, key: "digest:u1" });

  await client.createChain({
    ...txCtx,
    typeName: "send-digest",
    input: { userId: "u1" },
    // @ts-expect-error a cron rule on an `afterMs` recurrence
    recurrence: { key: "digest:u1", rule: { cron: "0 3 * * *" } },
  });
};

// The same middleware over a sync adapter, in its mode.
export const syncUseCase = (txCtx: { database: unknown }) => {
  const syncClient = createClient({
    stateAdapter: syncStateAdapter,
    jobTypes: [
      jobTypes,
      createRecurrenceJobTypes(recurrence),
      createRecurrenceJobTypes(cronRecurrence),
    ],
    chainMiddlewares: [
      createRecurrenceMiddleware(recurrence, { stateAdapter: syncStateAdapter }),
      createRecurrenceMiddleware(cronRecurrence, { stateAdapter: syncStateAdapter }),
    ],
  });
  const run = syncClient.createChain({
    ...txCtx,
    typeName: "send-digest",
    input: { userId: "u1" },
    recurrence: { key: "digest:u1", rule: { afterMs: 60_000 } },
  });
  run.recurrenceExisted satisfies boolean;
};

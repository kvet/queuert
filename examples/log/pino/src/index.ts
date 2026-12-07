import { createSqliteStateAdapter } from "@queuert/sqlite";
import Database from "better-sqlite3";
import { createBetterSqlite3StateProvider } from "example-sqlite-state-better-sqlite3/provider";
import pino, { type Logger } from "pino";
import {
  type AttemptMiddleware,
  createClient,
  createWorkerRunner,
  createProcessors,
  defineJobTypes,
  typed,
} from "queuert";

import { createPinoLog } from "./log.ts";

// ============================================================
// Contextual Logging via logger injection (attemptMiddleware)
// ============================================================

// Create root Pino logger
const logger = pino({
  transport: {
    target: "pino-pretty",
    options: {
      colorize: true,
    },
  },
});

// Define job types
const jobTypes = defineJobTypes({
  greet: {
    entry: true,
    input: typed<{ name: string }>(),
    output: typed<{ greeting: string }>(),
  },
  "might-fail": {
    entry: true,
    input: typed<{ shouldFail: boolean }>(),
    output: typed<{ success: true }>(),
  },
});

// Create adapters and queuert client
using drivers = new DisposableStack();
const db = drivers.adopt(new Database(":memory:"), (db) => {
  db.close();
});
using stateAdapter = createSqliteStateAdapter({
  stateProvider: createBetterSqlite3StateProvider({ db }),
});
stateAdapter.migrateToLatest();
// #region client
const log = createPinoLog(logger);

const client = createClient({
  stateAdapter,
  log,
  jobTypes,
});
// #endregion

// Middleware that injects a child logger pre-bound to the handler call's jobs.
// The handler receives `log` in its typed ctx — no AsyncLocalStorage, no mixin.
const loggerInjectionMiddleware: AttemptMiddleware<typeof stateAdapter, { log: Logger }> = {
  wrapHandler: async ({ jobs, workerId, workerSlot, next }) =>
    next({
      log: logger.child({
        jobAttempts: jobs.map((job) => ({
          jobId: job.id,
          typeName: job.typeName,
          chainTypeName: job.chainTypeName,
          attempt: job.attempt,
          workerId,
          workerSlot,
        })),
      }),
    }),
};

// Create and start the worker runner with the middleware
await using workerRunner = createWorkerRunner({
  client,
  processors: createProcessors({
    client,
    jobTypes,
    attemptMiddleware: [loggerInjectionMiddleware],
    processors: {
      greet: {
        attemptHandler: async ({ job, log, applyJobOutcome }) => {
          // `log` is already bound to this job's context
          log.info("Starting to process greeting");
          log.info({ name: job.input.name }, "Generating greeting");

          stateAdapter.withTransaction((ctx) =>
            applyJobOutcome({
              ...ctx,
              output: { greeting: `Hello, ${job.input.name}!` },
            }),
          );
        },
      },
      "might-fail": {
        attemptHandler: async ({ job, log, applyJobOutcome }) => {
          log.info("Processing might-fail job");

          if (job.input.shouldFail && job.attempt < 2) {
            log.warn("About to throw simulated error");
            throw new Error("Simulated failure for demonstration");
          }

          log.info("Job succeeded");

          stateAdapter.withTransaction((ctx) =>
            applyJobOutcome({ ...ctx, output: { success: true as const } }),
          );
        },
        backoffConfig: { initialDelayMs: 100, maxDelayMs: 100 },
      },
    },
  }),
});

// Start worker runner
await workerRunner.start();

// Run successful job
logger.info("--- Running successful job ---");
const successChain = stateAdapter.withTransaction((ctx) =>
  client.createChain({
    ...ctx,
    typeName: "greet",
    input: { name: "World" },
  }),
);
await client.awaitChain({ chain: successChain, timeoutMs: 5000 });

// Run job that fails then succeeds (demonstrates error logging with stack trace)
logger.info("--- Running job that fails first attempt ---");
const failThenSucceedChain = stateAdapter.withTransaction((ctx) =>
  client.createChain({
    ...ctx,
    typeName: "might-fail",
    input: { shouldFail: true },
  }),
);
await client.awaitChain({ chain: failThenSucceedChain, timeoutMs: 5000 });

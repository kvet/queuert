import { createSqliteStateAdapter } from "@queuert/sqlite";
import Database from "better-sqlite3";
import { createBetterSqlite3StateProvider } from "example-sqlite-state-better-sqlite3/provider";
import {
  type AttemptMiddleware,
  createClient,
  createWorkerRunner,
  createProcessors,
  defineJobTypes,
  typed,
} from "queuert";
import winston from "winston";

import { createWinstonLog } from "./log.ts";

// ============================================================
// Contextual Logging via logger injection (attemptMiddleware)
// ============================================================

type JobAttemptMeta = {
  jobId: string;
  typeName: string;
  chainTypeName: string;
  attempt: number;
  workerId: string;
  workerSlot: number;
};

// Create Winston logger (no AsyncLocalStorage, no global format hook)
const logger = winston.createLogger({
  level: "info",
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.errors({ stack: true }),
    winston.format.printf(({ timestamp, level, message, type, error, jobAttempts, ...meta }) => {
      const jobStr = Array.isArray(jobAttempts)
        ? ` [job:${(jobAttempts as JobAttemptMeta[]).map((jobAttempt) => `${jobAttempt.typeName}#${jobAttempt.attempt}`).join(", ")}]`
        : "";
      const metaStr = Object.keys(meta).length ? ` ${JSON.stringify(meta)}` : "";
      const errorStr = error instanceof Error ? `\n${error.stack}` : "";
      const typeStr = typeof type === "string" ? ` [${type}]` : "";
      return `${String(timestamp)} [${level.toUpperCase()}]${typeStr}${jobStr} ${String(message)}${metaStr}${errorStr}`;
    }),
  ),
  transports: [new winston.transports.Console()],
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
const log = createWinstonLog(logger);

const client = createClient({
  stateAdapter,
  log,
  jobTypes,
});
// #endregion

// Middleware that injects a child logger pre-bound to the handler call's jobs.
// The handler receives `log` in its typed ctx — no AsyncLocalStorage, no mixin.
const loggerInjectionMiddleware: AttemptMiddleware<typeof stateAdapter, { log: winston.Logger }> = {
  wrapHandler: async ({ jobs, workerId, workerSlot, next }) =>
    next({
      log: logger.child({
        jobAttempts: jobs.map((job): JobAttemptMeta => ({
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
          log.info("Generating greeting", { name: job.input.name });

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

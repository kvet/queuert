// oxlint-disable no-empty-pattern -- vitest fixtures must destructure their context
import { SpanKind, SpanStatusCode, context, trace } from "@opentelemetry/api";
import { AsyncLocalStorageContextManager } from "@opentelemetry/context-async-hooks";
import {
  AggregationTemporality,
  DataPointType,
  InMemoryMetricExporter,
  MeterProvider,
  PeriodicExportingMetricReader,
} from "@opentelemetry/sdk-metrics";
import {
  InMemorySpanExporter,
  SimpleSpanProcessor,
  TracerProvider,
} from "@opentelemetry/sdk-trace";
import { sleep } from "@queuert/helpers/sleep";
import {
  JobAlreadyCompletedError,
  type Log,
  type NotifyAdapter,
  type StateAdapter,
  type TxHooks,
  createClient,
  createWorkerRunner,
  createProcessors,
  defineJobTypes,
  createInProcessNotifyAdapter,
  createInProcessStateAdapter,
  typed,
} from "queuert";
import { it as baseIt, describe, expect, expectTypeOf, vi } from "vitest";

import { createOtelObservabilityAdapter } from "../observability-adapter/observability-adapter.otel.ts";

const methodToMetricName: Record<string, string> = {
  workerStarted: "queuert.worker.started",
  workerError: "queuert.worker.error",
  workerLeaseLost: "queuert.worker.lease_lost",
  workerStopped: "queuert.worker.stopped",
  jobCreated: "queuert.job.created",
  jobAttemptStarted: "queuert.job.attempt.started",
  jobAttemptLost: "queuert.job.attempt.lost",
  jobAttemptFailed: "queuert.job.attempt.failed",
  jobAttemptCompleted: "queuert.job.attempt.completed",
  jobCompleted: "queuert.job.completed",
  jobAttemptReclaimed: "queuert.job.attempt.reclaimed",
  chainCreated: "queuert.chain.created",
  chainCompleted: "queuert.chain.completed",
  chainDeleted: "queuert.chain.deleted",
  jobRescheduled: "queuert.job.rescheduled",
  jobBlocked: "queuert.job.blocked",
  jobUnblocked: "queuert.job.unblocked",
  notifyAdapterError: "queuert.notify_adapter.error",
  stateAdapterError: "queuert.state_adapter.error",
  // histograms
  chainDuration: "queuert.chain.duration",
  jobDuration: "queuert.job.duration",
  jobAttemptDuration: "queuert.job.attempt.duration",
  jobAttemptBatchSize: "queuert.job.attempt.batch_size",
  // gauges
  jobTypeIdleChange: "queuert.job_type.idle",
  jobTypeProcessingChange: "queuert.job_type.processing",
};

const spanKindMap: Record<string, SpanKind> = {
  PRODUCER: SpanKind.PRODUCER,
  CONSUMER: SpanKind.CONSUMER,
  CLIENT: SpanKind.CLIENT,
  INTERNAL: SpanKind.INTERNAL,
};

const spanStatusMap: Record<string, SpanStatusCode> = {
  UNSET: SpanStatusCode.UNSET,
  OK: SpanStatusCode.OK,
  ERROR: SpanStatusCode.ERROR,
};

// Metric attributes must have bounded values; IDs (job, chain, worker) belong on spans only
const allowedMetricAttributes = new Set([
  "queuert.job.type",
  "queuert.chain.type",
  "queuert.job.continued",
  "queuert.adapter.operation",
]);

const expectBoundedMetricAttributes = (
  lastExport: ReturnType<InMemoryMetricExporter["getMetrics"]>[number] | undefined,
): void => {
  const unexpected = new Set<string>();
  for (const scope of lastExport?.scopeMetrics ?? []) {
    for (const m of scope.metrics) {
      for (const p of m.dataPoints) {
        for (const key of Object.keys(p.attributes)) {
          if (!allowedMetricAttributes.has(key)) unexpected.add(`${m.descriptor.name}: ${key}`);
        }
      }
    }
  }
  expect([...unexpected]).toEqual([]);
};

const it = baseIt
  .extend(
    "stateAdapter",
    async () =>
      createInProcessStateAdapter({ mode: "async" }) as unknown as StateAdapter<
        { $test: true; txHooks: TxHooks },
        string,
        string,
        "async"
      >,
  )
  .extend("notifyAdapter", async (): Promise<NotifyAdapter<"async">> =>
    createInProcessNotifyAdapter({ mode: "async" }),
  )
  .extend(
    "withTransaction",
    async ({ stateAdapter }) =>
      async <T>(cb: (txCtx: { $test: true; txHooks: TxHooks }) => Promise<T>): Promise<T> =>
        stateAdapter.withTransaction(cb),
  )
  .extend("log", async () => vi.fn<Log>())
  .extend(
    "_otelExporter",
    async () => new InMemoryMetricExporter(AggregationTemporality.CUMULATIVE),
  )
  .extend(
    "_otelReader",
    async ({ _otelExporter }) =>
      new PeriodicExportingMetricReader({ exporter: _otelExporter, exportIntervalMillis: 50 }),
  )
  .extend("_otelProvider", async ({ _otelReader }, { onCleanup }) => {
    const provider = new MeterProvider({ readers: [_otelReader] });
    onCleanup(async () => provider.shutdown());
    return provider;
  })
  .extend("_otelTraceExporter", async () => new InMemorySpanExporter())
  .extend("_otelTracerProvider", async ({ _otelTraceExporter }, { onCleanup }) => {
    const provider = new TracerProvider({
      spanProcessors: [new SimpleSpanProcessor({ exporter: _otelTraceExporter })],
    });
    onCleanup(async () => provider.shutdown());
    return provider;
  })
  .extend("_otelContextManager", async ({}, { onCleanup }) => {
    const contextManager = new AsyncLocalStorageContextManager().enable();
    context.setGlobalContextManager(contextManager);
    onCleanup(() => {
      context.disable();
    });
    return contextManager;
  })
  .extend("observabilityAdapter", async ({ _otelProvider, _otelTracerProvider }) =>
    createOtelObservabilityAdapter({
      meter: _otelProvider.getMeter("queuert-test"),
      tracer: _otelTracerProvider.getTracer("queuert-test"),
    }),
  )
  .extend(
    "expectMetrics",
    async ({ _otelReader, _otelExporter }) =>
      async (expected: { method: string; args?: Record<string, unknown> }[]): Promise<void> => {
        await _otelReader.forceFlush();
        const lastExport = _otelExporter.getMetrics().at(-1);
        expectBoundedMetricAttributes(lastExport);

        const gaugeNames = new Set([
          methodToMetricName.jobTypeIdleChange,
          methodToMetricName.jobTypeProcessingChange,
        ]);
        const actualCounts = new Map<string, number>();
        for (const scope of lastExport?.scopeMetrics ?? []) {
          for (const m of scope.metrics) {
            if (m.dataPointType === DataPointType.SUM && !gaugeNames.has(m.descriptor.name)) {
              let count = 0;
              for (const p of m.dataPoints) count += p.value;
              actualCounts.set(m.descriptor.name, count);
            }
          }
        }

        const expectedCounts = new Map<string, number>();
        for (const { method } of expected) {
          const name = methodToMetricName[method] ?? method;
          expectedCounts.set(name, (expectedCounts.get(name) ?? 0) + 1);
        }

        expect(Object.fromEntries(actualCounts)).toEqual(Object.fromEntries(expectedCounts));
      },
  )
  .extend(
    "expectHistograms",
    async ({ _otelReader, _otelExporter }) =>
      async (expected: { method: string; args?: Record<string, unknown> }[]): Promise<void> => {
        await _otelReader.forceFlush();
        const lastExport = _otelExporter.getMetrics().at(-1);
        expectBoundedMetricAttributes(lastExport);

        const actualCounts = new Map<string, number>();
        for (const scope of lastExport?.scopeMetrics ?? []) {
          for (const m of scope.metrics) {
            if (m.dataPointType === DataPointType.HISTOGRAM) {
              let count = 0;
              for (const p of m.dataPoints) count += p.value.count;
              actualCounts.set(m.descriptor.name, count);
            }
          }
        }

        const expectedCounts = new Map<string, number>();
        for (const { method } of expected) {
          const name = methodToMetricName[method] ?? method;
          expectedCounts.set(name, (expectedCounts.get(name) ?? 0) + 1);
        }

        expect(Object.fromEntries(actualCounts)).toEqual(Object.fromEntries(expectedCounts));
      },
  )
  .extend("expectGauges", async ({ _otelReader, _otelExporter }) => {
    const cumulativeExpected = new Map<string, number>();

    return async (expected: {
      jobTypeIdleChange?: { delta: number; typeName?: string; workerId?: string }[];
      jobTypeProcessingChange?: { delta: number; typeName?: string; workerId?: string }[];
    }): Promise<void> => {
      await _otelReader.forceFlush();

      for (const [method, calls] of Object.entries(expected) as [
        "jobTypeIdleChange" | "jobTypeProcessingChange",
        { delta: number; typeName?: string; workerId?: string }[] | undefined,
      ][]) {
        if (!calls) continue;
        const metricName = methodToMetricName[method];
        for (const { delta, typeName } of calls) {
          const key = `${metricName}:${typeName ?? ""}`;
          cumulativeExpected.set(key, (cumulativeExpected.get(key) ?? 0) + delta);
        }
      }

      const lastExport = _otelExporter.getMetrics().at(-1);
      expectBoundedMetricAttributes(lastExport);
      const actualCumulative = new Map<string, number>();
      const gaugeNames = new Set([
        methodToMetricName.jobTypeIdleChange,
        methodToMetricName.jobTypeProcessingChange,
      ]);

      for (const scope of lastExport?.scopeMetrics ?? []) {
        for (const m of scope.metrics) {
          if (m.dataPointType === DataPointType.SUM && gaugeNames.has(m.descriptor.name)) {
            for (const p of m.dataPoints) {
              const attrs = p.attributes as Record<string, string>;
              const key = `${m.descriptor.name}:${attrs["queuert.job.type"] ?? ""}`;
              actualCumulative.set(key, (actualCumulative.get(key) ?? 0) + p.value);
            }
          }
        }
      }

      expect(Object.fromEntries(actualCumulative)).toEqual(Object.fromEntries(cumulativeExpected));
    };
  })
  .extend(
    "expectSpans",
    async ({ _otelTraceExporter }) =>
      async (
        expected: {
          name: string;
          kind?: "PRODUCER" | "CONSUMER" | "CLIENT" | "INTERNAL";
          attributes?: Record<string, unknown>;
          status?: "UNSET" | "OK" | "ERROR";
          parentName?: string;
          links?: number;
          events?: { name: string; attributes?: Record<string, unknown> }[];
        }[],
      ): Promise<void> => {
        const spans = _otelTraceExporter.getFinishedSpans();

        const spanIdToName = new Map<string, string>();
        for (const span of spans) {
          spanIdToName.set(span.spanContext().spanId, span.name);
        }

        const actual = spans.map((span) => ({
          name: span.name,
          kind: span.kind,
          attributes: span.attributes,
          status: span.status.code,
          parentName: span.parentSpanContext?.spanId
            ? (spanIdToName.get(span.parentSpanContext.spanId) ?? null)
            : undefined,
          links: span.links.length,
          events: span.events.map((e) => ({ name: e.name, attributes: e.attributes })),
        }));

        expect(actual).toEqual(
          expected.map((entry) => {
            const matcher: Record<string, unknown> = { name: entry.name };
            if (entry.kind !== undefined) matcher.kind = spanKindMap[entry.kind];
            if (entry.attributes) matcher.attributes = expect.objectContaining(entry.attributes);
            if (entry.status !== undefined) matcher.status = spanStatusMap[entry.status];
            if (entry.parentName !== undefined) matcher.parentName = entry.parentName;
            if (entry.links !== undefined) matcher.links = entry.links;
            if (entry.events !== undefined)
              matcher.events = entry.events.map((e) => {
                const eventMatcher: Record<string, unknown> = { name: e.name };
                if (e.attributes) eventMatcher.attributes = expect.objectContaining(e.attributes);
                return expect.objectContaining(eventMatcher);
              });
            return expect.objectContaining(matcher);
          }),
        );
      },
  )
  .extend("getMetricNames", async ({ _otelReader, _otelExporter }) => async () => {
    await _otelReader.forceFlush();
    return new Set(
      _otelExporter
        .getMetrics()
        .at(-1)
        ?.scopeMetrics.flatMap((s) => s.metrics)
        .map((m) => m.descriptor.name) ?? [],
    );
  });

const completionOptions = {
  pollIntervalMs: 100,
  timeoutMs: 5000,
};

describe("Metrics", () => {
  it("tracks metrics and histograms for simple job lifecycle", async ({
    stateAdapter,
    notifyAdapter,
    withTransaction,
    observabilityAdapter,
    log,
    expectMetrics,
    expectHistograms,
  }) => {
    const jobTypes = defineJobTypes({
      test: {
        entry: true,
        input: typed<{ test: boolean }>(),
        output: typed<{ result: boolean }>(),
      },
    });

    const client = createClient({
      stateAdapter,
      notifyAdapter,
      observabilityAdapter,
      log,
      jobTypes,
    });
    await using workerRunner = createWorkerRunner({
      client,
      concurrency: 1,
      processors: createProcessors({
        client,
        jobTypes,
        processors: {
          test: {
            attemptHandler: async ({ applyJobOutcome }) => {
              await withTransaction(async (txCtx) =>
                applyJobOutcome({ ...txCtx, output: { result: true } }),
              );
            },
          },
        },
      }),
    });

    const chain = await withTransaction(async (txCtx) =>
      client.createChain({
        ...txCtx,
        typeName: "test",
        input: { test: true },
      }),
    );

    await workerRunner.start();
    await client.awaitChain({ chain, ...completionOptions });
    await workerRunner.close();

    const workerIdMatcher = expect.stringMatching(/^[0-9a-f-]{36}$/);

    await expectMetrics([
      { method: "chainCreated", args: { typeName: "test" } },
      { method: "jobCreated", args: { typeName: "test" } },
      { method: "workerStarted", args: { workerId: workerIdMatcher } },
      { method: "jobAttemptStarted", args: { typeName: "test", status: "running" } },
      { method: "jobCompleted", args: { typeName: "test", output: { result: true } } },
      { method: "chainCompleted", args: { typeName: "test", output: { result: true } } },
      { method: "jobAttemptCompleted", args: { typeName: "test", output: { result: true } } },
      { method: "workerStopped", args: { workerId: workerIdMatcher } },
    ]);

    await expectHistograms([
      { method: "jobDuration", args: { typeName: "test" } },
      { method: "chainDuration", args: { typeName: "test" } },
      { method: "jobAttemptDuration", args: { typeName: "test", workerId: workerIdMatcher } },
      { method: "jobAttemptBatchSize", args: { typeName: "test", size: 1 } },
    ]);
  });

  it("tracks error metrics on retry", async ({
    stateAdapter,
    notifyAdapter,
    withTransaction,
    observabilityAdapter,
    log,
    expectMetrics,
  }) => {
    const jobTypes = defineJobTypes({
      test: {
        entry: true,
        input: typed<null>(),
        output: typed<null>(),
      },
    });

    const client = createClient({
      stateAdapter,
      notifyAdapter,
      observabilityAdapter,
      log,
      jobTypes,
    });
    await using workerRunner = createWorkerRunner({
      client,
      concurrency: 1,
      processors: createProcessors({
        client,
        jobTypes,
        backoffConfig: {
          initialDelayMs: 10,
          multiplier: 1,
          maxDelayMs: 10,
        },
        processors: {
          test: {
            attemptHandler: async ({ job, applyJobOutcome }) => {
              if (job.attempt < 2) {
                throw new Error("Unexpected error");
              }
              await withTransaction(async (txCtx) => applyJobOutcome({ ...txCtx, output: null }));
            },
          },
        },
      }),
    });

    const chain = await withTransaction(async (txCtx) =>
      client.createChain({
        ...txCtx,
        typeName: "test",
        input: null,
      }),
    );

    await workerRunner.start();
    await client.awaitChain({ chain, ...completionOptions });
    await workerRunner.close();

    await expectMetrics([
      { method: "chainCreated" },
      { method: "jobCreated" },
      { method: "workerStarted" },
      { method: "jobAttemptStarted" },
      { method: "jobAttemptFailed" },
      { method: "jobRescheduled" },
      { method: "jobAttemptStarted" },
      { method: "jobCompleted" },
      { method: "chainCompleted" },
      { method: "jobAttemptCompleted" },
      { method: "workerStopped" },
    ]);
  });

  it("tracks one attempt metric per job of a batch and one batch size per handler call", async ({
    stateAdapter,
    notifyAdapter,
    withTransaction,
    observabilityAdapter,
    log,
    expectMetrics,
    expectHistograms,
  }) => {
    const jobTypes = defineJobTypes({
      test: {
        entry: true,
        input: typed<{ index: number }>(),
        output: typed<null>(),
      },
    });

    const client = createClient({
      stateAdapter,
      notifyAdapter,
      observabilityAdapter,
      log,
      jobTypes,
    });
    await using workerRunner = createWorkerRunner({
      client,
      concurrency: 1,
      processors: createProcessors({
        client,
        jobTypes,
        backoffConfig: {
          initialDelayMs: 60_000,
          multiplier: 1,
          maxDelayMs: 60_000,
        },
        processors: {
          test: {
            batchLimit: 5,
            batchAttemptHandler: async ({ jobs, applyJobOutcomes }) => {
              await withTransaction(async (txCtx) =>
                applyJobOutcomes({
                  ...txCtx,
                  items: jobs.map((job) =>
                    job.input.index === 0
                      ? { job, output: null }
                      : { job, fail: new Error("bad item") },
                  ),
                }),
              );
            },
          },
        },
      }),
    });

    const chains = await withTransaction(async (txCtx) =>
      client.createChains({
        ...txCtx,
        items: [0, 1].map((index) => ({ typeName: "test" as const, input: { index } })),
      }),
    );

    await workerRunner.start();
    await client.awaitChain({ chain: chains[0], ...completionOptions });
    await workerRunner.close();

    await expectMetrics([
      { method: "chainCreated" },
      { method: "jobCreated" },
      { method: "chainCreated" },
      { method: "jobCreated" },
      { method: "workerStarted" },
      { method: "jobAttemptStarted" },
      { method: "jobAttemptStarted" },
      { method: "jobCompleted" },
      { method: "chainCompleted" },
      { method: "jobRescheduled" },
      { method: "jobAttemptCompleted" },
      { method: "jobAttemptFailed" },
      { method: "workerStopped" },
    ]);

    await expectHistograms([
      { method: "jobDuration", args: { typeName: "test" } },
      { method: "chainDuration", args: { typeName: "test" } },
      { method: "jobAttemptDuration", args: { typeName: "test" } },
      { method: "jobAttemptDuration", args: { typeName: "test" } },
      { method: "jobAttemptBatchSize", args: { typeName: "test", size: 2 } },
    ]);
  });

  it("tracks metrics for job rescheduling", async ({
    stateAdapter,
    notifyAdapter,
    withTransaction,
    observabilityAdapter,
    log,
    expectMetrics,
  }) => {
    const jobTypes = defineJobTypes({
      test: {
        entry: true,
        input: typed<null>(),
        output: typed<null>(),
      },
    });

    const client = createClient({
      stateAdapter,
      notifyAdapter,
      observabilityAdapter,
      log,
      jobTypes,
    });
    await using workerRunner = createWorkerRunner({
      client,
      concurrency: 1,
      processors: createProcessors({
        client,
        jobTypes,
        processors: {
          test: {
            attemptHandler: async ({ job, applyJobOutcome }) => {
              if (job.attempt < 2) {
                await withTransaction(async (txCtx) =>
                  applyJobOutcome({ ...txCtx, reschedule: { afterMs: 100 } }),
                );
                return;
              }
              await withTransaction(async (txCtx) => applyJobOutcome({ ...txCtx, output: null }));
            },
          },
        },
      }),
    });

    const chain = await withTransaction(async (txCtx) =>
      client.createChain({
        ...txCtx,
        typeName: "test",
        input: null,
      }),
    );

    await workerRunner.start();
    await client.awaitChain({ chain, ...completionOptions });
    await workerRunner.close();

    await expectMetrics([
      { method: "chainCreated" },
      { method: "jobCreated" },
      { method: "workerStarted" },
      { method: "jobAttemptStarted" },
      { method: "jobRescheduled" },
      { method: "jobAttemptCompleted" },
      { method: "jobAttemptStarted" },
      { method: "jobCompleted" },
      { method: "chainCompleted" },
      { method: "jobAttemptCompleted" },
      { method: "workerStopped" },
    ]);
  });

  it("tracks metrics for chain continuations", async ({
    stateAdapter,
    notifyAdapter,
    withTransaction,
    observabilityAdapter,
    log,
    expectMetrics,
    expectHistograms,
  }) => {
    const jobTypes = defineJobTypes({
      linear: {
        entry: true,
        input: typed<{ value: number }>(),
        continueWith: typed<{ typeName: "linear_next" }>(),
      },
      linear_next: {
        input: typed<{ valueNext: number }>(),
        continueWith: typed<{ typeName: "linear_next_next" }>(),
      },
      linear_next_next: {
        input: typed<{ valueNextNext: number }>(),
        output: typed<{ result: number }>(),
      },
    });

    const client = createClient({
      stateAdapter,
      notifyAdapter,
      observabilityAdapter,
      log,
      jobTypes,
    });
    await using workerRunner = createWorkerRunner({
      client,
      concurrency: 1,
      processors: createProcessors({
        client,
        jobTypes,
        processors: {
          linear: {
            attemptHandler: async ({ job, applyJobOutcome }) => {
              await withTransaction(async (txCtx) =>
                applyJobOutcome({
                  ...txCtx,
                  continueWith: {
                    typeName: "linear_next",
                    input: { valueNext: job.input.value + 1 },
                  },
                }),
              );
            },
          },
          linear_next: {
            attemptHandler: async ({ job, applyJobOutcome }) => {
              await withTransaction(async (txCtx) =>
                applyJobOutcome({
                  ...txCtx,
                  continueWith: {
                    typeName: "linear_next_next",
                    input: { valueNextNext: job.input.valueNext + 1 },
                  },
                }),
              );
            },
          },
          linear_next_next: {
            attemptHandler: async ({ job, applyJobOutcome }) => {
              await withTransaction(async (txCtx) =>
                applyJobOutcome({
                  ...txCtx,
                  output: { result: job.input.valueNextNext },
                }),
              );
            },
          },
        },
      }),
    });

    const chain = await withTransaction(async (txCtx) =>
      client.createChain({
        ...txCtx,
        typeName: "linear",
        input: { value: 1 },
      }),
    );

    await workerRunner.start();
    await client.awaitChain({ chain, ...completionOptions });
    await workerRunner.close();

    await expectMetrics([
      { method: "chainCreated", args: { typeName: "linear" } },
      { method: "jobCreated", args: { typeName: "linear" } },
      { method: "workerStarted" },
      { method: "jobAttemptStarted", args: { typeName: "linear" } },
      { method: "jobCreated", args: { typeName: "linear_next", chainTypeName: "linear" } },
      { method: "jobCompleted", args: { typeName: "linear" } },
      { method: "jobAttemptCompleted", args: { typeName: "linear" } },
      { method: "jobAttemptStarted", args: { typeName: "linear_next" } },
      { method: "jobCreated", args: { typeName: "linear_next_next", chainTypeName: "linear" } },
      { method: "jobCompleted", args: { typeName: "linear_next" } },
      { method: "jobAttemptCompleted", args: { typeName: "linear_next" } },
      { method: "jobAttemptStarted", args: { typeName: "linear_next_next" } },
      { method: "jobCompleted", args: { typeName: "linear_next_next" } },
      { method: "chainCompleted", args: { typeName: "linear" } },
      { method: "jobAttemptCompleted", args: { typeName: "linear_next_next" } },
      { method: "workerStopped" },
    ]);

    await expectHistograms([
      { method: "jobDuration", args: { typeName: "linear" } },
      { method: "jobAttemptDuration", args: { typeName: "linear" } },
      { method: "jobDuration", args: { typeName: "linear_next" } },
      { method: "jobAttemptDuration", args: { typeName: "linear_next" } },
      { method: "jobDuration", args: { typeName: "linear_next_next" } },
      { method: "chainDuration", args: { typeName: "linear" } },
      { method: "jobAttemptDuration", args: { typeName: "linear_next_next" } },
      { method: "jobAttemptBatchSize", args: { typeName: "linear" } },
      { method: "jobAttemptBatchSize", args: { typeName: "linear_next" } },
      { method: "jobAttemptBatchSize", args: { typeName: "linear_next_next" } },
    ]);
  });

  it("tracks metrics for blocker chains", async ({
    stateAdapter,
    notifyAdapter,
    withTransaction,
    observabilityAdapter,
    log,
    expectMetrics,
  }) => {
    const jobTypes = defineJobTypes({
      blocker: {
        entry: true,
        input: typed<{ value: number }>(),
        output: typed<{ done: true }>(),
        continueWith: typed<{ typeName: "blocker" }>(),
      },
      main: {
        entry: true,
        input: typed<{ start: boolean }>(),
        output: typed<{ finalResult: number }>(),
        blockers: typed<[{ typeName: "blocker" }]>(),
      },
      gate: {
        entry: true,
        input: typed<null>(),
        output: typed<null>(),
      },
      later: {
        entry: true,
        input: typed<null>(),
        output: typed<null>(),
        blockers: typed<[{ typeName: "gate" }]>(),
      },
      claimed: {
        entry: true,
        input: typed<null>(),
        output: typed<null>(),
        blockers: typed<[{ typeName: "gate" }]>(),
      },
      rescheduled: {
        entry: true,
        input: typed<null>(),
        output: typed<null>(),
        blockers: typed<[{ typeName: "gate" }]>(),
      },
    });

    const client = createClient({
      stateAdapter,
      notifyAdapter,
      observabilityAdapter,
      log,
      jobTypes,
    });
    await using workerRunner = createWorkerRunner({
      client,
      concurrency: 1,
      processors: createProcessors({
        client,
        jobTypes,
        processors: {
          blocker: {
            attemptHandler: async ({ job, applyJobOutcome }) => {
              await withTransaction(async (txCtx) =>
                job.input.value < 1
                  ? applyJobOutcome({
                      ...txCtx,
                      continueWith: {
                        typeName: "blocker",
                        input: { value: job.input.value + 1 },
                      },
                    })
                  : applyJobOutcome({ ...txCtx, output: { done: true } }),
              );
            },
          },
          main: {
            attemptHandler: async ({
              job: {
                input,
                blockers: [blocker],
              },
              applyJobOutcome,
            }) => {
              await withTransaction(async (txCtx) =>
                applyJobOutcome({
                  ...txCtx,
                  output: {
                    finalResult: (blocker.output.done ? 1 : 0) + (input.start ? 1 : 0),
                  },
                }),
              );
            },
          },
          later: {
            attemptHandler: async ({ applyJobOutcome }) => {
              await withTransaction(async (txCtx) => applyJobOutcome({ ...txCtx, output: null }));
            },
          },
          claimed: {
            attemptHandler: async ({ applyJobOutcome }) => {
              await withTransaction(async (txCtx) => applyJobOutcome({ ...txCtx, output: null }));
            },
          },
        },
      }),
    });

    const chain = await withTransaction(async (txCtx) => {
      const dependencyChain = await client.createChain({
        ...txCtx,
        typeName: "blocker",
        input: { value: 0 },
      });

      return client.createChain({
        ...txCtx,
        typeName: "main",
        input: { start: true },
        blockers: [dependencyChain],
      });
    });

    const { claimedGate, laterChain, claimedChain } = await withTransaction(async (txCtx) => {
      const [laterGate, claimedGate] = await client.createChains({
        ...txCtx,
        items: [
          { typeName: "gate", input: null },
          { typeName: "gate", input: null },
        ],
      });
      const [laterChain, claimedChain] = await client.createChains({
        ...txCtx,
        items: [
          {
            typeName: "later",
            input: null,
            blockers: [laterGate],
            schedule: { afterMs: 60 * 60 * 1000 },
          },
          {
            typeName: "claimed",
            input: null,
            blockers: [claimedGate],
            schedule: { afterMs: 60 * 60 * 1000 },
          },
        ],
      });
      await client.applyJobOutcome({
        ...txCtx,
        job: { id: laterGate.id, typeName: "gate" },
        output: null,
      });
      await client.applyJobOutcomes({
        ...txCtx,
        items: [laterChain, claimedChain].map((dependentChain) => ({
          job: { id: dependentChain.id },
          reschedule: { afterMs: 0 },
        })),
      });
      return { claimedGate, laterChain, claimedChain };
    });

    const rescheduledChain = await withTransaction(async (txCtx) => {
      const rescheduledGate = await client.createChain({ ...txCtx, typeName: "gate", input: null });
      const rescheduledChain = await client.createChain({
        ...txCtx,
        typeName: "rescheduled",
        input: null,
        blockers: [rescheduledGate],
      });
      await client.applyJobOutcome({
        ...txCtx,
        job: { id: rescheduledChain.id, typeName: "rescheduled" },
        reschedule: { afterMs: 60 * 60 * 1000 },
      });
      await client.applyJobOutcome({
        ...txCtx,
        job: { id: rescheduledGate.id, typeName: "gate" },
        output: null,
      });
      return rescheduledChain;
    });
    const rescheduledJob = await client.getJob({ id: rescheduledChain.id });
    expect(rescheduledJob?.status).toBe("pending");
    expect(rescheduledJob!.scheduledAt.getTime()).toBeGreaterThan(Date.now() + 30 * 60 * 1000);

    await expectMetrics([
      { method: "chainCreated", args: { typeName: "blocker" } },
      { method: "jobCreated", args: { typeName: "blocker" } },
      { method: "chainCreated", args: { typeName: "main" } },
      { method: "jobCreated", args: { typeName: "main" } },
      { method: "jobBlocked", args: { typeName: "main" } },
      { method: "chainCreated", args: { typeName: "gate" } },
      { method: "jobCreated", args: { typeName: "gate" } },
      { method: "chainCreated", args: { typeName: "gate" } },
      { method: "jobCreated", args: { typeName: "gate" } },
      { method: "chainCreated", args: { typeName: "later" } },
      { method: "jobCreated", args: { typeName: "later" } },
      { method: "chainCreated", args: { typeName: "claimed" } },
      { method: "jobCreated", args: { typeName: "claimed" } },
      { method: "jobCompleted", args: { typeName: "gate" } },
      { method: "chainCompleted", args: { typeName: "gate" } },
      { method: "jobRescheduled", args: { typeName: "later" } },
      { method: "jobRescheduled", args: { typeName: "claimed" } },
      { method: "chainCreated", args: { typeName: "gate" } },
      { method: "jobCreated", args: { typeName: "gate" } },
      { method: "chainCreated", args: { typeName: "rescheduled" } },
      { method: "jobCreated", args: { typeName: "rescheduled" } },
      { method: "jobBlocked", args: { typeName: "rescheduled" } },
      { method: "jobRescheduled", args: { typeName: "rescheduled" } },
      { method: "jobCompleted", args: { typeName: "gate" } },
      { method: "chainCompleted", args: { typeName: "gate" } },
      { method: "jobUnblocked", args: { typeName: "rescheduled" } },
    ]);

    await workerRunner.start();
    await client.awaitChains({ chains: [chain, laterChain], ...completionOptions });
    await vi.waitFor(async () => {
      expect((await client.getJob({ id: claimedChain.id }))?.status).toBe("blocked");
    });

    await expectMetrics([
      { method: "chainCreated", args: { typeName: "blocker" } },
      { method: "jobCreated", args: { typeName: "blocker" } },
      { method: "chainCreated", args: { typeName: "main" } },
      { method: "jobCreated", args: { typeName: "main" } },
      { method: "jobBlocked", args: { typeName: "main" } },
      { method: "chainCreated", args: { typeName: "gate" } },
      { method: "jobCreated", args: { typeName: "gate" } },
      { method: "chainCreated", args: { typeName: "gate" } },
      { method: "jobCreated", args: { typeName: "gate" } },
      { method: "chainCreated", args: { typeName: "later" } },
      { method: "jobCreated", args: { typeName: "later" } },
      { method: "chainCreated", args: { typeName: "claimed" } },
      { method: "jobCreated", args: { typeName: "claimed" } },
      { method: "jobCompleted", args: { typeName: "gate" } },
      { method: "chainCompleted", args: { typeName: "gate" } },
      { method: "jobRescheduled", args: { typeName: "later" } },
      { method: "jobRescheduled", args: { typeName: "claimed" } },
      { method: "chainCreated", args: { typeName: "gate" } },
      { method: "jobCreated", args: { typeName: "gate" } },
      { method: "chainCreated", args: { typeName: "rescheduled" } },
      { method: "jobCreated", args: { typeName: "rescheduled" } },
      { method: "jobBlocked", args: { typeName: "rescheduled" } },
      { method: "jobRescheduled", args: { typeName: "rescheduled" } },
      { method: "jobCompleted", args: { typeName: "gate" } },
      { method: "chainCompleted", args: { typeName: "gate" } },
      { method: "jobUnblocked", args: { typeName: "rescheduled" } },
      { method: "workerStarted" },
      { method: "jobAttemptStarted", args: { typeName: "blocker" } },
      { method: "jobCreated", args: { typeName: "blocker" } },
      { method: "jobCompleted", args: { typeName: "blocker" } },
      { method: "jobAttemptCompleted", args: { typeName: "blocker" } },
      { method: "jobAttemptStarted", args: { typeName: "blocker" } },
      { method: "jobCompleted", args: { typeName: "blocker" } },
      { method: "chainCompleted", args: { typeName: "blocker" } },
      { method: "jobUnblocked", args: { typeName: "main" } },
      { method: "jobAttemptCompleted", args: { typeName: "blocker" } },
      { method: "jobAttemptStarted", args: { typeName: "main" } },
      { method: "jobCompleted", args: { typeName: "main" } },
      { method: "chainCompleted", args: { typeName: "main" } },
      { method: "jobAttemptCompleted", args: { typeName: "main" } },
      { method: "jobAttemptStarted", args: { typeName: "later" } },
      { method: "jobCompleted", args: { typeName: "later" } },
      { method: "chainCompleted", args: { typeName: "later" } },
      { method: "jobAttemptCompleted", args: { typeName: "later" } },
      { method: "jobBlocked", args: { typeName: "claimed" } },
    ]);

    await withTransaction(async (txCtx) =>
      client.applyJobOutcome({
        ...txCtx,
        job: { id: claimedGate.id, typeName: "gate" },
        output: null,
      }),
    );
    await client.awaitChain({ chain: claimedChain, ...completionOptions });
    await workerRunner.close();

    await expectMetrics([
      { method: "chainCreated", args: { typeName: "blocker" } },
      { method: "jobCreated", args: { typeName: "blocker" } },
      { method: "chainCreated", args: { typeName: "main" } },
      { method: "jobCreated", args: { typeName: "main" } },
      { method: "jobBlocked", args: { typeName: "main" } },
      { method: "chainCreated", args: { typeName: "gate" } },
      { method: "jobCreated", args: { typeName: "gate" } },
      { method: "chainCreated", args: { typeName: "gate" } },
      { method: "jobCreated", args: { typeName: "gate" } },
      { method: "chainCreated", args: { typeName: "later" } },
      { method: "jobCreated", args: { typeName: "later" } },
      { method: "chainCreated", args: { typeName: "claimed" } },
      { method: "jobCreated", args: { typeName: "claimed" } },
      { method: "jobCompleted", args: { typeName: "gate" } },
      { method: "chainCompleted", args: { typeName: "gate" } },
      { method: "jobRescheduled", args: { typeName: "later" } },
      { method: "jobRescheduled", args: { typeName: "claimed" } },
      { method: "chainCreated", args: { typeName: "gate" } },
      { method: "jobCreated", args: { typeName: "gate" } },
      { method: "chainCreated", args: { typeName: "rescheduled" } },
      { method: "jobCreated", args: { typeName: "rescheduled" } },
      { method: "jobBlocked", args: { typeName: "rescheduled" } },
      { method: "jobRescheduled", args: { typeName: "rescheduled" } },
      { method: "jobCompleted", args: { typeName: "gate" } },
      { method: "chainCompleted", args: { typeName: "gate" } },
      { method: "jobUnblocked", args: { typeName: "rescheduled" } },
      { method: "workerStarted" },
      { method: "jobAttemptStarted", args: { typeName: "blocker" } },
      { method: "jobCreated", args: { typeName: "blocker" } },
      { method: "jobCompleted", args: { typeName: "blocker" } },
      { method: "jobAttemptCompleted", args: { typeName: "blocker" } },
      { method: "jobAttemptStarted", args: { typeName: "blocker" } },
      { method: "jobCompleted", args: { typeName: "blocker" } },
      { method: "chainCompleted", args: { typeName: "blocker" } },
      { method: "jobUnblocked", args: { typeName: "main" } },
      { method: "jobAttemptCompleted", args: { typeName: "blocker" } },
      { method: "jobAttemptStarted", args: { typeName: "main" } },
      { method: "jobCompleted", args: { typeName: "main" } },
      { method: "chainCompleted", args: { typeName: "main" } },
      { method: "jobAttemptCompleted", args: { typeName: "main" } },
      { method: "jobAttemptStarted", args: { typeName: "later" } },
      { method: "jobCompleted", args: { typeName: "later" } },
      { method: "chainCompleted", args: { typeName: "later" } },
      { method: "jobAttemptCompleted", args: { typeName: "later" } },
      { method: "jobBlocked", args: { typeName: "claimed" } },
      { method: "jobCompleted", args: { typeName: "gate" } },
      { method: "chainCompleted", args: { typeName: "gate" } },
      { method: "jobUnblocked", args: { typeName: "claimed" } },
      { method: "jobAttemptStarted", args: { typeName: "claimed" } },
      { method: "jobCompleted", args: { typeName: "claimed" } },
      { method: "chainCompleted", args: { typeName: "claimed" } },
      { method: "jobAttemptCompleted", args: { typeName: "claimed" } },
      { method: "workerStopped" },
    ]);
  });

  it("tracks workerless completion metrics", async ({
    stateAdapter,
    notifyAdapter,
    withTransaction,
    observabilityAdapter,
    log,
    expectMetrics,
  }) => {
    const jobTypes = defineJobTypes({
      test: {
        entry: true,
        input: typed<{ value: number }>(),
        output: typed<{ result: number }>(),
      },
    });

    const client = createClient({
      stateAdapter,
      notifyAdapter,
      observabilityAdapter,
      log,
      jobTypes,
    });

    const chain = await withTransaction(async (txCtx) =>
      client.createChain({
        ...txCtx,
        typeName: "test",
        input: { value: 42 },
      }),
    );

    await withTransaction(async (txCtx) =>
      client.applyJobOutcome({
        ...txCtx,
        job: { id: chain.id, typeName: "test" },
        output: { result: 84 },
      }),
    );

    await expectMetrics([
      { method: "chainCreated", args: { input: { value: 42 } } },
      { method: "jobCreated", args: { input: { value: 42 } } },
      { method: "jobCompleted", args: { output: { result: 84 }, workerId: null } },
      { method: "chainCompleted", args: { output: { result: 84 } } },
    ]);
  });

  it("tracks attempt reclaim metrics", async ({
    stateAdapter,
    notifyAdapter,
    withTransaction,
    observabilityAdapter,
    log,
    getMetricNames,
  }) => {
    const jobTypes = defineJobTypes({
      test: {
        entry: true,
        input: typed<null>(),
        output: typed<null>(),
      },
    });

    const client = createClient({
      stateAdapter,
      notifyAdapter,
      observabilityAdapter,
      log,
      jobTypes,
    });

    const leaseLosingClient = createClient({
      stateAdapter: { ...stateAdapter, extendWorkerLease: async () => undefined },
      notifyAdapter,
      observabilityAdapter,
      log,
      jobTypes,
    });

    const jobStarted = Promise.withResolvers<void>();
    const handlerReleased = Promise.withResolvers<void>();

    await using leaseLosingWorkerRunner = createWorkerRunner({
      client: leaseLosingClient,
      leaseConfig: { durationMs: 150, heartbeatMs: 40 },
      processors: createProcessors({
        client: leaseLosingClient,
        jobTypes,
        processors: {
          test: {
            attemptHandler: async ({ applyJobOutcome }) => {
              jobStarted.resolve();
              await handlerReleased.promise;
              await withTransaction(async (txCtx) => applyJobOutcome({ ...txCtx, output: null }));
            },
          },
        },
      }),
    });
    await using reclaimingWorkerRunner = createWorkerRunner({
      client,
      pollIntervalMs: 20,
      backoffConfig: { initialDelayMs: 1, multiplier: 1, maxDelayMs: 1 },
      processors: createProcessors({
        client,
        jobTypes,
        processors: {
          test: {
            attemptHandler: async ({ applyJobOutcome }) => {
              await withTransaction(async (txCtx) => applyJobOutcome({ ...txCtx, output: null }));
            },
          },
        },
      }),
    });

    const chain = await withTransaction(async (txCtx) =>
      client.createChain({ ...txCtx, typeName: "test", input: null }),
    );

    await leaseLosingWorkerRunner.start();
    await jobStarted.promise;
    await reclaimingWorkerRunner.start();
    await client.awaitChain({ chain, ...completionOptions });
    await reclaimingWorkerRunner.close();
    handlerReleased.resolve();
    await leaseLosingWorkerRunner.close();

    const metricNames = await getMetricNames();
    expect(metricNames).toContain("queuert.job.attempt.reclaimed");
    expect(metricNames).toContain("queuert.job.attempt.lost");
    expect(metricNames).toContain("queuert.job.rescheduled");
  });

  it("tracks worker lease loss metrics", async ({
    stateAdapter,
    notifyAdapter,
    observabilityAdapter,
    log,
    getMetricNames,
  }) => {
    const jobTypes = defineJobTypes({
      test: {
        entry: true,
        input: typed<null>(),
        output: typed<null>(),
      },
    });

    const client = createClient({
      stateAdapter: { ...stateAdapter, extendWorkerLease: async () => undefined },
      notifyAdapter,
      observabilityAdapter,
      log,
      jobTypes,
    });

    await using workerRunner = createWorkerRunner({
      client,
      leaseConfig: { durationMs: 1000, heartbeatMs: 20 },
      processors: createProcessors({
        client,
        jobTypes,
        processors: {
          test: {
            attemptHandler: async () => {
              throw new Error("not expected to run");
            },
          },
        },
      }),
    });

    await workerRunner.start();
    await expect.poll(getMetricNames).toContain("queuert.worker.lease_lost");
  });

  it("tracks a lost attempt once after a workerless takeover", async ({
    stateAdapter,
    notifyAdapter,
    withTransaction,
    observabilityAdapter,
    log,
    expectMetrics,
    _otelTraceExporter,
  }) => {
    const jobTypes = defineJobTypes({
      test: {
        entry: true,
        input: typed<null>(),
        output: typed<{ by: string }>(),
      },
    });

    const client = createClient({
      stateAdapter,
      notifyAdapter,
      observabilityAdapter,
      log,
      jobTypes,
    });
    const started = Promise.withResolvers<void>();
    const takenOver = Promise.withResolvers<void>();
    const attemptEnded = Promise.withResolvers<void>();
    await using workerRunner = createWorkerRunner({
      client,
      concurrency: 1,
      processors: createProcessors({
        client,
        jobTypes,
        processors: {
          test: {
            attemptHandler: async ({ applyJobOutcome }) => {
              started.resolve();
              await takenOver.promise;
              const applyJobOutcomeAsWorker = async () =>
                withTransaction(async (txCtx) =>
                  applyJobOutcome({ ...txCtx, output: { by: "worker" } }),
                );
              await expect(applyJobOutcomeAsWorker()).rejects.toThrow(JobAlreadyCompletedError);
              attemptEnded.resolve();
              await applyJobOutcomeAsWorker();
            },
          },
        },
      }),
    });

    const chain = await withTransaction(async (txCtx) =>
      client.createChain({ ...txCtx, typeName: "test", input: null }),
    );

    await workerRunner.start();
    await started.promise;
    await withTransaction(async (txCtx) =>
      client.applyJobOutcome({
        ...txCtx,
        job: { id: chain.id, typeName: "test" },
        output: { by: "workerless" },
      }),
    );
    takenOver.resolve();
    await attemptEnded.promise;
    await workerRunner.close();

    await expectMetrics([
      { method: "chainCreated" },
      { method: "jobCreated" },
      { method: "workerStarted" },
      { method: "jobAttemptStarted" },
      { method: "jobCompleted" },
      { method: "chainCompleted" },
      { method: "jobAttemptLost" },
      { method: "workerStopped" },
    ]);
    const attempts = _otelTraceExporter
      .getFinishedSpans()
      .filter((span) => span.name === "start job-attempt.test");
    expect(
      attempts.map((span) => [
        span.attributes["messaging.operation.type"],
        span.attributes["error.type"],
      ]),
    ).toEqual(
      expect.arrayContaining([
        ["settle", undefined],
        ["process", "JobAlreadyCompletedError"],
      ]),
    );
  });

  it("tracks a lost attempt when the job is deleted during the attempt", async ({
    stateAdapter,
    notifyAdapter,
    withTransaction,
    observabilityAdapter,
    log,
    expectMetrics,
  }) => {
    const jobTypes = defineJobTypes({
      test: {
        entry: true,
        input: typed<null>(),
        output: typed<null>(),
      },
    });

    const client = createClient({
      stateAdapter,
      notifyAdapter,
      observabilityAdapter,
      log,
      jobTypes,
    });
    const started = Promise.withResolvers<void>();
    const deleted = Promise.withResolvers<void>();
    await using workerRunner = createWorkerRunner({
      client,
      concurrency: 1,
      processors: createProcessors({
        client,
        jobTypes,
        processors: {
          test: {
            attemptHandler: async ({ applyJobOutcome }) => {
              started.resolve();
              await deleted.promise;
              await withTransaction(async (txCtx) => applyJobOutcome({ ...txCtx, output: null }));
            },
          },
        },
      }),
    });

    const chain = await withTransaction(async (txCtx) =>
      client.createChain({ ...txCtx, typeName: "test", input: null }),
    );

    await workerRunner.start();
    await started.promise;
    await withTransaction(async (txCtx) => client.deleteChains({ ...txCtx, ids: [chain.id] }));
    deleted.resolve();
    await workerRunner.close();

    await expectMetrics([
      { method: "chainCreated" },
      { method: "jobCreated" },
      { method: "workerStarted" },
      { method: "jobAttemptStarted" },
      { method: "chainDeleted" },
      { method: "jobAttemptLost" },
      { method: "workerStopped" },
    ]);
  });

  it("tracks state adapter and worker error metrics", async ({
    stateAdapter,
    notifyAdapter,
    withTransaction,
    observabilityAdapter,
    log,
    getMetricNames,
  }) => {
    const jobTypes = defineJobTypes({
      test: {
        entry: true,
        input: typed<null>(),
        output: typed<null>(),
      },
    });

    let errorThrown = false;
    const erroringStateAdapter: typeof stateAdapter = {
      ...stateAdapter,
      startJobAttempts: async (args) => {
        if (!errorThrown) {
          errorThrown = true;
          throw new Error("connection error");
        }
        return stateAdapter.startJobAttempts(args);
      },
    };

    const client = createClient({
      stateAdapter,
      notifyAdapter,
      observabilityAdapter,
      log,
      jobTypes,
    });
    const workerClient = createClient({
      stateAdapter: erroringStateAdapter,
      notifyAdapter,
      observabilityAdapter,
      log,
      jobTypes,
    });
    await using workerRunner = createWorkerRunner({
      client: workerClient,
      concurrency: 1,
      recoveryBackoffConfig: { initialDelayMs: 10, multiplier: 1, maxDelayMs: 10 },
      processors: createProcessors({
        client,
        jobTypes,
        backoffConfig: { initialDelayMs: 1, multiplier: 1, maxDelayMs: 1 },
        processors: {
          test: {
            attemptHandler: async ({ applyJobOutcome }) => {
              await withTransaction(async (txCtx) => applyJobOutcome({ ...txCtx, output: null }));
            },
          },
        },
      }),
    });

    const chain = await withTransaction(async (txCtx) =>
      client.createChain({ ...txCtx, typeName: "test", input: null }),
    );

    await workerRunner.start();
    await client.awaitChain({ chain, ...completionOptions });
    await workerRunner.close();

    const metricNames = await getMetricNames();
    expect(metricNames).toContain("queuert.state_adapter.error");
    expect(metricNames).toContain("queuert.worker.error");
  });

  it("tracks notify adapter error metric", async ({
    stateAdapter,
    notifyAdapter,
    withTransaction,
    observabilityAdapter,
    log,
    getMetricNames,
  }) => {
    const jobTypes = defineJobTypes({
      test: {
        entry: true,
        input: typed<null>(),
        output: typed<null>(),
      },
    });

    const failingNotifyAdapter: NotifyAdapter<"async"> = {
      ...notifyAdapter,
      notifyJobsScheduled: async () => {
        throw new Error("notify error");
      },
    };

    const client = createClient({
      stateAdapter,
      notifyAdapter: failingNotifyAdapter,
      observabilityAdapter,
      log,
      jobTypes,
    });
    await using workerRunner = createWorkerRunner({
      client,
      concurrency: 1,
      pollIntervalMs: 100,
      processors: createProcessors({
        client,
        jobTypes,
        processors: {
          test: {
            attemptHandler: async ({ applyJobOutcome }) => {
              await withTransaction(async (txCtx) => applyJobOutcome({ ...txCtx, output: null }));
            },
          },
        },
      }),
    });

    const chain = await withTransaction(async (txCtx) =>
      client.createChain({ ...txCtx, typeName: "test", input: null }),
    );

    await workerRunner.start();
    await client.awaitChain({ chain, pollIntervalMs: 100, timeoutMs: 5000 });
    await workerRunner.close();

    const metricNames = await getMetricNames();
    expect(metricNames).toContain("queuert.notify_adapter.error");
  });

  it("tracks metrics for chain deletion", async ({
    stateAdapter,
    notifyAdapter,
    withTransaction,
    observabilityAdapter,
    log,
    expectMetrics,
  }) => {
    const jobTypes = defineJobTypes({
      test: {
        entry: true,
        input: typed<null>(),
        output: typed<null>(),
      },
    });

    const client = createClient({
      stateAdapter,
      notifyAdapter,
      observabilityAdapter,
      log,
      jobTypes,
    });

    const chain = await withTransaction(async (txCtx) =>
      client.createChain({ ...txCtx, typeName: "test", input: null }),
    );

    await withTransaction(async (txCtx) => client.deleteChains({ ...txCtx, ids: [chain.id] }));

    await expectMetrics([
      { method: "chainCreated", args: { typeName: "test" } },
      { method: "jobCreated", args: { typeName: "test" } },
      { method: "chainDeleted", args: { typeName: "test" } },
    ]);
  });

  it("tracks metrics for job reschedule", async ({
    stateAdapter,
    notifyAdapter,
    withTransaction,
    observabilityAdapter,
    log,
    expectMetrics,
  }) => {
    const jobTypes = defineJobTypes({
      test: {
        entry: true,
        input: typed<null>(),
        output: typed<null>(),
      },
    });

    const client = createClient({
      stateAdapter,
      notifyAdapter,
      observabilityAdapter,
      log,
      jobTypes,
    });

    const chain = await withTransaction(async (txCtx) =>
      client.createChain({
        ...txCtx,
        typeName: "test",
        input: null,
        schedule: { afterMs: 60 * 60 * 1000 },
      }),
    );

    await withTransaction(async (txCtx) =>
      client.applyJobOutcome({ ...txCtx, job: { id: chain.id }, reschedule: { afterMs: 0 } }),
    );

    await expectMetrics([
      { method: "chainCreated", args: { typeName: "test" } },
      { method: "jobCreated", args: { typeName: "test" } },
      { method: "jobRescheduled", args: { typeName: "test" } },
    ]);
  });

  it("records no creation metrics when a chain is deduplicated", async ({
    stateAdapter,
    notifyAdapter,
    withTransaction,
    observabilityAdapter,
    log,
    expectMetrics,
  }) => {
    const jobTypes = defineJobTypes({
      test: {
        entry: true,
        input: typed<null>(),
        output: typed<null>(),
      },
    });

    const client = createClient({
      stateAdapter,
      notifyAdapter,
      observabilityAdapter,
      log,
      jobTypes,
    });

    const create = async () =>
      withTransaction(async (txCtx) =>
        client.createChain({
          ...txCtx,
          typeName: "test",
          input: null,
          deduplication: { key: "same-key", scope: "any" },
        }),
      );

    const first = await create();
    const second = await create();

    expect(first.deduplicated).toBe(false);
    expect(second.deduplicated).toBe(true);
    expect(second.id).toBe(first.id);

    await expectMetrics([
      { method: "chainCreated", args: { typeName: "test" } },
      { method: "jobCreated", args: { typeName: "test" } },
    ]);
  });
});

describe("Spans", () => {
  it("tracks spans for simple job lifecycle", async ({
    stateAdapter,
    notifyAdapter,
    withTransaction,
    observabilityAdapter,
    log,
    expectSpans,
  }) => {
    const jobTypes = defineJobTypes({
      test: {
        entry: true,
        input: typed<{ test: boolean }>(),
        output: typed<{ result: boolean }>(),
      },
    });

    const client = createClient({
      stateAdapter,
      notifyAdapter,
      observabilityAdapter,
      log,
      jobTypes,
    });
    await using workerRunner = createWorkerRunner({
      client,
      concurrency: 1,
      processors: createProcessors({
        client,
        jobTypes,
        processors: {
          test: {
            attemptHandler: async ({ applyJobOutcome }) => {
              await withTransaction(async (txCtx) =>
                applyJobOutcome({ ...txCtx, output: { result: true } }),
              );
            },
          },
        },
      }),
    });

    const chain = await withTransaction(async (txCtx) =>
      client.createChain({
        ...txCtx,
        typeName: "test",
        input: { test: true },
      }),
    );

    await workerRunner.start();
    await client.awaitChain({ chain, ...completionOptions });
    await workerRunner.close();

    await expectSpans([
      { name: "create chain.test", kind: "INTERNAL" },
      { name: "create job.test", kind: "PRODUCER", parentName: "create chain.test" },
      {
        name: "complete chain.test",
        kind: "INTERNAL",
        parentName: "start job-attempt.test",
        links: 1,
      },
      {
        name: "start job-attempt.test",
        kind: "CONSUMER",
        parentName: "create job.test",
        attributes: { "queuert.worker.slot": 0 },
      },
    ]);
  });

  it("tracks error spans on retry", async ({
    stateAdapter,
    notifyAdapter,
    withTransaction,
    observabilityAdapter,
    log,
    expectSpans,
  }) => {
    const jobTypes = defineJobTypes({
      test: {
        entry: true,
        input: typed<null>(),
        output: typed<null>(),
      },
    });

    const client = createClient({
      stateAdapter,
      notifyAdapter,
      observabilityAdapter,
      log,
      jobTypes,
    });
    await using workerRunner = createWorkerRunner({
      client,
      concurrency: 1,
      processors: createProcessors({
        client,
        jobTypes,
        backoffConfig: {
          initialDelayMs: 10,
          multiplier: 1,
          maxDelayMs: 10,
        },
        processors: {
          test: {
            attemptHandler: async ({ job, applyJobOutcome }) => {
              if (job.attempt < 2) {
                throw new Error("Unexpected error");
              }
              await withTransaction(async (txCtx) => applyJobOutcome({ ...txCtx, output: null }));
            },
          },
        },
      }),
    });

    const chain = await withTransaction(async (txCtx) =>
      client.createChain({
        ...txCtx,
        typeName: "test",
        input: null,
      }),
    );

    await workerRunner.start();
    await client.awaitChain({ chain, ...completionOptions });
    await workerRunner.close();

    await expectSpans([
      { name: "create chain.test", kind: "INTERNAL" },
      { name: "create job.test", kind: "PRODUCER", parentName: "create chain.test" },
      // Attempt 1: handler throws
      {
        name: "start job-attempt.test",
        kind: "CONSUMER",
        parentName: "create job.test",
        status: "ERROR",
      },
      // Attempt 2: completes
      {
        name: "complete chain.test",
        kind: "INTERNAL",
        parentName: "start job-attempt.test",
        links: 1,
      },
      {
        name: "start job-attempt.test",
        kind: "CONSUMER",
        parentName: "create job.test",
        status: "OK",
      },
    ]);
  });

  it("tracks spans for job rescheduling", async ({
    stateAdapter,
    notifyAdapter,
    withTransaction,
    observabilityAdapter,
    log,
    expectSpans,
  }) => {
    const jobTypes = defineJobTypes({
      test: {
        entry: true,
        input: typed<null>(),
        output: typed<null>(),
      },
    });

    const client = createClient({
      stateAdapter,
      notifyAdapter,
      observabilityAdapter,
      log,
      jobTypes,
    });
    await using workerRunner = createWorkerRunner({
      client,
      concurrency: 1,
      processors: createProcessors({
        client,
        jobTypes,
        processors: {
          test: {
            attemptHandler: async ({ job, applyJobOutcome }) => {
              if (job.attempt < 2) {
                await withTransaction(async (txCtx) =>
                  applyJobOutcome({ ...txCtx, reschedule: { afterMs: 100 }, reason: "waiting" }),
                );
                return;
              }
              await withTransaction(async (txCtx) => applyJobOutcome({ ...txCtx, output: null }));
            },
          },
        },
      }),
    });

    const chain = await withTransaction(async (txCtx) =>
      client.createChain({
        ...txCtx,
        typeName: "test",
        input: null,
      }),
    );

    await workerRunner.start();
    await client.awaitChain({ chain, ...completionOptions });
    await workerRunner.close();

    await expectSpans([
      { name: "create chain.test", kind: "INTERNAL" },
      { name: "create job.test", kind: "PRODUCER", parentName: "create chain.test" },
      // Attempt 1: reschedule — span ends OK
      {
        name: "start job-attempt.test",
        kind: "CONSUMER",
        parentName: "create job.test",
        status: "OK",
        attributes: { "queuert.reschedule.reason": "waiting" },
      },
      // Attempt 2: completes normally
      {
        name: "complete chain.test",
        kind: "INTERNAL",
        parentName: "start job-attempt.test",
        links: 1,
      },
      {
        name: "start job-attempt.test",
        kind: "CONSUMER",
        parentName: "create job.test",
        status: "OK",
      },
    ]);
  });

  it("tracks spans for chain continuations with origin links", async ({
    stateAdapter,
    notifyAdapter,
    withTransaction,
    observabilityAdapter,
    log,
    expectSpans,
  }) => {
    const jobTypes = defineJobTypes({
      linear: {
        entry: true,
        input: typed<{ value: number }>(),
        continueWith: typed<{ typeName: "linear_next" }>(),
      },
      linear_next: {
        input: typed<{ valueNext: number }>(),
        continueWith: typed<{ typeName: "linear_next_next" }>(),
      },
      linear_next_next: {
        input: typed<{ valueNextNext: number }>(),
        output: typed<{ result: number }>(),
      },
    });

    const client = createClient({
      stateAdapter,
      notifyAdapter,
      observabilityAdapter,
      log,
      jobTypes,
    });
    await using workerRunner = createWorkerRunner({
      client,
      concurrency: 1,
      processors: createProcessors({
        client,
        jobTypes,
        processors: {
          linear: {
            attemptHandler: async ({ job, applyJobOutcome }) => {
              await withTransaction(async (txCtx) =>
                applyJobOutcome({
                  ...txCtx,
                  continueWith: {
                    typeName: "linear_next",
                    input: { valueNext: job.input.value + 1 },
                  },
                }),
              );
            },
          },
          linear_next: {
            attemptHandler: async ({ job, applyJobOutcome }) => {
              await withTransaction(async (txCtx) =>
                applyJobOutcome({
                  ...txCtx,
                  continueWith: {
                    typeName: "linear_next_next",
                    input: { valueNextNext: job.input.valueNext + 1 },
                  },
                }),
              );
            },
          },
          linear_next_next: {
            attemptHandler: async ({ job, applyJobOutcome }) => {
              await withTransaction(async (txCtx) =>
                applyJobOutcome({
                  ...txCtx,
                  output: { result: job.input.valueNextNext },
                }),
              );
            },
          },
        },
      }),
    });

    const chain = await withTransaction(async (txCtx) =>
      client.createChain({
        ...txCtx,
        typeName: "linear",
        input: { value: 1 },
      }),
    );

    await workerRunner.start();
    await client.awaitChain({ chain, ...completionOptions });
    await workerRunner.close();

    await expectSpans([
      { name: "create chain.linear", kind: "INTERNAL" },
      { name: "create job.linear", kind: "PRODUCER", parentName: "create chain.linear" },
      {
        name: "create job.linear_next",
        kind: "PRODUCER",
        parentName: "create chain.linear",
        links: 1,
      },
      { name: "start job-attempt.linear", kind: "CONSUMER", parentName: "create job.linear" },
      // Attempt 2: same pattern
      {
        name: "create job.linear_next_next",
        kind: "PRODUCER",
        parentName: "create chain.linear",
        links: 1,
      },
      {
        name: "start job-attempt.linear_next",
        kind: "CONSUMER",
        parentName: "create job.linear_next",
      },
      // Attempt 3: no continuation, chain completes
      {
        name: "complete chain.linear",
        kind: "INTERNAL",
        parentName: "start job-attempt.linear_next_next",
        links: 1,
      },
      {
        name: "start job-attempt.linear_next_next",
        kind: "CONSUMER",
        parentName: "create job.linear_next_next",
      },
    ]);
  });

  it("adds no trace context to continuations of a chain created without one", async ({
    stateAdapter,
    notifyAdapter,
    withTransaction,
    observabilityAdapter,
    log,
    expectSpans,
  }) => {
    const jobTypes = defineJobTypes({
      linear: {
        entry: true,
        input: typed<{ value: number }>(),
        continueWith: typed<{ typeName: "linear_next" }>(),
      },
      linear_next: {
        input: typed<{ valueNext: number }>(),
        output: typed<{ result: number }>(),
      },
    });

    const untracedClient = createClient({ stateAdapter, notifyAdapter, log, jobTypes });
    const client = createClient({
      stateAdapter,
      notifyAdapter,
      observabilityAdapter,
      log,
      jobTypes,
    });
    await using workerRunner = createWorkerRunner({
      client,
      concurrency: 1,
      processors: createProcessors({
        client,
        jobTypes,
        processors: {
          linear: {
            attemptHandler: async ({ job, applyJobOutcome }) => {
              await withTransaction(async (txCtx) =>
                applyJobOutcome({
                  ...txCtx,
                  continueWith: {
                    typeName: "linear_next",
                    input: { valueNext: job.input.value + 1 },
                  },
                }),
              );
            },
          },
          linear_next: {
            attemptHandler: async ({ job, applyJobOutcome }) => {
              await withTransaction(async (txCtx) =>
                applyJobOutcome({
                  ...txCtx,
                  output: { result: job.input.valueNext },
                }),
              );
            },
          },
        },
      }),
    });

    const chain = await withTransaction(async (txCtx) =>
      untracedClient.createChain({
        ...txCtx,
        typeName: "linear",
        input: { value: 1 },
      }),
    );

    await workerRunner.start();
    await client.awaitChain({ chain, ...completionOptions });
    await workerRunner.close();

    const { items } = await stateAdapter.listChainJobs({
      chainId: chain.id,
      orderDirection: "asc",
      page: { limit: 10 },
    });
    expect(
      items.map((job) => ({
        typeName: job.typeName,
        traceContext: job.traceContext,
        chainTraceContext: job.chain.traceContext,
      })),
    ).toEqual([
      { typeName: "linear", traceContext: null, chainTraceContext: null },
      { typeName: "linear_next", traceContext: null, chainTraceContext: null },
    ]);
    await expectSpans([]);
  });

  it("tracks spans for blocker chains with blocker links", async ({
    stateAdapter,
    notifyAdapter,
    withTransaction,
    observabilityAdapter,
    log,
    expectSpans,
  }) => {
    const jobTypes = defineJobTypes({
      blocker: {
        entry: true,
        input: typed<{ value: number }>(),
        output: typed<{ done: true }>(),
        continueWith: typed<{ typeName: "blocker" }>(),
      },
      main: {
        entry: true,
        input: typed<{ start: boolean }>(),
        output: typed<{ finalResult: number }>(),
        blockers: typed<[{ typeName: "blocker" }]>(),
      },
    });

    const client = createClient({
      stateAdapter,
      notifyAdapter,
      observabilityAdapter,
      log,
      jobTypes,
    });
    await using workerRunner = createWorkerRunner({
      client,
      concurrency: 1,
      processors: createProcessors({
        client,
        jobTypes,
        processors: {
          blocker: {
            attemptHandler: async ({ job, applyJobOutcome }) => {
              await withTransaction(async (txCtx) =>
                job.input.value < 1
                  ? applyJobOutcome({
                      ...txCtx,
                      continueWith: {
                        typeName: "blocker",
                        input: { value: job.input.value + 1 },
                      },
                    })
                  : applyJobOutcome({ ...txCtx, output: { done: true } }),
              );
            },
          },
          main: {
            attemptHandler: async ({
              job: {
                input,
                blockers: [blocker],
              },
              applyJobOutcome,
            }) => {
              await withTransaction(async (txCtx) =>
                applyJobOutcome({
                  ...txCtx,
                  output: {
                    finalResult: (blocker.output.done ? 1 : 0) + (input.start ? 1 : 0),
                  },
                }),
              );
            },
          },
        },
      }),
    });

    const chain = await withTransaction(async (txCtx) => {
      const dependencyChain = await client.createChain({
        ...txCtx,
        typeName: "blocker",
        input: { value: 0 },
      });

      return client.createChain({
        ...txCtx,
        typeName: "main",
        input: { start: true },
        blockers: [dependencyChain],
      });
    });

    await workerRunner.start();
    await client.awaitChain({ chain, ...completionOptions });
    await workerRunner.close();

    await expectSpans([
      // Blocker chain created independently (no links yet)
      { name: "create chain.blocker", kind: "INTERNAL" },
      { name: "create job.blocker", kind: "PRODUCER", parentName: "create chain.blocker" },
      { name: "await chain.blocker", kind: "INTERNAL", parentName: "create job.main", links: 1 },
      { name: "create chain.main", kind: "INTERNAL" },
      { name: "create job.main", kind: "PRODUCER", parentName: "create chain.main" },
      {
        name: "create job.blocker",
        kind: "PRODUCER",
        parentName: "create chain.blocker",
        links: 1,
      },
      { name: "start job-attempt.blocker", kind: "CONSUMER", parentName: "create job.blocker" },
      // Processing blocker job 2: chain completes, all flushed after commit
      { name: "complete chain.blocker", kind: "INTERNAL", parentName: "await chain.blocker" },
      {
        name: "complete chain.blocker",
        kind: "INTERNAL",
        parentName: "start job-attempt.blocker",
        links: 1,
      },
      { name: "start job-attempt.blocker", kind: "CONSUMER", parentName: "create job.blocker" },
      // Processing main job: unblocked, completes
      {
        name: "complete chain.main",
        kind: "INTERNAL",
        parentName: "start job-attempt.main",
        links: 1,
      },
      { name: "start job-attempt.main", kind: "CONSUMER", parentName: "create job.main" },
    ]);
  });

  it("tracks blocker spans when blocker chain is already completed", async ({
    stateAdapter,
    notifyAdapter,
    withTransaction,
    observabilityAdapter,
    log,
    expectSpans,
  }) => {
    const jobTypes = defineJobTypes({
      blocker: {
        entry: true,
        input: typed<{ value: number }>(),
        output: typed<{ done: true }>(),
      },
      main: {
        entry: true,
        input: typed<{ start: boolean }>(),
        output: typed<{ finalResult: number }>(),
        blockers: typed<[{ typeName: "blocker" }]>(),
      },
    });

    const client = createClient({
      stateAdapter,
      notifyAdapter,
      observabilityAdapter,
      log,
      jobTypes,
    });
    await using workerRunner = createWorkerRunner({
      client,
      concurrency: 1,
      processors: createProcessors({
        client,
        jobTypes,
        processors: {
          blocker: {
            attemptHandler: async ({ applyJobOutcome }) => {
              await withTransaction(async (txCtx) =>
                applyJobOutcome({ ...txCtx, output: { done: true } }),
              );
            },
          },
          main: {
            attemptHandler: async ({
              job: {
                input,
                blockers: [blocker],
              },
              applyJobOutcome,
            }) => {
              await withTransaction(async (txCtx) =>
                applyJobOutcome({
                  ...txCtx,
                  output: {
                    finalResult: (blocker.output.done ? 1 : 0) + (input.start ? 1 : 0),
                  },
                }),
              );
            },
          },
        },
      }),
    });

    const dependencyChain = await withTransaction(async (txCtx) =>
      client.createChain({
        ...txCtx,
        typeName: "blocker",
        input: { value: 1 },
      }),
    );

    await workerRunner.start();
    await client.awaitChain({ chain: dependencyChain, ...completionOptions });
    await workerRunner.stop();

    const chain = await withTransaction(async (txCtx) =>
      client.createChain({
        ...txCtx,
        typeName: "main",
        input: { start: true },
        blockers: [dependencyChain],
      }),
    );

    await workerRunner.start();
    await client.awaitChain({ chain, ...completionOptions });
    await workerRunner.close();

    await expectSpans([
      // Phase 1: blocker chain created and processed
      { name: "create chain.blocker", kind: "INTERNAL" },
      { name: "create job.blocker", kind: "PRODUCER", parentName: "create chain.blocker" },
      {
        name: "complete chain.blocker",
        kind: "INTERNAL",
        parentName: "start job-attempt.blocker",
        links: 1,
      },
      { name: "start job-attempt.blocker", kind: "CONSUMER", parentName: "create job.blocker" },
      { name: "await chain.blocker", kind: "INTERNAL", parentName: "create job.main", links: 1 },
      { name: "complete chain.blocker", kind: "INTERNAL", parentName: "await chain.blocker" },
      { name: "create chain.main", kind: "INTERNAL" },
      { name: "create job.main", kind: "PRODUCER", parentName: "create chain.main" },
      // Phase 3: main job processes immediately (no blocking wait)
      {
        name: "complete chain.main",
        kind: "INTERNAL",
        parentName: "start job-attempt.main",
        links: 1,
      },
      { name: "start job-attempt.main", kind: "CONSUMER", parentName: "create job.main" },
    ]);
  });

  it("ends every blocker span of a batch before any job span", async ({
    stateAdapter,
    notifyAdapter,
    withTransaction,
    observabilityAdapter,
    log,
    expectSpans,
  }) => {
    const jobTypes = defineJobTypes({
      completed: {
        entry: true,
        input: typed<null>(),
        output: typed<null>(),
      },
      running: {
        entry: true,
        input: typed<null>(),
        output: typed<null>(),
      },
      alpha: {
        entry: true,
        input: typed<null>(),
        output: typed<null>(),
        blockers: typed<[{ typeName: "completed" }, { typeName: "running" }]>(),
      },
      beta: {
        entry: true,
        input: typed<null>(),
        output: typed<null>(),
        blockers: typed<[{ typeName: "running" }]>(),
      },
    });

    const client = createClient({
      stateAdapter,
      notifyAdapter,
      observabilityAdapter,
      log,
      jobTypes,
    });

    const [completedChain, runningChain] = await withTransaction(async (txCtx) =>
      client.createChains({
        ...txCtx,
        items: [
          { typeName: "completed", input: null },
          { typeName: "running", input: null },
        ],
      }),
    );
    await withTransaction(async (txCtx) =>
      client.applyJobOutcome({
        ...txCtx,
        job: { id: completedChain.id, typeName: "completed" },
        output: null,
      }),
    );

    await withTransaction(async (txCtx) =>
      client.createChains({
        ...txCtx,
        items: [
          { typeName: "alpha", input: null, blockers: [completedChain, runningChain] },
          { typeName: "beta", input: null, blockers: [runningChain] },
        ],
      }),
    );

    await expectSpans([
      { name: "create chain.completed", kind: "INTERNAL" },
      { name: "create job.completed", kind: "PRODUCER", parentName: "create chain.completed" },
      { name: "create chain.running", kind: "INTERNAL" },
      { name: "create job.running", kind: "PRODUCER", parentName: "create chain.running" },
      { name: "complete chain.completed", parentName: "start job-attempt.completed" },
      { name: "start job-attempt.completed", kind: "CLIENT", links: 1 },
      {
        name: "await chain.completed",
        kind: "INTERNAL",
        parentName: "create job.alpha",
        attributes: { "queuert.blocker.index": 0 },
      },
      { name: "complete chain.completed", kind: "INTERNAL", parentName: "await chain.completed" },
      {
        name: "await chain.running",
        kind: "INTERNAL",
        parentName: "create job.alpha",
        attributes: { "queuert.blocker.index": 1 },
      },
      {
        name: "await chain.running",
        kind: "INTERNAL",
        parentName: "create job.beta",
        attributes: { "queuert.blocker.index": 0 },
      },
      { name: "create chain.alpha", kind: "INTERNAL" },
      { name: "create job.alpha", kind: "PRODUCER", parentName: "create chain.alpha" },
      { name: "create chain.beta", kind: "INTERNAL" },
      { name: "create job.beta", kind: "PRODUCER", parentName: "create chain.beta" },
    ]);
  });

  it("ends a deduplicated chain's spans before the spans of a new chain in the same batch", async ({
    stateAdapter,
    notifyAdapter,
    withTransaction,
    observabilityAdapter,
    log,
    expectSpans,
  }) => {
    const jobTypes = defineJobTypes({
      test: {
        entry: true,
        input: typed<{ value: number }>(),
        output: typed<null>(),
      },
    });

    const client = createClient({
      stateAdapter,
      notifyAdapter,
      observabilityAdapter,
      log,
      jobTypes,
    });

    await withTransaction(async (txCtx) =>
      client.createChain({
        ...txCtx,
        typeName: "test",
        input: { value: 1 },
        deduplication: { key: "existing", scope: "incomplete" },
      }),
    );

    const [newChain, deduplicatedChain] = await withTransaction(async (txCtx) =>
      client.createChains({
        ...txCtx,
        items: [
          { typeName: "test", input: { value: 2 } },
          {
            typeName: "test",
            input: { value: 3 },
            deduplication: { key: "existing", scope: "incomplete" },
          },
        ],
      }),
    );
    expect(newChain.deduplicated).toBe(false);
    expect(deduplicatedChain.deduplicated).toBe(true);

    await expectSpans([
      { name: "create chain.test", kind: "INTERNAL" },
      { name: "create job.test", kind: "PRODUCER", parentName: "create chain.test" },
      {
        name: "create chain.test",
        kind: "INTERNAL",
        attributes: { "queuert.chain.deduplicated": true },
      },
      {
        name: "create job.test",
        kind: "PRODUCER",
        attributes: { "queuert.chain.deduplicated": true },
      },
      { name: "create chain.test", kind: "INTERNAL" },
      { name: "create job.test", kind: "PRODUCER", parentName: "create chain.test" },
    ]);
  });

  it("tracks deduplication attributes on spans", async ({
    stateAdapter,
    notifyAdapter,
    withTransaction,
    observabilityAdapter,
    log,
    expectSpans,
  }) => {
    const jobTypes = defineJobTypes({
      test: {
        entry: true,
        input: typed<{ value: number }>(),
        output: typed<{ result: number }>(),
      },
    });

    const client = createClient({
      stateAdapter,
      notifyAdapter,
      observabilityAdapter,
      log,
      jobTypes,
    });

    await withTransaction(async (txCtx) => [
      await client.createChain({
        ...txCtx,
        typeName: "test",
        input: { value: 1 },
        deduplication: { key: "same-key", scope: "incomplete" },
      }),
      await client.createChain({
        ...txCtx,
        typeName: "test",
        input: { value: 2 },
        deduplication: { key: "same-key", scope: "incomplete" },
      }),
      await client.createChain({
        ...txCtx,
        typeName: "test",
        input: { value: 3 },
        deduplication: { key: "different-key", scope: "incomplete" },
      }),
    ]);

    await expectSpans([
      // Chain 2: deduplicated (same key) — span ends are immediate (not buffered)
      {
        name: "create chain.test",
        kind: "INTERNAL",
        attributes: { "queuert.chain.deduplicated": true },
      },
      {
        name: "create job.test",
        kind: "PRODUCER",
        attributes: { "queuert.chain.deduplicated": true },
      },
      // Chain 1: created normally — span ends deferred to flush
      { name: "create chain.test", kind: "INTERNAL" },
      { name: "create job.test", kind: "PRODUCER", parentName: "create chain.test" },
      // Chain 3: created normally (different key) — span ends deferred to flush
      { name: "create chain.test", kind: "INTERNAL" },
      { name: "create job.test", kind: "PRODUCER", parentName: "create chain.test" },
    ]);
  });

  it("tracks workerless completion spans", async ({
    stateAdapter,
    notifyAdapter,
    withTransaction,
    observabilityAdapter,
    log,
    expectSpans,
  }) => {
    const jobTypes = defineJobTypes({
      test: {
        entry: true,
        input: typed<{ value: number }>(),
        output: typed<{ result: number }>(),
      },
    });

    const client = createClient({
      stateAdapter,
      notifyAdapter,
      observabilityAdapter,
      log,
      jobTypes,
    });

    const chain = await withTransaction(async (txCtx) =>
      client.createChain({
        ...txCtx,
        typeName: "test",
        input: { value: 42 },
      }),
    );

    await withTransaction(async (txCtx) =>
      client.applyJobOutcome({
        ...txCtx,
        job: { id: chain.id, typeName: "test" },
        output: { result: 84 },
      }),
    );

    await expectSpans([
      { name: "create chain.test", kind: "INTERNAL" },
      { name: "create job.test", kind: "PRODUCER", parentName: "create chain.test" },
      {
        name: "complete chain.test",
        kind: "INTERNAL",
        parentName: "start job-attempt.test",
        links: 1,
      },
      {
        name: "start job-attempt.test",
        kind: "CLIENT",
        links: 1,
        attributes: {
          "queuert.job.id": chain.id,
          "queuert.job.attempt": 0,
        },
      },
    ]);
  });

  it("tracks workerless reschedule spans", async ({
    stateAdapter,
    notifyAdapter,
    withTransaction,
    observabilityAdapter,
    log,
    expectSpans,
  }) => {
    const jobTypes = defineJobTypes({
      test: {
        entry: true,
        input: typed<null>(),
        output: typed<null>(),
      },
    });

    const client = createClient({
      stateAdapter,
      notifyAdapter,
      observabilityAdapter,
      log,
      jobTypes,
    });

    const chain = await withTransaction(async (txCtx) =>
      client.createChain({ ...txCtx, typeName: "test", input: null }),
    );

    await withTransaction(async (txCtx) =>
      client.applyJobOutcome({
        ...txCtx,
        job: { id: chain.id },
        reschedule: { afterMs: 60_000 },
        reason: "waiting for approval",
      }),
    );

    await expectSpans([
      { name: "create chain.test", kind: "INTERNAL" },
      { name: "create job.test", kind: "PRODUCER", parentName: "create chain.test" },
      {
        name: "start job-attempt.test",
        kind: "CLIENT",
        links: 1,
        attributes: {
          "queuert.job.id": chain.id,
          "queuert.reschedule.reason": "waiting for approval",
        },
      },
    ]);
  });

  it("tracks complex workerless completion spans", async ({
    stateAdapter,
    notifyAdapter,
    withTransaction,
    observabilityAdapter,
    log,
    expectSpans,
  }) => {
    const jobTypes = defineJobTypes({
      "awaiting-approval": {
        entry: true,
        input: typed<{ requestId: string }>(),
        continueWith: typed<{ typeName: "process-approved" }>(),
      },
      "process-approved": {
        input: typed<{ approved: boolean }>(),
        output: typed<{ done: boolean }>(),
      },
    });

    const client = createClient({
      stateAdapter,
      notifyAdapter,
      observabilityAdapter,
      log,
      jobTypes,
    });

    const chain = await withTransaction(async (txCtx) =>
      client.createChain({
        ...txCtx,
        typeName: "awaiting-approval",
        input: { requestId: "req-123" },
      }),
    );

    const completedJob = await withTransaction(async (txCtx) => {
      const continuedJob = await client.applyJobOutcome({
        ...txCtx,
        job: { id: chain.id, typeName: "awaiting-approval" },
        continueWith: { typeName: "process-approved", input: { approved: true } },
      });
      return client.applyJobOutcome({
        ...txCtx,
        job: { id: continuedJob.continuedTo.id, typeName: "process-approved" },
        output: { done: true },
      });
    });

    expectTypeOf(completedJob.status).toEqualTypeOf<"completed">();
    expect(completedJob.output).toEqual({ done: true });

    await expectSpans([
      { name: "create chain.awaiting-approval", kind: "INTERNAL" },
      {
        name: "create job.awaiting-approval",
        kind: "PRODUCER",
        parentName: "create chain.awaiting-approval",
      },
      {
        name: "create job.process-approved",
        kind: "PRODUCER",
        parentName: "create chain.awaiting-approval",
        links: 1,
      },
      {
        name: "start job-attempt.awaiting-approval",
        kind: "CLIENT",
        links: 1,
      },
      {
        name: "complete chain.awaiting-approval",
        kind: "INTERNAL",
        parentName: "start job-attempt.process-approved",
        links: 1,
      },
      {
        name: "start job-attempt.process-approved",
        kind: "CLIENT",
        links: 1,
      },
    ]);
  });
});

describe("Messaging conventions", () => {
  it("tracks send and process attributes and links across a continuation", async ({
    stateAdapter,
    notifyAdapter,
    withTransaction,
    observabilityAdapter,
    log,
    _otelTraceExporter,
  }) => {
    const jobTypes = defineJobTypes({
      first: {
        entry: true,
        input: typed<null>(),
        output: typed<null>(),
        continueWith: typed<{ typeName: "second" }>(),
      },
      second: {
        input: typed<null>(),
        output: typed<null>(),
      },
    });

    const client = createClient({
      stateAdapter,
      notifyAdapter,
      observabilityAdapter,
      log,
      jobTypes,
    });
    await using workerRunner = createWorkerRunner({
      client,
      workerId: "worker-a",
      concurrency: 1,
      processors: createProcessors({
        client,
        jobTypes,
        processors: {
          first: {
            attemptHandler: async ({ applyJobOutcome }) => {
              await withTransaction(async (txCtx) =>
                applyJobOutcome({ ...txCtx, continueWith: { typeName: "second", input: null } }),
              );
            },
          },
          second: {
            attemptHandler: async ({ applyJobOutcome }) => {
              await withTransaction(async (txCtx) => applyJobOutcome({ ...txCtx, output: null }));
            },
          },
        },
      }),
    });

    const chain = await withTransaction(async (txCtx) =>
      client.createChain({ ...txCtx, typeName: "first", input: null }),
    );
    await workerRunner.start();
    await client.awaitChain({ chain, ...completionOptions });
    await workerRunner.close();

    const spans = _otelTraceExporter.getFinishedSpans();

    for (const typeName of ["first", "second"]) {
      const send = spans.find((span) => span.name === `create job.${typeName}`)!;
      const process = spans.find((span) => span.name === `start job-attempt.${typeName}`)!;
      const jobId = send.attributes["queuert.job.id"];

      expect(send.kind).toBe(SpanKind.PRODUCER);
      expect(send.attributes).toMatchObject({
        "messaging.system.name": "queuert",
        "messaging.operation.type": "send",
        "messaging.operation.name": "send",
        "messaging.destination.name": typeName,
        "messaging.message.id": jobId,
        "messaging.message.conversation_id": chain.id,
      });

      expect(process.kind).toBe(SpanKind.CONSUMER);
      expect(process.parentSpanContext?.spanId).toBe(send.spanContext().spanId);
      expect(process.attributes).toMatchObject({
        "messaging.system.name": "queuert",
        "messaging.operation.type": "process",
        "messaging.operation.name": "process",
        "messaging.destination.name": typeName,
        "messaging.message.id": jobId,
        "messaging.message.conversation_id": chain.id,
        "messaging.client.id": "worker-a",
      });
      expect(process.attributes).not.toHaveProperty("error.type");
      expect(process.links.map((link) => link.context.spanId)).toEqual([send.spanContext().spanId]);
    }

    const chainSpans = spans.filter((span) => /^(create|complete) chain\./.test(span.name));
    expect(chainSpans.map((span) => [span.name, span.kind])).toEqual(
      expect.arrayContaining([
        ["create chain.first", SpanKind.INTERNAL],
        ["complete chain.first", SpanKind.INTERNAL],
      ]),
    );
    expect(
      chainSpans
        .flatMap((span) => Object.keys(span.attributes))
        .filter((key) => key.startsWith("messaging.")),
    ).toEqual([]);
  });

  it("tracks one process span per job of a batch attempt", async ({
    stateAdapter,
    notifyAdapter,
    withTransaction,
    observabilityAdapter,
    log,
    _otelTraceExporter,
  }) => {
    const jobTypes = defineJobTypes({
      item: {
        entry: true,
        input: typed<null>(),
        output: typed<null>(),
      },
    });

    const client = createClient({
      stateAdapter,
      notifyAdapter,
      observabilityAdapter,
      log,
      jobTypes,
    });
    await using workerRunner = createWorkerRunner({
      client,
      concurrency: 1,
      processors: createProcessors({
        client,
        jobTypes,
        processors: {
          item: {
            batchLimit: 2,
            batchAttemptHandler: async ({ jobs, applyJobOutcomes }) => {
              await withTransaction(async (txCtx) =>
                applyJobOutcomes({ ...txCtx, items: jobs.map((job) => ({ job, output: null })) }),
              );
            },
          },
        },
      }),
    });

    const chains = await withTransaction(async (txCtx) =>
      client.createChains({
        ...txCtx,
        items: [
          { typeName: "item", input: null },
          { typeName: "item", input: null },
        ],
      }),
    );
    await workerRunner.start();
    for (const chain of chains) await client.awaitChain({ chain, ...completionOptions });
    await workerRunner.close();

    const processSpans = _otelTraceExporter
      .getFinishedSpans()
      .filter((span) => span.name === "start job-attempt.item");
    expect(
      processSpans.map((span) => [
        span.attributes["messaging.operation.type"],
        span.attributes["messaging.message.id"],
        span.attributes["messaging.batch.message_count"],
      ]),
    ).toEqual(expect.arrayContaining(chains.map((chain) => ["process", chain.id, undefined])));
    expect(processSpans).toHaveLength(2);
  });

  it("parents settle spans on the span active at commit and links them to the creation context", async ({
    stateAdapter,
    notifyAdapter,
    withTransaction,
    observabilityAdapter,
    log,
    _otelTraceExporter,
    _otelTracerProvider,
    _otelContextManager,
  }) => {
    const jobTypes = defineJobTypes({
      approval: {
        entry: true,
        input: typed<null>(),
        output: typed<null>(),
      },
    });
    const client = createClient({
      stateAdapter,
      notifyAdapter,
      observabilityAdapter,
      log,
      jobTypes,
    });

    const [single, detached, batchA, batchB] = await withTransaction(async (txCtx) =>
      client.createChains({
        ...txCtx,
        items: [
          { typeName: "approval", input: null },
          { typeName: "approval", input: null },
          { typeName: "approval", input: null },
          { typeName: "approval", input: null },
        ],
      }),
    );

    const tracer = _otelTracerProvider.getTracer("app");
    const singleRequest = tracer.startSpan("POST /approve");
    await context.with(trace.setSpan(context.active(), singleRequest), async () =>
      withTransaction(async (txCtx) =>
        client.applyJobOutcome({
          ...txCtx,
          job: { id: single.id, typeName: "approval" },
          output: null,
        }),
      ),
    );
    singleRequest.end();
    const batchRequest = tracer.startSpan("POST /approve-all");
    await context.with(trace.setSpan(context.active(), batchRequest), async () =>
      withTransaction(async (txCtx) =>
        client.applyJobOutcomes({
          ...txCtx,
          items: [batchA, batchB].map((chain) => ({
            job: { id: chain.id, typeName: "approval" as const },
            output: null,
          })),
        }),
      ),
    );
    batchRequest.end();
    await withTransaction(async (txCtx) =>
      client.applyJobOutcome({
        ...txCtx,
        job: { id: detached.id, typeName: "approval" },
        output: null,
      }),
    );

    const spans = _otelTraceExporter.getFinishedSpans();
    for (const [chain, request] of [
      [single, singleRequest],
      [batchA, batchRequest],
      [batchB, batchRequest],
      [detached, undefined],
    ] as const) {
      const send = spans.find(
        (span) =>
          span.name === "create job.approval" && span.attributes["queuert.job.id"] === chain.id,
      )!;
      const settle = spans.find(
        (span) =>
          span.name === "start job-attempt.approval" &&
          span.attributes["queuert.job.id"] === chain.id,
      )!;

      expect(settle.kind).toBe(SpanKind.CLIENT);
      expect(settle.parentSpanContext?.spanId).toBe(request?.spanContext().spanId);
      expect(settle.attributes).toMatchObject({
        "messaging.system.name": "queuert",
        "messaging.operation.type": "settle",
        "messaging.operation.name": "settle",
        "messaging.destination.name": "approval",
        "messaging.message.id": chain.id,
        "messaging.message.conversation_id": chain.id,
      });
      expect(settle.attributes).not.toHaveProperty("messaging.client.id");
      expect(settle.links.map((link) => link.context.spanId)).toEqual([send.spanContext().spanId]);
    }
  });

  it("sets error.type on failed attempts", async ({
    stateAdapter,
    notifyAdapter,
    withTransaction,
    observabilityAdapter,
    log,
    _otelTraceExporter,
  }) => {
    const jobTypes = defineJobTypes({
      flaky: {
        entry: true,
        input: typed<null>(),
        output: typed<null>(),
      },
    });
    const thrown: unknown[] = [new TypeError("bad input"), "plain string"];

    const client = createClient({
      stateAdapter,
      notifyAdapter,
      observabilityAdapter,
      log,
      jobTypes,
    });
    await using workerRunner = createWorkerRunner({
      client,
      concurrency: 1,
      processors: createProcessors({
        client,
        jobTypes,
        processors: {
          flaky: {
            attemptHandler: async ({ job, applyJobOutcome }) => {
              if (job.attempt <= thrown.length) throw thrown[job.attempt - 1];
              await withTransaction(async (txCtx) => applyJobOutcome({ ...txCtx, output: null }));
            },
            backoffConfig: { initialDelayMs: 1, maxDelayMs: 1 },
          },
        },
      }),
    });

    const chain = await withTransaction(async (txCtx) =>
      client.createChain({ ...txCtx, typeName: "flaky", input: null }),
    );
    await workerRunner.start();
    await client.awaitChain({ chain, ...completionOptions });
    await workerRunner.close();

    const attempts = _otelTraceExporter
      .getFinishedSpans()
      .filter((span) => span.name === "start job-attempt.flaky")
      .sort(
        (a, b) =>
          Number(a.attributes["queuert.job.attempt"]) - Number(b.attributes["queuert.job.attempt"]),
      );
    expect(attempts.map((span) => span.attributes["error.type"])).toEqual([
      "TypeError",
      "_OTHER",
      undefined,
    ]);
  });

  it("sets error.type on rolled-back creates and leaves message ID off deduplicated sends", async ({
    stateAdapter,
    notifyAdapter,
    withTransaction,
    observabilityAdapter,
    log,
    _otelTraceExporter,
  }) => {
    const jobTypes = defineJobTypes({
      test: {
        entry: true,
        input: typed<null>(),
        output: typed<null>(),
      },
    });
    const client = createClient({
      stateAdapter,
      notifyAdapter,
      observabilityAdapter,
      log,
      jobTypes,
    });

    await withTransaction(async (txCtx) => {
      await client.createChain({ ...txCtx, typeName: "test", input: null });
      throw new Error("simulated rollback");
    }).catch(() => {});

    expect(
      _otelTraceExporter
        .getFinishedSpans()
        .map((span) => [span.name, span.kind, span.attributes["error.type"]]),
    ).toEqual([
      ["create chain.test", SpanKind.INTERNAL, "Error"],
      ["create job.test", SpanKind.PRODUCER, "Error"],
    ]);
    _otelTraceExporter.reset();

    const deduplication = { key: "same-key", scope: "incomplete" } as const;
    const [first, second] = await withTransaction(async (txCtx) => [
      await client.createChain({ ...txCtx, typeName: "test", input: null, deduplication }),
      await client.createChain({ ...txCtx, typeName: "test", input: null, deduplication }),
    ]);
    expect(second.id).toBe(first.id);

    const sends = _otelTraceExporter
      .getFinishedSpans()
      .filter((span) => span.name === "create job.test");
    const deduplicated = sends.find((span) => span.attributes["queuert.chain.deduplicated"])!;
    const created = sends.find((span) => !span.attributes["queuert.chain.deduplicated"])!;
    expect(deduplicated.attributes).toMatchObject({
      "messaging.operation.type": "send",
      "messaging.message.conversation_id": first.id,
    });
    expect(deduplicated.attributes).not.toHaveProperty("messaging.message.id");
    expect(deduplicated.attributes).not.toHaveProperty("error.type");
    expect(created.attributes).toMatchObject({
      "messaging.message.id": first.id,
      "messaging.message.conversation_id": first.id,
    });
  });

  it("keeps blocker spans internal and free of messaging attributes", async ({
    stateAdapter,
    notifyAdapter,
    withTransaction,
    observabilityAdapter,
    log,
    _otelTraceExporter,
  }) => {
    const jobTypes = defineJobTypes({
      blocker: {
        entry: true,
        input: typed<null>(),
        output: typed<null>(),
      },
      main: {
        entry: true,
        input: typed<null>(),
        output: typed<null>(),
        blockers: typed<[{ typeName: "blocker" }]>(),
      },
    });
    const client = createClient({
      stateAdapter,
      notifyAdapter,
      observabilityAdapter,
      log,
      jobTypes,
    });

    const blocker = await withTransaction(async (txCtx) => {
      const created = await client.createChain({ ...txCtx, typeName: "blocker", input: null });
      await client.createChain({ ...txCtx, typeName: "main", input: null, blockers: [created] });
      return created;
    });
    await withTransaction(async (txCtx) =>
      client.applyJobOutcome({
        ...txCtx,
        job: { id: blocker.id, typeName: "blocker" },
        output: null,
      }),
    );

    const blockerSpans = _otelTraceExporter
      .getFinishedSpans()
      .filter((span) => ["await chain.blocker", "complete chain.blocker"].includes(span.name));
    expect(blockerSpans.map((span) => [span.name, span.kind])).toEqual(
      expect.arrayContaining([
        ["await chain.blocker", SpanKind.INTERNAL],
        ["complete chain.blocker", SpanKind.INTERNAL],
      ]),
    );
    expect(
      blockerSpans
        .flatMap((span) => Object.keys(span.attributes))
        .filter((key) => key.startsWith("messaging.")),
    ).toEqual([]);
  });
});

describe("Gauges", () => {
  it("tracks idle and processing gauges", async ({
    stateAdapter,
    notifyAdapter,
    withTransaction,
    observabilityAdapter,
    log,
    expectGauges,
  }) => {
    const jobTypes = defineJobTypes({
      test: {
        entry: true,
        input: typed<{ test: boolean }>(),
        output: typed<{ result: boolean }>(),
      },
    });

    const client = createClient({
      stateAdapter,
      notifyAdapter,
      observabilityAdapter,
      log,
      jobTypes,
    });
    await using workerRunner = createWorkerRunner({
      client,
      concurrency: 1,
      processors: createProcessors({
        client,
        jobTypes,
        processors: {
          test: {
            attemptHandler: async ({ job, applyJobOutcome }) => {
              await withTransaction(async (txCtx) =>
                applyJobOutcome({ ...txCtx, output: { result: job.input.test } }),
              );
            },
          },
        },
      }),
    });

    const chain = await withTransaction(async (txCtx) =>
      client.createChain({
        ...txCtx,
        typeName: "test",
        input: { test: true },
      }),
    );

    await expectGauges({
      jobTypeIdleChange: [],
      jobTypeProcessingChange: [],
    });
    await workerRunner.start();
    await client.awaitChain({ chain, ...completionOptions });

    await sleep(100);
    await expectGauges({
      jobTypeIdleChange: [
        { delta: 1, typeName: "test" },
        { delta: -1, typeName: "test" },
        { delta: 1, typeName: "test" },
      ],
      jobTypeProcessingChange: [
        { delta: 1, typeName: "test" },
        { delta: -1, typeName: "test" },
      ],
    });
    await workerRunner.close();

    await expectGauges({
      jobTypeIdleChange: [{ delta: -1, typeName: "test" }],
      jobTypeProcessingChange: [],
    });
  });

  it("tracks gauges for multiple job types", async ({
    stateAdapter,
    notifyAdapter,
    withTransaction,
    observabilityAdapter,
    log,
    expectGauges,
  }) => {
    const processedTypes: string[] = [];

    const jobTypes = defineJobTypes({
      email: {
        entry: true,
        input: typed<{ to: string }>(),
        output: typed<{ sent: boolean }>(),
      },
      sms: {
        entry: true,
        input: typed<{ phone: string }>(),
        output: typed<{ sent: boolean }>(),
      },
    });

    const client = createClient({
      stateAdapter,
      notifyAdapter,
      observabilityAdapter,
      log,
      jobTypes,
    });
    await using workerRunner = createWorkerRunner({
      client,
      concurrency: 1,
      processors: createProcessors({
        client,
        jobTypes,
        processors: {
          email: {
            attemptHandler: async ({ applyJobOutcome }) => {
              processedTypes.push("email");
              await withTransaction(async (txCtx) =>
                applyJobOutcome({ ...txCtx, output: { sent: true } }),
              );
            },
          },
          sms: {
            attemptHandler: async ({ applyJobOutcome }) => {
              processedTypes.push("sms");
              await withTransaction(async (txCtx) =>
                applyJobOutcome({ ...txCtx, output: { sent: true } }),
              );
            },
          },
        },
      }),
    });

    const emailChain = await withTransaction(async (txCtx) =>
      client.createChain({
        ...txCtx,
        typeName: "email",
        input: { to: "test@example.com" },
      }),
    );
    const smsChain = await withTransaction(async (txCtx) =>
      client.createChain({
        ...txCtx,
        typeName: "sms",
        input: { phone: "+1234567890" },
      }),
    );

    await workerRunner.start();
    await Promise.all([
      client.awaitChain({ chain: emailChain, ...completionOptions }),
      client.awaitChain({ chain: smsChain, ...completionOptions }),
    ]);

    expect(processedTypes).toContain("email");
    expect(processedTypes).toContain("sms");
    expect(processedTypes).toHaveLength(2);

    await sleep(100);
    await expectGauges({
      jobTypeIdleChange: [
        { delta: 1, typeName: processedTypes[0] },
        { delta: 1, typeName: processedTypes[1] },
        { delta: -1, typeName: processedTypes[0] },
        { delta: -1, typeName: processedTypes[1] },
        { delta: 1, typeName: processedTypes[0] },
        { delta: 1, typeName: processedTypes[1] },
        { delta: -1, typeName: processedTypes[0] },
        { delta: -1, typeName: processedTypes[1] },
        { delta: 1, typeName: processedTypes[0] },
        { delta: 1, typeName: processedTypes[1] },
      ],
      jobTypeProcessingChange: [
        { delta: 1, typeName: processedTypes[0] },
        { delta: -1, typeName: processedTypes[0] },
        { delta: 1, typeName: processedTypes[1] },
        { delta: -1, typeName: processedTypes[1] },
      ],
    });
    await workerRunner.close();

    await expectGauges({
      jobTypeIdleChange: [
        { delta: -1, typeName: "email" },
        { delta: -1, typeName: "sms" },
      ],
      jobTypeProcessingChange: [],
    });
  });
});

describe("Rollback", () => {
  it("discards creation metrics and spans on rollback", async ({
    stateAdapter,
    notifyAdapter,
    withTransaction,
    observabilityAdapter,
    log,
    getMetricNames,
    expectSpans,
  }) => {
    const jobTypes = defineJobTypes({
      test: {
        entry: true,
        input: typed<null>(),
        output: typed<null>(),
      },
    });

    const client = createClient({
      stateAdapter,
      notifyAdapter,
      observabilityAdapter,
      log,
      jobTypes,
    });

    await withTransaction(async (txCtx) => {
      await client.createChain({ ...txCtx, typeName: "test", input: null });
      throw new Error("simulated rollback");
    }).catch(() => {});

    const metricNames = await getMetricNames();
    expect(metricNames.size).toBe(0);
    await expectSpans([
      { name: "create chain.test", kind: "INTERNAL", status: "ERROR" },
      {
        name: "create job.test",
        kind: "PRODUCER",
        parentName: "create chain.test",
        status: "ERROR",
      },
    ]);
  });

  it("discards creation metrics and spans with blockers on rollback", async ({
    stateAdapter,
    notifyAdapter,
    withTransaction,
    observabilityAdapter,
    log,
    getMetricNames,
    expectSpans,
  }) => {
    const jobTypes = defineJobTypes({
      blocker: {
        entry: true,
        input: typed<null>(),
        output: typed<null>(),
      },
      main: {
        entry: true,
        input: typed<null>(),
        output: typed<null>(),
        blockers: typed<[{ typeName: "blocker" }]>(),
      },
    });

    const client = createClient({
      stateAdapter,
      notifyAdapter,
      observabilityAdapter,
      log,
      jobTypes,
    });

    await withTransaction(async (txCtx) => {
      const blocker = await client.createChain({
        ...txCtx,
        typeName: "blocker",
        input: null,
      });
      await client.createChain({
        ...txCtx,
        typeName: "main",
        input: null,
        blockers: [blocker],
      });
      throw new Error("simulated rollback");
    }).catch(() => {});

    const metricNames = await getMetricNames();
    expect(metricNames.size).toBe(0);
    await expectSpans([
      { name: "create chain.main", kind: "INTERNAL", status: "ERROR" },
      {
        name: "create job.main",
        kind: "PRODUCER",
        parentName: "create chain.main",
        status: "ERROR",
      },
      { name: "create chain.blocker", kind: "INTERNAL", status: "ERROR" },
      {
        name: "create job.blocker",
        kind: "PRODUCER",
        parentName: "create chain.blocker",
        status: "ERROR",
      },
    ]);
  });

  it("discards workerless completion metrics and spans on rollback", async ({
    stateAdapter,
    notifyAdapter,
    withTransaction,
    observabilityAdapter,
    log,
    expectMetrics,
    expectSpans,
  }) => {
    const jobTypes = defineJobTypes({
      test: {
        entry: true,
        input: typed<null>(),
        output: typed<{ result: number }>(),
      },
    });

    const client = createClient({
      stateAdapter,
      notifyAdapter,
      observabilityAdapter,
      log,
      jobTypes,
    });

    const chain = await withTransaction(async (txCtx) =>
      client.createChain({ ...txCtx, typeName: "test", input: null }),
    );

    await withTransaction(async (txCtx) => {
      await client.applyJobOutcome({
        ...txCtx,
        job: { id: chain.id, typeName: "test" },
        output: { result: 42 },
      });
      throw new Error("simulated rollback");
    }).catch(() => {});

    await expectMetrics([{ method: "chainCreated" }, { method: "jobCreated" }]);

    await expectSpans([
      { name: "create chain.test", kind: "INTERNAL" },
      { name: "create job.test", kind: "PRODUCER", parentName: "create chain.test" },
    ]);
  });

  it("discards completion metrics on worker applyJobOutcome rollback", async ({
    stateAdapter,
    notifyAdapter,
    withTransaction,
    observabilityAdapter,
    log,
    expectMetrics,
  }) => {
    const jobTypes = defineJobTypes({
      test: {
        entry: true,
        input: typed<null>(),
        output: typed<null>(),
      },
    });

    let completeJobErrorThrown = false;
    const erroringStateAdapter: typeof stateAdapter = {
      ...stateAdapter,
      completeJobs: async (args) => {
        if (!completeJobErrorThrown) {
          completeJobErrorThrown = true;
          throw new Error("simulated completeJob failure");
        }
        return stateAdapter.completeJobs(args);
      },
    };

    const client = createClient({
      stateAdapter,
      notifyAdapter,
      observabilityAdapter,
      log,
      jobTypes,
    });
    const workerClient = createClient({
      stateAdapter: erroringStateAdapter,
      notifyAdapter,
      observabilityAdapter,
      log,
      jobTypes,
    });
    await using workerRunner = createWorkerRunner({
      client: workerClient,
      concurrency: 1,
      pollIntervalMs: 100,
      processors: createProcessors({
        client,
        jobTypes,
        backoffConfig: { initialDelayMs: 1, multiplier: 1, maxDelayMs: 1 },
        processors: {
          test: {
            attemptHandler: async ({ applyJobOutcome }) => {
              await withTransaction(async (txCtx) => applyJobOutcome({ ...txCtx, output: null }));
            },
          },
        },
      }),
    });

    const chain = await withTransaction(async (txCtx) =>
      client.createChain({ ...txCtx, typeName: "test", input: null }),
    );

    await workerRunner.start();
    await client.awaitChain({ chain, ...completionOptions });
    await workerRunner.close();

    await expectMetrics([
      { method: "chainCreated" },
      { method: "jobCreated" },
      { method: "workerStarted" },
      { method: "jobAttemptStarted" },
      { method: "stateAdapterError" },
      { method: "jobAttemptFailed" },
      { method: "jobRescheduled" },
      { method: "jobAttemptStarted" },
      { method: "jobCompleted" },
      { method: "chainCompleted" },
      { method: "jobAttemptCompleted" },
      { method: "workerStopped" },
    ]);
  });

  it("discards error-handling metrics on reschedule rollback", async ({
    stateAdapter,
    notifyAdapter,
    withTransaction,
    observabilityAdapter,
    log,
    expectMetrics,
  }) => {
    const jobTypes = defineJobTypes({
      test: {
        entry: true,
        input: typed<null>(),
        output: typed<null>(),
      },
    });

    let rescheduleErrorThrown = false;
    let handlerFailed = false;
    const erroringStateAdapter: typeof stateAdapter = {
      ...stateAdapter,
      rescheduleJobs: async (args) => {
        if (args.jobs.some((job) => job.error !== undefined) && !rescheduleErrorThrown) {
          rescheduleErrorThrown = true;
          throw new Error("simulated reschedule failure");
        }
        return stateAdapter.rescheduleJobs(args);
      },
    };

    const client = createClient({
      stateAdapter,
      notifyAdapter,
      observabilityAdapter,
      log,
      jobTypes,
    });
    const workerClient = createClient({
      stateAdapter: erroringStateAdapter,
      notifyAdapter,
      observabilityAdapter,
      log,
      jobTypes,
    });
    await using workerRunner = createWorkerRunner({
      client: workerClient,
      concurrency: 1,
      pollIntervalMs: 50,
      backoffConfig: { initialDelayMs: 1, multiplier: 1, maxDelayMs: 1 },
      processors: createProcessors({
        client,
        jobTypes,
        processors: {
          test: {
            attemptHandler: async ({ applyJobOutcome }) => {
              if (!handlerFailed) {
                handlerFailed = true;
                throw new Error("simulated handler failure");
              }
              await withTransaction(async (txCtx) => applyJobOutcome({ ...txCtx, output: null }));
            },
          },
        },
      }),
    });

    const chain = await withTransaction(async (txCtx) =>
      client.createChain({ ...txCtx, typeName: "test", input: null }),
    );

    await workerRunner.start();
    await client.awaitChain({ chain, ...completionOptions });
    await workerRunner.close();

    await expectMetrics([
      { method: "chainCreated" },
      { method: "jobCreated" },
      { method: "workerStarted" },
      { method: "jobAttemptStarted" },
      { method: "stateAdapterError" },
      { method: "workerError" },
      { method: "jobAttemptReclaimed" },
      { method: "jobRescheduled" },
      { method: "jobAttemptStarted" },
      { method: "jobCompleted" },
      { method: "chainCompleted" },
      { method: "jobAttemptCompleted" },
      { method: "workerStopped" },
    ]);
  });

  it("discards continuation metrics when user callback throws after continueWith", async ({
    stateAdapter,
    notifyAdapter,
    withTransaction,
    observabilityAdapter,
    log,
    expectMetrics,
  }) => {
    const jobTypes = defineJobTypes({
      linear: {
        entry: true,
        input: typed<null>(),
        continueWith: typed<{ typeName: "linear_next" }>(),
      },
      linear_next: {
        input: typed<null>(),
        output: typed<null>(),
      },
    });

    const client = createClient({
      stateAdapter,
      notifyAdapter,
      observabilityAdapter,
      log,
      jobTypes,
    });

    let throwOnce = true;
    await using workerRunner = createWorkerRunner({
      client,
      concurrency: 1,
      pollIntervalMs: 100,
      processors: createProcessors({
        client,
        jobTypes,
        backoffConfig: { initialDelayMs: 1, multiplier: 1, maxDelayMs: 1 },
        processors: {
          linear: {
            attemptHandler: async ({ applyJobOutcome }) => {
              await withTransaction(async (txCtx) => {
                await applyJobOutcome({
                  ...txCtx,
                  continueWith: { typeName: "linear_next", input: null },
                });
                if (throwOnce) {
                  throwOnce = false;
                  throw new Error("user error after continueWith");
                }
              });
            },
          },
          linear_next: {
            attemptHandler: async ({ applyJobOutcome }) => {
              await withTransaction(async (txCtx) => applyJobOutcome({ ...txCtx, output: null }));
            },
          },
        },
      }),
    });

    const chain = await withTransaction(async (txCtx) =>
      client.createChain({ ...txCtx, typeName: "linear", input: null }),
    );

    await workerRunner.start();
    await client.awaitChain({ chain, ...completionOptions });
    await workerRunner.close();

    await expectMetrics([
      { method: "chainCreated" },
      { method: "jobCreated" },
      { method: "workerStarted" },
      { method: "jobAttemptStarted" },
      { method: "jobAttemptFailed" },
      { method: "jobRescheduled" },
      { method: "jobAttemptStarted" },
      { method: "jobCreated" },
      { method: "jobCompleted" },
      { method: "jobAttemptCompleted" },
      { method: "jobAttemptStarted" },
      { method: "jobCompleted" },
      { method: "chainCompleted" },
      { method: "jobAttemptCompleted" },
      { method: "workerStopped" },
    ]);
  });

  it("discards completion metrics on unblockJobs rollback", async ({
    stateAdapter,
    notifyAdapter,
    withTransaction,
    observabilityAdapter,
    log,
    expectMetrics,
  }) => {
    const jobTypes = defineJobTypes({
      test: {
        entry: true,
        input: typed<null>(),
        output: typed<null>(),
      },
      dependent: {
        entry: true,
        input: typed<null>(),
        output: typed<null>(),
        blockers: typed<[{ typeName: "test" }]>(),
      },
    });

    let unblockErrorThrown = false;
    const erroringStateAdapter: typeof stateAdapter = {
      ...stateAdapter,
      unblockJobs: async (args) => {
        if (!unblockErrorThrown) {
          unblockErrorThrown = true;
          throw new Error("simulated unblockJobs failure");
        }
        return stateAdapter.unblockJobs(args);
      },
    };

    const client = createClient({
      stateAdapter,
      notifyAdapter,
      observabilityAdapter,
      log,
      jobTypes,
    });
    const workerClient = createClient({
      stateAdapter: erroringStateAdapter,
      notifyAdapter,
      observabilityAdapter,
      log,
      jobTypes,
    });
    await using workerRunner = createWorkerRunner({
      client: workerClient,
      concurrency: 1,
      pollIntervalMs: 100,
      processors: createProcessors({
        client,
        jobTypes,
        backoffConfig: { initialDelayMs: 1, multiplier: 1, maxDelayMs: 1 },
        processors: {
          test: {
            attemptHandler: async ({ applyJobOutcome }) => {
              await withTransaction(async (txCtx) => applyJobOutcome({ ...txCtx, output: null }));
            },
          },
        },
      }),
    });

    const chain = await withTransaction(async (txCtx) => {
      const created = await client.createChain({
        ...txCtx,
        typeName: "test",
        input: null,
      });
      await client.createChain({
        ...txCtx,
        typeName: "dependent",
        input: null,
        blockers: [created],
      });
      return created;
    });

    await workerRunner.start();
    await client.awaitChain({ chain, ...completionOptions });
    await workerRunner.close();

    await expectMetrics([
      { method: "chainCreated" },
      { method: "jobCreated" },
      { method: "chainCreated" },
      { method: "jobCreated" },
      { method: "jobBlocked" },
      { method: "workerStarted" },
      { method: "jobAttemptStarted" },
      { method: "stateAdapterError" },
      { method: "jobRescheduled" },
      { method: "jobAttemptFailed" },
      { method: "jobAttemptStarted" },
      { method: "jobCompleted" },
      { method: "chainCompleted" },
      { method: "jobUnblocked" },
      { method: "jobAttemptCompleted" },
      { method: "workerStopped" },
    ]);
  });

  it("discards workerless completion metrics on finishJob internal failure", async ({
    stateAdapter,
    notifyAdapter,
    withTransaction,
    observabilityAdapter,
    log,
    expectMetrics,
  }) => {
    const jobTypes = defineJobTypes({
      test: {
        entry: true,
        input: typed<null>(),
        output: typed<{ result: number }>(),
      },
      dependent: {
        entry: true,
        input: typed<null>(),
        output: typed<null>(),
        blockers: typed<[{ typeName: "test" }]>(),
      },
    });

    let unblockErrorThrown = false;
    const erroringStateAdapter: typeof stateAdapter = {
      ...stateAdapter,
      unblockJobs: async (args) => {
        if (!unblockErrorThrown) {
          unblockErrorThrown = true;
          throw new Error("simulated unblockJobs failure");
        }
        return stateAdapter.unblockJobs(args);
      },
    };

    const client = createClient({
      stateAdapter,
      notifyAdapter,
      observabilityAdapter,
      log,
      jobTypes,
    });
    const erroringClient = createClient({
      stateAdapter: erroringStateAdapter,
      notifyAdapter,
      observabilityAdapter,
      log,
      jobTypes,
    });

    const chain = await withTransaction(async (txCtx) => {
      const created = await client.createChain({
        ...txCtx,
        typeName: "test",
        input: null,
      });
      await client.createChain({
        ...txCtx,
        typeName: "dependent",
        input: null,
        blockers: [created],
      });
      return created;
    });

    // First attempt: unblockJobs fails inside finishJob → entire transaction rolls back
    await withTransaction(async (txCtx) =>
      erroringClient.applyJobOutcome({
        ...txCtx,
        job: { id: chain.id, typeName: "test" },
        output: { result: 42 },
      }),
    ).catch(() => {});

    // Second attempt: succeeds
    await withTransaction(async (txCtx) =>
      client.applyJobOutcome({
        ...txCtx,
        job: { id: chain.id, typeName: "test" },
        output: { result: 42 },
      }),
    );

    await expectMetrics([
      { method: "chainCreated" },
      { method: "jobCreated" },
      { method: "chainCreated" },
      { method: "jobCreated" },
      { method: "jobBlocked" },
      { method: "stateAdapterError" },
      { method: "jobCompleted" },
      { method: "chainCompleted" },
      { method: "jobUnblocked" },
    ]);
  });

  it("discards continuation metrics on createJob rollback", async ({
    stateAdapter,
    notifyAdapter,
    withTransaction,
    observabilityAdapter,
    log,
    expectMetrics,
  }) => {
    const jobTypes = defineJobTypes({
      linear: {
        entry: true,
        input: typed<null>(),
        continueWith: typed<{ typeName: "linear_next" }>(),
      },
      linear_next: {
        input: typed<null>(),
        output: typed<null>(),
      },
    });

    let createJobErrorThrown = false;
    const erroringStateAdapter: typeof stateAdapter = {
      ...stateAdapter,
      continueJobs: async (args) => {
        if (!createJobErrorThrown) {
          createJobErrorThrown = true;
          throw new Error("simulated createJob failure");
        }
        return stateAdapter.continueJobs(args);
      },
    };

    const client = createClient({
      stateAdapter,
      notifyAdapter,
      observabilityAdapter,
      log,
      jobTypes,
    });
    const workerClient = createClient({
      stateAdapter: erroringStateAdapter,
      notifyAdapter,
      observabilityAdapter,
      log,
      jobTypes,
    });
    await using workerRunner = createWorkerRunner({
      client: workerClient,
      concurrency: 1,
      pollIntervalMs: 100,
      processors: createProcessors({
        client,
        jobTypes,
        backoffConfig: { initialDelayMs: 1, multiplier: 1, maxDelayMs: 1 },
        processors: {
          linear: {
            attemptHandler: async ({ applyJobOutcome }) => {
              await withTransaction(async (txCtx) =>
                applyJobOutcome({
                  ...txCtx,
                  continueWith: { typeName: "linear_next", input: null },
                }),
              );
            },
          },
          linear_next: {
            attemptHandler: async ({ applyJobOutcome }) => {
              await withTransaction(async (txCtx) => applyJobOutcome({ ...txCtx, output: null }));
            },
          },
        },
      }),
    });

    const chain = await withTransaction(async (txCtx) =>
      client.createChain({ ...txCtx, typeName: "linear", input: null }),
    );

    await workerRunner.start();
    await client.awaitChain({ chain, ...completionOptions });
    await workerRunner.close();

    await expectMetrics([
      { method: "chainCreated" },
      { method: "jobCreated" },
      { method: "workerStarted" },
      { method: "jobAttemptStarted" },
      { method: "stateAdapterError" },
      { method: "jobAttemptFailed" },
      { method: "jobRescheduled" },
      { method: "jobAttemptStarted" },
      { method: "jobCreated" },
      { method: "jobCompleted" },
      { method: "jobAttemptCompleted" },
      { method: "jobAttemptStarted" },
      { method: "jobCompleted" },
      { method: "chainCompleted" },
      { method: "jobAttemptCompleted" },
      { method: "workerStopped" },
    ]);
  });

  it("ends job spans when transaction rolls back", async ({
    stateAdapter,
    notifyAdapter,
    withTransaction,
    observabilityAdapter,
    log,
    expectSpans,
  }) => {
    const jobTypes = defineJobTypes({
      test: {
        entry: true,
        input: typed<null>(),
        output: typed<null>(),
      },
    });

    const client = createClient({
      stateAdapter,
      notifyAdapter,
      observabilityAdapter,
      log,
      jobTypes,
    });

    await withTransaction(async (txCtx) => {
      await client.createChain({ ...txCtx, typeName: "test", input: null });
      throw new Error("simulated rollback");
    }).catch(() => {});

    await expectSpans([
      { name: "create chain.test", kind: "INTERNAL", status: "ERROR" },
      {
        name: "create job.test",
        kind: "PRODUCER",
        parentName: "create chain.test",
        status: "ERROR",
      },
    ]);
  });

  it("ends rolled-back continuation span when user callback throws after continueWith", async ({
    stateAdapter,
    notifyAdapter,
    withTransaction,
    observabilityAdapter,
    log,
    expectSpans,
  }) => {
    const jobTypes = defineJobTypes({
      linear: {
        entry: true,
        input: typed<null>(),
        continueWith: typed<{ typeName: "linear_next" }>(),
      },
      linear_next: {
        input: typed<null>(),
        output: typed<null>(),
      },
    });

    const client = createClient({
      stateAdapter,
      notifyAdapter,
      observabilityAdapter,
      log,
      jobTypes,
    });

    let throwOnce = true;
    await using workerRunner = createWorkerRunner({
      client,
      concurrency: 1,
      pollIntervalMs: 100,
      processors: createProcessors({
        client,
        jobTypes,
        backoffConfig: { initialDelayMs: 1, multiplier: 1, maxDelayMs: 1 },
        processors: {
          linear: {
            attemptHandler: async ({ applyJobOutcome }) => {
              await withTransaction(async (txCtx) => {
                await applyJobOutcome({
                  ...txCtx,
                  continueWith: { typeName: "linear_next", input: null },
                });
                if (throwOnce) {
                  throwOnce = false;
                  throw new Error("user error after continueWith");
                }
              });
            },
          },
          linear_next: {
            attemptHandler: async ({ applyJobOutcome }) => {
              await withTransaction(async (txCtx) => applyJobOutcome({ ...txCtx, output: null }));
            },
          },
        },
      }),
    });

    const chain = await withTransaction(async (txCtx) =>
      client.createChain({ ...txCtx, typeName: "linear", input: null }),
    );

    await workerRunner.start();
    await client.awaitChain({ chain, ...completionOptions });
    await workerRunner.close();

    await expectSpans([
      { name: "create chain.linear", kind: "INTERNAL" },
      { name: "create job.linear", kind: "PRODUCER", parentName: "create chain.linear" },
      // First attempt: rolled-back continuation span must be properly ended
      {
        name: "create job.linear_next",
        kind: "PRODUCER",
        parentName: "create chain.linear",
        status: "ERROR",
        links: 1,
      },
      {
        name: "start job-attempt.linear",
        kind: "CONSUMER",
        parentName: "create job.linear",
        status: "ERROR",
      },
      // Second attempt: succeeds
      {
        name: "create job.linear_next",
        kind: "PRODUCER",
        parentName: "create chain.linear",
        links: 1,
      },
      {
        name: "start job-attempt.linear",
        kind: "CONSUMER",
        parentName: "create job.linear",
        status: "OK",
      },
      // linear_next processing
      {
        name: "complete chain.linear",
        kind: "INTERNAL",
        parentName: "start job-attempt.linear_next",
        links: 1,
      },
      {
        name: "start job-attempt.linear_next",
        kind: "CONSUMER",
        parentName: "create job.linear_next",
      },
    ]);
  });

  it("ends rolled-back createChain spans when the handler's transaction rolls back after applyJobOutcome", async ({
    stateAdapter,
    notifyAdapter,
    withTransaction,
    observabilityAdapter,
    log,
    expectSpans,
  }) => {
    const jobTypes = defineJobTypes({
      test: {
        entry: true,
        input: typed<null>(),
        output: typed<null>(),
      },
      other: {
        entry: true,
        input: typed<null>(),
        output: typed<null>(),
      },
    });

    const client = createClient({
      stateAdapter,
      notifyAdapter,
      observabilityAdapter,
      log,
      jobTypes,
    });

    let throwOnce = true;
    await using workerRunner = createWorkerRunner({
      client,
      concurrency: 1,
      pollIntervalMs: 100,
      processors: createProcessors({
        client,
        jobTypes,
        backoffConfig: { initialDelayMs: 1, multiplier: 1, maxDelayMs: 1 },
        processors: {
          test: {
            attemptHandler: async ({ applyJobOutcome }) => {
              await withTransaction(async (txCtx) => {
                await client.createChain({
                  ...txCtx,
                  typeName: "other",
                  input: null,
                });
                await applyJobOutcome({ ...txCtx, output: null });
                if (throwOnce) {
                  throwOnce = false;
                  throw new Error("user error after applyJobOutcome");
                }
              });
            },
          },
        },
      }),
    });

    const chain = await withTransaction(async (txCtx) =>
      client.createChain({ ...txCtx, typeName: "test", input: null }),
    );

    await workerRunner.start();
    await client.awaitChain({ chain, ...completionOptions });
    await workerRunner.close();

    await expectSpans([
      { name: "create chain.test", kind: "INTERNAL" },
      { name: "create job.test", kind: "PRODUCER", parentName: "create chain.test" },
      // First attempt: rolled-back createChain spans are ended with ERROR
      { name: "create chain.other", kind: "INTERNAL", status: "ERROR" },
      {
        name: "create job.other",
        kind: "PRODUCER",
        parentName: "create chain.other",
        status: "ERROR",
      },
      {
        name: "start job-attempt.test",
        kind: "CONSUMER",
        parentName: "create job.test",
        status: "ERROR",
      },
      // Second attempt: succeeds
      { name: "create chain.other", kind: "INTERNAL" },
      { name: "create job.other", kind: "PRODUCER", parentName: "create chain.other" },
      // test chain completion
      {
        name: "complete chain.test",
        kind: "INTERNAL",
        parentName: "start job-attempt.test",
        links: 1,
      },
      {
        name: "start job-attempt.test",
        kind: "CONSUMER",
        parentName: "create job.test",
        status: "OK",
      },
    ]);
  });
});

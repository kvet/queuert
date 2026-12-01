import {
  type Meter,
  type Span,
  type SpanContext,
  SpanKind,
  SpanStatusCode,
  type Tracer,
  context,
  trace,
} from "@opentelemetry/api";
import type { ObservabilityAdapter } from "queuert";

const serializeSpanContext = (ctx: SpanContext): string =>
  `00-${ctx.traceId}-${ctx.spanId}-0${ctx.traceFlags}`;

const deserializeSpanContext = (traceparent: string): SpanContext => {
  const [, traceId, spanId, flags] = traceparent.split("-");
  return {
    traceId,
    spanId,
    traceFlags: parseInt(flags, 16),
    isRemote: true,
  };
};

// W3C traceparent format: 00-{traceId(32hex)}-{spanId(16hex)}-{flags(2hex)}
const TRACEPARENT_REGEX = /^00-[0-9a-f]{32}-[0-9a-f]{16}-[0-9a-f]{2}$/;

const isValidTraceparent = (value: unknown): value is string =>
  typeof value === "string" && TRACEPARENT_REGEX.test(value);

const toException = (error: unknown): Error | string =>
  error instanceof Error ? error : String(error);

const ATTR_MESSAGING_SYSTEM_NAME = "messaging.system.name";
const ATTR_MESSAGING_OPERATION_TYPE = "messaging.operation.type";
const ATTR_MESSAGING_OPERATION_NAME = "messaging.operation.name";
const ATTR_MESSAGING_DESTINATION_NAME = "messaging.destination.name";
const ATTR_MESSAGING_MESSAGE_ID = "messaging.message.id";
const ATTR_MESSAGING_MESSAGE_CONVERSATION_ID = "messaging.message.conversation_id";
const ATTR_MESSAGING_CLIENT_ID = "messaging.client.id";
const ATTR_ERROR_TYPE = "error.type";
const MESSAGING_SYSTEM_NAME = "queuert";

const messagingAttributes = (
  operation: "send" | "process" | "settle",
  jobTypeName: string,
): Record<string, string> => ({
  [ATTR_MESSAGING_SYSTEM_NAME]: MESSAGING_SYSTEM_NAME,
  [ATTR_MESSAGING_OPERATION_TYPE]: operation,
  [ATTR_MESSAGING_OPERATION_NAME]: operation,
  [ATTR_MESSAGING_DESTINATION_NAME]: jobTypeName,
});

const errorType = (error: unknown): string =>
  error instanceof Error && error.name !== "" ? error.name : "_OTHER";

const endWithError = (span: Span, error: unknown): void => {
  span.recordException(toException(error));
  span.setAttribute(ATTR_ERROR_TYPE, errorType(error));
  span.setStatus({ code: SpanStatusCode.ERROR });
};

/**
 * Creates an OpenTelemetry-based ObservabilityAdapter.
 *
 * Users must configure their OTEL SDK with desired exporters (Prometheus, OTLP, Jaeger, etc.)
 * before using this adapter.
 *
 * @param options - OpenTelemetry adapter configuration.
 */
export const createOtelObservabilityAdapter = ({
  meter,
  tracer,
}: {
  /** OTEL Meter instance for creating counters, histograms, and gauges. Omit to disable metrics. */
  meter?: Meter;
  /** OTEL Tracer instance for creating spans. Omit to disable tracing. */
  tracer?: Tracer;
} = {}): ObservabilityAdapter => {
  const workerStartedCounter = meter?.createCounter("queuert.worker.started");
  const workerErrorCounter = meter?.createCounter("queuert.worker.error");
  const workerLeaseLostCounter = meter?.createCounter("queuert.worker.lease_lost");
  const workerStoppedCounter = meter?.createCounter("queuert.worker.stopped");

  const jobCreatedCounter = meter?.createCounter("queuert.job.created");
  const jobAttemptStartedCounter = meter?.createCounter("queuert.job.attempt.started");
  const jobAttemptLostCounter = meter?.createCounter("queuert.job.attempt.lost");
  const jobAttemptFailedCounter = meter?.createCounter("queuert.job.attempt.failed");
  const jobAttemptCompletedCounter = meter?.createCounter("queuert.job.attempt.completed");
  const jobCompletedCounter = meter?.createCounter("queuert.job.completed");
  const jobAttemptReclaimedCounter = meter?.createCounter("queuert.job.attempt.reclaimed");

  const chainCreatedCounter = meter?.createCounter("queuert.chain.created");
  const chainCompletedCounter = meter?.createCounter("queuert.chain.completed");
  const chainDeletedCounter = meter?.createCounter("queuert.chain.deleted");

  const jobRescheduledCounter = meter?.createCounter("queuert.job.rescheduled");

  const jobBlockedCounter = meter?.createCounter("queuert.job.blocked");
  const jobUnblockedCounter = meter?.createCounter("queuert.job.unblocked");

  const notifyAdapterErrorCounter = meter?.createCounter("queuert.notify_adapter.error");

  const stateAdapterErrorCounter = meter?.createCounter("queuert.state_adapter.error");

  const chainDurationHistogram = meter?.createHistogram("queuert.chain.duration", {
    unit: "s",
    description: "Duration of chain from creation to completion",
  });
  const jobDurationHistogram = meter?.createHistogram("queuert.job.duration", {
    unit: "s",
    description: "Duration of job from creation to completion",
  });
  const jobAttemptDurationHistogram = meter?.createHistogram("queuert.job.attempt.duration", {
    unit: "s",
    description: "Duration of job attempt processing",
  });
  const jobAttemptBatchSizeHistogram = meter?.createHistogram("queuert.job.attempt.batch_size", {
    unit: "{job}",
    description: "Jobs one attempt handler call received",
    advice: { explicitBucketBoundaries: [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000] },
  });

  const jobTypeIdleGauge = meter?.createUpDownCounter("queuert.job_type.idle", {
    description: "Workers idle for this job type",
  });
  const jobTypeProcessingGauge = meter?.createUpDownCounter("queuert.job_type.processing", {
    description: "Jobs of this type currently being processed",
  });

  const createChainCompleteSpan = (
    tracer: Tracer,
    chainTraceContext: string,
    chainTypeName: string,
    chainId: string,
    parentCtx: ReturnType<typeof trace.setSpan>,
  ) => {
    const chainCreationCtx = deserializeSpanContext(chainTraceContext);
    tracer
      .startSpan(
        `complete chain.${chainTypeName}`,
        {
          kind: SpanKind.INTERNAL,
          links: [{ context: chainCreationCtx }],
          attributes: {
            "queuert.chain.id": chainId,
            "queuert.chain.type": chainTypeName,
          },
        },
        parentCtx,
      )
      .end();
  };

  return {
    workerStarted: () => {
      workerStartedCounter?.add(1);
    },
    workerError: () => {
      workerErrorCounter?.add(1);
    },
    workerLeaseLost: () => {
      workerLeaseLostCounter?.add(1);
    },
    workerStopped: () => {
      workerStoppedCounter?.add(1);
    },

    chainCreated: ({ typeName }) => {
      chainCreatedCounter?.add(1, { "queuert.chain.type": typeName });
    },
    chainCompleted: ({ typeName }) => {
      chainCompletedCounter?.add(1, { "queuert.chain.type": typeName });
    },
    chainDeleted: ({ typeName }) => {
      chainDeletedCounter?.add(1, { "queuert.chain.type": typeName });
    },

    jobCreated: ({ typeName, chainTypeName }) => {
      jobCreatedCounter?.add(1, {
        "queuert.job.type": typeName,
        "queuert.chain.type": chainTypeName,
      });
    },
    jobCompleted: ({ typeName, chainTypeName, continuedWith }) => {
      jobCompletedCounter?.add(1, {
        "queuert.job.type": typeName,
        "queuert.chain.type": chainTypeName,
        "queuert.job.continued": continuedWith !== undefined,
      });
    },
    jobRescheduled: ({ typeName, chainTypeName }) => {
      jobRescheduledCounter?.add(1, {
        "queuert.job.type": typeName,
        "queuert.chain.type": chainTypeName,
      });
    },
    jobBlocked: ({ typeName, chainTypeName }) => {
      jobBlockedCounter?.add(1, {
        "queuert.job.type": typeName,
        "queuert.chain.type": chainTypeName,
      });
    },
    jobUnblocked: ({ typeName, chainTypeName }) => {
      jobUnblockedCounter?.add(1, {
        "queuert.job.type": typeName,
        "queuert.chain.type": chainTypeName,
      });
    },

    jobAttemptStarted: ({ typeName, chainTypeName }) => {
      jobAttemptStartedCounter?.add(1, {
        "queuert.job.type": typeName,
        "queuert.chain.type": chainTypeName,
      });
    },
    jobAttemptLost: ({ typeName, chainTypeName }) => {
      jobAttemptLostCounter?.add(1, {
        "queuert.job.type": typeName,
        "queuert.chain.type": chainTypeName,
      });
    },
    jobAttemptReclaimed: ({ typeName, chainTypeName }) => {
      jobAttemptReclaimedCounter?.add(1, {
        "queuert.job.type": typeName,
        "queuert.chain.type": chainTypeName,
      });
    },
    jobAttemptFailed: ({ typeName, chainTypeName }) => {
      jobAttemptFailedCounter?.add(1, {
        "queuert.job.type": typeName,
        "queuert.chain.type": chainTypeName,
      });
    },
    jobAttemptCompleted: ({ typeName, chainTypeName }) => {
      jobAttemptCompletedCounter?.add(1, {
        "queuert.job.type": typeName,
        "queuert.chain.type": chainTypeName,
      });
    },

    notifyAdapterError: ({ operation }) => {
      notifyAdapterErrorCounter?.add(1, { "queuert.adapter.operation": operation });
    },

    stateAdapterError: ({ operation }) => {
      stateAdapterErrorCounter?.add(1, { "queuert.adapter.operation": operation });
    },

    chainDuration: ({ typeName, durationMs }) => {
      chainDurationHistogram?.record(durationMs / 1000, { "queuert.chain.type": typeName });
    },
    jobDuration: ({ typeName, chainTypeName, durationMs }) => {
      jobDurationHistogram?.record(durationMs / 1000, {
        "queuert.job.type": typeName,
        "queuert.chain.type": chainTypeName,
      });
    },
    jobAttemptDuration: ({ typeName, chainTypeName, durationMs }) => {
      jobAttemptDurationHistogram?.record(durationMs / 1000, {
        "queuert.job.type": typeName,
        "queuert.chain.type": chainTypeName,
      });
    },
    jobAttemptBatchSize: ({ typeName, size }) => {
      jobAttemptBatchSizeHistogram?.record(size, { "queuert.job.type": typeName });
    },

    jobTypeIdleChange: ({ delta, typeName }) => {
      jobTypeIdleGauge?.add(delta, { "queuert.job.type": typeName });
    },
    jobTypeProcessingChange: ({ delta, typeName }) => {
      jobTypeProcessingGauge?.add(delta, { "queuert.job.type": typeName });
    },

    startJobSpan(data) {
      if (!tracer) return undefined;

      let chainSpan: Span | null = null;
      let chainSpanContext: SpanContext;
      let chainTraceContext: string;

      if (data.isChainHead) {
        chainSpan = tracer.startSpan(`create chain.${data.chainTypeName}`, {
          kind: SpanKind.INTERNAL,
          attributes: {
            "queuert.chain.type": data.chainTypeName,
          },
        });
        chainSpanContext = chainSpan.spanContext();
        chainTraceContext = serializeSpanContext(chainSpanContext);
      } else {
        // Continuation: inherit chain context from origin
        if (!isValidTraceparent(data.originChainTraceContext)) return undefined;
        chainTraceContext = data.originChainTraceContext;
        chainSpanContext = deserializeSpanContext(chainTraceContext);
      }

      // Create job PRODUCER span as child of chain
      const chainCtx = trace.setSpanContext(context.active(), chainSpanContext);

      // Build links: origin job (for continuations)
      const jobLinks: { context: SpanContext }[] = [];
      if (isValidTraceparent(data.originTraceContext)) {
        jobLinks.push({ context: deserializeSpanContext(data.originTraceContext) });
      }

      const jobSpan = tracer.startSpan(
        `create job.${data.jobTypeName}`,
        {
          kind: SpanKind.PRODUCER,
          links: jobLinks,
          attributes: {
            ...messagingAttributes("send", data.jobTypeName),
            "queuert.chain.type": data.chainTypeName,
            "queuert.job.type": data.jobTypeName,
          },
        },
        chainCtx,
      );
      const jobTraceContext = serializeSpanContext(jobSpan.spanContext());

      return {
        chainTraceContext,
        traceContext: jobTraceContext,
        end(result) {
          if (result.status === "created") {
            // Set chain ID on both chain span (if new chain) and job span
            if (chainSpan) {
              chainSpan.setAttribute("queuert.chain.id", result.chainId);
            }
            jobSpan.setAttribute("queuert.chain.id", result.chainId);
            jobSpan.setAttribute("queuert.job.id", result.jobId);
            jobSpan.setAttribute(ATTR_MESSAGING_MESSAGE_ID, result.jobId);
            jobSpan.setAttribute(ATTR_MESSAGING_MESSAGE_CONVERSATION_ID, result.chainId);
          } else if (result.status === "deduplicated") {
            // Deduplication: span status stays UNSET (not an error), add attribute
            if (chainSpan) {
              chainSpan.setAttribute("queuert.chain.id", result.chainId);
              chainSpan.setAttribute("queuert.chain.deduplicated", true);
            }
            jobSpan.setAttribute("queuert.chain.id", result.chainId);
            jobSpan.setAttribute("queuert.job.id", result.jobId);
            jobSpan.setAttribute("queuert.chain.deduplicated", true);
            jobSpan.setAttribute(ATTR_MESSAGING_MESSAGE_CONVERSATION_ID, result.chainId);
            // Link to existing chain's trace if available
            if (isValidTraceparent(result.existingChainTraceContext)) {
              jobSpan.addLink({
                context: deserializeSpanContext(result.existingChainTraceContext),
              });
            }
          } else {
            if (chainSpan) {
              endWithError(chainSpan, result.error);
            }
            endWithError(jobSpan, result.error);
          }
          chainSpan?.end();
          jobSpan.end();
        },
      };
    },

    startAttemptSpan(data) {
      if (!tracer) return undefined;

      // Validate trace context format (may be from a different adapter)
      // Both must be valid: a job always belongs to a chain
      if (!isValidTraceparent(data.traceContext) || !isValidTraceparent(data.chainTraceContext))
        return undefined;
      const traceContext = data.traceContext;
      const chainTraceContext = data.chainTraceContext;

      const creationCtx = deserializeSpanContext(traceContext);
      const isSettle = data.workerId === null;

      const attemptSpan = tracer.startSpan(
        `start job-attempt.${data.jobTypeName}`,
        {
          kind: isSettle ? SpanKind.CLIENT : SpanKind.CONSUMER,
          links: [{ context: creationCtx }],
          attributes: {
            ...messagingAttributes(isSettle ? "settle" : "process", data.jobTypeName),
            [ATTR_MESSAGING_MESSAGE_ID]: data.jobId,
            [ATTR_MESSAGING_MESSAGE_CONVERSATION_ID]: data.chainId,
            "queuert.chain.id": data.chainId,
            "queuert.chain.type": data.chainTypeName,
            "queuert.job.id": data.jobId,
            "queuert.job.type": data.jobTypeName,
            "queuert.job.attempt": data.attempt,
            ...(data.workerId !== null && {
              [ATTR_MESSAGING_CLIENT_ID]: data.workerId,
              "queuert.worker.id": data.workerId,
            }),
            ...(data.workerSlot !== null && { "queuert.worker.slot": data.workerSlot }),
          },
        },
        isSettle ? context.active() : trace.setSpanContext(context.active(), creationCtx),
      );

      const attemptCtx = trace.setSpan(context.active(), attemptSpan);

      return {
        end(result) {
          if (result.status === "failed") {
            endWithError(attemptSpan, result.error);
          } else {
            attemptSpan.setStatus({ code: SpanStatusCode.OK });

            if (result.continuedWith) {
              attemptSpan.setAttribute("queuert.continued_with.job_id", result.continuedWith.jobId);
              attemptSpan.setAttribute(
                "queuert.continued_with.job_type",
                result.continuedWith.jobTypeName,
              );
            }

            if (result.rescheduled?.reason !== undefined) {
              attemptSpan.setAttribute("queuert.reschedule.reason", result.rescheduled.reason);
            }

            if (result.chainCompleted) {
              createChainCompleteSpan(
                tracer,
                chainTraceContext,
                data.chainTypeName,
                data.chainId,
                attemptCtx,
              );
            }
          }

          attemptSpan.end();
        },
      };
    },

    startBlockerSpan(data) {
      if (!tracer) return undefined;

      const jobParentCtx = trace.setSpanContext(
        context.active(),
        deserializeSpanContext(data.jobTraceContext),
      );

      const blockerAttributes = {
        "queuert.chain.id": data.chainId,
        "queuert.chain.type": data.chainTypeName,
        "queuert.job.id": data.jobId,
        "queuert.job.type": data.jobTypeName,
        "queuert.blocker.chain.id": data.blockerChainId,
        "queuert.blocker.chain.type": data.blockerChainTypeName,
        "queuert.blocker.index": data.blockerIndex,
      };

      const awaitSpan = tracer.startSpan(
        `await chain.${data.blockerChainTypeName}`,
        {
          kind: SpanKind.INTERNAL,
          attributes: blockerAttributes,
        },
        jobParentCtx,
      );
      const awaitTraceparent = serializeSpanContext(awaitSpan.spanContext());

      return {
        traceContext: awaitTraceparent,
        end: (endData: { blockerChainTraceContext: string | null }) => {
          if (isValidTraceparent(endData.blockerChainTraceContext)) {
            awaitSpan.addLink({
              context: deserializeSpanContext(endData.blockerChainTraceContext),
            });
          }
          awaitSpan.end();
        },
      };
    },

    completeBlockerSpan(data) {
      if (!tracer) return;
      if (!isValidTraceparent(data.traceContext)) return;

      const awaitCtx = trace.setSpanContext(
        context.active(),
        deserializeSpanContext(data.traceContext),
      );

      const completeSpan = tracer.startSpan(
        `complete chain.${data.blockerChainTypeName}`,
        {
          kind: SpanKind.INTERNAL,
        },
        awaitCtx,
      );
      completeSpan.end();
    },
  };
};

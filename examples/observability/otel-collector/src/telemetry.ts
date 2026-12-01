import { context, type Tracer } from "@opentelemetry/api";
import { AsyncLocalStorageContextManager } from "@opentelemetry/context-async-hooks";
import { OTLPTraceExporter } from "@opentelemetry/exporter-trace-otlp-http";
import { resourceFromAttributes } from "@opentelemetry/resources";
import { BatchSpanProcessor, TracerProvider } from "@opentelemetry/sdk-trace";
import { ATTR_SERVICE_NAME } from "@opentelemetry/semantic-conventions";
import { createOtelObservabilityAdapter } from "@queuert/otel";
import type { ObservabilityAdapter } from "queuert";

context.setGlobalContextManager(new AsyncLocalStorageContextManager().enable());

export const createServiceTelemetry = (
  serviceName: string,
  otlpEndpoint: string,
): { tracer: Tracer; observabilityAdapter: ObservabilityAdapter } & AsyncDisposable => {
  const provider = new TracerProvider({
    resource: resourceFromAttributes({ [ATTR_SERVICE_NAME]: serviceName }),
    spanProcessors: [
      new BatchSpanProcessor({
        exporter: new OTLPTraceExporter({ url: `${otlpEndpoint}/v1/traces` }),
      }),
    ],
  });

  return {
    tracer: provider.getTracer(serviceName),
    observabilityAdapter: createOtelObservabilityAdapter({ tracer: provider.getTracer("queuert") }),
    [Symbol.asyncDispose]: async () => {
      await Promise.allSettled([provider.shutdown()]);
    },
  };
};

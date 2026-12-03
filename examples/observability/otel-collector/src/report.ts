import { setTimeout as sleep } from "node:timers/promises";

type Sample = { name: string; labels: Record<string, string>; value: number };

const parsePrometheus = (text: string): Sample[] =>
  text.split("\n").flatMap((line) => {
    const match = /^([a-zA-Z_:][\w:]*)(?:\{(.*)\})?\s+(\S+)$/.exec(line);
    if (!match) return [];
    const labels: Record<string, string> = {};
    for (const [, key, value] of (match[2] ?? "").matchAll(/(\w+)="((?:[^"\\]|\\.)*)"/g)) {
      labels[key] = value!;
    }
    return [{ name: match[1], labels, value: Number(match[3]) }];
  });

const seriesKey = (sample: Sample): string =>
  `${sample.name}${JSON.stringify(Object.entries(sample.labels).toSorted(([a], [b]) => a.localeCompare(b)))}`;

export const readMetrics = async (metricsUrl: string): Promise<Sample[]> =>
  parsePrometheus(await fetch(metricsUrl).then(async (response) => response.text()));

const sum = (samples: Sample[], predicate: (sample: Sample) => boolean): number =>
  samples.filter(predicate).reduce((total, sample) => total + sample.value, 0);

export const waitForRun = async (
  metricsUrl: string,
  before: Sample[],
  { settles, timeoutMs }: { settles: number; timeoutMs: number },
): Promise<Sample[]> => {
  const previous = new Map(before.map((sample) => [seriesKey(sample), sample.value]));
  const deadline = Date.now() + timeoutMs;
  let lastCalls = -1;
  let stablePolls = 0;
  while (Date.now() < deadline) {
    const delta = (await readMetrics(metricsUrl))
      .map((sample) => ({
        ...sample,
        value: sample.value - (previous.get(seriesKey(sample)) ?? 0),
      }))
      .filter((sample) => sample.value > 0);
    const calls = sum(delta, (sample) => sample.name === "traces_span_metrics_calls_total");
    const settleEdges = sum(
      delta,
      (sample) =>
        sample.name === "traces_service_graph_request_total" &&
        sample.labels.connection_type === "virtual_node",
    );
    stablePolls = calls > 0 && calls === lastCalls ? stablePolls + 1 : 0;
    lastCalls = calls;
    if (settleEdges >= settles && stablePolls >= 3) return delta;
    await sleep(500);
  }
  throw new Error(`The Collector derived no complete metrics for this run within ${timeoutMs}ms`);
};

export const printMessagingMetrics = (samples: Sample[]): void => {
  const rows = new Map<
    string,
    {
      service: string;
      operation: string;
      destination: string;
      errorType: string;
      calls: number;
      durationSumMs: number;
      durationCount: number;
    }
  >();
  for (const sample of samples) {
    const { labels } = sample;
    if (labels.messaging_system_name === undefined) continue;
    const key = [
      labels.service_name,
      labels.messaging_operation_type,
      labels.messaging_destination_name,
      labels.error_type ?? "",
    ].join("|");
    const row = rows.get(key) ?? {
      service: labels.service_name ?? "",
      operation: labels.messaging_operation_type ?? "",
      destination: labels.messaging_destination_name ?? "",
      errorType: labels.error_type ?? "",
      calls: 0,
      durationSumMs: 0,
      durationCount: 0,
    };
    if (sample.name.startsWith("traces_span_metrics_calls")) row.calls += sample.value;
    if (/^traces_span_metrics_duration_\w+_sum$/.test(sample.name)) {
      row.durationSumMs += sample.name.includes("_seconds_") ? sample.value * 1000 : sample.value;
    }
    if (/^traces_span_metrics_duration_\w+_count$/.test(sample.name)) {
      row.durationCount += sample.value;
    }
    rows.set(key, row);
  }

  console.log("Span metrics (spanmetrics connector, grouped by messaging.* dimensions)\n");
  console.table(
    [...rows.values()]
      .sort(
        (a, b) =>
          a.destination.localeCompare(b.destination) ||
          a.operation.localeCompare(b.operation) ||
          a.errorType.localeCompare(b.errorType),
      )
      .map((row) => ({
        service: row.service,
        "operation.type": row.operation,
        "destination.name": row.destination,
        "error.type": row.errorType || "-",
        calls: row.calls,
        "avg ms": row.durationCount > 0 ? Math.round(row.durationSumMs / row.durationCount) : "-",
      })),
  );

  console.log("\nService graph (servicegraph connector, PRODUCER → CONSUMER edges)\n");
  console.table(
    samples
      .filter((s) => s.name === "traces_service_graph_request_total")
      .map((s) => ({
        client: s.labels.client,
        server: s.labels.server,
        connection_type: s.labels.connection_type ?? "-",
        requests: s.value,
      })),
  );
};

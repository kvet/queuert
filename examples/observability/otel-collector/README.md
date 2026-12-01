# OpenTelemetry Collector example

Queuert traces from two services (`checkout-api` and `fulfillment-worker`) sent to an OpenTelemetry Collector whose config knows nothing about Queuert. It relies only on the messaging semantic conventions:

- a `filter` processor keeps spans that carry `messaging.system.name`
- the `spanmetrics` connector turns them into call counts and latency histograms grouped by `messaging.operation.type`, `messaging.destination.name` and `error.type`
- the `servicegraph` connector pairs `PRODUCER` and `CONSUMER` spans into service-to-service edges; settle spans (`CLIENT`, no server span to pair with) become an edge to a virtual node named after `messaging.system.name`, so refunds approved by the API show up as `checkout-api → queuert`

The example sends to the Collector that `pnpm ui` runs with Docker Compose, runs a small workload (orders with a continuation and a declined payment, emails, slow reports, refunds approved by the API), then reads the Collector's Prometheus endpoint and prints what this run added.

## Prerequisites

Docker with Compose.

## Running

```bash
pnpm install

# Terminal 1 — Collector with zPages, Prometheus and Grafana
pnpm --filter example-observability-otel-collector ui

# Terminal 2 — run the example
pnpm --filter example-observability-otel-collector start
```

Without terminal 1 the example still runs its workload, then prints a hint instead of metrics. With terminal 1 running, open:

- Grafana: http://localhost:3000/d/queuert-messaging — a provisioned dashboard (no login) with throughput and p95 latency per job type, failures by `error.type`, totals, and the service graph as a node graph
- Prometheus: http://localhost:9090 — try `sum by (messaging_destination_name, messaging_operation_type, error_type) (traces_span_metrics_calls_total)` or `traces_service_graph_request_total`
- zPages: http://localhost:55679/debug/pipelinez and http://localhost:55679/debug/tracez
- Raw metrics: http://localhost:8889/metrics

Totals in Grafana and Prometheus accumulate across runs while terminal 1 stays up; stop it with Ctrl-C and run `docker compose -f docker/compose.yaml down` to start fresh.

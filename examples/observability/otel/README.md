# OpenTelemetry observability example

`@queuert/otel` wiring for distributed tracing and metrics, viewed in otel-tui.

## Prerequisites

Install otel-tui:

```bash
brew install ymtdzzz/tap/otel-tui
# or: go install github.com/ymtdzzz/otel-tui@latest
```

## Running

```bash
pnpm install

# Terminal 1 — start otel-tui (OTLP receiver)
pnpm --filter example-observability-otel tui

# Terminal 2 — run the example
pnpm --filter example-observability-otel start
```

For console output instead of otel-tui:

```bash
pnpm --filter example-observability-otel start:console
```

## What to look for

Every job span and attempt span carries the OpenTelemetry messaging attributes next to the `queuert.*` ones. In otel-tui, open a trace and select a span:

- `create job.*` spans: `messaging.operation.type: send`, `messaging.destination.name` set to the job type, `messaging.message.id` set to the job ID
- `start job-attempt.*` spans run by the worker: `messaging.operation.type: process`, plus `messaging.client.id` (the worker ID) and a link back to the job span
- Scenario 6's attempt span: kind `CLIENT`, `messaging.operation.type: settle`, in its own trace with a link to the job span (it is a child of the caller's span, and the script calls it outside any span)
- Scenario 5's failed attempt: `error.type: Error`

To see what a Collector pipeline derives from these attributes, run `examples/observability/otel-collector`.

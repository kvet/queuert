# OpenTelemetry messaging semantic conventions

Add the `messaging.*` attributes from the [OpenTelemetry messaging semantic conventions](https://opentelemetry.io/docs/specs/semconv/messaging/messaging-spans/) to the job and attempt spans `@queuert/otel` already emits, next to the existing `queuert.*` attributes, so tools that understand messaging spans can query, aggregate and graph Queuert work the way they do Kafka or SQS work. No span name, metric or `queuert.*` attribute is renamed or removed.

## Problem

`@queuert/otel` already follows the shape of the messaging conventions: job creation is a `PRODUCER` span, an attempt is a `CONSUMER` span, the creation context travels through the database (`trace_context` on the job), and durations are reported in seconds. But every attribute is `queuert.*`, so nothing marks these spans as messaging spans.

A user who runs Queuert next to a broker gets two vocabularies. The same question, "throughput and latency per queue", needs one query for `messaging.destination.name` and another for `queuert.job.type`. Collector pipelines (the `spanmetrics` connector, `transform` rules, sampling policies) and backend views written for messaging spans skip Queuert unless the user remaps attributes by hand.

What a standard name buys in a given backend is not uniform. Datadog Data Streams Monitoring does not work with upstream OpenTelemetry SDKs at all, and no vendor has been confirmed to build a queue view from a custom `messaging.system.name` value. The motivation is therefore the shared vocabulary for queries and collector pipelines; vendor queue views are a possible bonus, not the reason. The prototype example (see [Examples](#examples)) checks what the Collector derives from the attributes.

## Constraints

- **The conventions are `Development`.** Both the spans and metrics pages are marked `Status: Development`, and names have changed before (`messaging.system` became `messaging.system.name`, `publish` became `send`). The `OTEL_SEMCONV_STABILITY_OPT_IN` transition targets instrumentations already emitting v1.24.0 or earlier; Queuert emits no `messaging.*` attributes today, so it is not bound by it, but the names we pick may change once the conventions are stable.
- **Renaming is breaking.** Users build dashboards and alerts on `queuert.*` metric names, span names and attributes. Changing them is a `major` release and buys nothing a collector rename could not.
- **Most of the model is not messaging.** Chains, continuations, blockers and deduplication have no counterpart in the conventions. They stay `queuert.*`.

## Solution

Add attributes and links on the spans that map onto messaging operations, change the kind of one span, and leave everything else as it is.

### Mapping

| Span                                    | Kind                    | `messaging.operation.type` / `.name` |
| --------------------------------------- | ----------------------- | ------------------------------------ |
| `create job.{type}`                     | PRODUCER                | `send`                               |
| `start job-attempt.{type}` (worker)     | CONSUMER                | `process`                            |
| `start job-attempt.{type}` (workerless) | CLIENT                  | `settle`                             |
| `create chain.{type}`                   | INTERNAL (was PRODUCER) | —                                    |
| `complete chain.{type}`                 | INTERNAL (was CONSUMER) | —                                    |
| `await chain.{type}` (blocker)          | INTERNAL (was PRODUCER) | —                                    |
| `complete chain.{type}` (blocker)       | INTERNAL (was CONSUMER) | —                                    |

`messaging.operation.name` is system-specific; it mirrors the operation type so the pair never reads as two different operations (`create` would collide with the spec's own `create` operation type).

**Job creation is `send`.** The spec reserves the `create` operation type for a per-message span next to a separate `send` span in batch APIs, and recommends one `send` span when a single message is sent. A job span covers one job and its context is the job's creation context, so it is a `send` span with kind `PRODUCER`, the kind it already has. `createChains` creates N jobs in one call and emits N `send` spans with no batch-level span; this is a documented simplification of the spec's batch model.

**Worker attempts are `process`.** The attempt handler is a push-style callback: the `process` operation, kind `CONSUMER`.

**Workerless outcomes are `settle`.** `client.applyJobOutcome` and `client.applyJobOutcomes` record a job's outcome without running a handler, which is what the spec's `settle` operation describes. The spec gives `settle` kind `CLIENT`, so this span changes from `CONSUMER` to `CLIENT`. The adapter already tells the two apart: `startAttemptSpan` receives `workerId: null` for workerless outcomes. The span keeps its name and `queuert.*` attributes; its parent changes (see [Context propagation](#context-propagation)). Keeping these zero-duration spans out of `process` also keeps them out of per-destination processing latency. The kind and parent changes are observable, so the changeset calls them out.

**Chain and blocker spans get no `messaging.*` attributes.** They describe chain lifecycle and dependencies, not sending or processing a message; tagging them would inflate message counts. They also change kind from `PRODUCER`/`CONSUMER` to `INTERNAL`. Tools that pair spans by kind alone counted chain lifecycle as messaging traffic: the Collector's `servicegraph` connector paired every `complete chain` span with its `create chain` span through the link between them, and every blocker's `complete chain` with its `await chain` parent. In the Collector example that doubled the producer → worker edge (48 edges for 24 jobs); with `INTERNAL` it matches the job count. The links and parents stay, so traces still connect creation to completion and blockers to the chains they wait on.

### Attributes

| Attribute                           | Value                               | Spans                         | Spec level                      |
| ----------------------------------- | ----------------------------------- | ----------------------------- | ------------------------------- |
| `messaging.system.name`             | `"queuert"`                         | send, process, settle         | Required (custom value allowed) |
| `messaging.operation.type`          | `"send"` / `"process"` / `"settle"` | send, process, settle         | Conditionally required          |
| `messaging.operation.name`          | same as the type                    | send, process, settle         | Required                        |
| `messaging.destination.name`        | job type name                       | send, process, settle         | Conditionally required          |
| `messaging.message.id`              | job ID                              | send, process, settle         | Recommended                     |
| `messaging.message.conversation_id` | chain ID                            | send, process, settle         | Recommended                     |
| `messaging.client.id`               | worker ID                           | process                       | Recommended                     |
| `error.type`                        | error name, or `_OTHER`             | any span that ends in `ERROR` | Conditionally required (stable) |

- **Destination is the job type.** Workers subscribe to job types, and job type names are statically defined, so cardinality is low. The spec asks a destination name to identify one queue within the broker; without `server.address`, two Queuert deployments with the same job type names are told apart by `service.name`. The chain type is not a destination; it stays in `queuert.chain.type`.
- **Conversation is the chain.** Every job of a chain, across continuations, shares the chain ID, which is what a conversation ID groups.
- **At span start** the sampling-relevant attributes (system, operation, destination) are all known. On the send span, `messaging.message.id` and `messaging.message.conversation_id` are set in `end()`, as `queuert.job.id` and `queuert.chain.id` are today.
- **`error.type`** is set only when the span status is `ERROR`: the error's `name` when it is an `Error` with a non-empty name, otherwise `_OTHER`. Most handler throws and rolled-back creates (which end with a synthetic `Error("savepoint rolled back")`) report `Error`. It is a general stable attribute, so it also goes on a failed `create chain` span, the only chain or blocker span that can end in `ERROR`. The tracing page lists the values Queuert reports.
- **Not set:** `messaging.batch.message_count` (spans are per job, see below), `server.address`/`server.port` (the state database is not a broker endpoint). `messaging.consumer.group.name` exists only on the metrics page; Queuert has no consumer groups either way.

### Deduplicated creates

The `send` attributes are set at span start, and deduplication is known only in `end()`. A deduplicated create keeps `messaging.operation.type: "send"` and `queuert.chain.deduplicated: true`, but gets no `messaging.message.id`, because no message was sent. Views that count sends filter on `queuert.chain.deduplicated`; the tracing page says so.

### Batch attempts

A batch attempt hands N jobs to one handler call and starts one attempt span per job, all covering the same call. The spec models this as one `process` span with `messaging.batch.message_count` and N links. Queuert keeps one span per job, because each job has its own trace, its own outcome and its own retry history. The cost is that summed processing time per destination counts the shared call N times. This is a documented deviation.

### Context propagation

- **Parent.** The process span stays a child of the job's `send` span. For single-message processing the spec allows the creation context as parent (`MAY`) and asks instrumentations to document the choice. Switching to a link would cut every chain trace into pieces.
- **Creation-context link.** The spec says a process span "SHOULD link to the message's creation context", even when that context is also its parent. Process spans gain a link to the job's send span context.
- **Settle spans follow the caller.** The spec's permission to parent on the creation context is "exclusively" for process spans; for settle it only says the span "MAY link to the creation context of the message". A settle span is a `CLIENT` call made by application code, so it becomes a child of the span active when the outcome's transaction commits (for example the HTTP request that approved a refund; the adapter starts the span from the commit hook, which runs in the caller's async context for every driver Queuert ships) and links to the job's send span. Without an active span it is a root span with that link. The workerless completion, and the `complete chain` span under it, therefore appear in the caller's trace and reach the chain's trace through links; today they sit under the job span.
- **Service graphs.** A settle span has no server span to pair with, so the Collector's `servicegraph` connector records an edge to a virtual node, named `unknown` by default. Adding `messaging.system.name` to `virtual_node_peer_attributes` names it `queuert` (checked against Collector contrib 0.166.0); the tracing page and the Collector example show this setting. A Kafka or SQS client's acknowledgement produces the same kind of edge.

### Span names

Span names stay `create job.{type}` and `start job-attempt.{type}`. The spec's `{messaging.operation.name} {destination}` is a `SHOULD`; following it would give `send {type}` and `process {type}` and drop the `job`/`job-attempt` prefix users read in waterfalls and filter on. We revisit this only once the conventions are stable and a major release is planned.

### Metrics

No metric changes. This deviates from one `MUST`: "This metric [`messaging.process.duration`] MUST be reported for operations with `messaging.operation.type` that matches `process`." The metric is itself "recommended", the page is `Development`, and it duplicates `queuert.job.attempt.duration`, as `messaging.client.sent.messages` and `messaging.client.consumed.messages` duplicate `queuert.job.created` and `queuert.job.attempt.started`. Emitting both doubles the series. Users who want them can derive them from the spans: the Collector's `spanmetrics` connector can add `messaging.*` dimensions when configured to. We revisit when the metrics page is stable.

### Keeping names in one place

All `messaging.*` keys and the `"queuert"` system value come from one internal constant map in the adapter, so a rename in the spec is a single edit. Once the conventions are stable and a key we emit has changed, we follow the spec's `messaging/dup` transition.

### Out of scope

- The adapter sets status `OK` on successful attempts, where the spec says to leave it unset, and sets no status description on errors. Both are observable changes unrelated to messaging; they get their own change if wanted.

## Examples

- **`examples/observability/otel`** — the trace-structure comments and console output name the messaging operation of each span per scenario (send/process pairs per job type in Scenario 2, `settle` in Scenario 6), and the README says where to find the attributes in otel-tui. No new dependencies.
- **`examples/observability/otel-collector`** (new) — a `ui` script runs, through Docker Compose, the OpenTelemetry Collector (contrib) with zPages, Prometheus and a provisioned Grafana dashboard, the way the `otel` example's `tui` script runs otel-tui. The Collector config (`docker/collector.yaml`) keeps spans with `messaging.system.name`, groups the `spanmetrics` connector by `messaging.destination.name`, `messaging.operation.type` and `error.type`, and sets the `servicegraph` connector's `virtual_node_peer_attributes: [messaging.system.name]`; it names no `queuert.*` attribute. `start` runs two services (an API that creates chains and settles refunds, a worker), then prints the per-job-type calls, latencies and service-graph edges this run added. Without the `ui` stack it still runs the workload and prints a hint, so `pnpm examples` exercises it without Docker.

## Docs

- Tracing page (`docs/src/content/docs/integrations/opentelemetry/tracing.tsx`): replace the "Span kinds use OpenTelemetry's PRODUCER/CONSUMER semantics" paragraph: job spans are `PRODUCER`, attempts `CONSUMER` or `CLIENT`, chain and blocker spans `INTERNAL`; list the `messaging.*` attributes and `error.type` under Span attributes and say which spans carry them (update the hard-coded "6 spans" / "14 attributes" hints); add a short section on the operation mapping, the creation-context parent and links, the batch and deduplication deviations, and the `error.type` values. The Workerless outcomes section and its trace waterfall (`docs/src/data/traces.ts`) show the span as `CLIENT` / `settle`, as a child of the caller's span linked to the job span, and the page names the `virtual_node_peer_attributes` setting for service graphs.
- Metrics page: one sentence saying metrics stay `queuert.*`, why, and how to derive messaging metrics with `spanmetrics`.
- `.claude/agents/publish-review/otel-conventions.md`: update its stale names (`messaging.system`, `messaging.publish.duration`, `<destination> <operation>` span names) so the publish review checks against this design.

## Tests

In `packages/otel/src/specs/otel.spec.ts`:

- Send span carries system, operation and destination at start, and message and conversation IDs after `end()`, for chain heads and continuations.
- A deduplicated send span has no `messaging.message.id`.
- Process span carries the `process` set, `messaging.client.id`, and a link to the send span context, for single and batch attempts.
- Settle spans (`client.applyJobOutcome`, `client.applyJobOutcomes`) have kind `CLIENT`, the `settle` set and a creation-context link; they are children of the caller's active span, or root spans when there is none.
- `error.type` is the error name on failed creates (including rolled-back ones), failed attempts, a lost attempt whose handler then fails (`JobAlreadyCompletedError`) and a failed `create chain` span; `_OTHER` for non-`Error` throws; absent on success and deduplication.
- Chain and blocker spans have kind `INTERNAL` and carry no `messaging.*` attribute; chain completion still links to chain creation, and blocker completion is still a child of `await chain`.

## Changeset

`@queuert/otel` `major`: job and attempt spans gain OpenTelemetry messaging attributes and creation-context links, failed spans gain `error.type`, the span of a workerless outcome changes kind from `CONSUMER` to `CLIENT` and its parent from the job span to the span active at commit, and chain and blocker spans change kind to `INTERNAL`. Span kinds and parents are observable trace shape, which the 0.19 release also treated as a major change; span names, metrics and `queuert.*` attributes are unchanged.

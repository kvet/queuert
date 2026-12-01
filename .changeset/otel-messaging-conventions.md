---
"@queuert/otel": major
---

Spans follow the OpenTelemetry messaging semantic conventions: job and attempt spans carry `messaging.*` attributes next to the `queuert.*` ones, so Collector pipelines and backends that understand messaging spans group Queuert work by job type the way they group Kafka or SQS work. Span kinds and the parent of workerless attempt spans change, which breaks dashboards, alerts or sampling rules that filter on span kind or on those spans' parent; span names, metrics and `queuert.*` attributes are unchanged.

- Job spans (`create job.{type}`) set `messaging.system.name: "queuert"`, `messaging.operation.type: "send"`, `messaging.destination.name` (the job type), `messaging.message.id` (the job ID, omitted on deduplicated creates) and `messaging.message.conversation_id` (the chain ID).
- Worker attempt spans set the same attributes with `messaging.operation.type: "process"`, plus `messaging.client.id` (the worker ID), and link to the job span.
- Attempt spans of outcomes applied through `client.applyJobOutcome` or `client.applyJobOutcomes` use `messaging.operation.type: "settle"`, change kind from `CONSUMER` to `CLIENT`, and become children of the span active when the transaction commits (for example the HTTP request) instead of the job span, which they link to.
- Chain and blocker spans (`create chain`, `complete chain`, `await chain`) change kind from `PRODUCER`/`CONSUMER` to `INTERNAL`, so service graphs count jobs only, not chain lifecycle; their links and parents are unchanged.
- Spans that end in error set `error.type` to the error's name, or `_OTHER` for a thrown non-`Error` value.

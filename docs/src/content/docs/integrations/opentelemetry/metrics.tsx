import { type FieldItem, FieldList } from "../../../../components/FieldList.tsx";
import { TraceWaterfall } from "../../../../components/integrations/observability/TraceWaterfall.tsx";
import { Code } from "../../../../components/mdx/Code.tsx";
import { Details } from "../../../../components/mdx/Details.tsx";
import { onboardingDurations } from "../../../../data/traces.ts";
import { siteHref } from "../../../../docs/href.ts";

export const meta = {
  title: "OpenTelemetry metrics",
  description: "OpenTelemetry counters, histograms, and gauges.",
};

const counter = { label: "counter", mono: true } as const;
const histogram = { label: "histogram", tone: "accent", mono: true } as const;
const upDown = { label: "up-down counter", tone: "strong", mono: true } as const;
const seconds = { label: "unit s", mono: true } as const;
const jobs = { label: "unit {job}", mono: true } as const;

const jobAttributes = ["queuert.job.type", "queuert.chain.type"];

const attributes = (): FieldItem[] => [
  {
    name: "queuert.job.type",
    chips: ["string"],
    description: "Job type name.",
  },
  {
    name: "queuert.chain.type",
    chips: ["string"],
    description: "Chain type name.",
  },
  {
    name: "queuert.job.continued",
    chips: ["boolean"],
    description: (
      <>
        <code>true</code> if the completion produced a continuation, <code>false</code> otherwise.
      </>
    ),
  },
  {
    name: "queuert.adapter.operation",
    chips: ["string"],
    description: "Adapter operation that produced an error.",
  },
];

const workerCounters = (): FieldItem[] => [
  {
    name: "queuert.worker.started",
    chips: [counter],
    description: "Worker registered and started processing.",
  },
  {
    name: "queuert.worker.error",
    chips: [counter],
    description: "Worker encountered an error.",
  },
  {
    name: "queuert.worker.lease_lost",
    chips: [counter],
    description: "Worker lost its lease and restarts.",
  },
  {
    name: "queuert.worker.stopped",
    chips: [counter],
    description: "Worker fully stopped.",
  },
];

const jobCounters = (): FieldItem[] => [
  {
    name: "queuert.job.created",
    chips: [counter],
    description: "Job created.",
    extra: jobAttributes,
  },
  {
    name: "queuert.job.completed",
    chips: [counter],
    description: (
      <>
        Job completed by a worker or by the client. Use <code>queuert.job.attempt.completed</code>{" "}
        to count only worker-processed completions.
      </>
    ),
    extra: [...jobAttributes, "queuert.job.continued"],
  },
  {
    name: "queuert.job.blocked",
    chips: [counter],
    description:
      "Job that became blocked: created or continued while due, or claimed by a worker, with a blocker chain that has not completed.",
    extra: jobAttributes,
  },
  {
    name: "queuert.job.unblocked",
    chips: [counter],
    description: "Blocked job that became pending again once its last blocker chain completed.",
    extra: jobAttributes,
  },
  {
    name: "queuert.job.rescheduled",
    chips: [counter],
    description: (
      <>
        Job rescheduled: a client reschedule of a pending or blocked job, an attempt handler's{" "}
        <code>{"applyJobOutcome({ reschedule })"}</code>, retry after a failed attempt, or reclaim
        from a worker that lost its lease, stopped or no longer runs it. A client reschedule of a
        running job is counted when its attempt applies it.
      </>
    ),
    extra: jobAttributes,
  },
];

const attemptCounters = (): FieldItem[] => [
  {
    name: "queuert.job.attempt.started",
    chips: [counter],
    description: "Worker began processing an attempt.",
    extra: jobAttributes,
  },
  {
    name: "queuert.job.attempt.completed",
    chips: [counter],
    description: (
      <>
        Attempt completed successfully (including <code>{"applyJobOutcome({ reschedule })"}</code>).
      </>
    ),
    extra: jobAttributes,
  },
  {
    name: "queuert.job.attempt.failed",
    chips: [counter],
    description: "Attempt failed (may retry).",
    extra: jobAttributes,
  },
  {
    name: "queuert.job.attempt.lost",
    chips: [counter],
    description:
      "Attempt lost ownership before committing: taken by another worker, completed elsewhere, or deleted.",
    extra: jobAttributes,
  },
  {
    name: "queuert.job.attempt.reclaimed",
    chips: [counter],
    description:
      "Attempt rescheduled for retry from a worker that lost its lease, stopped or no longer runs it.",
    extra: jobAttributes,
  },
];

const chainCounters = (): FieldItem[] => [
  {
    name: "queuert.chain.created",
    chips: [counter],
    description: "Chain created.",
    extra: ["queuert.chain.type"],
  },
  {
    name: "queuert.chain.completed",
    chips: [counter],
    description: "Chain completed.",
    extra: ["queuert.chain.type"],
  },
  {
    name: "queuert.chain.deleted",
    chips: [counter],
    description: "Chain deleted.",
    extra: ["queuert.chain.type"],
  },
];

const adapterCounters = (): FieldItem[] => [
  {
    name: "queuert.state_adapter.error",
    chips: [counter],
    description: "State adapter operation failed.",
    extra: ["queuert.adapter.operation"],
  },
  {
    name: "queuert.notify_adapter.error",
    chips: [counter],
    description: "Notify adapter operation failed.",
    extra: ["queuert.adapter.operation"],
  },
];

const histograms: FieldItem[] = [
  {
    name: "queuert.chain.duration",
    chips: [histogram, seconds],
    description: "Duration from chain creation to completion.",
    extra: ["queuert.chain.type"],
  },
  {
    name: "queuert.job.duration",
    chips: [histogram, seconds],
    description: "Duration from job creation to completion.",
    extra: jobAttributes,
  },
  {
    name: "queuert.job.attempt.duration",
    chips: [histogram, seconds],
    description: "Duration of a single attempt.",
    extra: jobAttributes,
  },
];

const batchSizes: FieldItem[] = [
  {
    name: "queuert.job.attempt.batch_size",
    chips: [histogram, jobs],
    description:
      "Jobs one attempt handler call received: up to the processor's batchLimit, and 1 without one.",
    extra: ["queuert.job.type"],
  },
];

const upDownCounters: FieldItem[] = [
  {
    name: "queuert.job_type.idle",
    chips: [upDown],
    description: "Workers currently idle for this job type.",
    extra: ["queuert.job.type"],
  },
  {
    name: "queuert.job_type.processing",
    chips: [upDown],
    description: "Jobs of this type currently being processed.",
    extra: ["queuert.job.type"],
  },
];

const Page = () => (
  <>
    <p>
      Queuert emits OpenTelemetry metrics through the{" "}
      <a href={siteHref("/integrations/opentelemetry/")}>
        <code>@queuert/otel</code>
      </a>{" "}
      adapter. All metrics follow the naming pattern:
    </p>
    <Code lang="text">{`queuert.{component}.{operation}[.{suboperation}]`}</Code>
    <p>
      The <code>ObservabilityAdapter</code> interface accepts milliseconds; the{" "}
      <code>@queuert/otel</code> adapter converts duration values to seconds per{" "}
      <a href="https://opentelemetry.io/docs/specs/semconv/messaging/messaging-metrics/">
        OTEL Messaging Semantic Conventions
      </a>
      . The metrics keep their <code>queuert.*</code> names: the conventions' messaging metrics are
      in <code>Development</code> status and would duplicate these series. The{" "}
      <a href={siteHref("/integrations/opentelemetry/tracing/#messaging-conventions")}>
        job and attempt spans
      </a>{" "}
      carry the messaging attributes, so the Collector's <code>spanmetrics</code> connector can
      derive per-destination messaging metrics from them, as the{" "}
      <code>observability/otel-collector</code> example does.
    </p>

    <h2>Counters</h2>
    <p>The row under each metric lists its attributes; worker counters have none.</p>
    <h3>Worker lifecycle</h3>
    <Details summary="Worker counters" hint="4 metrics">
      <FieldList items={workerCounters()} idPrefix="metric" />
    </Details>
    <h3>Job lifecycle</h3>
    <Details summary="Job counters" hint="5 metrics">
      <FieldList items={jobCounters()} idPrefix="metric" />
    </Details>
    <h3>Attempt lifecycle</h3>
    <Details summary="Attempt counters" hint="5 metrics">
      <FieldList items={attemptCounters()} idPrefix="metric" />
    </Details>
    <h3>Chain lifecycle</h3>
    <Details summary="Chain counters" hint="3 metrics">
      <FieldList items={chainCounters()} idPrefix="metric" />
    </Details>
    <h3>Adapter errors</h3>
    <Details summary="Adapter error counters" hint="2 metrics">
      <FieldList items={adapterCounters()} idPrefix="metric" />
    </Details>

    <h2>Histograms</h2>
    <p>Histograms track duration distributions at three levels. Unit is seconds.</p>
    <Details summary="Duration histograms" hint="3 metrics">
      <FieldList items={histograms} idPrefix="metric" />
    </Details>
    <p>
      These form a hierarchy — chain duration encompasses job durations (plus wait time between
      continuations), and job duration encompasses attempt durations (plus wait time between
      retries):
    </p>
    <TraceWaterfall
      title="durations"
      label="queuert.chain.duration covers the head job's and the continuation's queuert.job.duration; the head job's duration covers a failed attempt, the wait before the retry and the second attempt"
      spans={onboardingDurations}
    />
    <p>
      One more histogram records how full batches run, so a processor's <code>batchLimit</code> can
      be tuned against the batch sizes it actually gets.
    </p>
    <FieldList title="Batch sizes" items={batchSizes} idPrefix="metric" />

    <h2>Gauges</h2>
    <p>
      Two up-down counters track real-time worker state. They are incremented/decremented via delta
      values.
    </p>
    <FieldList title="Gauges" items={upDownCounters} idPrefix="metric" />

    <h2>Metric attributes</h2>
    <Details summary="Metric attributes" hint="4 attributes">
      <FieldList items={attributes()} idPrefix="attribute" />
    </Details>
  </>
);

export default Page;

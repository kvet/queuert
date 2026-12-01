import type { JSX } from "@solidjs/web";

import { type FieldItem, FieldList } from "../../../../components/FieldList.tsx";
import { TraceWaterfall } from "../../../../components/integrations/observability/TraceWaterfall.tsx";
import { Details } from "../../../../components/mdx/Details.tsx";
import { Steps } from "../../../../components/mdx/Steps.tsx";
import {
  approveRefundTrace,
  dailyDigestTrace,
  invoiceTrace,
  shipOrderTrace,
} from "../../../../data/traces.ts";
import { siteHref } from "../../../../docs/href.ts";

export const meta = {
  title: "OpenTelemetry tracing",
  description: "OpenTelemetry span hierarchy, span kinds, messaging conventions and attributes.",
};

const producer = { label: "PRODUCER", mono: true } as const;
const consumer = { label: "CONSUMER", tone: "accent", mono: true } as const;
const client = { label: "CLIENT", tone: "accent", mono: true } as const;
const internal = { label: "INTERNAL", mono: true } as const;

const chainIds = ["queuert.chain.id", "queuert.chain.type"];
const jobIds = ["queuert.job.id", "queuert.job.type"];
const continuedWith = ["queuert.continued_with.job_id", "queuert.continued_with.job_type"];
const messaging = [
  "messaging.system.name",
  "messaging.operation.type",
  "messaging.operation.name",
  "messaging.destination.name",
  "messaging.message.id",
  "messaging.message.conversation_id",
];

const span = (options: {
  name: string;
  id: string;
  kinds: (typeof producer | typeof consumer | typeof client | typeof internal)[];
  created: JSX.Element;
  ended: string;
  duration: string;
  attributes: string[];
  note?: string;
}): FieldItem => ({
  name: options.name,
  id: `span-${options.id}`,
  chips: options.kinds,
  description: (
    <>
      Created: {options.created}. Ended: {options.ended}. Duration: {options.duration}.
      {options.note === undefined ? null : ` ${options.note}`}
    </>
  ),
  extra: options.attributes.length === 0 ? undefined : options.attributes,
});

const spans = (): FieldItem[] => [
  span({
    name: "create chain.{type}",
    id: "create-chain",
    kinds: [internal],
    created: <code>createChain()</code>,
    ended: "on commit",
    duration: "until the transaction commits",
    attributes: [...chainIds, "queuert.chain.deduplicated", "error.type"],
  }),
  span({
    name: "create job.{type}",
    id: "create-job",
    kinds: [producer],
    created: (
      <>
        <code>createChain()</code>, <code>{"applyJobOutcome({ continueWith: ... })"}</code>
      </>
    ),
    ended: "on commit",
    duration: "until the transaction commits",
    attributes: [...messaging, ...chainIds, ...jobIds, "queuert.chain.deduplicated", "error.type"],
    note: "The messaging send span of the job.",
  }),
  span({
    name: "await chain.{type}",
    id: "await-chain",
    kinds: [internal],
    created: (
      <>
        <code>createChain()</code> with blockers
      </>
    ),
    ended: "on commit",
    duration: "until the transaction commits",
    attributes: [
      ...chainIds,
      ...jobIds,
      "queuert.blocker.chain.id",
      "queuert.blocker.chain.type",
      "queuert.blocker.index",
    ],
  }),
  span({
    name: "complete chain.{type}",
    id: "complete-blocker-chain",
    kinds: [internal],
    created: <>blocker chain completes</>,
    ended: "immediately",
    duration: "~0ms",
    attributes: [],
    note: "No attributes.",
  }),
  span({
    name: "start job-attempt.{type}",
    id: "start-job-attempt",
    kinds: [consumer, client],
    created: <>worker claims job, or the client applies an outcome</>,
    ended: "attempt completes/fails",
    duration: "processing time, ~0ms for the client",
    note: "CONSUMER and the messaging process span for a worker attempt; CLIENT and the messaging settle span for an outcome the client applies.",
    attributes: [
      ...messaging,
      "messaging.client.id",
      "error.type",
      ...chainIds,
      ...jobIds,
      "queuert.job.attempt",
      "queuert.worker.id",
      "queuert.worker.slot",
      ...continuedWith,
      "queuert.reschedule.reason",
    ],
  }),
  span({
    name: "complete chain.{type}",
    id: "complete-chain",
    kinds: [internal],
    created: <>final job completes</>,
    ended: "immediately",
    duration: "~0ms",
    attributes: chainIds,
  }),
];

const attributes = (): FieldItem[] => [
  {
    name: "messaging.system.name",
    chips: ["string"],
    description: (
      <>
        <code>queuert</code> on job and attempt spans.
      </>
    ),
  },
  {
    name: "messaging.operation.type",
    chips: ["string"],
    description: (
      <>
        <code>send</code> on job spans, <code>process</code> on worker attempt spans,{" "}
        <code>settle</code> on attempt spans of outcomes the client applies.
      </>
    ),
  },
  {
    name: "messaging.operation.name",
    chips: ["string"],
    description: (
      <>
        Same value as <code>messaging.operation.type</code>.
      </>
    ),
  },
  {
    name: "messaging.destination.name",
    chips: ["string"],
    description: "Job type name.",
  },
  {
    name: "messaging.message.id",
    chips: ["string"],
    description: "Job ID; absent on the job span of a deduplicated create.",
  },
  {
    name: "messaging.message.conversation_id",
    chips: ["string"],
    description: "Chain ID, shared by every job of the chain.",
  },
  {
    name: "messaging.client.id",
    chips: ["string"],
    description: "Worker ID on worker attempt spans; absent when the client applies the outcome.",
  },
  {
    name: "error.type",
    chips: ["string"],
    description: (
      <>
        The error's <code>name</code> when a span ends with an error (<code>Error</code> for a
        rolled-back create and for most thrown errors, a custom class's name such as{" "}
        <code>TypeError</code> or <code>JobAlreadyCompletedError</code>), or <code>_OTHER</code>{" "}
        when a non-<code>Error</code> value is thrown; absent when the span succeeds.
      </>
    ),
  },
  { name: "queuert.chain.id", chips: ["string"], description: "Chain ID." },
  { name: "queuert.chain.type", chips: ["string"], description: "Chain type name." },
  {
    name: "queuert.chain.deduplicated",
    chips: ["boolean"],
    description: (
      <>
        <code>true</code> when chain was deduplicated; absent otherwise.
      </>
    ),
  },
  { name: "queuert.job.id", chips: ["string"], description: "Job ID." },
  { name: "queuert.job.type", chips: ["string"], description: "Job type name." },
  {
    name: "queuert.job.attempt",
    chips: ["number"],
    description:
      "Attempt number; for an outcome the client applies, the job's last attempt number, 0 if no worker ran it.",
  },
  {
    name: "queuert.worker.id",
    chips: ["string"],
    description: "Worker ID processing the attempt; absent when the client applies the outcome.",
  },
  {
    name: "queuert.worker.slot",
    chips: ["number"],
    description:
      "Worker runner slot processing the attempt, from 0 to concurrency - 1; absent when the client applies the outcome.",
  },
  {
    name: "queuert.continued_with.job_id",
    chips: ["string"],
    description: "ID of the continuation job; present when the job continued.",
  },
  {
    name: "queuert.continued_with.job_type",
    chips: ["string"],
    description: "Type name of the continuation job; present when the job continued.",
  },
  {
    name: "queuert.reschedule.reason",
    chips: ["string"],
    description: (
      <>
        Reason given with a <code>reschedule</code> outcome to an attempt handler's{" "}
        <code>applyJobOutcome</code> or <code>applyJobOutcomes</code>, or to{" "}
        <code>client.applyJobOutcome</code> or <code>client.applyJobOutcomes</code>; present when
        the job was rescheduled with one.
      </>
    ),
  },
  { name: "queuert.blocker.chain.id", chips: ["string"], description: "Blocker chain ID." },
  {
    name: "queuert.blocker.chain.type",
    chips: ["string"],
    description: "Blocker chain type name.",
  },
  {
    name: "queuert.blocker.index",
    chips: ["number"],
    description: "Index of the blocker in the blockers array.",
  },
];

const Page = () => (
  <>
    <p>
      Tracing through the{" "}
      <a href={siteHref("/integrations/opentelemetry/")}>
        <code>@queuert/otel</code>
      </a>{" "}
      adapter provides end-to-end visibility into chain execution, including job dependencies, retry
      attempts, and blocker relationships.
    </p>

    <h2>Span hierarchy</h2>
    <p>
      Queuert uses a four-level span hierarchy. Job spans are PRODUCER spans and attempt spans are
      CONSUMER spans (CLIENT when the client applies the outcome), following the{" "}
      <a href="#messaging-conventions">messaging conventions</a>. Chain and blocker spans describe
      chain lifecycle and dependencies, not messages, so they are INTERNAL.
    </p>
    <TraceWaterfall
      title="trace"
      subtitle="chain render-invoice-pdf"
      label="A render-invoice-pdf chain: the first attempt fails, the retry continues to sync-to-crm, whose attempt completes the chain"
      spans={invoiceTrace}
    />
    <p>
      The row under each span lists its attributes, defined under{" "}
      <a href="#span-attributes">Span attributes</a>.
    </p>
    <Details summary="Spans" hint="6 spans">
      <FieldList items={spans()} />
    </Details>

    <h2 id="messaging-conventions">Messaging conventions</h2>
    <p>
      Job and attempt spans carry the attributes of the{" "}
      <a href="https://opentelemetry.io/docs/specs/semconv/messaging/messaging-spans/">
        OpenTelemetry messaging semantic conventions
      </a>{" "}
      next to the <code>queuert.*</code> ones, with <code>messaging.system.name</code> set to{" "}
      <code>queuert</code> and the job type as <code>messaging.destination.name</code>, so tools
      that understand messaging spans query and aggregate Queuert work the way they do a broker's.
      The conventions are in <code>Development</code> status, so their names may still change.
    </p>
    <ul>
      <li>
        <strong>send</strong> — the <code>create job</code> span, PRODUCER. Its context is the job's
        creation context.
      </li>
      <li>
        <strong>process</strong> — a worker's <code>start job-attempt</code> span, CONSUMER. It is a
        child of the job span, which keeps a chain's jobs in one trace, and also links to it.
      </li>
      <li>
        <strong>settle</strong> — the <code>start job-attempt</code> span of an outcome applied
        through <code>client.applyJobOutcome</code> or <code>client.applyJobOutcomes</code>, CLIENT.
        It is a child of the span active when the outcome's transaction commits, such as the HTTP
        request that applied it, or a root span when none is active, and it links to the job span.
      </li>
    </ul>
    <p>Where Queuert's model departs from the conventions:</p>
    <ul>
      <li>
        A batch attempt emits one <code>process</code> span per job, each covering the same handler
        call, and sets no <code>messaging.batch.message_count</code>: each job keeps its own trace,
        outcome and retries. Summed processing time per destination counts the shared call once per
        job.
      </li>
      <li>
        The job span of a deduplicated create keeps <code>messaging.operation.type: send</code> but
        has no <code>messaging.message.id</code>, since nothing was sent; filter on{" "}
        <code>queuert.chain.deduplicated</code> to count sends.
      </li>
      <li>
        Span names stay <code>create job.{"{type}"}</code> and{" "}
        <code>start job-attempt.{"{type}"}</code> rather than the conventions'{" "}
        <code>{"{operation} {destination}"}</code>.
      </li>
      <li>
        Metrics stay <code>queuert.*</code>; see{" "}
        <a href={siteHref("/integrations/opentelemetry/metrics/")}>OpenTelemetry metrics</a>.
      </li>
    </ul>
    <p>
      A settle span has no server span to pair with, so the Collector's <code>servicegraph</code>{" "}
      connector draws it as an edge to a virtual node, named <code>unknown</code> unless{" "}
      <code>messaging.system.name</code> is listed in its <code>virtual_node_peer_attributes</code>,
      which names it <code>queuert</code>. The <code>observability/otel-collector</code> example
      shows that pipeline.
    </p>

    <h2>Blocker relationships</h2>
    <p>
      When a job has blockers (dependencies on other chains), each blocker gets a pair of INTERNAL
      spans under the blocked job's span. <code>await chain.{"{type}"}</code> is created at{" "}
      <code>createChain</code> time with a link to the blocker chain.{" "}
      <code>complete chain.{"{type}"}</code> is created as its child when the blocker chain
      completes, so the time between them represents the blocking duration.
    </p>
    <TraceWaterfall
      title="trace"
      subtitle="POST /orders"
      label="ship-order awaits capture-payment: the await chain span is created with ship-order and its complete chain child appears when capture-payment completes, after which ship-order's attempt starts"
      spans={shipOrderTrace}
    />
    <Steps>
      <ol>
        <li>
          <strong>
            <code>await chain</code> created
          </strong>{" "}
          in <code>createChain</code> and ended when the transaction commits, when the job has
          blockers — one span per blocker, as a child of the job span, with a link to the blocker
          chain's trace context.
        </li>
        <li>
          <strong>Persisted</strong> — the <code>await chain</code> span context is stored in the{" "}
          <code>job_blocker</code> table (<code>trace_context</code> column) so its{" "}
          <code>complete chain</code> child can be created by another process.
        </li>
        <li>
          <strong>
            <code>complete chain</code> created
          </strong>{" "}
          when the blocker chain has completed — the <code>await chain</code> span context is read
          from <code>job_blocker</code> and the span is created as its child. If the blocker chain
          is already completed at creation time, <code>createChain</code> creates it right away.
        </li>
      </ol>
    </Steps>

    <h2>Workerless outcomes</h2>
    <p>
      When{" "}
      <a href={siteHref("/guides/workerless-outcomes/")}>
        <code>client.applyJobOutcome</code>
      </a>{" "}
      or <code>client.applyJobOutcomes</code> completes a job, a CLIENT job-attempt span, the
      messaging settle span, marks the completion without <code>queuert.worker.id</code>. It is a
      child of the span active when the transaction commits, such as the request that applied the
      outcome, links to the job span, and, if the chain is fully completed, has the{" "}
      <code>complete chain</code> span as its child:
    </p>
    <TraceWaterfall
      title="trace"
      subtitle="two requests"
      label="POST /refunds creates approve-refund; three minutes later POST /refunds/r-1/approve completes it through client.applyJobOutcome: a CLIENT job-attempt span linked to the job span, with its complete chain child"
      spans={approveRefundTrace}
    />
    <p>
      The job-attempt span ends right away. Without an active span it starts a trace of its own,
      joined to the chain by its link. When the client continues the chain with{" "}
      <code>continueWith</code>, the <code>complete chain</code> span is omitted. A{" "}
      <code>reschedule</code> outcome ends the job-attempt span with{" "}
      <code>queuert.reschedule.reason</code> when a <code>reason</code> is given, like an attempt
      handler's <code>applyJobOutcome({"{ reschedule }"})</code>.
    </p>

    <h2>Chain completion link</h2>
    <p>
      The final <code>complete chain.{"{type}"}</code> span includes a link to the chain's{" "}
      <code>create chain</code> span context (<code>chainTraceContext</code>), connecting the
      chain's creation and completion across processes and time.
    </p>

    <h2>Deduplication</h2>
    <p>
      When <code>createChain</code> is called with deduplication options and a matching chain
      already exists, no new chain is created. Deduplication is not an error — per{" "}
      <a href="https://opentelemetry.io/docs/specs/otel/trace/api/#set-status">
        OpenTelemetry status conventions
      </a>
      , the span status remains <code>UNSET</code>. When deduplication occurs, the spans:
    </p>
    <ul>
      <li>
        get the attribute <code>queuert.chain.deduplicated: true</code>;
      </li>
      <li>reference the existing chain's IDs;</li>
      <li>
        leave <code>messaging.message.id</code> off the <code>create job</code> span;
      </li>
      <li>
        link the <code>create job</code> span to the existing chain's trace context, if available.
      </li>
    </ul>
    <TraceWaterfall
      title="trace"
      subtitle="two calls with the same deduplication key"
      label="The first POST /digests creates the daily-digest chain; the second returns it, with spans marked deduplicated and a link to the first chain"
      spans={dailyDigestTrace}
    />

    <h2>Span attributes</h2>
    <Details summary="Span attributes" hint="22 attributes">
      <FieldList items={attributes()} idPrefix="attribute" />
    </Details>
  </>
);

export default Page;

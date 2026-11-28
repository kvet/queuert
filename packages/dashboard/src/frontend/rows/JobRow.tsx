import { WarningIcon, Row, StatusPill } from "@queuert/ui/components";
import { shortId } from "@queuert/ui/lib";
import { Show } from "solid-js";

import type { UnknownJob } from "../../shared/types.ts";
import { appHref } from "../base.ts";
import { IdChip } from "../ui/IdChip.tsx";
import { Time } from "../ui/Time.tsx";
import { DataLine } from "./ChainRow.tsx";

export type JobSortKey = "createdAt" | "scheduledAt" | "attemptAt" | "completedAt";

const sortTime = (job: UnknownJob, key: JobSortKey): Date | null => {
  if (key === "scheduledAt") return job.scheduledAt;
  if (key === "attemptAt" && job.status === "running") return job.attemptAt;
  if (key === "completedAt" && job.status === "completed") return job.completedAt;
  return job.createdAt;
};

export const JobRow = (props: {
  job: UnknownJob;
  sortKey: JobSortKey;
  showType?: boolean;
  showWorker?: boolean;
}) => {
  const time = () => sortTime(props.job, props.sortKey);
  const runningWorkerId = () =>
    props.showWorker !== false && props.job.status === "running" ? props.job.attemptBy : undefined;
  const output = () =>
    props.job.status === "completed" && props.job.continuedToId === null
      ? props.job.output
      : undefined;
  const failing = () => props.job.lastAttemptError ?? undefined;

  return (
    <Row href={appHref(`/jobs/${props.job.id}`)} label={`Open job ${props.job.id}`}>
      <div class="flex min-w-0 items-center gap-2">
        <StatusPill status={props.job.status} />
        <Show when={props.showType}>
          <span class="font-mono truncate font-medium" title={props.job.typeName}>
            {props.job.typeName}
          </span>
        </Show>
        <IdChip id={props.job.id} />
        <a
          href={appHref(`/chains/${props.job.chainId}`)}
          class="relative z-10 min-w-0 truncate text-xs text-accent-fg hover:underline"
          title={`${props.job.chainTypeName} · ${props.job.chainId}`}
        >
          #{props.job.chainIndex + 1} of {props.job.chainTypeName} · {shortId(props.job.chainId)}
        </a>
        <Show when={runningWorkerId()}>
          {(workerId) => (
            <a
              href={appHref(`/workers/${encodeURIComponent(workerId())}`)}
              class="relative z-10 min-w-0 truncate text-xs text-accent-fg hover:underline"
              title={`Worker ${workerId()}`}
            >
              worker {shortId(workerId())}
            </a>
          )}
        </Show>
        <Show when={failing()}>
          {(error) => (
            <span
              class="inline-flex shrink-0 items-center"
              role="img"
              aria-label="Last attempt failed"
              title={error()}
            >
              <WarningIcon size={13} class="text-error-dot" />
            </span>
          )}
        </Show>
        <Show when={props.job.failing}>
          <span
            class="shrink-0 text-xs text-error-fg"
            title={`${props.job.consecutiveFailures} attempts in a row failed`}
          >
            failing
          </span>
        </Show>
      </div>
      <span class="text-xs text-fg-muted">
        <Show when={time()} fallback="—">
          {(date) => <Time date={date()} />}
        </Show>
      </span>
      <DataLine input={props.job.input} output={output()} />
    </Row>
  );
};

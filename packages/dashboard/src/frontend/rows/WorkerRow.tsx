import { Row, WarningIcon } from "@queuert/ui/components";
import { Show } from "solid-js";

import type { WorkerWithRunningJobs } from "../../shared/types.ts";
import { appHref } from "../base.ts";
import { summarizeTypeNames } from "../domain/typeNames.ts";
import { IdChip } from "../ui/IdChip.tsx";
import { Time } from "../ui/Time.tsx";

const LISTED_TYPE_LIMIT = 3;

export const WorkerRow = (props: { worker: WorkerWithRunningJobs }) => {
  const typeNames = () => summarizeTypeNames(props.worker.typeNames, { limit: LISTED_TYPE_LIMIT });
  return (
    <Row
      href={appHref(`/workers/${encodeURIComponent(props.worker.id)}`)}
      label={`Open worker ${props.worker.id}`}
    >
      <div class="flex min-w-0 items-center gap-2">
        <IdChip id={props.worker.id} />
        <Show when={props.worker.expired}>
          <span
            class="inline-flex shrink-0 items-center"
            role="img"
            aria-label="Lease lost"
            title="Lease lost"
          >
            <WarningIcon size={13} class="text-error-dot" />
          </span>
        </Show>
        <span class="shrink-0 text-xs text-fg-muted tabular-nums">
          {props.worker.runningJobCount} / {props.worker.concurrency} running
        </span>
      </div>
      <Time date={props.worker.startedAt} class="text-xs text-fg-muted" />
      <p
        class="col-span-2 flex min-w-0 gap-2 text-xs text-fg-muted"
        title={typeNames().shown.length > 0 ? props.worker.typeNames.join(", ") : undefined}
      >
        <span class="min-w-0 truncate font-mono">{typeNames().shown.join(", ")}</span>
        <Show when={typeNames().hidden > 0}>
          <span class="shrink-0 tabular-nums">+{typeNames().hidden.toLocaleString()} more</span>
        </Show>
      </p>
    </Row>
  );
};

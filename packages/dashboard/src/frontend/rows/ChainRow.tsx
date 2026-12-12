import { ClockIcon, Row, SubLine, StatusPill } from "@queuert/ui/components";
import { Show } from "solid-js";

import type { UnknownChain } from "../../shared/types.ts";
import { appHref } from "../base.ts";
import { jsonPreview } from "../domain/json.ts";
import { formatRelative } from "../domain/time.ts";
import { now } from "../state/clock.ts";
import { IdChip } from "../ui/IdChip.tsx";
import { Time } from "../ui/Time.tsx";

const DataPreview = (props: { label: string; value: unknown }) => (
  <Show when={props.value != null}>
    <span class="min-w-0 truncate font-mono" title={jsonPreview(props.value)}>
      <span class="text-fg-muted">{props.label} </span>
      {jsonPreview(props.value)}
    </span>
  </Show>
);

export const DataLine = (props: { input: unknown; output?: unknown }) => (
  <Show when={props.input != null || props.output != null}>
    <SubLine class="flex gap-6">
      <DataPreview label="in" value={props.input} />
      <DataPreview label="out" value={props.output} />
    </SubLine>
  </Show>
);

export const ChainRow = (props: {
  chain: UnknownChain;
  sortKey: "createdAt" | "completedAt" | "dueSince";
  showType?: boolean;
}) => {
  const sortTime = () =>
    props.sortKey === "completedAt" && props.chain.status === "completed"
      ? props.chain.completedAt
      : props.sortKey === "dueSince"
        ? props.chain.dueSince
        : props.chain.createdAt;
  const overdueAt = () =>
    props.chain.status !== "completed" &&
    props.chain.overdueAt !== null &&
    props.chain.overdueAt.getTime() <= now()
      ? props.chain.overdueAt
      : undefined;

  return (
    <Row href={appHref(`/chains/${props.chain.id}`)} label={`Open chain ${props.chain.id}`}>
      <div class="flex min-w-0 items-center gap-2">
        <StatusPill status={props.chain.status} />
        <Show when={props.showType}>
          <span class="truncate font-mono font-medium" title={props.chain.typeName}>
            {props.chain.typeName}
          </span>
        </Show>
        <IdChip id={props.chain.id} />
        <Show when={overdueAt()}>
          {(date) => (
            <span
              class="inline-flex shrink-0 items-center gap-1 text-xs text-status-pending-fg"
              title={date().toISOString()}
            >
              <ClockIcon size={12} class="shrink-0 text-status-pending-dot" />
              overdue {formatRelative(date(), now())}
            </span>
          )}
        </Show>
      </div>
      <Time date={sortTime()} class="text-xs text-fg-muted" />
      <DataLine
        input={props.chain.input}
        output={props.chain.status === "completed" ? props.chain.output : undefined}
      />
    </Row>
  );
};

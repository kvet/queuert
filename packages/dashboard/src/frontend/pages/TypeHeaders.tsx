import { Box } from "@queuert/ui/components";
import { For, Show, createMemo, createSignal } from "solid-js";

import { appHref } from "../base.ts";
import { formatCount, formatSum, sumCounts } from "../domain/counts.ts";
import { isNotInRegistry } from "../domain/registryGraph.ts";
import { layoutStepGraph } from "../domain/stepGraph.ts";
import { DESCRIBE_DOCS_URL, useRegistryGraph } from "../state/registryGraph.ts";
import { linkClass } from "../ui/kit.tsx";
import { Select } from "../ui/Select.tsx";
import { type CardHealth, StepGraph } from "./StepGraph.tsx";

const SWITCH_ABOVE = 2;

const chainHref = (chainTypeName: string) =>
  `/chains?typeName=${encodeURIComponent(chainTypeName)}`;

const mapHref = (chainTypeName: string) => `/?sel=${encodeURIComponent(chainTypeName)}`;

const DescribeNote = (props: { what: string; typeName: string }) => {
  const { graph } = useRegistryGraph();
  return (
    <Show
      when={(() => {
        const current = graph();
        return current === undefined || !isNotInRegistry(current, props.typeName);
      })()}
      fallback={
        <p class="mb-4 text-sm text-fg-muted">
          The client's job types do not declare <span class="font-mono">{props.typeName}</span>; its
          rows remain from a renamed or removed type.
        </p>
      }
    >
      <DescribeHint what={props.what} />
    </Show>
  );
};

const DescribeHint = (props: { what: string }) => (
  <p class="mb-4 text-sm text-fg-muted">
    {props.what} appear when the job types come from a registry that describes them at runtime, such
    as one built with a{" "}
    <a href={DESCRIBE_DOCS_URL} target="_blank" rel="noreferrer" class={linkClass}>
      validation adapter
    </a>
    .
  </p>
);

const ChainSteps = (props: { chainTypeName: string; selected?: string }) => {
  const { graph, descriptions, chainEntries, jobEntries, chainNeedsAttention } = useRegistryGraph();
  const [expanded, setExpanded] = createSignal<ReadonlySet<string>>(new Set());
  const layout = createMemo(() => {
    const current = graph();
    const node = current?.chainTypes.get(props.chainTypeName);
    if (current === undefined || node === undefined || !node.described) return undefined;
    return layoutStepGraph({
      entry: node.name,
      jobTypes: node.jobTypes,
      descriptions: descriptions(),
      usedBy: new Map([...current.jobTypes].map(([name, jobType]) => [name, jobType.usedBy])),
      expanded: expanded(),
    });
  });
  const chainHealth = (chainTypeName: string): CardHealth | undefined => {
    const short = (name: string) =>
      name.startsWith(`${chainTypeName}.`) ? name.slice(chainTypeName.length + 1) : name;
    const described = graph()?.chainTypes.get(chainTypeName)?.jobTypes ?? [];
    const members = described.length > 0 ? described : [chainTypeName];
    const failing = members.flatMap((member) => {
      const health = jobEntries()
        .get(member)
        ?.health.find((candidate) => candidate.health === "failing" && candidate.count.count > 0);
      return health === undefined ? [] : [{ member, count: health.count }];
    });
    if (failing.length === 1) {
      return {
        tone: "failing",
        text: `${formatCount(failing[0].count)} failing in ${short(failing[0].member)}`,
      };
    }
    if (failing.length > 1) {
      return {
        tone: "failing",
        text: `${formatSum(sumCounts(failing.map((item) => item.count)))} failing in ${failing.length} steps`,
      };
    }
    const stranded = members.find((member) => jobEntries().get(member)?.workers?.stranded === true);
    if (stranded !== undefined)
      return { tone: "failing", text: `no live workers in ${short(stranded)}` };
    const overdue = chainEntries()
      .get(chainTypeName)
      ?.health.find((candidate) => candidate.health === "overdue" && candidate.count.count > 0);
    if (overdue !== undefined)
      return { tone: "overdue", text: `${formatCount(overdue.count)} overdue` };
    return undefined;
  };
  return (
    <Show when={layout()}>
      {(stepLayout) => (
        <StepGraph
          layout={stepLayout()}
          chainTypeName={props.chainTypeName}
          counts={jobEntries()}
          chainCounts={chainEntries()}
          chainNeedsAttention={chainNeedsAttention}
          chainHealth={chainHealth}
          selected={props.selected}
          onExpandBlockers={(stepName) => {
            setExpanded((previous) => new Set(previous).add(stepName));
          }}
        />
      )}
    </Show>
  );
};

const legendSwatch = "mr-1.5 inline-block size-2.5 rounded-xs align-[-1px]";

export const ChainTypeHeader = (props: { typeName: string }) => {
  const { graph } = useRegistryGraph();
  const chain = () => graph()?.chainTypes.get(props.typeName);
  const waitedOnBy = () => [
    ...new Set((chain()?.unblocks ?? []).map((unblock) => unblock.chainType)),
  ];

  return (
    <Show when={chain()}>
      {(node) => (
        <Show
          when={node().described}
          fallback={<DescribeNote what="Its steps and dependencies" typeName={props.typeName} />}
        >
          <Box
            title="Steps"
            class="mb-6"
            bodyClass="px-3 pt-4 pb-3"
            actions={
              <>
                <Show
                  when={waitedOnBy().length > 0}
                  fallback={<span class="text-fg-muted">nothing waits on it</span>}
                >
                  <span class="text-fg-muted" title={waitedOnBy().join("\n")}>
                    waited on by{" "}
                    <For each={waitedOnBy().slice(0, 2)}>
                      {(name, index) => (
                        <>
                          {index() > 0 ? ", " : ""}
                          <a href={appHref(chainHref(name))} class={`font-mono ${linkClass}`}>
                            {name}
                          </a>
                        </>
                      )}
                    </For>
                    <Show when={waitedOnBy().length > 2}> and {waitedOnBy().length - 2} more</Show>
                  </span>
                </Show>
                <a href={appHref(mapHref(props.typeName))} class={`ml-2 shrink-0 ${linkClass}`}>
                  On map ›
                </a>
              </>
            }
          >
            <ChainSteps chainTypeName={props.typeName} />
            <div class="mt-2.5 flex flex-wrap gap-x-4 gap-y-1 border-t border-border pt-2.5 text-xs text-fg-muted">
              <span>Bars: jobs at each step now</span>
              <span>
                <span class={`${legendSwatch} bg-status-blocked-dot`} />
                blocked
              </span>
              <span>
                <span class={`${legendSwatch} bg-status-pending-dot`} />
                pending
              </span>
              <span>
                <span class={`${legendSwatch} bg-status-running-dot`} />
                running
              </span>
              <span>
                <span class="mr-1.5 inline-block w-4.5 border-t-[1.5px] border-dashed border-status-blocked-dot align-[3px]" />
                waits on another chain type
              </span>
              <span class="ml-auto">
                Hover a step for its input and output · click it for its jobs
              </span>
            </div>
          </Box>
        </Show>
      )}
    </Show>
  );
};

export const JobTypeHeader = (props: { typeName: string }) => {
  const { graph } = useRegistryGraph();
  const jobType = () => graph()?.jobTypes.get(props.typeName);
  const chainTypes = () => jobType()?.usedBy ?? [];
  const [picked, setPicked] = createSignal<string>();
  const shown = () =>
    chainTypes().length > SWITCH_ABOVE
      ? [chainTypes().find((name) => name === picked()) ?? chainTypes()[0]]
      : chainTypes();

  return (
    <Show when={jobType()}>
      {(node) => (
        <Show
          when={node().description !== null}
          fallback={<DescribeNote what="Where it sits in its chains" typeName={props.typeName} />}
        >
          <div class={["flex flex-col gap-6", { "mb-6": shown().length > 0 }]}>
            <For each={shown()}>
              {(chainTypeName) => (
                <Box
                  title={
                    <>
                      In{" "}
                      <a
                        href={appHref(chainHref(chainTypeName))}
                        title={`Open ${chainTypeName}`}
                        class="font-mono tracking-normal text-accent-fg normal-case hover:underline"
                      >
                        {chainTypeName}
                      </a>
                    </>
                  }
                  bodyClass="px-3 pt-4 pb-3"
                  actions={
                    <>
                      <Show when={chainTypes().length > SWITCH_ABOVE}>
                        <Select
                          variant="ghost"
                          height="sm"
                          label="Show in chain type"
                          placeholder={`${chainTypes().length} chain types`}
                          value={undefined}
                          options={chainTypes()
                            .filter((name) => name !== chainTypeName)
                            .map((name) => ({ value: name, label: name }))}
                          onChange={setPicked}
                        />
                      </Show>
                      <a href={appHref(chainHref(chainTypeName))} class={`shrink-0 ${linkClass}`}>
                        Chain type ›
                      </a>
                      <a
                        href={appHref(mapHref(chainTypeName))}
                        class={`ml-2 shrink-0 ${linkClass}`}
                      >
                        On map ›
                      </a>
                    </>
                  }
                >
                  <ChainSteps chainTypeName={chainTypeName} selected={props.typeName} />
                </Box>
              )}
            </For>
          </div>
        </Show>
      )}
    </Show>
  );
};

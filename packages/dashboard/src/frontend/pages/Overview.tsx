import { useQuery } from "@tanstack/solid-query";
import { Show } from "solid-js";

import {
  chainTypesSummaryQuery,
  jobTypesSummaryQuery,
  workerCountsQuery,
} from "../state/queries.ts";
import { EmptyState, QueryBoundary, SkeletonCard, linkClass } from "../ui/kit.tsx";
import { RegistryMap } from "./RegistryMap.tsx";
import { ChainStatusRow, JobStatusRow, StatusPanel, WorkerStatusRow } from "./statusRows.tsx";

export const Overview = () => {
  const chains = useQuery(() => chainTypesSummaryQuery());
  const jobs = useQuery(() => jobTypesSummaryQuery());
  const workerCounts = useQuery(() => workerCountsQuery());

  return (
    <div>
      <QueryBoundary thing="the dashboard" fallback={<SkeletonCard />}>
        <Show
          when={
            chains.data.typeCount > 0 ||
            jobs.data.typeCount > 0 ||
            workerCounts.data.live > 0 ||
            workerCounts.data.expired > 0
          }
          fallback={
            <EmptyState title="Nothing here yet. Chains appear once your app creates them.">
              <a
                href="https://kvet.github.io/queuert/"
                target="_blank"
                rel="noopener"
                class={linkClass}
              >
                Read the docs
              </a>
            </EmptyState>
          }
        >
          <StatusPanel class="mb-6">
            <ChainStatusRow summary={chains.data} />
            <JobStatusRow summary={jobs.data} />
            <WorkerStatusRow counts={workerCounts.data} />
          </StatusPanel>
          <RegistryMap />
        </Show>
      </QueryBoundary>
    </div>
  );
};

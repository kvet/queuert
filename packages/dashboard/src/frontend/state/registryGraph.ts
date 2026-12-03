import type { AnyStatus } from "@queuert/ui/lib";
import { useQuery } from "@tanstack/solid-query";
import { type Accessor, createMemo } from "solid-js";

import {
  type JobTypeShape,
  type RegistryGraph,
  buildRegistryGraph,
  shapeOf,
} from "../domain/registryGraph.ts";
import { type TypeEntry, needsAttention } from "../pages/typeData.ts";
import {
  chainTypeNamesQuery,
  chainTypesQuery,
  jobTypeNamesQuery,
  jobTypesQuery,
  registryQuery,
} from "./queries.ts";

export const DESCRIBE_DOCS_URL =
  "https://kvet.github.io/queuert/how-it-works/job-type-references/#runtime-description";

export const useRegistryGraph = (): {
  graph: Accessor<RegistryGraph | undefined>;
  descriptions: Accessor<ReadonlyMap<string, JobTypeShape>>;
  chainEntries: Accessor<ReadonlyMap<string, TypeEntry<AnyStatus>>>;
  jobEntries: Accessor<ReadonlyMap<string, TypeEntry<AnyStatus>>>;
  chainNeedsAttention: (chainTypeName: string) => boolean;
} => {
  const registry = useQuery(() => registryQuery());
  const chainNames = useQuery(() => chainTypeNamesQuery());
  const jobNames = useQuery(() => jobTypeNamesQuery());
  const chainTypes = useQuery(() => chainTypesQuery());
  const jobTypes = useQuery(() => jobTypesQuery());

  const graph = createMemo(() =>
    registry.isSuccess && chainNames.isSuccess && jobNames.isSuccess
      ? buildRegistryGraph({
          registry: registry.data,
          storedChainTypeNames: chainNames.data,
          storedJobTypeNames: jobNames.data,
        })
      : undefined,
  );
  const descriptions = createMemo(
    () =>
      new Map(
        registry.isSuccess
          ? registry.data.jobTypes.map((description) => [
              description.typeName,
              shapeOf(description),
            ])
          : [],
      ),
  );
  const chainEntries = createMemo(
    () =>
      new Map(chainTypes.isSuccess ? chainTypes.data.map((entry) => [entry.typeName, entry]) : []),
  );
  const jobEntries = createMemo(
    () => new Map(jobTypes.isSuccess ? jobTypes.data.map((entry) => [entry.typeName, entry]) : []),
  );

  const chainNeedsAttention = (chainTypeName: string): boolean => {
    const own = chainEntries().get(chainTypeName);
    if (own !== undefined && needsAttention(own)) return true;
    return (graph()?.chainTypes.get(chainTypeName)?.jobTypes ?? []).some((jobType) => {
      const entry = jobEntries().get(jobType);
      return entry !== undefined && needsAttention(entry);
    });
  };

  return { graph, descriptions, chainEntries, jobEntries, chainNeedsAttention };
};

import type { JobTypeDescription, JobTypesDescription, JsonSchema } from "queuert";

export type JobTypeShape = {
  typeName: string;
  entry: boolean;
  input: JsonSchema;
  output: JsonSchema | null;
  continueWith: string[];
  continuesByInput: boolean;
  blockers: { chainTypeNames: string[]; inputs: JsonSchema[]; rest: boolean }[];
};

export const shapeOf = (description: JobTypeDescription): JobTypeShape => ({
  typeName: description.typeName,
  entry: description.entry,
  input: description.input,
  output: description.output,
  continueWith: description.continueWith.flatMap((reference) =>
    "typeName" in reference ? [reference.typeName] : [],
  ),
  continuesByInput: description.continueWith.some((reference) => "input" in reference),
  blockers: description.blockers.map((position) => ({
    chainTypeNames: position.references.flatMap((reference) =>
      "typeName" in reference ? [reference.typeName] : [],
    ),
    inputs: position.references.flatMap((reference) =>
      "input" in reference ? [reference.input] : [],
    ),
    rest: position.rest,
  })),
});

export type ChainTypeNode = {
  name: string;
  domain: string;
  described: boolean;
  jobTypes: string[];
  waitsOn: { jobType: string; position: number; rest: boolean; chainType: string }[];
  waitsByInput: { jobType: string; position: number; rest: boolean }[];
  unblocks: { chainType: string; jobType: string; position: number }[];
};

export type JobTypeNode = {
  name: string;
  description: JobTypeShape | null;
  usedBy: string[];
};

export type RegistryGraph = {
  chainTypes: Map<string, ChainTypeNode>;
  jobTypes: Map<string, JobTypeNode>;
  registered: Set<string>;
  hasTypeScriptOnlySlices: boolean;
};

export const domainOf = (typeName: string): string => {
  const match = /^([^.:/]+)[.:/]/.exec(typeName);
  return match ? match[1] : "";
};

export const buildRegistryGraph = (input: {
  registry: JobTypesDescription;
  storedChainTypeNames: readonly string[];
  storedJobTypeNames: readonly string[];
}): RegistryGraph => {
  const descriptions = new Map(
    input.registry.jobTypes.map((description) => [description.typeName, shapeOf(description)]),
  );
  const registered = new Set([...descriptions.keys(), ...input.registry.undescribedTypeNames]);

  const jobTypes = new Map<string, JobTypeNode>();
  for (const name of new Set([...registered, ...input.storedJobTypeNames])) {
    jobTypes.set(name, { name, description: descriptions.get(name) ?? null, usedBy: [] });
  }

  const chainNames = new Set([
    ...input.registry.jobTypes
      .filter((description) => description.entry)
      .map((description) => description.typeName),
    ...input.storedChainTypeNames,
  ]);

  const chainTypes = new Map<string, ChainTypeNode>();
  for (const name of [...chainNames].sort()) {
    const entry = descriptions.get(name);
    const members: string[] = [];
    if (entry !== undefined) {
      const queue = [name];
      const seen = new Set(queue);
      while (queue.length > 0) {
        const current = queue.shift()!;
        members.push(current);
        for (const next of descriptions.get(current)?.continueWith ?? []) {
          if (!seen.has(next)) {
            seen.add(next);
            queue.push(next);
          }
        }
      }
    }
    const waitsOn = members.flatMap((jobType) =>
      (descriptions.get(jobType)?.blockers ?? []).flatMap((position, index) =>
        position.chainTypeNames.map((chainType) => ({
          jobType,
          position: index,
          rest: position.rest,
          chainType,
        })),
      ),
    );
    const waitsByInput = members.flatMap((jobType) =>
      (descriptions.get(jobType)?.blockers ?? []).flatMap((position, index) =>
        position.inputs.length > 0 ? [{ jobType, position: index, rest: position.rest }] : [],
      ),
    );
    chainTypes.set(name, {
      name,
      domain: domainOf(name),
      described: entry !== undefined,
      jobTypes: members,
      waitsOn,
      waitsByInput,
      unblocks: [],
    });
    for (const member of members) {
      const node = jobTypes.get(member);
      if (node !== undefined && !node.usedBy.includes(name)) node.usedBy.push(name);
    }
  }

  for (const chain of chainTypes.values()) {
    for (const wait of chain.waitsOn) {
      chainTypes.get(wait.chainType)?.unblocks.push({
        chainType: chain.name,
        jobType: wait.jobType,
        position: wait.position,
      });
    }
  }

  return {
    chainTypes,
    jobTypes,
    registered,
    hasTypeScriptOnlySlices: input.registry.hasTypeScriptOnlySlices,
  };
};

export const isNotInRegistry = (
  graph: Pick<RegistryGraph, "registered" | "hasTypeScriptOnlySlices">,
  typeName: string,
): boolean =>
  !graph.hasTypeScriptOnlySlices && graph.registered.size > 0 && !graph.registered.has(typeName);

export const ownJobTypeCount = (graph: RegistryGraph, chainTypeName: string): number => {
  const chain = graph.chainTypes.get(chainTypeName);
  if (chain === undefined || !chain.described) return 1;
  const own = chain.jobTypes.filter(
    (jobType) => (graph.jobTypes.get(jobType)?.usedBy.length ?? 0) <= 1,
  ).length;
  return Math.max(1, own);
};

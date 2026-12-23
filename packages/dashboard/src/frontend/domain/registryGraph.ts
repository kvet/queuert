import type { JobTypeDescription, JsonSchema } from "queuert";

export type JobTypeShape = {
  typeName: string;
  entry: boolean;
  input: JsonSchema;
  output: JsonSchema | null;
  continueWith: string[];
  continuesByInput: boolean;
  blockers: { chainTypeNames: string[]; inputs: JsonSchema[]; rest: boolean }[];
};

export const shapeOf = ({
  typeName,
  entry,
  input,
  output,
  continueWith,
  blockers,
}: JobTypeDescription<string, string>): JobTypeShape | undefined =>
  entry === undefined ||
  input === undefined ||
  output === undefined ||
  continueWith === undefined ||
  blockers === undefined
    ? undefined
    : {
        typeName,
        entry,
        input,
        output,
        continueWith: continueWith.flatMap((reference) =>
          "typeName" in reference ? [reference.typeName] : [],
        ),
        continuesByInput: continueWith.some((reference) => "input" in reference),
        blockers: blockers.map((position) => ({
          chainTypeNames: position.references.flatMap((reference) =>
            "typeName" in reference ? [reference.typeName] : [],
          ),
          inputs: position.references.flatMap((reference) =>
            "input" in reference ? [reference.input] : [],
          ),
          rest: position.rest,
        })),
      };

export const shapesOf = (
  registry: readonly JobTypeDescription<string, string>[],
): Map<string, JobTypeShape> =>
  new Map(
    registry.flatMap((description) => {
      const shape = shapeOf(description);
      return shape === undefined ? [] : [[description.typeName, shape] as const];
    }),
  );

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
};

export const domainOf = (typeName: string): string => {
  const match = /^([^.:/]+)[.:/]/.exec(typeName);
  return match ? match[1] : "";
};

export const buildRegistryGraph = (input: {
  registry: readonly JobTypeDescription<string, string>[];
  storedChainTypeNames: readonly string[];
  storedJobTypeNames: readonly string[];
}): RegistryGraph => {
  const descriptions = shapesOf(input.registry);
  const registered = new Set(input.registry.map((description) => description.typeName));

  const jobTypes = new Map<string, JobTypeNode>();
  for (const name of new Set([...registered, ...input.storedJobTypeNames])) {
    jobTypes.set(name, { name, description: descriptions.get(name) ?? null, usedBy: [] });
  }

  const chainNames = new Set([
    ...input.registry
      .filter((description) => description.entry === true)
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
  };
};

export const isNotInRegistry = (
  graph: Pick<RegistryGraph, "registered">,
  typeName: string,
): boolean => graph.registered.size > 0 && !graph.registered.has(typeName);

export const ownJobTypeCount = (graph: RegistryGraph, chainTypeName: string): number => {
  const chain = graph.chainTypes.get(chainTypeName);
  if (chain === undefined || !chain.described) return 1;
  const own = chain.jobTypes.filter(
    (jobType) => (graph.jobTypes.get(jobType)?.usedBy.length ?? 0) <= 1,
  ).length;
  return Math.max(1, own);
};

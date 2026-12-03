/**
 * ArkType Adapter for Queuert Runtime Validation
 *
 * This is a user-land adapter that shows how to integrate ArkType with Queuert's
 * runtime validation system. The same pattern applies to Zod, Valibot,
 * or any other validation library.
 *
 * The stored form equals the runtime form, so one validation pass serves as both
 * encoder and decoder and returns the value it checked. A schema that transforms
 * would be applied again on every read; use a codec adapter such as
 * `examples/validation/codec-zod` for one.
 *
 * `describeJobType` reads each job type's entry flag and its input, output,
 * `continueWith` and `blockers` schemas, giving its input and output schemas and
 * the input shapes it references as JSON Schema, so tools such as the dashboard
 * can draw the registry. It
 * throws for a reference schema that is not an object with `typeName` or `input`
 * (or a union of them), or a blockers schema that is not a tuple or an array.
 */

import { type Type, type } from "arktype";
import {
  type BaseJobTypeDefinitions,
  type DescribedJobType,
  type JobTypeDefinitionErrors,
  type JobTypeReference,
  type JobTypeReferenceDescription,
  type JobTypes,
  type JobTypesDefinitions,
  type ValidatedJobTypeDefinitions,
  createJobTypes,
} from "queuert";

/**
 * Schema definition for a single job type using ArkType.
 */
export type ArkTypeJobTypeSchema = {
  /** Whether this job type can start a chain (entry point). Default: false */
  entry?: boolean;
  /** ArkType schema for validating job input */
  input: Type;
  /** ArkType schema for validating job output. Omit if job must continue. */
  output?: Type;
  /**
   * ArkType schema for validating continuation targets.
   * Receives { typeName, input } object at runtime.
   * Schema can validate typeName (nominal), input (structural), or both.
   *
   * @example
   * // Nominal: validate by type name only
   * continueWith: type({ typeName: "'step2'" })
   *
   * // Structural: validate by input shape only
   * continueWith: type({ input: { payload: "unknown" } })
   *
   * // Both: validate type name and input shape
   * continueWith: type({ typeName: "'step2'", input: { data: "string" } })
   */
  continueWith?: Type<JobTypeReference>;
  /**
   * ArkType schema for validating blocker references.
   * Receives array of { typeName, input } objects at runtime.
   * Schema can validate typeName (nominal), input (structural), or both.
   *
   * @example
   * // Fixed blockers by name (tuple)
   * blockers: type([{ typeName: "'auth'" }, { typeName: "'config'" }])
   *
   * // Variable blockers by name (array)
   * blockers: type({ typeName: "'processor'" }).array())
   *
   * // Structural validation: any blocker with matching input shape
   * blockers: type({ input: { token: "string" } }).array())
   */
  blockers?: Type<readonly JobTypeReference[]>;
};

/**
 * Infer BaseJobTypeDefinitions from ArkType schemas.
 * This enables compile-time type safety for the job types.
 */
type InferArkTypeJobTypes<T extends Record<string, ArkTypeJobTypeSchema>> = {
  [K in keyof T & string]: {
    entry: T[K]["entry"] extends true ? true : undefined;
    input: T[K]["input"]["infer"];
    output: T[K]["output"] extends Type ? T[K]["output"]["infer"] : undefined;
    continueWith: T[K]["continueWith"] extends Type<infer U>
      ? U extends JobTypeReference
        ? U
        : JobTypeReference
      : undefined;
    blockers: T[K]["blockers"] extends Type<infer U>
      ? U extends readonly JobTypeReference[]
        ? U
        : readonly JobTypeReference[]
      : undefined;
  };
};

type SequenceNode = { prefix?: readonly JsonNode[]; variadic?: JsonNode };

type SequenceHolder = { sequence?: JsonNode | SequenceNode; minLength?: number };

type JsonNode =
  | readonly JsonNode[]
  | ({ unit?: unknown; required?: readonly { key: string; value: JsonNode }[] } & SequenceHolder)
  | string;

const branches = (node: JsonNode): JsonNode[] => (Array.isArray(node) ? [...node] : [node]);

const typeNameValues = (node: JsonNode): string[] =>
  branches(node).map((branch) => {
    if (typeof branch === "object" && !Array.isArray(branch) && "unit" in branch) {
      return String(branch.unit);
    }
    throw new Error("describeJobType: a typeName schema must be a literal or a union of them");
  });

const describeReferences = (node: JsonNode): JobTypeReferenceDescription[] =>
  branches(node).flatMap((branch): JobTypeReferenceDescription[] => {
    if (typeof branch === "object" && !Array.isArray(branch) && "required" in branch) {
      const typeName = branch.required?.find((entry) => entry.key === "typeName");
      if (typeName !== undefined) {
        return typeNameValues(typeName.value).map((value) => ({ typeName: value }));
      }
      const input = branch.required?.find((entry) => entry.key === "input");
      if (input !== undefined) {
        try {
          return [
            {
              input: type
                .schema(input.value as never)
                .toJsonSchema({ fallback: (context) => context.base }),
            },
          ];
        } catch {
          return [{ input: true }];
        }
      }
    }
    throw new Error(
      "describeJobType: a reference schema must be an object with typeName or input, or a union of them",
    );
  });

const describePositions = (
  node: JsonNode | undefined,
): { references: JobTypeReferenceDescription[]; rest: boolean }[] => {
  if (node === undefined) return [];
  const holder = typeof node === "object" && !Array.isArray(node) ? (node as SequenceHolder) : {};
  const sequence = holder.sequence;
  if (sequence === undefined) {
    throw new Error("describeJobType: a blockers schema must be a tuple or an array");
  }
  const { prefix = [], variadic } =
    typeof sequence === "object" &&
    !Array.isArray(sequence) &&
    ("prefix" in sequence || "variadic" in sequence)
      ? sequence
      : { variadic: sequence as JsonNode };
  const repeated =
    variadic === undefined ? 0 : Math.max(0, (holder.minLength ?? 0) - prefix.length);
  return [
    ...[...prefix, ...Array.from({ length: repeated }, () => variadic!)].map((item) => ({
      references: describeReferences(item),
      rest: false,
    })),
    ...(variadic === undefined ? [] : [{ references: describeReferences(variadic), rest: true }]),
  ];
};

/**
 * Create an ArkType-based job type registry.
 *
 * This adapter:
 * 1. Accepts ArkType schemas for each job type
 * 2. Infers TypeScript types from the schemas
 * 3. Validates at runtime using ArkType's .assert() method
 * 4. Describes each job type from its schemas for tools that draw the registry
 *
 * Errors thrown by ArkType are caught by the core registry and wrapped
 * in JobTypeValidationError with the appropriate error code.
 *
 * @example
 * const jobTypes = createArkTypeJobTypes({
 *   "process-data": {
 *     entry: true,
 *     input: type({ dataId: "string" }),
 *     output: type({ result: "number" }),
 *   },
 *   "send-notification": {
 *     entry: true,
 *     input: type({ userId: "string", message: "string" }),
 *     output: type({ sent: "boolean" }),
 *   },
 * });
 */
export const createArkTypeJobTypes = <
  const T extends Record<string, ArkTypeJobTypeSchema>,
  const TExternal extends
    | JobTypes<BaseJobTypeDefinitions>
    | readonly JobTypes<BaseJobTypeDefinitions>[] = readonly [],
>(
  schemas: [InferArkTypeJobTypes<T>] extends [
    ValidatedJobTypeDefinitions<InferArkTypeJobTypes<T>, JobTypesDefinitions<TExternal>>,
  ]
    ? T
    : JobTypeDefinitionErrors<InferArkTypeJobTypes<T>, JobTypesDefinitions<TExternal>>,
  _externalDefinitions?: TExternal,
) => {
  const _schemas = schemas as Record<string, ArkTypeJobTypeSchema>;
  const getSchema = (typeName: string): ArkTypeJobTypeSchema => {
    const schema = _schemas[typeName];
    if (!schema) {
      throw new Error(`Unknown job type: ${typeName}`);
    }
    return schema;
  };

  const parseInput = (typeName: string, input: unknown): unknown =>
    getSchema(typeName).input.assert(input);

  const parseOutput = (typeName: string, output: unknown): unknown => {
    const schema = getSchema(typeName).output;
    if (!schema) throw new Error(`Job type "${typeName}" does not have an output schema`);
    return schema.assert(output);
  };

  return createJobTypes<InferArkTypeJobTypes<T>, JobTypesDefinitions<TExternal>>({
    getTypeNames: () => Object.keys(_schemas),
    validateEntry: (typeName) => {
      const schema = getSchema(typeName);
      if (schema.entry !== true) {
        throw new Error(`Job type "${typeName}" is not an entry point`);
      }
    },

    encodeInput: parseInput,
    decodeInput: parseInput,
    encodeOutput: parseOutput,
    decodeOutput: parseOutput,

    validateContinueWith: (typeName, continuation) => {
      const schema = getSchema(typeName);
      if (schema.continueWith) {
        schema.continueWith.assert(continuation);
      } else {
        throw new Error(`Job type "${typeName}" does not support continuations`);
      }
    },

    validateBlockers: (typeName, blockers) => {
      const schema = getSchema(typeName);
      if (schema.blockers) {
        schema.blockers.assert(blockers);
      } else if (blockers.length > 0) {
        throw new Error(`Job type "${typeName}" does not support blockers`);
      }
    },

    describeJobType: (typeName) => {
      const schema = getSchema(typeName);
      return {
        entry: schema.entry === true,
        input: schema.input.toJsonSchema({ fallback: (context) => context.base }),
        output: schema.output
          ? schema.output.toJsonSchema({ fallback: (context) => context.base })
          : null,
        continueWith: schema.continueWith
          ? describeReferences(schema.continueWith.json as JsonNode)
          : [],
        blockers: describePositions(schema.blockers?.json as JsonNode | undefined),
      } as DescribedJobType<InferArkTypeJobTypes<T>, JobTypesDefinitions<TExternal>>;
    },
  });
};

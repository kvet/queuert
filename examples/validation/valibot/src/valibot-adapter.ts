/**
 * Valibot Adapter for Queuert Runtime Validation
 *
 * This is a user-land adapter that shows how to integrate Valibot with Queuert's
 * runtime validation system. The same pattern applies to Zod, ArkType,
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

import { toJsonSchema } from "@valibot/to-json-schema";
import {
  type BaseJobTypeDefinitions,
  type DescribedJobType,
  type JobTypesDefinitions,
  type JobTypeDefinitionErrors,
  type JobTypeReference,
  type JobTypeReferenceDescription,
  type JobTypes,
  type ValidatedJobTypeDefinitions,
  createJobTypes,
} from "queuert";
import * as v from "valibot";

/**
 * Schema definition for a single job type using Valibot.
 */
export type ValibotJobTypeSchema = {
  /** Whether this job type can start a chain (entry point). Default: false */
  entry?: boolean;
  /** Valibot schema for validating job input */
  input: v.GenericSchema;
  /** Valibot schema for validating job output. Omit if job must continue. */
  output?: v.GenericSchema;
  /**
   * Valibot schema for validating continuation targets.
   * Receives { typeName, input } object at runtime.
   * Schema can validate typeName (nominal), input (structural), or both.
   *
   * @example
   * // Nominal: validate by type name only
   * continueWith: v.object({ typeName: v.literal("step2") })
   *
   * // Structural: validate by input shape only
   * continueWith: v.object({ input: v.object({ payload: v.unknown() }) })
   *
   * // Both: validate type name and input shape
   * continueWith: v.object({ typeName: v.literal("step2"), input: v.object({ data: v.string() }) })
   */
  continueWith?: v.GenericSchema<JobTypeReference>;
  /**
   * Valibot schema for validating blocker references.
   * Receives array of { typeName, input } objects at runtime.
   * Schema can validate typeName (nominal), input (structural), or both.
   *
   * @example
   * // Fixed blockers by name (tuple)
   * blockers: v.tuple([
   *   v.object({ typeName: v.literal("auth") }),
   *   v.object({ typeName: v.literal("config") }),
   * ])
   *
   * // Variable blockers by name (array)
   * blockers: v.array(v.object({ typeName: v.literal("processor") }))
   *
   * // Structural validation: any blocker with matching input shape
   * blockers: v.array(v.object({ input: v.object({ token: v.string() }) }))
   */
  blockers?: v.GenericSchema<readonly JobTypeReference[]>;
};

/**
 * Infer BaseJobTypeDefinitions from Valibot schemas.
 * This enables compile-time type safety for the job types.
 */
type InferValibotJobTypes<T extends Record<string, ValibotJobTypeSchema>> = {
  [K in keyof T & string]: {
    entry: T[K]["entry"] extends true ? true : undefined;
    input: v.InferOutput<T[K]["input"]>;
    output: T[K]["output"] extends v.GenericSchema ? v.InferOutput<T[K]["output"]> : undefined;
    continueWith: T[K]["continueWith"] extends v.GenericSchema<infer U>
      ? U extends JobTypeReference
        ? U
        : JobTypeReference
      : undefined;
    blockers: T[K]["blockers"] extends v.GenericSchema<infer U>
      ? U extends readonly JobTypeReference[]
        ? U
        : readonly JobTypeReference[]
      : undefined;
  };
};

type SchemaNode = {
  type: string;
  entries?: Record<string, SchemaNode>;
  literal?: unknown;
  options?: readonly unknown[];
  items?: readonly SchemaNode[];
  item?: SchemaNode;
  rest?: SchemaNode;
};

const typeNameValues = (schema: SchemaNode): string[] => {
  if (schema.type === "literal") return [String(schema.literal)];
  if (schema.type === "picklist" || schema.type === "enum") {
    return (schema.options ?? []).map(String);
  }
  if (schema.type === "union") {
    return (schema.options ?? []).flatMap((option) => typeNameValues(option as SchemaNode));
  }
  throw new Error(
    "describeJobType: a typeName schema must be a literal, an enum or a union of them",
  );
};

const describeReferences = (schema: SchemaNode): JobTypeReferenceDescription[] => {
  if (schema.type === "union" || schema.type === "variant") {
    return (schema.options ?? []).flatMap((option) => describeReferences(option as SchemaNode));
  }
  if (
    ["object", "strict_object", "loose_object", "object_with_rest"].includes(schema.type) &&
    schema.entries
  ) {
    const typeName = schema.entries.typeName;
    if (typeName !== undefined)
      return typeNameValues(typeName).map((value) => ({ typeName: value }));
    if (schema.entries.input !== undefined) {
      return [
        {
          input: toJsonSchema(schema.entries.input as v.GenericSchema, {
            typeMode: "output",
            errorMode: "ignore",
          }),
        },
      ];
    }
  }
  throw new Error(
    "describeJobType: a reference schema must be an object with typeName or input, or a union of them",
  );
};

const describePositions = (
  schema: SchemaNode | undefined,
): { references: JobTypeReferenceDescription[]; rest: boolean }[] => {
  if (schema === undefined) return [];
  if (["tuple", "strict_tuple", "loose_tuple", "tuple_with_rest"].includes(schema.type)) {
    return [
      ...(schema.items ?? []).map((item) => ({
        references: describeReferences(item),
        rest: false,
      })),
      ...(schema.rest ? [{ references: describeReferences(schema.rest), rest: true }] : []),
    ];
  }
  if (schema.type === "array" && schema.item) {
    return [{ references: describeReferences(schema.item), rest: true }];
  }
  throw new Error("describeJobType: a blockers schema must be a tuple or an array");
};

/**
 * Create a Valibot-based job type registry.
 *
 * This adapter:
 * 1. Accepts Valibot schemas for each job type
 * 2. Infers TypeScript types from the schemas
 * 3. Validates at runtime using Valibot's parse() function
 * 4. Describes each job type from its schemas for tools that draw the registry
 *
 * Errors thrown by Valibot are caught by the core registry and wrapped
 * in JobTypeValidationError with the appropriate error code.
 *
 * @example
 * const jobTypes = createValibotJobTypes({
 *   "process-data": {
 *     entry: true,
 *     input: v.object({ dataId: v.string() }),
 *     output: v.object({ result: v.number() }),
 *   },
 *   "send-notification": {
 *     entry: true,
 *     input: v.object({ userId: v.string(), message: v.string() }),
 *     output: v.object({ sent: v.boolean() }),
 *   },
 * });
 */
export const createValibotJobTypes = <
  const T extends Record<string, ValibotJobTypeSchema>,
  const TExternal extends
    | JobTypes<BaseJobTypeDefinitions>
    | readonly JobTypes<BaseJobTypeDefinitions>[] = readonly [],
>(
  schemas: [InferValibotJobTypes<T>] extends [
    ValidatedJobTypeDefinitions<InferValibotJobTypes<T>, JobTypesDefinitions<TExternal>>,
  ]
    ? T
    : JobTypeDefinitionErrors<InferValibotJobTypes<T>, JobTypesDefinitions<TExternal>>,
  _externalDefinitions?: TExternal,
) => {
  const _schemas = schemas as Record<string, ValibotJobTypeSchema>;
  const getSchema = (typeName: string): ValibotJobTypeSchema => {
    const schema = _schemas[typeName];
    if (!schema) {
      throw new Error(`Unknown job type: ${typeName}`);
    }
    return schema;
  };

  const parseInput = (typeName: string, input: unknown): unknown =>
    v.parse(getSchema(typeName).input, input);

  const parseOutput = (typeName: string, output: unknown): unknown => {
    const schema = getSchema(typeName).output;
    if (!schema) throw new Error(`Job type "${typeName}" does not have an output schema`);
    return v.parse(schema, output);
  };

  return createJobTypes<InferValibotJobTypes<T>, JobTypesDefinitions<TExternal>>({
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
        v.parse(schema.continueWith, continuation);
      } else {
        throw new Error(`Job type "${typeName}" does not support continuations`);
      }
    },

    validateBlockers: (typeName, blockers) => {
      const schema = getSchema(typeName);
      if (schema.blockers) {
        v.parse(schema.blockers, blockers);
      } else if (blockers.length > 0) {
        throw new Error(`Job type "${typeName}" does not support blockers`);
      }
    },

    describeJobType: (typeName) => {
      const schema = getSchema(typeName);
      return {
        entry: schema.entry === true,
        input: toJsonSchema(schema.input, { typeMode: "output", errorMode: "ignore" }),
        output: schema.output
          ? toJsonSchema(schema.output, { typeMode: "output", errorMode: "ignore" })
          : null,
        continueWith: schema.continueWith ? describeReferences(schema.continueWith) : [],
        blockers: describePositions(schema.blockers),
      } as DescribedJobType<InferValibotJobTypes<T>, JobTypesDefinitions<TExternal>>;
    },
  });
};

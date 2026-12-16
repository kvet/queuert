/**
 * Zod Codec Adapter for Queuert
 *
 * Where `defineJobTypes` validates a Zod schema whose value is already JSON-safe
 * (see `examples/validation/standard-schema`), this adapter *transforms* it: the encoders turn the runtime form into the
 * stored form, the decoders turn it back. That is what lets a job input hold a `Date`
 * while the database still holds an ISO string.
 *
 * Two type-level pieces make the split explicit:
 * - `z.output<schema>` is the runtime form — what handlers and client reads see.
 * - `z.input<schema>` is the stored form — run through `EnsureJsonSerializable`,
 *   so a schema that would persist a `Date` is a compile error, not a silent
 *   round-trip bug.
 *
 * Each schema is compiled once with `z.compile`, so decoding and validation take
 * Zod's generated fast path. Encoding runs backward, which Zod does not compile,
 * and a schema Zod cannot compile keeps its regular parser.
 *
 * `describeJobType` reads each job type's entry flag and its input, output,
 * `continueWith` and `blockers` schemas, giving its input and output schemas and
 * the input shapes it references as JSON Schema, so tools such as the dashboard
 * can draw the registry. Schemas are given in
 * their stored form (`io: "input"`). It
 * throws for a reference schema that is not an object with `typeName` or `input`
 * (or a union of them), or a blockers schema that is not a tuple or an array.
 */

import {
  type BaseJobTypeDefinitions,
  type DescribedJobType,
  type JobTypeDefinitionErrors,
  type JobTypeReference,
  type JobTypeReferenceDescription,
  type JobTypes,
  type EnsureJsonSerializable,
  type JobTypesDefinitions,
  type ValidatedJobTypeDefinitions,
  createJobTypes,
} from "queuert";
import { z } from "zod";

/** Schema definition for a single job type. */
export type ZodCodecJobTypeSchema = {
  /** Whether this job type can start a chain (entry point). Default: false */
  entry?: boolean;
  /** Codec for job input. `z.output` is the runtime form, `z.input` the stored form. */
  input: z.ZodType;
  /** Codec for job output. Omit if the job must continue. */
  output?: z.ZodType;
  /** Schema for validating continuation targets, applied to the runtime form. */
  continueWith?: z.ZodType<JobTypeReference>;
  /** Schema for validating blocker references, applied to the runtime form. */
  blockers?: z.ZodType<readonly JobTypeReference[]>;
};

/** Runtime form — the types handlers and client reads work with. */
type InferRuntimeJobTypes<T extends Record<string, ZodCodecJobTypeSchema>> = {
  [K in keyof T & string]: {
    entry: T[K]["entry"] extends true ? true : undefined;
    input: z.output<T[K]["input"]>;
    output: T[K]["output"] extends z.ZodType ? z.output<T[K]["output"]> : undefined;
    continueWith: T[K]["continueWith"] extends z.ZodType<infer U>
      ? U extends JobTypeReference
        ? U
        : JobTypeReference
      : undefined;
    blockers: T[K]["blockers"] extends z.ZodType<infer U>
      ? U extends readonly JobTypeReference[]
        ? U
        : readonly JobTypeReference[]
      : undefined;
  };
};

/** Stored form — what the encoders produce and the state adapter persists. */
type InferStoredJobTypes<T extends Record<string, ZodCodecJobTypeSchema>> = {
  [K in keyof T & string]: {
    input: z.input<T[K]["input"]>;
    output: T[K]["output"] extends z.ZodType ? z.input<T[K]["output"]> : null;
  };
};

const typeNameValues = (schema: z.ZodType): string[] => {
  if (schema instanceof z.ZodLiteral) return [...schema.values].map(String);
  if (schema instanceof z.ZodEnum) return schema.options.map(String);
  if (schema instanceof z.ZodUnion) {
    return schema.options.flatMap((option) => typeNameValues(option as z.ZodType));
  }
  throw new Error(
    "describeJobType: a typeName schema must be a literal, an enum or a union of them",
  );
};

const describeReferences = (schema: z.ZodType): JobTypeReferenceDescription[] => {
  if (schema instanceof z.ZodReadonly) return describeReferences(schema.def.innerType as z.ZodType);
  if (schema instanceof z.ZodUnion) {
    return schema.options.flatMap((option) => describeReferences(option as z.ZodType));
  }
  if (schema instanceof z.ZodObject) {
    const typeName = schema.shape.typeName as z.ZodType | undefined;
    if (typeName !== undefined)
      return typeNameValues(typeName).map((value) => ({ typeName: value }));
    if (schema.shape.input !== undefined) {
      return [
        {
          input: z.toJSONSchema(schema.shape.input as z.ZodType, {
            io: "input",
            unrepresentable: "any",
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
  schema: z.ZodType | undefined,
): { references: JobTypeReferenceDescription[]; rest: boolean }[] => {
  if (schema === undefined) return [];
  if (schema instanceof z.ZodReadonly) return describePositions(schema.def.innerType as z.ZodType);
  if (schema instanceof z.ZodTuple) {
    const rest = schema.def.rest as z.ZodType | null;
    return [
      ...schema.def.items.map((item) => ({
        references: describeReferences(item as z.ZodType),
        rest: false,
      })),
      ...(rest ? [{ references: describeReferences(rest), rest: true }] : []),
    ];
  }
  if (schema instanceof z.ZodArray) {
    return [{ references: describeReferences(schema.element as z.ZodType), rest: true }];
  }
  throw new Error("describeJobType: a blockers schema must be a tuple or an array");
};

/**
 * Create a Zod codec-based job type registry.
 *
 * @example
 * const jobTypes = createZodCodecJobTypes({
 *   "send-reminder": {
 *     entry: true,
 *     input: z.object({
 *       sendAt: z.codec(z.iso.datetime(), z.date(), {
 *         decode: (iso) => new Date(iso),
 *         encode: (date) => date.toISOString(),
 *       }),
 *     }),
 *     output: z.object({ sent: z.boolean() }),
 *   },
 * });
 */
export const createZodCodecJobTypes = <
  const T extends Record<string, ZodCodecJobTypeSchema>,
  const TExternal extends
    | JobTypes<BaseJobTypeDefinitions>
    | readonly JobTypes<BaseJobTypeDefinitions>[] = readonly [],
>(
  schemas: [InferRuntimeJobTypes<T>] extends [
    ValidatedJobTypeDefinitions<InferRuntimeJobTypes<T>, JobTypesDefinitions<TExternal>>,
  ]
    ? EnsureJsonSerializable<InferStoredJobTypes<T>> extends string
      ? "Error: the encoded form of at least one schema is not JSON-serializable. Add a z.codec that lowers it to a JSON type."
      : T
    : JobTypeDefinitionErrors<InferRuntimeJobTypes<T>, JobTypesDefinitions<TExternal>>,
  _externalDefinitions?: TExternal,
) => {
  const _schemas = Object.fromEntries(
    Object.entries(schemas as Record<string, ZodCodecJobTypeSchema>).map(([typeName, schema]) => [
      typeName,
      {
        entry: schema.entry,
        input: z.compile(schema.input),
        output: schema.output && z.compile(schema.output),
        continueWith: schema.continueWith && z.compile(schema.continueWith),
        blockers: schema.blockers && z.compile(schema.blockers),
      },
    ]),
  );
  const getSchema = (typeName: string, field: "input" | "output"): z.ZodType => {
    const schema = _schemas[typeName];
    if (!schema) throw new Error(`Unknown job type: ${typeName}`);
    const target = schema[field];
    if (!target) throw new Error(`Job type "${typeName}" does not have an output schema`);
    return target;
  };

  return createJobTypes<InferRuntimeJobTypes<T>, JobTypesDefinitions<TExternal>>({
    getTypeNames: () => Object.keys(_schemas),
    validateEntry: (typeName) => {
      if (_schemas[typeName]?.entry !== true) {
        throw new Error(`Job type "${typeName}" is not an entry point`);
      }
    },

    encodeInput: (typeName, input) => z.encode(getSchema(typeName, "input"), input),
    decodeInput: (typeName, input) => z.decode(getSchema(typeName, "input"), input),
    encodeOutput: (typeName, output) => z.encode(getSchema(typeName, "output"), output),
    decodeOutput: (typeName, output) => z.decode(getSchema(typeName, "output"), output),

    validateContinueWith: (typeName, continuation) => {
      const schema = _schemas[typeName]?.continueWith;
      if (!schema) throw new Error(`Job type "${typeName}" does not support continuations`);
      schema.parse(continuation);
    },

    validateBlockers: (typeName, blockers) => {
      const schema = _schemas[typeName]?.blockers;
      if (schema) {
        schema.parse(blockers);
      } else if (blockers.length > 0) {
        throw new Error(`Job type "${typeName}" does not support blockers`);
      }
    },

    describeJobType: (typeName) => {
      const schema = (schemas as Record<string, ZodCodecJobTypeSchema>)[typeName];
      return {
        entry: schema.entry === true,
        input: z.toJSONSchema(schema.input, { io: "input", unrepresentable: "any" }),
        output: schema.output
          ? z.toJSONSchema(schema.output, { io: "input", unrepresentable: "any" })
          : null,
        continueWith: schema.continueWith ? describeReferences(schema.continueWith) : [],
        blockers: describePositions(schema.blockers),
      } as DescribedJobType<InferRuntimeJobTypes<T>, JobTypesDefinitions<TExternal>>;
    },
  });
};

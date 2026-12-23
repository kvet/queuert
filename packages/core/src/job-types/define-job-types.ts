import { UnknownJobTypeError } from "../errors.ts";
import { type Typed, isTyped } from "../typed.ts";
import { defineCustomJobTypes } from "./define-custom-job-types.ts";
import type {
  BaseJobTypeDefinitions,
  JobTypeDefinitionsFromValues,
  JobTypeValueShapeError,
  UntypedValue,
} from "./job-type.ts";
import type { ValidatedJobTypeDefinitions } from "./job-type.validation.ts";
import type { JobTypeDescription, JobTypes } from "./job-types.ts";
import type { FindNonJsonValue } from "./json-serializable.ts";
import type { JobTypesDefinitions } from "./merge-job-types.ts";
import {
  type StandardSchemaV1,
  describeStandardSchema,
  describeStandardSchemaPositions,
  describeStandardSchemaReferences,
  isStandardSchema,
  issueElementIndexes,
  validateStandardSchema,
} from "./standard-schema.ts";

type JsonSerializableJobTypeDefinitionError<TDefinition, TName extends string> = [
  FindNonJsonValue<TDefinition extends { input: infer I } ? I : never>,
] extends [never]
  ? TDefinition extends { output: infer O }
    ? [FindNonJsonValue<O>] extends [never]
      ? never
      : `Error: output of job type "${TName}" must be JSON-serializable. Use a codec adapter built with defineCustomJobTypes for non-JSON runtime types.`
    : never
  : `Error: input of job type "${TName}" must be JSON-serializable. Use a codec adapter built with defineCustomJobTypes for non-JSON runtime types.`;

type InvalidProperties<TDefinition, TValidated> = {
  [P in keyof TValidated]-?: P extends keyof TDefinition
    ? [TDefinition[P]] extends [TValidated[P]]
      ? never
      : P
    : undefined extends TValidated[P]
      ? never
      : P;
}[keyof TValidated] &
  string;

type DefinitionError<TDefinition, TValidated, TName extends string> = [
  [TDefinition] extends [TValidated] ? never : InvalidProperties<TDefinition, TValidated>,
] extends [infer TInvalid]
  ? [TDefinition] extends [TValidated]
    ? JsonSerializableJobTypeDefinitionError<TDefinition, TName>
    : `Error: job type "${TName}" has an invalid ${[TInvalid] extends [never] ? "definition" : TInvalid & string}`
  : never;

type ShapeErrors<T> = {
  [K in keyof T]: [JobTypeValueShapeError<T[K]>] extends [never]
    ? unknown
    : `Error: job type "${K & string}": ${JobTypeValueShapeError<T[K]> & string}`;
};

type DefinitionErrors<T, TDefinitions, TExternalDefinitions> = [
  { [K in keyof T]: JobTypeValueShapeError<T[K]> }[keyof T],
] extends [never]
  ? [TDefinitions, TExternalDefinitions] extends [
      infer TLocal extends BaseJobTypeDefinitions,
      infer TExternal extends BaseJobTypeDefinitions,
    ]
    ? ValidatedJobTypeDefinitions<TLocal, TExternal> extends infer TValidated
      ? TValidated extends string
        ? TValidated
        : {
            [K in keyof T]: [
              DefinitionError<
                TLocal[K & keyof TLocal],
                TValidated[K & keyof TValidated],
                K & string
              >,
            ] extends [never]
              ? unknown
              : DefinitionError<
                  TLocal[K & keyof TLocal],
                  TValidated[K & keyof TValidated],
                  K & string
                >;
          }
      : never
    : never
  : ShapeErrors<T>;

type ExternalSlices =
  | JobTypes<BaseJobTypeDefinitions>
  | readonly JobTypes<BaseJobTypeDefinitions>[];

const definitionProperties = new Set(["entry", "input", "output", "continueWith", "blockers"]);
const valueProperties = ["input", "output", "continueWith", "blockers"] as const;

type DeclaredValue = Typed<unknown> | StandardSchemaV1;

type ReadDefinition = {
  entry: boolean;
  input: DeclaredValue;
  output: DeclaredValue | undefined;
  continueWith: DeclaredValue | undefined;
  blockers: DeclaredValue | undefined;
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const readDefinition = (typeName: string, definition: unknown): ReadDefinition => {
  if (!isRecord(definition)) {
    throw new Error(`Job type "${typeName}" is not an object`);
  }
  const unknownProperty = Object.keys(definition).find(
    (property) => !definitionProperties.has(property),
  );
  if (unknownProperty !== undefined) {
    throw new Error(`Job type "${typeName}" has unknown property "${unknownProperty}"`);
  }
  if (definition.entry !== undefined && typeof definition.entry !== "boolean") {
    throw new Error(`Job type "${typeName}" has an entry that is not a boolean`);
  }
  if (definition.input === undefined) {
    throw new Error(`Job type "${typeName}" has no input`);
  }
  for (const property of valueProperties) {
    const value = definition[property];
    if (value !== undefined && !isTyped(value) && !isStandardSchema(value)) {
      throw new Error(
        `Job type "${typeName}" has ${property} that is neither typed<T>() nor a Standard Schema`,
      );
    }
  }
  return {
    entry: definition.entry === true,
    input: definition.input as DeclaredValue,
    output: definition.output as DeclaredValue | undefined,
    continueWith: definition.continueWith as DeclaredValue | undefined,
    blockers: definition.blockers as DeclaredValue | undefined,
  };
};

const validateValue = (declared: DeclaredValue, value: unknown): unknown =>
  isStandardSchema(declared) ? validateStandardSchema(declared, value) : value;

const validateReference = (
  declared: DeclaredValue,
  reference: { typeName: string; input: unknown },
): void => {
  if (!isStandardSchema(declared)) return;
  try {
    validateStandardSchema(declared, reference);
  } catch (error) {
    try {
      validateStandardSchema(declared, { typeName: reference.typeName });
    } catch {
      throw error;
    }
  }
};

const validateBlockerReferences = (
  declared: DeclaredValue,
  blockers: readonly { typeName: string; input: unknown }[],
): void => {
  if (!isStandardSchema(declared)) return;
  try {
    validateStandardSchema(declared, blockers);
  } catch (error) {
    const failing = issueElementIndexes(error);
    if (failing === undefined) throw error;
    try {
      validateStandardSchema(
        declared,
        blockers.map((blocker, index) =>
          failing.has(index) ? { typeName: blocker.typeName } : blocker,
        ),
      );
    } catch {
      throw error;
    }
  }
};

const describeJobTypeDefinition = (
  typeName: string,
  definition: ReadDefinition,
): JobTypeDescription<string, string> => {
  const continueWith =
    definition.continueWith === undefined
      ? []
      : isStandardSchema(definition.continueWith)
        ? describeStandardSchemaReferences(definition.continueWith)
        : undefined;
  const blockers =
    definition.blockers === undefined
      ? []
      : isStandardSchema(definition.blockers)
        ? describeStandardSchemaPositions(definition.blockers)
        : undefined;
  return {
    typeName,
    entry: definition.entry,
    input: isStandardSchema(definition.input) ? describeStandardSchema(definition.input) : true,
    output:
      definition.output === undefined
        ? null
        : isStandardSchema(definition.output)
          ? describeStandardSchema(definition.output)
          : true,
    ...(continueWith !== undefined && { continueWith }),
    ...(blockers !== undefined && { blockers }),
  };
};

/**
 * Define job types. `input`, `output`, `continueWith` and `blockers` are each given as
 * `typed<T>()`, checked by TypeScript only, or as a Standard Schema (Zod, Valibot, ArkType or any
 * other library that implements https://standardschema.dev), which also validates at run time.
 * The registry knows its job type names and which of them are entry types, and rejects an
 * output, a continuation or blockers for a job type that does not declare them.
 *
 * A schema validates every write: a chain's or a continuation's input, a job's output, a
 * `continueWith` target given as `{ typeName, input }` and the blockers given as a list of
 * `{ typeName, input }`. The value stored for an `input` or `output` is the schema's output, and
 * reads return what was stored without validating it again. A schema must validate
 * synchronously, and its input and output types must be the same: one that transforms a value,
 * such as a `Date` stored as a string, belongs in a codec adapter built with
 * {@link defineCustomJobTypes}.
 *
 * `input` and `output` must be JSON-serializable types, since the value a handler sees is the
 * value that gets stored. Use a codec adapter built with {@link defineCustomJobTypes} for others.
 *
 * `describeJobType` gives a schema's JSON Schema when it implements Standard JSON Schema, and
 * reads the job types its `continueWith` and `blockers` schemas reference from theirs. An input or
 * output schema with no JSON Schema form is described as `true`, and a `continueWith` or `blockers`
 * given as `typed<T>()`, as a schema without one, or as a schema whose JSON Schema does not name
 * its job types by constant, enum or input shape is left out of the description. A `continueWith`
 * or `blockers` the job type does not declare is described as an empty list.
 *
 * Job types of other slices that `blockers` references are passed as
 * `{ external: typed<typeof otherJobTypes>() }`, or a tuple of slices; only TypeScript reads them,
 * so slices can reference each other with `import type`.
 *
 * @throws Error when the definitions do not have the shape their type requires, such as an
 * `input` that is neither `typed<T>()` nor a Standard Schema.
 *
 * @example
 * const jobTypes = defineJobTypes({
 *   fetch: {
 *     entry: true,
 *     input: typed<{ url: string }>(),
 *     output: typed<{ data: string }>(),
 *   },
 *   process: {
 *     entry: true,
 *     input: typed<{ id: string }>(),
 *     continueWith: typed<{ typeName: "finalize" }>(),
 *     blockers: typed<[{ typeName: "fetch" }]>(),
 *   },
 *   finalize: {
 *     input: typed<{ result: string }>(),
 *     output: typed<{ done: boolean }>(),
 *   },
 * });
 *
 * @example
 * const jobTypes = defineJobTypes({
 *   "send-email": {
 *     entry: true,
 *     input: z.object({ to: z.email(), subject: z.string() }),
 *     output: typed<{ messageId: string }>(),
 *   },
 * });
 */
export const defineJobTypes = <
  const T extends Record<string, object>,
  const TExternal extends ExternalSlices = readonly [],
>(
  definitions: T &
    DefinitionErrors<T, JobTypeDefinitionsFromValues<T>, JobTypesDefinitions<TExternal>>,
  options?: { external?: Typed<TExternal> },
): JobTypes<
  {
    -readonly [K in keyof T]: {
      -readonly [P in keyof T[K]]: P extends "entry" ? T[K][P] : UntypedValue<T[K][P]>;
    };
  },
  JobTypesDefinitions<TExternal>
> => {
  if (!isRecord(definitions)) {
    throw new Error("Job type definitions must be an object");
  }
  if (options?.external !== undefined && !isTyped(options.external)) {
    throw new Error("external must be typed<T>()");
  }
  const jobTypes = new Map(
    Object.entries(definitions).map(([typeName, definition]) => [
      typeName,
      readDefinition(typeName, definition),
    ]),
  );
  const typeNames = [...jobTypes.keys()];

  const read = (typeName: string): ReadDefinition => {
    const jobType = jobTypes.get(typeName);
    if (jobType === undefined) throw new Error(`Unknown job type "${typeName}"`);
    return jobType;
  };

  const registry = defineCustomJobTypes<BaseJobTypeDefinitions>({
    getTypeNames: () => typeNames,
    validateEntry: (typeName) => {
      if (!read(typeName).entry) throw new Error(`Job type "${typeName}" is not an entry type`);
    },
    encodeInput: (typeName, input) => validateValue(read(typeName).input, input),
    decodeInput: (_typeName, input) => input,
    encodeOutput: (typeName, output) => {
      const declared = read(typeName).output;
      if (declared === undefined) throw new Error(`Job type "${typeName}" declares no output`);
      return validateValue(declared, output);
    },
    decodeOutput: (_typeName, output) => output,
    validateContinueWith: (typeName, target) => {
      const declared = read(typeName).continueWith;
      if (declared === undefined) {
        throw new Error(`Job type "${typeName}" declares no continueWith`);
      }
      read(target.typeName);
      validateReference(declared, target);
    },
    validateBlockers: (typeName, blockers) => {
      const declared = read(typeName).blockers;
      if (declared === undefined) {
        if (blockers.length > 0) throw new Error(`Job type "${typeName}" declares no blockers`);
        return;
      }
      validateBlockerReferences(declared, blockers);
    },
  });

  const descriptions = new Map<string, JobTypeDescription<string, string>>();

  const own = (typeName: string): void => {
    if (!jobTypes.has(typeName)) {
      throw new UnknownJobTypeError(`Unknown job type "${typeName}"`, {
        typeName,
        registeredTypeNames: typeNames,
      });
    }
  };

  return {
    ...registry,
    describeJobType: (typeName) => {
      const jobType = jobTypes.get(typeName);
      if (jobType === undefined) return undefined;
      const described = descriptions.get(typeName) ?? describeJobTypeDefinition(typeName, jobType);
      descriptions.set(typeName, described);
      return described;
    },
    validateEntry: (typeName) => {
      own(typeName);
      registry.validateEntry(typeName);
    },
    encodeInput: (typeName, input) => {
      own(typeName);
      return registry.encodeInput(typeName, input);
    },
    encodeOutput: (typeName, output) => {
      own(typeName);
      return registry.encodeOutput(typeName, output);
    },
    validateContinueWith: (typeName, target) => {
      own(typeName);
      registry.validateContinueWith(typeName, target);
    },
    validateBlockers: (typeName, blockers) => {
      own(typeName);
      registry.validateBlockers(typeName, blockers);
    },
  } satisfies JobTypes<BaseJobTypeDefinitions> as never;
};

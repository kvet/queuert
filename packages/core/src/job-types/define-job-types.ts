import { UnknownJobTypeError } from "../errors.ts";
import { type Typed, isTyped } from "../typed.ts";
import type {
  BaseJobTypeDefinitions,
  JobTypeDefinitionsFromValues,
  JobTypeValueShapeError,
} from "./job-type.ts";
import type { ValidatedJobTypeDefinitions } from "./job-type.validation.ts";
import { type JobTypes, createJobTypes } from "./job-types.ts";
import type { FindNonJsonValue } from "./json-serializable.ts";
import type { JobTypesDefinitions } from "./merge-job-types.ts";

type JsonSerializableJobTypeDefinitionError<TDefinition, TName extends string> = [
  FindNonJsonValue<TDefinition extends { input: infer I } ? I : never>,
] extends [never]
  ? TDefinition extends { output: infer O }
    ? [FindNonJsonValue<O>] extends [never]
      ? never
      : `Error: output of job type "${TName}" must be JSON-serializable. Use a codec adapter built with createJobTypes for non-JSON runtime types.`
    : never
  : `Error: input of job type "${TName}" must be JSON-serializable. Use a codec adapter built with createJobTypes for non-JSON runtime types.`;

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
const typedProperties = ["input", "output", "continueWith", "blockers"] as const;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const readDefinition = (
  typeName: string,
  definition: unknown,
): { entry: boolean; output: boolean; continueWith: boolean; blockers: boolean } => {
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
  for (const property of typedProperties) {
    if (definition[property] !== undefined && !isTyped(definition[property])) {
      throw new Error(`Job type "${typeName}" has ${property} that is not typed<T>()`);
    }
  }
  return {
    entry: definition.entry === true,
    output: definition.output !== undefined,
    continueWith: definition.continueWith !== undefined,
    blockers: definition.blockers !== undefined,
  };
};

/**
 * Define job types. `input`, `output`, `continueWith` and `blockers` are given as `typed<T>()`
 * and checked by TypeScript; at run time the registry knows its job type names and which of them
 * are entry types, and rejects an output, a continuation or blockers for a job type that does not
 * declare them.
 *
 * `input` and `output` must be JSON-serializable types, since the value a handler sees is the
 * value that gets stored. Use a codec adapter built with {@link createJobTypes} for others.
 *
 * Job types of other slices that `blockers` references are passed as
 * `{ external: typed<typeof otherJobTypes>() }`, or a tuple of slices; only TypeScript reads them,
 * so slices can reference each other with `import type`.
 *
 * @throws Error when the definitions do not have the shape their type requires, such as an
 * `input` that is not `typed<T>()`.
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
      -readonly [P in keyof T[K]]: P extends "entry"
        ? T[K][P]
        : T[K][P] extends Typed<infer U>
          ? U
          : never;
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

  const read = (typeName: string): ReturnType<typeof readDefinition> => {
    const jobType = jobTypes.get(typeName);
    if (jobType === undefined) throw new Error(`Unknown job type "${typeName}"`);
    return jobType;
  };

  const registry = createJobTypes<BaseJobTypeDefinitions>({
    getTypeNames: () => typeNames,
    validateEntry: (typeName) => {
      if (!read(typeName).entry) throw new Error(`Job type "${typeName}" is not an entry type`);
    },
    encodeInput: (typeName, input) => {
      read(typeName);
      return input;
    },
    decodeInput: (_typeName, input) => input,
    encodeOutput: (typeName, output) => {
      if (!read(typeName).output) throw new Error(`Job type "${typeName}" declares no output`);
      return output;
    },
    decodeOutput: (_typeName, output) => output,
    validateContinueWith: (typeName, target) => {
      if (!read(typeName).continueWith) {
        throw new Error(`Job type "${typeName}" declares no continueWith`);
      }
      read(target.typeName);
    },
    validateBlockers: (typeName, blockers) => {
      if (!read(typeName).blockers && blockers.length > 0) {
        throw new Error(`Job type "${typeName}" declares no blockers`);
      }
    },
  });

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
      return jobType === undefined
        ? undefined
        : { typeName, entry: jobType.entry, input: true, output: jobType.output ? true : null };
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

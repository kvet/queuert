import { isThenable } from "@queuert/sync-async";

import { JobTypeValidationError } from "../errors.ts";
import type { BaseJobTypeDefinitions, ResolvedJobTypeReference } from "./job-type.ts";
import type { JobTypeEntryNames, JobTypeNames } from "./job-types.resolvers.ts";
import { MAX_JSON_DEPTH, findNonJsonPath } from "./json-serializable.ts";

/** Symbol used to carry phantom job type definitions on a registry. */
export const definitionsSymbol: unique symbol = Symbol("queuert.definitions");

export const externalDefinitionsSymbol: unique symbol = Symbol("queuert.externalDefinitions");

/** Extract the job type definitions from a {@link JobTypes} slice. */
export type JobTypeDefinitions<T extends JobTypes<any>> = T[typeof definitionsSymbol];

export const noopRegistries: WeakSet<JobTypes<any>> = new WeakSet<JobTypes<any>>();

/**
 * A JSON Schema, as a validation adapter exports one of its schemas: an object, or `true` for a
 * schema it cannot express, which JSON Schema reads as "anything".
 */
export type JsonSchema = boolean | object;

/**
 * A reference as a job type declares it: by name, or by input shape. A reference by input shape
 * matches every job type whose input fits, which only the declared types can tell, so it carries
 * the shape as a JSON Schema rather than names.
 */
export type JobTypeReferenceDescription<TTypeName extends string = string> =
  | { typeName: TTypeName }
  | { input: JsonSchema };

/**
 * A job type as its registry describes it at runtime. `TTypeName` types the registry's job type
 * names, and `TBlockerTypeName` the entry types a blocker position can name, its own or its external
 * slices'.
 */
export type JobTypeDescription<
  TTypeName extends string = string,
  TBlockerTypeName extends string = string,
> = {
  /** The job type's name. */
  typeName: TTypeName;
  /** Whether the job type can start a chain. */
  entry: boolean;
  /** Its input schema. */
  input: JsonSchema;
  /** Its output schema, or `null` when it declares no output and so cannot complete its chain. */
  output: JsonSchema | null;
  /** The references it can continue to; a union of names is one reference per name. */
  continueWith: readonly JobTypeReferenceDescription<TTypeName>[];
  /** Its blocker positions in order: the references each accepts, and whether it takes any number. */
  blockers: readonly {
    references: readonly JobTypeReferenceDescription<TBlockerTypeName>[];
    rest: boolean;
  }[];
};

/** What `client.describeJobTypes()` returns. */
export type JobTypesDescription = {
  /** Job types of {@link createJobTypes} slices that describe them. */
  jobTypes: readonly JobTypeDescription[];
  /** Job type names from {@link createJobTypes} slices that do not describe them, or whose description throws. */
  undescribedTypeNames: readonly string[];
  /** Whether some of the job types come from `defineJobTypes` slices, which keep them to TypeScript. */
  hasTypeScriptOnlySlices: boolean;
};

type DescribedTypeNames<TJobTypeDefinitions extends BaseJobTypeDefinitions> =
  string extends JobTypeNames<TJobTypeDefinitions> ? string : JobTypeNames<TJobTypeDefinitions>;

type DescribedEntryNames<
  TJobTypeDefinitions extends BaseJobTypeDefinitions,
  TExternalJobTypeDefinitions extends BaseJobTypeDefinitions,
> =
  string extends JobTypeNames<TJobTypeDefinitions>
    ? string
    : JobTypeEntryNames<TJobTypeDefinitions | TExternalJobTypeDefinitions>;

/**
 * What `createJobTypes`'s `describeJobType` returns for one job type, with the registry's own type
 * names: a continuation names one of its job types, and a blocker position one of its entry types or
 * an external slice's.
 */
export type DescribedJobType<
  TJobTypeDefinitions extends BaseJobTypeDefinitions,
  TExternalJobTypeDefinitions extends BaseJobTypeDefinitions = Record<never, never>,
> = Omit<
  JobTypeDescription<
    DescribedTypeNames<TJobTypeDefinitions>,
    DescribedEntryNames<TJobTypeDefinitions, TExternalJobTypeDefinitions>
  >,
  "typeName"
>;

/**
 * Runtime registry for job type validation and codec.
 *
 * Methods split by purpose:
 * - validate* → throws {@link JobTypeValidationError} or returns void.
 * - encodeInput / encodeOutput → run on every write; throw
 *   {@link JobTypeValidationError} when the value is invalid or its encoded form
 *   is not JSON-serializable.
 * - decodeInput / decodeOutput → run on every read; return the value unchanged
 *   for a type name the registry does not know, so rows of removed job types
 *   stay readable.
 * - describeJobType → returns a description, or `undefined` for a type name the
 *   registry does not describe.
 */
export type JobTypes<
  TJobTypeDefinitions = unknown,
  TExternalJobTypeDefinitions = Record<never, never>,
> = {
  /**
   * Validate that a job type can start a chain (is an entry point). Throws
   * JobTypeValidationError on failure.
   */
  validateEntry: (typeName: string) => void;

  /** Encode a runtime input to its JSON-safe stored form. */
  encodeInput: (typeName: string, input: unknown) => unknown;

  /** Decode a stored input back to its runtime form. */
  decodeInput: (typeName: string, input: unknown) => unknown;

  /** Encode a runtime output to its JSON-safe stored form. */
  encodeOutput: (typeName: string, output: unknown) => unknown;

  /** Decode a stored output back to its runtime form. */
  decodeOutput: (typeName: string, output: unknown) => unknown;

  /** Validate continuation target. Throws JobTypeValidationError on failure. */
  validateContinueWith: (typeName: string, target: ResolvedJobTypeReference) => void;

  /** Validate blocker references. Throws JobTypeValidationError on failure. */
  validateBlockers: (typeName: string, blockers: readonly ResolvedJobTypeReference[]) => void;

  /** Known type names. Returns the type names registered with this registry. */
  readonly getTypeNames: () => readonly string[];

  /**
   * Describe a job type for tools that draw the registry: whether it is an entry type, its input
   * and output schemas, its `continueWith` references and its blocker positions. Returns
   * `undefined` for a type name the registry does not describe.
   */
  readonly describeJobType: (typeName: string) => JobTypeDescription | undefined;

  /** Phantom property for TypeScript type inference. */
  readonly [definitionsSymbol]: TJobTypeDefinitions;

  /** Phantom property for external (cross-slice) type inference. */
  readonly [externalDefinitionsSymbol]: TExternalJobTypeDefinitions;
};

type Codec = (typeName: string, value: unknown) => unknown;

const REPORTED_PATH_LENGTH = 20;

const rejectNonJson = (
  field: "input" | "output",
  code: "invalid_input" | "invalid_output",
  typeName: string,
  encoded: unknown,
  path: (string | number)[],
): JobTypeValidationError => {
  if (path.length >= MAX_JSON_DEPTH) {
    return new JobTypeValidationError(
      `Encoded ${field} for job type "${typeName}" is nested deeper than ${MAX_JSON_DEPTH} levels`,
      { code, typeName, details: { path: path.slice(0, REPORTED_PATH_LENGTH) } },
    );
  }
  const location =
    path.length === 0 ? "the root" : path.map((key) => `[${JSON.stringify(key)}]`).join("");
  return new JobTypeValidationError(
    `Encoded ${field} for job type "${typeName}" is not JSON-serializable at ${location}`,
    { code, typeName, details: { [field]: encoded, path } },
  );
};

const rejectThenable = (
  role: "Encoder" | "Decoder",
  field: "input" | "output",
  code: "invalid_input" | "invalid_output",
  typeName: string,
): JobTypeValidationError =>
  new JobTypeValidationError(
    `${role} for the ${field} of job type "${typeName}" returned a promise; it must return the value`,
    { code, typeName },
  );

const wrapCodec = (
  field: "input" | "output",
  encode: Codec,
  decode: Codec,
  knownTypeNames: ReadonlySet<string>,
): { encode: Codec; decode: Codec } => {
  const code = field === "input" ? "invalid_input" : "invalid_output";
  return {
    encode: (typeName, value) => {
      let encoded: unknown;
      try {
        encoded = encode(typeName, value);
      } catch (cause) {
        throw new JobTypeValidationError(`Invalid ${field} for job type "${typeName}"`, {
          code,
          typeName,
          details: { [field]: value },
          cause,
        });
      }
      if (isThenable(encoded)) throw rejectThenable("Encoder", field, code, typeName);
      const path = findNonJsonPath(encoded);
      if (path !== undefined) throw rejectNonJson(field, code, typeName, encoded, path);
      return encoded;
    },
    decode: (typeName, value) => {
      if (!knownTypeNames.has(typeName)) return value;
      let decoded: unknown;
      try {
        decoded = decode(typeName, value);
      } catch (cause) {
        throw new JobTypeValidationError(
          `Stored ${field} for job type "${typeName}" cannot be decoded`,
          { code, typeName, details: { [field]: value }, cause },
        );
      }
      if (isThenable(decoded)) throw rejectThenable("Decoder", field, code, typeName);
      return decoded;
    },
  };
};

/**
 * Create a job type registry with runtime validation and codec.
 * Wraps adapter errors in {@link JobTypeValidationError} and enforces
 * JSON-serializability on every encoded value.
 *
 * @param options - Adapter-supplied validation and codec callbacks. Functions should throw on validation failure (any error type).
 *
 * @example
 * const outputSchema = (typeName: string) => {
 *   const schema = schemas[typeName].output;
 *   if (!schema) throw new Error(`Job type "${typeName}" has no output schema`);
 *   return schema;
 * };
 *
 * const registry = createJobTypes<MyJobTypes>({
 *   getTypeNames: () => Object.keys(schemas),
 *   validateEntry: (typeName) => {
 *     if (!entryTypes.has(typeName)) throw new Error('Not an entry point');
 *   },
 *   encodeInput: (typeName, input) => z.encode(schemas[typeName].input, input),
 *   decodeInput: (typeName, input) => z.decode(schemas[typeName].input, input),
 *   encodeOutput: (typeName, output) => z.encode(outputSchema(typeName), output),
 *   decodeOutput: (typeName, output) => z.decode(outputSchema(typeName), output),
 *   validateContinueWith: (typeName, target) => schemas[typeName].continueWith.parse(target),
 *   validateBlockers: (typeName, blockers) => schemas[typeName].blockers.parse(blockers),
 *   describeJobType: (typeName) => ({
 *     entry: entryTypes.has(typeName),
 *     input: z.toJSONSchema(schemas[typeName].input),
 *     output: schemas[typeName].output ? z.toJSONSchema(schemas[typeName].output) : null,
 *     continueWith: describeReferences(schemas[typeName].continueWith),
 *     blockers: describePositions(schemas[typeName].blockers),
 *   }),
 * });
 */
export const createJobTypes = <
  TJobTypeDefinitions extends BaseJobTypeDefinitions,
  TExternalJobTypeDefinitions extends BaseJobTypeDefinitions = Record<never, never>,
>(options: {
  /**
   * Returns the known job type names. Used for runtime duplicate detection when
   * {@link createClient} merges slices, and to pass values of unknown types
   * through `decodeInput` / `decodeOutput` unchanged. Read once, when the
   * registry is created.
   */
  getTypeNames: () => readonly string[];
  /** Validate that a job type can start a chain. Throw on failure. */
  validateEntry: (typeName: string) => void;
  /**
   * Validate a runtime input and return its stored form, which must be
   * JSON-serializable. Throw on validation failure.
   */
  encodeInput: (typeName: string, input: unknown) => unknown;
  /**
   * Turn a stored input back into its runtime form. Called only for type names
   * returned by `getTypeNames`. Throw when the stored value cannot be decoded
   * (e.g. corruption / schema drift).
   */
  decodeInput: (typeName: string, input: unknown) => unknown;
  /**
   * Validate a runtime output and return its stored form, which must be
   * JSON-serializable. Throw on validation failure.
   */
  encodeOutput: (typeName: string, output: unknown) => unknown;
  /**
   * Turn a stored output back into its runtime form. Called only for type names
   * returned by `getTypeNames`. Throw when the stored value cannot be decoded
   * (e.g. corruption / schema drift).
   */
  decodeOutput: (typeName: string, output: unknown) => unknown;
  /**
   * Validate continuation target. Receives `{ typeName, input }` (runtime form)
   * for nominal/structural validation. Throw on failure.
   */
  validateContinueWith: (typeName: string, target: ResolvedJobTypeReference) => void;
  /**
   * Validate blocker references. Receives `{ typeName, input }` of each stored blocker chain, read
   * under lock (not the object the caller passed), with `input` decoded to its runtime form.
   * Throw on failure.
   */
  validateBlockers: (typeName: string, blockers: readonly ResolvedJobTypeReference[]) => void;
  /**
   * Describe a job type for tools that draw the registry, such as the dashboard: whether it is an
   * entry type, its input and output schemas as JSON Schema, the references it can continue to and
   * its blocker positions, as its schemas declare them. Called for names `getTypeNames` returns.
   * Omit it and the registry reports its names only. `client.describeJobTypes()` reports a job type whose
   * description throws as undescribed.
   */
  describeJobType?: (
    typeName: DescribedTypeNames<TJobTypeDefinitions>,
  ) => DescribedJobType<TJobTypeDefinitions, TExternalJobTypeDefinitions>;
}): JobTypes<TJobTypeDefinitions, TExternalJobTypeDefinitions> => {
  const knownTypeNames = new Set(options.getTypeNames());
  const input = wrapCodec("input", options.encodeInput, options.decodeInput, knownTypeNames);
  const output = wrapCodec("output", options.encodeOutput, options.decodeOutput, knownTypeNames);

  return {
    getTypeNames: () => options.getTypeNames(),
    describeJobType: (typeName) =>
      options.describeJobType === undefined || !knownTypeNames.has(typeName)
        ? undefined
        : {
            ...options.describeJobType(typeName as DescribedTypeNames<TJobTypeDefinitions>),
            typeName,
          },
    validateEntry: (typeName) => {
      try {
        options.validateEntry(typeName);
      } catch (cause) {
        throw new JobTypeValidationError(`Job type "${typeName}" is not an entry point`, {
          code: "not_entry_point",
          typeName,
          cause,
        });
      }
    },
    encodeInput: input.encode,
    decodeInput: input.decode,
    encodeOutput: output.encode,
    decodeOutput: output.decode,
    validateContinueWith: (typeName, target) => {
      try {
        options.validateContinueWith(typeName, target);
      } catch (cause) {
        throw new JobTypeValidationError(
          `Job type "${typeName}" cannot continue to "${target.typeName}"`,
          { code: "invalid_continuation", typeName, details: { target }, cause },
        );
      }
    },
    validateBlockers: (typeName, blockers) => {
      try {
        options.validateBlockers(typeName, blockers);
      } catch (cause) {
        throw new JobTypeValidationError(`Invalid blockers for job type "${typeName}"`, {
          code: "invalid_blockers",
          typeName,
          details: { blockers },
          cause,
        });
      }
    },
    [definitionsSymbol]: undefined as unknown as TJobTypeDefinitions,
    [externalDefinitionsSymbol]: undefined as unknown as TExternalJobTypeDefinitions,
  };
};

export const createNoopJobTypes = <
  TJobTypeDefinitions extends BaseJobTypeDefinitions,
  TExternalJobTypeDefinitions extends BaseJobTypeDefinitions = Record<never, never>,
>(): JobTypes<TJobTypeDefinitions, TExternalJobTypeDefinitions> => {
  const identity: Codec = (_typeName, value) => value;
  const registry: JobTypes<TJobTypeDefinitions, TExternalJobTypeDefinitions> = {
    getTypeNames: () => [],
    describeJobType: () => undefined,
    validateEntry: () => {},
    encodeInput: identity,
    decodeInput: identity,
    encodeOutput: identity,
    decodeOutput: identity,
    validateContinueWith: () => {},
    validateBlockers: () => {},
    [definitionsSymbol]: undefined as unknown as TJobTypeDefinitions,
    [externalDefinitionsSymbol]: undefined as unknown as TExternalJobTypeDefinitions,
  };
  noopRegistries.add(registry);
  return registry;
};

import type { ResolvedJobTypeReference } from "./job-type.ts";

/** Symbol used to carry phantom job type definitions on a registry. */
export const definitionsSymbol: unique symbol = Symbol("queuert.definitions");

export const externalDefinitionsSymbol: unique symbol = Symbol("queuert.externalDefinitions");

/** Extract the job type definitions from a {@link JobTypes} slice. */
export type JobTypeDefinitions<T extends JobTypes<any>> = T[typeof definitionsSymbol];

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
 * A job type as its registry describes it at runtime: its name, and every other field the registry
 * can tell. A `defineJobTypes` slice tells whether the job type is an entry type and whether it
 * declares an output, and describes each value given as a Standard Schema from its JSON Schema;
 * an input or output given as `typed<T>()` is described as `true`, a `continueWith` or `blockers`
 * given as `typed<T>()` is left out, and one the job type does not declare is an empty list. A
 * registry without `describeJobType` tells only the name.
 *
 * `TTypeName` is the names a description and its continuations use, and `TBlockerTypeName` the ones
 * its blocker positions use; both are `string` for a registry of any job types.
 */
export type JobTypeDescription<TTypeName extends string, TBlockerTypeName extends string> = {
  /** The job type's name. */
  typeName: TTypeName;
  /** Whether the job type can start a chain. */
  entry?: boolean;
  /** Its input schema. */
  input?: JsonSchema;
  /** Its output schema, or `null` when it declares no output and so cannot complete its chain. */
  output?: JsonSchema | null;
  /** The references it can continue to; a union of names is one reference per name. */
  continueWith?: readonly JobTypeReferenceDescription<TTypeName>[];
  /** Its blocker positions in order: the references each accepts, and whether it takes any number. */
  blockers?: readonly {
    references: readonly JobTypeReferenceDescription<TBlockerTypeName>[];
    rest: boolean;
  }[];
};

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
   * Describe a job type for tools that draw the registry, with the fields the registry can tell:
   * whether it is an entry type, its input and output schemas, its `continueWith` references and
   * its blocker positions. Returns `undefined` for a type name the registry does not describe.
   */
  readonly describeJobType: (typeName: string) => JobTypeDescription<string, string> | undefined;

  /** Phantom property for TypeScript type inference. */
  readonly [definitionsSymbol]: TJobTypeDefinitions;

  /** Phantom property for external (cross-slice) type inference. */
  readonly [externalDefinitionsSymbol]: TExternalJobTypeDefinitions;
};

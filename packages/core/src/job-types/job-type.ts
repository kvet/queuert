import type { Typed } from "../typed.ts";
import type {
  StandardSchemaInput,
  StandardSchemaOutput,
  StandardSchemaV1,
} from "./standard-schema.ts";

/** Reference to a job type by its type name. */
export type NominalJobTypeReference<T extends string = string> = { typeName: T };
/** Reference to a job type by its input shape. */
export type StructuralJobTypeReference<T = unknown> = { input: T };
/** Reference to another job type — either nominal (by name) or structural (by input shape). */
export type JobTypeReference = NominalJobTypeReference | StructuralJobTypeReference;

/**
 * Base shape for a single job type definition.
 *
 * - `entry` — Whether this type can start a chain.
 * - `input` — The input payload type.
 * - `output` — The output type when completing the chain (omit for continuation-only types).
 * - `continueWith` — Reference to the next job type in the chain.
 * - `blockers` — References to chain types that must complete before this job can run.
 */
export type BaseJobTypeDefinition = {
  entry?: boolean;
  input: unknown;
  output?: unknown;
  continueWith?: JobTypeReference;
  blockers?: readonly JobTypeReference[];
};

/** Record mapping job type names to their definitions. */
export type BaseJobTypeDefinitions = Record<string, BaseJobTypeDefinition>;

/**
 * Reference object for continuation and blocker validation.
 * Contains both typeName (for nominal validation) and input (for structural validation).
 */
export type ResolvedJobTypeReference = {
  readonly typeName: string;
  readonly input: unknown;
};

export type JobTypeDefinitionValue = {
  readonly entry?: boolean;
  readonly input: Typed<unknown> | StandardSchemaV1;
  readonly output?: Typed<unknown> | StandardSchemaV1;
  readonly continueWith?: Typed<JobTypeReference> | StandardSchemaV1;
  readonly blockers?: Typed<readonly JobTypeReference[]> | StandardSchemaV1;
};

export type UntypedValue<T> =
  T extends Typed<infer U> ? U : T extends StandardSchemaV1 ? StandardSchemaOutput<T> : never;

type JobTypeDefinitionFromValue<T> = {
  -readonly [P in keyof T]: P extends "entry" ? T[P] : UntypedValue<T[P]>;
};

export type JobTypeDefinitionsFromValues<T> = {
  -readonly [K in keyof T]: JobTypeDefinitionFromValue<T[K]>;
};

type TransformsValue<T> = [StandardSchemaInput<T>] extends [StandardSchemaOutput<T>]
  ? [StandardSchemaOutput<T>] extends [StandardSchemaInput<T>]
    ? false
    : true
  : true;

type TypedPropertiesShapeError<T> = {
  [P in Exclude<keyof T, "entry">]: [T[P]] extends [Typed<unknown>]
    ? never
    : [T[P]] extends [StandardSchemaV1]
      ? TransformsValue<T[P]> extends true
        ? `${P & string} schema must not transform: its input and output types differ; use a codec adapter built with defineCustomJobTypes`
        : never
      : `${P & string} must be typed<T>() or a Standard Schema`;
}[Exclude<keyof T, "entry">];

export type JobTypeValueShapeError<T> = [Exclude<keyof T, keyof JobTypeDefinitionValue>] extends [
  never,
]
  ? T extends { readonly input: unknown }
    ? [TypedPropertiesShapeError<T>] extends [never]
      ? T extends { readonly entry: infer TEntry }
        ? [TEntry] extends [boolean]
          ? boolean extends TEntry
            ? "entry must be the literal true or false; declare it inline or with `as const`"
            : never
          : "entry must be true or false"
        : never
      : TypedPropertiesShapeError<T>
    : "input is required"
  : `unknown property "${Exclude<keyof T, keyof JobTypeDefinitionValue> & string}"`;

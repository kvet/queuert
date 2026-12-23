import { isThenable } from "@queuert/sync-async";

import { JobTypeValidationError } from "../errors.ts";
import type { BaseJobTypeDefinitions, ResolvedJobTypeReference } from "./job-type.ts";
import {
  type JobTypeDescription,
  type JobTypes,
  definitionsSymbol,
  externalDefinitionsSymbol,
} from "./job-types.ts";
import { MAX_JSON_DEPTH, findNonJsonPath } from "./json-serializable.ts";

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
 * Define a job type registry with runtime validation and codec.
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
 * const registry = defineCustomJobTypes<MyJobTypes>({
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
export const defineCustomJobTypes = <
  TJobTypeDefinitions extends BaseJobTypeDefinitions,
  TExternalJobTypeDefinitions extends BaseJobTypeDefinitions = Record<never, never>,
>(options: {
  /**
   * Returns the known job type names. Used for runtime duplicate detection when
   * {@link createClient} merges slices, and to pass values of unknown types
   * through `decodeInput` / `decodeOutput` unchanged. The names used to
   * decode and describe job types are read once, when the registry is created.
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
   * Omit it and `client.describeJobTypes()` describes the registry's job types by name only, as it
   * does a job type whose description throws, which it logs in one `job_type_description_error`
   * warning.
   */
  describeJobType?: (
    typeName: string,
  ) => Required<Omit<JobTypeDescription<string, string>, "typeName">>;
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
            ...options.describeJobType(typeName),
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

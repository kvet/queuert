import { isThenable } from "@queuert/sync-async";

import type { JobTypeReferenceDescription, JsonSchema } from "./job-types.ts";

type StandardSchemaIssue = {
  readonly message: string;
  readonly path?: readonly (PropertyKey | { readonly key: PropertyKey })[] | undefined;
};

type StandardSchemaResult<TOutput> =
  | { readonly value: TOutput; readonly issues?: undefined }
  | { readonly issues: readonly StandardSchemaIssue[] };

export type StandardSchemaV1<TInput = unknown, TOutput = TInput> = {
  readonly "~standard": {
    readonly version: 1;
    readonly vendor: string;
    readonly validate: (
      value: unknown,
      options?: { readonly libraryOptions?: Record<string, unknown> | undefined },
    ) => StandardSchemaResult<TOutput> | Promise<StandardSchemaResult<TOutput>>;
    readonly types?: { readonly input: TInput; readonly output: TOutput } | undefined;
  };
};

type StandardJsonSchemaConverter = {
  readonly input: (options: { readonly target: string }) => Record<string, unknown>;
};

export type StandardSchemaInput<T> = T extends {
  readonly "~standard": { readonly version: 1; readonly types?: infer TTypes };
}
  ? [NonNullable<TTypes>] extends [never]
    ? unknown
    : NonNullable<TTypes> extends { readonly input: infer TInput }
      ? TInput
      : unknown
  : never;

export type StandardSchemaOutput<T> = T extends {
  readonly "~standard": { readonly version: 1; readonly types?: infer TTypes };
}
  ? [NonNullable<TTypes>] extends [never]
    ? unknown
    : NonNullable<TTypes> extends { readonly output: infer TOutput }
      ? TOutput
      : unknown
  : never;

export const isStandardSchema = (value: unknown): value is StandardSchemaV1 => {
  if ((typeof value !== "object" && typeof value !== "function") || value === null) return false;
  const standard = (value as { "~standard"?: unknown })["~standard"];
  return (
    typeof standard === "object" &&
    standard !== null &&
    (standard as { version?: unknown }).version === 1 &&
    typeof (standard as { validate?: unknown }).validate === "function"
  );
};

const formatIssue = (issue: StandardSchemaIssue): string => {
  const path = (issue.path ?? [])
    .map((segment) =>
      String(typeof segment === "object" && segment !== null ? segment.key : segment),
    )
    .join(".");
  return path === "" ? issue.message : `${path}: ${issue.message}`;
};

export const issueElementIndexes = (error: unknown): Set<number> | undefined => {
  const issues = error instanceof Error ? error.cause : undefined;
  if (!Array.isArray(issues)) return undefined;
  const indexes = new Set<number>();
  for (const issue of issues as StandardSchemaIssue[]) {
    const segment = issue.path?.[0];
    const key = typeof segment === "object" && segment !== null ? segment.key : segment;
    if (typeof key !== "number") return undefined;
    indexes.add(key);
  }
  return indexes;
};

export const validateStandardSchema = (schema: StandardSchemaV1, value: unknown): unknown => {
  const result = schema["~standard"].validate(value);
  if (isThenable(result)) {
    Promise.resolve(result).catch(() => undefined);
    throw new Error(
      `A ${schema["~standard"].vendor} schema validated asynchronously; job type schemas must validate synchronously`,
    );
  }
  if (result.issues !== undefined) {
    throw new Error(result.issues.map(formatIssue).join("; "), { cause: result.issues });
  }
  return result.value;
};

const toJsonSchema = (schema: StandardSchemaV1): Record<string, unknown> | undefined => {
  const converter = (schema["~standard"] as { jsonSchema?: StandardJsonSchemaConverter })
    .jsonSchema;
  if (converter === undefined) return undefined;
  try {
    return converter.input({ target: "draft-2020-12" });
  } catch {
    return undefined;
  }
};

export const describeStandardSchema = (schema: StandardSchemaV1): JsonSchema =>
  toJsonSchema(schema) ?? true;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const unionBranches = (schema: Record<string, unknown>): unknown[] | undefined => {
  const branches = schema.anyOf ?? schema.oneOf;
  return Array.isArray(branches) ? branches : undefined;
};

const allDefined = <T>(values: (T | undefined)[]): T[] | undefined =>
  values.every((value) => value !== undefined) ? values : undefined;

type Definitions = Record<string, unknown> | undefined;

const resolve = (schema: unknown, definitions: Definitions, depth = 0): unknown => {
  if (!isRecord(schema) || typeof schema.$ref !== "string" || depth > 8) return schema;
  const name = /^#\/\$defs\/([^/]+)$/.exec(schema.$ref)?.[1];
  return name === undefined || definitions?.[name] === undefined
    ? schema
    : resolve(definitions[name], definitions, depth + 1);
};

const withDefinitions = (schema: unknown, definitions: Definitions): JsonSchema =>
  (definitions === undefined || !isRecord(schema)
    ? schema
    : { ...schema, $defs: definitions }) as JsonSchema;

const typeNameValues = (schema: unknown, definitions: Definitions): string[] | undefined => {
  const resolved = resolve(schema, definitions);
  if (!isRecord(resolved)) return undefined;
  if ("const" in resolved) return [String(resolved.const)];
  if (Array.isArray(resolved.enum)) return resolved.enum.map(String);
  const branches = unionBranches(resolved);
  return branches === undefined
    ? undefined
    : allDefined(branches.map((branch) => typeNameValues(branch, definitions)))?.flat();
};

const describeReferences = (
  schema: unknown,
  definitions: Definitions,
): JobTypeReferenceDescription[] | undefined => {
  const resolved = resolve(schema, definitions);
  if (!isRecord(resolved)) return undefined;
  const branches = unionBranches(resolved);
  if (branches !== undefined) {
    return allDefined(branches.map((branch) => describeReferences(branch, definitions)))?.flat();
  }
  const properties = isRecord(resolved.properties) ? resolved.properties : {};
  if (properties.typeName !== undefined) {
    return typeNameValues(properties.typeName, definitions)?.map((typeName) => ({ typeName }));
  }
  if (properties.input !== undefined) {
    return [{ input: withDefinitions(properties.input, definitions) }];
  }
  return undefined;
};

const rootDefinitions = (jsonSchema: Record<string, unknown>): Definitions =>
  isRecord(jsonSchema.$defs) ? jsonSchema.$defs : undefined;

export const describeStandardSchemaReferences = (
  schema: StandardSchemaV1,
): JobTypeReferenceDescription[] | undefined => {
  const jsonSchema = toJsonSchema(schema);
  return jsonSchema === undefined
    ? undefined
    : describeReferences(jsonSchema, rootDefinitions(jsonSchema));
};

export const describeStandardSchemaPositions = (
  schema: StandardSchemaV1,
): { references: JobTypeReferenceDescription[]; rest: boolean }[] | undefined => {
  const root = toJsonSchema(schema);
  if (root === undefined) return undefined;
  const definitions = rootDefinitions(root);
  const jsonSchema = resolve(root, definitions);
  if (!isRecord(jsonSchema) || jsonSchema.type !== "array") return undefined;
  const rest = jsonSchema.items;
  if (!Array.isArray(jsonSchema.prefixItems) && rest === undefined) return undefined;
  const fixed = Array.isArray(jsonSchema.prefixItems) ? jsonSchema.prefixItems : [];
  const positions = [
    ...fixed.map((item) => ({ references: describeReferences(item, definitions), rest: false })),
    ...(rest === undefined || rest === false
      ? []
      : [{ references: describeReferences(rest, definitions), rest: true }]),
  ];
  return positions.every((position) => position.references !== undefined)
    ? (positions as { references: JobTypeReferenceDescription[]; rest: boolean }[])
    : undefined;
};

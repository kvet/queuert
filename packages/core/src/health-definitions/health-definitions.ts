import { isNonNegativeFinite, isPositiveSafeInteger } from "@queuert/helpers/number";

import { DuplicateJobTypeError } from "../errors.ts";
import type { BaseJobTypeDefinitions } from "../job-types/job-type.ts";
import type { JobTypeEntryNames, JobTypeNames } from "../job-types/job-types.resolvers.ts";
import type { JobTypes } from "../job-types/job-types.ts";

/**
 * Health thresholds of one job type. Core stores nothing for them and applies none; consumers such
 * as the dashboard turn them into list and count filters.
 */
export type HealthDefinition = {
  /** Consecutive failures at which a job of the type is failing, a positive integer. */
  minConsecutiveFailures?: number;
  /**
   * For an entry type: milliseconds after its `dueSince` at which a chain of the type that has not
   * completed is overdue. Counts attempts, a failed or reclaimed attempt's backoff, blocked time
   * and time waiting for a worker, but not a deferred start or the wait a `continueWith` with a
   * `schedule` or a reschedule outcome sets.
   */
  chainOverdueMs?: number;
};

/** @internal */
export const healthDefaultSymbol: unique symbol = Symbol("queuert.health-definitions.default");

/** @internal */
export const healthDefinitionsDefinitionsSymbol: unique symbol = Symbol(
  "queuert.health-definitions.definitions",
);

/**
 * Health thresholds by job type name, of one slice or of merged slices, and the `healthDefault` a
 * slice set, carrying the job type definitions they were created for via a phantom symbol property.
 * Reading any job type name returns its thresholds with the `healthDefault` filling the ones its own
 * definition leaves out; `minConsecutiveFailures` is `1` when neither sets it, so every job type is
 * measured for failing.
 *
 * Created via {@link createHealthDefinitions}. Pass an array of slices to consumers such as
 * `createDashboard`, or merge them with {@link mergeHealthDefinitions}; slices must not share job
 * types.
 */
export type HealthDefinitions<
  TJobTypeDefinitions extends BaseJobTypeDefinitions = BaseJobTypeDefinitions,
> = {
  readonly [K in JobTypeNames<TJobTypeDefinitions>]: HealthDefinition & {
    minConsecutiveFailures: number;
  };
} & {
  readonly [healthDefaultSymbol]?: HealthDefinition;
  readonly [healthDefinitionsDefinitionsSymbol]: TJobTypeDefinitions;
};

/** Extract the job type definitions from a {@link HealthDefinitions}. @internal */
export type HealthDefinitionsJobTypeDefinitions<T extends HealthDefinitions> =
  T[typeof healthDefinitionsDefinitionsSymbol];

/**
 * Collect definitions from a tuple of health definition slices as a UNION (4-at-a-time to avoid
 * TS2589).
 *
 * @internal
 */
export type MergedHealthDefinitionsJobTypeDefinitions<T extends readonly HealthDefinitions[]> =
  T extends readonly [
    infer A extends HealthDefinitions,
    infer B extends HealthDefinitions,
    infer C extends HealthDefinitions,
    infer D extends HealthDefinitions,
    ...infer Rest extends readonly HealthDefinitions[],
  ]
    ? | HealthDefinitionsJobTypeDefinitions<A>
      | HealthDefinitionsJobTypeDefinitions<B>
      | HealthDefinitionsJobTypeDefinitions<C>
      | HealthDefinitionsJobTypeDefinitions<D>
      | MergedHealthDefinitionsJobTypeDefinitions<Rest>
    : T extends readonly [
          infer First extends HealthDefinitions,
          ...infer Rest extends readonly HealthDefinitions[],
        ]
      ? HealthDefinitionsJobTypeDefinitions<First> | MergedHealthDefinitionsJobTypeDefinitions<Rest>
      : never;

/** The job type definitions of one slice or of an array of slices. @internal */
export type HealthDefinitionsInputJobTypeDefinitions<T> = T extends readonly HealthDefinitions[]
  ? MergedHealthDefinitionsJobTypeDefinitions<T>
  : T extends HealthDefinitions
    ? HealthDefinitionsJobTypeDefinitions<T>
    : never;

type AllHealthDefinitionKeys<T> = T extends any ? keyof T & string : never;

type AssertNoDuplicateHealthDefinitions<Existing, New, Success> = [
  AllHealthDefinitionKeys<Existing> & AllHealthDefinitionKeys<New>,
] extends [never]
  ? Success
  : `Duplicate job type: ${AllHealthDefinitionKeys<Existing> & AllHealthDefinitionKeys<New>}`;

/**
 * Recursively validate each slice's job types against the accumulated ones (4-at-a-time to avoid
 * TS2589). Flags overlaps at the call signature.
 *
 * @internal
 */
export type ValidatedHealthDefinitionsSlices<
  T extends readonly HealthDefinitions[],
  Acc = Record<never, never>,
> = T extends readonly [
  infer A extends HealthDefinitions,
  infer B extends HealthDefinitions,
  infer C extends HealthDefinitions,
  infer D extends HealthDefinitions,
  ...infer Rest extends readonly HealthDefinitions[],
]
  ? readonly [
      AssertNoDuplicateHealthDefinitions<Acc, A, A>,
      AssertNoDuplicateHealthDefinitions<Acc | A, B, B>,
      AssertNoDuplicateHealthDefinitions<Acc | A | B, C, C>,
      AssertNoDuplicateHealthDefinitions<Acc | A | B | C, D, D>,
      ...ValidatedHealthDefinitionsSlices<Rest, Acc | A | B | C | D>,
    ]
  : T extends readonly [
        infer First extends HealthDefinitions,
        ...infer Rest extends readonly HealthDefinitions[],
      ]
    ? readonly [
        AssertNoDuplicateHealthDefinitions<Acc, First, First>,
        ...ValidatedHealthDefinitionsSlices<Rest, Acc | First>,
      ]
    : readonly [];

/**
 * Job type names in a health definitions input (one slice or an array of slices) that the client
 * doesn't know about. When the client's definitions are widened to `string` keys, returns `never`
 * so the subset check passes trivially.
 *
 * @internal
 */
export type ExtraHealthDefinitionsTypeNames<THealthDefinitionsInput, TClientJobTypeDefinitions> =
  Exclude<
    AllHealthDefinitionKeys<HealthDefinitionsInputJobTypeDefinitions<THealthDefinitionsInput>>,
    AllHealthDefinitionKeys<TClientJobTypeDefinitions>
  >;

/**
 * Validate a health definitions input (one slice or an array of slices): slices of a fixed-length
 * array must not share job types.
 *
 * @internal
 */
export type ValidatedHealthDefinitionsInput<T> = T extends readonly HealthDefinitions[]
  ? number extends T["length"]
    ? T
    : ValidatedHealthDefinitionsSlices<T> & T
  : T;

/**
 * Define the health thresholds of a job type slice, typed against the slice's job types:
 * `chainOverdueMs` is accepted only on entry types. Pass the result, or an array of slices, to the
 * consumers that read them, such as `createDashboard`.
 *
 * `healthDefault` holds the thresholds of every job type, in any slice, that its own definition
 * leaves out; it defaults to `{ minConsecutiveFailures: 1 }`. Slices that set it must agree.
 *
 * @example
 * const orderHealth = createHealthDefinitions({
 *   jobTypes: orderJobTypes,
 *   healthDefault: { minConsecutiveFailures: 2 },
 *   definitions: {
 *     "orders.place-order": { minConsecutiveFailures: 3, chainOverdueMs: 10 * 60_000 },
 *     "orders.confirm-order": { minConsecutiveFailures: 5 },
 *   },
 * });
 *
 * @throws TypeError if a `minConsecutiveFailures` is not a positive integer or a `chainOverdueMs` is
 * not a finite non-negative number, in `definitions` or in `healthDefault`.
 * @experimental
 */
type RawHealthDefinitions = Record<string, HealthDefinition> & {
  [healthDefaultSymbol]?: HealthDefinition;
};

const rawHealthDefinitions = new WeakMap<object, RawHealthDefinitions>();

const toHealthDefinitions = (raw: RawHealthDefinitions): HealthDefinitions => {
  const healthDefault = raw[healthDefaultSymbol];
  const healthDefinitions = new Proxy(raw, {
    get: (target, key) => {
      if (typeof key !== "string") return Reflect.get(target, key);
      const definition = Object.hasOwn(target, key) ? target[key] : undefined;
      const chainOverdueMs = definition?.chainOverdueMs ?? healthDefault?.chainOverdueMs;
      return {
        minConsecutiveFailures:
          definition?.minConsecutiveFailures ?? healthDefault?.minConsecutiveFailures ?? 1,
        ...(chainOverdueMs === undefined ? {} : { chainOverdueMs }),
      };
    },
  });
  rawHealthDefinitions.set(healthDefinitions, raw);
  return healthDefinitions as unknown as HealthDefinitions;
};

export const createHealthDefinitions = <
  TJobTypeDefinitions extends BaseJobTypeDefinitions,
  TExternalJobTypeDefinitions extends BaseJobTypeDefinitions,
>(options: {
  jobTypes: JobTypes<TJobTypeDefinitions, TExternalJobTypeDefinitions>;
  healthDefault?: HealthDefinition;
  definitions: {
    [K in JobTypeNames<TJobTypeDefinitions>]?: K extends JobTypeEntryNames<TJobTypeDefinitions>
      ? HealthDefinition
      : Omit<HealthDefinition, "chainOverdueMs"> & { chainOverdueMs?: never };
  };
}): HealthDefinitions<TJobTypeDefinitions> => {
  const definitions = options.definitions as Record<string, HealthDefinition | undefined>;
  const violations = [
    ...Object.entries(definitions).map(
      ([typeName, definition]) => [`definitions["${typeName}"]`, definition] as const,
    ),
    ["healthDefault", options.healthDefault] as const,
  ].flatMap(([path, definition]) => [
    ...(definition?.minConsecutiveFailures === undefined ||
    isPositiveSafeInteger(definition.minConsecutiveFailures)
      ? []
      : [
          `${path}.minConsecutiveFailures must be a positive integer (got ${String(definition.minConsecutiveFailures)})`,
        ]),
    ...(definition?.chainOverdueMs === undefined || isNonNegativeFinite(definition.chainOverdueMs)
      ? []
      : [
          `${path}.chainOverdueMs must be a non-negative finite number (got ${String(definition.chainOverdueMs)})`,
        ]),
  ]);
  if (violations.length > 0) {
    throw new TypeError(
      `createHealthDefinitions: invalid configuration:\n${violations.map((v) => `  - ${v}`).join("\n")}`,
    );
  }
  return toHealthDefinitions({
    ...Object.fromEntries(
      Object.entries(definitions).flatMap(([typeName, definition]) =>
        definition === undefined ? [] : [[typeName, { ...definition }]],
      ),
    ),
    ...(options.healthDefault === undefined
      ? {}
      : { [healthDefaultSymbol]: { ...options.healthDefault } }),
  }) as unknown as HealthDefinitions<TJobTypeDefinitions>;
};

/**
 * Merge the health definitions of several slices into one; a single slice passes through.
 *
 * Slices must not share job types: an overlap is a type error when the array's length is known at
 * compile time.
 *
 * @throws DuplicateJobTypeError if two slices define the same job type.
 * @throws TypeError if two slices set different `healthDefault`s.
 * @experimental
 */
export const mergeHealthDefinitions = <
  const TSlices extends HealthDefinitions | readonly HealthDefinitions[],
>(
  slices: ValidatedHealthDefinitionsInput<TSlices> & TSlices,
): HealthDefinitions<
  HealthDefinitionsInputJobTypeDefinitions<TSlices> & BaseJobTypeDefinitions
> => {
  type Merged = HealthDefinitions<
    HealthDefinitionsInputJobTypeDefinitions<TSlices> & BaseJobTypeDefinitions
  >;
  if (!Array.isArray(slices)) return slices as unknown as Merged;
  const merged: RawHealthDefinitions = {};
  const duplicates: string[] = [];
  for (const sliceDefinitions of slices as unknown as readonly HealthDefinitions[]) {
    const slice = rawHealthDefinitions.get(sliceDefinitions)!;
    for (const [typeName, definition] of Object.entries(slice)) {
      if (Object.hasOwn(merged, typeName)) duplicates.push(typeName);
      merged[typeName] = definition;
    }
    const healthDefault = slice[healthDefaultSymbol];
    if (healthDefault === undefined) continue;
    const mergedDefault = merged[healthDefaultSymbol];
    if (
      mergedDefault !== undefined &&
      (mergedDefault.minConsecutiveFailures !== healthDefault.minConsecutiveFailures ||
        mergedDefault.chainOverdueMs !== healthDefault.chainOverdueMs)
    ) {
      throw new TypeError(
        `Slices set different healthDefaults: ${JSON.stringify(mergedDefault)} and ${JSON.stringify(healthDefault)}`,
      );
    }
    merged[healthDefaultSymbol] = healthDefault;
  }
  if (duplicates.length > 0) {
    throw new DuplicateJobTypeError(`Duplicate health definitions: ${duplicates.join(", ")}`, {
      duplicateTypeNames: duplicates,
    });
  }
  return toHealthDefinitions(merged) as unknown as Merged;
};

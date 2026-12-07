const typedSymbol: unique symbol = Symbol.for("queuert.typed");

/** A type carried by a value in a job type definition, created by {@link typed}. */
export type Typed<T> = { readonly [typedSymbol]: T };

const typedValue: Typed<never> = Object.freeze({ [typedSymbol]: undefined as never });

/**
 * Stand in a job type definition for a type that only TypeScript checks: a job type's `input`,
 * `output`, `continueWith` and `blockers`, or the slices a definition references with `external`.
 *
 * @example
 * defineJobTypes({
 *   "send-email": {
 *     entry: true,
 *     input: typed<{ to: string }>(),
 *     output: typed<{ sent: true }>(),
 *   },
 * });
 */
export const typed = <T>(): Typed<T> => typedValue;

export const isTyped = (value: unknown): value is Typed<unknown> =>
  typeof value === "object" && value !== null && typedSymbol in value;

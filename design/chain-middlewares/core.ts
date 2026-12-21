/* dev's `queuert` as the slices see it, declarations only. */

export type Mode = "sync" | "async";
export type ModeResult<TMode extends Mode, T> = TMode extends "sync" ? T : Promise<T>;

declare const typedBrand: unique symbol;
export type Typed<T> = { readonly [typedBrand]: T };
export declare const typed: <T>() => Typed<T>;

export type Schedule = { at: Date } | { afterMs: number };

declare const txContextBrand: unique symbol;
export type StateAdapter<TTxContext extends object, TMode extends Mode> = {
  readonly mode: TMode;
  readonly [txContextBrand]: TTxContext;
  withTransaction: <T>(fn: (txCtx: TTxContext) => ModeResult<TMode, T>) => ModeResult<TMode, T>;
};
export type AnyStateAdapter = StateAdapter<any, Mode>;
export type TxContextOf<T> = T extends StateAdapter<infer TTxContext, Mode> ? TTxContext : never;
export type ModeOf<T> = T extends StateAdapter<any, infer TMode> ? TMode : never;

/** dev's PostgreSQL pool context, for the use cases. */
export type PgTxContext = {
  poolClient: { query: <T>(sql: string, params?: unknown[]) => Promise<{ rows: T[] }> };
};

export type JobStatus = "blocked" | "pending" | "running" | "completed";

/** `TPending`: fields a later slice adds to a pending chain. */
export type Chain<
  TTypeName extends string = string,
  TInput = unknown,
  TOutput = unknown,
  TPending = {},
> = {
  id: string;
  typeName: TTypeName;
  input: TInput;
  priority: number;
  dueSince: Date;
  createdAt: Date;
} & (
  | ({ status: "pending" } & TPending)
  | { status: "running" }
  | { status: "completed"; output: TOutput; completedAt: Date }
);

export type EntryTypes = Record<string, { input: unknown; output: unknown }>;

export type Client<
  TTypes extends EntryTypes,
  TStateAdapter extends AnyStateAdapter,
  TPending = {},
> = {
  getChains: (
    options: { ids: string[]; lock?: "exclusive" } & Partial<TxContextOf<TStateAdapter>>,
  ) => ModeResult<ModeOf<TStateAdapter>, (Chain<string, unknown, unknown, TPending> | undefined)[]>;
  setChainPriorities: (
    options: { items: { id: string; priority: number }[] } & TxContextOf<TStateAdapter>,
  ) => ModeResult<ModeOf<TStateAdapter>, Chain<string, unknown, unknown, TPending>[]>;
  createChain: <T extends keyof TTypes & string>(
    options: {
      typeName: T;
      input: TTypes[T]["input"];
      priority?: number;
      schedule?: Schedule;
    } & TxContextOf<TStateAdapter>,
  ) => ModeResult<
    ModeOf<TStateAdapter>,
    Chain<T, TTypes[T]["input"], TTypes[T]["output"], TPending>
  >;
};

/** dev's `@queuert/sync-async`: a generator written once runs in the caller's mode. */
export declare function syncAsync<TArgs extends unknown[], T>(
  fn: (...args: TArgs) => Generator<unknown, T, unknown>,
): (...args: TArgs) => ModeResult<Mode, T>;
export declare function step<T>(value: T | Promise<T>): Generator<unknown, T, unknown>;

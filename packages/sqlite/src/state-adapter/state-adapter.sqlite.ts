import { createLatch } from "@queuert/helpers/latch";
import {
  type MaybePromise,
  type ModeResult,
  type SyncAsync,
  syncAsync,
  type Mode,
  step,
} from "@queuert/sync-async";
import {
  type DataType,
  type InferColumns,
  type InferParams,
  type MigrationResult,
  type TypedSql,
  createTemplateApplier,
  createTemplateCache,
  extractColumnTypes,
  extractParamTypes,
  sql,
  t,
  validateSqlIdentifier,
} from "@queuert/typed-sql";
import {
  chainPriorityLevels,
  type ChainPriority,
  type BaseTxContext,
  SchemaFencedError,
  type StateAdapter,
  type StateChain,
  type StateChainFilter,
  type StateChainInfo,
  type StateChainStatus,
  type StateCount,
  type StateDependentJob,
  type StateJob,
  type StateJobFilter,
  type StateJobInfo,
  type StateJobStatus,
  type StateWorkerInfo,
} from "queuert";
import {
  decodeIdCursor,
  decodeTimestampWithIdCursor,
  encodeCursor,
  resolveStateAdapterConfig,
} from "queuert/internal";

import { takeWriteLockStatement } from "../migration-store/migration-store.sqlite.ts";
import type {
  ProviderMode,
  ProviderTxContext,
  SqliteStateProvider,
} from "../state-provider/state-provider.sqlite.ts";
import { migrateSchemaToLatest } from "./state-schema.migrations.sqlite.ts";
import { SCHEMA_VERSION } from "./state-schema.sqlite.ts";

type UUID = ReturnType<typeof crypto.randomUUID>;

const jobColumns = [
  "created_at",
  "scheduled_at",
  "completed_at",
  "last_attempt_at",
  "attempt_at",
  "chain_completed_at",
  "chain_due_since",
  "chain_index",
  "attempt",
  "consecutive_failures",
  "id",
  "chain_id",
  "continued_to_id",
  "chain_tail_id",
  "status",
  "chain_status",
  "type_name",
  "completed_by",
  "attempt_by",
  "attempt_token",
  "chain_identity_key",
  "chain_trace_context",
  "trace_context",
  "last_attempt_error",
  "last_reschedule_reason",
  "input",
  "output",
  "blocking",
  "priority",
] as const;

const jobColumnsSelect = (alias: string): string =>
  jobColumns.map((c) => `${alias}.${c}`).join(", ");

const jobColumnsPrefixedSelect = (alias: string, prefix: string): string =>
  jobColumns.map((c) => `${alias}.${c} AS ${prefix}${c}`).join(", ");

const chainColumnsSelect = (alias: string): string =>
  [
    `${alias}.type_name AS c_type_name`,
    `${alias}.chain_status AS c_status`,
    `${alias}.created_at AS c_created_at`,
    `${alias}.chain_completed_at AS c_completed_at`,
    `${alias}.chain_due_since AS c_due_since`,
    `${alias}.chain_identity_key AS c_identity_key`,
    `${alias}.chain_trace_context AS c_trace_context`,
  ].join(", ");

const chainColumnsReturning = (rowRef: string): string =>
  [
    ["type_name", "c_type_name"],
    ["chain_status", "c_status"],
    ["created_at", "c_created_at"],
    ["chain_completed_at", "c_completed_at"],
    ["chain_due_since", "c_due_since"],
    ["chain_identity_key", "c_identity_key"],
    ["chain_trace_context", "c_trace_context"],
  ]
    .map(
      ([column, alias]) =>
        `CASE WHEN ${rowRef}.id = ${rowRef}.chain_id THEN ${rowRef}.${column} ELSE (SELECT h.${column} FROM {{table_prefix}}job h WHERE h.id = ${rowRef}.chain_id) END AS ${alias}`,
    )
    .join(", ");

const chainMembers = (alias: string): string =>
  `((${alias}.id = ? AND ${alias}.chain_index = 0) OR (${alias}.chain_id = ? AND ${alias}.chain_index > 0))`;

const tailJoin = (headAlias: string): string => `
LEFT JOIN {{table_prefix}}job AS tail_job
  ON tail_job.id = ${headAlias}.chain_tail_id
  AND tail_job.chain_index > 0`;

const capCount = (count: number, countCap: number): StateCount => ({
  count: Math.min(count, countCap),
  hasMore: count > countCap,
});

const jobStatusConditions: Record<StateJobStatus, string> = {
  blocked: "j.status = 'blocked'",
  pending: "j.status = 'pending'",
  running: "j.status = 'running'",
  completed: "j.status = 'completed'",
};
const chainStatusConditions: Record<StateChainStatus, string> = {
  pending: "head_job.chain_status = 'pending'",
  running: "head_job.chain_status = 'running'",
  completed: "head_job.chain_status = 'completed'",
};
const idDataType = t.string();

const dbJobColumns = {
  id: idDataType,
  type_name: t.string(),
  chain_id: idDataType,
  chain_index: t.number(),
  continued_to_id: t["string?"](),
  chain_tail_id: t["string?"](),
  input: t["string?"](),
  output: t["string?"](),
  status: t.string(),
  created_at: t.string(),
  scheduled_at: t.string(),
  completed_at: t["string?"](),
  completed_by: t["string?"](),
  attempt: t.number(),
  consecutive_failures: t.number(),
  last_attempt_at: t["string?"](),
  last_attempt_error: t["string?"](),
  last_reschedule_reason: t["string?"](),
  attempt_at: t["string?"](),
  attempt_by: t["string?"](),
  attempt_token: t["string?"](),
  chain_status: t["string?"](),
  chain_completed_at: t["string?"](),
  chain_identity_key: t["string?"](),
  chain_due_since: t["string?"](),
  chain_trace_context: t["string?"](),
  trace_context: t["string?"](),
  blocking: t.number(),
  priority: t.number(),
} as const;

const dbChainColumns = {
  c_type_name: t["string?"](),
  c_status: t["string?"](),
  c_created_at: t["string?"](),
  c_completed_at: t["string?"](),
  c_identity_key: t["string?"](),
  c_due_since: t["string?"](),
  c_trace_context: t["string?"](),
} as const;

const dbWorkerColumns = {
  id: t.string(),
  type_names: t.string(),
  concurrency: t.number(),
  started_at: t.string(),
  lease_until: t.string(),
  token: t.string(),
  expired: t.number(),
} as const;

const dbChainRowColumns = {
  ...dbJobColumns,
  tail_id: t["string?"](),
  tail_type_name: t["string?"](),
  tail_chain_id: t["string?"](),
  tail_chain_index: t["number?"](),
  tail_continued_to_id: t["string?"](),
  tail_chain_tail_id: t["string?"](),
  tail_input: t["string?"](),
  tail_output: t["string?"](),
  tail_status: t["string?"](),
  tail_created_at: t["string?"](),
  tail_scheduled_at: t["string?"](),
  tail_completed_at: t["string?"](),
  tail_completed_by: t["string?"](),
  tail_attempt: t["number?"](),
  tail_consecutive_failures: t["number?"](),
  tail_last_attempt_at: t["string?"](),
  tail_last_attempt_error: t["string?"](),
  tail_last_reschedule_reason: t["string?"](),
  tail_attempt_at: t["string?"](),
  tail_attempt_by: t["string?"](),
  tail_attempt_token: t["string?"](),
  tail_chain_status: t["string?"](),
  tail_chain_completed_at: t["string?"](),
  tail_chain_identity_key: t["string?"](),
  tail_chain_due_since: t["string?"](),
  tail_chain_trace_context: t["string?"](),
  tail_trace_context: t["string?"](),
  tail_blocking: t["number?"](),
  tail_priority: t["number?"](),
} as const;

const dbBlockerColumns = {
  blocker_job_id: idDataType,
  blocker_chain_id: idDataType,
  blocker_index: t.number(),
  blocker_trace_context: t["string?"](),
} as const;

type DbJob = InferColumns<typeof dbJobColumns>;
type DbChainColumns = InferColumns<typeof dbChainColumns>;
type DbWorker = InferColumns<typeof dbWorkerColumns>;
type DbChainRow = InferColumns<typeof dbChainRowColumns>;

const pendingLevels = `pending_levels(type_name, batch_limit, priority) AS (
  SELECT t.key, t.value, (
    SELECT p.priority FROM {{table_prefix}}job AS p INDEXED BY {{table_prefix}}job_pending_idx
    WHERE p.type_name = t.key AND p.status = 'pending'
    ORDER BY p.priority DESC
    LIMIT 1
  )
  FROM json_each(?) AS t
  UNION ALL
  SELECT l.type_name, l.batch_limit, (
    SELECT p.priority FROM {{table_prefix}}job AS p INDEXED BY {{table_prefix}}job_pending_idx
    WHERE p.type_name = l.type_name AND p.status = 'pending' AND p.priority < l.priority
    ORDER BY p.priority DESC
    LIMIT 1
  )
  FROM pending_levels AS l
  WHERE l.priority IS NOT NULL
)`;

const FENCE_GUARD = "NOT EXISTS (SELECT 1 FROM {{fence_table}} WHERE 1 = 0)";

const isoToSqlite = (iso: string): string => iso.replace("T", " ").replace("Z", "");

const chainOrderColumns = {
  createdAt: "created_at",
  completedAt: "chain_completed_at",
  dueSince: "chain_due_since",
} as const;

const jobOrderColumns = {
  createdAt: "created_at",
  scheduledAt: "scheduled_at",
  completedAt: "completed_at",
  attemptAt: "attempt_at",
} as const;

const jobFilterConditions = (
  { typeName, status, minConsecutiveFailures, orderBy, from, to }: StateJobFilter,
  cursorCondition?: { sql: string; params: unknown[]; paramTypes: DataType[] },
): { sql: string; params: unknown[]; paramTypes: DataType[] } => {
  const column = jobOrderColumns[orderBy];
  const conditions: string[] = [];
  const params: unknown[] = [];
  const paramTypes: DataType[] = [];
  if (status !== undefined) conditions.push(jobStatusConditions[status]);
  conditions.push("j.type_name = ?");
  params.push(typeName);
  paramTypes.push(t.string());
  if (minConsecutiveFailures !== undefined) {
    conditions.push("j.consecutive_failures > 0 AND j.consecutive_failures >= ?");
    params.push(minConsecutiveFailures);
    paramTypes.push(t.number());
  }
  if (from) {
    conditions.push(`j.${column} >= ?`);
    params.push(isoToSqlite(from.toISOString()));
    paramTypes.push(t.string());
  }
  if (to) {
    conditions.push(`j.${column} <= ?`);
    params.push(isoToSqlite(to.toISOString()));
    paramTypes.push(t.string());
  }
  if (cursorCondition) {
    conditions.push(cursorCondition.sql);
    params.push(...cursorCondition.params);
    paramTypes.push(...cursorCondition.paramTypes);
  }
  return {
    sql: `FROM {{table_prefix}}job j WHERE ${conditions.join(" AND ")}`,
    params,
    paramTypes,
  };
};

const chainFilterConditions = (
  { typeName, blocking, status, orderBy, from, to }: StateChainFilter,
  cursorCondition?: { sql: string; params: unknown[]; paramTypes: DataType[] },
): { sql: string; params: unknown[]; paramTypes: DataType[] } => {
  const column = chainOrderColumns[orderBy];
  const conditions: string[] = ["head_job.chain_index = 0"];
  const params: unknown[] = [];
  const paramTypes: DataType[] = [];
  if (status !== undefined) conditions.push(chainStatusConditions[status]);
  else if (orderBy === "dueSince") conditions.push("head_job.chain_status <> 'completed'");
  conditions.push("head_job.type_name = ?");
  params.push(typeName);
  paramTypes.push(t.string());
  if (blocking !== undefined) conditions.push(`head_job.blocking = ${blocking ? 1 : 0}`);
  if (from) {
    conditions.push(`head_job.${column} >= ?`);
    params.push(isoToSqlite(from.toISOString()));
    paramTypes.push(t.string());
  }
  if (to) {
    conditions.push(`head_job.${column} <= ?`);
    params.push(isoToSqlite(to.toISOString()));
    paramTypes.push(t.string());
  }
  if (cursorCondition) {
    conditions.push(cursorCondition.sql);
    params.push(...cursorCondition.params);
    paramTypes.push(...cursorCondition.paramTypes);
  }
  return {
    sql: `FROM {{table_prefix}}job AS head_job WHERE ${conditions.join(" AND ")}`,
    params,
    paramTypes,
  };
};

const parseJson = (value: string | null): unknown => {
  if (value === null) return null;
  try {
    return JSON.parse(value);
  } catch {
    return value;
  }
};

const sqliteDate = (value: string): Date => new Date(value + "Z");

const mapDbJobToStateJob = (row: DbJob): StateJobInfo => ({
  id: row.id,
  typeName: row.type_name,
  chainId: row.chain_id,
  chainIndex: row.chain_index,
  continuedToId: row.continued_to_id,
  input: parseJson(row.input),
  output: parseJson(row.output),
  status: row.status as StateJobStatus,
  createdAt: sqliteDate(row.created_at),
  scheduledAt: sqliteDate(row.scheduled_at),
  completedAt: row.completed_at ? sqliteDate(row.completed_at) : null,
  completedBy: row.completed_by,
  attempt: row.attempt,
  consecutiveFailures: row.consecutive_failures,
  priority: row.priority as ChainPriority,
  lastAttemptAt: row.last_attempt_at ? sqliteDate(row.last_attempt_at) : null,
  lastAttemptError: row.last_attempt_error,
  lastRescheduleReason: row.last_reschedule_reason,
  attemptAt: row.attempt_at ? sqliteDate(row.attempt_at) : null,
  attemptBy: row.attempt_by,
  attemptToken: row.attempt_token,
  traceContext: row.trace_context,
});

const mapDbHeadToStateChain = (head: DbJob): StateChainInfo => ({
  id: head.id,
  typeName: head.type_name,
  status: head.chain_status as StateChainStatus,
  identityKey: head.chain_identity_key,
  createdAt: sqliteDate(head.created_at),
  dueSince: sqliteDate(head.chain_due_since ?? head.created_at),
  completedAt: head.chain_completed_at ? sqliteDate(head.chain_completed_at) : null,
  traceContext: head.chain_trace_context,
});

const mapDbChainColumns = (chainId: string, row: DbChainColumns): StateChainInfo => ({
  id: chainId,
  typeName: row.c_type_name!,
  status: row.c_status as StateChainStatus,
  identityKey: row.c_identity_key,
  createdAt: sqliteDate(row.c_created_at!),
  dueSince: sqliteDate(row.c_due_since ?? row.c_created_at!),
  completedAt: row.c_completed_at ? sqliteDate(row.c_completed_at) : null,
  traceContext: row.c_trace_context,
});

const mapDbJobRowToStateJob = (row: DbJob & DbChainColumns): StateJob => ({
  ...mapDbJobToStateJob(row),
  chain: mapDbChainColumns(row.chain_id, row),
});

const mapDbWorkerToStateWorkerInfo = (row: DbWorker): StateWorkerInfo => ({
  id: row.id,
  typeNames: JSON.parse(row.type_names) as string[],
  concurrency: row.concurrency,
  startedAt: sqliteDate(row.started_at),
  leaseUntil: sqliteDate(row.lease_until),
  token: row.token,
  expired: row.expired === 1,
});

const mapDbChainRowToTailJob = (row: DbChainRow): DbJob | undefined =>
  row.tail_id
    ? (Object.fromEntries(jobColumns.map((column) => [column, row[`tail_${column}`]])) as DbJob)
    : undefined;

const mapDbChainRowToStateChain = (row: DbChainRow): StateChain => {
  const tailJob = mapDbChainRowToTailJob(row);
  return {
    ...mapDbHeadToStateChain(row),
    head: mapDbJobToStateJob(row),
    tail: tailJob ? mapDbJobToStateJob(tailJob) : undefined,
  };
};

type SqliteStateAdapterOptions<TStateProvider, TJobId extends string, TWorkerId extends string> = {
  /** SQLite state provider wrapping the database connection. */
  stateProvider: TStateProvider;
  /** Prefix for all table names. @defaultValue `"queuert_"` */
  tablePrefix?: string;
  /** SQL type of the job ID columns. @defaultValue `"TEXT"` */
  jobIdType?: string;
  /** SQL type for the worker ID columns. @defaultValue `"TEXT"` */
  workerIdType?: string;
  /**
   * Function to generate new job IDs. Must return unique values — collisions
   * are a hard error (the unique constraint rejects duplicates).
   *
   * @defaultValue `() => crypto.randomUUID()`
   */
  generateJobId?: () => TJobId;
  /**
   * Predicate returning `true` if the ID is acceptable. Core runs it on both generated
   * and caller-supplied IDs before writing; failures throw `InvalidJobIdError`.
   */
  validateJobId?: (id: TJobId) => boolean;
  /**
   * Function to generate the worker ID of a worker runner created without a `workerId`.
   * Called once per worker runner, which keeps the ID across restarts. Must return a new ID
   * on every call.
   *
   * @defaultValue `() => crypto.randomUUID()`
   */
  generateWorkerId?: () => TWorkerId;
  /**
   * Predicate returning `true` if the worker ID is acceptable. Core runs it on both generated
   * and caller-supplied worker IDs when the worker runner is created; failures throw
   * `InvalidWorkerIdError`.
   */
  validateWorkerId?: (id: TWorkerId) => boolean;
  /**
   * Most blocker chains a single job may declare. Declaring more throws
   * `JobBlockerLimitExceededError` before any state is written.
   *
   * @defaultValue `100`
   */
  maxBlockersPerJob?: number;
  /**
   * Count at which `countChains`, `countJobs`, `countWorkers` and `countWorkerJobs` stop counting
   * a filter and report `hasMore: true`. Higher values cost a longer index scan per count.
   *
   * @defaultValue `10_000`
   */
  countCap?: number;
};

/**
 * Create a state adapter backed by SQLite 3.42+. Returns the adapter with a `migrateToLatest()`
 * method for schema migrations. The adapter follows the provider's mode.
 *
 * - Over a {@link SqliteStateProvider} it returns a {@link SqliteStateAdapter}. Transactions you
 *   pass to `applyJobOutcome` or to client methods must be serialized with the provider's
 *   `withTransaction`, for example by holding the same `AsyncRwLock` write lock.
 * - Over a {@link SqliteStateProvider} with `sync: true` it returns a `"sync"`
 *   {@link SqliteStateAdapter}, and every method, `migrateToLatest` included, returns its result
 *   directly. Pass `applyJobOutcome` and client methods the driver's own synchronous transaction;
 *   no lock is needed.
 *
 * The result's type follows the provider's type: type a synchronous provider as
 * `SqliteStateProvider<TTxContext, "sync">`, since a provider object whose `sync` is typed as
 * `boolean` gives an adapter typed for either mode.
 *
 * @param options - SQLite state adapter configuration.
 * @throws Error if `tablePrefix`, `jobIdType` or `workerIdType` is not a valid SQL identifier.
 */
export function createSqliteStateAdapter<
  TStateProvider extends
    | SqliteStateProvider<any, "sync">
    | SqliteStateProvider<any>
    | SqliteStateProvider<any, Mode>,
  TJobId extends string = UUID,
  TWorkerId extends string = UUID,
>(
  options: SqliteStateAdapterOptions<TStateProvider, TJobId, TWorkerId>,
): SqliteStateAdapter<
  ProviderTxContext<TStateProvider>,
  TJobId,
  TWorkerId,
  ProviderMode<TStateProvider>
>;
export function createSqliteStateAdapter<
  TTxContext extends BaseTxContext,
  TJobId extends string,
  TWorkerId extends string,
>({
  stateProvider,
  tablePrefix = "queuert_",
  jobIdType = "TEXT",
  workerIdType = "TEXT",
  generateJobId: generateJobIdOption,
  validateJobId: validateJobIdOption,
  generateWorkerId: generateWorkerIdOption,
  validateWorkerId: validateWorkerIdOption,
  maxBlockersPerJob: maxBlockersPerJobOption,
  countCap: countCapOption,
}: SqliteStateAdapterOptions<SqliteStateProvider<TTxContext, Mode>, TJobId, TWorkerId>):
  | SqliteStateAdapter<TTxContext, TJobId, TWorkerId>
  | SqliteStateAdapter<TTxContext, TJobId, TWorkerId, "sync"> {
  validateSqlIdentifier(tablePrefix, "tablePrefix");
  validateSqlIdentifier(jobIdType, "jobIdType");
  validateSqlIdentifier(workerIdType, "workerIdType");

  const closed = createLatch();

  const config = resolveStateAdapterConfig<TJobId, TWorkerId>({
    generateJobId: generateJobIdOption,
    validateJobId: validateJobIdOption,
    generateWorkerId: generateWorkerIdOption,
    validateWorkerId: validateWorkerIdOption,
    maxBlockersPerJob: maxBlockersPerJobOption,
    countCap: countCapOption,
  });
  const { countCap } = config;

  const fenceTable = `${tablePrefix}schema_fence_v${SCHEMA_VERSION}`;
  const applyTemplate = createTemplateApplier(
    {
      table_prefix: tablePrefix,
      job_id_type: jobIdType,
      worker_id_type: workerIdType,
      fence_table: fenceTable,
      migration_table: `${tablePrefix}migration`,
      write_lock_table: `${tablePrefix}write_lock`,
    },
    {
      job_columns: jobColumnsSelect,
      job_columns_prefixed: jobColumnsPrefixedSelect,
      chain_columns: chainColumnsSelect,
    },
  );

  const templateCache = createTemplateCache();

  const sync = stateProvider.sync === true;
  const pick = <TArgs extends unknown[], TResult>(
    body: SyncAsync<TArgs, TResult>,
  ): ((...args: TArgs) => MaybePromise<TResult>) => (sync ? body.sync : body.async);

  const fencedError = (error: unknown): unknown => {
    const classified = stateProvider.classifyError({ error });
    if (
      classified?.kind === "undefined_table" &&
      classified.tableName.toLowerCase() === fenceTable.toLowerCase()
    ) {
      return new SchemaFencedError(
        `Write fenced: the schema has no write fence of version ${SCHEMA_VERSION}. A newer schema dropped it, or migrateToLatest() has not run yet`,
        { codeVersion: SCHEMA_VERSION, cause: error },
      );
    }
    return error;
  };
  const executeSql = syncAsync(function* (
    args: Parameters<SqliteStateProvider<TTxContext, Mode>["executeSql"]>[0],
  ) {
    try {
      return yield* step(stateProvider.executeSql(args));
    } catch (error) {
      // oxlint-disable-next-line typescript/only-throw-error -- rethrows the driver's error unless it is the fence's
      throw fencedError(error);
    }
  });

  const prepared = <
    const TParams extends readonly DataType[] = readonly [],
    const TColumns extends Record<string, DataType> = Record<string, never>,
  >(
    id: string,
    text: string,
    types: { params?: TParams; columns?: TColumns; readOnly?: boolean } = {},
  ): TypedSql<TParams, TColumns> =>
    templateCache.getOrCompute(id, () => applyTemplate(sql(text, { id, ...types })));

  const dynamic = <const TColumns extends Record<string, DataType>>(
    text: string,
    types: { params: DataType[]; columns: TColumns; readOnly: boolean },
  ): TypedSql<DataType[], TColumns> => applyTemplate(sql(text, types));

  const execute = <TParams extends readonly DataType[], TColumns extends Record<string, DataType>>(
    txCtx: TTxContext | undefined,
    typedSql: TypedSql<TParams, TColumns>,
    params?: InferParams<TParams>,
  ): MaybePromise<InferColumns<TColumns>[]> =>
    pick(executeSql)({
      txCtx,
      id: typedSql.id,
      sql: typedSql.sql,
      params: (params ?? []) as unknown[],
      paramTypes: extractParamTypes(typedSql.params),
      columnTypes: extractColumnTypes(typedSql.columns),
      readOnly: typedSql.readOnly,
    }) as MaybePromise<InferColumns<TColumns>[]>;

  const takeWriteLock = (txCtx: TTxContext): MaybePromise<unknown> =>
    execute(
      txCtx,
      templateCache.getOrCompute("takeWriteLock", () => applyTemplate(takeWriteLockStatement)),
    );

  const close = syncAsync(function* () {
    if (!closed.trip()) return;
    yield* step(stateProvider.close?.());
  });

  const adapter: Omit<StateAdapter<TTxContext, TJobId, TWorkerId, Mode>, "sync" | "close"> & {
    migrateToLatest: () => MaybePromise<MigrationResult>;
  } = {
    config,

    // oxlint-disable-next-line typescript/unbound-method -- a provider's methods don't use `this`; SqliteStateProvider<…, Mode> declares them as methods only so that both provider modes are assignable to it
    withTransaction: stateProvider.withTransaction,

    // oxlint-disable-next-line typescript/unbound-method -- a provider's methods don't use `this`; SqliteStateProvider<…, Mode> declares them as methods only so that both provider modes are assignable to it
    getTransaction: stateProvider.getTransaction,

    onTransactionCommit: (txCtx, callback) => {
      stateProvider.onTransactionCommit(txCtx, callback);
    },

    onTransactionRollback: (txCtx, callback) => {
      stateProvider.onTransactionRollback(txCtx, callback);
    },

    getChains: pick(
      syncAsync(function* ({
        txCtx,
        chainIds,
        lock,
      }: {
        txCtx?: TTxContext;
        chainIds: TJobId[];
        lock?: "exclusive";
      }) {
        if (chainIds.length === 0) return [];
        const idsJson = JSON.stringify(chainIds);
        if (lock === "exclusive" && txCtx) {
          yield* step(takeWriteLock(txCtx));
        }
        const rows = yield* step(
          execute(
            txCtx,
            prepared(
              "getChains",
              `
SELECT
  {{job_columns:head_job}},
  {{job_columns_prefixed:tail_job:tail_}}
FROM {{table_prefix}}job AS head_job${tailJoin("head_job")}
WHERE head_job.id IN (SELECT value FROM json_each(?))
  AND head_job.chain_index = 0
ORDER BY head_job.id
`,
              { params: [t.string()], columns: { ...dbChainRowColumns }, readOnly: true },
            ),
            [idsJson],
          ),
        );
        const byId = new Map(rows.map((row) => [row.id, row]));
        return chainIds.map((chainId) => {
          const row = byId.get(chainId);
          return row ? mapDbChainRowToStateChain(row) : undefined;
        });
      }),
    ),

    getChainTails: pick(
      syncAsync(function* (params: Parameters<typeof adapter.getChains>[0]) {
        const chains = yield* step(adapter.getChains(params));
        return chains.map((view): StateJob | undefined => {
          if (view === undefined) return undefined;
          const { head, tail, ...chain } = view;
          return { ...(tail ?? head), chain };
        });
      }),
    ),

    getJobs: pick(
      syncAsync(function* ({
        txCtx,
        jobIds,
        lock,
      }: {
        txCtx?: TTxContext;
        jobIds: TJobId[];
        lock?: "exclusive";
      }) {
        if (jobIds.length === 0) return [];
        const idsJson = JSON.stringify(jobIds);
        if (lock === "exclusive" && txCtx) {
          yield* step(takeWriteLock(txCtx));
        }
        const rows = yield* step(
          execute(
            txCtx,
            prepared(
              "getJobs",
              `
SELECT {{job_columns:j}}, {{chain_columns:h}}
FROM {{table_prefix}}job j
JOIN {{table_prefix}}job h ON h.id = j.chain_id
WHERE j.id IN (SELECT value FROM json_each(?))
`,
              {
                params: [t.string()],
                columns: { ...dbJobColumns, ...dbChainColumns },
                readOnly: true,
              },
            ),
            [idsJson],
          ),
        );
        const byId = new Map(rows.map((r) => [r.id, r]));
        return jobIds.map((jobId) => {
          const row = byId.get(jobId);
          return row ? mapDbJobRowToStateJob(row) : undefined;
        });
      }),
    ),

    getWorkers: pick(
      syncAsync(function* ({
        txCtx,
        workerIds,
        lock,
      }: {
        txCtx?: TTxContext;
        workerIds: TWorkerId[];
        lock?: "exclusive";
      }) {
        if (workerIds.length === 0) return [];
        const idsJson = JSON.stringify(workerIds);
        if (lock === "exclusive" && txCtx) {
          yield* step(takeWriteLock(txCtx));
        }
        const rows = yield* step(
          execute(
            txCtx,
            prepared(
              "getWorkers",
              `
SELECT *, lease_until <= datetime('now', 'subsec') AS expired
FROM {{table_prefix}}worker
WHERE id IN (SELECT value FROM json_each(?))
`,
              { params: [t.string()], columns: dbWorkerColumns, readOnly: true },
            ),
            [idsJson],
          ),
        );
        const byId = new Map(rows.map((row) => [row.id, row]));
        return workerIds.map((workerId) => {
          const row = byId.get(workerId);
          return row ? mapDbWorkerToStateWorkerInfo(row) : undefined;
        });
      }),
    ),

    lockIdentityKeys: pick(
      syncAsync(function* ({ txCtx }) {
        yield* step(takeWriteLock(txCtx));
        const rows = yield* step(
          execute(
            txCtx,
            prepared(
              "lockIdentityKeys",
              `
SELECT datetime('now', 'subsec') AS now
WHERE ${FENCE_GUARD}
`,
              { params: [], columns: { now: t.string() }, readOnly: true },
            ),
            [],
          ),
        );
        return { now: sqliteDate(rows[0].now) };
      }),
    ),

    createJobs: pick(
      syncAsync(function* ({ txCtx, jobs }) {
        const results: (StateChain & { deduplicated: boolean })[] = Array.from({
          length: jobs.length,
        });
        const toInsert: {
          index: number;
          id: string;
          json: Record<string, unknown>;
        }[] = [];
        const firstIndexByBatchKey = new Map<string, number>();
        const deferredDuplicates: { index: number; firstIndex: number }[] = [];

        const deduplicationLookups: {
          ord: number;
          key: string;
          type_name: string;
          scope: string | null;
        }[] = [];
        for (const [ord, job] of jobs.entries()) {
          if (!job.deduplication?.key) continue;
          deduplicationLookups.push({
            ord,
            key: job.deduplication.key,
            type_name: job.typeName,
            scope: job.deduplication.scope ?? null,
          });
        }
        const deduplicatedRows =
          deduplicationLookups.length === 0
            ? []
            : yield* step(
                execute(
                  txCtx,
                  prepared(
                    "findDeduplicatedJobs",
                    `
WITH lookups AS (
  SELECT
    json_extract(je.value, '$.ord')       AS ord,
    json_extract(je.value, '$.key')       AS deduplication_key,
    json_extract(je.value, '$.type_name') AS type_name,
    json_extract(je.value, '$.scope')     AS scope
  FROM json_each(?) AS je
)
SELECT
  l.ord AS lookup_ord,
  {{job_columns:head_job}},
  {{job_columns_prefixed:tail_job:tail_}}
FROM lookups AS l
JOIN {{table_prefix}}job AS head_job ON head_job.id = (
  SELECT h.id
  FROM {{table_prefix}}job AS h INDEXED BY {{table_prefix}}chain_identity_idx
  WHERE h.chain_identity_key = l.deduplication_key
    AND h.chain_index = 0
    AND h.type_name = l.type_name
    AND (
      (l.scope = 'incomplete' AND h.chain_status <> 'completed')
      OR (l.scope = 'any')
    )
  ORDER BY h.created_at DESC
  LIMIT 1
)${tailJoin("head_job")}
`,
                    {
                      params: [t.string()],
                      columns: { lookup_ord: t.number(), ...dbChainRowColumns },
                      readOnly: true,
                    },
                  ),
                  [JSON.stringify(deduplicationLookups)],
                ),
              );
        const existingDeduplicatedByIndex = new Map(
          deduplicatedRows.map((row) => [row.lookup_ord, row] as const),
        );

        for (let i = 0; i < jobs.length; i++) {
          const job = jobs[i];
          const { typeName, id: newId, input, schedule, chainTraceContext, traceContext } = job;

          if (job.deduplication?.key) {
            const deduplicationKey = job.deduplication.key;

            const batchKey = `${deduplicationKey}\0${job.typeName}`;
            const firstIndex = firstIndexByBatchKey.get(batchKey);
            if (firstIndex !== undefined) {
              deferredDuplicates.push({ index: i, firstIndex });
              continue;
            }

            const existingDeduplicated = existingDeduplicatedByIndex.get(i);

            if (existingDeduplicated) {
              results[i] = {
                ...mapDbChainRowToStateChain(existingDeduplicated),
                deduplicated: true,
              };
              continue;
            }

            firstIndexByBatchKey.set(batchKey, i);
          }

          toInsert.push({
            index: i,
            id: newId,
            json: {
              id: newId,
              type_name: typeName,
              input: input !== undefined ? JSON.stringify(input) : null,
              chain_identity_key: job.deduplication?.key ?? null,
              priority: job.priority,
              scheduled_at: schedule?.at?.toISOString().replace("T", " ").replace("Z", "") ?? null,
              schedule_after_ms: schedule?.afterMs ?? null,
              chain_trace_context: chainTraceContext ?? null,
              trace_context: traceContext ?? null,
            },
          });
        }

        if (toInsert.length > 0) {
          const insertedRows = yield* step(
            execute(
              txCtx,
              prepared(
                "insertChains",
                `
WITH input_data AS (
  SELECT
    je.key                                              AS ord,
    json_extract(je.value, '$.id')                      AS new_id,
    json_extract(je.value, '$.type_name')               AS type_name,
    json_extract(je.value, '$.input')                   AS input,
    json_extract(je.value, '$.chain_identity_key')      AS chain_identity_key,
    json_extract(je.value, '$.priority')                AS priority,
    json_extract(je.value, '$.scheduled_at')            AS scheduled_at_input,
    json_extract(je.value, '$.schedule_after_ms')       AS schedule_after_ms_input,
    json_extract(je.value, '$.chain_trace_context')     AS chain_trace_context,
    json_extract(je.value, '$.trace_context')           AS trace_context
  FROM json_each(?) AS je
)
INSERT INTO {{table_prefix}}job (id, type_name, chain_id, chain_index, chain_tail_id, chain_status, input, chain_identity_key, priority, scheduled_at, chain_due_since, chain_trace_context, trace_context)
SELECT
  d.new_id,
  d.type_name,
  d.new_id,
  0,
  d.new_id,
  'pending',
  d.input,
  d.chain_identity_key,
  d.priority,
  MAX(
    COALESCE(
      d.scheduled_at_input,
      CASE WHEN d.schedule_after_ms_input IS NOT NULL
        THEN datetime('now', 'subsec', '+' || (d.schedule_after_ms_input / 1000.0) || ' seconds')
        ELSE NULL
      END,
      datetime('now', 'subsec')
    ),
    datetime('now', 'subsec')
  ),
  MAX(
    COALESCE(
      d.scheduled_at_input,
      CASE WHEN d.schedule_after_ms_input IS NOT NULL
        THEN datetime('now', 'subsec', '+' || (d.schedule_after_ms_input / 1000.0) || ' seconds')
        ELSE NULL
      END,
      datetime('now', 'subsec')
    ),
    datetime('now', 'subsec')
  ),
  d.chain_trace_context,
  d.trace_context
FROM input_data d
WHERE ${FENCE_GUARD}
ORDER BY d.ord
RETURNING *
`,
                { params: [t.string()], columns: { ...dbJobColumns } },
              ),
              [JSON.stringify(toInsert.map((item) => item.json))],
            ),
          );

          for (let j = 0; j < toInsert.length; j++) {
            const row = insertedRows[j];
            results[toInsert[j].index] = {
              ...mapDbHeadToStateChain(row),
              head: mapDbJobToStateJob(row),
              tail: undefined,
              deduplicated: false,
            };
          }
        }

        for (const { index, firstIndex } of deferredDuplicates) {
          results[index] = { ...results[firstIndex], deduplicated: true };
        }

        return results;
      }),
    ),

    continueJobs: pick(
      syncAsync(function* ({ txCtx, jobs }) {
        if (jobs.length === 0) return [];

        const entries = jobs.map((job) => ({
          new_id: job.id,
          type_name: job.typeName,
          input: job.input !== undefined ? JSON.stringify(job.input) : null,
          scheduled_at: job.schedule?.at?.toISOString().replace("T", " ").replace("Z", "") ?? null,
          schedule_after_ms: job.schedule?.afterMs ?? null,
          trace_context: job.traceContext ?? null,
          continue_from_id: job.continueFromId as string,
          attempt_token: job.attemptToken ?? null,
          worker_id: job.workerId ?? null,
        }));
        const payload = JSON.stringify(entries);

        const insertedRows = yield* step(
          execute(
            txCtx,
            prepared(
              "insertContinuations",
              `
WITH input_data AS (
  SELECT
    je.key                                              AS ord,
    json_extract(je.value, '$.new_id')                  AS new_id,
    json_extract(je.value, '$.type_name')               AS type_name,
    json_extract(je.value, '$.input')                   AS input,
    json_extract(je.value, '$.scheduled_at')            AS scheduled_at_input,
    json_extract(je.value, '$.schedule_after_ms')       AS schedule_after_ms_input,
    json_extract(je.value, '$.trace_context')           AS trace_context,
    json_extract(je.value, '$.continue_from_id')        AS continue_from_id,
    json_extract(je.value, '$.attempt_token') AS attempt_token
  FROM json_each(?) AS je
)
INSERT INTO {{table_prefix}}job (id, type_name, chain_id, chain_index, input, priority, scheduled_at, trace_context)
SELECT
  d.new_id,
  d.type_name,
  p.chain_id,
  p.chain_index + 1,
  d.input,
  p.priority,
  MAX(
    COALESCE(
      d.scheduled_at_input,
      CASE WHEN d.schedule_after_ms_input IS NOT NULL
        THEN datetime('now', 'subsec', '+' || (d.schedule_after_ms_input / 1000.0) || ' seconds')
        ELSE NULL
      END,
      datetime('now', 'subsec')
    ),
    datetime('now', 'subsec')
  ),
  d.trace_context
FROM input_data d
JOIN {{table_prefix}}job p ON p.id = d.continue_from_id AND p.status <> 'completed'
WHERE (d.attempt_token IS NULL
  OR (p.status = 'running' AND p.attempt_token = d.attempt_token))
  AND ${FENCE_GUARD}
ORDER BY d.ord
RETURNING *
`,
              { params: [t.string()], columns: { ...dbJobColumns } },
            ),
            [payload],
          ),
        );

        const insertedIds = new Set(insertedRows.map((row) => row.id));
        if (insertedIds.size > 0) {
          yield* step(
            execute(
              txCtx,
              prepared(
                "advanceContinuedChains",
                `
UPDATE {{table_prefix}}job
SET chain_status = 'running',
  chain_tail_id = c.id,
  chain_due_since = CASE WHEN c.id IN (SELECT value FROM json_each(?)) THEN c.scheduled_at ELSE {{table_prefix}}job.chain_due_since END
FROM {{table_prefix}}job AS c
WHERE c.id IN (SELECT value FROM json_each(?))
  AND {{table_prefix}}job.id = c.chain_id
  AND ${FENCE_GUARD}
`,
                { params: [t.string(), t.string()], columns: {} },
              ),
              [
                JSON.stringify(
                  jobs
                    .filter((job) => job.schedule !== undefined && insertedIds.has(job.id))
                    .map((job) => job.id as string),
                ),
                JSON.stringify([...insertedIds]),
              ],
            ),
          );
        }

        const completedRows = yield* step(
          execute(
            txCtx,
            prepared(
              "completeContinuedJobs",
              `
WITH input_data AS (
  SELECT
    json_extract(je.value, '$.new_id')           AS new_id,
    json_extract(je.value, '$.continue_from_id') AS continue_from_id,
    json_extract(je.value, '$.attempt_token') AS attempt_token,
    json_extract(je.value, '$.worker_id') AS worker_id
  FROM json_each(?) AS je
)
UPDATE {{table_prefix}}job
SET status = 'completed',
  completed_at = datetime('now', 'subsec'),
  completed_by = d.worker_id,
  continued_to_id = d.new_id,
  output = NULL,
  consecutive_failures = 0,
  last_attempt_error = NULL,
  last_reschedule_reason = NULL,
  attempt_at = NULL,
  attempt_by = NULL,
  attempt_token = NULL
FROM input_data d
WHERE {{table_prefix}}job.id = d.continue_from_id
  AND {{table_prefix}}job.status <> 'completed'
  AND {{table_prefix}}job.id NOT IN (SELECT new_id FROM input_data)
  AND (
    d.attempt_token IS NULL
    OR ({{table_prefix}}job.status = 'running' AND {{table_prefix}}job.attempt_token = d.attempt_token)
  )
  AND ${FENCE_GUARD}
RETURNING *, ${chainColumnsReturning("{{table_prefix}}job")}
`,
              { params: [t.string()], columns: { ...dbJobColumns, ...dbChainColumns } },
            ),
            [payload],
          ),
        );

        const insertedById = new Map(insertedRows.map((row) => [row.id, row]));
        const completedById = new Map(completedRows.map((row) => [row.id, row]));

        return entries.map((entry) => {
          const completedRow = completedById.get(entry.continue_from_id);
          if (!completedRow) return undefined;
          return {
            ...mapDbJobRowToStateJob(completedRow),
            continuation: mapDbJobToStateJob(insertedById.get(entry.new_id)!),
          };
        });
      }),
    ),

    completeJobs: pick(
      syncAsync(function* ({ txCtx, jobs }) {
        if (jobs.length === 0) return [];

        const entries = jobs.map((job) => ({
          job_id: job.jobId as string,
          output: job.output !== undefined ? JSON.stringify(job.output) : null,
          attempt_token: job.attemptToken ?? null,
          worker_id: job.workerId ?? null,
        }));
        const payload = JSON.stringify(entries);

        const rows = yield* step(
          execute(
            txCtx,
            prepared(
              "completeJobs",
              `
WITH input_data AS (
  SELECT
    json_extract(je.value, '$.job_id')          AS job_id,
    json_extract(je.value, '$.output')          AS output,
    json_extract(je.value, '$.attempt_token') AS attempt_token,
    json_extract(je.value, '$.worker_id') AS worker_id
  FROM json_each(?) AS je
),
targets AS MATERIALIZED (
  SELECT d.job_id, d.output, d.worker_id, j.chain_id
  FROM input_data d
  JOIN {{table_prefix}}job j ON j.id = d.job_id AND j.status <> 'completed'
  WHERE d.attempt_token IS NULL
    OR (j.status = 'running' AND j.attempt_token = d.attempt_token)
),
row_effects AS (
  SELECT
    ids.id,
    (SELECT tg.output FROM targets tg WHERE tg.job_id = ids.id) AS output,
    (SELECT tg.worker_id FROM targets tg WHERE tg.job_id = ids.id) AS completed_by,
    EXISTS (SELECT 1 FROM targets tg WHERE tg.job_id = ids.id) AS completes_job,
    EXISTS (SELECT 1 FROM targets tg WHERE tg.chain_id = ids.id) AS completes_chain
  FROM (
    SELECT job_id AS id FROM targets
    UNION
    SELECT chain_id AS id FROM targets
  ) ids
)
UPDATE {{table_prefix}}job
SET status = CASE WHEN e.completes_job THEN 'completed' ELSE {{table_prefix}}job.status END,
  consecutive_failures = CASE WHEN e.completes_job THEN 0 ELSE {{table_prefix}}job.consecutive_failures END,
  last_attempt_error = CASE WHEN e.completes_job THEN NULL ELSE {{table_prefix}}job.last_attempt_error END,
  last_reschedule_reason = CASE WHEN e.completes_job THEN NULL ELSE {{table_prefix}}job.last_reschedule_reason END,
  attempt_at = CASE WHEN e.completes_job THEN NULL ELSE {{table_prefix}}job.attempt_at END,
  attempt_by = CASE WHEN e.completes_job THEN NULL ELSE {{table_prefix}}job.attempt_by END,
  attempt_token = CASE WHEN e.completes_job THEN NULL ELSE {{table_prefix}}job.attempt_token END,
  completed_at = CASE WHEN e.completes_job THEN datetime('now', 'subsec') ELSE {{table_prefix}}job.completed_at END,
  completed_by = CASE WHEN e.completes_job THEN e.completed_by ELSE {{table_prefix}}job.completed_by END,
  output = CASE WHEN e.completes_job THEN e.output ELSE {{table_prefix}}job.output END,
  chain_status = CASE WHEN e.completes_chain THEN 'completed' ELSE {{table_prefix}}job.chain_status END,
  chain_completed_at = CASE WHEN e.completes_chain AND {{table_prefix}}job.chain_completed_at IS NULL
                            THEN datetime('now', 'subsec') ELSE {{table_prefix}}job.chain_completed_at END
FROM row_effects e
WHERE {{table_prefix}}job.id = e.id
  AND ${FENCE_GUARD}
RETURNING *
`,
              { params: [t.string()], columns: dbJobColumns },
            ),
            [payload],
          ),
        );

        const rowById = new Map(rows.map((row) => [row.id, row]));

        return jobs.map((job) => {
          const row = rowById.get(job.jobId);
          if (!row) return undefined;
          const head = rowById.get(row.chain_id)!;
          return {
            ...mapDbJobToStateJob(row),
            chain: mapDbHeadToStateChain(head),
            blocking: head.blocking === 1,
          };
        });
      }),
    ),

    rescheduleJobs: pick(
      syncAsync(function* ({ txCtx, jobs }) {
        if (jobs.length === 0) return [];
        const entries = jobs.map((job) => ({
          job_id: job.jobId as string,
          at: job.schedule?.at?.toISOString().replace("T", " ").replace("Z", "") ?? null,
          after_ms: job.schedule?.afterMs ?? null,
          error: job.error ?? null,
          reason: job.reason ?? null,
          attempt_token: job.attemptToken ?? null,
        }));
        const payload = JSON.stringify(entries);
        const rows = yield* step(
          execute(
            txCtx,
            prepared(
              "rescheduleJobs",
              `
WITH input_data AS (
  SELECT
    json_extract(je.value, '$.job_id')  AS job_id,
    json_extract(je.value, '$.at')       AS at,
    json_extract(je.value, '$.after_ms') AS after_ms,
    json_extract(je.value, '$.error')    AS error,
    json_extract(je.value, '$.reason')   AS reason,
    json_extract(je.value, '$.attempt_token') AS attempt_token
  FROM json_each(?) AS je
)
UPDATE {{table_prefix}}job
SET status = CASE WHEN {{table_prefix}}job.status = 'running' THEN 'pending' ELSE {{table_prefix}}job.status END,
  scheduled_at = MAX(
    COALESCE(d.at,
      CASE WHEN d.after_ms IS NOT NULL THEN datetime('now', 'subsec', '+' || (d.after_ms / 1000.0) || ' seconds') ELSE NULL END,
      datetime('now', 'subsec')),
    datetime('now', 'subsec')),
  last_attempt_at = CASE WHEN {{table_prefix}}job.status = 'running' THEN datetime('now', 'subsec') ELSE last_attempt_at END,
  consecutive_failures = CASE WHEN {{table_prefix}}job.status = 'running' AND d.error IS NOT NULL THEN {{table_prefix}}job.consecutive_failures + 1 ELSE 0 END,
  last_attempt_error = CASE WHEN {{table_prefix}}job.status = 'running' THEN d.error ELSE last_attempt_error END,
  last_reschedule_reason = CASE WHEN {{table_prefix}}job.status = 'running' AND d.error IS NOT NULL THEN NULL ELSE d.reason END,
  chain_due_since = CASE WHEN {{table_prefix}}job.id = {{table_prefix}}job.chain_id AND NOT ({{table_prefix}}job.status = 'running' AND d.error IS NOT NULL)
    THEN MAX(
      COALESCE(d.at,
        CASE WHEN d.after_ms IS NOT NULL THEN datetime('now', 'subsec', '+' || (d.after_ms / 1000.0) || ' seconds') ELSE NULL END,
        datetime('now', 'subsec')),
      datetime('now', 'subsec'))
    ELSE {{table_prefix}}job.chain_due_since END,
  attempt_at = NULL,
  attempt_by = NULL,
  attempt_token = NULL
FROM input_data d
WHERE {{table_prefix}}job.id = d.job_id
  AND {{table_prefix}}job.status <> 'completed'
  AND (
    d.attempt_token IS NULL
    OR ({{table_prefix}}job.status = 'running' AND {{table_prefix}}job.attempt_token = d.attempt_token)
  )
  AND ${FENCE_GUARD}
RETURNING *, ${chainColumnsReturning("{{table_prefix}}job")}
`,
              { params: [t.string()], columns: { ...dbJobColumns, ...dbChainColumns } },
            ),
            [payload],
          ),
        );
        const dueIds = rows
          .filter((row) => row.consecutive_failures === 0 && row.id !== row.chain_id)
          .map((row) => row.id);
        const movedHeads =
          dueIds.length === 0
            ? []
            : yield* step(
                execute(
                  txCtx,
                  prepared(
                    "moveRescheduledChainsDueSince",
                    `
UPDATE {{table_prefix}}job
SET chain_due_since = j.scheduled_at
FROM {{table_prefix}}job AS j
WHERE j.id IN (SELECT value FROM json_each(?))
  AND {{table_prefix}}job.id = j.chain_id
  AND ${FENCE_GUARD}
RETURNING {{table_prefix}}job.id, {{table_prefix}}job.chain_due_since
`,
                    {
                      params: [t.string()],
                      columns: { id: t.string(), chain_due_since: t["string?"]() },
                    },
                  ),
                  [JSON.stringify(dueIds)],
                ),
              );
        const movedDueSinceByChainId = new Map(
          movedHeads.map((head) => [head.id, head.chain_due_since]),
        );
        const rowById = new Map(rows.map((row) => [row.id, row]));
        return jobs.map((job) => {
          const row = rowById.get(job.jobId);
          return row
            ? mapDbJobRowToStateJob({
                ...row,
                c_due_since: movedDueSinceByChainId.get(row.chain_id) ?? row.c_due_since,
              })
            : undefined;
        });
      }),
    ),

    setChainPriorities: pick(
      syncAsync(function* ({ txCtx, chains }) {
        if (chains.length === 0) return [];
        yield* step(
          execute(
            txCtx,
            prepared(
              "setChainPriorities",
              `
WITH input_data AS (
  SELECT
    json_extract(je.value, '$.chain_id') AS chain_id,
    json_extract(je.value, '$.priority') AS priority
  FROM json_each(?) AS je
),
members AS (
  SELECT h.id, d.priority
  FROM input_data d
  JOIN {{table_prefix}}job AS h ON h.id = d.chain_id AND h.chain_index = 0
  UNION ALL
  SELECT t.id, d.priority
  FROM input_data d
  JOIN {{table_prefix}}job AS t ON t.chain_id = d.chain_id AND t.chain_index > 0
)
UPDATE {{table_prefix}}job
SET priority = m.priority
FROM members m
WHERE {{table_prefix}}job.id = m.id
  AND ${FENCE_GUARD}
`,
              { params: [t.string()], columns: {} },
            ),
            [
              JSON.stringify(
                chains.map((chain) => ({ chain_id: chain.chainId, priority: chain.priority })),
              ),
            ],
          ),
        );
        const rows = yield* step(
          execute(
            txCtx,
            prepared(
              "getChainsByChainIds",
              `
SELECT
  {{job_columns:head_job}},
  {{job_columns_prefixed:tail_job:tail_}}
FROM {{table_prefix}}job AS head_job${tailJoin("head_job")}
WHERE head_job.id IN (SELECT value FROM json_each(?))
  AND head_job.chain_index = 0
`,
              { params: [t.string()], columns: { ...dbChainRowColumns }, readOnly: true },
            ),
            [JSON.stringify(chains.map((chain) => chain.chainId))],
          ),
        );
        const rowById = new Map(rows.map((row) => [row.id, row]));
        return chains.map(({ chainId }) => {
          const row = rowById.get(chainId);
          return row ? mapDbChainRowToStateChain(row) : undefined;
        });
      }),
    ),

    deleteChains: pick(
      syncAsync(function* ({ txCtx, chainIds }) {
        if (chainIds.length === 0) return [];

        const chainIdsJson = JSON.stringify(chainIds);

        const chainRows = yield* step(
          execute(
            txCtx,
            prepared(
              "getChainsByChainIds",
              `
SELECT
  {{job_columns:head_job}},
  {{job_columns_prefixed:tail_job:tail_}}
FROM {{table_prefix}}job AS head_job${tailJoin("head_job")}
WHERE head_job.id IN (SELECT value FROM json_each(?))
  AND head_job.chain_index = 0
`,
              { params: [t.string()], columns: { ...dbChainRowColumns }, readOnly: true },
            ),
            [chainIdsJson],
          ),
        );
        if (chainRows.length === 0) return chainIds.map(() => undefined);

        const referencedRows = yield* step(
          execute(
            txCtx,
            prepared(
              "getReferencedChainIds",
              `
SELECT DISTINCT jb.blocked_by_chain_id AS id
FROM {{table_prefix}}job_blocker jb
WHERE jb.blocked_by_chain_id IN (SELECT value FROM json_each(?))
  AND jb.job_id NOT IN (
    SELECT id FROM {{table_prefix}}job
    WHERE (id IN (SELECT value FROM json_each(?)) AND chain_index = 0)
       OR (chain_id IN (SELECT value FROM json_each(?)) AND chain_index > 0)
  )
`,
              {
                params: [t.string(), t.string(), t.string()],
                columns: { id: idDataType },
                readOnly: true,
              },
            ),
            [chainIdsJson, chainIdsJson, chainIdsJson],
          ),
        );
        const referenced = new Set(referencedRows.map((row) => row.id));
        const chainRowById = new Map(chainRows.map((row) => [row.id, row]));
        const chains = chainIds.map((chainId) => {
          const row = chainRowById.get(chainId);
          return row
            ? { ...mapDbChainRowToStateChain(row), referenced: referenced.has(chainId) }
            : undefined;
        });
        if (referenced.size > 0) return chains;

        yield* step(
          execute(
            txCtx,
            prepared(
              "clearUnreferencedBlockerHeads",
              `
WITH members AS (
  SELECT id FROM {{table_prefix}}job
  WHERE (id IN (SELECT value FROM json_each(?)) AND chain_index = 0)
     OR (chain_id IN (SELECT value FROM json_each(?)) AND chain_index > 0)
)
UPDATE {{table_prefix}}job
SET blocking = 0
WHERE blocking = 1
  AND chain_index = 0
  AND id IN (
    SELECT blocked_by_chain_id FROM {{table_prefix}}job_blocker
    WHERE job_id IN (SELECT id FROM members)
  )
  AND id NOT IN (SELECT id FROM members)
  AND NOT EXISTS (
    SELECT 1 FROM {{table_prefix}}job_blocker jb
    WHERE jb.blocked_by_chain_id = {{table_prefix}}job.id
      AND jb.job_id NOT IN (SELECT id FROM members)
  )
  AND ${FENCE_GUARD}
`,
              { params: [t.string(), t.string()], columns: {} },
            ),
            [chainIdsJson, chainIdsJson],
          ),
        );
        yield* step(
          execute(
            txCtx,
            prepared(
              "deleteBlockersByChainIds",
              `
DELETE FROM {{table_prefix}}job_blocker
WHERE job_id IN (
  SELECT id FROM {{table_prefix}}job
  WHERE (id IN (SELECT value FROM json_each(?)) AND chain_index = 0)
     OR (chain_id IN (SELECT value FROM json_each(?)) AND chain_index > 0)
)
  AND ${FENCE_GUARD}
`,
              { params: [t.string(), t.string()], columns: {} },
            ),
            [chainIdsJson, chainIdsJson],
          ),
        );
        yield* step(
          execute(
            txCtx,
            prepared(
              "deleteChains",
              `
DELETE FROM {{table_prefix}}job
WHERE ((id IN (SELECT value FROM json_each(?)) AND chain_index = 0)
   OR (chain_id IN (SELECT value FROM json_each(?)) AND chain_index > 0))
  AND ${FENCE_GUARD}
`,
              { params: [t.string(), t.string()], columns: {} },
            ),
            [chainIdsJson, chainIdsJson],
          ),
        );

        return chains;
      }),
    ),

    startJobAttempts: pick(
      syncAsync(function* ({ txCtx, batchLimits, workerId, workerToken, limit }) {
        const rowLimit = limit * Math.max(1, ...Object.values(batchLimits));
        const results = yield* step(
          execute(
            txCtx,
            prepared(
              "startJobAttempts",
              `
WITH RECURSIVE ${pendingLevels},
candidate_jobs AS (
  SELECT
    j.id,
    j.type_name,
    j.priority,
    j.scheduled_at,
    row_number() OVER (PARTITION BY j.type_name ORDER BY j.priority DESC, j.scheduled_at, j.id) - 1 AS position,
    l.batch_limit
  FROM pending_levels AS l
  JOIN {{table_prefix}}job AS j ON j.id IN (
    SELECT p.id FROM {{table_prefix}}job AS p INDEXED BY {{table_prefix}}job_pending_idx
    WHERE p.type_name = l.type_name
      AND p.status = 'pending'
      AND p.priority = l.priority
      AND p.scheduled_at <= datetime('now', 'subsec')
    ORDER BY p.scheduled_at
    LIMIT CAST(? AS INTEGER)
  )
  WHERE l.priority IS NOT NULL
),
acquired_batches AS (
  SELECT type_name, position / batch_limit AS batch_index
  FROM candidate_jobs
  WHERE position % batch_limit = 0
  ORDER BY priority DESC, scheduled_at, type_name, batch_index
  LIMIT CAST(? AS INTEGER)
)
UPDATE {{table_prefix}}job
SET status = 'running',
  chain_status = CASE WHEN chain_index = 0 AND chain_status = 'pending' THEN 'running' ELSE chain_status END,
  attempt = attempt + 1,
  attempt_at = datetime('now', 'subsec'),
  attempt_by = ?,
  attempt_token = lower(hex(randomblob(16)))
WHERE EXISTS (
    SELECT 1 FROM {{table_prefix}}worker
    WHERE id = ?
      AND token = ?
      AND lease_until > datetime('now', 'subsec')
  )
  AND id IN (
    SELECT c.id
    FROM candidate_jobs AS c
    JOIN acquired_batches AS b
      ON b.type_name = c.type_name AND b.batch_index = c.position / c.batch_limit
  )
  AND ${FENCE_GUARD}
RETURNING *, ${chainColumnsReturning("{{table_prefix}}job")}, EXISTS (
  SELECT 1 FROM {{table_prefix}}job_blocker jb WHERE jb.job_id = {{table_prefix}}job.id
) AS has_blockers
`,
              {
                params: [t.string(), t.number(), t.number(), t.string(), t.string(), t.string()],
                columns: { ...dbJobColumns, ...dbChainColumns, has_blockers: t.number() },
              },
            ),
            [JSON.stringify(batchLimits), rowLimit, limit, workerId, workerId, workerToken],
          ),
        );

        return results
          .toSorted(
            (a, b) => b.priority - a.priority || a.scheduled_at.localeCompare(b.scheduled_at),
          )
          .map((result) => ({
            ...mapDbJobRowToStateJob(result),
            hasBlockers: result.has_blockers === 1,
          }));
      }),
    ),
    getStartAttemptDelayMs: pick(
      syncAsync(function* ({ txCtx, typeNames }) {
        const [result] = yield* step(
          execute(
            txCtx,
            prepared(
              "getStartAttemptDelayMs",
              `
SELECT
  MAX(0, CAST((julianday(MIN(first.scheduled_at)) - julianday(datetime('now', 'subsec'))) * 86400000 AS INTEGER)) AS delay_ms
FROM (
  SELECT (
    SELECT job.scheduled_at FROM {{table_prefix}}job AS job INDEXED BY {{table_prefix}}job_pending_idx
    WHERE job.type_name = t.value AND job.status = 'pending' AND job.priority = l.value
    ORDER BY job.scheduled_at
    LIMIT 1
  ) AS scheduled_at
  FROM json_each(?) AS t, json_each('${JSON.stringify(chainPriorityLevels)}') AS l
) AS first
`,
              { params: [t.string()], columns: { delay_ms: t["number?"]() }, readOnly: true },
            ),
            [JSON.stringify(typeNames)],
          ),
        );
        return result?.delay_ms ?? null;
      }),
    ),
    addJobsBlockers: pick(
      syncAsync(function* ({ txCtx, jobBlockers }) {
        if (jobBlockers.length === 0) return [];

        const rows = jobBlockers.flatMap(({ jobId, blockedByChainIds, blockerTraceContexts }) =>
          blockedByChainIds.map((blockedByChainId, index) => ({
            job_id: jobId as string,
            blocked_by_chain_id: blockedByChainId as string,
            index,
            trace_context: blockerTraceContexts?.[index] ?? null,
          })),
        );
        const payload = JSON.stringify(rows);

        yield* step(
          execute(
            txCtx,
            prepared(
              "insertJobBlockers",
              `
INSERT INTO {{table_prefix}}job_blocker (job_id, blocked_by_chain_id, "index", trace_context)
SELECT
  json_extract(je.value, '$.job_id'),
  json_extract(je.value, '$.blocked_by_chain_id'),
  json_extract(je.value, '$.index'),
  json_extract(je.value, '$.trace_context')
FROM json_each(?) AS je
WHERE EXISTS (
  SELECT 1 FROM {{table_prefix}}job h
  WHERE h.id = json_extract(je.value, '$.blocked_by_chain_id') AND h.chain_index = 0
)
  AND ${FENCE_GUARD}
`,
              { params: [t.string()], columns: {} },
            ),
            [payload],
          ),
        );

        yield* step(
          execute(
            txCtx,
            prepared(
              "flagBlockerHeads",
              `
UPDATE {{table_prefix}}job
SET blocking = 1
WHERE chain_index = 0
  AND blocking = 0
  AND id IN (SELECT json_extract(je.value, '$.blocked_by_chain_id') FROM json_each(?) AS je)
  AND ${FENCE_GUARD}
`,
              { params: [t.string()], columns: {} },
            ),
            [payload],
          ),
        );

        const blockerRows = yield* step(
          execute(
            txCtx,
            prepared(
              "getBlockerChains",
              `
SELECT
  d.ord,
  d.blocked_by_chain_id,
  {{chain_columns:h}}
FROM (
  SELECT
    je.key                                            AS ord,
    json_extract(je.value, '$.blocked_by_chain_id')   AS blocked_by_chain_id
  FROM json_each(?) AS je
) AS d
LEFT JOIN {{table_prefix}}job h
  ON h.id = d.blocked_by_chain_id AND h.chain_index = 0
ORDER BY d.ord
`,
              {
                params: [t.string()],
                columns: { ord: t.number(), blocked_by_chain_id: idDataType, ...dbChainColumns },
                readOnly: true,
              },
            ),
            [payload],
          ),
        );

        const blockerChains: (StateChainInfo | undefined)[] = blockerRows.map((row) => {
          if (row.c_type_name === null) return undefined;
          return mapDbChainColumns(row.blocked_by_chain_id, row);
        });

        const blockersByJobId = new Map<string, (StateChainInfo | undefined)[]>();
        const jobIdsToBlock = new Set<string>();
        for (const [ord, row] of rows.entries()) {
          const chain = blockerChains[ord];
          const existing = blockersByJobId.get(row.job_id);
          if (existing) existing.push(chain);
          else blockersByJobId.set(row.job_id, [chain]);
          if (chain !== undefined && chain.status !== "completed") jobIdsToBlock.add(row.job_id);
        }

        const jobIdsToBlockJson = JSON.stringify([...jobIdsToBlock]);
        const updated = yield* step(
          execute(
            txCtx,
            prepared(
              "blockDueJobs",
              `
UPDATE {{table_prefix}}job
SET status = 'blocked',
  chain_status = CASE WHEN chain_index = 0 AND chain_status = 'pending' THEN 'running' ELSE chain_status END
WHERE status = 'pending'
  AND scheduled_at <= datetime('now', 'subsec')
  AND id IN (SELECT value FROM json_each(?))
  AND ${FENCE_GUARD}
RETURNING *, ${chainColumnsReturning("{{table_prefix}}job")}
`,
              {
                params: [t.string()],
                columns: { ...dbJobColumns, ...dbChainColumns },
              },
            ),
            [jobIdsToBlockJson],
          ),
        );
        const jobRowById = new Map<string, DbJob & DbChainColumns>();
        for (const row of updated) {
          if (!blockersByJobId.has(row.id)) continue;
          jobRowById.set(row.id, row);
        }

        const remainingJobIds = [...blockersByJobId.keys()].filter((id) => !jobRowById.has(id));
        if (remainingJobIds.length > 0) {
          const remaining = yield* step(
            execute(
              txCtx,
              prepared(
                "getJobsForBlockers",
                /* sql */ `SELECT {{job_columns:j}}, {{chain_columns:h}} FROM {{table_prefix}}job j JOIN {{table_prefix}}job h ON h.id = j.chain_id WHERE j.id IN (SELECT value FROM json_each(?))`,
                {
                  params: [t.string()],
                  columns: { ...dbJobColumns, ...dbChainColumns },
                  readOnly: true,
                },
              ),
              [JSON.stringify(remainingJobIds)],
            ),
          );
          for (const row of remaining) jobRowById.set(row.id, row);
        }

        return jobBlockers.map(({ jobId }) => ({
          ...mapDbJobRowToStateJob(jobRowById.get(jobId as string)!),
          blockers: blockersByJobId.get(jobId as string) ?? [],
        }));
      }),
    ),

    getJobsBlockers: pick(
      syncAsync(function* ({ txCtx, jobIds }) {
        if (jobIds.length === 0) return [];
        const rows = yield* step(
          execute(
            txCtx,
            prepared(
              "getJobsBlockers",
              `
SELECT
  b.job_id AS blocked_job_id,
  {{job_columns:head_job}},
  {{job_columns_prefixed:tail_job:tail_}}
FROM {{table_prefix}}job_blocker AS b
JOIN {{table_prefix}}job AS head_job
  ON head_job.id = b.blocked_by_chain_id${tailJoin("head_job")}
WHERE b.job_id IN (SELECT value FROM json_each(?))
ORDER BY b.job_id, b."index" ASC
`,
              {
                params: [t.string()],
                columns: { blocked_job_id: idDataType, ...dbChainRowColumns },
                readOnly: true,
              },
            ),
            [JSON.stringify(jobIds)],
          ),
        );

        const rowsByJobId = Map.groupBy(rows, (row) => row.blocked_job_id);
        return jobIds.map((jobId) => (rowsByJobId.get(jobId) ?? []).map(mapDbChainRowToStateChain));
      }),
    ),

    blockJobs: pick(
      syncAsync(function* ({ txCtx, jobs }) {
        if (jobs.length === 0) return [];
        const payload = JSON.stringify(
          jobs.map((job) => ({
            job_id: job.jobId as string,
            attempt_token: job.attemptToken,
            worker_id: job.workerId as string,
          })),
        );
        const blocked = yield* step(
          execute(
            txCtx,
            prepared(
              "blockJobs",
              `
UPDATE {{table_prefix}}job
SET status = 'blocked',
  attempt = attempt - 1,
  attempt_at = NULL,
  attempt_by = NULL,
  attempt_token = NULL
FROM json_each(?) AS je
WHERE {{table_prefix}}job.id = json_extract(je.value, '$.job_id')
  AND {{table_prefix}}job.status = 'running'
  AND {{table_prefix}}job.attempt_token = json_extract(je.value, '$.attempt_token')
  AND {{table_prefix}}job.attempt_by = json_extract(je.value, '$.worker_id')
  AND EXISTS (
    SELECT 1
    FROM {{table_prefix}}job_blocker jb
    LEFT JOIN {{table_prefix}}job h ON h.id = jb.blocked_by_chain_id
    WHERE jb.job_id = {{table_prefix}}job.id
      AND h.chain_status IS NOT 'completed'
  )
  AND ${FENCE_GUARD}
RETURNING *, ${chainColumnsReturning("{{table_prefix}}job")}
`,
              { params: [t.string()], columns: { ...dbJobColumns, ...dbChainColumns } },
            ),
            [payload],
          ),
        );
        const running = yield* step(
          execute(
            txCtx,
            prepared(
              "getHeldJobs",
              `
SELECT {{job_columns:j}}, {{chain_columns:h}}
FROM json_each(?) AS je
JOIN {{table_prefix}}job j ON j.id = json_extract(je.value, '$.job_id')
JOIN {{table_prefix}}job h ON h.id = j.chain_id
WHERE j.status = 'running'
  AND j.attempt_token = json_extract(je.value, '$.attempt_token')
  AND j.attempt_by = json_extract(je.value, '$.worker_id')
`,
              {
                params: [t.string()],
                columns: { ...dbJobColumns, ...dbChainColumns },
                readOnly: true,
              },
            ),
            [payload],
          ),
        );
        const rowById = new Map([...running, ...blocked].map((row) => [row.id, row]));
        return jobs.map((job) => {
          const row = rowById.get(job.jobId);
          return row ? mapDbJobRowToStateJob(row) : undefined;
        });
      }),
    ),

    unblockJobs: pick(
      syncAsync(function* ({ txCtx, blockedByChainIds }) {
        if (blockedByChainIds.length === 0) return [];
        const blockedByChainIdsJson = JSON.stringify(blockedByChainIds);
        const [dependents] = yield* step(
          execute(
            txCtx,
            prepared(
              "hasChainDependents",
              `
SELECT EXISTS (
  SELECT 1 FROM {{table_prefix}}job_blocker jb WHERE jb.blocked_by_chain_id IN (SELECT value FROM json_each(?))
) AS referenced
`,
              { params: [t.string()], columns: { referenced: t.number() }, readOnly: true },
            ),
            [blockedByChainIdsJson],
          ),
        );
        if (dependents.referenced === 0) return [];

        const scheduledRows = yield* step(
          execute(
            txCtx,
            prepared(
              "scheduleBlockedJobs",
              `
UPDATE {{table_prefix}}job
SET status = 'pending',
  scheduled_at = MAX(scheduled_at, datetime('now', 'subsec'))
WHERE status = 'blocked'
  AND id IN (
    SELECT jb.job_id FROM {{table_prefix}}job_blocker jb WHERE jb.blocked_by_chain_id IN (SELECT value FROM json_each(?))
  )
  AND NOT EXISTS (
    SELECT 1
    FROM {{table_prefix}}job_blocker jb
    LEFT JOIN {{table_prefix}}job h ON h.id = jb.blocked_by_chain_id
    WHERE jb.job_id = {{table_prefix}}job.id
      AND h.chain_status IS NOT 'completed'
  )
  AND ${FENCE_GUARD}
RETURNING id
`,
              { params: [t.string()], columns: { id: t.string() } },
            ),
            [blockedByChainIdsJson],
          ),
        );
        const scheduledJobIds = new Set(scheduledRows.map((row) => row.id));
        const blockerRows = yield* step(
          execute(
            txCtx,
            prepared(
              "getChainJobBlockersWithJobs",
              `
SELECT
  jb.job_id AS blocker_job_id,
  jb.blocked_by_chain_id AS blocker_chain_id,
  jb."index" AS blocker_index,
  jb.trace_context AS blocker_trace_context,
  {{job_columns:j}},
  {{chain_columns:h}}
FROM {{table_prefix}}job_blocker jb
JOIN {{table_prefix}}job j ON j.id = jb.job_id
JOIN {{table_prefix}}job h ON h.id = j.chain_id
WHERE jb.blocked_by_chain_id IN (SELECT value FROM json_each(?))
ORDER BY jb.job_id, jb."index"
`,
              {
                params: [t.string()],
                columns: {
                  ...dbBlockerColumns,
                  ...dbJobColumns,
                  ...dbChainColumns,
                },
                readOnly: true,
              },
            ),
            [blockedByChainIdsJson],
          ),
        );

        return blockerRows.map((row): StateDependentJob => ({
          jobId: row.blocker_job_id,
          blockedByChainId: row.blocker_chain_id,
          index: row.blocker_index,
          traceContext: row.blocker_trace_context,
          job: mapDbJobRowToStateJob(row),
          unblocked: scheduledJobIds.has(row.blocker_job_id),
        }));
      }),
    ),

    startWorker: pick(
      syncAsync(function* ({ txCtx, workerId, typeNames, concurrency, leaseMs }) {
        const [worker] = yield* step(
          execute(
            txCtx,
            prepared(
              "startWorker",
              `
INSERT INTO {{table_prefix}}worker (id, type_names, concurrency, lease_until, token)
SELECT ?, json(?), ?, datetime('now', 'subsec', '+' || (? / 1000.0) || ' seconds'), lower(hex(randomblob(16)))
WHERE ${FENCE_GUARD}
RETURNING *, lease_until <= datetime('now', 'subsec') AS expired
`,
              {
                params: [t.string(), t.string(), t.number(), t.number()],
                columns: dbWorkerColumns,
              },
            ),
            [workerId, JSON.stringify(typeNames), concurrency, leaseMs],
          ),
        );
        return mapDbWorkerToStateWorkerInfo(worker);
      }),
    ),

    extendWorkerLease: pick(
      syncAsync(function* ({ txCtx, workerId, workerToken, leaseMs }) {
        const [worker] = yield* step(
          execute(
            txCtx,
            prepared(
              "extendWorkerLease",
              `
UPDATE {{table_prefix}}worker
SET lease_until = datetime('now', 'subsec', '+' || (? / 1000.0) || ' seconds')
WHERE id = ?
  AND token = ?
  AND lease_until > datetime('now', 'subsec')
  AND ${FENCE_GUARD}
RETURNING *, lease_until <= datetime('now', 'subsec') AS expired
`,
              { params: [t.number(), t.string(), t.string()], columns: dbWorkerColumns },
            ),
            [leaseMs, workerId, workerToken],
          ),
        );
        return worker ? mapDbWorkerToStateWorkerInfo(worker) : undefined;
      }),
    ),

    stopWorker: pick(
      syncAsync(function* ({ txCtx, workerId, workerToken }) {
        const [worker] = yield* step(
          execute(
            txCtx,
            prepared(
              "stopWorker",
              `
DELETE FROM {{table_prefix}}worker
WHERE id = ?
  AND token = ?
  AND ${FENCE_GUARD}
RETURNING *, lease_until <= datetime('now', 'subsec') AS expired
`,
              { params: [t.string(), t.string()], columns: dbWorkerColumns },
            ),
            [workerId, workerToken],
          ),
        );
        return worker ? mapDbWorkerToStateWorkerInfo(worker) : undefined;
      }),
    ),

    getChainTypeNames: pick(
      syncAsync(function* ({ txCtx }) {
        const rows = yield* step(
          execute(
            txCtx,
            prepared(
              "getChainTypeNames",
              /* sql */ `
WITH RECURSIVE types AS (
  SELECT min(type_name) AS type_name FROM {{table_prefix}}job WHERE chain_index = 0
  UNION ALL
  SELECT (SELECT min(type_name) FROM {{table_prefix}}job WHERE chain_index = 0 AND type_name > types.type_name)
  FROM types WHERE types.type_name IS NOT NULL
)
SELECT type_name FROM types WHERE type_name IS NOT NULL
`,
              { params: [], columns: { type_name: t.string() }, readOnly: true },
            ),
          ),
        );
        return rows.map((r) => r.type_name);
      }),
    ),

    getJobTypeNames: pick(
      syncAsync(function* ({ txCtx }) {
        const rows = yield* step(
          execute(
            txCtx,
            prepared(
              "getJobTypeNames",
              /* sql */ `
WITH RECURSIVE types AS (
  SELECT min(type_name) AS type_name FROM {{table_prefix}}job
  UNION ALL
  SELECT (SELECT min(type_name) FROM {{table_prefix}}job WHERE type_name > types.type_name)
  FROM types WHERE types.type_name IS NOT NULL
)
SELECT type_name FROM types WHERE type_name IS NOT NULL
`,
              { params: [], columns: { type_name: t.string() }, readOnly: true },
            ),
          ),
        );
        return rows.map((r) => r.type_name);
      }),
    ),

    countChains: pick(
      syncAsync(function* ({ txCtx, filters }) {
        if (filters.length === 0) return [];

        const counts = filters.map((filter) => chainFilterConditions(filter));
        const [row] = yield* step(
          execute(
            txCtx,
            dynamic(
              `SELECT ${counts.map((count, index) => `(SELECT count(*) FROM (SELECT 1 ${count.sql} LIMIT ${countCap + 1})) AS c${index}`).join(", ")}`,
              {
                params: counts.flatMap((count) => count.paramTypes),
                columns: Object.fromEntries(filters.map((_, index) => [`c${index}`, t.number()])),
                readOnly: true,
              },
            ),
            counts.flatMap((count) => count.params),
          ),
        );

        return filters.map((_, index) => capCount(row[`c${index}`], countCap));
      }),
    ),

    countJobs: pick(
      syncAsync(function* ({ txCtx, filters }) {
        if (filters.length === 0) return [];

        const counts = filters.map((filter) => {
          const source = jobFilterConditions(filter);
          if (filter.status !== "pending" || filter.orderBy !== "scheduledAt") {
            return { ...source, sql: `SELECT 1 ${source.sql}` };
          }
          return {
            sql: chainPriorityLevels
              .map(
                (level) =>
                  `SELECT * FROM (SELECT 1 ${source.sql} AND j.priority = ${level} LIMIT ${countCap + 1})`,
              )
              .join(" UNION ALL "),
            params: chainPriorityLevels.flatMap(() => source.params),
            paramTypes: chainPriorityLevels.flatMap(() => source.paramTypes),
          };
        });
        const [row] = yield* step(
          execute(
            txCtx,
            dynamic(
              `SELECT ${counts.map((count, index) => `(SELECT count(*) FROM (${count.sql} LIMIT ${countCap + 1})) AS c${index}`).join(", ")}`,
              {
                params: counts.flatMap((count) => count.paramTypes),
                columns: Object.fromEntries(filters.map((_, index) => [`c${index}`, t.number()])),
                readOnly: true,
              },
            ),
            counts.flatMap((count) => count.params),
          ),
        );

        return filters.map((_, index) => capCount(row[`c${index}`], countCap));
      }),
    ),

    countWorkers: pick(
      syncAsync(function* ({ txCtx, filters }) {
        if (filters.length === 0) return [];

        const params: unknown[] = [];
        const paramTypes: DataType[] = [];
        const counts = filters.map((filter, index) => {
          const conditions = ["1"];
          if (filter.typeName !== undefined) {
            conditions.push("EXISTS (SELECT 1 FROM json_each(w.type_names) WHERE value = ?)");
            params.push(filter.typeName);
            paramTypes.push(t.string());
          }
          if (filter.expired !== undefined) {
            conditions.push(
              !filter.expired
                ? "w.lease_until > datetime('now', 'subsec')"
                : "w.lease_until <= datetime('now', 'subsec')",
            );
          }
          return `(SELECT count(*) FROM (SELECT 1 FROM {{table_prefix}}worker w WHERE ${conditions.join(" AND ")} LIMIT ${countCap + 1})) AS c${index}`;
        });
        const [row] = yield* step(
          execute(
            txCtx,
            dynamic(`SELECT ${counts.join(", ")}`, {
              params: paramTypes,
              columns: Object.fromEntries(filters.map((_, index) => [`c${index}`, t.number()])),
              readOnly: true,
            }),
            params,
          ),
        );

        return filters.map((_, index) => capCount(row[`c${index}`], countCap));
      }),
    ),

    countWorkerJobs: pick(
      syncAsync(function* ({ txCtx, filters }) {
        if (filters.length === 0) return [];

        const [row] = yield* step(
          execute(
            txCtx,
            dynamic(
              `SELECT ${filters.map((_, index) => `(SELECT count(*) FROM (SELECT 1 FROM {{table_prefix}}job j WHERE j.status = 'running' AND j.attempt_by = ? LIMIT ${countCap + 1})) AS c${index}`).join(", ")}`,
              {
                params: filters.map(() => t.string()),
                columns: Object.fromEntries(filters.map((_, index) => [`c${index}`, t.number()])),
                readOnly: true,
              },
            ),
            filters.map((filter) => filter.workerId),
          ),
        );

        return filters.map((_, index) => capCount(row[`c${index}`], countCap));
      }),
    ),

    listChains: pick(
      syncAsync(function* ({ txCtx, orderDirection, page, ...filter }) {
        const orderColumn = chainOrderColumns[filter.orderBy];
        const cursor = page.cursor
          ? decodeTimestampWithIdCursor(page.cursor, filter.orderBy)
          : null;
        const sortDirection = orderDirection === "desc" ? "DESC" : "ASC";
        const comparison = orderDirection === "desc" ? "<" : ">";
        const order = `ORDER BY head_job.${orderColumn} ${sortDirection}, head_job.id ${sortDirection}`;
        const source = chainFilterConditions(
          filter,
          cursor
            ? {
                sql: `(head_job.${orderColumn} ${comparison} ? OR (head_job.${orderColumn} = ? AND head_job.id ${comparison} ?))`,
                params: [isoToSqlite(cursor.value), isoToSqlite(cursor.value), cursor.id],
                paramTypes: [t.string(), t.string(), t.string()],
              }
            : undefined,
        );

        const rows = yield* step(
          execute(
            txCtx,
            dynamic(
              `SELECT {{job_columns:head_job}}, {{job_columns_prefixed:tail_job:tail_}} FROM (SELECT head_job.* ${source.sql} ${order} LIMIT ?) AS head_job${tailJoin("head_job")} ${order}`,
              {
                params: [...source.paramTypes, t.number()],
                columns: dbChainRowColumns,
                readOnly: true,
              },
            ),
            [...source.params, page.limit + 1],
          ),
        );

        const hasMore = rows.length > page.limit;
        const pageRows = hasMore ? rows.slice(0, page.limit) : rows;
        const lastRow = pageRows.at(-1);
        return {
          items: pageRows.map(mapDbChainRowToStateChain),
          nextCursor:
            hasMore && lastRow
              ? encodeCursor({
                  type: "timestampWithId",
                  sortKey: filter.orderBy,
                  value: sqliteDate(lastRow[orderColumn]!).toISOString(),
                  id: lastRow.id,
                })
              : null,
        };
      }),
    ),

    listJobs: pick(
      syncAsync(function* ({ txCtx, orderDirection, page, ...filter }) {
        const sortColumn = jobOrderColumns[filter.orderBy];
        const cursor = page.cursor
          ? decodeTimestampWithIdCursor(page.cursor, filter.orderBy)
          : null;
        const sortDirection = orderDirection === "desc" ? "DESC" : "ASC";
        const comparison = orderDirection === "desc" ? "<" : ">";
        const source = jobFilterConditions(
          filter,
          cursor
            ? {
                sql: `(j.${sortColumn} ${comparison} ? OR (j.${sortColumn} = ? AND j.id ${comparison} ?))`,
                params: [isoToSqlite(cursor.value), isoToSqlite(cursor.value), cursor.id],
                paramTypes: [t.string(), t.string(), t.string()],
              }
            : undefined,
        );

        const order = `ORDER BY j.${sortColumn} ${sortDirection}, j.id ${sortDirection}`;
        const levels =
          filter.status === "pending" && filter.orderBy === "scheduledAt"
            ? chainPriorityLevels.map((level) => ` AND j.priority = ${level}`)
            : [""];
        const rows = yield* step(
          execute(
            txCtx,
            dynamic(
              `SELECT {{job_columns:j}}, {{chain_columns:h}} FROM (SELECT j.* FROM (${levels
                .map((level) => `SELECT * FROM (SELECT j.* ${source.sql}${level} ${order} LIMIT ?)`)
                .join(
                  " UNION ALL ",
                )}) j ${order} LIMIT ?) j JOIN {{table_prefix}}job h ON h.id = j.chain_id ${order}`,
              {
                params: [...levels.flatMap(() => [...source.paramTypes, t.number()]), t.number()],
                columns: { ...dbJobColumns, ...dbChainColumns },
                readOnly: true,
              },
            ),
            [...levels.flatMap(() => [...source.params, page.limit + 1]), page.limit + 1],
          ),
        );

        const hasMore = rows.length > page.limit;
        const pageRows = hasMore ? rows.slice(0, page.limit) : rows;
        const lastRow = pageRows.at(-1);
        return {
          items: pageRows.map(mapDbJobRowToStateJob),
          nextCursor:
            hasMore && lastRow
              ? encodeCursor({
                  type: "timestampWithId",
                  sortKey: filter.orderBy,
                  value: sqliteDate(lastRow[sortColumn as keyof DbJob] as string).toISOString(),
                  id: lastRow.id,
                })
              : null,
        };
      }),
    ),

    listChainJobs: pick(
      syncAsync(function* ({ txCtx, chainId, orderDirection, page }) {
        const cursor = page.cursor ? decodeIdCursor(page.cursor) : null;
        const sortDirection = orderDirection === "asc" ? "ASC" : "DESC";
        const comparison = orderDirection === "asc" ? ">" : "<";

        const rows = yield* step(
          execute(
            txCtx,
            cursor
              ? dynamic(
                  `WITH start_row AS (
          SELECT c.chain_index AS start_chain_index
          FROM {{table_prefix}}job c
          WHERE c.id = ? AND c.chain_id = ?
        )
        SELECT {{job_columns:j}}, {{chain_columns:h}}
        FROM {{table_prefix}}job j, start_row s, {{table_prefix}}job h
        WHERE ${chainMembers("j")}
          AND h.id = ?
          AND j.chain_index ${comparison} s.start_chain_index
        ORDER BY j.chain_index ${sortDirection}, j.id ${sortDirection}
        LIMIT ?`,
                  {
                    params: [
                      idDataType,
                      idDataType,
                      idDataType,
                      idDataType,
                      idDataType,
                      t.number(),
                    ],
                    columns: { ...dbJobColumns, ...dbChainColumns },
                    readOnly: true,
                  },
                )
              : dynamic(
                  `SELECT {{job_columns:j}}, {{chain_columns:h}}
        FROM {{table_prefix}}job j, {{table_prefix}}job h
        WHERE ${chainMembers("j")}
          AND h.id = ?
        ORDER BY j.chain_index ${sortDirection}, j.id ${sortDirection}
        LIMIT ?`,
                  {
                    params: [idDataType, idDataType, idDataType, t.number()],
                    columns: { ...dbJobColumns, ...dbChainColumns },
                    readOnly: true,
                  },
                ),
            cursor
              ? [cursor.id, chainId, chainId, chainId, chainId, page.limit + 1]
              : [chainId, chainId, chainId, page.limit + 1],
          ),
        );

        const hasMore = rows.length > page.limit;
        const pageRows = hasMore ? rows.slice(0, page.limit) : rows;
        const chain = pageRows[0] ? mapDbChainColumns(chainId, pageRows[0]) : undefined;
        const lastRow = pageRows.at(-1);
        return {
          items: chain ? pageRows.map((row) => ({ ...mapDbJobToStateJob(row), chain })) : [],
          nextCursor: hasMore && lastRow ? encodeCursor({ type: "id", id: lastRow.id }) : null,
        };
      }),
    ),

    listBlockedJobs: pick(
      syncAsync(function* ({ txCtx, chainId, orderDirection, page }) {
        const cursor = page.cursor ? decodeTimestampWithIdCursor(page.cursor, "createdAt") : null;
        const conditions: string[] = [
          `j.id IN (SELECT jb.job_id FROM {{table_prefix}}job_blocker jb WHERE jb.blocked_by_chain_id = ?)`,
        ];
        const params: unknown[] = [chainId];
        const paramTypes: DataType[] = [idDataType];

        if (cursor) {
          const cursorValue = isoToSqlite(cursor.value);
          if (orderDirection === "desc") {
            conditions.push("(j.created_at < ? OR (j.created_at = ? AND j.id < ?))");
          } else {
            conditions.push("(j.created_at > ? OR (j.created_at = ? AND j.id > ?))");
          }
          params.push(cursorValue, cursorValue, cursor.id);
          paramTypes.push(t.string(), t.string(), t.string());
        }
        params.push(page.limit + 1);
        paramTypes.push(t.number());

        const sortDirection = orderDirection === "desc" ? "DESC" : "ASC";

        const rows = yield* step(
          execute(
            txCtx,
            dynamic(
              `SELECT {{job_columns:j}}, {{chain_columns:h}} FROM (SELECT j.* FROM {{table_prefix}}job j WHERE ${conditions.join(" AND ")} ORDER BY j.created_at ${sortDirection}, j.id ${sortDirection} LIMIT ?) j JOIN {{table_prefix}}job h ON h.id = j.chain_id ORDER BY j.created_at ${sortDirection}, j.id ${sortDirection}`,
              {
                params: paramTypes,
                columns: { ...dbJobColumns, ...dbChainColumns },
                readOnly: true,
              },
            ),
            params,
          ),
        );

        const hasMore = rows.length > page.limit;
        const pageRows = hasMore ? rows.slice(0, page.limit) : rows;
        const lastRow = pageRows.at(-1);
        return {
          items: pageRows.map(mapDbJobRowToStateJob),
          nextCursor:
            hasMore && lastRow
              ? encodeCursor({
                  type: "timestampWithId",
                  sortKey: "createdAt",
                  value: sqliteDate(lastRow.created_at).toISOString(),
                  id: lastRow.id,
                })
              : null,
        };
      }),
    ),

    listWorkers: pick(
      syncAsync(function* ({ txCtx, typeName, expired, orderDirection, page }) {
        const cursor = page.cursor ? decodeTimestampWithIdCursor(page.cursor, "startedAt") : null;
        const conditions: string[] = [
          "(? IS NULL OR EXISTS (SELECT 1 FROM json_each(w.type_names) WHERE value = ?))",
        ];
        const params: unknown[] = [typeName ?? null, typeName ?? null];
        const paramTypes: DataType[] = [t["string?"](), t["string?"]()];

        if (expired !== undefined) {
          conditions.push(
            !expired
              ? "w.lease_until > datetime('now', 'subsec')"
              : "w.lease_until <= datetime('now', 'subsec')",
          );
        }
        if (cursor) {
          const cursorValue = isoToSqlite(cursor.value);
          if (orderDirection === "desc") {
            conditions.push("(w.started_at < ? OR (w.started_at = ? AND w.id < ?))");
          } else {
            conditions.push("(w.started_at > ? OR (w.started_at = ? AND w.id > ?))");
          }
          params.push(cursorValue, cursorValue, cursor.id);
          paramTypes.push(t.string(), t.string(), t.string());
        }
        params.push(page.limit + 1);
        paramTypes.push(t.number());

        const sortDirection = orderDirection === "desc" ? "DESC" : "ASC";

        const rows = yield* step(
          execute(
            txCtx,
            dynamic(
              `SELECT w.*, w.lease_until <= datetime('now', 'subsec') AS expired FROM {{table_prefix}}worker w WHERE ${conditions.join(" AND ")} ORDER BY w.started_at ${sortDirection}, w.id ${sortDirection} LIMIT ?`,
              { params: paramTypes, columns: dbWorkerColumns, readOnly: true },
            ),
            params,
          ),
        );

        const hasMore = rows.length > page.limit;
        const pageRows = hasMore ? rows.slice(0, page.limit) : rows;
        const lastRow = pageRows.at(-1);
        return {
          items: pageRows.map(mapDbWorkerToStateWorkerInfo),
          nextCursor:
            hasMore && lastRow
              ? encodeCursor({
                  type: "timestampWithId",
                  sortKey: "startedAt",
                  value: sqliteDate(lastRow.started_at).toISOString(),
                  id: lastRow.id,
                })
              : null,
        };
      }),
    ),

    listWorkerJobs: pick(
      syncAsync(function* ({ txCtx, workerId, orderDirection, page }) {
        const cursor = page.cursor ? decodeTimestampWithIdCursor(page.cursor, "attemptAt") : null;
        const conditions: string[] = ["j.status = 'running'", "j.attempt_by = ?"];
        const params: unknown[] = [workerId];
        const paramTypes: DataType[] = [t.string()];

        if (cursor) {
          const cursorValue = isoToSqlite(cursor.value);
          if (orderDirection === "desc") {
            conditions.push("(j.attempt_at < ? OR (j.attempt_at = ? AND j.id < ?))");
          } else {
            conditions.push("(j.attempt_at > ? OR (j.attempt_at = ? AND j.id > ?))");
          }
          params.push(cursorValue, cursorValue, cursor.id);
          paramTypes.push(t.string(), t.string(), t.string());
        }
        params.push(page.limit + 1);
        paramTypes.push(t.number());

        const sortDirection = orderDirection === "desc" ? "DESC" : "ASC";

        const rows = yield* step(
          execute(
            txCtx,
            dynamic(
              `SELECT {{job_columns:j}}, {{chain_columns:h}} FROM (SELECT j.* FROM {{table_prefix}}job j WHERE ${conditions.join(" AND ")} ORDER BY j.attempt_at ${sortDirection}, j.id ${sortDirection} LIMIT ?) j JOIN {{table_prefix}}job h ON h.id = j.chain_id ORDER BY j.attempt_at ${sortDirection}, j.id ${sortDirection}`,
              {
                params: paramTypes,
                columns: { ...dbJobColumns, ...dbChainColumns },
                readOnly: true,
              },
            ),
            params,
          ),
        );

        const hasMore = rows.length > page.limit;
        const pageRows = hasMore ? rows.slice(0, page.limit) : rows;
        const lastRow = pageRows.at(-1);
        return {
          items: pageRows.map(mapDbJobRowToStateJob),
          nextCursor:
            hasMore && lastRow
              ? encodeCursor({
                  type: "timestampWithId",
                  sortKey: "attemptAt",
                  value: sqliteDate(lastRow.attempt_at!).toISOString(),
                  id: lastRow.id,
                })
              : null,
        };
      }),
    ),

    migrateToLatest: () => migrateSchemaToLatest(stateProvider, applyTemplate),
  };

  return sync
    ? ({
        sync: true,
        ...adapter,
        close: close.sync,
        [Symbol.dispose]: close.sync,
      } as SqliteStateAdapter<TTxContext, TJobId, TWorkerId, "sync">)
    : ({
        ...adapter,
        close: close.async,
        [Symbol.asyncDispose]: close.async,
      } as SqliteStateAdapter<TTxContext, TJobId, TWorkerId>);
}

/**
 * SQLite state adapter type. Includes `migrateToLatest` for schema migrations. In the `"sync"`
 * mode, returned over a provider with `sync: true`, every method returns its result directly.
 *
 * @typeParam TMode - Whether the methods return promises or plain values
 */
export type SqliteStateAdapter<
  TTxContext extends BaseTxContext,
  TJobId extends string = UUID,
  TWorkerId extends string = UUID,
  TMode extends Mode = "async",
> = TMode extends Mode
  ? StateAdapter<TTxContext, TJobId, TWorkerId, TMode> & {
      /**
       * Create or upgrade the schema.
       */
      migrateToLatest: () => ModeResult<TMode, MigrationResult>;
    }
  : never;

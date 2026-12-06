import { createLatch } from "@queuert/helpers/latch";
import {
  type DataType,
  type MigrationResult,
  type RuntimeType,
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
  type ChainPriority,
  chainPriorityLevels,
  type BaseTxContext,
  type OrderDirection,
  type RetryConfig,
  SchemaFencedError,
  type StateAdapter,
  type StateBlockedJob,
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
  retryConfigViolations,
  withRetry,
} from "queuert/internal";

import type { MysqlStateProvider } from "../state-provider/state-provider.mysql.ts";
import { migrateSchemaToLatest } from "./state-schema.migrations.mysql.ts";
import { SCHEMA_VERSION } from "./state-schema.mysql.ts";

type UUID = ReturnType<typeof crypto.randomUUID>;

type Row = Record<string, unknown>;

type StatementTypes = {
  params?: readonly DataType[];
  columns?: Record<string, DataType>;
  readOnly?: boolean;
};

const DB_JOB_COLUMNS = [
  "id",
  "type_name",
  "chain_id",
  "chain_index",
  "continued_to_id",
  "input",
  "output",
  "status",
  "created_at",
  "scheduled_at",
  "completed_at",
  "completed_by",
  "attempt",
  "consecutive_failures",
  "priority",
  "last_attempt_error",
  "last_reschedule_reason",
  "last_attempt_at",
  "attempt_at",
  "attempt_by",
  "attempt_token",
  "chain_status",
  "chain_completed_at",
  "chain_due_since",
  "chain_deduplication_key",
  "chain_trace_context",
  "trace_context",
  "blocking",
] as const;

const DB_CHAIN_COLUMNS = [
  "id",
  "type_name",
  "chain_status",
  "created_at",
  "chain_completed_at",
  "chain_due_since",
  "chain_deduplication_key",
  "chain_trace_context",
  "blocking",
] as const;

const DB_TEXT_CAST_COLUMNS = new Set<string>([
  "input",
  "output",
  "created_at",
  "scheduled_at",
  "completed_at",
  "last_attempt_at",
  "attempt_at",
  "chain_completed_at",
  "chain_due_since",
]);

const chainOrderColumns = {
  createdAt: "created_at",
  completedAt: "chain_completed_at",
  dueSince: "chain_due_since",
} as const;

const COLLATIONS = { mysql: "utf8mb4_0900_bin", mariadb: "utf8mb4_nopad_bin" } as const;

const NULLABLE_TYPES: Partial<Record<RuntimeType, DataType>> = {
  string: t["string?"](),
  number: t["number?"](),
  boolean: t["boolean?"](),
  uuid: t["uuid?"](),
  json: t["json?"](),
};

const prefixColumns = (types: Record<string, DataType>, prefix: string): Record<string, DataType> =>
  Object.fromEntries(Object.entries(types).map(([name, type]) => [`${prefix}${name}`, type]));

const nullableColumns = (types: Record<string, DataType>): Record<string, DataType> =>
  Object.fromEntries(
    Object.entries(types).map(([name, type]) => [name, NULLABLE_TYPES[type.type] ?? type]),
  );

const pickColumns = (
  types: Record<string, DataType>,
  names: readonly string[],
): Record<string, DataType> => Object.fromEntries(names.map((name) => [name, types[name]]));

const selectColumns = (columns: readonly string[], alias: string, prefix: string): string =>
  columns
    .map((column) =>
      DB_TEXT_CAST_COLUMNS.has(column)
        ? `CAST(${alias}.${column} AS CHAR) AS ${prefix}${column}`
        : `${alias}.${column} AS ${prefix}${column}`,
    )
    .join(", ");

const selectJob = (alias: string, prefix = ""): string =>
  selectColumns(DB_JOB_COLUMNS, alias, prefix);
const selectChain = (alias: string, prefix: string): string =>
  selectColumns(DB_CHAIN_COLUMNS, alias, prefix);

const selectWorker = (alias: string): string =>
  `${alias}.id, CAST(${alias}.type_names AS CHAR) AS type_names, ${alias}.concurrency, CAST(${alias}.started_at AS CHAR) AS started_at, CAST(${alias}.lease_until AS CHAR) AS lease_until, ${alias}.token, ${alias}.lease_until <= UTC_TIMESTAMP(6) AS expired`;

const formatTimestamp = (date: Date): string => date.toISOString().slice(0, 23).replace("T", " ");

const parseTimestamp = (value: unknown): Date =>
  new Date(`${String(value).slice(0, 23).replace(" ", "T")}Z`);

const parseNullableTimestamp = (value: unknown): Date | null =>
  value == null ? null : parseTimestamp(value);

const parseJson = (value: unknown): unknown =>
  value == null ? null : typeof value === "string" ? JSON.parse(value) : value;

const toBoolean = (value: unknown): boolean => Boolean(Number(value));

const toJsonParam = (value: unknown): string =>
  JSON.stringify(value, (_key, item: unknown) => (item === null ? undefined : item));

const stringifyOptional = (value: unknown): string | undefined =>
  value === undefined ? undefined : JSON.stringify(value);

const capCount = (count: unknown, countCap: number): StateCount => ({
  count: Math.min(Number(count), countCap),
  hasMore: Number(count) > countCap,
});

const compareBy =
  <T>(key: (item: T) => string) =>
  (left: T, right: T): number =>
    key(left) < key(right) ? -1 : key(left) > key(right) ? 1 : 0;

const sortedIdsParam = (ids: string[]): string => JSON.stringify([...new Set(ids)].sort());

const orderBlockersFirst = (edges: { id: string; blockerId: string | null }[]): string[] => {
  const blockerIdsById = Map.groupBy(edges, (edge) => edge.id);
  const depths = new Map<string, number>();
  const depthOf = (id: string, visiting: Set<string>): number => {
    const known = depths.get(id);
    if (known !== undefined) return known;
    if (visiting.has(id)) return 0;
    visiting.add(id);
    const depth = Math.max(
      0,
      ...(blockerIdsById.get(id) ?? []).flatMap(({ blockerId }) =>
        blockerId === null || !blockerIdsById.has(blockerId)
          ? []
          : [depthOf(blockerId, visiting) + 1],
      ),
    );
    visiting.delete(id);
    depths.set(id, depth);
    return depth;
  };
  return [...blockerIdsById.keys()]
    .map((id) => ({ id, depth: depthOf(id, new Set()) }))
    .sort((a, b) => a.depth - b.depth || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0))
    .map(({ id }) => id);
};

const mapDbJobToStateJobInfo = (row: Row, prefix = ""): StateJobInfo | undefined => {
  const column = (name: (typeof DB_JOB_COLUMNS)[number]): unknown => row[`${prefix}${name}`];
  if (column("id") == null) return undefined;
  return {
    id: column("id") as string,
    typeName: column("type_name") as string,
    chainId: column("chain_id") as string,
    chainIndex: Number(column("chain_index")),
    continuedToId: (column("continued_to_id") as string | null) ?? null,
    input: parseJson(column("input")),
    output: parseJson(column("output")),
    status: column("status") as StateJobStatus,
    createdAt: parseTimestamp(column("created_at")),
    scheduledAt: parseTimestamp(column("scheduled_at")),
    completedAt: parseNullableTimestamp(column("completed_at")),
    completedBy: (column("completed_by") as string | null) ?? null,
    attempt: Number(column("attempt")),
    consecutiveFailures: Number(column("consecutive_failures")),
    priority: Number(column("priority")) as ChainPriority,
    lastAttemptAt: parseNullableTimestamp(column("last_attempt_at")),
    lastAttemptError: (column("last_attempt_error") as string | null) ?? null,
    lastRescheduleReason: (column("last_reschedule_reason") as string | null) ?? null,
    attemptAt: parseNullableTimestamp(column("attempt_at")),
    attemptBy: (column("attempt_by") as string | null) ?? null,
    attemptToken: (column("attempt_token") as string | null) ?? null,
    traceContext: (column("trace_context") as string | null) ?? null,
  };
};

const mapDbHeadToStateChainInfo = (row: Row, prefix: string): StateChainInfo => ({
  id: row[`${prefix}id`] as string,
  typeName: row[`${prefix}type_name`] as string,
  status: row[`${prefix}chain_status`] as StateChainStatus,
  deduplicationKey: (row[`${prefix}chain_deduplication_key`] as string | null) ?? null,
  createdAt: parseTimestamp(row[`${prefix}created_at`]),
  dueSince: parseTimestamp(row[`${prefix}chain_due_since`] ?? row[`${prefix}created_at`]),
  completedAt: parseNullableTimestamp(row[`${prefix}chain_completed_at`]),
  traceContext: (row[`${prefix}chain_trace_context`] as string | null) ?? null,
  blocking: toBoolean(row[`${prefix}blocking`]),
});

const mapDbChainRowToStateChain = (row: Row): StateChain => ({
  ...mapDbHeadToStateChainInfo(row, "h_"),
  head: mapDbJobToStateJobInfo(row, "h_")!,
  tail: mapDbJobToStateJobInfo(row, "t_"),
});

const mapDbJobRowToStateJob = (row: Row): StateJob => ({
  ...mapDbJobToStateJobInfo(row)!,
  chain: mapDbHeadToStateChainInfo(row, "c_"),
});

const mapDbWorkerToStateWorkerInfo = (row: Row): StateWorkerInfo => ({
  id: row.id as string,
  typeNames: parseJson(row.type_names) as string[],
  concurrency: Number(row.concurrency),
  startedAt: parseTimestamp(row.started_at),
  leaseUntil: parseTimestamp(row.lease_until),
  token: row.token as string,
  expired: toBoolean(row.expired),
});

const mapDbBlockerRowToStateBlockedJob = <TJob extends StateJobInfo>(
  row: Row,
  job: TJob,
): Omit<StateBlockedJob, "job"> & { job: TJob } => ({
  jobId: row.b_job_id as string,
  blockedByChainId: row.b_blocked_by_chain_id as string,
  index: Number(row.b_index),
  traceContext: (row.b_trace_context as string | null) ?? null,
  job,
});

const resolveIdColumnType = (preset: string, collation: string, name: string): string => {
  if (preset === "uuid") return "CHAR(36) CHARACTER SET ascii COLLATE ascii_bin";
  const length = Number(/^varchar\((\d+)\)$/i.exec(preset)?.[1]);
  if (Number.isInteger(length) && length >= 1 && length <= 255) {
    return `VARCHAR(${length}) CHARACTER SET utf8mb4 COLLATE ${collation}`;
  }
  throw new Error(
    `Invalid ${name}: "${preset}". Expected "uuid" or "varchar(n)" with n from 1 to 255.`,
  );
};

/**
 * Create a state adapter backed by MySQL 8.4+ or MariaDB 11.4+ (InnoDB). Returns the adapter
 * with a `migrateToLatest()` method for schema migrations.
 *
 * Transactions passed to Queuert may run at READ COMMITTED, REPEATABLE READ or SERIALIZABLE, mixed
 * freely, with REPEATABLE READ and SERIALIZABLE experimental; transactions the adapter opens run
 * at READ COMMITTED. The adapter retries deadlocks (`1213`) and MariaDB snapshot conflicts
 * (`1020`) in the transactions and statements it runs itself, as `transactionRetry` configures;
 * transactions passed to Queuert raise them to the caller.
 *
 * @param options - MySQL state adapter configuration.
 * @throws Error if `schema` or `tablePrefix` is not a valid SQL identifier, or if `jobIdType` or
 * `workerIdType` is not a supported preset.
 * @throws TypeError if a `transactionRetry` field holds an invalid value.
 *
 * @experimental
 */
export const createMysqlStateAdapter = <
  TTxContext extends BaseTxContext,
  TJobId extends string = UUID,
  TWorkerId extends string = UUID,
>({
  stateProvider,
  dialect,
  schema,
  tablePrefix = "queuert_",
  jobIdType = "uuid",
  workerIdType = "uuid",
  generateJobId,
  validateJobId,
  generateWorkerId,
  validateWorkerId,
  maxBlockersPerJob,
  countCap: countCapOption,
  transactionRetry = { maxTries: 5, initialDelayMs: 50, maxDelayMs: 50 },
}: {
  /** MySQL state provider wrapping the database connection. */
  stateProvider: MysqlStateProvider<TTxContext>;
  /** The server the adapter talks to. */
  dialect: "mysql" | "mariadb";
  /** Database that holds the tables. @defaultValue the connection's current database */
  schema?: string;
  /** Prefix for all table names. @defaultValue `"queuert_"` */
  tablePrefix?: string;
  /**
   * Job ID column preset: `"uuid"` (`CHAR(36)`, `ascii_bin`) or `"varchar(n)"` with `n` from 1 to
   * 255. @defaultValue `"uuid"`
   */
  jobIdType?: "uuid" | `varchar(${number})`;
  /**
   * Worker ID column preset: `"uuid"` (`CHAR(36)`, `ascii_bin`) or `"varchar(n)"` with `n` from 1
   * to 255. @defaultValue `"uuid"`
   */
  workerIdType?: "uuid" | `varchar(${number})`;
  /** Function to generate new job IDs. @defaultValue `() => crypto.randomUUID()` */
  generateJobId?: () => TJobId;
  /** Predicate returning `true` if the job ID is acceptable. */
  validateJobId?: (id: TJobId) => boolean;
  /** Function to generate the worker ID of a worker runner created without one. */
  generateWorkerId?: () => TWorkerId;
  /** Predicate returning `true` if the worker ID is acceptable. */
  validateWorkerId?: (id: TWorkerId) => boolean;
  /** Most blocker chains a single job may declare. @defaultValue `100` */
  maxBlockersPerJob?: number;
  /**
   * Count at which `countChains`, `countJobs`, `countWorkers` and `countWorkerJobs` stop counting
   * a filter and report `hasMore: true`.
   *
   * @defaultValue `10_000`
   */
  countCap?: number;
  /**
   * Retries of the transactions and statements the adapter runs itself, such as acquisition, lease
   * renewal or a reclaim, after a deadlock (`1213`) or a MariaDB snapshot conflict (`1020`); the
   * failure of the last try is thrown.
   *
   * @defaultValue `{ maxTries: 5, initialDelayMs: 50, maxDelayMs: 50 }`
   */
  transactionRetry?: RetryConfig;
}): MysqlStateAdapter<TTxContext, TJobId, TWorkerId> => {
  if (schema !== undefined) validateSqlIdentifier(schema, "schema");
  validateSqlIdentifier(tablePrefix, "tablePrefix");
  const transactionRetryViolations = retryConfigViolations("transactionRetry", transactionRetry);
  if (transactionRetryViolations.length > 0) {
    throw new TypeError(
      `createMysqlStateAdapter: invalid configuration:\n${transactionRetryViolations.map((v) => `  - ${v}`).join("\n")}`,
    );
  }
  const collation = COLLATIONS[dialect];

  const closed = createLatch();
  const config = resolveStateAdapterConfig<TJobId, TWorkerId>({
    generateJobId,
    validateJobId,
    generateWorkerId,
    validateWorkerId,
    maxBlockersPerJob,
    countCap: countCapOption,
  });
  const { countCap } = config;

  const qualifiedPrefix = schema === undefined ? tablePrefix : `${schema}.${tablePrefix}`;
  const fenceTableName = `${tablePrefix}schema_fence_v${SCHEMA_VERSION}`.toLowerCase();
  const applyTemplate = createTemplateApplier(
    {
      prefix: qualifiedPrefix,
      name_prefix: tablePrefix,
      job_id_type: resolveIdColumnType(jobIdType, collation, "jobIdType"),
      worker_id_type: resolveIdColumnType(workerIdType, collation, "workerIdType"),
      name_type: `VARCHAR(255) CHARACTER SET utf8mb4 COLLATE ${collation}`,
      collation,
      fence_guard: `NOT EXISTS (SELECT 1 FROM ${qualifiedPrefix}schema_fence_v${SCHEMA_VERSION} WHERE 1 = 0)`,
    },
    {
      for_update: (...aliases: string[]) =>
        dialect === "mysql" ? `FOR UPDATE OF ${aliases.join(", ")}` : "FOR UPDATE",
      for_share: (...aliases: string[]) =>
        dialect === "mysql" ? `FOR SHARE OF ${aliases.join(", ")}` : "LOCK IN SHARE MODE",
    },
  );
  const templateCache = createTemplateCache();

  const prepared = (id: string, text: string, types: StatementTypes = {}): TypedSql =>
    templateCache.getOrCompute(id, () => applyTemplate(sql(text, { id, ...types })));
  const dynamic = (text: string, types: StatementTypes = {}): TypedSql =>
    applyTemplate(sql(text, { readOnly: true, ...types }));

  const jobIdDataType = jobIdType === "uuid" ? t.uuid() : t.string();
  const nullableJobIdDataType = jobIdType === "uuid" ? t["uuid?"]() : t["string?"]();
  const workerIdDataType = workerIdType === "uuid" ? t.uuid() : t.string();
  const nullableWorkerIdDataType = workerIdType === "uuid" ? t["uuid?"]() : t["string?"]();
  const dbJobColumns: Record<(typeof DB_JOB_COLUMNS)[number], DataType> = {
    id: jobIdDataType,
    type_name: t.string(),
    chain_id: jobIdDataType,
    chain_index: t.number(),
    continued_to_id: nullableJobIdDataType,
    input: t["string?"](),
    output: t["string?"](),
    status: t.string(),
    created_at: t.string(),
    scheduled_at: t.string(),
    completed_at: t["string?"](),
    completed_by: nullableWorkerIdDataType,
    attempt: t.number(),
    consecutive_failures: t.number(),
    priority: t.number(),
    last_attempt_error: t["string?"](),
    last_reschedule_reason: t["string?"](),
    last_attempt_at: t["string?"](),
    attempt_at: t["string?"](),
    attempt_by: nullableWorkerIdDataType,
    attempt_token: t["uuid?"](),
    chain_status: t["string?"](),
    chain_completed_at: t["string?"](),
    chain_due_since: t["string?"](),
    chain_deduplication_key: t["string?"](),
    chain_trace_context: t["string?"](),
    trace_context: t["string?"](),
    blocking: t.number(),
  };
  const dbChainColumns = prefixColumns(pickColumns(dbJobColumns, DB_CHAIN_COLUMNS), "c_");
  const dbChainRowColumns = {
    ...prefixColumns(dbJobColumns, "h_"),
    ...nullableColumns(prefixColumns(dbJobColumns, "t_")),
  };
  const dbJobRowColumns = { ...dbJobColumns, ...dbChainColumns };
  const dbWorkerColumns = {
    id: workerIdDataType,
    type_names: t.string(),
    concurrency: t.number(),
    started_at: t.string(),
    lease_until: t.string(),
    token: t.uuid(),
    expired: t.number(),
  };
  const dbBlockerColumns = {
    b_job_id: jobIdDataType,
    b_blocked_by_chain_id: jobIdDataType,
    b_index: t.number(),
    b_trace_context: t["string?"](),
  };

  const isFenceError = (error: unknown): boolean => {
    const classified = stateProvider.classifyError({ error });
    if (classified?.kind !== "undefined_table") return false;
    const tableName = classified.tableName.toLowerCase();
    return schema === undefined
      ? tableName.endsWith(`.${fenceTableName}`)
      : tableName === `${schema.toLowerCase()}.${fenceTableName}`;
  };

  const retryOwnWork = async <T>(fn: () => Promise<T>): Promise<T> =>
    withRetry(
      fn,
      transactionRetry,
      (error) => stateProvider.classifyError({ error })?.kind === "transaction_conflict",
    );

  const execute = async (
    txCtx: TTxContext | undefined,
    typedSql: TypedSql,
    params: unknown[] = [],
  ): Promise<Row[]> => {
    const run = async () =>
      (await stateProvider.executeSql({
        txCtx,
        id: typedSql.id,
        sql: typedSql.sql,
        params,
        paramTypes: extractParamTypes(typedSql.params),
        columnTypes: extractColumnTypes(typedSql.columns),
        readOnly: typedSql.readOnly,
      })) as Row[];
    try {
      return await (txCtx === undefined ? retryOwnWork(run) : run());
    } catch (error) {
      if (isFenceError(error)) {
        throw new SchemaFencedError(
          `Write fenced: the schema has no write fence of version ${SCHEMA_VERSION}. A newer schema dropped it, or migrateToLatest() has not run yet`,
          { codeVersion: SCHEMA_VERSION, cause: error },
        );
      }
      throw error;
    }
  };

  const withOwnTransaction = async <T>(
    txCtx: TTxContext | undefined,
    fn: (txCtx: TTxContext) => Promise<T>,
  ): Promise<T> =>
    txCtx ? fn(txCtx) : retryOwnWork(async () => stateProvider.withTransaction(fn));

  const tailJoin = (headAlias: string, tailAlias: string) =>
    `LEFT JOIN {{prefix}}job ${tailAlias} FORCE INDEX (PRIMARY) ON ${tailAlias}.id = (SELECT tail_lookup.id FROM {{prefix}}job tail_lookup WHERE tail_lookup.chain_id = ${headAlias}.id AND tail_lookup.chain_index > 0 ORDER BY tail_lookup.chain_index DESC LIMIT 1)`;
  const jobFilterQuery = ({
    typeName,
    minConsecutiveFailures,
    from,
    to,
    status,
    orderBy,
  }: StateJobFilter) => {
    const orderColumn = {
      createdAt: "created_at",
      scheduledAt: "scheduled_at",
      completedAt: "completed_at",
      attemptAt: "attempt_at",
    }[orderBy];
    const statusTimestampColumn =
      status === undefined
        ? undefined
        : {
            blocked: "scheduled_at",
            pending: "scheduled_at",
            running: "attempt_at",
            completed: "completed_at",
          }[status];
    const sortColumn = statusTimestampColumn === orderColumn ? "status_ts" : orderColumn;
    const conditions = ["j.type_name = ?"];
    const params: unknown[] = [typeName];
    const paramTypes: DataType[] = [t.string()];
    if (status !== undefined) conditions.push(`j.status = '${status}'`);
    if (minConsecutiveFailures !== undefined) {
      conditions.push("j.consecutive_failures >= ?");
      params.push(minConsecutiveFailures);
      paramTypes.push(t.number());
    }
    if (from) {
      conditions.push(`j.${sortColumn} >= ?`);
      params.push(formatTimestamp(from));
      paramTypes.push(t.string());
    }
    if (to) {
      conditions.push(`j.${sortColumn} < ?`);
      params.push(formatTimestamp(new Date(to.getTime() + 1)));
      paramTypes.push(t.string());
    }
    return { orderColumn, sortColumn, conditions, params, paramTypes };
  };
  const chainFilterQuery = (
    { typeName, blocking, from, to, status, orderBy }: StateChainFilter,
    {
      orderDirection,
      cursor,
      limit,
    }: {
      orderDirection?: OrderDirection;
      cursor?: { value: string; id: string } | null;
      limit: number;
    },
  ) => {
    const orderColumn = chainOrderColumns[orderBy];
    const conditions = [
      "h.type_name = ?",
      status === undefined ? "h.chain_index = 0" : `h.chain_status = '${status}'`,
    ];
    const params: unknown[] = [typeName];
    const paramTypes: DataType[] = [t.string()];
    if (blocking !== undefined) conditions.push(`h.blocking = ${blocking ? "TRUE" : "FALSE"}`);
    if (from) {
      conditions.push(`h.${orderColumn} >= ?`);
      params.push(formatTimestamp(from));
      paramTypes.push(t.string());
    }
    if (to) {
      conditions.push(`h.${orderColumn} < ?`);
      params.push(formatTimestamp(new Date(to.getTime() + 1)));
      paramTypes.push(t.string());
    }
    if (cursor) {
      const comparison = orderDirection === "desc" ? "<" : ">";
      conditions.push(
        `(h.${orderColumn} ${comparison} ? OR (h.${orderColumn} = ? AND h.id ${comparison} ?))`,
      );
      params.push(cursor.value, cursor.value, cursor.id);
      paramTypes.push(t.string(), t.string(), jobIdDataType);
    }
    params.push(limit);
    paramTypes.push(t.number());
    const pageIndex =
      orderColumn === "chain_due_since"
        ? "chain_due_idx"
        : blocking === true
          ? "chain_blocking_idx"
          : orderColumn === "created_at"
            ? status === undefined
              ? "chain_idx"
              : "chain_running_idx"
            : status === "completed"
              ? "chain_completed_idx"
              : undefined;
    const direction = orderDirection === "desc" ? "DESC" : "ASC";
    const order =
      orderDirection === undefined
        ? ""
        : ` ORDER BY h.${orderColumn} ${direction}, h.id ${direction}`;
    return {
      orderColumn,
      sql: `SELECT h.id FROM {{prefix}}job h${pageIndex ? ` FORCE INDEX ({{name_prefix}}${pageIndex})` : ""} WHERE ${conditions.join(" AND ")}${order} LIMIT ?`,
      params,
      paramTypes,
    };
  };
  const stateJobSelect = `SELECT ${selectJob("j")}, ${selectChain("h", "c_")} FROM {{prefix}}job j JOIN {{prefix}}job h ON h.id = j.chain_id`;
  const scheduleExpression = (alias: string) =>
    `GREATEST(COALESCE(${alias}.scheduled_at, UTC_TIMESTAMP(6) + INTERVAL ROUND(${alias}.schedule_after_ms * 1000) MICROSECOND, UTC_TIMESTAMP(6)), UTC_TIMESTAMP(6))`;

  const readChains = async (
    txCtx: TTxContext | undefined,
    chainIds: string[],
  ): Promise<Map<string, StateChain>> => {
    const rows = await execute(
      txCtx,
      prepared(
        "getChains",
        `SELECT ${selectJob("h", "h_")}, ${selectJob("t", "t_")} FROM JSON_TABLE(?, '$[*]' COLUMNS (id {{job_id_type}} PATH '$')) d STRAIGHT_JOIN {{prefix}}job h FORCE INDEX (PRIMARY) ON h.id = d.id ${tailJoin("h", "t")} WHERE h.chain_index = 0`,
        {
          params: [t.string()],
          columns: dbChainRowColumns,
          readOnly: true,
        },
      ),
      [JSON.stringify(chainIds)],
    );
    return new Map(rows.map((row) => [row.h_id as string, mapDbChainRowToStateChain(row)]));
  };

  const readPresentLevels = async (
    txCtx: TTxContext | undefined,
    levels: { typeName: string; priority: number }[],
  ): Promise<{ typeName: string; priority: number }[]> => {
    const rows = await execute(
      txCtx,
      prepared(
        "readPresentLevels",
        `
SELECT l.type_name, l.priority
FROM JSON_TABLE(?, '$[*]' COLUMNS (
  type_name {{name_type}} PATH '$.typeName',
  priority SMALLINT PATH '$.priority'
)) l
WHERE EXISTS (
  SELECT 1 FROM {{prefix}}job p FORCE INDEX ({{name_prefix}}job_status_idx)
  WHERE p.type_name = l.type_name AND p.status = 'pending' AND p.priority = l.priority
)`,
        {
          params: [t.string()],
          columns: { type_name: t.string(), priority: t.number() },
        },
      ),
      [JSON.stringify(levels)],
    );
    return rows.map((row) => ({
      typeName: row.type_name as string,
      priority: Number(row.priority),
    }));
  };

  const planFromDueJobs = (dueJobs: string): string => `
WITH due_jobs AS (
  ${dueJobs}
),
numbered_jobs AS (
  SELECT type_name, priority, picked_ts, batch_limit,
    ROW_NUMBER() OVER (PARTITION BY type_name ORDER BY priority DESC, picked_ts) - 1 AS position
  FROM due_jobs
),
picked_types AS (
  SELECT type_name, COUNT(*) * MAX(batch_limit) AS picked_jobs
  FROM (
    SELECT type_name, batch_limit
    FROM numbered_jobs
    WHERE position MOD batch_limit = 0
    ORDER BY priority DESC, picked_ts, type_name
    LIMIT ?
  ) AS batch_heads
  GROUP BY type_name
)
SELECT n.type_name, n.priority, COUNT(*) AS jobs
FROM numbered_jobs n
JOIN picked_types p ON p.type_name = n.type_name
WHERE n.position < p.picked_jobs
GROUP BY n.type_name, n.priority
ORDER BY n.priority DESC, n.type_name`;

  const planLevelQuotas = async (
    txCtx: TTxContext,
    levels: { typeName: string; priority: number }[],
    batchLimits: Record<string, number>,
    limit: number,
  ): Promise<{ typeName: string; priority: number; jobs: number }[]> => {
    const presentLevels =
      new Set(levels.map(({ typeName }) => typeName)).size === 1
        ? levels
        : await readPresentLevels(txCtx, levels);
    if (presentLevels.length === 0) return [];
    const rows = await execute(
      txCtx,
      prepared(
        `planPendingJobBatches:${presentLevels.length}`,
        planFromDueJobs(
          presentLevels
            .map(
              () =>
                `(SELECT type_name, priority, status_ts AS picked_ts, CAST(? AS UNSIGNED) AS batch_limit FROM {{prefix}}job FORCE INDEX ({{name_prefix}}job_status_idx) WHERE type_name = ? AND status = 'pending' AND priority = ? AND status_ts <= UTC_TIMESTAMP(6) ORDER BY status_ts LIMIT ?)`,
            )
            .join("\n  UNION ALL\n  "),
        ),
        {
          params: [
            ...presentLevels.flatMap(() => [t.number(), t.string(), t.number(), t.number()]),
            t.number(),
          ],
          columns: { type_name: t.string(), priority: t.number(), jobs: t.number() },
        },
      ),
      [
        ...presentLevels.flatMap(({ typeName, priority }) => [
          batchLimits[typeName],
          typeName,
          priority,
          limit * batchLimits[typeName],
        ]),
        limit,
      ],
    );
    return rows.map((row) => ({
      typeName: row.type_name as string,
      priority: Number(row.priority),
      jobs: Number(row.jobs),
    }));
  };

  const lockPendingJobsOfType = async (
    txCtx: TTxContext,
    typeName: string,
    jobs: number,
  ): Promise<Row[]> =>
    execute(
      txCtx,
      prepared(
        "lockPendingJobsOfType",
        `(${chainPriorityLevels
          .map(
            (level) =>
              `SELECT id, type_name FROM {{prefix}}job FORCE INDEX ({{name_prefix}}job_status_idx) WHERE type_name = ? AND status = 'pending' AND priority = ${level} AND status_ts <= UTC_TIMESTAMP(6) ORDER BY status_ts LIMIT ? FOR UPDATE SKIP LOCKED`,
          )
          .join(")\nUNION ALL\n(")})\nLIMIT ?`,
        {
          params: [...chainPriorityLevels.flatMap(() => [t.string(), t.number()]), t.number()],
          columns: { id: jobIdDataType, type_name: t.string() },
        },
      ),
      [...chainPriorityLevels.flatMap(() => [typeName, jobs]), jobs],
    );

  const lockPlannedQuotas = async (
    txCtx: TTxContext,
    quotas: { typeName: string; priority: number; jobs: number }[],
  ): Promise<Row[]> =>
    execute(
      txCtx,
      prepared(
        `lockPendingJobs:${quotas.length}`,
        quotas
          .map(
            () =>
              `(SELECT id, type_name, priority FROM {{prefix}}job FORCE INDEX ({{name_prefix}}job_status_idx) WHERE type_name = ? AND status = 'pending' AND priority = ? AND status_ts <= UTC_TIMESTAMP(6) ORDER BY status_ts LIMIT ? FOR UPDATE SKIP LOCKED)`,
          )
          .join("\nUNION ALL\n"),
        {
          params: quotas.flatMap(() => [t.string(), t.number(), t.number()]),
          columns: { id: jobIdDataType, type_name: t.string(), priority: t.number() },
        },
      ),
      quotas.flatMap(({ typeName, priority, jobs }) => [typeName, priority, jobs]),
    );

  const markJobsRunning = async (
    txCtx: TTxContext,
    lockedRows: Row[],
    workerId: string,
  ): Promise<void> => {
    if (lockedRows.length === 0) return;
    await execute(
      txCtx,
      prepared(
        "claimJobs",
        `
UPDATE JSON_TABLE(?, '$[*]' COLUMNS (
  id {{job_id_type}} PATH '$.id',
  attempt_token CHAR(36) CHARACTER SET ascii COLLATE ascii_bin PATH '$.attempt_token'
)) d
STRAIGHT_JOIN {{prefix}}job j FORCE INDEX (PRIMARY) ON j.id = d.id
SET j.status = 'running',
  j.attempt = j.attempt + 1,
  j.attempt_at = UTC_TIMESTAMP(6),
  j.attempt_by = ?,
  j.attempt_token = d.attempt_token
WHERE {{fence_guard}}`,
        { params: [t.string(), workerIdDataType] },
      ),
      [
        JSON.stringify(
          lockedRows.map((row) => ({ id: row.id, attempt_token: crypto.randomUUID() })),
        ),
        workerId,
      ],
    );
  };

  const claimPendingJobs = async (
    txCtx: TTxContext,
    {
      batchLimits,
      levels,
      limit,
      workerId,
    }: {
      batchLimits: Record<string, number>;
      levels: { typeName: string; priority: number }[];
      limit: number;
      workerId: string;
    },
  ): Promise<string[]> => {
    if (limit <= 0 || levels.length === 0) return [];
    const typeNames = [...new Set(levels.map(({ typeName }) => typeName))];
    if (
      dialect === "mysql" &&
      typeNames.length === 1 &&
      levels.length === chainPriorityLevels.length
    ) {
      const rows = await lockPendingJobsOfType(
        txCtx,
        typeNames[0],
        limit * batchLimits[typeNames[0]],
      );
      await markJobsRunning(txCtx, rows, workerId);
      return rows.map((row) => row.id as string);
    }
    const quotas = await planLevelQuotas(txCtx, levels, batchLimits, limit);
    if (quotas.length === 0) return [];
    const lockedRows = await lockPlannedQuotas(txCtx, quotas);
    await markJobsRunning(txCtx, lockedRows, workerId);

    const lockedIds = lockedRows.map((row) => row.id as string);
    const lockedOf = (typeName: string, priority?: number): number =>
      lockedRows.filter(
        (row) =>
          row.type_name === typeName &&
          (priority === undefined || Number(row.priority) === priority),
      ).length;
    const shortLevels = quotas.filter(
      ({ typeName, priority, jobs }) => lockedOf(typeName, priority) < jobs,
    );
    if (shortLevels.length === 0) return lockedIds;
    const claimedBatches = typeNames.reduce(
      (batches, typeName) => batches + Math.ceil(lockedOf(typeName) / batchLimits[typeName]),
      0,
    );
    return [
      ...lockedIds,
      ...(await claimPendingJobs(txCtx, {
        batchLimits,
        levels: levels.filter(
          (level) =>
            !shortLevels.some(
              ({ typeName, priority }) =>
                typeName === level.typeName && priority === level.priority,
            ),
        ),
        limit: limit - claimedBatches,
        workerId,
      })),
    ];
  };

  const readStateJobs = async (
    txCtx: TTxContext | undefined,
    ids: string[],
  ): Promise<Map<string, StateJob>> => {
    const rows = await execute(
      txCtx,
      prepared(
        "getJobs",
        `SELECT ${selectJob("j")}, ${selectChain("h", "c_")} FROM JSON_TABLE(?, '$[*]' COLUMNS (id {{job_id_type}} PATH '$')) d STRAIGHT_JOIN {{prefix}}job j FORCE INDEX (PRIMARY) ON j.id = d.id STRAIGHT_JOIN {{prefix}}job h FORCE INDEX (PRIMARY) ON h.id = j.chain_id`,
        {
          params: [t.string()],
          columns: dbJobRowColumns,
          readOnly: true,
        },
      ),
      [JSON.stringify(ids)],
    );
    return new Map(rows.map((row) => [row.id as string, mapDbJobRowToStateJob(row)]));
  };

  const lockJobsForWrite = async (
    txCtx: TTxContext,
    ids: string[],
  ): Promise<Map<string, { chainId: string; status: string; attemptToken: string | null }>> => {
    const rows = await execute(
      txCtx,
      prepared(
        "lockJobsForWrite",
        `SELECT j.id, j.chain_id, j.status, j.attempt_token FROM JSON_TABLE(?, '$[*]' COLUMNS (id {{job_id_type}} PATH '$')) d STRAIGHT_JOIN {{prefix}}job j FORCE INDEX (PRIMARY) ON j.id = d.id WHERE {{fence_guard}} {{for_update:j}}`,
        {
          params: [t.string()],
          columns: {
            id: jobIdDataType,
            chain_id: jobIdDataType,
            status: t.string(),
            attempt_token: t["uuid?"](),
          },
        },
      ),
      [sortedIdsParam(ids)],
    );
    return new Map(
      rows.map((row) => [
        row.id as string,
        {
          chainId: row.chain_id as string,
          status: row.status as string,
          attemptToken: (row.attempt_token as string | null) ?? null,
        },
      ]),
    );
  };

  const headOrderedJobs = `JSON_TABLE(?, '$[*]' COLUMNS (chain_id {{job_id_type}} PATH '$.chain_id', id {{job_id_type}} PATH '$.id')) d STRAIGHT_JOIN {{prefix}}job h FORCE INDEX (PRIMARY) ON h.id = d.chain_id STRAIGHT_JOIN {{prefix}}job j FORCE INDEX (PRIMARY) ON j.id = d.id AND j.chain_id = h.id`;

  const lockChainHeads = async (
    txCtx: TTxContext | undefined,
    chainIds: string[],
    orderedIdsParam = sortedIdsParam(chainIds),
  ) =>
    execute(
      txCtx,
      prepared(
        "lockChainHeads",
        `SELECT ${selectJob("h", "h_")} FROM JSON_TABLE(?, '$[*]' COLUMNS (id {{job_id_type}} PATH '$')) d STRAIGHT_JOIN {{prefix}}job h FORCE INDEX (PRIMARY) ON h.id = d.id WHERE h.chain_index = 0 {{for_update:h}}`,
        { params: [t.string()], columns: prefixColumns(dbJobColumns, "h_") },
      ),
      [orderedIdsParam],
    );

  const lockChainHeadsBlockersFirst = async (
    txCtx: TTxContext | undefined,
    chainIds: string[],
    lockedHeadIds: string[] = [],
  ): Promise<void> => {
    const blockerEdges = await execute(
      txCtx,
      prepared(
        "readChainBlockerEdges",
        `
WITH locked_heads AS (
  SELECT d.id
  FROM JSON_TABLE(?, '$[*]' COLUMNS (id {{job_id_type}} PATH '$')) d
  UNION
  SELECT jb.blocked_by_chain_id
  FROM JSON_TABLE(?, '$[*]' COLUMNS (id {{job_id_type}} PATH '$')) d
  STRAIGHT_JOIN {{prefix}}job m FORCE INDEX ({{name_prefix}}chain_index_idx) ON m.chain_id = d.id
  STRAIGHT_JOIN {{prefix}}job_blocker jb FORCE INDEX (PRIMARY) ON jb.job_id = m.id
)
SELECT h.id, jb.blocked_by_chain_id AS blocker_id
FROM locked_heads h
LEFT JOIN {{prefix}}job j FORCE INDEX ({{name_prefix}}chain_index_idx) ON j.chain_id = h.id
LEFT JOIN {{prefix}}job_blocker jb FORCE INDEX (PRIMARY)
  ON jb.job_id = j.id AND jb.blocked_by_chain_id IN (SELECT id FROM locked_heads)`,
        {
          params: [t.string(), t.string()],
          columns: { id: jobIdDataType, blocker_id: nullableJobIdDataType },
          readOnly: true,
        },
      ),
      [sortedIdsParam(chainIds), sortedIdsParam(chainIds)],
    );
    const orderedHeadIds = orderBlockersFirst(
      blockerEdges.map((row) => ({
        id: row.id as string,
        blockerId: (row.blocker_id as string | null) ?? null,
      })),
    );
    await lockChainHeads(txCtx, orderedHeadIds, JSON.stringify(orderedHeadIds));
    if (orderedHeadIds.every((id) => lockedHeadIds.includes(id))) return;
    await lockChainHeadsBlockersFirst(txCtx, chainIds, orderedHeadIds);
  };

  const isWritable = (
    locked: { status: string; attemptToken: string | null } | undefined,
    attemptToken: string | undefined,
  ): boolean =>
    locked !== undefined &&
    locked.status !== "completed" &&
    (attemptToken === undefined ||
      (locked.status === "running" && locked.attemptToken === attemptToken));

  const readWorkerById = async (
    txCtx: TTxContext | undefined,
    workerId: string,
  ): Promise<StateWorkerInfo | undefined> => {
    const [row] = await execute(
      txCtx,
      prepared("getWorker", `SELECT ${selectWorker("w")} FROM {{prefix}}worker w WHERE w.id = ?`, {
        params: [workerIdDataType],
        columns: dbWorkerColumns,
      }),
      [workerId],
    );
    return row ? mapDbWorkerToStateWorkerInfo(row) : undefined;
  };

  const followContinuedTails = async (
    txCtx: TTxContext | undefined,
    tails: (StateJob | undefined)[],
  ): Promise<(StateJob | undefined)[]> => {
    const continuations = tails.flatMap((tail) =>
      tail?.continuedToId != null ? [{ chain_id: tail.chainId, id: tail.continuedToId }] : [],
    );
    if (continuations.length === 0) return tails;
    const rows = await execute(
      txCtx,
      prepared(
        "getContinuedTailsLocked",
        `SELECT ${selectJob("j")}, ${selectChain("h", "c_")} FROM ${headOrderedJobs} {{for_update:h:j}}`,
        { params: [t.string()], columns: dbJobRowColumns },
      ),
      [toJsonParam(continuations.sort(compareBy((continuation) => continuation.id)))],
    );
    const continuationById = new Map(
      rows.map((row) => [row.id as string, mapDbJobRowToStateJob(row)]),
    );
    return followContinuedTails(
      txCtx,
      tails.map((tail) =>
        tail?.continuedToId != null ? continuationById.get(tail.continuedToId) : tail,
      ),
    );
  };

  const close = async (): Promise<void> => {
    if (!closed.trip()) return;
    await stateProvider.close?.();
  };

  return {
    config,

    withTransaction: async (fn) => retryOwnWork(async () => stateProvider.withTransaction(fn)),

    getTransaction: stateProvider.getTransaction,

    onTransactionCommit: (txCtx, callback) => {
      stateProvider.onTransactionCommit(txCtx, callback);
    },

    onTransactionRollback: (txCtx, callback) => {
      stateProvider.onTransactionRollback(txCtx, callback);
    },

    getChains: async ({
      txCtx,
      chainIds,
      lock,
    }: {
      txCtx?: TTxContext;
      chainIds: TJobId[];
      lock?: "exclusive";
    }) => {
      if (chainIds.length === 0) return [];
      if (lock !== "exclusive") {
        const chains = await readChains(txCtx, chainIds);
        return chainIds.map((id) => chains.get(id));
      }
      if (dialect === "mariadb") {
        const lockedHeads = await lockChainHeads(txCtx, chainIds);
        const heads = new Map(lockedHeads.map((row) => [row.h_id as string, row]));
        const chains = await readChains(txCtx, chainIds);
        return chainIds.map((id) => {
          const head = heads.get(id);
          const chain = chains.get(id);
          return (
            head && {
              ...mapDbHeadToStateChainInfo(head, "h_"),
              head: mapDbJobToStateJobInfo(head, "h_")!,
              tail: chain?.tail,
            }
          );
        });
      }
      const rows = await execute(
        txCtx,
        prepared(
          "getChainsLocked",
          `SELECT ${selectJob("h", "h_")}, ${selectJob("t", "t_")} FROM JSON_TABLE(?, '$[*]' COLUMNS (id {{job_id_type}} PATH '$')) d STRAIGHT_JOIN {{prefix}}job h FORCE INDEX (PRIMARY) ON h.id = d.id ${tailJoin("h", "t")} WHERE h.chain_index = 0 {{for_update:h}}`,
          { params: [t.string()], columns: dbChainRowColumns },
        ),
        [sortedIdsParam(chainIds)],
      );
      const chains = new Map(
        rows.map((row) => [row.h_id as string, mapDbChainRowToStateChain(row)]),
      );
      return chainIds.map((id) => chains.get(id));
    },

    getChainTails: async ({
      txCtx,
      chainIds,
      lock,
      lockBlockers,
    }: {
      txCtx?: TTxContext;
      chainIds: TJobId[];
      lock?: "exclusive";
      lockBlockers?: boolean;
    }) => {
      if (chainIds.length === 0) return [];
      if (lock === "exclusive" && lockBlockers === true) {
        await lockChainHeadsBlockersFirst(txCtx, chainIds);
      }
      const tailSelect = `SELECT ${selectJob("j")}, ${selectChain("h", "c_")} FROM JSON_TABLE(?, '$[*]' COLUMNS (id {{job_id_type}} PATH '$')) d STRAIGHT_JOIN {{prefix}}job h FORCE INDEX (PRIMARY) ON h.id = d.id STRAIGHT_JOIN {{prefix}}job j FORCE INDEX (PRIMARY) ON j.id = COALESCE((SELECT tail_lookup.id FROM {{prefix}}job tail_lookup WHERE tail_lookup.chain_id = h.id AND tail_lookup.chain_index > 0 ORDER BY tail_lookup.chain_index DESC LIMIT 1), h.id) WHERE h.chain_index = 0`;
      if (lock === "exclusive") await lockChainHeads(txCtx, chainIds);
      const rows =
        lock === "exclusive"
          ? await execute(
              txCtx,
              prepared("getChainTailsLocked", `${tailSelect} {{for_update:h:j}}`, {
                params: [t.string()],
                columns: dbJobRowColumns,
              }),
              [sortedIdsParam(chainIds)],
            )
          : await execute(
              txCtx,
              prepared("getChainTails", tailSelect, {
                params: [t.string()],
                columns: dbJobRowColumns,
                readOnly: true,
              }),
              [JSON.stringify(chainIds)],
            );
      const tails = new Map(
        rows.map((row) => [row.chain_id as string, mapDbJobRowToStateJob(row)]),
      );
      const orderedTails = chainIds.map((id) => tails.get(id));
      return lock === "exclusive" ? followContinuedTails(txCtx, orderedTails) : orderedTails;
    },

    getJobs: async ({
      txCtx,
      jobIds: ids,
      lock,
    }: {
      txCtx?: TTxContext;
      jobIds: TJobId[];
      lock?: "exclusive";
    }) => {
      if (ids.length === 0) return [];
      if (lock !== "exclusive") {
        const jobs = await readStateJobs(txCtx, ids);
        return ids.map((id) => jobs.get(id));
      }
      const jobChains = await execute(
        txCtx,
        prepared(
          "getJobChainIds",
          `SELECT j.chain_id FROM JSON_TABLE(?, '$[*]' COLUMNS (id {{job_id_type}} PATH '$')) d STRAIGHT_JOIN {{prefix}}job j FORCE INDEX (PRIMARY) ON j.id = d.id`,
          { params: [t.string()], columns: { chain_id: jobIdDataType }, readOnly: true },
        ),
        [JSON.stringify(ids)],
      );
      if (jobChains.length > 0) {
        await lockChainHeads(
          txCtx,
          jobChains.map((row) => row.chain_id as string),
        );
      }
      const rows = await execute(
        txCtx,
        prepared(
          "getJobsLocked",
          `SELECT ${selectJob("j")}, ${selectChain("h", "c_")} FROM JSON_TABLE(?, '$[*]' COLUMNS (id {{job_id_type}} PATH '$')) d STRAIGHT_JOIN {{prefix}}job j FORCE INDEX (PRIMARY) ON j.id = d.id STRAIGHT_JOIN {{prefix}}job h FORCE INDEX (PRIMARY) ON h.id = j.chain_id {{for_update:j:h}}`,
          { params: [t.string()], columns: dbJobRowColumns },
        ),
        [sortedIdsParam(ids)],
      );
      const jobs = new Map(rows.map((row) => [row.id as string, mapDbJobRowToStateJob(row)]));
      return ids.map((id) => jobs.get(id));
    },

    getWorkers: async ({
      txCtx,
      workerIds: ids,
      lock,
    }: {
      txCtx?: TTxContext;
      workerIds: TWorkerId[];
      lock?: "exclusive";
    }) => {
      if (ids.length === 0) return [];
      const rows = await execute(
        txCtx,
        lock === "exclusive"
          ? prepared(
              "getWorkersLocked",
              `SELECT ${selectWorker("w")} FROM JSON_TABLE(?, '$[*]' COLUMNS (id {{worker_id_type}} PATH '$')) d STRAIGHT_JOIN {{prefix}}worker w FORCE INDEX (PRIMARY) ON w.id = d.id {{for_update:w}}`,
              { params: [t.string()], columns: dbWorkerColumns },
            )
          : prepared(
              "getWorkers",
              `SELECT ${selectWorker("w")} FROM JSON_TABLE(?, '$[*]' COLUMNS (id {{worker_id_type}} PATH '$')) d STRAIGHT_JOIN {{prefix}}worker w FORCE INDEX (PRIMARY) ON w.id = d.id`,
              { params: [t.string()], columns: dbWorkerColumns, readOnly: true },
            ),
        [sortedIdsParam(ids)],
      );
      const workers = new Map(
        rows.map((row) => [row.id as string, mapDbWorkerToStateWorkerInfo(row)]),
      );
      return ids.map((id) => workers.get(id));
    },

    createJobs: async ({ txCtx, jobs }) => {
      if (jobs.length === 0) return [];

      const deduplicationItems = jobs.flatMap((job, index) =>
        job.deduplication
          ? [
              {
                index,
                key: job.deduplication.key,
                type_name: job.typeName,
                scope: job.deduplication.scope,
              },
            ]
          : [],
      );
      const existingByIndex = new Map<number, StateChain>();
      if (deduplicationItems.length > 0) {
        const rows = await execute(
          txCtx,
          prepared(
            "findDeduplicatedChains",
            `
SELECT d.item_index, ${selectJob("h", "h_")}, ${selectJob("t", "t_")}
FROM JSON_TABLE(?, '$[*]' COLUMNS (
  item_index INT PATH '$.index',
  deduplication_key {{name_type}} PATH '$.key',
  type_name {{name_type}} PATH '$.type_name',
  scope VARCHAR(16) PATH '$.scope'
)) d
JOIN {{prefix}}job h ON h.id = (
  SELECT e.id FROM {{prefix}}job e FORCE INDEX ({{name_prefix}}chain_deduplication_idx)
  WHERE e.chain_deduplication_key = d.deduplication_key
    AND e.type_name = d.type_name
    AND e.chain_index = 0
    AND ((d.scope = 'running' AND e.chain_status = 'running') OR d.scope = 'any')
    AND {{fence_guard}}
  ORDER BY e.created_at DESC, e.id DESC
  LIMIT 1
)
${tailJoin("h", "t")}`,
            { params: [t.string()], columns: { item_index: t.number(), ...dbChainRowColumns } },
          ),
          [toJsonParam(deduplicationItems)],
        );
        for (const row of rows)
          existingByIndex.set(Number(row.item_index), mapDbChainRowToStateChain(row));
      }

      const firstIndexByKey = new Map<string, number>();
      const plan = jobs.map((job, index): { duplicateOf?: number; insert: boolean } => {
        if (existingByIndex.has(index)) return { insert: false };
        if (!job.deduplication) return { insert: true };
        const key = JSON.stringify([job.deduplication.key, job.typeName]);
        const first = firstIndexByKey.get(key);
        if (first !== undefined) return { insert: false, duplicateOf: first };
        firstIndexByKey.set(key, index);
        return { insert: true };
      });
      const inserted = jobs.filter((_job, index) => plan[index].insert);

      const insertedById = new Map<string, Row>();
      if (inserted.length > 0) {
        await execute(
          txCtx,
          prepared(
            "createJobs",
            `
INSERT INTO {{prefix}}job (id, type_name, chain_id, chain_index, chain_status, input, priority, chain_deduplication_key, scheduled_at, chain_due_since, chain_trace_context, trace_context)
SELECT d.id, d.type_name, d.id, 0, 'running', JSON_EXTRACT(d.input, '$'), d.priority, d.deduplication_key, ${scheduleExpression("d")}, ${scheduleExpression("d")}, d.chain_trace_context, d.trace_context
FROM JSON_TABLE(?, '$[*]' COLUMNS (
  id {{job_id_type}} PATH '$.id',
  type_name {{name_type}} PATH '$.type_name',
  input LONGTEXT CHARACTER SET utf8mb4 PATH '$.input',
  priority INT PATH '$.priority',
  deduplication_key {{name_type}} PATH '$.deduplication_key',
  scheduled_at DATETIME(6) PATH '$.scheduled_at',
  schedule_after_ms DOUBLE PATH '$.schedule_after_ms',
  chain_trace_context LONGTEXT CHARACTER SET utf8mb4 PATH '$.chain_trace_context',
  trace_context LONGTEXT CHARACTER SET utf8mb4 PATH '$.trace_context'
)) d
WHERE {{fence_guard}}`,
            { params: [t.string()] },
          ),
          [
            toJsonParam(
              inserted.map((job) => ({
                id: job.id,
                type_name: job.typeName,
                input: stringifyOptional(job.input),
                priority: job.priority,
                deduplication_key: job.deduplication?.key,
                scheduled_at: job.schedule?.at ? formatTimestamp(job.schedule.at) : undefined,
                schedule_after_ms: job.schedule?.afterMs,
                chain_trace_context: job.chainTraceContext,
                trace_context: job.traceContext,
              })),
            ),
          ],
        );
        const rows = await execute(
          txCtx,
          prepared(
            "readCreatedJobs",
            `SELECT ${selectJob("h", "h_")} FROM JSON_TABLE(?, '$[*]' COLUMNS (id {{job_id_type}} PATH '$')) d STRAIGHT_JOIN {{prefix}}job h FORCE INDEX (PRIMARY) ON h.id = d.id`,
            { params: [t.string()], columns: prefixColumns(dbJobColumns, "h_") },
          ),
          [JSON.stringify(inserted.map((job) => job.id))],
        );
        for (const row of rows) insertedById.set(row.h_id as string, row);
      }

      return jobs.map((_job, index) => {
        const existing = existingByIndex.get(index);
        if (existing) return { ...existing, deduplicated: true };
        const { duplicateOf } = plan[index];
        const row = insertedById.get(jobs[duplicateOf ?? index].id)!;
        return {
          ...mapDbHeadToStateChainInfo(row, "h_"),
          head: mapDbJobToStateJobInfo(row, "h_")!,
          tail: undefined,
          deduplicated: duplicateOf !== undefined,
        };
      });
    },

    continueJobs: async ({ txCtx, jobs }) => {
      if (jobs.length === 0) return [];
      if (new Set(jobs.map((job) => job.continueFromId)).size !== jobs.length) {
        throw new Error("continueJobs continues the same job more than once");
      }
      const continuations = toJsonParam(
        [...jobs].sort(compareBy((job) => job.continueFromId)).map((job) => ({
          new_id: job.id,
          type_name: job.typeName,
          input: stringifyOptional(job.input),
          scheduled_at: job.schedule?.at ? formatTimestamp(job.schedule.at) : undefined,
          schedule_after_ms: job.schedule?.afterMs,
          trace_context: job.traceContext,
          continue_from_id: job.continueFromId,
          attempt_token: job.attemptToken,
          worker_id: job.workerId,
        })),
      );
      const continuationColumns = `
  new_id {{job_id_type}} PATH '$.new_id',
  type_name {{name_type}} PATH '$.type_name',
  input LONGTEXT CHARACTER SET utf8mb4 PATH '$.input',
  scheduled_at DATETIME(6) PATH '$.scheduled_at',
  schedule_after_ms DOUBLE PATH '$.schedule_after_ms',
  trace_context LONGTEXT CHARACTER SET utf8mb4 PATH '$.trace_context',
  continue_from_id {{job_id_type}} PATH '$.continue_from_id',
  attempt_token CHAR(36) CHARACTER SET ascii COLLATE ascii_bin PATH '$.attempt_token',
  worker_id {{worker_id_type}} PATH '$.worker_id'`;

      await execute(
        txCtx,
        prepared(
          "completeContinuedJobs",
          `
UPDATE JSON_TABLE(?, '$[*]' COLUMNS (${continuationColumns})) d
STRAIGHT_JOIN {{prefix}}job j FORCE INDEX (PRIMARY) ON j.id = d.continue_from_id
SET j.status = 'completed',
  j.completed_at = UTC_TIMESTAMP(6),
  j.completed_by = d.worker_id,
  j.continued_to_id = d.new_id,
  j.output = NULL,
  j.consecutive_failures = 0,
  j.last_attempt_error = NULL,
  j.last_reschedule_reason = NULL,
  j.attempt_at = NULL,
  j.attempt_by = NULL,
  j.attempt_token = NULL
WHERE j.status <> 'completed'
  AND (d.attempt_token IS NULL OR (j.status = 'running' AND j.attempt_token = d.attempt_token))
  AND {{fence_guard}}`,
          { params: [t.string()] },
        ),
        [continuations],
      );
      await execute(
        txCtx,
        prepared(
          "insertContinuations",
          `
INSERT INTO {{prefix}}job (id, type_name, chain_id, chain_index, input, priority, scheduled_at, trace_context)
SELECT d.new_id, d.type_name, c.chain_id, c.chain_index + 1, JSON_EXTRACT(d.input, '$'), c.priority, ${scheduleExpression("d")}, d.trace_context
FROM JSON_TABLE(?, '$[*]' COLUMNS (${continuationColumns})) d
STRAIGHT_JOIN {{prefix}}job c FORCE INDEX (PRIMARY)
  ON c.id = d.continue_from_id AND c.continued_to_id = d.new_id
WHERE {{fence_guard}}`,
          { params: [t.string()] },
        ),
        [continuations],
      );
      const scheduled = jobs.filter((job) => job.schedule !== undefined);
      if (scheduled.length > 0) {
        await execute(
          txCtx,
          prepared(
            "moveContinuedChainsDueSince",
            `
UPDATE JSON_TABLE(?, '$[*]' COLUMNS (id {{job_id_type}} PATH '$.id', continue_from_id {{job_id_type}} PATH '$.continue_from_id')) d
STRAIGHT_JOIN {{prefix}}job c FORCE INDEX (PRIMARY) ON c.id = d.continue_from_id AND c.continued_to_id = d.id
STRAIGHT_JOIN {{prefix}}job n FORCE INDEX (PRIMARY) ON n.id = d.id
STRAIGHT_JOIN {{prefix}}job h FORCE INDEX (PRIMARY) ON h.id = n.chain_id
SET h.chain_due_since = n.scheduled_at
WHERE {{fence_guard}}`,
            { params: [t.string()] },
          ),
          [
            JSON.stringify(
              scheduled
                .map((job) => ({ id: job.id, continue_from_id: job.continueFromId }))
                .sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0)),
            ),
          ],
        );
      }
      const rows = await execute(
        txCtx,
        prepared(
          "readContinuedJobs",
          `
SELECT d.new_id AS continuation_id, ${selectJob("j")}, ${selectChain("h", "c_")}, ${selectJob("n", "n_")}
FROM JSON_TABLE(?, '$[*]' COLUMNS (${continuationColumns})) d
JOIN {{prefix}}job j ON j.id = d.continue_from_id AND j.continued_to_id = d.new_id
JOIN {{prefix}}job n ON n.id = d.new_id
JOIN {{prefix}}job h ON h.id = j.chain_id`,
          {
            params: [t.string()],
            columns: {
              continuation_id: jobIdDataType,
              ...dbJobRowColumns,
              ...prefixColumns(dbJobColumns, "n_"),
            },
          },
        ),
        [continuations],
      );
      const rowByContinuationId = new Map(rows.map((row) => [row.continuation_id as string, row]));
      return jobs.map((job) => {
        const row = rowByContinuationId.get(job.id);
        if (!row) return undefined;
        return { ...mapDbJobRowToStateJob(row), continuation: mapDbJobToStateJobInfo(row, "n_")! };
      });
    },

    completeJobs: async ({ txCtx, jobs }) => {
      if (jobs.length === 0) return [];
      const lockedRows = await execute(
        txCtx,
        prepared(
          "lockCompletedJobs",
          `SELECT ${selectJob("j")}, ${selectChain("h", "c_")}, CAST(UTC_TIMESTAMP(6) AS CHAR) AS now FROM JSON_TABLE(?, '$[*]' COLUMNS (id {{job_id_type}} PATH '$')) d STRAIGHT_JOIN {{prefix}}job j FORCE INDEX (PRIMARY) ON j.id = d.id STRAIGHT_JOIN {{prefix}}job h FORCE INDEX (PRIMARY) ON h.id = j.chain_id WHERE {{fence_guard}} {{for_update:j:h}}`,
          { params: [t.string()], columns: { ...dbJobRowColumns, now: t.string() } },
        ),
        [sortedIdsParam(jobs.map((job) => job.jobId))],
      );
      const lockedById = new Map(lockedRows.map((row) => [row.id as string, row]));
      const writable = jobs.filter((job) => {
        const row = lockedById.get(job.jobId);
        return (
          row !== undefined &&
          isWritable(
            {
              status: row.status as string,
              attemptToken: (row.attempt_token as string | null) ?? null,
            },
            job.attemptToken,
          )
        );
      });
      if (writable.length === 0) return jobs.map(() => undefined);
      const now = lockedRows[0].now as string;

      await execute(
        txCtx,
        prepared(
          "completeJobs",
          `
UPDATE JSON_TABLE(?, '$[*]' COLUMNS (
  job_id {{job_id_type}} PATH '$.job_id',
  output LONGTEXT CHARACTER SET utf8mb4 PATH '$.output',
  worker_id {{worker_id_type}} PATH '$.worker_id'
)) d
STRAIGHT_JOIN {{prefix}}job j FORCE INDEX (PRIMARY) ON j.id = d.job_id
LEFT JOIN {{prefix}}job h FORCE INDEX (PRIMARY) ON h.id = j.chain_id AND h.id <> j.id
SET j.chain_status = CASE WHEN j.id = j.chain_id THEN 'completed' ELSE j.chain_status END,
  j.chain_completed_at = CASE WHEN j.id = j.chain_id THEN COALESCE(j.chain_completed_at, ?) ELSE j.chain_completed_at END,
  j.status = 'completed',
  j.consecutive_failures = 0,
  j.last_attempt_error = NULL,
  j.last_reschedule_reason = NULL,
  j.attempt_at = NULL,
  j.attempt_by = NULL,
  j.attempt_token = NULL,
  j.completed_at = ?,
  j.completed_by = d.worker_id,
  j.output = JSON_EXTRACT(d.output, '$'),
  h.chain_status = 'completed',
  h.chain_completed_at = COALESCE(h.chain_completed_at, ?)
WHERE {{fence_guard}}`,
          { params: [t.string(), t.string(), t.string(), t.string()] },
        ),
        [
          toJsonParam(
            [...writable].sort(compareBy((job) => job.jobId)).map((job) => ({
              job_id: job.jobId,
              output: stringifyOptional(job.output),
              worker_id: job.workerId,
            })),
          ),
          now,
          now,
          now,
        ],
      );

      const completed = new Map(
        writable.map((job) => {
          const row = lockedById.get(job.jobId)!;
          const isHead = row.id === row.chain_id;
          const chainCompletedAt = row.c_chain_completed_at ?? now;
          return [
            job.jobId,
            mapDbJobRowToStateJob({
              ...row,
              status: "completed",
              output: stringifyOptional(job.output) ?? null,
              consecutive_failures: 0,
              last_attempt_error: null,
              last_reschedule_reason: null,
              attempt_at: null,
              attempt_by: null,
              attempt_token: null,
              completed_at: now,
              completed_by: job.workerId ?? null,
              chain_status: isHead ? "completed" : row.chain_status,
              chain_completed_at: isHead ? chainCompletedAt : row.chain_completed_at,
              c_chain_status: "completed",
              c_chain_completed_at: chainCompletedAt,
            }),
          ];
        }),
      );
      return jobs.map((job) => completed.get(job.jobId));
    },

    rescheduleJobs: async ({ txCtx, jobs }) => {
      if (jobs.length === 0) return [];
      return withOwnTransaction(txCtx, async (txCtx) => {
        const locked = await lockJobsForWrite(
          txCtx,
          jobs.map((job) => job.jobId),
        );
        const writable = jobs.filter((job) => isWritable(locked.get(job.jobId), job.attemptToken));
        if (writable.length === 0) return jobs.map(() => undefined);

        await execute(
          txCtx,
          prepared(
            "rescheduleJobs",
            `
UPDATE JSON_TABLE(?, '$[*]' COLUMNS (
  job_id {{job_id_type}} PATH '$.job_id',
  was_running INT PATH '$.was_running',
  scheduled_at DATETIME(6) PATH '$.scheduled_at',
  schedule_after_ms DOUBLE PATH '$.schedule_after_ms',
  error LONGTEXT CHARACTER SET utf8mb4 PATH '$.error',
  reason LONGTEXT CHARACTER SET utf8mb4 PATH '$.reason'
)) d
STRAIGHT_JOIN {{prefix}}job j FORCE INDEX (PRIMARY) ON j.id = d.job_id
SET j.last_attempt_at = CASE WHEN d.was_running = 1 THEN UTC_TIMESTAMP(6) ELSE j.last_attempt_at END,
  j.consecutive_failures = CASE WHEN d.was_running = 1 AND d.error IS NOT NULL THEN j.consecutive_failures + 1 ELSE 0 END,
  j.last_attempt_error = CASE WHEN d.was_running = 1 THEN d.error ELSE j.last_attempt_error END,
  j.last_reschedule_reason = CASE WHEN d.was_running = 1 AND d.error IS NOT NULL THEN NULL ELSE d.reason END,
  j.status = CASE WHEN d.was_running = 1 THEN 'pending' ELSE j.status END,
  j.scheduled_at = ${scheduleExpression("d")},
  j.attempt_at = NULL,
  j.attempt_by = NULL,
  j.attempt_token = NULL
WHERE {{fence_guard}}`,
            { params: [t.string()] },
          ),
          [
            toJsonParam(
              [...writable].sort(compareBy((job) => job.jobId)).map((job) => ({
                job_id: job.jobId,
                was_running: locked.get(job.jobId)!.status === "running" ? 1 : 0,
                scheduled_at: job.schedule?.at ? formatTimestamp(job.schedule.at) : undefined,
                schedule_after_ms: job.schedule?.afterMs,
                error: job.error,
                reason: job.reason,
              })),
            ),
          ],
        );
        const dueIds = writable
          .filter((job) => job.error === undefined || locked.get(job.jobId)!.status !== "running")
          .map((job) => job.jobId);
        if (dueIds.length > 0) {
          await execute(
            txCtx,
            prepared(
              "moveRescheduledChainsDueSince",
              `
UPDATE JSON_TABLE(?, '$[*]' COLUMNS (id {{job_id_type}} PATH '$')) d
STRAIGHT_JOIN {{prefix}}job j FORCE INDEX (PRIMARY) ON j.id = d.id
STRAIGHT_JOIN {{prefix}}job h FORCE INDEX (PRIMARY) ON h.id = j.chain_id
SET h.chain_due_since = j.scheduled_at
WHERE {{fence_guard}}`,
              { params: [t.string()] },
            ),
            [sortedIdsParam(dueIds)],
          );
        }
        const rescheduled = await readStateJobs(
          txCtx,
          writable.map((job) => job.jobId),
        );
        return jobs.map((job) => rescheduled.get(job.jobId));
      });
    },

    setChainPriorities: async ({ txCtx, chains }) => {
      if (chains.length === 0) return [];
      await execute(
        txCtx,
        prepared(
          "setChainPriorities",
          `
UPDATE JSON_TABLE(?, '$[*]' COLUMNS (
  chain_id {{job_id_type}} PATH '$.chain_id',
  priority INT PATH '$.priority'
)) d
STRAIGHT_JOIN {{prefix}}job j FORCE INDEX ({{name_prefix}}chain_index_idx) ON j.chain_id = d.chain_id
SET j.priority = d.priority
WHERE {{fence_guard}}`,
          { params: [t.string()] },
        ),
        [
          toJsonParam(
            [...chains]
              .sort(compareBy((chain) => chain.chainId))
              .map((chain) => ({ chain_id: chain.chainId, priority: chain.priority })),
          ),
        ],
      );
      const read = await readChains(
        txCtx,
        chains.map((chain) => chain.chainId),
      );
      return chains.map((chain) => read.get(chain.chainId));
    },

    deleteChains: async ({ txCtx, chainIds }) => {
      if (chainIds.length === 0) return [];
      const deletedChainIds = new Set<string>(chainIds);
      const memberRows = await execute(
        txCtx,
        prepared(
          "lockDeletedChains",
          `
SELECT ${selectJob("m")}, jb.blocked_by_chain_id AS b_blocked_by_chain_id
FROM JSON_TABLE(?, '$[*]' COLUMNS (id {{job_id_type}} PATH '$')) d
STRAIGHT_JOIN {{prefix}}job m FORCE INDEX ({{name_prefix}}chain_index_idx) ON m.chain_id = d.id
LEFT JOIN {{prefix}}job_blocker jb FORCE INDEX (PRIMARY) ON jb.job_id = m.id
{{for_update:m:jb}}`,
          {
            params: [t.string()],
            columns: { ...dbJobColumns, b_blocked_by_chain_id: nullableJobIdDataType },
          },
        ),
        [sortedIdsParam(chainIds)],
      );
      if (memberRows.length === 0) return chainIds.map(() => undefined);

      const members = [...new Map(memberRows.map((row) => [row.id as string, row])).values()];
      const blockerHeadIds = [
        ...new Set(
          memberRows.flatMap((row) =>
            row.b_blocked_by_chain_id == null ? [] : [row.b_blocked_by_chain_id as string],
          ),
        ),
      ].filter((id) => !deletedChainIds.has(id));
      if (blockerHeadIds.length > 0) await lockChainHeads(txCtx, blockerHeadIds);
      await execute(
        txCtx,
        prepared(
          "deleteChainJobs",
          `
DELETE jb, j
FROM JSON_TABLE(?, '$[*]' COLUMNS (id {{job_id_type}} PATH '$')) d
STRAIGHT_JOIN {{prefix}}job j FORCE INDEX (PRIMARY) ON j.id = d.id
LEFT JOIN {{prefix}}job_blocker jb FORCE INDEX (PRIMARY) ON jb.job_id = j.id
WHERE {{fence_guard}}`,
          { params: [t.string()] },
        ),
        [sortedIdsParam(members.map((row) => row.id as string))],
      );
      const referencedRows =
        blockerHeadIds.length > 0
          ? await execute(
              txCtx,
              prepared(
                "readReferencedBlockerHeads",
                `
SELECT DISTINCT jb.blocked_by_chain_id AS id
FROM JSON_TABLE(?, '$[*]' COLUMNS (id {{job_id_type}} PATH '$')) d
STRAIGHT_JOIN {{prefix}}job_blocker jb FORCE INDEX ({{name_prefix}}job_blocker_chain_idx)
  ON jb.blocked_by_chain_id = d.id
{{for_share:jb}} SKIP LOCKED`,
                { params: [t.string()], columns: { id: jobIdDataType } },
              ),
              [sortedIdsParam(blockerHeadIds)],
            )
          : [];
      const referencedHeadIds = new Set(referencedRows.map((row) => row.id as string));
      const unreferencedHeadIds = blockerHeadIds.filter((id) => !referencedHeadIds.has(id));
      if (unreferencedHeadIds.length > 0) {
        await execute(
          txCtx,
          prepared(
            "clearUnreferencedBlockerHeads",
            `
UPDATE JSON_TABLE(?, '$[*]' COLUMNS (id {{job_id_type}} PATH '$')) d
STRAIGHT_JOIN {{prefix}}job h FORCE INDEX (PRIMARY) ON h.id = d.id
SET h.blocking = FALSE
WHERE h.blocking = TRUE
  AND {{fence_guard}}`,
            { params: [t.string()] },
          ),
          [sortedIdsParam(unreferencedHeadIds)],
        );
      }

      const membersByChainId = Map.groupBy(members, (row) => row.chain_id as string);
      return chainIds.map((chainId): StateChain | undefined => {
        const chainMembers = membersByChainId.get(chainId);
        const head = chainMembers?.find((row) => Number(row.chain_index) === 0);
        if (!chainMembers || !head) return undefined;
        const tail = chainMembers
          .filter((row) => Number(row.chain_index) > 0)
          .reduce<Row | undefined>(
            (last, row) =>
              last === undefined || Number(row.chain_index) > Number(last.chain_index) ? row : last,
            undefined,
          );
        return {
          ...mapDbHeadToStateChainInfo(head, ""),
          blocking: false,
          head: mapDbJobToStateJobInfo(head)!,
          tail: tail && mapDbJobToStateJobInfo(tail),
        };
      });
    },

    startJobAttempts: async ({ txCtx, batchLimits, workerId, workerToken, limit }) => {
      const typeNames = Object.keys(batchLimits);
      if (typeNames.length === 0) return [];
      return withOwnTransaction(txCtx, async (txCtx) => {
        const [liveWorker] = await execute(
          txCtx,
          prepared(
            "lockLiveWorker",
            `SELECT id FROM {{prefix}}worker WHERE id = ? AND token = ? AND lease_until > UTC_TIMESTAMP(6) AND {{fence_guard}} LOCK IN SHARE MODE`,
            { params: [workerIdDataType, t.uuid()], columns: { id: workerIdDataType } },
          ),
          [workerId, workerToken],
        );
        if (!liveWorker) return [];

        const pickedIds = await claimPendingJobs(txCtx, {
          batchLimits,
          levels: Object.keys(batchLimits).flatMap((typeName) =>
            chainPriorityLevels.map((priority) => ({ typeName, priority })),
          ),
          limit,
          workerId,
        });
        if (pickedIds.length === 0) return [];

        const rows = await execute(
          txCtx,
          prepared(
            "readClaimedJobs",
            `
SELECT ${selectJob("j")}, ${selectChain("h", "c_")},
  EXISTS (SELECT 1 FROM {{prefix}}job_blocker jb WHERE jb.job_id = j.id) AS has_blockers
FROM JSON_TABLE(?, '$[*]' COLUMNS (id {{job_id_type}} PATH '$')) d
STRAIGHT_JOIN {{prefix}}job j FORCE INDEX (PRIMARY) ON j.id = d.id
STRAIGHT_JOIN {{prefix}}job h FORCE INDEX (PRIMARY) ON h.id = j.chain_id`,
            { params: [t.string()], columns: { ...dbJobRowColumns, has_blockers: t.number() } },
          ),
          [JSON.stringify(pickedIds)],
        );
        return rows.map((row) => ({
          ...mapDbJobRowToStateJob(row),
          hasBlockers: toBoolean(row.has_blockers),
        }));
      });
    },

    getStartAttemptDelayMs: async ({ txCtx, typeNames }) => {
      if (typeNames.length === 0) return null;
      const levels = typeNames.flatMap((typeName) =>
        chainPriorityLevels.map((priority) => ({ typeName, priority })),
      );
      const presentLevels =
        typeNames.length === 1 ? levels : await readPresentLevels(txCtx, levels);
      if (presentLevels.length === 0) return null;
      const [next] = await execute(
        txCtx,
        prepared(
          `getStartAttemptDelayMs:${presentLevels.length}`,
          `${[
            ...presentLevels.map(
              () =>
                `(SELECT 0 AS delay_ms FROM {{prefix}}job FORCE INDEX ({{name_prefix}}job_status_idx) WHERE type_name = ? AND status = 'pending' AND priority = ? AND status_ts <= UTC_TIMESTAMP(6) ORDER BY status_ts LIMIT 1 FOR UPDATE SKIP LOCKED)`,
            ),
            ...presentLevels.map(
              () =>
                `(SELECT CEIL(TIMESTAMPDIFF(MICROSECOND, UTC_TIMESTAMP(6), status_ts) / 1000) AS delay_ms FROM {{prefix}}job FORCE INDEX ({{name_prefix}}job_status_idx) WHERE type_name = ? AND status = 'pending' AND priority = ? AND status_ts > UTC_TIMESTAMP(6) ORDER BY status_ts LIMIT 1)`,
            ),
          ].join(" UNION ALL ")} ORDER BY delay_ms LIMIT 1`,
          {
            params: [...presentLevels, ...presentLevels].flatMap(() => [t.string(), t.number()]),
            columns: { delay_ms: t.number() },
          },
        ),
        [...presentLevels, ...presentLevels].flatMap(({ typeName, priority }) => [
          typeName,
          priority,
        ]),
      );
      return next === undefined ? null : Math.max(0, Number(next.delay_ms));
    },

    addJobsBlockers: async ({ txCtx, jobBlockers }) => {
      if (jobBlockers.length === 0) return [];

      const blockerChainIds = [...new Set(jobBlockers.flatMap((entry) => entry.blockedByChainIds))];
      const headRows = await execute(
        txCtx,
        prepared(
          "lockBlockerHeads",
          `SELECT ${selectJob("h", "h_")} FROM JSON_TABLE(?, '$[*]' COLUMNS (id {{job_id_type}} PATH '$')) d STRAIGHT_JOIN {{prefix}}job h FORCE INDEX (PRIMARY) ON h.id = d.id WHERE h.chain_index = 0 AND {{fence_guard}} {{for_update:h}}`,
          {
            params: [t.string()],
            columns: prefixColumns(dbJobColumns, "h_"),
          },
        ),
        [sortedIdsParam(blockerChainIds)],
      );
      const unflaggedHeadIds = headRows
        .filter((row) => !toBoolean(row.h_blocking))
        .map((row) => row.h_id as string);
      if (unflaggedHeadIds.length > 0) {
        await execute(
          txCtx,
          prepared(
            "flagBlockerHeads",
            `UPDATE JSON_TABLE(?, '$[*]' COLUMNS (id {{job_id_type}} PATH '$')) d STRAIGHT_JOIN {{prefix}}job h FORCE INDEX (PRIMARY) ON h.id = d.id SET h.blocking = TRUE WHERE {{fence_guard}}`,
            { params: [t.string()] },
          ),
          [sortedIdsParam(unflaggedHeadIds)],
        );
      }
      const blockerChains = new Map(
        headRows.map((row) => [
          row.h_id as string,
          { ...mapDbHeadToStateChainInfo(row, "h_"), blocking: true },
        ]),
      );

      const blockerRows = jobBlockers.flatMap(
        ({ jobId, blockedByChainIds, blockerTraceContexts }) =>
          blockedByChainIds.flatMap((blockedByChainId, index) =>
            blockerChains.has(blockedByChainId)
              ? [
                  {
                    job_id: jobId,
                    blocked_by_chain_id: blockedByChainId,
                    index,
                    trace_context: blockerTraceContexts?.[index] ?? undefined,
                  },
                ]
              : [],
          ),
      );
      if (blockerRows.length > 0) {
        await execute(
          txCtx,
          prepared(
            "insertJobBlockers",
            `
INSERT INTO {{prefix}}job_blocker (job_id, blocked_by_chain_id, \`index\`, trace_context)
SELECT d.job_id, d.blocked_by_chain_id, d.blocker_index, d.trace_context
FROM JSON_TABLE(?, '$[*]' COLUMNS (
  job_id {{job_id_type}} PATH '$.job_id',
  blocked_by_chain_id {{job_id_type}} PATH '$.blocked_by_chain_id',
  blocker_index INT PATH '$.index',
  trace_context LONGTEXT CHARACTER SET utf8mb4 PATH '$.trace_context'
)) d
WHERE {{fence_guard}}`,
            { params: [t.string()] },
          ),
          [toJsonParam(blockerRows)],
        );
      }

      const remainingByJobId = new Map<string, number>();
      for (const row of blockerRows) {
        if (blockerChains.get(row.blocked_by_chain_id)!.status === "running") {
          remainingByJobId.set(row.job_id, (remainingByJobId.get(row.job_id) ?? 0) + 1);
        }
      }
      if (remainingByJobId.size > 0) {
        await execute(
          txCtx,
          prepared(
            "blockDependents",
            `
UPDATE JSON_TABLE(?, '$[*]' COLUMNS (id {{job_id_type}} PATH '$[0]', remaining INT PATH '$[1]')) d
STRAIGHT_JOIN {{prefix}}job j FORCE INDEX (PRIMARY) ON j.id = d.id
SET j.status = 'blocked',
  j.blockers_remaining = j.blockers_remaining + d.remaining
WHERE j.status IN ('pending', 'blocked') AND {{fence_guard}}`,
            { params: [t.string()] },
          ),
          [
            JSON.stringify(
              [...remainingByJobId].sort(([left], [right]) =>
                left < right ? -1 : left > right ? 1 : 0,
              ),
            ),
          ],
        );
      }

      const dependents = await readStateJobs(
        txCtx,
        jobBlockers.map((entry) => entry.jobId),
      );
      return jobBlockers.map((entry) => ({
        ...dependents.get(entry.jobId)!,
        blockers: entry.blockedByChainIds.map((chainId) => blockerChains.get(chainId)),
      }));
    },

    getJobsBlockers: async ({ txCtx, jobIds }) => {
      if (jobIds.length === 0) return [];
      const rows = await execute(
        txCtx,
        prepared(
          "getJobsBlockers",
          `
SELECT b.job_id AS b_job_id, ${selectJob("h", "h_")}, ${selectJob("t", "t_")}
FROM JSON_TABLE(?, '$[*]' COLUMNS (id {{job_id_type}} PATH '$')) d
STRAIGHT_JOIN {{prefix}}job_blocker b ON b.job_id = d.id
JOIN {{prefix}}job h ON h.id = b.blocked_by_chain_id
${tailJoin("h", "t")}
ORDER BY b.job_id, b.\`index\``,
          {
            params: [t.string()],
            columns: { b_job_id: jobIdDataType, ...dbChainRowColumns },
            readOnly: true,
          },
        ),
        [sortedIdsParam(jobIds)],
      );
      const rowsByJobId = Map.groupBy(rows, (row) => row.b_job_id as string);
      return jobIds.map((jobId) => (rowsByJobId.get(jobId) ?? []).map(mapDbChainRowToStateChain));
    },

    unblockJobs: async ({ txCtx, blockedByChainId }) => {
      const blockerRows = await execute(
        txCtx,
        prepared(
          "lockDependentBlockers",
          `SELECT jb.job_id AS b_job_id, jb.blocked_by_chain_id AS b_blocked_by_chain_id, jb.\`index\` AS b_index, jb.trace_context AS b_trace_context FROM {{prefix}}job_blocker jb WHERE jb.blocked_by_chain_id = ? AND {{fence_guard}} ORDER BY jb.job_id, jb.\`index\` LOCK IN SHARE MODE`,
          { params: [jobIdDataType], columns: dbBlockerColumns },
        ),
        [blockedByChainId],
      );
      if (blockerRows.length === 0) return [];
      const removedByJobId = new Map<string, number>();
      for (const row of blockerRows) {
        const jobId = row.b_job_id as string;
        removedByJobId.set(jobId, (removedByJobId.get(jobId) ?? 0) + 1);
      }
      await execute(
        txCtx,
        prepared(
          "countDownDependents",
          `
UPDATE JSON_TABLE(?, '$[*]' COLUMNS (id {{job_id_type}} PATH '$[0]', removed INT PATH '$[1]')) d
STRAIGHT_JOIN {{prefix}}job j FORCE INDEX (PRIMARY) ON j.id = d.id
SET j.status = CASE WHEN j.blockers_remaining <= d.removed THEN 'pending' ELSE j.status END,
  j.scheduled_at = CASE WHEN j.blockers_remaining <= d.removed THEN GREATEST(j.scheduled_at, UTC_TIMESTAMP(6)) ELSE j.scheduled_at END,
  j.blockers_remaining = j.blockers_remaining - d.removed
WHERE j.status = 'blocked' AND {{fence_guard}}`,
          { params: [t.string()] },
        ),
        [
          JSON.stringify(
            [...removedByJobId].sort(([left], [right]) =>
              left < right ? -1 : left > right ? 1 : 0,
            ),
          ),
        ],
      );
      const dependents = await readStateJobs(txCtx, [...removedByJobId.keys()]);
      return blockerRows.map((row): StateDependentJob =>
        mapDbBlockerRowToStateBlockedJob(row, dependents.get(row.b_job_id as string)!),
      );
    },

    startWorker: async ({ txCtx, workerId, typeNames, concurrency, leaseMs }) => {
      await execute(
        txCtx,
        prepared(
          "startWorker",
          `
INSERT INTO {{prefix}}worker (id, type_names, concurrency, started_at, lease_until, token)
SELECT ?, JSON_EXTRACT(?, '$'), ?, UTC_TIMESTAMP(6), UTC_TIMESTAMP(6) + INTERVAL ROUND(? * 1000) MICROSECOND, ?
FROM DUAL
WHERE {{fence_guard}}`,
          { params: [workerIdDataType, t.string(), t.number(), t.number(), t.uuid()] },
        ),
        [workerId, JSON.stringify(typeNames), concurrency, leaseMs, crypto.randomUUID()],
      );
      return (await readWorkerById(txCtx, workerId))!;
    },

    extendWorkerLease: async ({ txCtx, workerId, workerToken, leaseMs }) =>
      withOwnTransaction(txCtx, async (txCtx) => {
        const [live] = await execute(
          txCtx,
          prepared(
            "lockLiveWorkerForUpdate",
            `SELECT id FROM {{prefix}}worker WHERE id = ? AND token = ? AND lease_until > UTC_TIMESTAMP(6) AND {{fence_guard}} FOR UPDATE`,
            { params: [workerIdDataType, t.uuid()], columns: { id: workerIdDataType } },
          ),
          [workerId, workerToken],
        );
        if (!live) return undefined;
        await execute(
          txCtx,
          prepared(
            "extendWorkerLease",
            `UPDATE {{prefix}}worker SET lease_until = UTC_TIMESTAMP(6) + INTERVAL ROUND(? * 1000) MICROSECOND WHERE id = ? AND {{fence_guard}}`,
            { params: [t.number(), workerIdDataType] },
          ),
          [leaseMs, workerId],
        );
        return readWorkerById(txCtx, workerId);
      }),

    stopWorker: async ({ txCtx, workerId, workerToken }) =>
      withOwnTransaction(txCtx, async (txCtx) => {
        const [row] = await execute(
          txCtx,
          prepared(
            "lockStoppedWorker",
            `SELECT ${selectWorker("w")} FROM {{prefix}}worker w WHERE w.id = ? AND w.token = ? FOR UPDATE`,
            { params: [workerIdDataType, t.uuid()], columns: dbWorkerColumns },
          ),
          [workerId, workerToken],
        );
        if (!row) return undefined;
        await execute(
          txCtx,
          prepared("stopWorker", `DELETE FROM {{prefix}}worker WHERE id = ? AND {{fence_guard}}`, {
            params: [workerIdDataType],
          }),
          [workerId],
        );
        return mapDbWorkerToStateWorkerInfo(row);
      }),

    getChainTypeNames: async ({ txCtx }) => {
      const rows = await execute(
        txCtx,
        prepared(
          "getChainTypeNames",
          `SELECT DISTINCT type_name FROM {{prefix}}job WHERE chain_index = 0 ORDER BY type_name`,
          { columns: { type_name: t.string() }, readOnly: true },
        ),
      );
      return rows.map((row) => row.type_name as string);
    },

    getJobTypeNames: async ({ txCtx }) => {
      const rows = await execute(
        txCtx,
        prepared(
          "getJobTypeNames",
          `SELECT DISTINCT type_name FROM {{prefix}}job ORDER BY type_name`,
          { columns: { type_name: t.string() }, readOnly: true },
        ),
      );
      return rows.map((row) => row.type_name as string);
    },

    countChains: async ({ txCtx, filters }) => {
      if (filters.length === 0) return [];
      const queries = filters.map((filter) => chainFilterQuery(filter, { limit: countCap + 1 }));
      const [row] = await execute(
        txCtx,
        dynamic(
          `SELECT ${queries.map((query, index) => `(SELECT COUNT(*) FROM (${query.sql}) capped) AS c${index}`).join(", ")}`,
          {
            params: queries.flatMap((query) => query.paramTypes),
            columns: Object.fromEntries(filters.map((_filter, index) => [`c${index}`, t.number()])),
          },
        ),
        queries.flatMap((query) => query.params),
      );
      return filters.map((_filter, index) => capCount(row[`c${index}`], countCap));
    },

    countJobs: async ({ txCtx, filters }) => {
      if (filters.length === 0) return [];
      const queries = filters.map((filter) => ({
        ...jobFilterQuery(filter),
        index:
          filter.minConsecutiveFailures !== undefined
            ? "job_failing_idx"
            : filter.status !== undefined
              ? "job_status_idx"
              : "job_idx",
      }));
      const counts = queries.map((query) => {
        const levels =
          query.index === "job_status_idx" && query.sortColumn === "status_ts"
            ? chainPriorityLevels.map((level) => ` AND j.priority = ${level}`)
            : [""];
        return {
          sql: levels
            .map(
              (level) =>
                `(SELECT 1 FROM {{prefix}}job j FORCE INDEX ({{name_prefix}}${query.index}) WHERE ${query.conditions.join(" AND ")}${level} LIMIT ${countCap + 1})`,
            )
            .join(" UNION ALL "),
          params: levels.flatMap(() => query.params),
          paramTypes: levels.flatMap(() => query.paramTypes),
        };
      });
      const [row] = await execute(
        txCtx,
        dynamic(
          `SELECT ${counts.map((count, index) => `(SELECT COUNT(*) FROM (${count.sql} LIMIT ${countCap + 1}) capped) AS c${index}`).join(", ")}`,
          {
            params: counts.flatMap((count) => count.paramTypes),
            columns: Object.fromEntries(filters.map((_filter, index) => [`c${index}`, t.number()])),
          },
        ),
        counts.flatMap((count) => count.params),
      );
      return filters.map((_filter, index) => capCount(row[`c${index}`], countCap));
    },

    countWorkers: async ({ txCtx, filters }) => {
      if (filters.length === 0) return [];
      const byTypeName = filters.some((filter) => filter.typeName !== undefined);
      const counts = filters.flatMap((filter, index) => {
        if (filter.typeName !== undefined) return [];
        const condition =
          filter.expired === undefined
            ? "TRUE"
            : filter.expired
              ? "w.lease_until <= UTC_TIMESTAMP(6)"
              : "w.lease_until > UTC_TIMESTAMP(6)";
        return [
          `(SELECT COUNT(*) FROM (SELECT 1 FROM {{prefix}}worker w WHERE ${condition} LIMIT ${countCap + 1}) capped) AS c${index}`,
        ];
      });
      const [row] = await execute(
        txCtx,
        dynamic(
          `SELECT ${[
            ...(byTypeName
              ? [
                  `(SELECT CAST(JSON_OBJECTAGG(grouped.type_name, JSON_ARRAY(grouped.live, grouped.expired)) AS CHAR) FROM (SELECT wt.type_name, COUNT(DISTINCT CASE WHEN w.lease_until > UTC_TIMESTAMP(6) THEN w.id END) AS live, COUNT(DISTINCT CASE WHEN w.lease_until <= UTC_TIMESTAMP(6) THEN w.id END) AS expired FROM {{prefix}}worker w, JSON_TABLE(w.type_names, '$[*]' COLUMNS (type_name {{name_type}} PATH '$')) wt GROUP BY wt.type_name) grouped) AS grouped`,
                ]
              : []),
            ...counts,
          ].join(", ")}`,
          {
            columns: {
              ...(byTypeName ? { grouped: t["string?"]() } : {}),
              ...Object.fromEntries(
                filters.flatMap((filter, index) =>
                  filter.typeName === undefined ? [[`c${index}`, t.number()]] : [],
                ),
              ),
            },
          },
        ),
      );
      const grouped = (parseJson(row.grouped) ?? {}) as Record<string, [number, number]>;
      return filters.map((filter, index) => {
        if (filter.typeName === undefined) return capCount(row[`c${index}`], countCap);
        const [live, expired] = Object.hasOwn(grouped, filter.typeName)
          ? grouped[filter.typeName]
          : [0, 0];
        return capCount(
          filter.expired === undefined ? live + expired : filter.expired ? expired : live,
          countCap,
        );
      });
    },

    countWorkerJobs: async ({ txCtx, filters }) => {
      if (filters.length === 0) return [];
      const [row] = await execute(
        txCtx,
        dynamic(
          `SELECT ${filters.map((_filter, index) => `(SELECT COUNT(*) FROM (SELECT 1 FROM {{prefix}}job j WHERE j.status = 'running' AND j.attempt_by = ? LIMIT ${countCap + 1}) capped) AS c${index}`).join(", ")}`,
          {
            params: filters.map(() => workerIdDataType),
            columns: Object.fromEntries(filters.map((_filter, index) => [`c${index}`, t.number()])),
          },
        ),
        filters.map((filter) => filter.workerId),
      );
      return filters.map((_filter, index) => capCount(row[`c${index}`], countCap));
    },

    listChains: async ({ txCtx, orderDirection, page, ...filter }) => {
      const cursor = page.cursor ? decodeTimestampWithIdCursor(page.cursor, filter.orderBy) : null;
      const query = chainFilterQuery(filter, { orderDirection, cursor, limit: page.limit + 1 });
      const direction = orderDirection === "desc" ? "DESC" : "ASC";

      const rows = await execute(
        txCtx,
        dynamic(
          `SELECT ${selectJob("h", "h_")}, ${selectJob("t", "t_")} FROM (${query.sql}) page STRAIGHT_JOIN {{prefix}}job h FORCE INDEX (PRIMARY) ON h.id = page.id ${tailJoin("h", "t")} ORDER BY h.${query.orderColumn} ${direction}, h.id ${direction}`,
          { params: query.paramTypes, columns: dbChainRowColumns },
        ),
        query.params,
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
                value: lastRow[`h_${query.orderColumn}`] as string,
                id: lastRow.h_id as string,
              })
            : null,
      };
    },

    listJobs: async ({ txCtx, orderDirection, page, ...filter }) => {
      const { orderColumn, sortColumn, conditions, params, paramTypes } = jobFilterQuery(filter);
      const cursor = page.cursor ? decodeTimestampWithIdCursor(page.cursor, filter.orderBy) : null;
      const comparison = orderDirection === "desc" ? "<" : ">";
      const direction = orderDirection === "desc" ? "DESC" : "ASC";
      if (cursor) {
        conditions.push(
          `(j.${sortColumn} ${comparison} ? OR (j.${sortColumn} = ? AND j.id ${comparison} ?))`,
        );
        params.push(cursor.value, cursor.value, cursor.id);
        paramTypes.push(t.string(), t.string(), jobIdDataType);
      }
      params.push(page.limit + 1);
      paramTypes.push(t.number());

      const rows = await execute(
        txCtx,
        sortColumn === "status_ts"
          ? dynamic(
              `SELECT ${selectJob("j")}, ${selectChain("h", "c_")} FROM (${chainPriorityLevels
                .map(
                  (level) =>
                    `(SELECT j.id, j.status_ts FROM {{prefix}}job j FORCE INDEX ({{name_prefix}}job_status_idx) WHERE ${conditions.join(" AND ")} AND j.priority = ${level} ORDER BY j.status_ts ${direction}, j.id ${direction} LIMIT ?)`,
                )
                .join(
                  " UNION ALL ",
                )} ORDER BY status_ts ${direction}, id ${direction} LIMIT ?) d STRAIGHT_JOIN {{prefix}}job j FORCE INDEX (PRIMARY) ON j.id = d.id STRAIGHT_JOIN {{prefix}}job h FORCE INDEX (PRIMARY) ON h.id = j.chain_id ORDER BY d.status_ts ${direction}, d.id ${direction}`,
              {
                params: [...chainPriorityLevels.flatMap(() => paramTypes), t.number()],
                columns: dbJobRowColumns,
              },
            )
          : dynamic(
              `SELECT ${selectJob("j")}, ${selectChain("h", "c_")} FROM {{prefix}}job j JOIN {{prefix}}job h ON h.id = j.chain_id WHERE ${conditions.join(" AND ")} ORDER BY j.${sortColumn} ${direction}, j.id ${direction} LIMIT ?`,
              { params: paramTypes, columns: dbJobRowColumns },
            ),
        sortColumn === "status_ts"
          ? [...chainPriorityLevels.flatMap(() => params), page.limit + 1]
          : params,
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
                value: lastRow[orderColumn] as string,
                id: lastRow.id as string,
              })
            : null,
      };
    },

    listChainJobs: async ({ txCtx, chainId, orderDirection, page }) => {
      const cursor = page.cursor ? decodeIdCursor(page.cursor) : null;
      const direction = orderDirection === "asc" ? "ASC" : "DESC";
      const comparison = orderDirection === "asc" ? ">" : "<";
      const conditions = ["j.chain_id = ?"];
      const params: unknown[] = [chainId];
      const paramTypes: DataType[] = [jobIdDataType];
      if (cursor) {
        conditions.push(
          `j.chain_index ${comparison} (SELECT c.chain_index FROM {{prefix}}job c WHERE c.id = ? AND c.chain_id = ?)`,
        );
        params.push(cursor.id, chainId);
        paramTypes.push(jobIdDataType, jobIdDataType);
      }
      params.push(page.limit + 1);
      paramTypes.push(t.number());

      const rows = await execute(
        txCtx,
        dynamic(
          `${stateJobSelect} WHERE ${conditions.join(" AND ")} ORDER BY j.chain_index ${direction}, j.id ${direction} LIMIT ?`,
          { params: paramTypes, columns: dbJobRowColumns },
        ),
        params,
      );
      const hasMore = rows.length > page.limit;
      const pageRows = hasMore ? rows.slice(0, page.limit) : rows;
      const lastRow = pageRows.at(-1);
      return {
        items: pageRows.map(mapDbJobRowToStateJob),
        nextCursor:
          hasMore && lastRow ? encodeCursor({ type: "id", id: lastRow.id as string }) : null,
      };
    },

    listBlockedJobs: async ({ txCtx, chainId, orderDirection, page }) => {
      const cursor = page.cursor ? decodeTimestampWithIdCursor(page.cursor, "createdAt") : null;
      const comparison = orderDirection === "desc" ? "<" : ">";
      const direction = orderDirection === "desc" ? "DESC" : "ASC";
      const conditions = ["jb.blocked_by_chain_id = ?"];
      const params: unknown[] = [chainId];
      const paramTypes: DataType[] = [jobIdDataType];
      if (cursor) {
        conditions.push(
          `(j.created_at ${comparison} ? OR (j.created_at = ? AND j.id ${comparison} ?))`,
        );
        params.push(cursor.value, cursor.value, cursor.id);
        paramTypes.push(t.string(), t.string(), jobIdDataType);
      }
      params.push(page.limit + 1);
      paramTypes.push(t.number());

      const rows = await execute(
        txCtx,
        dynamic(
          `SELECT ${selectJob("j")}, ${selectChain("h", "c_")} FROM (SELECT DISTINCT j.id, j.created_at FROM {{prefix}}job_blocker jb STRAIGHT_JOIN {{prefix}}job j FORCE INDEX (PRIMARY) ON j.id = jb.job_id WHERE ${conditions.join(" AND ")} ORDER BY j.created_at ${direction}, j.id ${direction} LIMIT ?) page STRAIGHT_JOIN {{prefix}}job j FORCE INDEX (PRIMARY) ON j.id = page.id JOIN {{prefix}}job h FORCE INDEX (PRIMARY) ON h.id = j.chain_id ORDER BY j.created_at ${direction}, j.id ${direction}`,
          { params: paramTypes, columns: dbJobRowColumns },
        ),
        params,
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
                value: lastRow.created_at as string,
                id: lastRow.id as string,
              })
            : null,
      };
    },

    listWorkers: async ({ txCtx, typeName, expired, orderDirection, page }) => {
      const cursor = page.cursor ? decodeTimestampWithIdCursor(page.cursor, "startedAt") : null;
      const comparison = orderDirection === "desc" ? "<" : ">";
      const direction = orderDirection === "desc" ? "DESC" : "ASC";
      const conditions = ["TRUE"];
      const params: unknown[] = [];
      const paramTypes: DataType[] = [];
      if (typeName !== undefined) {
        conditions.push("JSON_CONTAINS(w.type_names, JSON_QUOTE(?))");
        params.push(typeName);
        paramTypes.push(t.string());
      }
      if (expired !== undefined) {
        conditions.push(
          !expired ? "w.lease_until > UTC_TIMESTAMP(6)" : "w.lease_until <= UTC_TIMESTAMP(6)",
        );
      }
      if (cursor) {
        conditions.push(
          `(w.started_at ${comparison} ? OR (w.started_at = ? AND w.id ${comparison} ?))`,
        );
        params.push(cursor.value, cursor.value, cursor.id);
        paramTypes.push(t.string(), t.string(), workerIdDataType);
      }
      params.push(page.limit + 1);
      paramTypes.push(t.number());

      const rows = await execute(
        txCtx,
        dynamic(
          `SELECT ${selectWorker("w")} FROM {{prefix}}worker w WHERE ${conditions.join(" AND ")} ORDER BY w.started_at ${direction}, w.id ${direction} LIMIT ?`,
          { params: paramTypes, columns: dbWorkerColumns },
        ),
        params,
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
                value: lastRow.started_at as string,
                id: lastRow.id as string,
              })
            : null,
      };
    },

    listWorkerJobs: async ({ txCtx, workerId, orderDirection, page }) => {
      const cursor = page.cursor ? decodeTimestampWithIdCursor(page.cursor, "attemptAt") : null;
      const comparison = orderDirection === "desc" ? "<" : ">";
      const direction = orderDirection === "desc" ? "DESC" : "ASC";
      const conditions = ["j.status = 'running'", "j.attempt_by = ?"];
      const params: unknown[] = [workerId];
      const paramTypes: DataType[] = [workerIdDataType];
      if (cursor) {
        conditions.push(
          `(j.attempt_at ${comparison} ? OR (j.attempt_at = ? AND j.id ${comparison} ?))`,
        );
        params.push(cursor.value, cursor.value, cursor.id);
        paramTypes.push(t.string(), t.string(), jobIdDataType);
      }
      params.push(page.limit + 1);
      paramTypes.push(t.number());

      const rows = await execute(
        txCtx,
        dynamic(
          `${stateJobSelect} WHERE ${conditions.join(" AND ")} ORDER BY j.attempt_at ${direction}, j.id ${direction} LIMIT ?`,
          { params: paramTypes, columns: dbJobRowColumns },
        ),
        params,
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
                value: lastRow.attempt_at as string,
                id: lastRow.id as string,
              })
            : null,
      };
    },

    migrateToLatest: async () =>
      migrateSchemaToLatest(stateProvider, applyTemplate, schema, transactionRetry),

    close,
    [Symbol.asyncDispose]: close,
  };
};

/**
 * MySQL and MariaDB state adapter type. Includes `migrateToLatest` for schema migrations.
 *
 * @experimental
 */
export type MysqlStateAdapter<
  TTxContext extends BaseTxContext,
  TJobId extends string = UUID,
  TWorkerId extends string = UUID,
> = StateAdapter<TTxContext, TJobId, TWorkerId, "async"> & {
  /** Create or upgrade the schema. */
  migrateToLatest: () => Promise<MigrationResult>;
};

import { createLatch } from "@queuert/helpers/latch";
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
  type ChainPriority,
  chainPriorityLevels,
  type BaseTxContext,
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

import type { PgStateProvider } from "../state-provider/state-provider.pg.ts";
import { migrateSchemaToLatest } from "./state-schema.migrations.pg.ts";
import { SCHEMA_VERSION } from "./state-schema.pg.ts";

type UUID = ReturnType<typeof crypto.randomUUID>;

type DbJob = {
  id: string;
  type_name: string;
  chain_id: string;
  chain_index: number;
  continued_to_id: string | null;
  chain_tail_id: string | null;

  input: unknown;
  output: unknown;

  status: string;
  created_at: string;
  scheduled_at: string;
  completed_at: string | null;
  completed_by: string | null;

  attempt: number;
  consecutive_failures: number;
  priority: number;
  last_attempt_at: string | null;
  last_attempt_error: string | null;
  last_reschedule_reason: string | null;

  attempt_at: string | null;
  attempt_by: string | null;
  attempt_token: string | null;

  chain_status: string | null;
  chain_completed_at: string | null;
  chain_identity_key: string | null;
  chain_due_since: string | null;

  chain_trace_context: string | null;
  trace_context: string | null;

  blocking: boolean;
  blockers_remaining: number;
};

type DbWorker = {
  id: string;
  type_names: string[];
  concurrency: number;
  started_at: string;
  lease_until: string;
  token: string;
  expired: boolean;
};

type DbChainColumns = {
  c_type_name: string | null;
  c_status: string | null;
  c_created_at: string | null;
  c_completed_at: string | null;
  c_due_since: string | null;
  c_identity_key: string | null;
  c_trace_context: string | null;
};

type DbChainRow = { head_job: DbJob; tail_job: DbJob | null };

type DbBlocker = {
  job_id: string;
  blocked_by_chain_id: string;
  index: number;
  trace_context: string | null;
};

const FENCE_GUARD = "NOT EXISTS (SELECT 1 FROM {{fence_table}} WHERE 1 = 0)";

const DB_JOB_COLUMNS = [
  "id",
  "chain_id",
  "type_name",
  "chain_index",
  "continued_to_id",
  "chain_tail_id",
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
  "last_attempt_at",
  "last_attempt_error",
  "last_reschedule_reason",
  "attempt_at",
  "attempt_by",
  "attempt_token",
  "chain_status",
  "chain_completed_at",
  "chain_identity_key",
  "chain_due_since",
  "chain_trace_context",
  "trace_context",
  "blocking",
  "blockers_remaining",
] as const;

const jobColumnsSelect = (alias: string): string =>
  DB_JOB_COLUMNS.map((column) => `${alias}.${column}`).join(", ");

const chainColumnsSelect = (
  alias: string,
  dueSince = `${alias}.chain_due_since`,
  status = `${alias}.chain_status`,
): string =>
  `${alias}.type_name AS c_type_name, ${status} AS c_status, ${alias}.created_at AS c_created_at, ${alias}.chain_completed_at AS c_completed_at, ${dueSince} AS c_due_since, ${alias}.chain_identity_key AS c_identity_key, ${alias}.chain_trace_context AS c_trace_context`;

const chainMembers = (alias: string, chainIdExpr: string): string =>
  `((${alias}.id = ${chainIdExpr} AND ${alias}.chain_index = 0) OR (${alias}.chain_id = ${chainIdExpr} AND ${alias}.chain_index > 0))`;

const pendingLevelRead = (
  level: number | string,
  columns: string,
  typeName: string,
  extraCondition: string,
  limit: string,
) => `SELECT ${columns}
    FROM {{schema}}.{{table_prefix}}job j
    WHERE j.type_name = ${typeName}
      AND j.status = 'pending'
      AND j.priority = ${level}
      AND j.scheduled_at <= statement_timestamp()${extraCondition}
    ORDER BY j.scheduled_at ASC
    LIMIT ${limit}`;

const lockedLevelsUnion = (extraCondition: string): string =>
  chainPriorityLevels
    .map(
      (level) =>
        `SELECT b.id FROM (${pendingLevelRead(level, "j.id", "q.type_name", extraCondition, "q.batches * q.batch_limit")}
    FOR UPDATE OF j SKIP LOCKED) b`,
    )
    .join("\n    UNION ALL\n    ");

const jobStatusConditions: Record<StateJobStatus, string> = {
  blocked: "j.status = 'blocked'",
  pending: "j.status = 'pending'",
  running: "j.status = 'running'",
  completed: "j.status = 'completed'",
};
const jobOrderColumns = {
  createdAt: "created_at",
  scheduledAt: "scheduled_at",
  completedAt: "completed_at",
  attemptAt: "attempt_at",
} as const;
const chainOrderColumns = {
  createdAt: "created_at",
  completedAt: "chain_completed_at",
  dueSince: "chain_due_since",
} as const;
const chainStatusConditions: Record<StateChainStatus, string> = {
  pending: "head_job.chain_status = 'pending'",
  running: "head_job.chain_status = 'running'",
  completed: "head_job.chain_status = 'completed'",
};

const tailIdOf = (headAlias: string): string =>
  `COALESCE(${headAlias}.chain_tail_id, (SELECT x.id FROM {{schema}}.{{table_prefix}}job x WHERE x.chain_id = ${headAlias}.id AND x.chain_index > 0 ORDER BY x.chain_index DESC LIMIT 1))`;

const BLOCKER_LEVEL_LIMIT = 1000;

const headsLockedByLevel = (
  lockedHeads: string,
  chainIds: string,
  condition = "TRUE",
): string => `${lockedHeads}_ids AS MATERIALIZED (
  SELECT DISTINCT c.id FROM (${chainIds}) AS c(id)
),
${lockedHeads}_levels AS (
  SELECT i.id AS chain_id, i.id AS head_id, 0 AS level
  FROM ${lockedHeads}_ids i
  WHERE (SELECT count(*) FROM ${lockedHeads}_ids) > 1
  UNION
  SELECT b.blocked_by_chain_id, l.head_id, l.level + 1
  FROM ${lockedHeads}_levels l
  CROSS JOIN LATERAL (
    SELECT jb.blocked_by_chain_id
    FROM {{schema}}.{{table_prefix}}job_blocker jb
    WHERE jb.job_id = l.chain_id
    UNION ALL
    SELECT jb.blocked_by_chain_id
    FROM {{schema}}.{{table_prefix}}job m
    JOIN {{schema}}.{{table_prefix}}job_blocker jb ON jb.job_id = m.id
    WHERE m.chain_id = l.chain_id AND m.chain_index > 0
  ) b
  WHERE b.blocked_by_chain_id <> l.chain_id
    AND l.level < ${BLOCKER_LEVEL_LIMIT}
),
${lockedHeads} AS MATERIALIZED (
  SELECT h.*
  FROM {{schema}}.{{table_prefix}}job h
  LEFT JOIN (
    SELECT head_id, max(level) AS level FROM ${lockedHeads}_levels GROUP BY head_id
  ) l ON l.head_id = h.id
  WHERE h.id IN (SELECT id FROM ${lockedHeads}_ids)
    AND h.chain_index = 0
    AND ${condition}
  ORDER BY COALESCE(l.level, 0), h.id
  FOR UPDATE OF h
)`;

const lockedHeadsOf = (jobIds: string): string =>
  headsLockedByLevel(
    "locked_heads",
    `SELECT c.chain_id FROM {{schema}}.{{table_prefix}}job c WHERE c.id IN (${jobIds})`,
  );

const headsLocked = (lockedHeads: string): string => `(SELECT count(*) FROM ${lockedHeads}) >= 0`;

const HEADS_LOCKED = headsLocked("locked_heads");

const hasStaleTail = (row: { head_job: DbJob; tail_job: DbJob | null }): boolean =>
  row.head_job.chain_tail_id !== null &&
  (row.tail_job ?? row.head_job).id !== row.head_job.chain_tail_id;

const capCount = (count: number, countCap: number): StateCount => ({
  count: Math.min(count, countCap),
  hasMore: count > countCap,
});

const mapDbJobToStateJobInfo = (dbJob: DbJob): StateJobInfo => ({
  id: dbJob.id,
  typeName: dbJob.type_name,
  chainId: dbJob.chain_id,
  chainIndex: dbJob.chain_index,
  continuedToId: dbJob.continued_to_id,
  input: dbJob.input,
  output: dbJob.output,

  status: dbJob.status as StateJobStatus,
  createdAt: new Date(dbJob.created_at),
  scheduledAt: new Date(dbJob.scheduled_at),
  completedAt: dbJob.completed_at ? new Date(dbJob.completed_at) : null,
  completedBy: dbJob.completed_by,

  attempt: dbJob.attempt,
  consecutiveFailures: dbJob.consecutive_failures,
  priority: dbJob.priority as ChainPriority,
  lastAttemptAt: dbJob.last_attempt_at ? new Date(dbJob.last_attempt_at) : null,
  lastAttemptError: dbJob.last_attempt_error,
  lastRescheduleReason: dbJob.last_reschedule_reason,

  attemptAt: dbJob.attempt_at ? new Date(dbJob.attempt_at) : null,
  attemptBy: dbJob.attempt_by,
  attemptToken: dbJob.attempt_token,

  traceContext: dbJob.trace_context,
});

const mapDbHeadToStateChainInfo = (head: DbJob): StateChainInfo => ({
  id: head.id,
  typeName: head.type_name,
  status: head.chain_status as StateChainStatus,
  identityKey: head.chain_identity_key,
  createdAt: new Date(head.created_at),
  dueSince: new Date(head.chain_due_since ?? head.created_at),
  completedAt: head.chain_completed_at ? new Date(head.chain_completed_at) : null,
  traceContext: head.chain_trace_context,
});

const mapDbChainColumns = (chainId: string, row: DbChainColumns): StateChainInfo => ({
  id: chainId,
  typeName: row.c_type_name!,
  status: row.c_status as StateChainStatus,
  identityKey: row.c_identity_key,
  createdAt: new Date(row.c_created_at!),
  dueSince: new Date(row.c_due_since ?? row.c_created_at!),
  completedAt: row.c_completed_at ? new Date(row.c_completed_at) : null,
  traceContext: row.c_trace_context,
});

const mapDbJobRowToStateJob = (row: DbJob & DbChainColumns): StateJob => ({
  ...mapDbJobToStateJobInfo(row),
  chain: mapDbChainColumns(row.chain_id, row),
});

const mapDbJsonJobRowToStateJob = ({ job, ...chain }: { job: DbJob } & DbChainColumns): StateJob =>
  mapDbJobRowToStateJob({ ...job, ...chain });

const mapDbChainRowToStateChain = (row: DbChainRow): StateChain => ({
  ...mapDbHeadToStateChainInfo(row.head_job),
  head: mapDbJobToStateJobInfo(row.head_job),
  tail: row.tail_job ? mapDbJobToStateJobInfo(row.tail_job) : undefined,
});

const mapDbWorkerToStateWorkerInfo = (row: DbWorker): StateWorkerInfo => ({
  id: row.id,
  typeNames: row.type_names,
  concurrency: row.concurrency,
  startedAt: new Date(row.started_at),
  leaseUntil: new Date(row.lease_until),
  token: row.token,
  expired: row.expired,
});

const mapDbBlockerToStateBlockedJob = (row: DbBlocker): Omit<StateBlockedJob, "job"> => ({
  jobId: row.job_id,
  blockedByChainId: row.blocked_by_chain_id,
  index: row.index,
  traceContext: row.trace_context,
});

/**
 * Create a state adapter backed by PostgreSQL 14+. Returns the adapter with a
 * `migrateToLatest()` method for schema migrations.
 *
 * Every transaction may run at READ COMMITTED, REPEATABLE READ or SERIALIZABLE, mixed freely;
 * REPEATABLE READ and SERIALIZABLE are experimental. The adapter retries serialization failures
 * (`40001`) and deadlocks (`40P01`) in the transactions and statements it runs itself, as
 * `transactionRetry` configures; transactions passed to Queuert raise them to the caller.
 *
 * @param options - PostgreSQL state adapter configuration.
 * @throws Error if `schema`, `tablePrefix`, `jobIdType` or `workerIdType` is not a valid SQL
 * identifier.
 * @throws TypeError if a `transactionRetry` field holds an invalid value.
 */
export const createPgStateAdapter = <
  TTxContext extends BaseTxContext,
  TJobId extends string = UUID,
  TWorkerId extends string = UUID,
>({
  stateProvider,
  schema = "public",
  tablePrefix = "queuert_",
  jobIdType = "uuid",
  workerIdType = "uuid",
  generateJobId: generateJobIdOption,
  validateJobId: validateJobIdOption,
  generateWorkerId: generateWorkerIdOption,
  validateWorkerId: validateWorkerIdOption,
  maxBlockersPerJob: maxBlockersPerJobOption,
  countCap: countCapOption,
  transactionRetry = { maxTries: 5, initialDelayMs: 50, maxDelayMs: 50 },
}: {
  /** PostgreSQL state provider wrapping the database connection. */
  stateProvider: PgStateProvider<TTxContext>;
  /** PostgreSQL schema for all tables. @defaultValue `"public"` */
  schema?: string;
  /** Prefix for all table names. @defaultValue `"queuert_"` */
  tablePrefix?: string;
  /** SQL type of the job ID columns. @defaultValue `"uuid"` */
  jobIdType?: string;
  /** SQL type for the worker ID columns. @defaultValue `"uuid"` */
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
  /**
   * Retries of the transactions and statements the adapter runs itself, such as acquisition, lease
   * renewal or a reclaim, after a serialization failure (`40001`) or a deadlock (`40P01`); the
   * failure of the last try is
   * thrown. Raise `maxTries` for Queuert's own work at REPEATABLE READ or SERIALIZABLE under
   * contention.
   *
   * @defaultValue `{ maxTries: 5, initialDelayMs: 50, maxDelayMs: 50 }`
   */
  transactionRetry?: RetryConfig;
}): StateAdapter<TTxContext, TJobId, TWorkerId, "async"> & {
  /**
   * Create or upgrade the schema.
   */
  migrateToLatest: () => Promise<MigrationResult>;
} => {
  validateSqlIdentifier(schema, "schema");
  validateSqlIdentifier(tablePrefix, "tablePrefix");
  validateSqlIdentifier(jobIdType, "jobIdType");
  validateSqlIdentifier(workerIdType, "workerIdType");
  const transactionRetryViolations = retryConfigViolations("transactionRetry", transactionRetry);
  if (transactionRetryViolations.length > 0) {
    throw new TypeError(
      `createPgStateAdapter: invalid configuration:\n${transactionRetryViolations.map((v) => `  - ${v}`).join("\n")}`,
    );
  }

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

  const fenceTable = `${schema}.${tablePrefix}schema_fence_v${SCHEMA_VERSION}`;
  const applyTemplate = createTemplateApplier({
    schema,
    table_prefix: tablePrefix,
    job_id_type: jobIdType,
    worker_id_type: workerIdType,
    fence_table: fenceTable,
  });
  const templateCache = createTemplateCache();

  const idDataType = jobIdType === "uuid" ? t.uuid() : t.string();
  const idNullableDataType = jobIdType === "uuid" ? t["uuid?"]() : t["string?"]();
  const workerIdDataType = workerIdType === "uuid" ? t.uuid() : t.string();
  const workerIdNullableDataType = workerIdType === "uuid" ? t["uuid?"]() : t["string?"]();
  const dbJobColumns = {
    id: idDataType,
    chain_id: idDataType,
    type_name: t.string(),
    chain_index: t.number(),
    continued_to_id: idNullableDataType,
    chain_tail_id: idNullableDataType,
    input: t.json(),
    output: t.json(),
    status: t.string(),
    created_at: t.string(),
    scheduled_at: t.string(),
    completed_at: t["string?"](),
    completed_by: workerIdNullableDataType,
    attempt: t.number(),
    consecutive_failures: t.number(),
    priority: t.number(),
    last_attempt_at: t["string?"](),
    last_attempt_error: t["string?"](),
    last_reschedule_reason: t["string?"](),
    attempt_at: t["string?"](),
    attempt_by: workerIdNullableDataType,
    attempt_token: t["uuid?"](),
    chain_status: t["string?"](),
    chain_completed_at: t["string?"](),
    chain_identity_key: t["string?"](),
    chain_due_since: t["string?"](),
    chain_trace_context: t["string?"](),
    trace_context: t["string?"](),
    blocking: t.boolean(),
    blockers_remaining: t.number(),
  } as const satisfies Record<(typeof DB_JOB_COLUMNS)[number], DataType>;

  const dbChainColumns = {
    c_type_name: t["string?"](),
    c_status: t["string?"](),
    c_created_at: t["string?"](),
    c_completed_at: t["string?"](),
    c_due_since: t["string?"](),
    c_identity_key: t["string?"](),
    c_trace_context: t["string?"](),
  } as const;

  const dbStateJobColumns = { ...dbJobColumns, ...dbChainColumns } as const;

  const dbJsonStateJobColumns = { job: t.json<DbJob>(), ...dbChainColumns } as const;

  const rowToJsonJobColumns = {
    head_job: t.json<DbJob>(),
    tail_job: t["json?"]<DbJob>(),
  } as const;

  const dbWorkerColumns = {
    id: workerIdDataType,
    type_names: t.array(),
    concurrency: t.number(),
    started_at: t.string(),
    lease_until: t.string(),
    token: t.uuid(),
    expired: t.boolean(),
  } as const;

  const prepared = <
    const TParams extends readonly DataType[] = readonly [],
    const TColumns extends Record<string, DataType> = Record<string, DataType>,
  >(
    id: string,
    text: string,
    types: { params?: TParams; columns?: TColumns; readOnly?: boolean } = {},
  ): TypedSql<TParams, TColumns> =>
    templateCache.getOrCompute(id, () =>
      applyTemplate(sql<TParams, TColumns>(text, { id, ...types })),
    );
  const dynamic = <const TColumns extends Record<string, DataType>>(
    text: string,
    types: { params: readonly DataType[]; columns: TColumns },
  ): TypedSql<readonly DataType[], TColumns> =>
    applyTemplate(sql(text, { ...types, readOnly: true }));

  const isFenceError = (error: unknown): boolean => {
    const classified = stateProvider.classifyError({ error });
    return (
      classified?.kind === "undefined_table" &&
      classified.tableName.toLowerCase() === fenceTable.toLowerCase()
    );
  };

  const retryOwnWork = async <T>(fn: () => Promise<T>): Promise<T> =>
    withRetry(
      fn,
      transactionRetry,
      (error) => stateProvider.classifyError({ error })?.kind === "transaction_conflict",
    );

  const execute = async <
    TParams extends readonly DataType[],
    TColumns extends Record<string, DataType>,
  >(
    txCtx: TTxContext | undefined,
    typedSql: TypedSql<TParams, TColumns>,
    params: [...InferParams<TParams>],
  ): Promise<InferColumns<TColumns>[]> => {
    const run = async () =>
      (await stateProvider.executeSql({
        txCtx,
        id: typedSql.id,
        sql: typedSql.sql,
        params,
        paramTypes: extractParamTypes(typedSql.params),
        columnTypes: extractColumnTypes(typedSql.columns),
        readOnly: typedSql.readOnly,
      })) as InferColumns<TColumns>[];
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

  const tailLateralInline = ` LEFT JOIN LATERAL (SELECT * FROM {{schema}}.{{table_prefix}}job WHERE id = ${tailIdOf("head_job")} AND chain_index > 0) tail_job ON TRUE`;

  const jobFilterConditions = (
    filter: StateJobFilter,
    params: unknown[],
    paramTypes: DataType[],
  ): string[] => {
    const column = jobOrderColumns[filter.orderBy];
    params.push(filter.typeName);
    paramTypes.push(t.string());
    const conditions = [
      ...(filter.status !== undefined ? [jobStatusConditions[filter.status]] : []),
      `j.type_name = $${params.length}::text`,
    ];
    if (filter.minConsecutiveFailures !== undefined) {
      params.push(filter.minConsecutiveFailures);
      paramTypes.push(t.number());
      conditions.push(
        `j.consecutive_failures > 0 AND j.consecutive_failures >= $${params.length}::integer`,
      );
    }
    if (filter.from) {
      params.push(filter.from);
      paramTypes.push(t["date?"]());
      conditions.push(`j.${column} >= $${params.length}::timestamptz`);
    }
    if (filter.to) {
      params.push(filter.to);
      paramTypes.push(t["date?"]());
      conditions.push(`j.${column} < $${params.length}::timestamptz + interval '1 millisecond'`);
    }
    return conditions;
  };

  const chainFilterConditions = (
    filter: StateChainFilter,
    params: unknown[],
    paramTypes: DataType[],
  ): string[] => {
    const column = chainOrderColumns[filter.orderBy];
    params.push(filter.typeName);
    paramTypes.push(t.string());
    const conditions = ["head_job.chain_index = 0", `head_job.type_name = $${params.length}::text`];
    if (filter.status !== undefined) {
      conditions.push(chainStatusConditions[filter.status]);
    } else if (filter.orderBy === "dueSince") {
      conditions.push("head_job.chain_status <> 'completed'");
    }
    if (filter.blocking !== undefined) {
      const referenced = `EXISTS (SELECT 1 FROM {{schema}}.{{table_prefix}}job_blocker jb WHERE jb.blocked_by_chain_id = head_job.id)`;
      conditions.push(
        filter.blocking
          ? `head_job.blocking AND ${referenced}`
          : `(NOT head_job.blocking OR NOT ${referenced})`,
      );
    }
    if (filter.from) {
      params.push(filter.from);
      paramTypes.push(t["date?"]());
      conditions.push(`head_job.${column} >= $${params.length}::timestamptz`);
    }
    if (filter.to) {
      params.push(filter.to);
      paramTypes.push(t["date?"]());
      conditions.push(
        `head_job.${column} < $${params.length}::timestamptz + interval '1 millisecond'`,
      );
    }
    return conditions;
  };

  const tailLateral = (headAlias: string, lockClause = "") => `
LEFT JOIN LATERAL (
  SELECT *
  FROM {{schema}}.{{table_prefix}}job
  WHERE id = ${tailIdOf(headAlias)} AND chain_index > 0${lockClause}
) AS tail_job ON TRUE`;

  const chainsSelect = `
SELECT
  row_to_json(head_job) AS head_job,
  row_to_json(tail_job) AS tail_job
FROM {{schema}}.{{table_prefix}}job AS head_job${tailLateral("head_job")}
WHERE head_job.id = ANY($1::{{job_id_type}}[]) AND head_job.chain_index = 0
`;

  const chainsLockedSelect = (tailLockClause: string, condition?: string) => `
WITH RECURSIVE ${headsLockedByLevel("head_job", "SELECT unnest($1::{{job_id_type}}[])", condition)}
SELECT
  row_to_json(head_job) AS head_job,
  row_to_json(tail_job) AS tail_job
FROM head_job${tailLateral("head_job", tailLockClause)}
WHERE (SELECT count(*) FROM head_job) > 0
`;

  const jobsSelect = `
SELECT j.*, ${chainColumnsSelect("h")}
FROM {{schema}}.{{table_prefix}}job j
JOIN {{schema}}.{{table_prefix}}job h ON h.id = j.chain_id
WHERE j.id = ANY($1::{{job_id_type}}[])
`;

  const jobsLockedSelect = `
WITH RECURSIVE ${lockedHeadsOf("SELECT unnest($1::{{job_id_type}}[])")},
locked_jobs AS MATERIALIZED (
  SELECT j.*
  FROM {{schema}}.{{table_prefix}}job j
  WHERE j.id = ANY($1::{{job_id_type}}[]) AND ${HEADS_LOCKED}
  ORDER BY j.id
  FOR UPDATE
)
SELECT j.*, ${chainColumnsSelect("h")}
FROM locked_jobs j
JOIN locked_heads h ON h.id = j.chain_id
`;

  const workersSelect = (locked: boolean) => `
SELECT *, lease_until <= statement_timestamp() AS expired
FROM {{schema}}.{{table_prefix}}worker
WHERE id = ANY($1::{{worker_id_type}}[])${locked ? "\nORDER BY id\nFOR UPDATE" : ""}
`;

  const identityKeysLockQuery = () =>
    prepared(
      "lockIdentityKeys",
      `
INSERT INTO {{schema}}.{{table_prefix}}identity_key (key)
SELECT DISTINCT k COLLATE "C"
FROM unnest($1::text[]) AS t(k)
WHERE ${FENCE_GUARD}
ORDER BY 1
ON CONFLICT (key) DO UPDATE SET key = EXCLUDED.key
RETURNING now()::text AS now
`,
      { params: [t.array()], columns: { now: t.string() } },
    );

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
      const query =
        lock === "exclusive"
          ? prepared("getChainsLocked", chainsLockedSelect(""), {
              params: [t.array()],
              columns: rowToJsonJobColumns,
            })
          : prepared("getChains", chainsSelect, {
              params: [t.array()],
              columns: rowToJsonJobColumns,
              readOnly: true,
            });
      const firstRows = await execute(txCtx, query, [chainIds as string[]]);
      const rows =
        lock === "exclusive" && firstRows.some(hasStaleTail)
          ? await execute(txCtx, query, [chainIds as string[]])
          : firstRows;
      const byId = new Map(rows.map((row) => [row.head_job.id, mapDbChainRowToStateChain(row)]));
      return chainIds.map((id) => byId.get(id));
    },

    getChainTails: async ({
      txCtx,
      chainIds,
      lock,
    }: {
      txCtx?: TTxContext;
      chainIds: TJobId[];
      lock?: "exclusive";
    }) => {
      if (chainIds.length === 0) return [];
      const query =
        lock === "exclusive"
          ? prepared("getChainTailsLocked", chainsLockedSelect("\n  FOR UPDATE"), {
              params: [t.array()],
              columns: rowToJsonJobColumns,
            })
          : prepared("getChainTails", chainsSelect, {
              params: [t.array()],
              columns: rowToJsonJobColumns,
              readOnly: true,
            });
      const firstRows = await execute(txCtx, query, [chainIds as string[]]);
      const rows =
        lock === "exclusive" && firstRows.some(hasStaleTail)
          ? await execute(txCtx, query, [chainIds as string[]])
          : firstRows;
      const byId = new Map(
        rows.map((row) => [
          row.head_job.id,
          {
            ...mapDbJobToStateJobInfo(row.tail_job ?? row.head_job),
            chain: mapDbHeadToStateChainInfo(row.head_job),
          },
        ]),
      );
      return chainIds.map((id) => byId.get(id));
    },

    getJobs: async ({
      txCtx,
      jobIds,
      lock,
    }: {
      txCtx?: TTxContext;
      jobIds: TJobId[];
      lock?: "exclusive";
    }) => {
      if (jobIds.length === 0) return [];
      const rows = await execute(
        txCtx,
        lock === "exclusive"
          ? prepared("getJobsLocked", jobsLockedSelect, {
              params: [t.array()],
              columns: dbStateJobColumns,
            })
          : prepared("getJobs", jobsSelect, {
              params: [t.array()],
              columns: dbStateJobColumns,
              readOnly: true,
            }),
        [jobIds as string[]],
      );
      const byId = new Map(rows.map((row) => [row.id, mapDbJobRowToStateJob(row)]));
      return jobIds.map((id) => byId.get(id));
    },

    getWorkers: async ({
      txCtx,
      workerIds,
      lock,
    }: {
      txCtx?: TTxContext;
      workerIds: TWorkerId[];
      lock?: "exclusive";
    }) => {
      if (workerIds.length === 0) return [];
      const rows = await execute(
        txCtx,
        lock === "exclusive"
          ? prepared("getWorkersLocked", workersSelect(true), {
              params: [t.array()],
              columns: dbWorkerColumns,
            })
          : prepared("getWorkers", workersSelect(false), {
              params: [t.array()],
              columns: dbWorkerColumns,
              readOnly: true,
            }),
        [workerIds],
      );
      const byId = new Map(rows.map((row) => [row.id, mapDbWorkerToStateWorkerInfo(row)]));
      return workerIds.map((workerId) => byId.get(workerId));
    },

    createJobs: async ({ txCtx, jobs }) => {
      if (jobs.length === 0) return [];

      const results = await execute(
        txCtx,
        prepared(
          "createJobs",
          `
WITH generated_ids AS (
  SELECT id, ord
  FROM unnest($1::{{job_id_type}}[]) WITH ORDINALITY AS t(id, ord)
),
input_data AS (
  SELECT
    gi.id,
    raw.type_name,
    gi.id                AS chain_id,
    0                    AS chain_index,
    raw.input, raw.dedup_key, raw.dedup_scope,
    raw.scheduled_at, raw.schedule_after_ms, raw.priority,
    raw.chain_trace_context, raw.trace_context, raw.ord
  FROM unnest(
    $2::text[],
    $3::text[], $4::text[], $5::text[],
    $6::timestamptz[], $7::double precision[], $10::smallint[],
    $8::text[], $9::text[]
  ) WITH ORDINALITY AS raw(
    type_name,
    input, dedup_key, dedup_scope,
    scheduled_at, schedule_after_ms, priority,
    chain_trace_context, trace_context, ord
  )
  JOIN generated_ids gi USING (ord)
),
existing_deduplicated AS (
  SELECT DISTINCT ON (id2.ord) id2.ord, j.*
  FROM input_data id2
  JOIN {{schema}}.{{table_prefix}}job j
    ON id2.dedup_key IS NOT NULL
    AND j.chain_identity_key = id2.dedup_key
    AND j.chain_index = 0
    AND j.type_name = id2.type_name
    AND (
      (id2.dedup_scope = 'incomplete' AND j.chain_status <> 'completed')
      OR (id2.dedup_scope = 'any')
    )
  ORDER BY id2.ord, j.created_at DESC
),
to_insert_all AS (
  SELECT id2.*
  FROM input_data id2
  WHERE NOT EXISTS (SELECT 1 FROM existing_deduplicated ed WHERE ed.ord = id2.ord)
),
to_insert AS (
  SELECT tia.*
  FROM to_insert_all tia
  WHERE tia.dedup_key IS NULL
    OR NOT EXISTS (
      SELECT 1 FROM to_insert_all tia2
      WHERE tia2.dedup_key = tia.dedup_key AND tia2.type_name = tia.type_name AND tia2.ord < tia.ord
    )
),
inserted_jobs AS (
  INSERT INTO {{schema}}.{{table_prefix}}job (id, type_name, chain_id, chain_index, chain_status, chain_tail_id, input, chain_identity_key, priority, scheduled_at, chain_due_since, chain_trace_context, trace_context)
  SELECT
    ti.id, ti.type_name, ti.chain_id,
    ti.chain_index, 'pending', ti.id, ti.input::jsonb, ti.dedup_key, ti.priority,
    GREATEST(COALESCE(ti.scheduled_at, statement_timestamp() + (ti.schedule_after_ms * interval '1 millisecond'), statement_timestamp()), statement_timestamp()),
    GREATEST(COALESCE(ti.scheduled_at, statement_timestamp() + (ti.schedule_after_ms * interval '1 millisecond'), statement_timestamp()), statement_timestamp()),
    ti.chain_trace_context, ti.trace_context
  FROM to_insert ti
  WHERE ${FENCE_GUARD}
  RETURNING *
)
SELECT ed.ord, ${jobColumnsSelect("ed")}, TRUE AS deduplicated, row_to_json(tail_job) AS tail_job
FROM existing_deduplicated ed${tailLateral("ed")}
UNION ALL
SELECT tia.ord, ${jobColumnsSelect("ij")}, TRUE AS deduplicated, NULL::json AS tail_job
FROM to_insert_all tia
JOIN to_insert ti ON ti.dedup_key = tia.dedup_key AND ti.type_name = tia.type_name
JOIN inserted_jobs ij ON ti.chain_id = ij.chain_id AND ti.chain_index = ij.chain_index
WHERE tia.dedup_key IS NOT NULL AND tia.ord != ti.ord
UNION ALL
SELECT ti.ord, ${jobColumnsSelect("ij")}, FALSE AS deduplicated, NULL::json AS tail_job
FROM inserted_jobs ij JOIN to_insert ti ON ti.chain_id = ij.chain_id AND ti.chain_index = ij.chain_index
ORDER BY ord
`,
          {
            params: [
              t.array(),
              t.array(),
              t.array<string | null>(),
              t.array<string | null>(),
              t.array<string | null>(),
              t.array<string | null>(),
              t.array<number | null>(),
              t.array<string | null>(),
              t.array<string | null>(),
              t.array<number>(),
            ],
            columns: {
              ...dbJobColumns,
              deduplicated: t.boolean(),
              ord: t.number(),
              tail_job: t["json?"]<DbJob>(),
            },
          },
        ),
        [
          jobs.map((job) => job.id as string),
          jobs.map((job) => job.typeName),
          jobs.map((job) => (job.input !== undefined ? JSON.stringify(job.input) : null)),
          jobs.map((job) => job.deduplication?.key ?? null),
          jobs.map((job) => (job.deduplication ? job.deduplication.scope : null)),
          jobs.map((job) => job.schedule?.at?.toISOString() ?? null),
          jobs.map((job) => job.schedule?.afterMs ?? null),
          jobs.map((job) => job.chainTraceContext ?? null),
          jobs.map((job) => job.traceContext ?? null),
          jobs.map((job) => job.priority),
        ],
      );

      return results.map((row) => ({
        ...mapDbHeadToStateChainInfo(row),
        head: mapDbJobToStateJobInfo(row),
        tail: row.tail_job ? mapDbJobToStateJobInfo(row.tail_job) : undefined,
        deduplicated: row.deduplicated,
      }));
    },

    lockIdentityKeys: async ({ txCtx, identityKeys }) => {
      const [row] = await execute(txCtx, identityKeysLockQuery(), [identityKeys]);
      return { now: new Date(row.now) };
    },

    continueJobs: async ({ txCtx, jobs }) => {
      if (jobs.length === 0) return [];
      const ids = jobs.map((job) => job.id as string);

      const rows = await execute(
        txCtx,
        prepared(
          "continueJobs",
          `
WITH RECURSIVE input_data AS (
  SELECT new_id, type_name, input, sched_at, sched_after_ms, trace_context, continue_from_id,
    attempt_token, worker_id
  FROM unnest(
    $1::{{job_id_type}}[], $2::text[], $3::text[],
    $4::timestamptz[], $5::double precision[],
    $6::text[], $7::{{job_id_type}}[],
    $8::uuid[], $9::{{worker_id_type}}[]
  ) AS t(
    new_id, type_name, input, sched_at, sched_after_ms,
    trace_context, continue_from_id,
    attempt_token, worker_id
  )
),
${lockedHeadsOf("SELECT continue_from_id FROM input_data")},
completed AS (
  UPDATE {{schema}}.{{table_prefix}}job j
  SET status = 'completed',
    completed_at = statement_timestamp(),
    completed_by = d.worker_id,
    continued_to_id = d.new_id,
    output = NULL,
    consecutive_failures = 0,
    last_attempt_error = NULL,
    last_reschedule_reason = NULL,
    attempt_at = NULL,
    attempt_by = NULL,
    attempt_token = NULL,
    chain_due_since = CASE WHEN j.id = j.chain_id AND (d.sched_at IS NOT NULL OR d.sched_after_ms IS NOT NULL)
                        THEN GREATEST(COALESCE(d.sched_at, statement_timestamp() + (d.sched_after_ms * interval '1 millisecond'), statement_timestamp()), statement_timestamp())
                        WHEN j.id = j.chain_id THEN COALESCE(j.chain_due_since, j.created_at)
                        ELSE j.chain_due_since END,
    chain_tail_id = CASE WHEN j.id = j.chain_id THEN d.new_id ELSE j.chain_tail_id END,
    chain_status = CASE WHEN j.id = j.chain_id THEN 'running' ELSE j.chain_status END
  FROM input_data d
  WHERE j.id = d.continue_from_id
    AND j.status <> 'completed'
    AND (d.attempt_token IS NULL OR (j.status = 'running' AND j.attempt_token = d.attempt_token))
    AND ${HEADS_LOCKED}
    AND ${FENCE_GUARD}
  RETURNING j.*
),
inserted AS (
  INSERT INTO {{schema}}.{{table_prefix}}job (id, type_name, chain_id, chain_index, priority, input, scheduled_at, trace_context)
  SELECT
    d.new_id, d.type_name, c.chain_id, c.chain_index + 1, c.priority, d.input::jsonb,
    GREATEST(COALESCE(d.sched_at, statement_timestamp() + (d.sched_after_ms * interval '1 millisecond'), statement_timestamp()), statement_timestamp()),
    d.trace_context
  FROM input_data d
  JOIN completed c ON c.id = d.continue_from_id
  WHERE ${FENCE_GUARD}
  RETURNING *
),
head_due AS (
  UPDATE {{schema}}.{{table_prefix}}job h
  SET chain_tail_id = i.id,
    chain_status = 'running',
    chain_due_since = CASE WHEN d.sched_at IS NOT NULL OR d.sched_after_ms IS NOT NULL
                        THEN i.scheduled_at ELSE COALESCE(h.chain_due_since, h.created_at) END
  FROM inserted i
  JOIN input_data d ON d.new_id = i.id
  WHERE h.id = i.chain_id
    AND i.chain_index > 1
    AND ${FENCE_GUARD}
  RETURNING h.*
)
SELECT
  c.continued_to_id    AS continuation_id,
  row_to_json(c)       AS job_row,
  COALESCE(row_to_json(hd), row_to_json(ch), row_to_json(h)) AS head_job,
  row_to_json(i)       AS continuation_row
FROM completed c
JOIN locked_heads h ON h.id = c.chain_id
LEFT JOIN head_due hd ON hd.id = c.chain_id
LEFT JOIN completed ch ON ch.id = c.chain_id
JOIN inserted i ON i.id = c.continued_to_id
`,
          {
            params: [
              t.array(),
              t.array(),
              t.array<string | null>(),
              t.array<string | null>(),
              t.array<number | null>(),
              t.array<string | null>(),
              t.array(),
              t.array<string | null>(),
              t.array<string | null>(),
            ],
            columns: {
              continuation_id: idDataType,
              job_row: t.json<DbJob>(),
              head_job: t.json<DbJob>(),
              continuation_row: t.json<DbJob>(),
            },
          },
        ),
        [
          ids,
          jobs.map((job) => job.typeName),
          jobs.map((job) => (job.input !== undefined ? JSON.stringify(job.input) : null)),
          jobs.map((job) => job.schedule?.at?.toISOString() ?? null),
          jobs.map((job) => job.schedule?.afterMs ?? null),
          jobs.map((job) => job.traceContext ?? null),
          jobs.map((job) => job.continueFromId),
          jobs.map((job) => job.attemptToken ?? null),
          jobs.map((job) => job.workerId ?? null),
        ],
      );

      const rowByContinuationId = new Map(rows.map((row) => [row.continuation_id, row]));
      return ids.map((id) => {
        const row = rowByContinuationId.get(id);
        return row
          ? {
              ...mapDbJobToStateJobInfo(row.job_row),
              chain: mapDbHeadToStateChainInfo(row.head_job),
              continuation: mapDbJobToStateJobInfo(row.continuation_row),
            }
          : undefined;
      });
    },

    completeJobs: async ({ txCtx, jobs }) => {
      if (jobs.length === 0) return [];

      const rows = await execute(
        txCtx,
        prepared(
          "completeJobs",
          `
WITH RECURSIVE input_data AS (
  SELECT job_id, output, attempt_token, worker_id
  FROM unnest($1::{{job_id_type}}[], $2::text[], $3::uuid[], $4::{{worker_id_type}}[])
    AS t(job_id, output, attempt_token, worker_id)
),
${lockedHeadsOf("SELECT job_id FROM input_data")},
done AS (
  UPDATE {{schema}}.{{table_prefix}}job j
  SET status = 'completed',
    consecutive_failures = 0,
    last_attempt_error = NULL,
    last_reschedule_reason = NULL,
    attempt_at = NULL,
    attempt_by = NULL,
    attempt_token = NULL,
    completed_at = statement_timestamp(),
    completed_by = d.worker_id,
    output = d.output::jsonb,
    chain_status = CASE WHEN j.id = j.chain_id THEN 'completed' ELSE j.chain_status END,
    chain_completed_at = CASE WHEN j.id = j.chain_id AND j.chain_completed_at IS NULL
                              THEN statement_timestamp() ELSE j.chain_completed_at END
  FROM input_data d
  WHERE j.id = d.job_id
    AND j.status <> 'completed'
    AND (d.attempt_token IS NULL OR (j.status = 'running' AND j.attempt_token = d.attempt_token))
    AND ${HEADS_LOCKED}
    AND ${FENCE_GUARD}
  RETURNING j.*
),
head_done AS (
  UPDATE {{schema}}.{{table_prefix}}job h
  SET chain_status = 'completed',
    chain_completed_at = COALESCE(h.chain_completed_at, statement_timestamp())
  WHERE h.id IN (SELECT chain_id FROM done WHERE chain_id <> id)
    AND ${FENCE_GUARD}
  RETURNING h.*
)
SELECT
  row_to_json(d) AS job_row,
  COALESCE(row_to_json(hd), row_to_json(dh)) AS head_job
FROM done d
LEFT JOIN head_done hd ON hd.id = d.chain_id
LEFT JOIN done dh ON dh.id = d.chain_id
`,
          {
            params: [
              t.array(),
              t.array<string | null>(),
              t.array<string | null>(),
              t.array<string | null>(),
            ],
            columns: { job_row: t.json<DbJob>(), head_job: t.json<DbJob>() },
          },
        ),
        [
          jobs.map((job) => job.jobId as string),
          jobs.map((job) => (job.output !== undefined ? JSON.stringify(job.output) : null)),
          jobs.map((job) => job.attemptToken ?? null),
          jobs.map((job) => job.workerId ?? null),
        ],
      );

      const rowById = new Map(rows.map((row) => [row.job_row.id, row]));
      return jobs.map((job) => {
        const row = rowById.get(job.jobId);
        return row
          ? {
              ...mapDbJobToStateJobInfo(row.job_row),
              chain: mapDbHeadToStateChainInfo(row.head_job),
              blocking: row.head_job.blocking,
            }
          : undefined;
      });
    },

    rescheduleJobs: async ({ txCtx, jobs }) => {
      if (jobs.length === 0) return [];
      const rows = await execute(
        txCtx,
        prepared(
          "rescheduleJobs",
          `
WITH RECURSIVE input_data AS (
  SELECT job_id, at, after_ms, error, reason, attempt_token
  FROM unnest($1::{{job_id_type}}[], $2::timestamptz[], $3::double precision[], $4::text[], $5::text[], $6::uuid[])
    AS t(job_id, at, after_ms, error, reason, attempt_token)
),
${lockedHeadsOf("SELECT job_id FROM input_data")},
updated AS (
  UPDATE {{schema}}.{{table_prefix}}job j
  SET status = CASE WHEN j.status = 'running' THEN 'pending' ELSE j.status END,
    scheduled_at = GREATEST(COALESCE(d.at, statement_timestamp() + (d.after_ms * interval '1 millisecond'), statement_timestamp()), statement_timestamp()),
    last_attempt_at = CASE WHEN j.status = 'running' THEN statement_timestamp() ELSE j.last_attempt_at END,
    consecutive_failures = CASE WHEN j.status = 'running' AND d.error IS NOT NULL THEN j.consecutive_failures + 1 ELSE 0 END,
    last_attempt_error = CASE WHEN j.status = 'running' THEN d.error ELSE j.last_attempt_error END,
    last_reschedule_reason = CASE WHEN j.status = 'running' AND d.error IS NOT NULL THEN NULL ELSE d.reason END,
    attempt_at = NULL,
    attempt_by = NULL,
    attempt_token = NULL,
    chain_due_since = CASE WHEN j.id = j.chain_id AND NOT (j.status = 'running' AND d.error IS NOT NULL)
                        THEN GREATEST(COALESCE(d.at, statement_timestamp() + (d.after_ms * interval '1 millisecond'), statement_timestamp()), statement_timestamp())
                        ELSE j.chain_due_since END
  FROM input_data d
  WHERE j.id = d.job_id
    AND j.status <> 'completed'
    AND (d.attempt_token IS NULL OR (j.status = 'running' AND j.attempt_token = d.attempt_token))
    AND ${HEADS_LOCKED}
    AND ${FENCE_GUARD}
  RETURNING j.*
),
head_due AS (
  UPDATE {{schema}}.{{table_prefix}}job h
  SET chain_due_since = u.scheduled_at
  FROM updated u
  WHERE h.id = u.chain_id
    AND u.id <> u.chain_id
    AND u.consecutive_failures = 0
    AND ${FENCE_GUARD}
  RETURNING h.id, h.chain_due_since
)
SELECT u.*, ${chainColumnsSelect("h", "COALESCE(hd.chain_due_since, CASE WHEN u.id = u.chain_id THEN u.chain_due_since END, h.chain_due_since)")}
FROM updated u
JOIN locked_heads h ON h.id = u.chain_id
LEFT JOIN head_due hd ON hd.id = u.chain_id
`,
          {
            params: [
              t.array(),
              t.array<string | null>(),
              t.array<string | null>(),
              t.array<string | null>(),
              t.array<string | null>(),
              t.array<string | null>(),
            ],
            columns: dbStateJobColumns,
          },
        ),
        [
          jobs.map((job) => job.jobId as string),
          jobs.map((job) => job.schedule?.at?.toISOString() ?? null),
          jobs.map((job) => (job.schedule?.afterMs != null ? String(job.schedule.afterMs) : null)),
          jobs.map((job) => job.error ?? null),
          jobs.map((job) => job.reason ?? null),
          jobs.map((job) => job.attemptToken ?? null),
        ],
      );
      const rowById = new Map(rows.map((row) => [row.id, row]));
      return jobs.map((job) => {
        const row = rowById.get(job.jobId);
        return row ? mapDbJobRowToStateJob(row) : undefined;
      });
    },

    setChainPriorities: async ({ txCtx, chains }) => {
      if (chains.length === 0) return [];
      const rows = await execute(
        txCtx,
        prepared(
          "setChainPriorities",
          `
WITH input_data AS (
  SELECT chain_id, priority
  FROM unnest($1::{{job_id_type}}[], $2::smallint[]) AS t(chain_id, priority)
),
updated AS (
  UPDATE {{schema}}.{{table_prefix}}job j
  SET priority = d.priority
  FROM input_data d
  WHERE ${chainMembers("j", "d.chain_id")}
    AND ${FENCE_GUARD}
  RETURNING j.*
)
SELECT
  row_to_json(head_job) AS head_job,
  row_to_json(tail_job) AS tail_job
FROM updated AS head_job
LEFT JOIN LATERAL (
  SELECT * FROM updated u
  WHERE u.chain_id = head_job.id AND u.chain_index > 0
  ORDER BY u.chain_index DESC
  LIMIT 1
) AS tail_job ON TRUE
WHERE head_job.chain_index = 0
`,
          { params: [t.array(), t.array<number>()], columns: rowToJsonJobColumns },
        ),
        [chains.map((chain) => chain.chainId as string), chains.map((chain) => chain.priority)],
      );
      const rowByChainId = new Map(rows.map((row) => [row.head_job.id, row]));
      return chains.map((chain) => {
        const row = rowByChainId.get(chain.chainId);
        return row ? mapDbChainRowToStateChain(row) : undefined;
      });
    },

    deleteChains: async ({ txCtx, chainIds }) => {
      if (chainIds.length === 0) return [];
      const identityKeyRows = await execute(
        txCtx,
        prepared(
          "deleteChainsLockIdentityKeys",
          `
WITH _fence AS (SELECT 1 FROM {{fence_table}} WHERE 1 = 0)
INSERT INTO {{schema}}.{{table_prefix}}identity_key (key)
SELECT DISTINCT chain_identity_key COLLATE "C"
FROM {{schema}}.{{table_prefix}}job
WHERE id = ANY($1::{{job_id_type}}[]) AND chain_index = 0 AND chain_identity_key IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM _fence)
ORDER BY 1
ON CONFLICT (key) DO UPDATE SET key = EXCLUDED.key
RETURNING key
`,
          { params: [t.array()], columns: { key: t.string() } },
        ),
        [chainIds],
      );
      const identityKeys = identityKeyRows.map((identityKeyRow) => identityKeyRow.key);
      const lockQuery = prepared(
        "deleteChainsLock",
        chainsLockedSelect("\n  FOR UPDATE", FENCE_GUARD),
        { params: [t.array()], columns: rowToJsonJobColumns },
      );
      const firstLockedRows = await execute(txCtx, lockQuery, [chainIds]);
      const lockedRows = firstLockedRows.some(hasStaleTail)
        ? await execute(txCtx, lockQuery, [chainIds])
        : firstLockedRows;
      const [row] = await execute(
        txCtx,
        prepared(
          "deleteChains",
          `
WITH _members AS (
  SELECT id FROM {{schema}}.{{table_prefix}}job
  WHERE ((id = ANY($1::{{job_id_type}}[]) AND chain_index = 0)
     OR (chain_id = ANY($1::{{job_id_type}}[]) AND chain_index > 0))
),
_referenced AS MATERIALIZED (
  SELECT DISTINCT jb.blocked_by_chain_id AS id
  FROM {{schema}}.{{table_prefix}}job_blocker jb
  WHERE jb.blocked_by_chain_id = ANY($1::{{job_id_type}}[])
    AND jb.job_id NOT IN (SELECT id FROM _members)
),
_deleted_blockers AS (
  DELETE FROM {{schema}}.{{table_prefix}}job_blocker
  WHERE job_id IN (SELECT id FROM _members)
    AND NOT EXISTS (SELECT 1 FROM _referenced)
    AND ${FENCE_GUARD}
),
_deleted_jobs AS (
  DELETE FROM {{schema}}.{{table_prefix}}job
  WHERE id IN (SELECT id FROM _members)
    AND NOT EXISTS (SELECT 1 FROM _referenced)
    AND ${FENCE_GUARD}
  RETURNING id
),
_deleted_identity_keys AS (
  DELETE FROM {{schema}}.{{table_prefix}}identity_key ik
  WHERE ik.key = ANY($2::text[])
    AND NOT EXISTS (SELECT 1 FROM _referenced)
    AND NOT EXISTS (
      SELECT 1 FROM {{schema}}.{{table_prefix}}job h
      WHERE h.chain_identity_key = ik.key
        AND h.chain_index = 0
        AND h.id <> ALL($1::{{job_id_type}}[])
    )
    AND ${FENCE_GUARD}
)
SELECT
  COALESCE((SELECT json_agg(id ORDER BY id) FROM _referenced), '[]'::json) AS referenced,
  (SELECT count(*) FROM _deleted_jobs)::integer AS deleted
`,
          {
            params: [t.array(), t.array()],
            columns: { referenced: t.json<string[]>(), deleted: t.number() },
          },
        ),
        [chainIds, identityKeys],
      );

      const referenced = new Set(row.referenced);
      const lockedById = new Map(
        lockedRows.map((lockedRow) => [
          lockedRow.head_job.id,
          {
            ...mapDbChainRowToStateChain(lockedRow),
            referenced: referenced.has(lockedRow.head_job.id),
          },
        ]),
      );
      return chainIds.map((chainId) => lockedById.get(chainId));
    },

    startJobAttempts: async ({ txCtx, batchLimits, workerId, workerToken, limit }) => {
      const multiType = Object.keys(batchLimits).length > 1;
      const results = await execute(
        txCtx,
        prepared(
          multiType ? "startJobAttempts" : "startJobAttemptsOfType",
          `
WITH RECURSIVE live_worker AS (
  UPDATE {{schema}}.{{table_prefix}}worker w
  SET lease_until = w.lease_until
  WHERE w.id = $2::{{worker_id_type}}
    AND w.token = $4::uuid
    AND w.lease_until > statement_timestamp()
    AND ${FENCE_GUARD}
  RETURNING w.id
),
claim_args AS MATERIALIZED (
  SELECT $1::text[] AS type_names, $5::int[] AS batch_limits, $3::int AS claim_limit
),
job_types AS (
  SELECT u.type_name, u.batch_limit, a.claim_limit
  FROM claim_args a
  CROSS JOIN LATERAL unnest(a.type_names, a.batch_limits) AS u(type_name, batch_limit)
),
${
  multiType
    ? `pending_levels AS (
  SELECT t.type_name, t.batch_limit, t.claim_limit, (
    SELECT j.priority
    FROM {{schema}}.{{table_prefix}}job j
    WHERE j.type_name = t.type_name
      AND j.status = 'pending'
    ORDER BY j.priority DESC
    LIMIT 1
  ) AS priority
  FROM job_types t
  UNION ALL
  SELECT l.type_name, l.batch_limit, l.claim_limit, (
    SELECT j.priority
    FROM {{schema}}.{{table_prefix}}job j
    WHERE j.type_name = l.type_name
      AND j.status = 'pending'
      AND j.priority < l.priority
    ORDER BY j.priority DESC
    LIMIT 1
  )
  FROM pending_levels l
  WHERE l.priority IS NOT NULL
),
batch_heads AS (
  SELECT h.type_name, h.batch_limit, h.priority, h.scheduled_at, h.position / h.batch_limit AS batch_index
  FROM (
    SELECT l.type_name, l.batch_limit, l.claim_limit, d.priority, d.scheduled_at,
      row_number() OVER (PARTITION BY l.type_name ORDER BY d.priority DESC, d.scheduled_at) - 1 AS position
    FROM pending_levels l
    CROSS JOIN LATERAL (
    ${pendingLevelRead("l.priority", "j.priority, j.scheduled_at", "l.type_name", "", "l.claim_limit * l.batch_limit")}
    ) d
    WHERE l.priority IS NOT NULL
  ) h
  WHERE h.position < h.claim_limit * h.batch_limit
    AND h.position % h.batch_limit = 0
),
type_quotas AS (
  SELECT type_name, batch_limit, count(*) AS batches
  FROM (
    SELECT type_name, batch_limit
    FROM batch_heads
    ORDER BY priority DESC, scheduled_at, type_name
    LIMIT (SELECT claim_limit FROM claim_args)
  ) b
  GROUP BY type_name, batch_limit
),`
    : `type_quotas AS (
  SELECT type_name, batch_limit, claim_limit AS batches
  FROM job_types
),`
}
claimed_jobs AS (
  SELECT j.id, q.type_name
  FROM type_quotas q
  CROSS JOIN LATERAL (
    SELECT l.id
    FROM (
    ${lockedLevelsUnion("")}
    ) l
    LIMIT q.batches * q.batch_limit
  ) j
  WHERE EXISTS (SELECT 1 FROM live_worker)
  LIMIT (SELECT max(claim_limit * batch_limit) FROM job_types)
),${
            multiType
              ? `
claimed_types AS (
  SELECT q.type_name, q.batches, count(c.id) < q.batches * q.batch_limit AS short,
    (count(c.id) + q.batch_limit - 1) / q.batch_limit AS claimed_batches
  FROM type_quotas q
  LEFT JOIN claimed_jobs c ON c.type_name = q.type_name
  GROUP BY q.type_name, q.batch_limit, q.batches
),
leftover_quotas AS (
  SELECT type_name, batch_limit, count(*) AS batches
  FROM (
    SELECT b.type_name, b.batch_limit
    FROM batch_heads b
    LEFT JOIN claimed_types c ON c.type_name = b.type_name
    WHERE NOT COALESCE(c.short, false)
      AND b.batch_index >= COALESCE(c.batches, 0)
    ORDER BY b.priority DESC, b.scheduled_at, b.type_name
    LIMIT (SELECT claim_limit FROM claim_args)
      - (SELECT COALESCE(sum(claimed_batches), 0)::bigint FROM claimed_types)
  ) b
  GROUP BY type_name, batch_limit
),
leftover_jobs AS (
  SELECT j.id
  FROM leftover_quotas q
  CROSS JOIN LATERAL (
    SELECT l.id
    FROM (
    ${lockedLevelsUnion("\n      AND j.id NOT IN (SELECT id FROM claimed_jobs)")}
    ) l
    LIMIT q.batches * q.batch_limit
  ) j
  WHERE EXISTS (SELECT 1 FROM live_worker)
  LIMIT (SELECT max(claim_limit * batch_limit) FROM job_types)
),`
              : ""
          }
updated AS (
  UPDATE {{schema}}.{{table_prefix}}job AS job
  SET status = 'running',
    attempt = job.attempt + 1,
    attempt_at = statement_timestamp(),
    attempt_by = $2::{{worker_id_type}},
    attempt_token = gen_random_uuid(),
    chain_status = CASE WHEN job.chain_index = 0 AND job.chain_status = 'pending'
                     THEN 'running' ELSE job.chain_status END
  FROM (${multiType ? "SELECT id FROM claimed_jobs UNION ALL SELECT id FROM leftover_jobs" : "SELECT id FROM claimed_jobs"}) c
  WHERE job.id = c.id
    AND ${FENCE_GUARD}
  RETURNING job.*
)
SELECT
  u.*,
  ${chainColumnsSelect("h", "h.chain_due_since", "CASE WHEN u.chain_index = 0 THEN u.chain_status ELSE h.chain_status END")},
  EXISTS (
    SELECT 1 FROM {{schema}}.{{table_prefix}}job_blocker jb WHERE jb.job_id = u.id
  ) AS has_blockers
FROM updated u
JOIN {{schema}}.{{table_prefix}}job h ON h.id = u.chain_id
`,
          {
            params: [t.array(), workerIdDataType, t.number(), t.uuid(), t.array<number>()],
            columns: { ...dbStateJobColumns, has_blockers: t.boolean() },
          },
        ),
        [Object.keys(batchLimits), workerId, limit, workerToken, Object.values(batchLimits)],
      );

      return results.map((row) => ({
        ...mapDbJobRowToStateJob(row),
        hasBlockers: row.has_blockers,
      }));
    },
    getStartAttemptDelayMs: async ({ txCtx, typeNames }) => {
      const [result] = await execute(
        txCtx,
        prepared(
          "getStartAttemptDelayMs",
          `
WITH due AS (
  SELECT j.id
  FROM unnest($1::text[]) AS t(type_name)
  CROSS JOIN unnest('{${chainPriorityLevels.join(",")}}'::smallint[]) AS l(priority)
  CROSS JOIN LATERAL (
    SELECT j.id
    FROM {{schema}}.{{table_prefix}}job j
    WHERE j.type_name = t.type_name
      AND j.status = 'pending'
      AND j.priority = l.priority
      AND j.scheduled_at <= statement_timestamp()
    ORDER BY j.scheduled_at ASC
    LIMIT 1
    FOR UPDATE OF j SKIP LOCKED
  ) j
  LIMIT 1
),
upcoming AS (
  SELECT j.scheduled_at
  FROM unnest($1::text[]) AS t(type_name)
  CROSS JOIN unnest('{${chainPriorityLevels.join(",")}}'::smallint[]) AS l(priority)
  CROSS JOIN LATERAL (
    SELECT scheduled_at
    FROM {{schema}}.{{table_prefix}}job
    WHERE type_name = t.type_name
      AND status = 'pending'
      AND priority = l.priority
      AND scheduled_at > statement_timestamp()
    ORDER BY scheduled_at ASC
    LIMIT 1
  ) j
  ORDER BY j.scheduled_at ASC
  LIMIT 1
)
SELECT delay_ms
FROM (
  SELECT COALESCE(
    (SELECT 0 FROM due LIMIT 1),
    (SELECT CEIL(EXTRACT(EPOCH FROM (scheduled_at - statement_timestamp())) * 1000)::double precision FROM upcoming)
  ) AS delay_ms
) d
WHERE delay_ms IS NOT NULL
`,
          { params: [t.array()], columns: { delay_ms: t.number() } },
        ),
        [typeNames],
      );
      return result ? result.delay_ms : null;
    },

    addJobsBlockers: async ({ txCtx, jobBlockers }) => {
      if (jobBlockers.length === 0) return [];

      const blockers = jobBlockers.flatMap(({ jobId, blockedByChainIds, blockerTraceContexts }) =>
        blockedByChainIds.map((blockedByChainId, index) => ({
          jobId,
          blockedByChainId,
          traceContext: blockerTraceContexts?.[index] ?? null,
          index,
        })),
      );

      const [result] = await execute(
        txCtx,
        prepared(
          "addJobsBlockers",
          `
WITH RECURSIVE input_data AS (
  SELECT job_id, blocked_by_chain_id, trace_context, blocker_index AS "index", ord
  FROM unnest($1::{{job_id_type}}[], $2::{{job_id_type}}[], $3::text[], $4::integer[]) WITH ORDINALITY AS t(job_id, blocked_by_chain_id, trace_context, blocker_index, ord)
),
${headsLockedByLevel(
  "locked_heads",
  `SELECT blocked_by_chain_id FROM input_data
  UNION ALL
  SELECT c.chain_id FROM {{schema}}.{{table_prefix}}job c WHERE c.id IN (SELECT job_id FROM input_data)`,
)},
locked_blocker_heads AS MATERIALIZED (
  SELECT * FROM locked_heads WHERE id IN (SELECT blocked_by_chain_id FROM input_data)
),
inserted_blockers AS (
  INSERT INTO {{schema}}.{{table_prefix}}job_blocker (job_id, blocked_by_chain_id, "index", trace_context)
  SELECT d.job_id, d.blocked_by_chain_id, d."index", d.trace_context
  FROM input_data d
  JOIN locked_blocker_heads h ON h.id = d.blocked_by_chain_id
  WHERE ${FENCE_GUARD}
  RETURNING job_id, blocked_by_chain_id
),
incomplete_blocker_counts AS (
  SELECT d.job_id, count(*)::integer AS blockers_remaining
  FROM input_data d
  JOIN locked_blocker_heads h ON h.id = d.blocked_by_chain_id
  WHERE h.chain_status <> 'completed'
  GROUP BY d.job_id
),
update_targets AS (
  SELECT id, max(blockers_remaining) AS blockers_remaining
  FROM (
    SELECT id, NULL::integer AS blockers_remaining FROM locked_blocker_heads
    UNION ALL
    SELECT job_id, blockers_remaining FROM incomplete_blocker_counts
  ) targets
  GROUP BY id
),
updated_jobs AS (
  UPDATE {{schema}}.{{table_prefix}}job j
  SET status = CASE
      WHEN j.status = 'pending' AND t.blockers_remaining IS NOT NULL
        AND j.scheduled_at <= statement_timestamp()
      THEN 'blocked' ELSE j.status END,
    blockers_remaining = CASE
      WHEN t.blockers_remaining IS NOT NULL AND j.status IN ('pending', 'blocked')
      THEN j.blockers_remaining + t.blockers_remaining
      ELSE j.blockers_remaining END,
    blocking = j.blocking OR j.id IN (SELECT id FROM locked_blocker_heads),
    chain_status = CASE
      WHEN j.chain_index = 0 AND j.chain_status = 'pending' AND j.status = 'pending'
        AND t.blockers_remaining IS NOT NULL AND j.scheduled_at <= statement_timestamp()
      THEN 'running' ELSE j.chain_status END
  FROM update_targets t
  WHERE j.id = t.id
    AND (
      j.status IN ('pending', 'blocked')
      OR j.id IN (SELECT id FROM locked_blocker_heads)
    )
    AND ${HEADS_LOCKED}
    AND ${FENCE_GUARD}
  RETURNING j.*
),
final_jobs AS (
  SELECT * FROM updated_jobs
  WHERE id IN (SELECT job_id FROM input_data)
  UNION ALL
  SELECT j.* FROM {{schema}}.{{table_prefix}}job j
  WHERE j.id IN (SELECT job_id FROM input_data)
    AND j.id NOT IN (SELECT id FROM updated_jobs)
),
final_heads AS (
  SELECT * FROM updated_jobs
  WHERE id IN (SELECT chain_id FROM final_jobs)
  UNION ALL
  SELECT h.* FROM {{schema}}.{{table_prefix}}job h
  WHERE h.id IN (SELECT chain_id FROM final_jobs)
    AND h.id NOT IN (SELECT id FROM updated_jobs)
)
SELECT
  (SELECT json_agg(row_to_json(fj)) FROM final_jobs fj) AS jobs,
  (SELECT json_agg(row_to_json(fh)) FROM final_heads fh) AS job_chain_heads,
  (SELECT json_agg(row_to_json(h)) FROM locked_blocker_heads h) AS blocker_heads
`,
          {
            params: [t.array(), t.array(), t.array<string | null>(), t.array<number>()],
            columns: {
              jobs: t["json?"]<DbJob[]>(),
              job_chain_heads: t["json?"]<DbJob[]>(),
              blocker_heads: t["json?"]<DbJob[]>(),
            },
          },
        ),
        [
          blockers.map((blocker) => blocker.jobId),
          blockers.map((blocker) => blocker.blockedByChainId),
          blockers.map((blocker) => blocker.traceContext),
          blockers.map((blocker) => blocker.index),
        ],
      );

      const blockerChainsById = new Map(
        (result.blocker_heads ?? []).map(
          (head) => [head.id, mapDbHeadToStateChainInfo(head)] as const,
        ),
      );
      const jobChainHeadsById = new Map(
        (result.job_chain_heads ?? []).map((head) => [head.id, head] as const),
      );
      const jobsById = new Map(
        (result.jobs ?? []).map((job) => [
          job.id,
          {
            ...mapDbJobToStateJobInfo(job),
            chain: mapDbHeadToStateChainInfo(jobChainHeadsById.get(job.chain_id)!),
          },
        ]),
      );
      return jobBlockers.map((entry) => ({
        ...jobsById.get(entry.jobId)!,
        blockers: entry.blockedByChainIds.map((chainId) => blockerChainsById.get(chainId)),
      }));
    },

    getJobsBlockers: async ({ txCtx, jobIds }) => {
      if (jobIds.length === 0) return [];
      const rows = await execute(
        txCtx,
        prepared(
          "getJobsBlockers",
          `
SELECT
  b.job_id,
  row_to_json(head_job) AS head_job,
  row_to_json(tail_job) AS tail_job
FROM {{schema}}.{{table_prefix}}job_blocker AS b
JOIN {{schema}}.{{table_prefix}}job AS head_job
  ON head_job.id = b.blocked_by_chain_id${tailLateral("head_job")}
WHERE b.job_id = ANY($1::{{job_id_type}}[])
ORDER BY b.job_id, b.index ASC
`,
          {
            params: [t.array()],
            columns: { job_id: idDataType, ...rowToJsonJobColumns },
            readOnly: true,
          },
        ),
        [jobIds as string[]],
      );

      const rowsByJobId = Map.groupBy(rows, (row) => row.job_id);
      return jobIds.map((jobId) => (rowsByJobId.get(jobId) ?? []).map(mapDbChainRowToStateChain));
    },

    blockJobs: async ({ txCtx, jobs }) => {
      if (jobs.length === 0) return [];
      const rows = await execute(
        txCtx,
        prepared(
          "blockJobs",
          `
WITH RECURSIVE input_data AS (
  SELECT job_id, attempt_token, worker_id
  FROM unnest($1::{{job_id_type}}[], $2::uuid[], $3::{{worker_id_type}}[])
    AS t(job_id, attempt_token, worker_id)
),
${lockedHeadsOf("SELECT job_id FROM input_data")},
owned AS MATERIALIZED (
  SELECT j.*
  FROM {{schema}}.{{table_prefix}}job j
  JOIN input_data d ON d.job_id = j.id
  WHERE j.status = 'running'
    AND j.attempt_token = d.attempt_token
    AND j.attempt_by = d.worker_id
    AND ${HEADS_LOCKED}
  ORDER BY j.id
  FOR UPDATE OF j
),
blocked AS (
  UPDATE {{schema}}.{{table_prefix}}job j
  SET status = 'blocked',
    attempt = j.attempt - 1,
    attempt_at = NULL,
    attempt_by = NULL,
    attempt_token = NULL
  FROM owned o
  WHERE j.id = o.id
    AND o.blockers_remaining > 0
    AND ${FENCE_GUARD}
  RETURNING j.*
),
result AS (
  SELECT ${jobColumnsSelect("b")} FROM blocked b
  UNION ALL
  SELECT ${jobColumnsSelect("o")} FROM owned o WHERE o.id NOT IN (SELECT id FROM blocked)
)
SELECT r.*, ${chainColumnsSelect("h")}
FROM result r
JOIN locked_heads h ON h.id = r.chain_id
`,
          {
            params: [t.array(), t.array(), t.array()],
            columns: dbStateJobColumns,
          },
        ),
        [
          jobs.map((job) => job.jobId as string),
          jobs.map((job) => job.attemptToken),
          jobs.map((job) => job.workerId as string),
        ],
      );
      const rowById = new Map(rows.map((row) => [row.id, row]));
      return jobs.map((job) => {
        const row = rowById.get(job.jobId);
        return row ? mapDbJobRowToStateJob(row) : undefined;
      });
    },

    unblockJobs: async ({ txCtx, blockedByChainIds }) => {
      if (blockedByChainIds.length === 0) return [];
      const [result] = await execute(
        txCtx,
        prepared(
          "unblockJobs",
          `
WITH RECURSIVE dependent_blocker_counts AS MATERIALIZED (
  SELECT jb.job_id, count(*)::integer AS blocker_count
  FROM {{schema}}.{{table_prefix}}job_blocker jb
  WHERE jb.blocked_by_chain_id = ANY($1::{{job_id_type}}[])
  GROUP BY jb.job_id
),
${headsLockedByLevel(
  "locked_dependent_heads",
  `SELECT d.chain_id
  FROM dependent_blocker_counts c
  CROSS JOIN LATERAL (
    SELECT d.chain_id FROM {{schema}}.{{table_prefix}}job d
    WHERE d.id = c.job_id AND d.status <> 'completed'
    OFFSET 0
  ) d`,
)},
locked_dependents AS MATERIALIZED (
  SELECT l.id, l.status, c.blocker_count
  FROM (SELECT * FROM dependent_blocker_counts ORDER BY job_id) c
  CROSS JOIN LATERAL (
    SELECT j.id, j.status FROM {{schema}}.{{table_prefix}}job j
    WHERE j.id = c.job_id
      AND j.status <> 'completed'
      AND ${headsLocked("locked_dependent_heads")}
    FOR UPDATE
  ) l
),
updated AS (
  UPDATE {{schema}}.{{table_prefix}}job j
  SET blockers_remaining = j.blockers_remaining - l.blocker_count,
    status = CASE
      WHEN j.status = 'blocked' AND j.blockers_remaining - l.blocker_count <= 0
      THEN 'pending' ELSE j.status END,
    scheduled_at = CASE
      WHEN j.status = 'blocked' AND j.blockers_remaining - l.blocker_count <= 0
      THEN GREATEST(j.scheduled_at, statement_timestamp()) ELSE j.scheduled_at END
  FROM locked_dependents l
  WHERE j.id = l.id
    AND ${FENCE_GUARD}
  RETURNING j.*
),
blocker_rows AS (
  SELECT jb.job_id, jb.blocked_by_chain_id, jb."index", jb.trace_context
  FROM {{schema}}.{{table_prefix}}job_blocker jb
  JOIN {{schema}}.{{table_prefix}}job d ON d.id = jb.job_id
  WHERE jb.blocked_by_chain_id = ANY($1::{{job_id_type}}[])
    AND (d.status = 'completed' OR d.chain_id IN (SELECT id FROM locked_dependent_heads))
  ORDER BY jb.job_id, jb."index"
)
SELECT COALESCE((
  SELECT json_agg(json_build_object(
    'job_id', b.job_id,
    'blocked_by_chain_id', b.blocked_by_chain_id,
    'index', b."index",
    'trace_context', b.trace_context,
    'unblocked', COALESCE((
      SELECT l.status = 'blocked' AND u.status = 'pending'
      FROM updated u JOIN locked_dependents l ON l.id = u.id
      WHERE u.id = b.job_id
    ), false),
    'job', COALESCE(
      (SELECT row_to_json(u) FROM updated u WHERE u.id = b.job_id),
      (SELECT row_to_json(j) FROM {{schema}}.{{table_prefix}}job j WHERE j.id = b.job_id)
    ),
    'head', COALESCE(
      (SELECT row_to_json(u) FROM updated u WHERE u.id = b.job_id AND u.chain_index = 0),
      (
        SELECT row_to_json(h)
        FROM {{schema}}.{{table_prefix}}job h
        JOIN {{schema}}.{{table_prefix}}job d ON h.id = d.chain_id
        WHERE d.id = b.job_id
      )
    )
  ) ORDER BY b.job_id, b."index")
  FROM blocker_rows b
), '[]'::json) AS blockers;
`,
          {
            params: [t.array()],
            columns: {
              blockers: t.json<(DbBlocker & { unblocked: boolean; job: DbJob; head: DbJob })[]>(),
            },
          },
        ),
        [blockedByChainIds as string[]],
      );
      return result.blockers.map((blocker): StateDependentJob => ({
        ...mapDbBlockerToStateBlockedJob(blocker),
        job: {
          ...mapDbJobToStateJobInfo(blocker.job),
          chain: mapDbHeadToStateChainInfo(blocker.head),
        },
        unblocked: blocker.unblocked,
      }));
    },

    startWorker: async ({ txCtx, workerId, typeNames, concurrency, leaseMs }) => {
      const [worker] = await execute(
        txCtx,
        prepared(
          "startWorker",
          `
INSERT INTO {{schema}}.{{table_prefix}}worker (id, type_names, concurrency, started_at, lease_until, token)
SELECT $1::{{worker_id_type}}, $2::text[], $3, statement_timestamp(), statement_timestamp() + ($4::double precision * interval '1 millisecond'), gen_random_uuid()
WHERE ${FENCE_GUARD}
RETURNING *, lease_until <= statement_timestamp() AS expired
`,
          {
            params: [workerIdDataType, t.array(), t.number(), t.number()],
            columns: dbWorkerColumns,
          },
        ),
        [workerId, typeNames, concurrency, leaseMs],
      );
      return mapDbWorkerToStateWorkerInfo(worker);
    },

    extendWorkerLease: async ({ txCtx, workerId, workerToken, leaseMs }) => {
      const [worker] = await execute(
        txCtx,
        prepared(
          "extendWorkerLease",
          `
UPDATE {{schema}}.{{table_prefix}}worker
SET lease_until = statement_timestamp() + ($2::double precision * interval '1 millisecond')
WHERE id = $1::{{worker_id_type}}
  AND token = $3::uuid
  AND lease_until > statement_timestamp()
  AND ${FENCE_GUARD}
RETURNING *, lease_until <= statement_timestamp() AS expired
`,
          { params: [workerIdDataType, t.number(), t.uuid()], columns: dbWorkerColumns },
        ),
        [workerId, leaseMs, workerToken],
      );
      return worker ? mapDbWorkerToStateWorkerInfo(worker) : undefined;
    },

    stopWorker: async ({ txCtx, workerId, workerToken }) => {
      const [worker] = await execute(
        txCtx,
        prepared(
          "stopWorker",
          `
DELETE FROM {{schema}}.{{table_prefix}}worker
WHERE id = $1::{{worker_id_type}}
  AND token = $2::uuid
  AND ${FENCE_GUARD}
RETURNING *, lease_until <= statement_timestamp() AS expired
`,
          { params: [workerIdDataType, t.uuid()], columns: dbWorkerColumns },
        ),
        [workerId, workerToken],
      );
      return worker ? mapDbWorkerToStateWorkerInfo(worker) : undefined;
    },

    getChainTypeNames: async ({ txCtx }) => {
      const rows = await execute(
        txCtx,
        prepared(
          "getChainTypeNames",
          /* sql */ `
WITH RECURSIVE types AS (
  (SELECT type_name FROM {{schema}}.{{table_prefix}}job WHERE chain_index = 0 ORDER BY type_name LIMIT 1)
  UNION ALL
  SELECT (SELECT type_name FROM {{schema}}.{{table_prefix}}job WHERE chain_index = 0 AND type_name > types.type_name ORDER BY type_name LIMIT 1)
  FROM types WHERE types.type_name IS NOT NULL
)
SELECT type_name FROM types WHERE type_name IS NOT NULL
`,
          { params: [], columns: { type_name: t.string() }, readOnly: true },
        ),
        [],
      );
      return rows.map((row) => row.type_name);
    },

    getJobTypeNames: async ({ txCtx }) => {
      const rows = await execute(
        txCtx,
        prepared(
          "getJobTypeNames",
          /* sql */ `
WITH RECURSIVE types AS (
  (SELECT type_name FROM {{schema}}.{{table_prefix}}job ORDER BY type_name LIMIT 1)
  UNION ALL
  SELECT (SELECT type_name FROM {{schema}}.{{table_prefix}}job WHERE type_name > types.type_name ORDER BY type_name LIMIT 1)
  FROM types WHERE types.type_name IS NOT NULL
)
SELECT type_name FROM types WHERE type_name IS NOT NULL
`,
          { params: [], columns: { type_name: t.string() }, readOnly: true },
        ),
        [],
      );
      return rows.map((row) => row.type_name);
    },

    countChains: async ({ txCtx, filters }) => {
      if (filters.length === 0) return [];

      const params: unknown[] = [];
      const paramTypes: DataType[] = [];
      const counts = filters.map(
        (filter, index) =>
          `(SELECT count(*) FROM (SELECT 1 FROM ${schema}.${tablePrefix}job head_job WHERE ${chainFilterConditions(filter, params, paramTypes).join(" AND ")} LIMIT ${countCap + 1}) sub) AS c${index}`,
      );
      const [row] = await execute(
        txCtx,
        dynamic(`SELECT ${counts.join(", ")}`, {
          params: paramTypes,
          columns: Object.fromEntries(filters.map((_, index) => [`c${index}`, t.number()])),
        }),
        params,
      );
      return filters.map((_, index) => capCount(row[`c${index}`], countCap));
    },

    countJobs: async ({ txCtx, filters }) => {
      if (filters.length === 0) return [];

      const params: unknown[] = [];
      const paramTypes: DataType[] = [];
      const counts = filters.map((filter, index) => {
        const conditions = jobFilterConditions(filter, params, paramTypes).join(" AND ");
        const matching =
          filter.status === "pending" && filter.orderBy === "scheduledAt"
            ? chainPriorityLevels
                .map(
                  (level) =>
                    `(SELECT 1 FROM ${schema}.${tablePrefix}job j WHERE ${conditions} AND j.priority = ${level} LIMIT ${countCap + 1})`,
                )
                .join(" UNION ALL ")
            : `SELECT 1 FROM ${schema}.${tablePrefix}job j WHERE ${conditions}`;
        return `(SELECT count(*) FROM (${matching} LIMIT ${countCap + 1}) sub) AS c${index}`;
      });
      const [row] = await execute(
        txCtx,
        dynamic(`SELECT ${counts.join(", ")}`, {
          params: paramTypes,
          columns: Object.fromEntries(filters.map((_, index) => [`c${index}`, t.number()])),
        }),
        params,
      );
      return filters.map((_, index) => capCount(row[`c${index}`], countCap));
    },

    countWorkers: async ({ txCtx, filters }) => {
      if (filters.length === 0) return [];

      const params: unknown[] = [];
      const paramTypes: DataType[] = [];
      const counts = filters.map((filter, index) => {
        const conditions = ["TRUE"];
        if (filter.typeName !== undefined) {
          params.push(filter.typeName);
          paramTypes.push(t.string());
          conditions.push(`$${params.length}::text = ANY(w.type_names)`);
        }
        if (filter.expired !== undefined) {
          conditions.push(
            !filter.expired
              ? "w.lease_until > statement_timestamp()"
              : "w.lease_until <= statement_timestamp()",
          );
        }
        return `(SELECT count(*) FROM (SELECT 1 FROM ${schema}.${tablePrefix}worker w WHERE ${conditions.join(" AND ")} LIMIT ${countCap + 1}) sub) AS c${index}`;
      });
      const [row] = await execute(
        txCtx,
        dynamic(`SELECT ${counts.join(", ")}`, {
          params: paramTypes,
          columns: Object.fromEntries(filters.map((_, index) => [`c${index}`, t.number()])),
        }),
        params,
      );
      return filters.map((_, index) => capCount(row[`c${index}`], countCap));
    },

    countWorkerJobs: async ({ txCtx, filters }) => {
      if (filters.length === 0) return [];

      const params: unknown[] = [];
      const paramTypes: DataType[] = [];
      const counts = filters.map((filter, index) => {
        params.push(filter.workerId);
        paramTypes.push(workerIdDataType);
        return `(SELECT count(*) FROM (SELECT 1 FROM ${schema}.${tablePrefix}job j WHERE j.status = 'running' AND j.attempt_by = $${params.length}::{{worker_id_type}} LIMIT ${countCap + 1}) sub) AS c${index}`;
      });
      const [row] = await execute(
        txCtx,
        dynamic(`SELECT ${counts.join(", ")}`, {
          params: paramTypes,
          columns: Object.fromEntries(filters.map((_, index) => [`c${index}`, t.number()])),
        }),
        params,
      );
      return filters.map((_, index) => capCount(row[`c${index}`], countCap));
    },

    listChains: async ({ txCtx, orderDirection, page, ...filter }) => {
      const cursor = page.cursor ? decodeTimestampWithIdCursor(page.cursor, filter.orderBy) : null;
      const orderColumn = chainOrderColumns[filter.orderBy];
      const cmp = orderDirection === "desc" ? "<" : ">";
      const dir = orderDirection === "desc" ? "DESC" : "ASC";
      const params: unknown[] = [];
      const paramTypes: DataType[] = [];
      const conditions = chainFilterConditions(filter, params, paramTypes);
      const cursorConditions: string[] = [];
      if (cursor) {
        params.push(cursor.value, cursor.id);
        paramTypes.push(t["date?"](), idDataType);
        const p = params.length - 1;
        cursorConditions.push(
          `(head_job.${orderColumn} ${cmp} $${p}::timestamptz OR (head_job.${orderColumn} = $${p}::timestamptz AND head_job.id ${cmp} $${p + 1}::${jobIdType}))`,
        );
      }
      params.push(page.limit + 1);
      paramTypes.push(t.number());

      const order = `ORDER BY head_job.${orderColumn} ${dir}, head_job.id ${dir}`;
      const limit = `LIMIT $${params.length}`;
      const rows = await execute(
        txCtx,
        dynamic(
          filter.blocking === false
            ? `SELECT row_to_json(head_job) AS head_job, row_to_json(tail_job) AS tail_job FROM ${schema}.${tablePrefix}job head_job${tailLateralInline} WHERE ${[...conditions, ...cursorConditions].join(" AND ")} ${order} ${limit}`
            : `SELECT row_to_json(head_job) AS head_job, row_to_json(tail_job) AS tail_job FROM (SELECT * FROM ${schema}.${tablePrefix}job head_job WHERE ${[...conditions, ...cursorConditions].join(" AND ")} ${order} ${limit}) head_job${tailLateralInline} ${order}`,
          { params: paramTypes, columns: rowToJsonJobColumns },
        ),
        params,
      );
      const hasMore = rows.length > page.limit;
      const pageRows = hasMore ? rows.slice(0, page.limit) : rows;
      const lastItem = pageRows.at(-1);
      return {
        items: pageRows.map(mapDbChainRowToStateChain),
        nextCursor:
          hasMore && lastItem
            ? encodeCursor({
                type: "timestampWithId",
                sortKey: filter.orderBy,
                value: lastItem.head_job[orderColumn]!,
                id: lastItem.head_job.id,
              })
            : null,
      };
    },

    listJobs: async ({ txCtx, orderDirection, page, ...filter }) => {
      const sqlColumn = jobOrderColumns[filter.orderBy];
      const cursor = page.cursor ? decodeTimestampWithIdCursor(page.cursor, filter.orderBy) : null;
      const cmp = orderDirection === "desc" ? "<" : ">";
      const dir = orderDirection === "desc" ? "DESC" : "ASC";
      const params: unknown[] = [];
      const paramTypes: DataType[] = [];
      const conditions = jobFilterConditions(filter, params, paramTypes);
      if (cursor) {
        const p = params.length + 1;
        conditions.push(
          `(j.${sqlColumn} ${cmp} $${p}::timestamptz OR (j.${sqlColumn} = $${p}::timestamptz AND j.id ${cmp} $${p + 1}::${jobIdType}))`,
        );
        params.push(cursor.value, cursor.id);
        paramTypes.push(t["date?"](), idDataType);
      }
      params.push(page.limit + 1);
      paramTypes.push(t.number());

      const order = `ORDER BY j.${sqlColumn} ${dir}, j.id ${dir}`;
      const pageQuery =
        filter.status === "pending" && filter.orderBy === "scheduledAt"
          ? `SELECT * FROM (${chainPriorityLevels
              .map(
                (level) =>
                  `(SELECT * FROM ${schema}.${tablePrefix}job j WHERE ${conditions.join(" AND ")} AND j.priority = ${level} ${order} LIMIT $${params.length})`,
              )
              .join(" UNION ALL ")}) j ${order} LIMIT $${params.length}`
          : `SELECT * FROM ${schema}.${tablePrefix}job j WHERE ${conditions.join(" AND ")} ${order} LIMIT $${params.length}`;
      const rows = await execute(
        txCtx,
        dynamic(
          `SELECT row_to_json(j) AS job, ${chainColumnsSelect("h")} FROM (${pageQuery}) j JOIN ${schema}.${tablePrefix}job h ON h.id = j.chain_id ${order}`,
          { params: paramTypes, columns: dbJsonStateJobColumns },
        ),
        params,
      );
      const hasMore = rows.length > page.limit;
      const pageRows = hasMore ? rows.slice(0, page.limit) : rows;
      const lastRow = pageRows.at(-1);
      return {
        items: pageRows.map(mapDbJsonJobRowToStateJob),
        nextCursor:
          hasMore && lastRow
            ? encodeCursor({
                type: "timestampWithId",
                sortKey: filter.orderBy,
                value: lastRow.job[sqlColumn]!,
                id: lastRow.job.id,
              })
            : null,
      };
    },

    listChainJobs: async ({ txCtx, chainId, orderDirection, page }) => {
      const cursor = page.cursor ? decodeIdCursor(page.cursor) : null;
      const cmp = orderDirection === "asc" ? ">" : "<";
      const dir = orderDirection === "asc" ? "ASC" : "DESC";

      const rows = await execute(
        txCtx,
        cursor
          ? dynamic(
              `WITH start_row AS (
          SELECT c.chain_index AS sc
          FROM ${schema}.${tablePrefix}job c
          WHERE c.id = $2::${jobIdType} AND c.chain_id = $1::${jobIdType}
        )
        SELECT j.*, ${chainColumnsSelect("h")}
        FROM ${schema}.${tablePrefix}job j, start_row s, ${schema}.${tablePrefix}job h
        WHERE ${chainMembers("j", `$1::${jobIdType}`)}
          AND h.id = $1::${jobIdType}
          AND j.chain_index ${cmp} s.sc
        ORDER BY j.chain_index ${dir}, j.id ${dir}
        LIMIT $3::integer`,
              { params: [idDataType, idDataType, t.number()], columns: dbStateJobColumns },
            )
          : dynamic(
              `SELECT j.*, ${chainColumnsSelect("h")}
        FROM ${schema}.${tablePrefix}job j, ${schema}.${tablePrefix}job h
        WHERE ${chainMembers("j", `$1::${jobIdType}`)}
          AND h.id = $1::${jobIdType}
        ORDER BY j.chain_index ${dir}, j.id ${dir}
        LIMIT $2::integer`,
              { params: [idDataType, t.number()], columns: dbStateJobColumns },
            ),
        cursor ? [chainId, cursor.id, page.limit + 1] : [chainId, page.limit + 1],
      );
      const hasMore = rows.length > page.limit;
      const pageRows = hasMore ? rows.slice(0, page.limit) : rows;
      const lastRow = pageRows.at(-1);
      const chainInfo = pageRows[0] ? mapDbChainColumns(chainId, pageRows[0]) : undefined;
      return {
        items: chainInfo
          ? pageRows.map((row) => ({ ...mapDbJobToStateJobInfo(row), chain: chainInfo }))
          : [],
        nextCursor: hasMore && lastRow ? encodeCursor({ type: "id", id: lastRow.id }) : null,
      };
    },

    listBlockedJobs: async ({ txCtx, chainId, orderDirection, page }) => {
      const cursor = page.cursor ? decodeTimestampWithIdCursor(page.cursor, "createdAt") : null;
      const cmp = orderDirection === "desc" ? "<" : ">";
      const dir = orderDirection === "desc" ? "DESC" : "ASC";
      const conditions = [
        `j.id IN (SELECT jb.job_id FROM ${schema}.${tablePrefix}job_blocker jb WHERE jb.blocked_by_chain_id = $1::${jobIdType})`,
      ];
      const params: unknown[] = [chainId];
      const paramTypes: DataType[] = [idDataType];
      if (cursor) {
        conditions.push(
          `(j.created_at ${cmp} $2::timestamptz OR (j.created_at = $2::timestamptz AND j.id ${cmp} $3::${jobIdType}))`,
        );
        params.push(cursor.value, cursor.id);
        paramTypes.push(t["date?"](), idDataType);
      }
      params.push(page.limit + 1);
      paramTypes.push(t.number());

      const order = `ORDER BY j.created_at ${dir}, j.id ${dir}`;
      const rows = await execute(
        txCtx,
        dynamic(
          `SELECT row_to_json(j) AS job, ${chainColumnsSelect("h")} FROM (SELECT * FROM ${schema}.${tablePrefix}job j WHERE ${conditions.join(" AND ")} ${order} LIMIT $${params.length}) j JOIN ${schema}.${tablePrefix}job h ON h.id = j.chain_id ${order}`,
          { params: paramTypes, columns: dbJsonStateJobColumns },
        ),
        params,
      );
      const hasMore = rows.length > page.limit;
      const pageRows = hasMore ? rows.slice(0, page.limit) : rows;
      const lastRow = pageRows.at(-1);
      return {
        items: pageRows.map(mapDbJsonJobRowToStateJob),
        nextCursor:
          hasMore && lastRow
            ? encodeCursor({
                type: "timestampWithId",
                sortKey: "createdAt",
                value: lastRow.job.created_at,
                id: lastRow.job.id,
              })
            : null,
      };
    },

    listWorkers: async ({ txCtx, typeName, expired, orderDirection, page }) => {
      const cursor = page.cursor ? decodeTimestampWithIdCursor(page.cursor, "startedAt") : null;
      const cmp = orderDirection === "desc" ? "<" : ">";
      const dir = orderDirection === "desc" ? "DESC" : "ASC";
      const conditions = ["($1::text IS NULL OR $1::text = ANY(w.type_names))"];
      if (expired !== undefined) {
        conditions.push(
          !expired
            ? "w.lease_until > statement_timestamp()"
            : "w.lease_until <= statement_timestamp()",
        );
      }
      const params: unknown[] = [typeName ?? null];
      const paramTypes: DataType[] = [t["string?"]()];
      if (cursor) {
        conditions.push(
          `(w.started_at ${cmp} $2::timestamptz OR (w.started_at = $2::timestamptz AND w.id ${cmp} $3::{{worker_id_type}}))`,
        );
        params.push(cursor.value, cursor.id);
        paramTypes.push(t["date?"](), workerIdDataType);
      }
      params.push(page.limit + 1);
      paramTypes.push(t.number());

      const rows = await execute(
        txCtx,
        dynamic(
          `SELECT row_to_json(w) AS worker, w.lease_until <= statement_timestamp() AS expired FROM ${schema}.${tablePrefix}worker w WHERE ${conditions.join(" AND ")} ORDER BY w.started_at ${dir}, w.id ${dir} LIMIT $${params.length}`,
          {
            params: paramTypes,
            columns: { worker: t.json<Omit<DbWorker, "expired">>(), expired: t.boolean() },
          },
        ),
        params,
      );
      const hasMore = rows.length > page.limit;
      const pageRows = hasMore ? rows.slice(0, page.limit) : rows;
      const lastRow = pageRows.at(-1);
      return {
        items: pageRows.map(({ worker, expired }) =>
          mapDbWorkerToStateWorkerInfo({ ...worker, expired }),
        ),
        nextCursor:
          hasMore && lastRow
            ? encodeCursor({
                type: "timestampWithId",
                sortKey: "startedAt",
                value: lastRow.worker.started_at,
                id: lastRow.worker.id,
              })
            : null,
      };
    },

    listWorkerJobs: async ({ txCtx, workerId, orderDirection, page }) => {
      const cursor = page.cursor ? decodeTimestampWithIdCursor(page.cursor, "attemptAt") : null;
      const cmp = orderDirection === "desc" ? "<" : ">";
      const dir = orderDirection === "desc" ? "DESC" : "ASC";
      const conditions = ["j.status = 'running'", "j.attempt_by = $1::{{worker_id_type}}"];
      const params: unknown[] = [workerId];
      const paramTypes: DataType[] = [workerIdDataType];
      if (cursor) {
        conditions.push(
          `(j.attempt_at ${cmp} $2::timestamptz OR (j.attempt_at = $2::timestamptz AND j.id ${cmp} $3::${jobIdType}))`,
        );
        params.push(cursor.value, cursor.id);
        paramTypes.push(t["date?"](), idDataType);
      }
      params.push(page.limit + 1);
      paramTypes.push(t.number());

      const order = `ORDER BY j.attempt_at ${dir}, j.id ${dir}`;
      const rows = await execute(
        txCtx,
        dynamic(
          `SELECT row_to_json(j) AS job, ${chainColumnsSelect("h")} FROM (SELECT * FROM ${schema}.${tablePrefix}job j WHERE ${conditions.join(" AND ")} ${order} LIMIT $${params.length}) j JOIN ${schema}.${tablePrefix}job h ON h.id = j.chain_id ${order}`,
          { params: paramTypes, columns: dbJsonStateJobColumns },
        ),
        params,
      );
      const hasMore = rows.length > page.limit;
      const pageRows = hasMore ? rows.slice(0, page.limit) : rows;
      const lastRow = pageRows.at(-1);
      return {
        items: pageRows.map(mapDbJsonJobRowToStateJob),
        nextCursor:
          hasMore && lastRow
            ? encodeCursor({
                type: "timestampWithId",
                sortKey: "attemptAt",
                value: lastRow.job.attempt_at!,
                id: lastRow.job.id,
              })
            : null,
      };
    },

    migrateToLatest: async () => migrateSchemaToLatest(stateProvider, applyTemplate),

    close,
    [Symbol.asyncDispose]: close,
  };
};

/**
 * PostgreSQL state adapter type. Includes `migrateToLatest` for schema migrations.
 */
export type PgStateAdapter<
  TTxContext extends BaseTxContext,
  TJobId extends string = UUID,
  TWorkerId extends string = UUID,
> = StateAdapter<TTxContext, TJobId, TWorkerId, "async"> & {
  /**
   * Create or upgrade the schema.
   */
  migrateToLatest: () => Promise<MigrationResult>;
};

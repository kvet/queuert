import { randomUUID } from "node:crypto";
import { setTimeout as sleep } from "node:timers/promises";

import { createPgStateAdapter } from "@queuert/postgres";
import { createPgStateAdapter as createLegacyPgStateAdapter } from "@queuert/postgres-schema-v2";
import { loadStateDump } from "@queuert/postgres-schema-v2/conformance-internal";
import { PostgreSqlContainer } from "@testcontainers/postgresql";
import {
  type PgPoolContext,
  createPgPoolStateProvider,
} from "example-postgresql-state-pg/provider";
import { Pool } from "pg";

import {
  assertLegacyCore,
  createLog,
  createMeasured,
  createPlans,
  datasetCells,
  millis,
  scaleLabel,
  seconds,
  seedsFor,
  tableSpecs,
  writeMigrationResults,
} from "./results.ts";
import {
  type PgPoolContext as LegacyPgPoolContext,
  createPgPoolStateProvider as createLegacyPgPoolStateProvider,
} from "./schema-v2/provider.pg.ts";
import { type Seed, parseScales } from "./seed.ts";
import { type Check, verifyFence, verifySeedReadback } from "./verify.ts";
import { type Writers, longestStall, startWriters, writeStats } from "./writers.ts";

assertLegacyCore("@queuert/postgres-schema-v2");

const scales = parseScales();
const log = createLog("PostgreSQL", "PostgreSQL 18, pg");
const plans = createPlans("PostgreSQL", "pnpm start:postgres");
const { report } = log;
const { measured, set } = createMeasured();

console.log("\nStarting PostgreSQL container...");
const container = await new PostgreSqlContainer("postgres:18")
  .withExposedPorts(5432)
  .withResourcesQuota({ memory: 4, cpu: 4 })
  .start();
const admin = new Pool({ connectionString: container.getConnectionUri(), max: 1 });

const openDatabase = async (name: string, template?: string) => {
  await admin.query(
    template === undefined
      ? `CREATE DATABASE ${name}`
      : `CREATE DATABASE ${name} TEMPLATE ${template} STRATEGY FILE_COPY`,
  );
  const uri = new URL(container.getConnectionUri());
  uri.pathname = `/${name}`;
  return (max: number) => new Pool({ connectionString: uri.toString(), max });
};

const dropDatabase = async (name: string) => {
  await admin.query(`DROP DATABASE ${name} WITH (FORCE)`);
};

const describeSchema = async (pool: Pool): Promise<string[]> => {
  const { rows } = await pool.query<{ line: string }>(`
    SELECT 'column ' || table_name || '.' || column_name || ' ' || data_type || ' ' || is_nullable || ' ' || coalesce(column_default, '') AS line
    FROM information_schema.columns WHERE table_schema = 'public'
    UNION ALL
    SELECT 'index ' || indexdef FROM pg_indexes WHERE schemaname = 'public'
    UNION ALL
    SELECT 'constraint ' || c.relname || '.' || con.conname || ' ' || pg_get_constraintdef(con.oid)
    FROM pg_constraint con JOIN pg_class c ON c.oid = con.conrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace WHERE n.nspname = 'public'
    UNION ALL
    SELECT 'options ' || c.relname || ' ' || coalesce(array_to_string(c.reloptions, ','), '')
    FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public' AND c.relkind = 'r'
    UNION ALL
    SELECT 'trigger ' || tgname FROM pg_trigger WHERE NOT tgisinternal
    UNION ALL
    SELECT 'function ' || proname FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public'
    ORDER BY 1
  `);
  return rows.map(({ line }) => line).filter((line) => !/queuert_migration(_lock)?\b/.test(line));
};

const freshPool = (await openDatabase("fresh"))(2);
await createPgStateAdapter({
  stateProvider: createPgPoolStateProvider({ pool: freshPool }),
}).migrateToLatest();
const freshSchema = await describeSchema(freshPool);
await freshPool.end();

type Transaction = {
  start: number;
  end: number;
  statements: { sql: string; start: number; end: number }[];
};

/** Wraps the current provider so each transaction 003 runs is timed with its statements. */
const createRecordingProvider = (pool: Pool) => {
  const base = createPgPoolStateProvider({ pool });
  const transactions: Transaction[] = [];
  const open = new WeakMap<PgPoolContext, Transaction>();
  const stateProvider: typeof base = {
    ...base,
    withTransaction: async (fn) => {
      const transaction: Transaction = { start: performance.now(), end: 0, statements: [] };
      try {
        return await base.withTransaction(async (txCtx) => {
          open.set(txCtx, transaction);
          return fn(txCtx);
        });
      } finally {
        transaction.end = performance.now();
        transactions.push(transaction);
      }
    },
    executeSql: async (args) => {
      if (plans.wants(args.sql)) {
        const rows = (await base.executeSql({
          ...args,
          id: undefined,
          sql: `EXPLAIN (COSTS OFF) ${args.sql}`,
          columnTypes: {},
        })) as { "QUERY PLAN": string }[];
        plans.add(args.sql, rows.map((row) => row["QUERY PLAN"]).join("\n"));
      }
      const start = performance.now();
      try {
        return await base.executeSql(args);
      } finally {
        const transaction = args.txCtx === undefined ? undefined : open.get(args.txCtx);
        const statement = { sql: args.sql, start, end: performance.now() };
        if (transaction === undefined) {
          transactions.push({ start, end: statement.end, statements: [statement] });
        } else {
          transaction.statements.push(statement);
        }
      }
    },
  };
  return { stateProvider, transactions };
};

const phasesOf = (transactions: Transaction[]) => {
  const transactionWith = (pattern: RegExp) =>
    transactions.findLast(({ statements }) => statements.some(({ sql }) => pattern.test(sql)))!;
  const indexBuild = transactionWith(
    /CREATE INDEX CONCURRENTLY IF NOT EXISTS \S*job_pending_v3_idx/,
  );
  const dueIndex = transactionWith(/CREATE INDEX CONCURRENTLY IF NOT EXISTS \S*chain_due_idx/);
  const statusIndexes = transactions.filter(({ statements }) =>
    statements.some(({ sql }) =>
      /CREATE INDEX CONCURRENTLY IF NOT EXISTS \S*chain_(pending|blocked)_idx/.test(sql),
    ),
  );
  const backfill = transactions.filter(({ statements }) =>
    statements.some(({ sql }) => /SET chain_tail_id/.test(sql)),
  );
  const validate = transactionWith(/VALIDATE CONSTRAINT/);
  const fence = transactionWith(/schema_fence_v3/);
  const indexDrop = transactionWith(/DROP INDEX CONCURRENTLY IF EXISTS/);
  const rename = transactionWith(/RENAME TO/);
  return {
    indexStart: indexBuild.start,
    indexEnd: indexBuild.end,
    fenceMs: fence.end - fence.start,
    fenceAt: fence.end,
    indexDropMs: indexDrop.end - indexDrop.start,
    renameMs: rename.end - rename.start,
    dueIndexMs: dueIndex.end - dueIndex.start,
    statusIndexMs: statusIndexes.reduce((sum, { start, end }) => sum + end - start, 0),
    backfillMs: backfill.length === 0 ? 0 : backfill.at(-1)!.end - backfill[0].start,
    validateMs: validate.end - validate.start,
  };
};

const sqlChecks = async (
  pool: Pool,
  expected: { jobs: number; blockers: number; workers: number },
): Promise<Check[]> => {
  const [invariants] = (
    await pool.query<Record<string, string>>(`
      SELECT
        (SELECT count(*) FROM queuert_job WHERE priority <> 0) AS "job priority is not 0",
        abs((SELECT count(*) FROM queuert_job) - ${expected.jobs}) AS "job count differs",
        abs((SELECT count(*) FROM queuert_job_blocker) - ${expected.blockers}) AS "blocker row count differs",
        abs((SELECT count(*) FROM queuert_worker) - ${expected.workers}) AS "worker count differs",
        (SELECT count(*) FROM pg_index WHERE NOT indisvalid OR NOT indisready) AS "invalid index left behind",
        1 - (SELECT count(*) FROM pg_class WHERE relname = 'queuert_schema_fence_v3')
          + (SELECT count(*) FROM pg_class WHERE relname IN ('queuert_schema_fence_v1', 'queuert_schema_fence_v2'))
          AS "fence is not version 3 alone",
        3 - (SELECT count(*) FROM queuert_migration WHERE name IN ('001_schema_v1', '002_schema_v2', '003_schema_v3'))
          AS "migration not recorded",
        (SELECT count(*) FROM queuert_job WHERE chain_index = 0 AND chain_status = 'running'
          AND chain_due_since IS DISTINCT FROM CASE WHEN status IN ('pending', 'blocked') AND attempt = 0 AND NOT EXISTS (SELECT 1 FROM queuert_job_blocker jb WHERE jb.job_id = queuert_job.id) THEN scheduled_at ELSE created_at END)
          AS "running chain due_since differs from its head's due time"
    `)
  ).rows;
  const schema = await describeSchema(pool);
  return [
    ...Object.entries(invariants).map(([name, count]) => ({ name, violations: Number(count) })),
    {
      name: `schema differs from a new install (${[
        ...schema.filter((line) => !freshSchema.includes(line)).map((line) => `+${line}`),
        ...freshSchema.filter((line) => !schema.includes(line)).map((line) => `-${line}`),
      ].join("; ")})`,
      violations:
        schema.filter((line) => !freshSchema.includes(line)).length +
        freshSchema.filter((line) => !schema.includes(line)).length,
    },
  ];
};

/** Loads the dataset as schema v2 once per scale into a template each run copies. */
const createTemplate = async (seed: Seed) => {
  const name = `template_${seed.scale}`;
  const pool = (await openDatabase(name))(4);
  const legacyProvider = createLegacyPgPoolStateProvider({ pool });
  await createLegacyPgStateAdapter<LegacyPgPoolContext, string, string>({
    stateProvider: legacyProvider,
  }).migrateToLatest();
  const loadStart = performance.now();
  await loadStateDump(legacyProvider, seed.dump, { offsetMs: seed.offsetMs });
  await pool.query("VACUUM ANALYZE");
  const {
    rows: [{ size }],
  } = await pool.query<{ size: string }>(
    "SELECT pg_size_pretty(pg_total_relation_size('queuert_job')) AS size",
  );
  await pool.end();
  report(
    `  ${scaleLabel(seed.scale)}: loaded as schema v2 in ${seconds(performance.now() - loadStart)}s, job table ${size}`,
  );
  return name;
};

const run = async (seed: Seed, template: string, withWriters: boolean) => {
  const label = `${scaleLabel(seed.scale)}${withWriters ? ", 0.19 writers" : ""}`;
  const name = `bench_${seed.scale}_${withWriters ? "writers" : "idle"}`;
  const connect = await openDatabase(name, template);
  const legacyPool = connect(20);
  const pool = connect(4);
  for (const each of [legacyPool, pool]) each.on("error", () => {});
  const legacyAdapter = createLegacyPgStateAdapter<LegacyPgPoolContext, string, string>({
    stateProvider: createLegacyPgPoolStateProvider({ pool: legacyPool }),
  });
  report(`  ${label}:`);

  let writers: Writers | undefined;
  let writersFrom = 0;
  if (withWriters) {
    writers = await startWriters({
      stateAdapter: legacyAdapter,
      gateChainIds: seed.gateChainIds,
      producers: 4,
      workers: 4,
    });
    writersFrom = performance.now();
    await sleep(5000);
  }

  const { stateProvider, transactions } = createRecordingProvider(pool);
  const stateAdapter = createPgStateAdapter<PgPoolContext, string, string>({ stateProvider });
  const start = performance.now();
  const failures: string[] = [];
  let attemptStart = start;
  let result: Awaited<ReturnType<typeof stateAdapter.migrateToLatest>> | undefined;
  plans.start(label);
  while (result === undefined) {
    attemptStart = performance.now();
    try {
      result = await stateAdapter.migrateToLatest();
    } catch (error) {
      failures.push(
        String(error instanceof Error && error.cause !== undefined ? error.cause : error),
      );
      report(`    migrateToLatest attempt ${failures.length} failed: ${failures.at(-1)}`);
      if (failures.length === 3) throw error;
    }
  }
  const totalMs = performance.now() - start;
  plans.stop();
  await writers?.stop();
  if (result.applied.join() !== "003_schema_v3") {
    throw new Error(`Unexpected migration result: ${JSON.stringify(result)}`);
  }

  const phases = phasesOf(transactions.filter(({ start: from }) => from >= attemptStart));
  report(
    `    migrateToLatest ${seconds(totalMs)}s: fence ${millis(phases.fenceMs)}ms, index build ${seconds(phases.indexEnd - phases.indexStart)}s, index drop ${millis(phases.indexDropMs)}ms, rename ${millis(phases.renameMs)}ms, due index ${seconds(phases.dueIndexMs)}s, status indexes ${seconds(phases.statusIndexMs)}s, backfill ${seconds(phases.backfillMs)}s, validate ${seconds(phases.validateMs)}s`,
  );
  set(tableSpecs.postgresPhases, label, {
    "Fence (ms)": millis(phases.fenceMs),
    "Index build (s)": seconds(phases.indexEnd - phases.indexStart),
    "Index drop (ms)": millis(phases.indexDropMs),
    "Rename (ms)": millis(phases.renameMs),
    "Due index (s)": seconds(phases.dueIndexMs),
    "Backfill (s)": seconds(phases.backfillMs),
    "Status indexes (s)": seconds(phases.statusIndexMs),
    "Validate (s)": seconds(phases.validateMs),
  });

  let stallMs: number | undefined;
  if (writers !== undefined) {
    const before = writeStats(writers.ops, writersFrom, start);
    stallMs = longestStall(writers.ops, start, phases.fenceAt);
    const fenced = writers.ops.filter(({ outcome }) => outcome === "fenced").length;
    report(
      `    0.19 writes: before ${before.opsPerSecond.toFixed(0)} ops/s (p99 ${millis(before.p99)}ms), longest stall ${millis(stallMs)}ms, ${writers.ops.filter(({ outcome }) => outcome === "ok").length} committed, ${fenced} fenced, ${writers.errors.length} other errors`,
    );
    for (const error of writers.errors.slice(0, 5)) report(`      error: ${error}`);
  }

  const readJobs = async (jobIds: string[]) => stateAdapter.getJobs({ jobIds });
  const violations =
    log.reportChecks("migrateToLatest", [
      { name: `failed and was rerun (${failures.join("; ")})`, violations: failures.length },
    ]) +
    log.reportChecks(
      "invariants",
      await sqlChecks(pool, {
        jobs: seed.dump.jobs.length + (writers?.expectedJobCount() ?? 0),
        blockers: seed.dump.blockers.length + (writers?.expectedBlockerRowCount() ?? 0),
        workers: seed.dump.workers.length + (writers === undefined ? 0 : 1),
      }),
    ) +
    log.reportChecks(
      `read back ${seed.dump.jobs.length} seeded jobs`,
      await verifySeedReadback({
        readJobs,
        readBlockers: async (jobIds) => stateAdapter.getJobsBlockers({ jobIds }),
        seed,
      }),
    ) +
    (writers === undefined
      ? 0
      : log.reportChecks(
          `read back ${writers.expectedJobCount()} jobs 0.19 writers wrote`,
          await writers.verifyReadback(readJobs),
        )) +
    log.reportChecks(
      "fence",
      await verifyFence({
        legacyWrite: async () =>
          legacyAdapter.withTransaction(async (txCtx) =>
            legacyAdapter.createJobs({
              txCtx,
              jobs: [{ id: randomUUID(), typeName: "fence:legacy", input: null }],
            }),
          ),
        currentWrite: async () =>
          stateAdapter.withTransaction(async (txCtx) =>
            stateAdapter.createJobs({
              txCtx,
              jobs: [{ id: randomUUID(), typeName: "fence:current", input: null, priority: 0 }],
            }),
          ),
      }),
    );

  await pool.end();
  await legacyPool.end();
  await dropDatabase(name);
  return { totalMs, stallMs, violations };
};

log.start();
let violations = 0;
for (const { seed, counts } of seedsFor(scales, report)) {
  set(tableSpecs.dataset, scaleLabel(seed.scale), datasetCells(counts));
  const template = await createTemplate(seed);
  const idle = await run(seed, template, false);
  const loaded = await run(seed, template, true);
  await dropDatabase(template);
  violations += idle.violations + loaded.violations;
  set(tableSpecs.idle, scaleLabel(seed.scale), { PostgreSQL: seconds(idle.totalMs) });
  set(tableSpecs.writers, scaleLabel(seed.scale), { PostgreSQL: seconds(loaded.totalMs) });
  set(tableSpecs.stall, scaleLabel(seed.scale), { PostgreSQL: millis(loaded.stallMs!) });
  report("");
}

log.write();
plans.write();
await admin.end();
await container.stop();
writeMigrationResults({ backend: "PostgreSQL", scales, measured });
if (violations > 0) {
  throw new Error(`${violations} invariant checks failed after 003_schema_v3 on PostgreSQL`);
}

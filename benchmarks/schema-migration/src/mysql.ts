import { randomUUID } from "node:crypto";
import { setTimeout as sleep } from "node:timers/promises";

import { createMysqlStateAdapter } from "@queuert/mysql";
import { createMysqlStateAdapter as createLegacyMysqlStateAdapter } from "@queuert/mysql-schema-v2";
import { loadStateDump } from "@queuert/mysql-schema-v2/conformance-internal";
import {
  type Mysql2PoolContext,
  createMysql2PoolStateProvider,
} from "example-mysql-state-mysql2/provider";
import { type Connection, createConnection, createPool } from "mysql2/promise";
import { GenericContainer, Wait } from "testcontainers";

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
  type Mysql2PoolContext as LegacyMysql2PoolContext,
  createMysql2PoolStateProvider as createLegacyMysql2PoolStateProvider,
} from "./schema-v2/provider.mysql2.ts";
import { type Seed, parseScales } from "./seed.ts";
import { type Check, verifyFence, verifySeedReadback } from "./verify.ts";
import { type Writers, longestStall, startWriters, writeStats } from "./writers.ts";

assertLegacyCore("@queuert/mysql-schema-v2");

const dialect = process.argv.includes("--mariadb") ? "mariadb" : "mysql";
const backend = dialect === "mariadb" ? "MariaDB" : "MySQL";
const image = dialect === "mariadb" ? "mariadb:13" : "mysql:26";
const scales = parseScales();
const log = createLog(backend, `${image}, mysql2`);
const plans = createPlans(backend, `pnpm start:${dialect}`);
const { report } = log;
const { measured, set } = createMeasured();

console.log(`\nStarting ${image} container...`);
const container = await new GenericContainer(image)
  .withEnvironment({ MYSQL_ROOT_PASSWORD: "bench", MARIADB_ROOT_PASSWORD: "bench" })
  .withCommand(["--log-bin=binlog", "--sync-binlog=1", "--innodb-buffer-pool-size=1073741824"])
  .withExposedPorts(3306)
  .withResourcesQuota({ memory: 4, cpu: 4 })
  .withWaitStrategy(Wait.forLogMessage(/port: 3306/))
  .withStartupTimeout(180_000)
  .start();

const connectionOptions = {
  host: container.getHost(),
  port: container.getMappedPort(3306),
  user: "root",
  password: "bench",
};
const admin = await createConnection(connectionOptions);

const openDatabase = async (name: string) => {
  await admin.query(`CREATE DATABASE ${name}`);
  return (connectionLimit: number) =>
    createPool({ ...connectionOptions, database: name, connectionLimit });
};

const describeSchema = async (connection: Connection, database: string): Promise<string[]> => {
  const [rows] = await connection.query(
    `SELECT CONCAT('column ', table_name, '.', column_name, ' ', column_type, ' ', is_nullable, ' ', COALESCE(column_default, ''), ' ', extra) AS line
     FROM information_schema.columns WHERE table_schema = ?
     UNION ALL
     SELECT CONCAT('index ', table_name, '.', index_name, ' ', non_unique, ' ', seq_in_index, ' ', COALESCE(column_name, ''), ' ', COALESCE(sub_part, ''))
     FROM information_schema.statistics WHERE table_schema = ?
     UNION ALL
     SELECT CONCAT('table ', table_name, ' ', engine, ' ', table_collation)
     FROM information_schema.tables WHERE table_schema = ?`,
    [database, database, database],
  );
  return (rows as { line: string }[])
    .map(({ line }) => line)
    .filter((line) => !/queuert_migration(_lock)?\b/.test(line))
    .toSorted();
};

const freshConnect = await openDatabase("fresh");
const freshPool = freshConnect(2);
await createMysqlStateAdapter({
  stateProvider: createMysql2PoolStateProvider({ pool: freshPool }),
  dialect,
}).migrateToLatest();
const freshSchema = await describeSchema(admin, "fresh");
await freshPool.end();

type Statement = { sql: string; start: number; end: number };

const planWithoutEstimates = (rows: Record<string, unknown>[]): string =>
  rows
    .map((row) =>
      dialect === "mysql"
        ? String(row.EXPLAIN)
        : Object.entries(row)
            .map(([key, value]) => `${key}=${String(value)}`)
            .join("  "),
    )
    .join("\n")
    .replaceAll(/\s*\((?:cost|rows)=[^)]*\)/g, "")
    .replaceAll(/\s+(?:rows|filtered)=\S+/g, "");

const sqlChecks = async (
  database: string,
  expected: { jobs: number; blockers: number; workers: number },
): Promise<Check[]> => {
  const [[invariants]] = (await admin.query(`
    SELECT
      (SELECT COUNT(*) FROM ${database}.queuert_job WHERE priority <> 0) AS \`job priority is not 0\`,
      ABS((SELECT COUNT(*) FROM ${database}.queuert_job) - ${expected.jobs}) AS \`job count differs\`,
      ABS((SELECT COUNT(*) FROM ${database}.queuert_job_blocker) - ${expected.blockers})
        AS \`blocker row count differs\`,
      ABS((SELECT COUNT(*) FROM ${database}.queuert_worker) - ${expected.workers})
        AS \`worker count differs\`,
      1 - (SELECT COUNT(*) FROM information_schema.tables
        WHERE table_schema = '${database}' AND table_name = 'queuert_schema_fence_v3')
        + (SELECT COUNT(*) FROM information_schema.tables
        WHERE table_schema = '${database}' AND table_name IN ('queuert_schema_fence_v1', 'queuert_schema_fence_v2'))
        AS \`fence is not version 3 alone\`,
      3 - (SELECT COUNT(*) FROM ${database}.queuert_migration WHERE name IN ('001_schema_v1', '002_schema_v2', '003_schema_v3'))
        AS \`migration not recorded\`,
      (SELECT COUNT(*) FROM ${database}.queuert_job WHERE chain_index = 0 AND chain_status = 'running'
        AND chain_due_since IS NULL)
        AS \`running chain has no due_since\`,
      (SELECT COUNT(*) FROM ${database}.queuert_job j WHERE j.chain_index = 0 AND j.chain_status = 'running'
        AND NOT j.chain_due_since <=> j.created_at
        AND EXISTS (SELECT 1 FROM ${database}.queuert_job_blocker jb WHERE jb.job_id = j.id))
        AS \`running chain with blockers has a due_since other than its creation\`
  `)) as unknown as [[Record<string, string | number>]];
  const schema = await describeSchema(admin, database);
  const added = schema.filter((line) => !freshSchema.includes(line));
  const removed = freshSchema.filter((line) => !schema.includes(line));
  return [
    ...Object.entries(invariants).map(([name, count]) => ({ name, violations: Number(count) })),
    {
      name: `schema differs from a new install (${[...added.map((line) => `+${line}`), ...removed.map((line) => `-${line}`)].join("; ")})`,
      violations: added.length + removed.length,
    },
  ];
};

const analyze = async (database: string) => {
  await admin.query(
    `ANALYZE TABLE ${database}.queuert_job, ${database}.queuert_job_blocker, ${database}.queuert_worker`,
  );
};

/** Loads the dataset as schema v2 once per scale into a database each run copies. */
const createTemplate = async (seed: Seed) => {
  const name = `template_${seed.scale}`;
  const pool = (await openDatabase(name))(4);
  const legacyProvider = createLegacyMysql2PoolStateProvider({ pool });
  await createLegacyMysqlStateAdapter<LegacyMysql2PoolContext, string, string>({
    stateProvider: legacyProvider,
    dialect,
  }).migrateToLatest();
  const loadStart = performance.now();
  await loadStateDump(legacyProvider, seed.dump, { offsetMs: seed.offsetMs });
  await pool.end();
  report(
    `  ${scaleLabel(seed.scale)}: loaded as schema v2 in ${seconds(performance.now() - loadStart)}s`,
  );
  return name;
};

/** Copies every table of the template, with its indexes, inside the server. */
const copyTemplate = async (template: string, name: string) => {
  const connect = await openDatabase(name);
  const [tables] = await admin.query(
    "SELECT table_name AS name FROM information_schema.tables WHERE table_schema = ?",
    [template],
  );
  for (const { name: table } of tables as { name: string }[]) {
    const [columns] = await admin.query(
      "SELECT column_name AS name FROM information_schema.columns WHERE table_schema = ? AND table_name = ? AND COALESCE(generation_expression, '') = '' ORDER BY ordinal_position",
      [template, table],
    );
    const list = (columns as { name: string }[])
      .map(({ name: column }) => `\`${column}\``)
      .join(", ");
    await admin.query(`CREATE TABLE ${name}.${table} LIKE ${template}.${table}`);
    await admin.query(
      `INSERT INTO ${name}.${table} (${list}) SELECT ${list} FROM ${template}.${table}`,
    );
  }
  await analyze(name);
  return connect;
};

const run = async (seed: Seed, template: string, withWriters: boolean) => {
  const label = `${scaleLabel(seed.scale)}${withWriters ? ", 0.19 writers" : ""}`;
  const name = `bench_${seed.scale}_${withWriters ? "writers" : "idle"}`;
  const copyStart = performance.now();
  const connect = await copyTemplate(template, name);
  report(`  ${label}: copied in ${seconds(performance.now() - copyStart)}s`);
  const legacyPool = connect(20);
  const pool = connect(4);
  const legacyAdapter = createLegacyMysqlStateAdapter<LegacyMysql2PoolContext, string, string>({
    stateProvider: createLegacyMysql2PoolStateProvider({ pool: legacyPool }),
    dialect,
  });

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

  const base = createMysql2PoolStateProvider({ pool });
  const statements: Statement[] = [];
  const stateAdapter = createMysqlStateAdapter<Mysql2PoolContext, string, string>({
    stateProvider: {
      ...base,
      executeSql: async (args) => {
        if (plans.wants(args.sql)) {
          const [rows] = await (args.txCtx?.connection ?? pool).query(
            `${dialect === "mysql" ? "EXPLAIN FORMAT=TREE" : "EXPLAIN"} ${args.sql}`,
            args.params,
          );
          plans.add(args.sql, planWithoutEstimates(rows as Record<string, unknown>[]));
        }
        const start = performance.now();
        try {
          return await base.executeSql(args);
        } finally {
          statements.push({ sql: args.sql, start, end: performance.now() });
        }
      },
    },
    dialect,
  });
  plans.start(label);
  const start = performance.now();
  const result = await stateAdapter.migrateToLatest();
  const totalMs = performance.now() - start;
  plans.stop();
  await writers?.stop();
  if (result.applied.join() !== "003_schema_v3") {
    throw new Error(`Unexpected migration result: ${JSON.stringify(result)}`);
  }

  const statement = (pattern: RegExp) => statements.find(({ sql }) => pattern.test(sql))!;
  const addColumn = statement(/ADD COLUMN priority/);
  const indexBuild = statement(/ADD KEY \S*job_status_v3_idx/);
  const fenceStart = statement(/DROP TABLE IF EXISTS \S*schema_fence_v2/).start;
  const fenceEnd = statement(/CREATE TABLE IF NOT EXISTS \S*schema_fence_v3/).end;
  const indexSwap = statement(/RENAME KEY/);
  const dueIndex = statement(/ADD KEY \S*chain_due_idx/);
  const backfill = statements.filter(({ sql }) => /chain_due_since = CASE/.test(sql));
  const backfillMs = backfill.reduce((total, { start: from, end }) => total + end - from, 0);
  const row = `${backend}, ${label.charAt(0).toLowerCase()}${label.slice(1)}`;
  report(
    `    migrateToLatest ${seconds(totalMs)}s: add column ${seconds(addColumn.end - addColumn.start)}s, index build ${seconds(indexBuild.end - indexBuild.start)}s, fence ${seconds(fenceEnd - fenceStart)}s, index swap ${seconds(indexSwap.end - indexSwap.start)}s, due index ${seconds(dueIndex.end - dueIndex.start)}s, backfill ${seconds(backfillMs)}s`,
  );
  for (const { sql, start: from, end } of statements.filter(
    ({ start: from, end }) => end - from >= 50,
  )) {
    report(
      `      ${millis(end - from).padStart(9)}ms  ${sql.replaceAll(/\s+/g, " ").trim().slice(0, 110)}`,
    );
  }
  set(tableSpecs.mysqlPhases, row, {
    "Add column": seconds(addColumn.end - addColumn.start),
    "Index build": seconds(indexBuild.end - indexBuild.start),
    Fence: seconds(fenceEnd - fenceStart),
    "Index swap": seconds(indexSwap.end - indexSwap.start),
    "Due index": seconds(dueIndex.end - dueIndex.start),
    Backfill: seconds(backfillMs),
  });

  let stallMs: number | undefined;
  if (writers !== undefined) {
    const before = writeStats(writers.ops, writersFrom, start);
    const during = writeStats(writers.ops, indexBuild.start, indexBuild.end);
    stallMs = longestStall(writers.ops, start, fenceEnd);
    report(
      `    0.19 writes: before ${before.opsPerSecond.toFixed(0)} ops/s (p99 ${millis(before.p99)}ms), during index build ${during.opsPerSecond.toFixed(0)} ops/s (p99 ${millis(during.p99)}ms), longest stall ${millis(stallMs)}ms, ${writers.ops.filter(({ outcome }) => outcome === "ok").length} committed, ${writers.ops.filter(({ outcome }) => outcome === "fenced").length} fenced, ${writers.errors.length} other errors`,
    );
    for (const error of writers.errors.slice(0, 5)) report(`      error: ${error}`);
    set(tableSpecs.mysqlWrites, `${backend}, ${scaleLabel(seed.scale).toLowerCase()}`, {
      "Before (ops/s)": before.opsPerSecond.toFixed(0),
      "Before p99 (ms)": millis(before.p99),
      "During index build (ops/s)": during.opsPerSecond.toFixed(0),
      "During index build p99 (ms)": millis(during.p99),
    });
  }

  const readJobs = async (jobIds: string[]) => stateAdapter.getJobs({ jobIds });
  const violations =
    log.reportChecks(
      "invariants",
      await sqlChecks(name, {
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
  await admin.query(`DROP DATABASE ${name}`);
  return { totalMs, stallMs, violations };
};

log.start();
let violations = 0;
for (const { seed, counts } of seedsFor(scales, report)) {
  set(tableSpecs.dataset, scaleLabel(seed.scale), datasetCells(counts));
  const template = await createTemplate(seed);
  const idle = await run(seed, template, false);
  const loaded = await run(seed, template, true);
  await admin.query(`DROP DATABASE ${template}`);
  violations += idle.violations + loaded.violations;
  set(tableSpecs.idle, scaleLabel(seed.scale), { [backend]: seconds(idle.totalMs) });
  set(tableSpecs.writers, scaleLabel(seed.scale), { [backend]: seconds(loaded.totalMs) });
  set(tableSpecs.stall, scaleLabel(seed.scale), { [backend]: millis(loaded.stallMs!) });
  report("");
}

log.write();
plans.write();
await admin.end();
await container.stop();
writeMigrationResults({ backend, scales, measured });
if (violations > 0) {
  throw new Error(`${violations} invariant checks failed after 003_schema_v3 on ${backend}`);
}

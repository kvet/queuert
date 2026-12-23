import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";

import { createPgStateAdapter } from "@queuert/postgres";
import { loadStateDump } from "@queuert/postgres/conformance-internal";
import { PostgreSqlContainer } from "@testcontainers/postgresql";
import {
  type PgPoolContext,
  createPgPoolStateProvider,
} from "example-postgresql-state-pg/provider";
import { Pool } from "pg";
import {
  generateStateDump,
  observabilityCoverageGroups,
  operationalCoverageGroups,
} from "queuert/conformance-internal";

import { type QueryPlan, writeQueryPlans, writeQueryResults } from "./results.ts";

const ITERATIONS = 10;
const EXPLANATIONS_DIR = new URL("../explanations/postgres", import.meta.url).pathname;
const RESULTS_DIR = new URL("../results", import.meta.url).pathname;
const RESULTS_FILE = `${RESULTS_DIR}/postgres.txt`;

const parseScale = (): number => {
  const flag = process.argv.find((a) => a.startsWith("--scale="));
  return flag ? parseInt(flag.split("=")[1], 10) : 100;
};

const scale = parseScale();

const stats = (times: number[]) => ({
  p50: times[Math.floor(times.length * 0.5)],
  max: times[times.length - 1],
});

const fmt = (ms: number) => `${ms.toFixed(2)}ms`;

const timings = new Map<string, { p50: number; max: number }>();
const plans = new Map<string, QueryPlan[]>();
const resultLines: string[] = [];
const report = (line = "") => {
  console.log(line);
  resultLines.push(line);
};

type CapturedQuery = {
  id: string | undefined;
  sql: string;
  explain: string;
  plan: string;
  indexOnlyPlan: string;
};

console.log("\nStarting PostgreSQL container...");
const pgContainer = await new PostgreSqlContainer("postgres:18")
  .withExposedPorts(5432)
  .withResourcesQuota({ memory: 4, cpu: 4 })
  .start();

const pool = new Pool({ connectionString: pgContainer.getConnectionUri(), max: 20 });
const baseProvider = createPgPoolStateProvider({ pool });

let capturing = false;
const jitPlans: string[] = [];
const jobScanPlans: string[] = [];
const captured: CapturedQuery[] = [];
const stateProvider = {
  ...baseProvider,
  executeSql: async (args: Parameters<typeof baseProvider.executeSql>[0]) => {
    if (capturing && /^\s*(SELECT|UPDATE|DELETE|INSERT|WITH)/i.test(args.sql)) {
      const lines = async (options: string) =>
        (await pool.query(`EXPLAIN (${options}) ${args.sql}`, args.params)).rows
          .map((r: { "QUERY PLAN": string }) => r["QUERY PLAN"])
          .join("\n");
      const indexOnlyLines = async () => {
        const client = await pool.connect();
        try {
          await client.query("BEGIN");
          await client.query("SET LOCAL enable_seqscan = off");
          return (await client.query(`EXPLAIN (VERBOSE) ${args.sql}`, args.params)).rows
            .map((r: { "QUERY PLAN": string }) => r["QUERY PLAN"])
            .join("\n");
        } finally {
          await client.query("ROLLBACK");
          client.release();
        }
      };
      try {
        captured.push({
          id: args.id,
          sql: args.sql,
          explain: await lines("VERBOSE, COSTS"),
          plan: await lines("COSTS OFF"),
          indexOnlyPlan: await indexOnlyLines(),
        });
      } catch (error) {
        captured.push({
          id: args.id,
          sql: args.sql,
          explain: `-- EXPLAIN failed: ${String(error)}`,
          plan: `EXPLAIN failed: ${String(error)}`,
          indexOnlyPlan: "",
        });
      }
    }
    return baseProvider.executeSql(args);
  },
};

const stateAdapter = createPgStateAdapter<PgPoolContext, string, string>({ stateProvider });
await stateAdapter.migrateToLatest();

console.log(`Seeding data (scale=${scale})...`);
const { dump, sentinels } = generateStateDump({ scale });
await loadStateDump(baseProvider, dump, { offsetMs: Date.now() - dump.capturedAt.getTime() });

await pool.query("VACUUM ANALYZE");
console.log("Seed complete.\n");

const sizeResult = await pool.query<{
  kind: string;
  name: string;
  table_name: string;
  size: string;
  rows: string;
}>(`
  SELECT 'table' AS kind, c.relname AS name, c.relname AS table_name,
         pg_size_pretty(pg_table_size(c.oid)) AS size,
         c.reltuples::bigint::text AS rows
  FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
  WHERE n.nspname = 'public' AND c.relname LIKE 'queuert_%' AND c.relkind = 'r'
  UNION ALL
  SELECT 'index' AS kind, c.relname AS name, t.relname AS table_name,
         pg_size_pretty(pg_relation_size(c.oid)) AS size,
         c.reltuples::bigint::text AS rows
  FROM pg_class c
  JOIN pg_namespace n ON n.oid = c.relnamespace
  JOIN pg_index i ON i.indexrelid = c.oid
  JOIN pg_class t ON t.oid = i.indrelid
  WHERE n.nspname = 'public' AND c.relname LIKE 'queuert_%' AND c.relkind = 'i'
  ORDER BY table_name, kind DESC, name
`);
console.log("  Table & index sizes (after VACUUM ANALYZE):");
const sizeLines: string[] = [`-- scale=${scale}`, ""];
let lastTable = "";
for (const row of sizeResult.rows) {
  if (row.table_name !== lastTable) {
    if (lastTable) {
      sizeLines.push("");
      console.log("");
    }
    lastTable = row.table_name;
  }
  const line = `${row.kind}  ${row.name.padEnd(50)} ${row.size.padStart(10)}  (${row.rows} rows)`;
  console.log(`    ${line}`);
  sizeLines.push(line);
}
console.log("");

rmSync(EXPLANATIONS_DIR, { recursive: true, force: true });
mkdirSync(EXPLANATIONS_DIR, { recursive: true });
writeFileSync(`${EXPLANATIONS_DIR}/_table_sizes.txt`, sizeLines.join("\n") + "\n");

report("═══════════════════════════════════════════════════════════════════════════════════");
report("  QUERY PERFORMANCE — POSTGRESQL (pg)");
report("═══════════════════════════════════════════════════════════════════════════════════");

for (const group of [...operationalCoverageGroups, ...observabilityCoverageGroups]) {
  report(`  ${group.name}`);
  for (const testCase of group.cases) {
    const captureAct = await testCase.run(stateAdapter, sentinels);
    captured.length = 0;
    capturing = true;
    await captureAct(stateAdapter, sentinels);
    capturing = false;
    const planCapture = [...captured];
    for (const { id, explain, indexOnlyPlan } of planCapture) {
      if (/^\s*JIT:/m.test(explain)) {
        jitPlans.push(
          `${testCase.key} [${id ?? "unnamed"}] cost=${/cost=[\d.]+\.\.([\d.]+)/.exec(explain)?.[1] ?? "?"}`,
        );
      }
      if (
        operationalCoverageGroups.includes(group) &&
        /Seq Scan on \S+\.queuert_job(_blocker)? /.test(indexOnlyPlan)
      ) {
        jobScanPlans.push(`${testCase.key} [${id ?? "unnamed"}]`);
      }
    }
    plans.set(
      testCase.key,
      planCapture.map(({ id, plan }) => ({ id, plan })),
    );

    const times: number[] = [];
    for (let i = 0; i < ITERATIONS; i++) {
      const act = await testCase.run(stateAdapter, sentinels);
      const start = performance.now();
      await act(stateAdapter, sentinels);
      times.push(performance.now() - start);
    }
    times.sort((a, b) => a - b);
    const s = stats(times);
    timings.set(testCase.key, s);
    report(
      `    ${testCase.key.padEnd(50)} p50=${fmt(s.p50).padStart(10)}  max=${fmt(s.max).padStart(10)}`,
    );

    const filePath = `${EXPLANATIONS_DIR}/${testCase.key.replaceAll("/", "__")}.txt`;
    mkdirSync(dirname(filePath), { recursive: true });
    const sections = planCapture.map((q, i) => {
      const header = `-- Query ${i + 1}${q.id ? ` [${q.id}]` : ""}`;
      return `${header}\n${q.sql}\n\n${q.explain}`;
    });
    const content = [
      `-- ${testCase.key}`,
      `-- scale=${scale}  p50=${fmt(s.p50)}  max=${fmt(s.max)}`,
      "",
      ...sections,
    ].join("\n\n");
    writeFileSync(filePath, content + "\n");
  }
  report("");
}

mkdirSync(RESULTS_DIR, { recursive: true });
writeFileSync(RESULTS_FILE, [`-- scale=${scale}`, "", ...resultLines].join("\n") + "\n");
console.log(`  Results written to ${RESULTS_FILE}`);
writeQueryResults("PostgreSQL", scale, timings);
writeQueryPlans("PostgreSQL", scale, plans);
console.log(`  Explanations written to ${EXPLANATIONS_DIR}\n`);

await pool.end();
await pgContainer.stop();

if (jobScanPlans.length > 0) {
  console.error(
    `\n${jobScanPlans.length} operational statement(s) scan a whole job table even with sequential scans disabled, so no index reaches their rows and their cost grows with the table:`,
  );
  for (const line of jobScanPlans) console.error(`  ${line}`);
}
if (jitPlans.length > 0) {
  console.error(
    `\n${jitPlans.length} statement(s) plan JIT compilation with their actual parameters (cost above jit_above_cost), so every call that is planned anew, such as on a driver without prepared statements, pays for it. Reshape the query so its cost stays flat in the batch size:`,
  );
  for (const line of jitPlans) console.error(`  ${line}`);
}
if (jobScanPlans.length > 0 || jitPlans.length > 0) {
  process.exit(1);
}

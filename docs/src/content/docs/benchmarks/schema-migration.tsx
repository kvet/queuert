import { For } from "solid-js";

import { BenchChart } from "../../../components/BenchChart.tsx";
import { type FieldItem, FieldList } from "../../../components/FieldList.tsx";
import { type KeyValueItem, KeyValueList } from "../../../components/KeyValueList.tsx";
import { Code } from "../../../components/mdx/Code.tsx";
import { StackFilter } from "../../../components/StackFilter.tsx";
import {
  benchmarkEnvironment,
  benchmarkServers,
  benchmarkSourceUrl,
  migrationIdleGroups,
  migrationRow,
  migrationScales,
  migrationStallGroups,
  migrationWritersGroups,
  seriesOf,
} from "../../../data/benchmarks.ts";

export const meta = {
  title: "Schema migration",
  description:
    "Time to upgrade a schema v2 database with 003_schema_v3 on every state adapter, how long 0.19 writers stall meanwhile, and the checks that the upgraded data is intact.",
};

const count = (value: number) => value.toLocaleString("en-US");

const largest = migrationScales.length - 1;
const largestScale = migrationScales[largest];

const setup = (): KeyValueItem[] => [
  ...benchmarkEnvironment("schema-migration"),
  benchmarkServers,
  {
    label: "Dataset",
    value: migrationScales
      .map(({ label, values }) => `${label}: ${count(values.Jobs)} jobs`)
      .join(" · "),
    note: "Generated and loaded by the published 0.19.0 packages: a simulated week of traffic run through the schema v2 state adapter, so the rows are the ones that adapter writes.",
  },
  {
    label: "0.19 writers",
    value: "4 producers, 4 workers, 1 deleter",
    note: "Running the schema v2 state adapter of 0.19.0 in a closed loop from 5 seconds before the migration until its fence rejects them.",
  },
  { label: "PostgreSQL", value: "pg driver, after VACUUM ANALYZE" },
  { label: "SQLite", value: "better-sqlite3, a database file in WAL mode" },
  { label: "MySQL and MariaDB", value: "mysql2 driver, 1 GB InnoDB buffer pool, binlog on" },
  { label: "Redis", value: "ioredis driver" },
];

const dataset = (): FieldItem[] => [
  {
    name: "Chains with continuations",
    description: `${count(largestScale.values.Continuations)} continuation jobs and ${count(largestScale.values["Completed chains"])} completed chains at ${largestScale.label.toLowerCase()}.`,
  },
  {
    name: "Pending jobs",
    description: `${count(largestScale.values.Pending)} pending jobs, each read back at priority 0 after the migration.`,
  },
  {
    name: "Blocked jobs",
    description: `${count(largestScale.values.Blocked)} blocked jobs on up to 100 blockers each.`,
  },
  {
    name: "Running jobs",
    description: `${count(largestScale.values.Running)} running jobs.`,
  },
  {
    name: "Attempt errors",
    description: `${count(largestScale.values["Attempt errors"])} jobs whose last attempt failed, with the error the schema v2 adapter stored.`,
  },
];

const checks = (): FieldItem[] => [
  {
    name: "Read back",
    description:
      "Every job and its blockers read through the schema v3 adapter equal the schema v2 rows, and every job has priority 0.",
  },
  {
    name: "Writes during the migration",
    description:
      "Every write a 0.19 writer committed reads back as committed, and every chain it deleted is gone.",
  },
  {
    name: "Schema",
    description:
      "The upgraded tables, columns and indexes equal a new install's, no invalid index is left on PostgreSQL, and only write fence version 3 is left.",
  },
  {
    name: "Fence",
    description: "A 0.19 write fails with SchemaFencedError and a schema v3 write succeeds.",
  },
];

const postgresDetails = (): KeyValueItem[] => {
  const idle = migrationRow("PostgreSQL phases", largestScale.label);
  const loaded = migrationRow("PostgreSQL phases", `${largestScale.label}, 0.19 writers`);
  return [
    {
      label: "Fence",
      value: `${idle["Fence (ms)"]} ms idle, ${loaded["Fence (ms)"]} ms under writers`,
      note: "Adding the priority column and swapping the write fence in one transaction, so 0.19 is fenced before its prepared statements meet the new column.",
    },
    {
      label: "Index build",
      value: `${idle["Index build (s)"]} s idle, ${loaded["Index build (s)"]} s under writers`,
      note: "CREATE INDEX CONCURRENTLY after the fence, while claims use the old index.",
    },
    {
      label: "Index drop",
      value: `${idle["Index drop (ms)"]} ms idle, ${loaded["Index drop (ms)"]} ms under writers`,
      note: `Dropping the old index concurrently; renaming the new one then takes ${loaded["Rename (ms)"]} ms under writers.`,
    },
  ];
};

const Page = () => (
  <>
    <p>
      Upgrading from 0.19 runs the breaking <code>003_schema_v3</code> migration on the schema v2
      database 0.19 left. This benchmark creates schema v2 and its data with the published 0.19.0
      packages, runs <code>migrateToLatest</code> of the current packages on it, and then checks
      every row. On MySQL and MariaDB the migration adds the priority column and builds the new
      index online while 0.19 keeps writing, then fences 0.19 and swaps the new index in. On
      PostgreSQL it adds the column and fences 0.19 in one transaction, then builds the new index
      online and swaps it in.
    </p>
    <StackFilter backends={["postgres", "sqlite", "mysql", "mariadb", "redis"]} />
    <KeyValueList title="Test setup" items={setup()} />
    <FieldList
      title={`Dataset at ${largestScale.label.toLowerCase()}`}
      items={dataset()}
      proseNames
    />
    <h2 id="migration-time">Migration time</h2>
    <p>
      The whole <code>migrateToLatest</code> call on a database nothing else writes to.
    </p>
    <For each={migrationScales}>
      {(scale, index) => (
        <BenchChart
          title={`${scale.label}, ${count(scale.values.Jobs)} jobs`}
          unit="s"
          decimals={2}
          series={[scale.label]}
          groups={seriesOf(migrationIdleGroups, index())}
        />
      )}
    </For>
    <h2 id="under-writes">Under 0.19 writes</h2>
    <p>
      On MySQL and MariaDB 0.19 writers keep writing while the new index is built and stop at the
      fence. On PostgreSQL they stop at the fence that opens the migration. SQLite runs the
      migration in one transaction and Redis fences 0.19 before it starts, so neither runs writers.
      The stall is the longest a 0.19 write waited before the fence.
    </p>
    <BenchChart
      title={`Migration time with 0.19 writers, ${largestScale.label.toLowerCase()}`}
      unit="s"
      decimals={2}
      series={[largestScale.label]}
      groups={seriesOf(migrationWritersGroups, largest)}
    />
    <BenchChart
      title={`Longest 0.19 write stall, ${largestScale.label.toLowerCase()}`}
      unit="ms"
      decimals={1}
      series={[largestScale.label]}
      groups={seriesOf(migrationStallGroups, largest)}
    />
    <KeyValueList
      title={`PostgreSQL at ${largestScale.label.toLowerCase()}`}
      items={postgresDetails()}
    />
    <h2 id="checks">Checks</h2>
    <p>Each run fails unless every check holds after the migration.</p>
    <FieldList title="Checks" items={checks()} proseNames />
    <h2 id="reproduce">Reproduce</h2>
    <p>
      From <a href={benchmarkSourceUrl("schema-migration")}>benchmarks/schema-migration</a>, with
      Docker running for PostgreSQL, MySQL, MariaDB and Redis. <code>--scale=</code> takes a comma
      separated list of scales. Each run writes its numbers to <code>results.md</code> and its log,
      with every slow statement, to <code>results/&lt;database&gt;.md</code>.
    </p>
    <Code lang="bash">{`
      pnpm --filter benchmark-schema-migration start:postgres
      pnpm --filter benchmark-schema-migration start:sqlite
      pnpm --filter benchmark-schema-migration start:mysql
      pnpm --filter benchmark-schema-migration start:mariadb
      pnpm --filter benchmark-schema-migration start:redis
    `}</Code>
  </>
);

export default Page;

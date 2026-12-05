import { FieldList, type FieldItem } from "../../../../components/FieldList.tsx";
import { type OptionCard, OptionCards } from "../../../../components/integrations/OptionCards.tsx";
import { siteHref } from "../../../../docs/href.ts";

export const meta = {
  title: "State adapters",
  description:
    "Where Queuert keeps chains, jobs and workers, and the StateAdapter interface every backend implements.",
};

const adapters: OptionCard[] = [
  {
    name: "PostgreSQL",
    status: { label: "recommended", tone: "accent" },
    pick: "Supports horizontal scaling and all Queuert features.",
    facts: [
      { label: "Package", value: "@queuert/postgres" },
      {
        label: "Clients",
        value: "pg · postgres.js · Bun SQL · Drizzle · Kysely · Prisma · Knex · MikroORM",
      },
      { label: "Locking", value: "FOR UPDATE SKIP LOCKED" },
    ],
    action: { label: "PostgreSQL state adapter", href: "/integrations/state-adapters/postgres/" },
  },
  {
    name: "SQLite",
    pick: "Suitable for local development, CLI tools, and embedded applications.",
    facts: [
      { label: "Package", value: "@queuert/sqlite" },
      {
        label: "Clients",
        value:
          "better-sqlite3 · node:sqlite · bun:sqlite · Bun SQL · Drizzle · Kysely · Prisma · Knex · MikroORM",
      },
      { label: "Locking", value: "single writer, writes serialized" },
    ],
    action: { label: "SQLite state adapter", href: "/integrations/state-adapters/sqlite/" },
  },
  {
    name: "MySQL / MariaDB",
    status: { label: "experimental", tone: "caution" },
    pick: "For applications whose data already lives in MySQL or MariaDB.",
    facts: [
      { label: "Package", value: "@queuert/mysql" },
      { label: "Clients", value: "mysql2" },
      { label: "Locking", value: "FOR UPDATE SKIP LOCKED" },
    ],
    action: { label: "MySQL / MariaDB state adapter", href: "/integrations/state-adapters/mysql/" },
  },
  {
    name: "Redis",
    status: { label: "experimental", tone: "caution" },
    pick: "Queuert's state on Redis or Redis Cluster, kept apart from your application data, which lives in another database.",
    facts: [
      { label: "Package", value: "@queuert/redis" },
      { label: "Clients", value: "ioredis · node-redis" },
      { label: "Locking", value: "optimistic, callbacks rerun on conflict" },
    ],
    action: { label: "Redis state adapter", href: "/integrations/state-adapters/redis/" },
  },
  {
    name: "In-process",
    status: { label: "built-in", tone: "default" },
    pick: "All state is held in memory and lost on process exit. For tests and single-process apps.",
    facts: [
      { label: "Package", value: "queuert" },
      { label: "Clients", value: "none" },
      { label: "Scope", value: "one process" },
    ],
    action: { label: "In-process state adapter", href: "/integrations/state-adapters/in-process/" },
  },
  {
    name: "Custom",
    pick: "A StateAdapter of your own, for another database engine.",
    facts: [
      { label: "Package", value: "your own" },
      { label: "Database", value: "any" },
      { label: "Checked by", value: "queuert/conformance" },
    ],
    action: { label: "Custom state adapter", href: "/integrations/state-adapters/custom/" },
  },
];

const members = (): FieldItem[] => [
  {
    name: "Transactions",
    description: (
      <>
        Run a callback in a transaction that commits on success and rolls back on error, tell which
        open transaction a context belongs to without a query, and run callbacks after the context's
        transaction commits or when it (or the savepoint the context belongs to) rolls back. The
        client and the worker register every side effect through these callbacks; see{" "}
        <a href={siteHref("/guides/tx-hooks/")}>Tx Hooks</a>.
      </>
    ),
    extra: ["withTransaction", "getTransaction", "onTransactionCommit", "onTransactionRollback"],
  },
  {
    name: "Creating and finishing jobs",
    description: (
      <>
        Create chain heads (a deduplicated match comes back marked <code>deduplicated</code>),
        complete a job with its output or continue it with a successor, return jobs to pending, move
        a blocked job's schedule, set chains' priorities, and delete chains.
      </>
    ),
    extra: [
      "createJobs",
      "continueJobs",
      "completeJobs",
      "rescheduleJobs",
      "setChainPriorities",
      "deleteChains",
    ],
  },
  {
    name: "Claiming work",
    description: (
      <>
        Claim due jobs of the given types for a worker with a live lease, skipping locked rows so no
        two callers get the same job, and report how long until the next pending job is due. A
        type's due jobs are claimed by <code>priority</code> from 5 down to -5, then oldest first.
        Within each priority only jobs due by now are read, and the claim locks only the jobs it
        returns.
      </>
    ),
    extra: ["startJobAttempts", "getStartAttemptDelayMs"],
  },
  {
    name: "Blockers",
    description: (
      <>
        Add blocker chains to jobs, read jobs' blockers, and move a completed chain's dependents to
        pending once all their blockers completed.
      </>
    ),
    extra: ["addJobsBlockers", "getJobsBlockers", "unblockJobs"],
  },
  {
    name: "Worker leases",
    description: (
      <>
        Register a worker with a lease, extend the lease while it is live, and delete the worker row
        on stop.
      </>
    ),
    extra: ["startWorker", "extendWorkerLease", "stopWorker"],
  },
  {
    name: "Reads",
    description: (
      <>
        The lookups, counts and paginated lists behind the client's read-only methods and the
        dashboard.
      </>
    ),
    extra: [
      "getChains",
      "getChainTails",
      "getJobs",
      "getWorkers",
      "getChainTypeNames",
      "getJobTypeNames",
      "countChains",
      "countJobs",
      "countWorkers",
      "countWorkerJobs",
      "listChains",
      "listJobs",
      "listChainJobs",
      "listBlockedJobs",
      "listWorkers",
      "listWorkerJobs",
    ],
  },
  {
    name: "Configuration and lifecycle",
    description: (
      <>
        <code>config</code> is how the adapter was configured, with defaults applied: the ID and
        limit settings used to generate and validate job and worker IDs and enforce the blocker
        limit. <code>close</code> releases internal resources and is idempotent;{" "}
        <code>[Symbol.asyncDispose]</code> calls it, so an adapter can be held with{" "}
        <code>await using</code>. On a <code>"sync"</code> adapter, <code>close</code> returns
        nothing and <code>[Symbol.dispose]</code> calls it, so it is held with <code>using</code>.
      </>
    ),
    extra: ["config", "close", "[Symbol.asyncDispose]", "[Symbol.dispose]"],
  },
];

const Page = () => (
  <>
    <p>
      State adapters abstract database operations for job persistence. They handle job creation,
      status transitions, attempt tracking, and queries. Every option below implements the same{" "}
      <code>StateAdapter</code> interface, which <code>createClient</code> and{" "}
      <code>createWorkerRunner</code> consume.
    </p>
    <OptionCards items={adapters} />

    <h2>The StateAdapter interface</h2>
    <p>
      <code>StateAdapter&lt;TTxContext, TJobId, TWorkerId, TMode&gt;</code> is exported from{" "}
      <code>queuert</code>. Its type parameters are the transaction context type, the job ID type,
      the worker ID type and the required mode, <code>"async"</code> or <code>"sync"</code>, which
      sets whether the methods return promises or plain values. Its members, by purpose:
    </p>
    <FieldList
      title="StateAdapter"
      actions={
        <a href={siteHref("/api/core/type-aliases/stateadapter/")} class="unstyled text-accent-fg">
          API reference →
        </a>
      }
      proseNames
      items={members()}
    />
    <p>
      Its <code>"sync"</code> mode,{" "}
      <code>{'StateAdapter<TTxContext, TJobId, TWorkerId, "sync">'}</code>, is for drivers that run
      statements synchronously: the same members, each returning its result directly, a{" "}
      <code>withTransaction</code> that runs a synchronous callback, <code>sync: true</code>, which
      tells Queuert the adapter's mode, and a <code>close</code> that returns nothing, with{" "}
      <code>[Symbol.dispose]</code> in place of <code>[Symbol.asyncDispose]</code>, so the adapter
      is held with <code>using</code>. <code>createClient</code> and <code>createWorkerRunner</code>{" "}
      follow the adapter's mode, so a client over it returns plain values; SQLite ships one, see{" "}
      <a href={siteHref("/integrations/state-adapters/sqlite/#synchronous-providers")}>
        SQLite synchronous providers
      </a>
      .
    </p>

    <h2>How adapters behave</h2>
    <ul>
      <li>
        <strong>Missing rows are not errors.</strong> An absent or already completed row is reported
        as <code>undefined</code> in the result position it belongs to, and the caller decides which
        error the user sees. Adapters still throw for driver errors and connection loss.
      </li>
      <li>
        <strong>Lookups return results in input order.</strong> Lookups by ID return one entry per
        requested ID, in input order.
      </li>
      <li>
        <strong>Constant round trips.</strong> The number of database operations a method executes
        does not depend on how many jobs it affects; array methods are batched, never looped.
      </li>
      <li>
        <strong>Writes are fenced.</strong> Worker writes need the <code>token</code> on the worker
        row; attempt-scoped writes need the job's <code>attemptToken</code>, which{" "}
        <code>startJobAttempts</code> sets anew on every claim.
      </li>
    </ul>

    <h2 id="write-fence">Write fence</h2>
    <p>
      Every insert, update or delete of a job, a blocker or a worker is fenced by the adapter's
      schema version. A breaking migration, such as <code>003_schema_v3</code>, removes the fence of
      older versions, so code older than the schema fails each write with{" "}
      <code>SchemaFencedError</code> and changes nothing, instead of corrupting state. Older workers
      report the error through <code>workerError</code> and keep retrying, so a rolling deployment
      replaces them without stopping them first. What the fence is differs by backend: see the Write
      fence section of each adapter's page.
    </p>

    <h2 id="testing-your-provider">Testing your provider</h2>
    <p>
      Each database-backed adapter package exports a <code>/conformance</code> entry, such as{" "}
      <code>@queuert/postgres/conformance</code>, that checks a provider you write: a function
      returns the cases, ready to run, which cover every case a state adapter must pass, the
      backend's concurrency cases and checks of the schema write fence. It takes a{" "}
      <code>createStateProvider</code> factory and a <code>withNonTransactionContext</code> that
      runs a callback with a context outside any transaction, and migrates the schema once, before
      the first case. An optional <code>withSavepoint</code> runs a callback in a savepoint of a
      transaction, opened the way your application opens one, and passes it the savepoint's context;
      when you give it, the cases check that <code>onTransactionCommit</code> and{" "}
      <code>onTransactionRollback</code> follow savepoints. Each case then builds its own adapter
      over a new provider from your factory, with the tables cleared, and closes both when it ends.
      The suite drives no test runner: your test file owns the database in its own hooks and
      registers one test per case, as each example does. A backend's page lists what its cases add.
    </p>

    <h2>Transaction context</h2>
    <p>
      The transaction context (<code>TTxContext</code>) represents an active transaction: the one
      your own database client opened and passed to <code>client.createChain</code> or a handler's{" "}
      <code>applyJobOutcome</code>, or one opened by <code>withTransaction</code>. Besides the
      transaction handle, it may carry the <code>txHooks</code> a provider registers commit and
      rollback callbacks on; mutating calls, a handler's <code>applyJobOutcome</code> and reads with{" "}
      <code>lock: "exclusive"</code> require every field of the context, and other reads take any
      part of it. Queuert itself opens transactions only for migrations, for the worker's
      registration, reclaims and stop, and in test helpers, never around job processing.
    </p>
  </>
);

export default Page;

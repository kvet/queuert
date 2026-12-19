import type { SchemaIndex, SchemaTable } from "./schema-types.ts";

const sameAsId = "same as id";

export const postgresTables: SchemaTable[] = [
  {
    name: "job",
    purpose: "Stores all job state.",
    columns: [
      {
        name: "id",
        type: "jobIdType (default: uuid)",
        primaryKey: true,
        description: "Job identifier",
      },
      { name: "type_name", type: "text", description: "Job type identifier" },
      {
        name: "chain_id",
        type: sameAsId,
        description: "The head job's id — every job in a chain points to the head",
      },
      {
        name: "chain_index",
        type: "integer",
        description: "Position in chain (0 for the head, incrementing for continuations)",
      },
      { name: "continued_to_id", type: sameAsId, description: "The next job's id in the chain" },
      { name: "input", type: "jsonb", description: "Job input data" },
      { name: "output", type: "jsonb", description: "Completion output (null until completed)" },
      {
        name: "status",
        type: "text",
        description: "blocked, pending, running or completed (CHECK-constrained)",
      },
      { name: "created_at", type: "timestamptz", description: "When the job was created" },
      {
        name: "scheduled_at",
        type: "timestamptz",
        description: "Earliest time the job can be acquired",
      },
      {
        name: "completed_at",
        type: "timestamptz",
        description: "When the job completed (null until completed)",
      },
      {
        name: "completed_by",
        type: "same as worker.id",
        description: "Worker ID that completed the job; null when the client completed it",
      },
      {
        name: "attempt",
        type: "integer",
        description: "Number of processing attempts (starts at 0)",
      },
      {
        name: "consecutive_failures",
        type: "integer",
        description:
          "Attempts in a row that failed or were reclaimed; 0 after any other outcome or a client reschedule",
      },
      {
        name: "last_attempt_at",
        type: "timestamptz",
        description: "When the last attempt that returned the job to pending ended",
      },
      {
        name: "last_attempt_error",
        type: "text",
        description: "Serialized error of the last attempt when it failed or was reclaimed",
      },
      {
        name: "last_reschedule_reason",
        type: "text",
        description: "Reason a handler or client gave for the last reschedule",
      },
      {
        name: "attempt_at",
        type: "timestamptz",
        description: "When the current attempt started (null when idle)",
      },
      {
        name: "attempt_by",
        type: "same as worker.id",
        description: "Worker ID holding the current attempt",
      },
      { name: "attempt_token", type: "uuid", description: "Token of the current attempt" },
      { name: "trace_context", type: "text", description: "W3C traceparent for this job" },
      {
        name: "chain_status",
        type: "text",
        head: true,
        description: "pending, running or completed (CHECK-constrained)",
      },
      {
        name: "chain_tail_id",
        type: sameAsId,
        head: true,
        description: "The id of the chain's tail, the job currently at its end",
      },
      {
        name: "chain_completed_at",
        type: "timestamptz",
        head: true,
        description: "When the chain completed (null until completed)",
      },
      {
        name: "chain_due_since",
        type: "timestamptz",
        head: true,
        description: "When the chain is due; a failed attempt's backoff leaves it unchanged",
      },
      {
        name: "chain_identity_key",
        type: "text",
        head: true,
        description: "Key for chain deduplication",
      },
      {
        name: "chain_trace_context",
        type: "text",
        head: true,
        description: "W3C traceparent for the chain",
      },
      {
        name: "blocking",
        type: "boolean",
        head: true,
        description:
          "Set once a job_blocker row references the chain and never cleared; the blocking filter also requires an existing job_blocker row",
      },
      {
        name: "blockers_remaining",
        type: "integer",
        description:
          "Number of the job's job_blocker rows whose blocker chain is not completed, kept up to date until the job completes",
      },
      {
        name: "priority",
        type: "smallint",
        description:
          "Priority of the job's chain, an integer from -5 to 5; higher is claimed first",
      },
    ],
  },
  {
    name: "job_blocker",
    purpose: "Tracks dependencies between jobs and chains. Each blocker slot is unique.",
    columns: [
      {
        name: "job_id",
        type: sameAsId,
        primaryKey: true,
        description: "The job that waits on the blocker chain",
      },
      {
        name: "blocked_by_chain_id",
        type: sameAsId,
        primaryKey: true,
        description: "Head job ID of the blocker chain",
      },
      {
        name: "index",
        type: "integer",
        primaryKey: true,
        description: "Position in the blockers array",
      },
      { name: "trace_context", type: "text", description: "W3C traceparent" },
    ],
  },
  {
    name: "worker",
    purpose: "Holds one row per worker, each with a lease.",
    columns: [
      { name: "started_at", type: "timestamptz", description: "When the worker started" },
      {
        name: "lease_until",
        type: "timestamptz",
        description: "Lease expiry — the worker is live while it is in the future",
      },
      {
        name: "token",
        type: "uuid",
        description: "Identifies this registration, new on every insert",
      },
      {
        name: "concurrency",
        type: "integer",
        description: "Most attempts the worker runs at once",
      },
      {
        name: "id",
        type: "workerIdType (default: uuid)",
        primaryKey: true,
        description: "Worker ID, the worker runner's workerId",
      },
      { name: "type_names", type: "text[]", description: "Job types the worker processes" },
    ],
  },
  {
    name: "migration",
    purpose: "Tracks applied schema migrations.",
    columns: [
      {
        name: "name",
        type: "text",
        description: "Migration identifier (e.g., 001_schema_v1)",
      },
      { name: "applied_at", type: "timestamptz", description: "When the migration was applied" },
    ],
  },
  {
    name: "migration_lock",
    purpose:
      "Holds a single-row lease that gives migrateToLatest() cross-process mutual exclusion.",
    columns: [
      { name: "id", type: "integer", description: "Always 1 (single-row constraint)" },
      { name: "locked_by", type: "text", description: "Owner id of the current migration run" },
      {
        name: "locked_until",
        type: "timestamptz",
        description: "Lease expiry (heartbeat-extended)",
      },
    ],
  },
  {
    name: "identity_key",
    purpose:
      "One row per deduplication key a create has locked. A create upserts its keys' rows before anything else, so creates under one key take turns, and deleting the last chain with the key deletes its row.",
    columns: [
      { name: "key", type: "text", primaryKey: true, description: "The deduplication key" },
    ],
  },
  {
    name: "schema_fence_v<N>",
    purpose:
      "Always empty; one per schema version N whose code may write. Every insert or update of a job, blocker, worker or identity key references its version's table, and a breaking migration drops the older ones.",
    columns: [{ name: "id", type: "integer", primaryKey: true, description: "Never written" }],
  },
];

export const postgresIndexes: SchemaIndex[] = [
  {
    name: "chain_identity_idx",
    table: "job",
    definition:
      "(chain_identity_key, created_at DESC) WHERE chain_identity_key IS NOT NULL AND chain_index = 0",
    purpose: "Deduplication lookup",
  },
  {
    name: "chain_index_idx",
    table: "job",
    definition: "UNIQUE (chain_id, chain_index) WHERE chain_index > 0",
    purpose: "Chain position uniqueness",
  },
  {
    name: "job_idx",
    table: "job",
    definition: "(type_name, created_at)",
    purpose: "All jobs by type and time",
  },
  {
    name: "job_pending_idx",
    table: "job",
    definition: "(type_name, priority, scheduled_at) WHERE status = 'pending'",
    purpose: "Job acquisition by priority, pending job listing, due counts and the next due time",
  },
  {
    name: "job_blocked_idx",
    table: "job",
    definition: "(type_name, scheduled_at) WHERE status = 'blocked'",
    purpose: "Blocked job listing",
  },
  {
    name: "job_running_idx",
    table: "job",
    definition: "(type_name, attempt_at) WHERE status = 'running'",
    purpose: "Running job listing",
  },
  {
    name: "job_attempt_by_idx",
    table: "job",
    definition: "(attempt_by, attempt_at) WHERE status = 'running'",
    purpose: "Worker job listing and running job counts",
  },
  {
    name: "job_completed_idx",
    table: "job",
    definition: "(type_name, completed_at) WHERE status = 'completed'",
    purpose: "Completed job listing",
  },
  {
    name: "job_failing_idx",
    table: "job",
    definition: "(type_name, created_at) WHERE consecutive_failures > 0",
    purpose: "Jobs whose last attempt failed, for failing job listing and counts",
  },
  {
    name: "chain_idx",
    table: "job",
    definition: "(type_name, created_at) WHERE chain_index = 0",
    purpose: "Chains by type and time",
  },
  {
    name: "chain_pending_idx",
    table: "job",
    definition: "(type_name, created_at) WHERE chain_index = 0 AND chain_status = 'pending'",
    purpose: "Pending chain listing",
  },
  {
    name: "chain_running_idx",
    table: "job",
    definition: "(type_name, created_at) WHERE chain_index = 0 AND chain_status = 'running'",
    purpose: "Running chain listing",
  },
  {
    name: "chain_due_idx",
    table: "job",
    definition:
      "(type_name, chain_due_since) WHERE chain_index = 0 AND chain_status <> 'completed'",
    purpose: "Overdue chain listing and counts",
  },
  {
    name: "chain_completed_idx",
    table: "job",
    definition:
      "(type_name, chain_completed_at) WHERE chain_index = 0 AND chain_status = 'completed'",
    purpose: "Completed chain listing",
  },
  {
    name: "chain_blocking_idx",
    table: "job",
    definition: "(type_name, created_at) WHERE chain_index = 0 AND blocking",
    purpose: "Listing chains a job references as a blocker",
  },
  {
    name: "job_blocker_chain_idx",
    table: "job_blocker",
    definition: "(blocked_by_chain_id)",
    purpose: "Blocker resolution",
  },
  {
    name: "worker_idx",
    table: "worker",
    definition: "(started_at)",
    purpose: "Worker listing",
  },
];

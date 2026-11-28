import type { BaseJobTypeDefinitions } from "../job-types/job-type.ts";
import type { JobTypeNames } from "../job-types/job-types.resolvers.ts";

/**
 * A worker: one row in the `worker` table, live while its lease is.
 *
 * @typeParam TWorkerId - The worker ID type (e.g. `string` or `UUID`)
 * @typeParam TJobTypeName - The job type names the worker can process
 */
export type Worker<TWorkerId, TJobTypeName extends string> = {
  /** The worker ID, kept across restarts of the same worker runner. */
  id: TWorkerId;
  /** Job types the worker processes. */
  typeNames: TJobTypeName[];
  /** Most attempts the worker runs at once. */
  concurrency: number;
  /** When the worker registered. */
  startedAt: Date;
  /** When the lease ends unless renewed. */
  leaseUntil: Date;
  /** Whether the lease had ended in database time when the worker was read. */
  expired: boolean;
};

/**
 * The workers `listWorkers` and `countWorkers` match: optionally those that process `typeName`, and
 * with `expired`, those whose lease had or had not ended in database time.
 */
export type WorkerFilter<TJobTypeDefinitions extends BaseJobTypeDefinitions> = {
  typeName?: JobTypeNames<TJobTypeDefinitions>;
  expired?: boolean;
};

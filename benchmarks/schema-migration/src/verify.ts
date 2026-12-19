import { isDeepStrictEqual } from "node:util";

import { SchemaFencedError } from "queuert-schema-v2";

import type { Seed } from "./seed.ts";

export type MigratedJob = {
  typeName: string;
  chainId: string;
  chainIndex: number;
  continuedToId: string | null;
  input: unknown;
  output: unknown;
  status: string;
  createdAt: Date;
  scheduledAt: Date;
  completedAt: Date | null;
  completedBy: string | null;
  attempt: number;
  consecutiveFailures: number;
  lastAttemptAt: Date | null;
  lastAttemptError: string | null;
  lastRescheduleReason: string | null;
  attemptAt: Date | null;
  attemptBy: string | null;
  attemptToken: string | null;
  traceContext: string | null;
  priority: number;
  chain: {
    status: string;
    completedAt: Date | null;
    identityKey: string | null;
    traceContext: string | null;
  };
};

export type ReadJobs = (jobIds: string[]) => Promise<(MigratedJob | undefined)[]>;

export type ReadBlockers = (jobIds: string[]) => Promise<{ id: string }[][]>;

export type Check = { name: string; violations: number };

const batchSize = 500;

export const createFailures = () => {
  const failures = new Map<string, { count: number; examples: string[] }>();
  let compared = 0;
  return {
    compared: () => {
      compared++;
    },
    fail: (field: string, id: string, actual: unknown, expected: unknown) => {
      const entry = failures.get(field) ?? { count: 0, examples: [] };
      entry.count++;
      if (entry.examples.length < 3) {
        entry.examples.push(`${id}: ${JSON.stringify(actual)} != ${JSON.stringify(expected)}`);
      }
      failures.set(field, entry);
    },
    checks: (): Check[] => [
      { name: `${compared} values compared`, violations: 0 },
      ...[...failures].map(([name, { count, examples }]) => ({
        name: `${name} (${examples.join("; ")})`,
        violations: count,
      })),
    ],
  };
};

const time = (date: Date | null) => (date === null ? null : date.getTime());

/**
 * The statuses 003 may give a job: a blocked job scheduled later than the migration ran becomes
 * `pending`, so a blocked job scheduled before now may be either; every other status stays.
 */
export const migratedJobStatuses = (job: { status: string; scheduledAt: Date }): string[] => {
  if (job.status !== "blocked") return [job.status];
  return job.scheduledAt.getTime() > Date.now() ? ["pending"] : ["blocked", "pending"];
};

/**
 * The statuses 003 may give a chain: `completed` stays, a chain whose tail is its head with no
 * attempt started and that is `pending` after the migration is `pending`, and the rest are
 * `running`.
 */
export const migratedChainStatuses = (
  status: string,
  tail: { status: string; scheduledAt: Date; chainIndex: number; attempt: number },
): string[] => {
  if (status === "completed") return ["completed"];
  if (tail.chainIndex > 0 || tail.attempt > 0) return ["running"];
  return [
    ...new Set(
      migratedJobStatuses(tail).map((tailStatus) =>
        tailStatus === "pending" ? "pending" : "running",
      ),
    ),
  ];
};

/**
 * Reads every seeded job back through the current adapter and compares it with the schema v2 dump:
 * every field must be unchanged, the priority 003 adds must be 0, and each chain's status must be
 * one of those {@link migratedChainStatuses} derives from its tail.
 */
export const verifySeedReadback = async ({
  readJobs,
  readBlockers,
  seed,
}: {
  readJobs: ReadJobs;
  readBlockers: ReadBlockers;
  seed: Seed;
}): Promise<Check[]> => {
  const { dump, offsetMs } = seed;
  const chains = new Map(dump.chains.map((chain) => [chain.id, chain]));
  const tails = new Map<string, (typeof dump.jobs)[number]>();
  for (const job of dump.jobs) {
    if (job.chainIndex >= (tails.get(job.chainId)?.chainIndex ?? -1)) tails.set(job.chainId, job);
  }
  const shifted = (date: Date | null) => (date === null ? null : date.getTime() + offsetMs);
  const { compared, fail, checks } = createFailures();
  for (let start = 0; start < dump.jobs.length; start += batchSize) {
    const expectedJobs = dump.jobs.slice(start, start + batchSize);
    const actualJobs = await readJobs(expectedJobs.map(({ id }) => id));
    for (const [index, expected] of expectedJobs.entries()) {
      const actual = actualJobs[index];
      if (actual === undefined) {
        fail("job missing", expected.id, undefined, expected.status);
        continue;
      }
      const chain = chains.get(expected.chainId)!;
      const compare = (field: string, actualValue: unknown, expectedValue: unknown) => {
        compared();
        if (!isDeepStrictEqual(actualValue, expectedValue)) {
          fail(field, expected.id, actualValue, expectedValue);
        }
      };
      compare("typeName", actual.typeName, expected.typeName);
      compare("chainId", actual.chainId, expected.chainId);
      compare("chainIndex", actual.chainIndex, expected.chainIndex);
      compare("continuedToId", actual.continuedToId, expected.continuedToId);
      compare("input", actual.input, expected.input);
      compare("output", actual.output, expected.output);
      compare(
        "status",
        actual.status,
        migratedJobStatuses({
          status: expected.status,
          scheduledAt: new Date(shifted(expected.scheduledAt)!),
        }).find((status) => status === actual.status) ?? expected.status,
      );
      compare("createdAt", time(actual.createdAt), shifted(expected.createdAt));
      compare("scheduledAt", time(actual.scheduledAt), shifted(expected.scheduledAt));
      compare("completedAt", time(actual.completedAt), shifted(expected.completedAt));
      compare("completedBy", actual.completedBy, expected.completedBy);
      compare("attempt", actual.attempt, expected.attempt);
      compare("consecutiveFailures", actual.consecutiveFailures, expected.consecutiveFailures);
      compare("lastAttemptAt", time(actual.lastAttemptAt), shifted(expected.lastAttemptAt));
      compare("lastAttemptError", actual.lastAttemptError, expected.lastAttemptError);
      compare("lastRescheduleReason", actual.lastRescheduleReason, expected.lastRescheduleReason);
      compare("attemptAt", time(actual.attemptAt), shifted(expected.attemptAt));
      compare("attemptBy", actual.attemptBy, expected.attemptBy);
      compare("attemptToken", actual.attemptToken, expected.attemptToken);
      compare("traceContext", actual.traceContext, expected.traceContext);
      compare("priority", actual.priority, 0);
      compare(
        "chain.status",
        actual.chain.status,
        migratedChainStatuses(chain.status, {
          ...tails.get(expected.chainId)!,
          scheduledAt: new Date(shifted(tails.get(expected.chainId)!.scheduledAt)!),
        }).find((status) => status === actual.chain.status) ?? chain.status,
      );
      compare("chain.completedAt", time(actual.chain.completedAt), shifted(chain.completedAt));
      compare("chain.identityKey", actual.chain.identityKey, chain.deduplicationKey);
      compare("chain.traceContext", actual.chain.traceContext, chain.traceContext);
    }
  }
  const blockerChainIds = new Map<string, string[]>();
  for (const { jobId, blockedByChainId } of dump.blockers) {
    blockerChainIds.set(jobId, [...(blockerChainIds.get(jobId) ?? []), blockedByChainId]);
  }
  const blockedJobIds = [...blockerChainIds.keys()];
  for (let start = 0; start < blockedJobIds.length; start += batchSize) {
    const jobIds = blockedJobIds.slice(start, start + batchSize);
    const actualBlockers = await readBlockers(jobIds);
    for (const [index, jobId] of jobIds.entries()) {
      const actual = actualBlockers[index].map(({ id }) => id).toSorted();
      const expected = blockerChainIds.get(jobId)!.toSorted();
      compared();
      if (!isDeepStrictEqual(actual, expected)) fail("blockers", jobId, actual, expected);
    }
  }
  return checks();
};

/**
 * Whether 003 rejected a schema v2 write: with its `SchemaFencedError`, or with the missing
 * `chain_deduplication_key` column, which 003 renames in the transaction that swaps the fence.
 */
export const isRejectedByV3 = (error: unknown): boolean =>
  error instanceof SchemaFencedError || String(error).includes("chain_deduplication_key");

/** After 003, a schema v2 write must be rejected and a current write must not. */
export const verifyFence = async ({
  legacyWrite,
  currentWrite,
}: {
  legacyWrite: () => Promise<unknown>;
  currentWrite: () => Promise<unknown>;
}): Promise<Check[]> => {
  const legacyError = await legacyWrite().then(
    () => undefined,
    (error: unknown) => error,
  );
  const currentError = await currentWrite().then(
    () => undefined,
    (error: unknown) => error,
  );
  return [
    {
      name: `schema v2 write not fenced (${String(legacyError)})`,
      violations: isRejectedByV3(legacyError) ? 0 : 1,
    },
    {
      name: `current write failed (${String(currentError)})`,
      violations: currentError === undefined ? 0 : 1,
    },
  ];
};

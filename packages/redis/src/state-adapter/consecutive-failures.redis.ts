import type { RedisStateProvider } from "../state-provider/state-provider.redis.ts";
import { rewriteJobRecords } from "./rewrite-job-records.redis.ts";
import type { IndexedJob, RedisSchema } from "./state-schema.redis.ts";

export const rewriteConsecutiveFailures = async ({
  stateProvider,
  schema,
  assertLockHeld,
}: {
  stateProvider: RedisStateProvider;
  schema: RedisSchema;
  assertLockHeld: () => void;
}): Promise<void> =>
  rewriteJobRecords({
    stateProvider,
    schema,
    assertLockHeld,
    setOf: (typeName) => schema.keys.jobs("createdAt", "all", typeName),
    rewrite: (decoded) => {
      if ("consecutiveFailures" in decoded) return undefined;
      const job = {
        ...decoded,
        consecutiveFailures: (decoded.lastAttemptError ?? null) === null ? 0 : 1,
      } as unknown as IndexedJob;
      const indexed = new Set(
        schema
          .jobIndexEntries({ ...job, consecutiveFailures: 0 })
          .zsets.map(([indexKey, member]) => `${indexKey}\n${member}`),
      );
      return {
        record: job,
        zadds:
          job.consecutiveFailures > 0
            ? schema
                .jobIndexEntries(job)
                .zsets.filter(([indexKey, member]) => !indexed.has(`${indexKey}\n${member}`))
                .map(([indexKey, member, score]) => [indexKey, score, member])
            : [],
      };
    },
  });

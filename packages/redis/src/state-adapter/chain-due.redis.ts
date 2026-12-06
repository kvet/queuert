import type { RedisStateProvider } from "../state-provider/state-provider.redis.ts";
import { rewriteJobRecords } from "./rewrite-job-records.redis.ts";
import type { IndexedJob, RedisSchema } from "./state-schema.redis.ts";

const legacyDueSince = (head: IndexedJob & { attempt?: number }): number =>
  (head.status === "pending" || head.status === "blocked") &&
  (head.attempt ?? 0) === 0 &&
  (head.blockers ?? []).length === 0
    ? head.scheduledAt
    : head.createdAt;

export const backfillChainDueSince = async ({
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
    typeNames: schema.keys.chainTypeNames,
    setOf: (typeName) => schema.keys.chains("createdAt", "running", typeName),
    rewrite: (decoded) => {
      const head = decoded as unknown as IndexedJob & { attempt?: number };
      if ((head.chainDueSince ?? null) !== null || head.chainStatus !== "running") return undefined;
      const dated: IndexedJob = { ...head, chainDueSince: legacyDueSince(head) };
      const blockers = head.blockers ?? [];
      const indexed = new Set(
        schema
          .jobIndexEntries({ ...head, blockers, chainDueSince: null })
          .zsets.map(([indexKey, member]) => `${indexKey}\n${member}`),
      );
      return {
        record: dated,
        zadds: schema
          .jobIndexEntries({ ...dated, blockers })
          .zsets.filter(([indexKey, member]) => !indexed.has(`${indexKey}\n${member}`))
          .map(([indexKey, member, score]) => [indexKey, score, member]),
      };
    },
  });

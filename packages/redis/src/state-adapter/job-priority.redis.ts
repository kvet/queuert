import type { RedisStateProvider } from "../state-provider/state-provider.redis.ts";
import { listJobTypeNames, rewriteJobRecords } from "./rewrite-job-records.redis.ts";
import type { RedisSchema } from "./state-schema.redis.ts";

const MOVE_DUE_SCRIPT = `
if redis.call('EXISTS', KEYS[1]) == 0 then
  return 0
end
if redis.call('EXISTS', KEYS[2]) == 0 then
  redis.call('RENAME', KEYS[1], KEYS[2])
else
  redis.call('ZUNIONSTORE', KEYS[2], 2, KEYS[2], KEYS[1], 'AGGREGATE', 'MAX')
  redis.call('DEL', KEYS[1])
end
return 1
`;

export const movePendingToDefaultPriority = async ({
  stateProvider,
  schema,
  assertLockHeld,
}: {
  stateProvider: RedisStateProvider;
  schema: RedisSchema;
  assertLockHeld: () => void;
}): Promise<void> => {
  const { keyPrefix } = schema;
  const stagedKey = `${keyPrefix}due-staged`;
  const typeNames = await listJobTypeNames({ stateProvider, schema });
  const staged =
    (await stateProvider.eval("return redis.call('EXISTS', KEYS[1])", [stagedKey], [])) === 1;
  if (!staged) {
    for (const typeName of typeNames) {
      assertLockHeld();
      await stateProvider.eval(
        "return redis.call('DEL', KEYS[1])",
        [`${keyPrefix}due:${typeName}`],
        [],
      );
      await stateProvider.eval(
        MOVE_DUE_SCRIPT,
        [
          schema.keys.jobs("scheduledAt", "pending", typeName),
          `${keyPrefix}due-staging:${typeName}`,
        ],
        [],
      );
    }
    await stateProvider.eval("return redis.call('SET', KEYS[1], '1')", [stagedKey], []);
  }
  for (const typeName of typeNames) {
    assertLockHeld();
    await stateProvider.eval(
      MOVE_DUE_SCRIPT,
      [`${keyPrefix}due-staging:${typeName}`, schema.keys.due(typeName, 0)],
      [],
    );
  }
};

export const clearDueStaged = async ({
  stateProvider,
  schema,
}: {
  stateProvider: RedisStateProvider;
  schema: RedisSchema;
}): Promise<void> => {
  await stateProvider.eval(
    "return redis.call('DEL', KEYS[1])",
    [`${schema.keyPrefix}due-staged`],
    [],
  );
};

export const rewriteJobPriorities = async ({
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
    rewrite: ({ seq: _seq, ...decoded }) =>
      "priority" in decoded ? undefined : { record: { ...decoded, priority: 0 }, zadds: [] },
  });

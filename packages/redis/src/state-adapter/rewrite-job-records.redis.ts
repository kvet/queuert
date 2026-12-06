import type { RedisStateProvider } from "../state-provider/state-provider.redis.ts";
import { decodeRecord, encodeRecord } from "./redis-transaction.ts";
import { type RedisSchema, opaqueRecordFields } from "./state-schema.redis.ts";

const SCAN_JOBS_SCRIPT = `
local result = redis.call('ZSCAN', ARGV[1], ARGV[2], 'COUNT', ARGV[3])
local reply = { result[1] }
for index = 1, #result[2], 2 do
  local key = ARGV[4] .. result[2][index]
  local fields = redis.call('HMGET', key, 'v', 'd', 'u')
  table.insert(reply, key)
  table.insert(reply, fields[1] or false)
  table.insert(reply, fields[2] or false)
  table.insert(reply, fields[3] or false)
end
return reply
`;

const WRITE_JOBS_SCRIPT = `
local version = redis.call('INCR', KEYS[1])
local index = 1
while index <= #ARGV do
  local key, scanned, data, opaque = ARGV[index], ARGV[index + 1], ARGV[index + 2], ARGV[index + 3]
  local zaddsStart = index + 5
  index = zaddsStart + tonumber(ARGV[index + 4]) * 3
  if redis.call('HGET', key, 'v') == scanned then
    redis.call('HSET', key, 'v', version, 'd', data)
    if opaque == '' then
      redis.call('HDEL', key, 'u')
    else
      redis.call('HSET', key, 'u', opaque)
    end
    for zadd = zaddsStart, index - 1, 3 do
      redis.call('ZADD', ARGV[zadd], ARGV[zadd + 1], ARGV[zadd + 2])
    end
  end
end
return 1
`;

export const listJobTypeNames = async ({
  stateProvider,
  schema,
  typeNames = schema.keys.jobTypeNames,
}: {
  stateProvider: RedisStateProvider;
  schema: RedisSchema;
  typeNames?: string;
}): Promise<string[]> =>
  (await stateProvider.eval("return redis.call('HKEYS', KEYS[1])", [typeNames], [])) as string[];

/**
 * Rewrites every job record in batches of 500, each written in one script that skips records
 * changed since they were scanned. The records are read from `setOf` each type name in the
 * `typeNames` hash. `rewrite` returns the next record and the index entries to add, or `undefined`
 * to leave the record as it is.
 */
export const rewriteJobRecords = async ({
  stateProvider,
  schema,
  assertLockHeld,
  typeNames = schema.keys.jobTypeNames,
  setOf,
  rewrite,
}: {
  stateProvider: RedisStateProvider;
  schema: RedisSchema;
  assertLockHeld: () => void;
  typeNames?: string;
  setOf: (typeName: string) => string;
  rewrite: (
    record: Record<string, unknown>,
  ) => { record: Record<string, unknown>; zadds: [string, number, string][] } | undefined;
}): Promise<void> => {
  const { keys } = schema;
  for (const typeName of await listJobTypeNames({ stateProvider, schema, typeNames })) {
    let cursor = "0";
    do {
      assertLockHeld();
      const [next, ...fields] = (await stateProvider.eval(
        SCAN_JOBS_SCRIPT,
        [keys.sequence],
        [setOf(typeName), cursor, "500", keys.job("")],
      )) as (string | null)[];
      cursor = next!;
      const writes: string[] = [];
      for (let index = 0; index < fields.length; index += 4) {
        const [key, version, data, opaque] = fields.slice(index, index + 4);
        if (version === null || data === null) continue;
        const rewritten = rewrite(decodeRecord(data, opaque) as Record<string, unknown>);
        if (rewritten === undefined) continue;
        const [nextData, nextOpaque] = encodeRecord(rewritten.record, opaqueRecordFields);
        writes.push(
          key!,
          version,
          nextData,
          nextOpaque ?? "",
          String(rewritten.zadds.length),
          ...rewritten.zadds.flatMap(([indexKey, score, member]) => [
            indexKey,
            String(score),
            member,
          ]),
        );
      }
      if (writes.length > 0) {
        await stateProvider.eval(WRITE_JOBS_SCRIPT, [keys.sequence], writes);
      }
    } while (cursor !== "0");
  }
};

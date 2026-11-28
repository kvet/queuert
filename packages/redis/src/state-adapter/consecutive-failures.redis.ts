import type { RedisStateProvider } from "../state-provider/state-provider.redis.ts";
import { decodeRecord, encodeRecord } from "./redis-transaction.ts";
import { type IndexedJob, type RedisSchema, opaqueRecordFields } from "./state-schema.redis.ts";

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

export const rewriteConsecutiveFailures = async ({
  stateProvider,
  schema,
  assertLockHeld,
}: {
  stateProvider: RedisStateProvider;
  schema: RedisSchema;
  assertLockHeld: () => void;
}): Promise<void> => {
  const { keys } = schema;
  const typeNames = (await stateProvider.eval(
    "return redis.call('HKEYS', KEYS[1])",
    [keys.jobTypeNames],
    [],
  )) as string[];
  for (const typeName of typeNames) {
    let cursor = "0";
    do {
      assertLockHeld();
      const [next, ...fields] = (await stateProvider.eval(
        SCAN_JOBS_SCRIPT,
        [keys.sequence],
        [keys.jobs("createdAt", "all", typeName), cursor, "500", keys.job("")],
      )) as (string | null)[];
      cursor = next!;
      const writes: string[] = [];
      for (let index = 0; index < fields.length; index += 4) {
        const [key, version, data, opaque] = fields.slice(index, index + 4);
        if (version === null || data === null) continue;
        const decoded = decodeRecord(data, opaque) as Record<string, unknown>;
        if ("consecutiveFailures" in decoded) continue;
        const job = {
          ...decoded,
          consecutiveFailures: (decoded.lastAttemptError ?? null) === null ? 0 : 1,
        } as unknown as IndexedJob;
        const [nextData, nextOpaque] = encodeRecord(job, opaqueRecordFields);
        const zadds: string[] = [];
        if (job.consecutiveFailures > 0) {
          const indexed = new Set(
            schema
              .jobIndexEntries({ ...job, consecutiveFailures: 0 })
              .zsets.map(([indexKey, member]) => `${indexKey}\n${member}`),
          );
          for (const [indexKey, member, score] of schema.jobIndexEntries(job).zsets) {
            if (!indexed.has(`${indexKey}\n${member}`)) zadds.push(indexKey, String(score), member);
          }
        }
        writes.push(key!, version, nextData, nextOpaque ?? "", String(zadds.length / 3), ...zadds);
      }
      if (writes.length > 0) {
        await stateProvider.eval(WRITE_JOBS_SCRIPT, [keys.sequence], writes);
      }
    } while (cursor !== "0");
  }
};

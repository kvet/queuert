import { FENCE_LUA } from "./redis-transaction.ts";
import { indexTransitionLua, keyLua } from "./schema-lua.ts";
import { placeholder, symbolicSchema } from "./state-schema.redis.ts";

const { keys } = symbolicSchema;

const claimIndexMovesLua = indexTransitionLua({
  definitions: symbolicSchema.jobIndexes,
  record: "job",
  changed: ["status", "attempt", "attemptAt", "attemptBy", "attemptToken"],
  nonNull: [
    "id",
    "typeName",
    "chainId",
    "chainIndex",
    "priority",
    "createdAt",
    "scheduledAt",
    "attemptAt",
    "attemptBy",
  ],
  before: { status: "pending", attemptAt: null, attemptBy: null },
  after: { status: "running" },
});

const keyOf = (build: (field: string) => string, variable: string): string =>
  keyLua(build(placeholder("value")), { value: variable });

const dueKeyLua = keyLua(keys.due(placeholder("typeName"), placeholder("priority")), {
  typeName: "typeName",
  priority: "priority",
});

export const CLAIM_SCRIPT: string = `
local args = cjson.decode(ARGV[1])
local prefix = args.prefix
local claimKey = ${keyOf(keys.claim, "args.attemptTokens[1]")}
local previous = redis.call('GET', claimKey)
if previous then
  return cjson.decode(previous)
end
${FENCE_LUA("args.fenceKey", "args.fenceVersion")}
local workerData = redis.call('HGET', ${keyOf(keys.worker, "args.workerId")}, 'd')
if not workerData then
  return {}
end
local worker = cjson.decode(workerData)
local serverTime = redis.call('TIME')
local serverNowMs = tonumber(serverTime[1]) * 1000 + math.floor(tonumber(serverTime[2]) / 1000)
if worker.token ~= args.workerToken or worker.leaseUntil <= serverNowMs then
  return {}
end

local batches = {}
for typeName, batchLimit in pairs(args.batchLimits) do
  local typeLimit = args.limit * batchLimit
  local pageSize = typeLimit + args.lockedSlack
  local candidates = {}
  local scanned = 0
  local dueKeys = {}
  for index, priority in ipairs(args.priorityLevels) do
    dueKeys[index] = ${dueKeyLua}
  end
  local pending = redis.call('EXISTS', unpack(dueKeys)) > 0
  for index, priority in ipairs(args.priorityLevels) do
    if not pending or #candidates >= typeLimit or scanned >= args.scanCap then
      break
    end
    local dueKey = dueKeys[index]
    local offset = 0
    while #candidates < typeLimit and scanned < args.scanCap do
      local due = redis.call(
        'ZRANGEBYSCORE', dueKey, '-inf', args.now, 'WITHSCORES', 'LIMIT', offset, pageSize
      )
      scanned = scanned + #due / 2
      for index = 1, #due, 2 do
        local id = due[index]
        if redis.call('EXISTS', ${keyOf(keys.jobLock, "id")}) == 0 then
          table.insert(
            candidates,
            { id = id, score = tonumber(due[index + 1]), priority = priority }
          )
          if #candidates >= typeLimit then
            break
          end
        end
      end
      if #due < pageSize * 2 then
        break
      end
      offset = offset + pageSize
    end
  end
  for first = 1, #candidates, batchLimit do
    local batch = {
      id = candidates[first].id,
      score = candidates[first].score,
      priority = candidates[first].priority,
      jobs = {},
    }
    for index = first, math.min(first + batchLimit - 1, #candidates) do
      table.insert(batch.jobs, candidates[index])
    end
    table.insert(batches, batch)
  end
end
table.sort(batches, function(a, b)
  if a.priority ~= b.priority then
    return a.priority > b.priority
  end
  if a.score ~= b.score then
    return a.score < b.score
  end
  return a.id < b.id
end)

local version = nil
local claimed = {}
local claimedCount = 0
for batchIndex = 1, math.min(#batches, args.limit) do
  for _, candidate in ipairs(batches[batchIndex].jobs) do
    local id = candidate.id
    local jobKey = ${keyOf(keys.job, "id")}
    local data = redis.call('HGET', jobKey, 'd')
    if data then
      local job = cjson.decode(data)
      if job.status == 'pending' then
        version = version or redis.call('INCR', KEYS[1])
        job.status = 'running'
        job.attempt = job.attempt + 1
        job.attemptAt = args.now
        job.attemptBy = args.workerId
        claimedCount = claimedCount + 1
        job.attemptToken = args.attemptTokens[claimedCount]
        local encoded = cjson.encode(job)
        redis.call('HSET', jobKey, 'v', version, 'd', encoded)
${claimIndexMovesLua}
        table.insert(claimed, encoded)
        table.insert(claimed, redis.call('HGET', jobKey, 'u') or false)
        if job.chainId == id then
          table.insert(claimed, false)
          table.insert(claimed, false)
        else
          local headKey = ${keyOf(keys.job, "job.chainId")}
          table.insert(claimed, redis.call('HGET', headKey, 'd') or false)
          table.insert(claimed, redis.call('HGET', headKey, 'u') or false)
        end
      end
    end
  end
end
if #claimed > 0 then
  redis.call('SET', claimKey, cjson.encode(claimed), 'PX', args.replayTtlMs)
end
return claimed
`;

import { randomUUID } from "node:crypto";

import { createRedisStateAdapter } from "@queuert/redis";
import { createRedisStateAdapter as createLegacyRedisStateAdapter } from "@queuert/redis-schema-v2";
import { loadStateDump } from "@queuert/redis-schema-v2/conformance-internal";
import { RedisContainer } from "@testcontainers/redis";
import { createIoredisStateProvider } from "example-redis-state-ioredis/provider";
import { Redis } from "ioredis";

import {
  assertLegacyCore,
  createLog,
  createMeasured,
  datasetCells,
  scaleLabel,
  seconds,
  seedsFor,
  tableSpecs,
  writeMigrationResults,
} from "./results.ts";
import { createIoredisStateProvider as createLegacyIoredisStateProvider } from "./schema-v2/provider.ioredis.ts";
import { type Seed, parseScales } from "./seed.ts";
import { verifyFence, verifySeedReadback } from "./verify.ts";

assertLegacyCore("@queuert/redis-schema-v2");

const scales = parseScales();
const log = createLog("Redis", "Redis 8, ioredis");
const { report } = log;
const { measured, set } = createMeasured();

console.log("\nStarting Redis container...");
const container = await new RedisContainer("redis:8")
  .withExposedPorts(6379)
  .withResourcesQuota({ memory: 4, cpu: 4 })
  .start();
const client = new Redis(container.getConnectionUrl());

const run = async (seed: Seed) => {
  await client.flushall();
  const legacyProvider = createLegacyIoredisStateProvider({ client });
  const legacyAdapter = createLegacyRedisStateAdapter({ stateProvider: legacyProvider });
  await legacyAdapter.migrateToLatest();
  const loadStart = performance.now();
  await loadStateDump(legacyProvider, seed.dump, { offsetMs: seed.offsetMs });
  const memory = /used_memory_human:(\S+)/.exec(await client.info("memory"))?.[1];
  report(
    `  ${scaleLabel(seed.scale)}: loaded as schema v2 in ${seconds(performance.now() - loadStart)}s, ${await client.dbsize()} keys, ${memory}`,
  );

  const base = createIoredisStateProvider({ client });
  const marks: { moveStart?: number; rewriteStart?: number } = {};
  const stateAdapter = createRedisStateAdapter({
    stateProvider: {
      ...base,
      eval: async (script, keys, args) => {
        if (marks.moveStart === undefined && script.includes("SISMEMBER', KEYS[1], '3'")) {
          marks.moveStart = performance.now();
        }
        if (marks.rewriteStart === undefined && script.includes("ZSCAN")) {
          marks.rewriteStart = performance.now();
        }
        return base.eval(script, keys, args);
      },
    },
  });
  const start = performance.now();
  const result = await stateAdapter.migrateToLatest();
  const end = performance.now();
  if (result.applied.join() !== "003_schema_v3") {
    throw new Error(`Unexpected migration result: ${JSON.stringify(result)}`);
  }
  const moveMs = (marks.rewriteStart ?? end) - (marks.moveStart ?? start);
  const rewriteMs = end - (marks.rewriteStart ?? end);
  report(
    `    migrateToLatest ${seconds(end - start)}s: pending set move ${seconds(moveMs)}s, record rewrite ${seconds(rewriteMs)}s`,
  );
  set(tableSpecs.redisPhases, scaleLabel(seed.scale), {
    "Pending set move": seconds(moveMs),
    "Record rewrite": seconds(rewriteMs),
  });

  const violations =
    log.reportChecks(
      `read back ${seed.dump.jobs.length} seeded jobs`,
      await verifySeedReadback({
        readJobs: async (jobIds) => stateAdapter.getJobs({ jobIds }),
        readBlockers: async (jobIds) => stateAdapter.getJobsBlockers({ jobIds }),
        seed,
      }),
    ) +
    log.reportChecks(
      "fence",
      await verifyFence({
        legacyWrite: async () =>
          legacyAdapter.withTransaction(async (txCtx) =>
            legacyAdapter.createJobs({
              txCtx,
              jobs: [{ id: randomUUID(), typeName: "fence:legacy", input: null }],
            }),
          ),
        currentWrite: async () =>
          stateAdapter.withTransaction(async (txCtx) =>
            stateAdapter.createJobs({
              txCtx,
              jobs: [{ id: randomUUID(), typeName: "fence:current", input: null, priority: 0 }],
            }),
          ),
      }),
    );
  return { totalMs: end - start, violations };
};

log.start();
let violations = 0;
for (const { seed, counts } of seedsFor(scales, report)) {
  set(tableSpecs.dataset, scaleLabel(seed.scale), datasetCells(counts));
  const idle = await run(seed);
  violations += idle.violations;
  set(tableSpecs.idle, scaleLabel(seed.scale), { Redis: seconds(idle.totalMs) });
  report("");
}

log.write();
client.disconnect();
await container.stop();
writeMigrationResults({ backend: "Redis", scales, measured });
if (violations > 0) {
  throw new Error(`${violations} invariant checks failed after 003_schema_v3 on Redis`);
}

import { sleep } from "@queuert/helpers/sleep";
import { acquirePostgres } from "@queuert/testcontainers";
import { Pool } from "pg";
import { it as baseIt, describe, expect } from "vitest";

import { createPgStateAdapter } from "../state-adapter/state-adapter.pg.ts";
import {
  type PgPoolContext,
  createPgPoolProvider,
} from "../state-provider/state-provider.pg-pool.ts";

const pg = await acquirePostgres("postgres:14", import.meta.url);

const it = baseIt
  // oxlint-disable-next-line no-empty-pattern -- vitest fixtures must destructure their context
  .extend("pool", { scope: "file" }, async ({}, { onCleanup }) => {
    const pool = new Pool({ connectionString: pg.connectionString, idleTimeoutMillis: 0 });
    onCleanup(async () => pool.end());
    return pool;
  })
  .extend("adapter", async ({ pool }, { onCleanup }) => {
    await pool.query("DROP SCHEMA IF EXISTS queuert_internals CASCADE");
    await pool.query("CREATE SCHEMA queuert_internals");
    const adapter = createPgStateAdapter<PgPoolContext, string>({
      stateProvider: createPgPoolProvider({ pool }),
      schema: "queuert_internals",
    });
    onCleanup(async () => adapter.close());
    await adapter.migrateToLatest();
    return adapter;
  });

baseIt("index");

describe("deleteChains", () => {
  it("deletes an identity key's row with the last chain that carries the key", async ({
    pool,
    adapter,
  }) => {
    const [firstChain, secondChain] = await adapter.withTransaction(async (txCtx) => {
      await adapter.lockIdentityKeys({ txCtx, identityKeys: ["k"] });
      return adapter.createJobs({
        txCtx,
        jobs: [
          {
            id: adapter.config.generateJobId(),
            typeName: "t-a",
            input: null,
            deduplication: { key: "k", scope: "incomplete" },
            priority: 0,
          },
          {
            id: adapter.config.generateJobId(),
            typeName: "t-b",
            input: null,
            deduplication: { key: "k", scope: "incomplete" },
            priority: 0,
          },
        ],
      });
    });

    await adapter.withTransaction(async (txCtx) =>
      adapter.deleteChains({ txCtx, chainIds: [firstChain.id] }),
    );
    expect(
      (await pool.query("SELECT key FROM queuert_internals.queuert_identity_key")).rows,
    ).toEqual([{ key: "k" }]);

    await adapter.withTransaction(async (txCtx) =>
      adapter.deleteChains({ txCtx, chainIds: [secondChain.id] }),
    );
    expect(
      (await pool.query("SELECT key FROM queuert_internals.queuert_identity_key")).rows,
    ).toEqual([]);

    await adapter.withTransaction(async (txCtx) => {
      await adapter.lockIdentityKeys({ txCtx, identityKeys: ["k"] });
      return adapter.createJobs({
        txCtx,
        jobs: [
          {
            id: adapter.config.generateJobId(),
            typeName: "t",
            input: null,
            deduplication: { key: "k", scope: "incomplete" },
            priority: 0,
          },
        ],
      });
    });
    expect(
      (await pool.query("SELECT key FROM queuert_internals.queuert_identity_key")).rows,
    ).toEqual([{ key: "k" }]);
  });

  it("keeps an identity key's row when a create under the key commits while the delete waits for it", async ({
    pool,
    adapter,
  }) => {
    const [existingChain] = await adapter.withTransaction(async (txCtx) => {
      await adapter.lockIdentityKeys({ txCtx, identityKeys: ["k"] });
      return adapter.createJobs({
        txCtx,
        jobs: [
          {
            id: adapter.config.generateJobId(),
            typeName: "t",
            input: null,
            deduplication: { key: "k", scope: "incomplete" },
            priority: 0,
          },
        ],
      });
    });

    const { promise: locked, resolve: signalLocked } = Promise.withResolvers<void>();
    const { promise: gate, resolve: release } = Promise.withResolvers<void>();
    const createTx = adapter.withTransaction(async (txCtx) => {
      await adapter.lockIdentityKeys({ txCtx, identityKeys: ["k"] });
      signalLocked();
      await gate;
      return adapter.createJobs({
        txCtx,
        jobs: [
          {
            id: adapter.config.generateJobId(),
            typeName: "t-next",
            input: null,
            deduplication: { key: "k", scope: "incomplete" },
            priority: 0,
          },
        ],
      });
    });
    await locked;
    const deleteTx = adapter.withTransaction(async (txCtx) =>
      adapter.deleteChains({ txCtx, chainIds: [existingChain.id] }),
    );
    await sleep(100);
    release();
    await createTx;
    await deleteTx;

    expect(
      (await pool.query("SELECT key FROM queuert_internals.queuert_identity_key")).rows,
    ).toEqual([{ key: "k" }]);
  });
});

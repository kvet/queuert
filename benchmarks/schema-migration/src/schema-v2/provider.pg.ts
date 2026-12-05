import type { PgStateProvider } from "@queuert/postgres-schema-v2";
import type { Pool, PoolClient } from "pg";
import { type TxHooks, withTxHooks } from "queuert-schema-v2";

export type PgPoolContext = { poolClient: PoolClient; txHooks: TxHooks };

export const createPgPoolStateProvider = ({
  pool,
  prepareStatements = true,
}: {
  pool: Pool;
  prepareStatements?: boolean;
}): PgStateProvider<PgPoolContext> => {
  const exec = async (
    client: PoolClient,
    id: string | undefined,
    sql: string,
    params: unknown[],
  ): Promise<unknown[]> => {
    if (id !== undefined && prepareStatements) {
      const result = await client.query({ name: id, text: sql, values: params });
      return result.rows;
    }
    const result = await client.query(sql, params);
    return result.rows;
  };

  return {
    withTransaction: async (cb) =>
      withTxHooks(async (txHooks) => {
        const poolClient = await pool.connect();
        try {
          await poolClient.query("BEGIN");
          const result = await cb({ poolClient, txHooks });
          await poolClient.query("COMMIT");
          return result;
        } catch (error) {
          await poolClient.query("ROLLBACK").catch(() => {});
          throw error;
        } finally {
          poolClient.release();
        }
      }),
    getTransaction: (txCtx) => {
      const status = txCtx.poolClient.getTransactionStatus();
      return status === "T" || status === "E" ? txCtx.txHooks : undefined;
    },
    onTransactionCommit: (txCtx, callback) => {
      txCtx.txHooks.onCommit(callback);
    },
    onTransactionRollback: (txCtx, callback) => {
      txCtx.txHooks.onRollback(callback);
    },
    classifyError: ({ error }) => {
      const driverError = error as { code?: unknown; message?: unknown } | undefined;
      if (driverError?.code === "40001" || driverError?.code === "40P01")
        return { kind: "transaction_conflict" };
      if (driverError?.code === "55P03") return { kind: "lock_not_available" };
      if (driverError?.code !== "42P01") return undefined;
      const tableName = /relation "([^"]+)" does not exist/.exec(String(driverError.message))?.[1];
      return tableName === undefined ? undefined : { kind: "undefined_table", tableName };
    },
    executeSql: async ({ txCtx, id, sql, params }) => {
      if (txCtx) return exec(txCtx.poolClient, id, sql, params);
      const poolClient = await pool.connect();
      try {
        return await exec(poolClient, id, sql, params);
      } finally {
        poolClient.release();
      }
    },
  };
};

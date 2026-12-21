import type { PgTxContext, StateAdapter } from "../core.ts";
import type { Client, PgReadLock, ReadLocks, SqliteReadLock } from "./api.ts";

type Types = { render: { input: null; output: null } };
type SqliteTxContext = { database: unknown };
declare const pgStateAdapter: StateAdapter<PgTxContext, "async"> & ReadLocks<PgReadLock>;
declare const pgClient: Client<Types, StateAdapter<PgTxContext, "async"> & ReadLocks<PgReadLock>>;
declare const sqliteClient: Client<
  Types,
  StateAdapter<SqliteTxContext, "sync"> & ReadLocks<SqliteReadLock>
>;

export const useCases = async (pgTxCtx: PgTxContext, sqliteTxCtx: SqliteTxContext) => {
  // A head held by another transaction comes back `undefined`.
  const [head] = await pgClient.getChains({ ...pgTxCtx, ids: ["c1"], lock: "skip" });
  head satisfies { status: string } | undefined;
  await pgClient.getJobs({ ...pgTxCtx, ids: ["j1"], lock: "shared" });
  await pgClient.getChainTailJobs({ ...pgTxCtx, chainIds: ["c1"], lock: "exclusive" });
  await pgClient.getWorkers({ ...pgTxCtx, ids: ["w1"], lock: "exclusive" });
  sqliteClient.getChains({ ...sqliteTxCtx, ids: ["c1"], lock: "exclusive" });

  // Checked at runtime.
  const headLock = pgStateAdapter.readLocks.includes("skip") ? "skip" : "exclusive";
  await pgClient.getChains({ ...pgTxCtx, ids: ["c1"], lock: headLock });

  // @ts-expect-error SQLite takes no skip lock
  sqliteClient.getChains({ ...sqliteTxCtx, ids: ["c1"], lock: "skip" });

  // @ts-expect-error no lock that fails instead of waiting
  await pgClient.getChains({ ...pgTxCtx, ids: ["c1"], lock: "immediate" });

  // @ts-expect-error SQLite takes no shared lock
  sqliteClient.getChains({ ...sqliteTxCtx, ids: ["c1"], lock: "shared" });

  // @ts-expect-error a lock needs the caller's transaction
  await pgClient.getChains({ ids: ["c1"], lock: "exclusive" });
};

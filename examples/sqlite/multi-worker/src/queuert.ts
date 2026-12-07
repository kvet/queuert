import { createIpcNotifyAdapter } from "@queuert/ipc";
import { createSqliteStateAdapter } from "@queuert/sqlite";
import type Database from "better-sqlite3";
import { createBetterSqlite3StateProvider } from "example-sqlite-state-better-sqlite3/provider";
import { createClient, defineJobTypes, typed } from "queuert";

export const jobTypes = defineJobTypes({
  process_order: {
    entry: true,
    input: typed<{ orderId: string }>(),
    output: typed<{ processedAt: string; processName: string }>(),
  },
});

export const createQueuert = ({
  db,
  ipcDirectory,
}: {
  db: Database.Database;
  ipcDirectory: string;
}) => {
  const stateAdapter = createSqliteStateAdapter({
    stateProvider: createBetterSqlite3StateProvider({ db }),
  });
  // #region ipc-notify
  const notifyAdapter = createIpcNotifyAdapter({ directory: ipcDirectory });
  // #endregion
  return {
    stateAdapter,
    notifyAdapter,
    client: createClient({ stateAdapter, notifyAdapter, jobTypes }),
  };
};

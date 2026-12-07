import { createPgNotifyAdapter, createPgStateAdapter } from "@queuert/postgres";
import { createPostgresJsNotifyProvider } from "example-postgresql-notify-postgres-js/provider";
import { createPostgresJsStateProvider } from "example-postgresql-state-postgres-js/provider";
import type postgres from "postgres";
import { createClient, defineJobTypes, typed } from "queuert";

export const jobTypes = defineJobTypes({
  process_order: {
    entry: true,
    input: typed<{ orderId: string }>(),
    output: typed<{ processedAt: string; processName: string }>(),
  },
});

export const createQueuert = ({
  sql,
  resources,
}: {
  sql: postgres.Sql;
  resources: AsyncDisposableStack;
}) => {
  const stateAdapter = resources.use(
    createPgStateAdapter({ stateProvider: createPostgresJsStateProvider({ sql }) }),
  );
  const notifyAdapter = resources.use(
    createPgNotifyAdapter({ notifyProvider: createPostgresJsNotifyProvider({ sql }) }),
  );
  return { stateAdapter, client: createClient({ stateAdapter, notifyAdapter, jobTypes }) };
};

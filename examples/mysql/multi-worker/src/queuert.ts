import { createMysqlStateAdapter } from "@queuert/mysql";
import { createMysql2PoolStateProvider } from "example-mysql-state-mysql2/provider";
import type { Pool } from "mysql2/promise";
import { createClient, defineJobTypes, typed } from "queuert";

export const jobTypes = defineJobTypes({
  process_order: {
    entry: true,
    input: typed<{ orderId: string }>(),
    output: typed<{ processedAt: string; processName: string }>(),
  },
});

export const createQueuert = ({
  pool,
  resources,
}: {
  pool: Pool;
  resources: AsyncDisposableStack;
}) => {
  const stateProvider = createMysql2PoolStateProvider({ pool });
  const stateAdapter = resources.use(
    createMysqlStateAdapter({
      stateProvider,
      dialect: "mysql",
    }),
  );
  return { stateProvider, stateAdapter, client: createClient({ stateAdapter, jobTypes }) };
};

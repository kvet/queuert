import postgres from "postgres";
import { createWorkerRunner, createProcessors, withTxHooks } from "queuert";

import { createQueuert, jobTypes } from "./queuert.ts";

const connectionString = process.env.CONNECTION_STRING!;
const processName = process.env.PROCESS_NAME!;

const resources = new AsyncDisposableStack();
const sql = resources.adopt(postgres(connectionString, { max: 5 }), async (sql) => sql.end());

const { client } = createQueuert({ sql, resources });

const workerRunner = createWorkerRunner({
  client,
  concurrency: 2,
  processors: createProcessors({
    client,
    jobTypes,
    processors: {
      process_order: {
        attemptHandler: async ({ job, applyJobOutcome }) => {
          const [order] = await sql<{ items: string[]; total: number }[]>`
            SELECT items, total FROM orders WHERE id = ${job.input.orderId}
          `;
          if (!order) throw new Error(`Order ${job.input.orderId} not found`);

          process.send!({
            type: "processing",
            orderId: job.input.orderId,
            items: order.items.length,
            total: order.total,
          });

          await new Promise((resolve) => setTimeout(resolve, 100 + Math.random() * 200));

          await withTxHooks(async (txHooks) =>
            sql.begin(async (txSql) =>
              applyJobOutcome({
                txSql,
                txHooks,
                output: {
                  processedAt: new Date().toISOString(),
                  processName,
                },
              }),
            ),
          );
        },
      },
    },
  }),
});

resources.use(workerRunner);
await workerRunner.start();
process.send!({ type: "ready" });

process.on("message", (msg) => {
  if (msg === "stop") {
    void (async () => {
      await resources.disposeAsync();
      process.send!({ type: "stopped" });
      process.exit(0);
    })();
  }
});

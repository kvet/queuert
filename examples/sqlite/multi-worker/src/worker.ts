import Database from "better-sqlite3";
import { createProcessors, createWorkerRunner, withTxHooks } from "queuert";

import { createQueuert, jobTypes } from "./queuert.ts";

const processName = process.env.PROCESS_NAME!;

const db = new Database(process.env.DATABASE_PATH);
db.pragma("busy_timeout = 5000");

const { stateAdapter, notifyAdapter, client } = createQueuert({
  db,
  ipcDirectory: process.env.IPC_DIRECTORY!,
});

const selectOrder = db.prepare("SELECT items, total FROM orders WHERE id = ?");

const workerRunner = createWorkerRunner({
  client,
  concurrency: 2,
  processors: createProcessors({
    client,
    jobTypes,
    processors: {
      process_order: {
        attemptHandler: async ({ job, applyJobOutcome }) => {
          const order = selectOrder.get(job.input.orderId) as
            | { items: string; total: number }
            | undefined;
          if (!order) throw new Error(`Order ${job.input.orderId} not found`);

          process.send!({
            type: "processing",
            orderId: job.input.orderId,
            items: (JSON.parse(order.items) as string[]).length,
            total: order.total,
          });

          await new Promise((resolve) => setTimeout(resolve, 100 + Math.random() * 200));

          withTxHooks((txHooks) =>
            db
              .transaction(() =>
                applyJobOutcome({
                  db,
                  txHooks,
                  output: { processedAt: new Date().toISOString(), processName },
                }),
              )
              .immediate(),
          );
        },
      },
    },
  }),
});

await workerRunner.start();
process.send!({ type: "ready" });

process.on("message", (msg) => {
  if (msg === "stop") {
    void (async () => {
      await workerRunner.close();
      notifyAdapter.close();
      stateAdapter.close();
      db.close();
      process.send!({ type: "stopped" });
      process.exit(0);
    })();
  }
});

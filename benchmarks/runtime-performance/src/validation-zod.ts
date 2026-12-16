/**
 * Job Type Registry Measurement: Zod
 */

import { defineJobTypes } from "queuert";
import { z } from "zod";

import { runValidationBenchmark } from "./validation.ts";

await runValidationBenchmark({
  name: "validation-zod",
  title: "JOB TYPES: ZOD",
  jobTypes: defineJobTypes({
    "process-order": {
      entry: true,
      input: z.compile(
        z.object({
          orderId: z.string(),
          customer: z.object({ id: z.string(), email: z.email(), name: z.string() }),
          items: z.array(z.object({ sku: z.string(), quantity: z.int(), price: z.number() })),
          note: z.string().optional(),
        }),
      ),
      output: z.compile(z.object({ processed: z.boolean(), total: z.number() })),
    },
  }),
});

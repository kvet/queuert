/**
 * Job Type Registry Measurement: Valibot
 */

import { defineJobTypes } from "queuert";
import * as v from "valibot";

import { runValidationBenchmark } from "./validation.ts";

await runValidationBenchmark({
  name: "validation-valibot",
  title: "JOB TYPES: VALIBOT",
  jobTypes: defineJobTypes({
    "process-order": {
      entry: true,
      input: v.object({
        orderId: v.string(),
        customer: v.object({
          id: v.string(),
          email: v.pipe(v.string(), v.email()),
          name: v.string(),
        }),
        items: v.array(
          v.object({
            sku: v.string(),
            quantity: v.pipe(v.number(), v.integer()),
            price: v.number(),
          }),
        ),
        note: v.optional(v.string()),
      }),
      output: v.object({ processed: v.boolean(), total: v.number() }),
    },
  }),
});

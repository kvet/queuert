/**
 * Job Type Registry Measurement: `defineJobTypes` baseline (payloads checked by TypeScript only)
 */

import { defineJobTypes, typed } from "queuert";

import { type OrderInput, type OrderOutput, runValidationBenchmark } from "./validation.ts";

await runValidationBenchmark({
  name: "validation-define",
  title: "JOB TYPES: DEFINEJOBTYPES (BASELINE)",
  jobTypes: defineJobTypes({
    "process-order": {
      entry: true,
      input: typed<OrderInput>(),
      output: typed<OrderOutput>(),
    },
  }),
});

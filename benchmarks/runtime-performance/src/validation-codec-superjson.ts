/**
 * Job Type Registry Measurement: superjson codec adapter
 */

import { defineSuperjsonJobTypes } from "example-validation-codec-superjson/adapter";

import { type OrderJobTypes, runValidationBenchmark } from "./validation.ts";

await runValidationBenchmark({
  name: "validation-codec-superjson",
  title: "JOB TYPES: SUPERJSON CODEC",
  jobTypes: defineSuperjsonJobTypes<OrderJobTypes>({ "process-order": true }),
});

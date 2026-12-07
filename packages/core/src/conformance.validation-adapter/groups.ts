import assert from "node:assert/strict";

import type { ConformanceGroup } from "../conformance/runner.ts";
import { JobTypeValidationError } from "../errors.ts";
import type { JobTypes, JsonSchema } from "../job-types/job-types.ts";
import type { ValidationAdapterConformanceContext } from "./types.ts";

const assertObjectSchema = (
  schema: JsonSchema | null | undefined,
  propertyTypes: Record<string, string>,
  label: string,
): void => {
  assert.ok(typeof schema === "object" && schema !== null, `${label} is an object schema`);
  assert.deepEqual(JSON.parse(JSON.stringify(schema)), schema, `${label} is plain JSON`);
  const properties = (schema as { properties?: Record<string, { type?: unknown }> }).properties;
  for (const [key, type] of Object.entries(propertyTypes)) {
    assert.equal(properties?.[key]?.type, type, `${label} declares ${key} as ${type}`);
  }
};

const assertJobTypeValidationError = (
  thrown: unknown,
  expectedCode: JobTypeValidationError["code"],
  expectedTypeName: string,
): JobTypeValidationError => {
  if (!(thrown instanceof JobTypeValidationError)) {
    const description =
      thrown === undefined
        ? "no throw"
        : thrown instanceof Error
          ? `${thrown.name}: ${thrown.message}`
          : JSON.stringify(thrown);
    throw new Error(`expected JobTypeValidationError, got ${description}`);
  }
  if (thrown.code !== expectedCode) {
    throw new Error(`expected code "${expectedCode}", got "${thrown.code}"`);
  }
  if (thrown.typeName !== expectedTypeName) {
    throw new Error(`expected typeName "${expectedTypeName}", got "${thrown.typeName}"`);
  }
  return thrown;
};

const expectJobTypeValidationError = (
  fn: () => unknown,
  expectedCode: JobTypeValidationError["code"],
  expectedTypeName: string,
): JobTypeValidationError => {
  let thrown: unknown;
  try {
    fn();
  } catch (error) {
    thrown = error;
  }
  return assertJobTypeValidationError(thrown, expectedCode, expectedTypeName);
};

export const validationAdapterConformanceGroups: ConformanceGroup<ValidationAdapterConformanceContext>[] =
  [
    {
      name: "getTypeNames",
      cases: [
        {
          name: "returns all registered type names",
          run: async ({ basic }) => {
            const jobTypes = basic.buildContinuationOnly();
            const names = jobTypes.getTypeNames();
            assert.deepEqual([...names].sort(), ["main", "next"]);
          },
        },
      ],
    },
    {
      name: "validateEntry",
      cases: [
        {
          name: "passes for entry types",
          run: async ({ basic }) => {
            assert.doesNotThrow(() => {
              basic.buildEntry().validateEntry("main");
            });
          },
        },
        {
          name: "wraps non-entry as JobTypeValidationError(code=not_entry_point)",
          run: async ({ basic }) => {
            expectJobTypeValidationError(
              () => {
                basic.buildNonEntry().validateEntry("internal");
              },
              "not_entry_point",
              "internal",
            );
          },
        },
        {
          name: "wraps unknown type as JobTypeValidationError(code=not_entry_point)",
          run: async ({ basic }) => {
            expectJobTypeValidationError(
              () => {
                basic.buildEntry().validateEntry("unknown");
              },
              "not_entry_point",
              "unknown",
            );
          },
        },
      ],
    },
    {
      name: "encodeInput",
      cases: [
        {
          name: "returns encoded values for valid inputs",
          run: async ({ basic }) => {
            const result = basic.buildEntry().encodeInput("main", { id: "abc" });
            assert.deepEqual(result, { id: "abc" });
          },
        },
        {
          name: "wraps invalid input as JobTypeValidationError(code=invalid_input + cause)",
          run: async ({ basic }) => {
            const error = expectJobTypeValidationError(
              () => basic.buildEntry().encodeInput("main", { id: 123 }),
              "invalid_input",
              "main",
            );
            assert.notEqual(error.cause, undefined);
          },
        },
      ],
    },
    {
      name: "decodeInput",
      cases: [
        {
          name: "returns decoded values for valid inputs",
          run: async ({ basic }) => {
            const result = basic.buildEntry().decodeInput("main", { id: "abc" });
            assert.deepEqual(result, { id: "abc" });
          },
        },
        {
          name: "wraps invalid input as JobTypeValidationError(code=invalid_input + cause)",
          run: async ({ basic }) => {
            const error = expectJobTypeValidationError(
              () => basic.buildEntry().decodeInput("main", { id: 123 }),
              "invalid_input",
              "main",
            );
            assert.notEqual(error.cause, undefined);
          },
        },
      ],
    },
    {
      name: "encodeOutput",
      cases: [
        {
          name: "returns encoded values for valid outputs",
          run: async ({ basic }) => {
            const result = basic.buildEntry().encodeOutput("main", { ok: true });
            assert.deepEqual(result, { ok: true });
          },
        },
        {
          name: "wraps invalid output as JobTypeValidationError(code=invalid_output + cause)",
          run: async ({ basic }) => {
            const error = expectJobTypeValidationError(
              () => basic.buildEntry().encodeOutput("main", { ok: "yes" }),
              "invalid_output",
              "main",
            );
            assert.notEqual(error.cause, undefined);
          },
        },
        {
          name: "wraps missing output schema as JobTypeValidationError(code=invalid_output)",
          run: async ({ basic }) => {
            expectJobTypeValidationError(
              () => basic.buildContinuationOnly().encodeOutput("main", { whatever: true }),
              "invalid_output",
              "main",
            );
          },
        },
      ],
    },
    {
      name: "decodeOutput",
      cases: [
        {
          name: "returns decoded values for valid outputs",
          run: async ({ basic }) => {
            const result = basic.buildEntry().decodeOutput("main", { ok: true });
            assert.deepEqual(result, { ok: true });
          },
        },
        {
          name: "wraps invalid output as JobTypeValidationError(code=invalid_output + cause)",
          run: async ({ basic }) => {
            const error = expectJobTypeValidationError(
              () => basic.buildEntry().decodeOutput("main", { ok: "yes" }),
              "invalid_output",
              "main",
            );
            assert.notEqual(error.cause, undefined);
          },
        },
      ],
    },
    {
      name: "validateContinueWith",
      cases: [
        {
          name: "nominal: passes for valid name",
          run: async ({ continuations }) => {
            assert.doesNotThrow(() => {
              continuations
                .buildNominal()
                .validateContinueWith("step1", { typeName: "step2", input: { data: "x" } });
            });
          },
        },
        {
          name: "nominal: wraps invalid name as JobTypeValidationError(code=invalid_continuation)",
          run: async ({ continuations }) => {
            expectJobTypeValidationError(
              () => {
                continuations
                  .buildNominal()
                  .validateContinueWith("step1", { typeName: "step3", input: {} });
              },
              "invalid_continuation",
              "step1",
            );
          },
        },
        {
          name: "structural: passes for matching shape",
          run: async ({ continuations }) => {
            assert.doesNotThrow(() => {
              continuations
                .buildStructural()
                .validateContinueWith("router", { typeName: "handler", input: { payload: "x" } });
            });
          },
        },
        {
          name: "structural: wraps non-matching shape as JobTypeValidationError(code=invalid_continuation)",
          run: async ({ continuations }) => {
            expectJobTypeValidationError(
              () => {
                continuations.buildStructural().validateContinueWith("router", {
                  typeName: "handler",
                  input: { wrongField: "x" },
                });
              },
              "invalid_continuation",
              "router",
            );
          },
        },
        {
          name: "wraps missing continueWith schema as JobTypeValidationError(code=invalid_continuation)",
          run: async ({ basic }) => {
            expectJobTypeValidationError(
              () => {
                basic
                  .buildEntry()
                  .validateContinueWith("main", { typeName: "anything", input: {} });
              },
              "invalid_continuation",
              "main",
            );
          },
        },
      ],
    },
    {
      name: "validateBlockers",
      cases: [
        {
          name: "nominal: passes for valid name",
          run: async ({ blockers }) => {
            assert.doesNotThrow(() => {
              blockers
                .buildNominal()
                .validateBlockers("main", [{ typeName: "auth", input: { token: "abc" } }]);
            });
          },
        },
        {
          name: "nominal: wraps invalid name as JobTypeValidationError(code=invalid_blockers)",
          run: async ({ blockers }) => {
            expectJobTypeValidationError(
              () => {
                blockers
                  .buildNominal()
                  .validateBlockers("main", [{ typeName: "wrong", input: {} }]);
              },
              "invalid_blockers",
              "main",
            );
          },
        },
        {
          name: "structural: passes for matching shape",
          run: async ({ blockers }) => {
            assert.doesNotThrow(() => {
              blockers
                .buildStructural()
                .validateBlockers("main", [{ typeName: "auth", input: { token: "abc" } }]);
            });
          },
        },
        {
          name: "structural: wraps non-matching shape as JobTypeValidationError(code=invalid_blockers)",
          run: async ({ blockers }) => {
            expectJobTypeValidationError(
              () => {
                blockers
                  .buildStructural()
                  .validateBlockers("main", [{ typeName: "auth", input: { wrong: "data" } }]);
              },
              "invalid_blockers",
              "main",
            );
          },
        },
        {
          name: "wraps missing blockers schema with non-empty list as JobTypeValidationError(code=invalid_blockers)",
          run: async ({ basic }) => {
            expectJobTypeValidationError(
              () => {
                basic.buildEntry().validateBlockers("main", [{ typeName: "anything", input: {} }]);
              },
              "invalid_blockers",
              "main",
            );
          },
        },
      ],
    },
    {
      name: "describeJobType",
      cases: [
        {
          name: "describes every job type of every registry or none, entry agreeing with validateEntry",
          run: async ({ basic, continuations, blockers, external }) => {
            const registries: JobTypes<any, any>[] = [
              basic.buildEntry(),
              basic.buildNonEntry(),
              basic.buildContinuationOnly(),
              continuations.buildNominal(),
              continuations.buildStructural(),
              continuations.buildUnion(),
              blockers.buildNominal(),
              blockers.buildStructural(),
              external.buildWithExternalSlice(),
              external.buildWithExternalSlices(),
            ];
            if (
              registries.every((jobTypes) =>
                jobTypes
                  .getTypeNames()
                  .every((typeName) => jobTypes.describeJobType(typeName) === undefined),
              )
            ) {
              return;
            }
            for (const jobTypes of registries) {
              for (const typeName of jobTypes.getTypeNames()) {
                const description = jobTypes.describeJobType(typeName);
                assert.equal(description?.typeName, typeName, `description of ${typeName}`);
                let isEntry = true;
                try {
                  jobTypes.validateEntry(typeName);
                } catch {
                  isEntry = false;
                }
                assert.equal(description.entry, isEntry, `entry of ${typeName}`);
              }
              assert.equal(jobTypes.describeJobType("unknown"), undefined);
            }
          },
        },
        {
          name: "describes input and output schemas and a continuation by name",
          run: async ({ basic }) => {
            const jobTypes = basic.buildContinuationOnly();
            const main = jobTypes.describeJobType("main");
            if (main === undefined) return;
            assert.equal(main.entry, true);
            assertObjectSchema(main.input, { id: "string" }, "main input");
            assert.equal(main.output, null);
            assert.deepEqual(main.continueWith, [{ typeName: "next" }]);
            assert.deepEqual(main.blockers, []);
            const next = jobTypes.describeJobType("next");
            assert.equal(next?.entry, false);
            assertObjectSchema(next?.input, { data: "string" }, "next input");
            assertObjectSchema(next?.output, { done: "boolean" }, "next output");
            assert.deepEqual(next?.continueWith, []);
            assert.deepEqual(next?.blockers, []);
          },
        },
        {
          name: "describes continuation names that validateContinueWith accepts",
          run: async ({ continuations }) => {
            const jobTypes = continuations.buildNominal();
            const step1 = jobTypes.describeJobType("step1");
            if (step1 === undefined) return;
            assert.deepEqual(step1.continueWith, [{ typeName: "step2" }]);
            for (const reference of step1.continueWith) {
              assert.ok("typeName" in reference);
              jobTypes.validateContinueWith("step1", {
                typeName: reference.typeName,
                input: { data: "x" },
              });
            }
          },
        },
        {
          name: "describes a continuation to a union of names as one reference per name, in any order",
          run: async ({ continuations }) => {
            const jobTypes = continuations.buildUnion();
            jobTypes.validateContinueWith("route", { typeName: "ship", input: { id: "x" } });
            jobTypes.validateContinueWith("route", { typeName: "refund", input: { id: "x" } });
            const route = jobTypes.describeJobType("route");
            if (route === undefined) return;
            assert.ok(route.continueWith !== undefined, "route describes its continuations");
            assert.deepEqual(
              route.continueWith
                .map((reference) => ("typeName" in reference ? reference.typeName : "input"))
                .sort(),
              ["refund", "ship"],
            );
          },
        },
        {
          name: "describes a continuation by input shape",
          run: async ({ continuations }) => {
            const router = continuations.buildStructural().describeJobType("router");
            if (router === undefined) return;
            assert.ok(router.continueWith !== undefined, "router describes its continuations");
            assert.equal(router.continueWith.length, 1);
            const [reference] = router.continueWith;
            assert.ok("input" in reference, "a reference by input shape");
            assertObjectSchema(reference.input, { payload: "string" }, "router continueWith input");
          },
        },
        {
          name: "describes a rest blocker position by name and by input shape",
          run: async ({ blockers }) => {
            const nominal = blockers.buildNominal().describeJobType("main");
            if (nominal === undefined) return;
            assert.deepEqual(nominal.blockers, [
              { references: [{ typeName: "auth" }], rest: true },
            ]);
            const structural = blockers.buildStructural().describeJobType("main");
            assert.ok(structural !== undefined, "main is described");
            assert.ok(structural.blockers !== undefined, "main describes its blockers");
            assert.equal(structural.blockers.length, 1);
            assert.equal(structural.blockers[0].rest, true);
            assert.equal(structural.blockers[0].references.length, 1);
            const [reference] = structural.blockers[0].references;
            assert.ok("input" in reference, "a reference by input shape");
            assertObjectSchema(reference.input, { token: "string" }, "main blockers input");
          },
        },
        {
          name: "describes fixed blocker positions followed by a rest position",
          run: async ({ blockers }) => {
            const main = blockers.buildPrefixedRest?.().describeJobType("main");
            if (main === undefined) return;
            assert.deepEqual(main.blockers, [
              { references: [{ typeName: "audit" }], rest: false },
              { references: [{ typeName: "auth" }], rest: false },
              { references: [{ typeName: "auth" }], rest: true },
            ]);
          },
        },
        {
          name: "describes fixed blocker positions that name job types of external slices",
          run: async ({ external }) => {
            const confirmOrder = external
              .buildWithExternalSlice()
              .describeJobType("orders.confirm-order");
            if (confirmOrder === undefined) return;
            assert.deepEqual(confirmOrder.blockers, [
              { references: [{ typeName: "notifications.send-notification" }], rest: false },
            ]);
            assert.deepEqual(
              external.buildWithExternalSlices().describeJobType("orders.confirm-order")?.blockers,
              [
                { references: [{ typeName: "notifications.send-notification" }], rest: false },
                { references: [{ typeName: "payments.charge" }], rest: false },
              ],
            );
          },
        },
      ],
    },
    {
      name: "external slice",
      cases: [
        {
          name: "registry constructs and validates entries from main slice",
          run: async ({ external }) => {
            const jobTypes = external.buildWithExternalSlice();
            assert.doesNotThrow(() => {
              jobTypes.validateEntry("orders.place-order");
            });
            const names = jobTypes.getTypeNames();
            assert.deepEqual([...names].sort(), ["orders.confirm-order", "orders.place-order"]);
          },
        },
        {
          name: "registry validates blockers referencing multiple external slices passed as an array",
          run: async ({ external }) => {
            const jobTypes = external.buildWithExternalSlices();
            assert.doesNotThrow(() => {
              jobTypes.validateBlockers("orders.confirm-order", [
                {
                  typeName: "notifications.send-notification",
                  input: { userId: "u1", message: "hi" },
                },
                { typeName: "payments.charge", input: { amount: 50 } },
              ]);
            });
          },
        },
      ],
    },
  ];

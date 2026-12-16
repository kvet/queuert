import { toStandardJsonSchema } from "@valibot/to-json-schema";
import { type } from "arktype";
import * as v from "valibot";
import { describe, expect, expectTypeOf, it } from "vitest";
import { z } from "zod";

import { JobTypeValidationError } from "../errors.ts";
import { typed } from "../typed.ts";
import { defineJobTypes } from "./define-job-types.ts";
import type { JobTypeProperty } from "./job-types.resolvers.ts";
import type { JobTypeDefinitions } from "./job-types.ts";

const catchError = (run: () => unknown): unknown => {
  try {
    run();
  } catch (error) {
    return error;
  }
  throw new Error("expected to throw");
};

describe("defineJobTypes with Standard Schemas", () => {
  it("infers each job type from its schemas and typed<T>() values alike", () => {
    const jobTypes = defineJobTypes({
      fetch: {
        entry: true,
        input: z.object({ url: z.string() }),
        output: typed<{ data: string }>(),
      },
      route: {
        entry: true,
        input: toStandardJsonSchema(v.object({ path: v.string() })),
        continueWith: type({ typeName: "'fetch'" }),
      },
      aggregate: {
        entry: true,
        input: typed<null>(),
        output: z.object({ count: z.number() }),
        blockers: z.array(z.object({ typeName: z.literal("fetch") })),
      },
    });

    expectTypeOf<JobTypeDefinitions<typeof jobTypes>>().toEqualTypeOf<{
      fetch: { entry: true; input: { url: string }; output: { data: string } };
      route: { entry: true; input: { path: string }; continueWith: { typeName: "fetch" } };
      aggregate: {
        entry: true;
        input: null;
        output: { count: number };
        blockers: { typeName: "fetch" }[];
      };
    }>();
  });

  it("rejects a schema whose input and output types differ", () => {
    defineJobTypes({
      // @ts-expect-error a transforming schema belongs in a codec adapter
      a: {
        entry: true,
        input: z.string().transform((value) => value.length),
        output: typed<null>(),
      },
    });
    defineJobTypes({
      // @ts-expect-error a default makes the input type differ from the output type
      a: {
        entry: true,
        input: z.object({ retries: z.number().default(3) }),
        output: typed<null>(),
      },
    });
  });

  it("reads a schema without declared types as unknown", () => {
    const anything = {
      "~standard": {
        version: 1 as const,
        vendor: "test",
        validate: (value: unknown) => ({ value }),
      },
    };
    const jobTypes = defineJobTypes({
      main: {
        entry: true,
        input: typed<null>(),
        output: anything,
      },
    });

    expectTypeOf<
      JobTypeProperty<JobTypeDefinitions<typeof jobTypes>, "main", "output">
    >().toEqualTypeOf<unknown>();
  });

  it("rejects a schema of a type that is not JSON-serializable", () => {
    defineJobTypes({
      // @ts-expect-error input must be JSON-serializable
      a: {
        entry: true,
        input: z.object({ at: z.date() }),
        output: typed<null>(),
      },
    });
  });

  describe.each([
    { vendor: "zod", schema: z.object({ id: z.string() }) },
    { vendor: "valibot", schema: v.object({ id: v.string() }) },
    { vendor: "arktype", schema: type({ id: "string" }) },
  ])("validates writes with a $vendor schema", ({ schema }) => {
    const jobTypes = defineJobTypes({
      main: {
        entry: true,
        input: schema,
        output: schema,
      },
    });

    it("accepts a valid input and output", () => {
      expect(jobTypes.encodeInput("main", { id: "x" })).toEqual({ id: "x" });
      expect(jobTypes.encodeOutput("main", { id: "x" })).toEqual({ id: "x" });
    });

    it("rejects an invalid input with the issues as its cause", () => {
      const error = catchError(() => jobTypes.encodeInput("main", { id: 1 }));
      expect(error).toBeInstanceOf(JobTypeValidationError);
      expect(error).toMatchObject({ code: "invalid_input", typeName: "main" });
      const cause = (error as JobTypeValidationError).cause as Error;
      expect(cause.message).toMatch(/^id: /);
      expect([...(cause.cause as Iterable<{ message: string }>)][0]?.message).toEqual(
        expect.any(String),
      );
    });

    it("rejects an invalid output", () => {
      expect(catchError(() => jobTypes.encodeOutput("main", { id: 1 }))).toMatchObject({
        code: "invalid_output",
        typeName: "main",
      });
    });

    it("reads stored values back without validating them", () => {
      expect(jobTypes.decodeInput("main", { id: 1 })).toEqual({ id: 1 });
      expect(jobTypes.decodeOutput("main", { id: 1 })).toEqual({ id: 1 });
    });
  });

  it("stores the schema's output", () => {
    const jobTypes = defineJobTypes({
      main: {
        entry: true,
        input: z.object({ id: z.string() }),
        output: typed<null>(),
      },
    });

    expect(jobTypes.encodeInput("main", { id: "x", extra: true })).toEqual({ id: "x" });
  });

  it("rejects a schema that validates asynchronously", () => {
    const jobTypes = defineJobTypes({
      main: {
        entry: true,
        input: z.object({ id: z.string() }).refine(async () => true),
        output: typed<null>(),
      },
    });

    const error = catchError(() => jobTypes.encodeInput("main", { id: "x" }));
    expect(error).toMatchObject({ code: "invalid_input" });
    expect((error as JobTypeValidationError).cause).toMatchObject({
      message: expect.stringContaining("synchronously"),
    });
  });

  it("validates a continuation target and blockers against their schemas", () => {
    const jobTypes = defineJobTypes({
      route: {
        entry: true,
        input: typed<null>(),
        continueWith: z.object({
          typeName: z.literal("ship"),
          input: z.object({ id: z.string() }),
        }),
      },
      ship: {
        input: typed<{ id: string }>(),
        output: typed<null>(),
      },
      aggregate: {
        entry: true,
        input: typed<null>(),
        output: typed<null>(),
        blockers: z.tuple([z.object({ typeName: z.literal("route") })]),
      },
    });

    jobTypes.validateContinueWith("route", { typeName: "ship", input: { id: "x" } });
    expect(
      catchError(() => {
        jobTypes.validateContinueWith("route", { typeName: "ship", input: { id: 1 } });
      }),
    ).toMatchObject({ code: "invalid_continuation" });

    jobTypes.validateBlockers("aggregate", [{ typeName: "route", input: null }]);
    expect(
      catchError(() => {
        jobTypes.validateBlockers("aggregate", [{ typeName: "ship", input: null }]);
      }),
    ).toMatchObject({ code: "invalid_blockers" });
    expect(
      catchError(() => {
        jobTypes.validateBlockers("aggregate", []);
      }),
    ).toMatchObject({ code: "invalid_blockers" });
  });

  it("accepts nominal references against schemas that reject unknown keys", () => {
    const jobTypes = defineJobTypes({
      route: {
        entry: true,
        input: typed<null>(),
        continueWith: z.strictObject({ typeName: z.literal("ship") }),
      },
      ship: {
        input: typed<{ id: string }>(),
        output: typed<null>(),
      },
      aggregate: {
        entry: true,
        input: typed<null>(),
        output: typed<null>(),
        blockers: v.array(v.strictObject({ typeName: v.literal("route") })),
      },
    });

    jobTypes.validateContinueWith("route", { typeName: "ship", input: { id: "x" } });
    jobTypes.validateBlockers("aggregate", [{ typeName: "route", input: null }]);
    expect(
      catchError(() => {
        jobTypes.validateBlockers("aggregate", [{ typeName: "ship", input: { id: "x" } }]);
      }),
    ).toMatchObject({ code: "invalid_blockers" });
  });

  it("accepts strict blockers by name next to blockers by input shape", () => {
    const jobTypes = defineJobTypes({
      auth: {
        entry: true,
        input: typed<null>(),
        output: typed<null>(),
      },
      load: {
        entry: true,
        input: typed<{ token: string }>(),
        output: typed<null>(),
      },
      main: {
        entry: true,
        input: typed<null>(),
        output: typed<null>(),
        blockers: z.tuple([
          z.strictObject({ typeName: z.literal("auth") }),
          z.object({ input: z.object({ token: z.string() }) }),
        ]),
      },
    });

    jobTypes.validateBlockers("main", [
      { typeName: "auth", input: null },
      { typeName: "load", input: { token: "t" } },
    ]);
    expect(
      catchError(() => {
        jobTypes.validateBlockers("main", [
          { typeName: "auth", input: null },
          { typeName: "load", input: { token: 1 } },
        ]);
      }),
    ).toMatchObject({ code: "invalid_blockers" });
  });

  it("reports a nested issue with its path", () => {
    const jobTypes = defineJobTypes({
      main: {
        entry: true,
        input: z.object({ order: z.object({ id: z.string() }) }),
        output: typed<null>(),
      },
    });

    const error = catchError(() => jobTypes.encodeInput("main", { order: { id: 1 } }));
    expect((error as JobTypeValidationError).cause).toMatchObject({
      message: expect.stringContaining("order.id: "),
    });
  });

  it("rejects a value that is neither typed<T>() nor a Standard Schema", () => {
    expect(() =>
      defineJobTypes({
        // @ts-expect-error output must be typed<T>() or a Standard Schema
        a: {
          entry: true,
          input: typed<null>(),
          output: { "~standard": { version: 2 } },
        },
      }),
    ).toThrow("neither typed<T>() nor a Standard Schema");
  });
});

describe("describeJobType with Standard Schemas", () => {
  describe.each([
    {
      vendor: "zod",
      input: z.object({ id: z.string() }),
      continueWith: z.union([
        z.object({ typeName: z.literal("ship") }),
        z.object({ typeName: z.literal("refund") }),
      ]),
      blockers: z.tuple(
        [z.object({ typeName: z.literal("route") })],
        z.object({ input: z.object({ id: z.string() }) }),
      ),
    },
    {
      vendor: "valibot",
      input: toStandardJsonSchema(v.object({ id: v.string() })),
      continueWith: toStandardJsonSchema(v.object({ typeName: v.picklist(["ship", "refund"]) })),
      blockers: toStandardJsonSchema(
        v.tupleWithRest(
          [v.object({ typeName: v.literal("route") })],
          v.object({ input: v.object({ id: v.string() }) }),
        ),
      ),
    },
    {
      vendor: "arktype",
      input: type({ id: "string" }),
      continueWith: type({ typeName: "'ship' | 'refund'" }),
      blockers: type([{ typeName: "'route'" }, "...", type({ input: { id: "string" } }).array()]),
    },
  ])("from a $vendor schema", ({ input, continueWith, blockers }) => {
    const jobTypes = defineJobTypes({
      route: {
        entry: true,
        input,
        continueWith,
      },
      ship: {
        input,
        output: input,
      },
      refund: {
        input,
        output: input,
      },
      aggregate: {
        entry: true,
        input,
        output: input,
        blockers,
      },
    });

    it("describes input and output schemas as JSON Schema", () => {
      expect(jobTypes.describeJobType("ship")).toMatchObject({
        typeName: "ship",
        entry: false,
        input: { type: "object", properties: { id: { type: "string" } }, required: ["id"] },
        output: { type: "object", properties: { id: { type: "string" } }, required: ["id"] },
        continueWith: [],
        blockers: [],
      });
    });

    it("describes a continuation to a union of names as one reference per name", () => {
      expect(
        jobTypes
          .describeJobType("route")
          ?.continueWith?.map((reference) => ("typeName" in reference ? reference.typeName : null))
          .sort(),
      ).toEqual(["refund", "ship"]);
    });

    it("describes fixed blocker positions followed by a rest position by input shape", () => {
      expect(jobTypes.describeJobType("aggregate")?.blockers).toEqual([
        { references: [{ typeName: "route" }], rest: false },
        {
          references: [
            {
              input: expect.objectContaining({
                type: "object",
                properties: { id: { type: "string" } },
              }),
            },
          ],
          rest: true,
        },
      ]);
    });
  });

  it("leaves out a continueWith and blockers declared with typed<T>()", () => {
    const jobTypes = defineJobTypes({
      route: {
        entry: true,
        input: z.object({ id: z.string() }),
        continueWith: typed<{ typeName: "ship" }>(),
        blockers: typed<[{ typeName: "ship" }]>(),
      },
      ship: {
        entry: true,
        input: typed<null>(),
        output: typed<null>(),
      },
    });

    const route = jobTypes.describeJobType("route");
    expect(route).not.toHaveProperty("continueWith");
    expect(route).not.toHaveProperty("blockers");
    expect(jobTypes.describeJobType("ship")).toEqual({
      typeName: "ship",
      entry: true,
      input: true,
      output: true,
      continueWith: [],
      blockers: [],
    });
  });

  it("describes an input or output schema with no JSON Schema form as anything", () => {
    const jobTypes = defineJobTypes({
      main: {
        entry: true,
        input: v.object({ id: v.string() }),
        output: z.object({ id: z.custom<string>((value) => typeof value === "string") }),
      },
    });

    expect(jobTypes.describeJobType("main")).toMatchObject({ input: true, output: true });
  });

  it("leaves out a continueWith whose schema has no JSON Schema form", () => {
    const jobTypes = defineJobTypes({
      route: {
        entry: true,
        input: typed<null>(),
        continueWith: v.object({ typeName: v.literal("ship") }),
      },
      ship: {
        input: typed<null>(),
        output: typed<null>(),
      },
    });

    expect(jobTypes.describeJobType("route")).not.toHaveProperty("continueWith");
  });

  it("leaves out a continueWith whose schema names no job type", () => {
    const jobTypes = defineJobTypes({
      route: {
        entry: true,
        input: z.object({ id: z.string() }),
        continueWith: z.object({ typeName: z.string() }) as unknown as z.ZodType<
          { typeName: "route" },
          { typeName: "route" }
        >,
      },
    });

    const route = jobTypes.describeJobType("route");
    expect(route).not.toHaveProperty("continueWith");
    expect(route).toMatchObject({ input: { type: "object" } });
  });

  it("leaves out blockers whose schema is not a tuple or an array", () => {
    const jobTypes = defineJobTypes({
      aggregate: {
        entry: true,
        input: typed<null>(),
        output: z.object({ count: z.number() }),
        blockers: z.any(),
      },
    });

    const aggregate = jobTypes.describeJobType("aggregate");
    expect(aggregate).not.toHaveProperty("blockers");
    expect(aggregate).toMatchObject({ output: { type: "object" } });
  });

  it("describes fixed blocker positions from each library's tuple", () => {
    const jobTypes = defineJobTypes({
      zod: {
        entry: true,
        input: typed<null>(),
        output: typed<null>(),
        blockers: z.tuple([z.object({ typeName: z.literal("zod") })]),
      },
      valibot: {
        entry: true,
        input: typed<null>(),
        output: typed<null>(),
        blockers: toStandardJsonSchema(v.tuple([v.object({ typeName: v.literal("zod") })])),
      },
      arktype: {
        entry: true,
        input: typed<null>(),
        output: typed<null>(),
        blockers: type([{ typeName: "'zod'" }]),
      },
    });

    for (const typeName of ["zod", "valibot", "arktype"] as const) {
      expect(jobTypes.describeJobType(typeName)?.blockers).toEqual([
        { references: [{ typeName: "zod" }], rest: false },
      ]);
    }
  });

  it("leaves out blockers whose array schema has no items", () => {
    const jobTypes = defineJobTypes({
      aggregate: {
        entry: true,
        input: typed<null>(),
        output: typed<null>(),
        blockers: type("unknown[]") as unknown as z.ZodType<
          { typeName: "aggregate" }[],
          { typeName: "aggregate" }[]
        >,
      },
    });

    expect(jobTypes.describeJobType("aggregate")).not.toHaveProperty("blockers");
  });

  it("leaves out blockers when one position names no job type", () => {
    const jobTypes = defineJobTypes({
      aggregate: {
        entry: true,
        input: typed<null>(),
        output: typed<null>(),
        blockers: z.tuple([
          z.object({ typeName: z.literal("aggregate") }),
          z.object({ id: z.string() }),
        ]) as unknown as z.ZodType<[{ typeName: "aggregate" }], [{ typeName: "aggregate" }]>,
      },
    });

    expect(jobTypes.describeJobType("aggregate")).not.toHaveProperty("blockers");
  });

  it("describes references through the schema's shared definitions", () => {
    const Order = z.object({ id: z.string() }).meta({ id: "Order" });
    const Target = z.object({ typeName: z.literal("ship") }).meta({ id: "Target" });
    const jobTypes = defineJobTypes({
      route: {
        entry: true,
        input: typed<null>(),
        continueWith: Target,
      },
      ship: {
        input: Order,
        output: typed<null>(),
      },
      main: {
        entry: true,
        input: typed<null>(),
        output: typed<null>(),
        blockers: z.tuple([z.object({ input: Order })]),
      },
    });

    expect(jobTypes.describeJobType("route")?.continueWith).toEqual([{ typeName: "ship" }]);
    expect(jobTypes.describeJobType("main")?.blockers).toEqual([
      {
        references: [
          {
            input: {
              $ref: "#/$defs/Order",
              $defs: {
                Order: {
                  type: "object",
                  properties: { id: { type: "string" } },
                  required: ["id"],
                },
              },
            },
          },
        ],
        rest: false,
      },
    ]);
  });
});

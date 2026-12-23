import { describe, expect, expectTypeOf, it, vi } from "vitest";

import { createClient } from "../client/client.ts";
import { createInProcessStateAdapter } from "../state-adapter.in-process/state-adapter.in-process.ts";
import { typed } from "../typed.ts";
import { defineCustomJobTypes } from "./define-custom-job-types.ts";
import { defineJobTypes } from "./define-job-types.ts";
import type { JobTypeDescription } from "./job-types.ts";
import { mergeJobTypes } from "./merge-job-types.ts";

const identity = (_typeName: string, value: unknown): unknown => value;

describe("defineCustomJobTypes", () => {
  const createMockConfig = (
    overrides: Partial<Parameters<typeof defineCustomJobTypes>[0]> = {},
  ): Parameters<typeof defineCustomJobTypes>[0] => ({
    getTypeNames: () => [],
    validateEntry: vi.fn(),
    encodeInput: vi.fn(identity),
    decodeInput: vi.fn(identity),
    encodeOutput: vi.fn(identity),
    decodeOutput: vi.fn(identity),
    validateContinueWith: vi.fn(),
    validateBlockers: vi.fn(),
    ...overrides,
  });

  describe("getTypeNames", () => {
    it("returns type names from config", () => {
      const config = createMockConfig({ getTypeNames: () => ["job-a", "job-b"] });
      const jobTypes = defineCustomJobTypes(config);

      expect(jobTypes.getTypeNames()).toEqual(["job-a", "job-b"]);
    });

    it("returns empty array when config provides none", () => {
      const config = createMockConfig();
      const jobTypes = defineCustomJobTypes(config);

      expect(jobTypes.getTypeNames()).toEqual([]);
    });
  });

  describe("validateEntry", () => {
    it("passes when adapter does not throw", () => {
      const config = createMockConfig();
      const jobTypes = defineCustomJobTypes(config);

      expect(() => {
        jobTypes.validateEntry("myJob");
      }).not.toThrow();
      expect(config.validateEntry).toHaveBeenCalledWith("myJob");
    });

    it("wraps adapter errors in JobTypeValidationError", () => {
      const originalError = new Error("Not an entry point");
      const jobTypes = defineCustomJobTypes(
        createMockConfig({
          validateEntry: () => {
            throw originalError;
          },
        }),
      );

      expect(() => {
        jobTypes.validateEntry("myJob");
      }).toThrow(
        expect.objectContaining({
          code: "not_entry_point",
          typeName: "myJob",
          cause: originalError,
        }),
      );
    });
  });

  describe("input encoding", () => {
    it("returns the adapter's encoded value", () => {
      const config = createMockConfig({ encodeInput: vi.fn(() => ({ stored: true })) });
      const jobTypes = defineCustomJobTypes(config);

      expect(jobTypes.encodeInput("myJob", { value: 1 })).toEqual({ stored: true });
      expect(config.encodeInput).toHaveBeenCalledWith("myJob", { value: 1 });
    });

    it("wraps adapter errors as invalid_input carrying only that value", () => {
      const originalError = new Error("Invalid");
      const jobTypes = defineCustomJobTypes(
        createMockConfig({
          encodeInput: () => {
            throw originalError;
          },
        }),
      );

      expect(() => jobTypes.encodeInput("myJob", { bad: true })).toThrow(
        expect.objectContaining({
          code: "invalid_input",
          typeName: "myJob",
          details: { input: { bad: true } },
          cause: originalError,
        }),
      );
    });

    it("rejects an encoded value that is not JSON-serializable with the path to it", () => {
      const date = new Date();
      const jobTypes = defineCustomJobTypes(
        createMockConfig({ encodeInput: () => ({ when: date }) }),
      );

      expect(() => jobTypes.encodeInput("myJob", {})).toThrow(
        expect.objectContaining({
          code: "invalid_input",
          message: 'Encoded input for job type "myJob" is not JSON-serializable at ["when"]',
          details: { input: { when: date }, path: ["when"] },
        }),
      );
    });

    it("reports a value nested too deeply by a shortened path, without the value", () => {
      const cyclic: Record<string, unknown> = {};
      cyclic.self = cyclic;
      const jobTypes = defineCustomJobTypes(createMockConfig({ encodeInput: () => cyclic }));

      expect(() => jobTypes.encodeInput("myJob", {})).toThrow(
        expect.objectContaining({
          code: "invalid_input",
          message: 'Encoded input for job type "myJob" is nested deeper than 1000 levels',
          details: { path: Array.from({ length: 20 }, () => "self") },
        }),
      );
    });

    it("rejects a promise returned by the adapter", () => {
      const jobTypes = defineCustomJobTypes(
        createMockConfig({ encodeInput: async (_typeName, value) => value }),
      );

      expect(() => jobTypes.encodeInput("myJob", {})).toThrow(
        expect.objectContaining({
          code: "invalid_input",
          message:
            'Encoder for the input of job type "myJob" returned a promise; it must return the value',
        }),
      );
    });
  });

  describe("output encoding", () => {
    it("wraps adapter errors as invalid_output carrying only that value", () => {
      const originalError = new Error("Invalid");
      const jobTypes = defineCustomJobTypes(
        createMockConfig({
          encodeOutput: () => {
            throw originalError;
          },
        }),
      );

      expect(() => jobTypes.encodeOutput("myJob", { bad: true })).toThrow(
        expect.objectContaining({
          code: "invalid_output",
          details: { output: { bad: true } },
          cause: originalError,
        }),
      );
    });

    it("rejects an encoded value that is not JSON-serializable with the path to it", () => {
      const date = new Date();
      const jobTypes = defineCustomJobTypes(createMockConfig({ encodeOutput: () => [date] }));

      expect(() => jobTypes.encodeOutput("myJob", {})).toThrow(
        expect.objectContaining({
          code: "invalid_output",
          details: { output: [date], path: [0] },
        }),
      );
    });
  });

  describe("input decoding", () => {
    it("returns the adapter's decoded value for a known type", () => {
      const date = new Date();
      const jobTypes = defineCustomJobTypes(
        createMockConfig({ getTypeNames: () => ["myJob"], decodeInput: () => date }),
      );

      expect(jobTypes.decodeInput("myJob", "iso")).toBe(date);
    });

    it("returns the stored value of a type the registry does not know without calling the adapter", () => {
      const config = createMockConfig({ getTypeNames: () => ["myJob"] });
      const jobTypes = defineCustomJobTypes(config);

      expect(jobTypes.decodeInput("removedJob", { raw: 1 })).toEqual({ raw: 1 });
      expect(config.decodeInput).not.toHaveBeenCalled();
    });

    it("reads the known type names once, when the registry is created", () => {
      const getTypeNames = vi.fn(() => ["myJob"]);
      const jobTypes = defineCustomJobTypes(createMockConfig({ getTypeNames }));

      jobTypes.decodeInput("myJob", {});
      jobTypes.decodeInput("removedJob", {});

      expect(getTypeNames).toHaveBeenCalledTimes(1);
    });

    it("rejects a promise returned by the adapter", () => {
      const jobTypes = defineCustomJobTypes(
        createMockConfig({
          getTypeNames: () => ["myJob"],
          decodeInput: async (_typeName, value) => value,
        }),
      );

      expect(() => jobTypes.decodeInput("myJob", {})).toThrow(
        expect.objectContaining({
          code: "invalid_input",
          message:
            'Decoder for the input of job type "myJob" returned a promise; it must return the value',
        }),
      );
    });

    it("wraps adapter errors as invalid_input carrying only that value", () => {
      const originalError = new Error("Corrupt stored value");
      const jobTypes = defineCustomJobTypes(
        createMockConfig({
          getTypeNames: () => ["myJob"],
          decodeInput: () => {
            throw originalError;
          },
        }),
      );

      expect(() => jobTypes.decodeInput("myJob", "bad")).toThrow(
        expect.objectContaining({
          code: "invalid_input",
          details: { input: "bad" },
          cause: originalError,
        }),
      );
    });
  });

  describe("output decoding", () => {
    it("wraps adapter errors as invalid_output carrying only that value", () => {
      const originalError = new Error("Corrupt stored value");
      const jobTypes = defineCustomJobTypes(
        createMockConfig({
          getTypeNames: () => ["myJob"],
          decodeOutput: () => {
            throw originalError;
          },
        }),
      );

      expect(() => jobTypes.decodeOutput("myJob", "bad")).toThrow(
        expect.objectContaining({
          code: "invalid_output",
          details: { output: "bad" },
          cause: originalError,
        }),
      );
    });

    it("returns the stored value of a type the registry does not know", () => {
      const jobTypes = defineCustomJobTypes(createMockConfig({ getTypeNames: () => ["myJob"] }));

      expect(jobTypes.decodeOutput("removedJob", { raw: 1 })).toEqual({ raw: 1 });
    });
  });

  describe("validateContinueWith", () => {
    it("passes when adapter does not throw", () => {
      const config = createMockConfig();
      const jobTypes = defineCustomJobTypes(config);
      const to = { typeName: "nextJob", input: { data: "test" } };

      expect(() => {
        jobTypes.validateContinueWith("fromJob", to);
      }).not.toThrow();
      expect(config.validateContinueWith).toHaveBeenCalledWith("fromJob", to);
    });

    it("wraps adapter errors in JobTypeValidationError", () => {
      const originalError = new Error("Invalid continuation");
      const jobTypes = defineCustomJobTypes(
        createMockConfig({
          validateContinueWith: () => {
            throw originalError;
          },
        }),
      );

      expect(() => {
        jobTypes.validateContinueWith("fromJob", { typeName: "toJob", input: {} });
      }).toThrow(
        expect.objectContaining({
          code: "invalid_continuation",
          typeName: "fromJob",
          details: { target: { typeName: "toJob", input: {} } },
          cause: originalError,
        }),
      );
    });
  });

  describe("validateBlockers", () => {
    it("passes when adapter does not throw", () => {
      const config = createMockConfig();
      const jobTypes = defineCustomJobTypes(config);
      const blockers = [
        { typeName: "auth", input: { token: "abc" } },
        { typeName: "config", input: { key: "setting" } },
      ];

      expect(() => {
        jobTypes.validateBlockers("main", blockers);
      }).not.toThrow();
      expect(config.validateBlockers).toHaveBeenCalledWith("main", blockers);
    });

    it("wraps adapter errors in JobTypeValidationError", () => {
      const originalError = new Error("Invalid blockers");
      const jobTypes = defineCustomJobTypes(
        createMockConfig({
          validateBlockers: () => {
            throw originalError;
          },
        }),
      );
      const blockers = [{ typeName: "bad", input: {} }];

      expect(() => {
        jobTypes.validateBlockers("main", blockers);
      }).toThrow(
        expect.objectContaining({
          code: "invalid_blockers",
          typeName: "main",
          details: { blockers },
          cause: originalError,
        }),
      );
    });
  });
});

describe("describeJobType", () => {
  const sliceOf = (
    typeNames: string[],
    describeJobType?: Parameters<typeof defineCustomJobTypes>[0]["describeJobType"],
  ) =>
    defineCustomJobTypes({
      getTypeNames: () => typeNames,
      validateEntry: () => {},
      encodeInput: identity,
      decodeInput: identity,
      encodeOutput: identity,
      decodeOutput: identity,
      validateContinueWith: () => {},
      validateBlockers: () => {},
      describeJobType,
    });

  const process = {
    entry: true,
    input: { type: "object", properties: { orderId: { type: "string" } } },
    output: null,
    continueWith: [{ typeName: "ship" }, { input: true }],
    blockers: [],
  };

  it("describes a registered job type with the slice's describeJobType", () => {
    const slice = sliceOf(["process"], () => process);

    expect(slice.describeJobType("process")).toEqual({ typeName: "process", ...process });
    expect(slice.describeJobType("unknown")).toBeUndefined();
  });

  it("requires every field of a description except the name", () => {
    type Described = ReturnType<
      NonNullable<Parameters<typeof defineCustomJobTypes>[0]["describeJobType"]>
    >;

    expectTypeOf<Omit<Described, "blockers">>().not.toExtend<Described>();
    expectTypeOf<Described>().not.toHaveProperty("typeName");
  });

  it("types a client's descriptions by its job types", () => {
    const client = createClient({
      stateAdapter: createInProcessStateAdapter({ mode: "async" }),
      jobTypes: defineJobTypes({
        order: {
          entry: true,
          input: typed<null>(),
          continueWith: typed<{ typeName: "ship" }>(),
        },
        ship: {
          input: typed<null>(),
          output: typed<null>(),
        },
      }),
    });

    expectTypeOf(client.describeJobTypes()).toEqualTypeOf<
      JobTypeDescription<"order" | "ship", "order">[]
    >();
  });

  it("describes nothing when the slice has no describeJobType", () => {
    expect(sliceOf(["audit"]).describeJobType("audit")).toBeUndefined();
  });

  it("routes a merged registry to the slice that owns the type name", () => {
    const merged = mergeJobTypes([
      sliceOf(["process"], () => process),
      sliceOf(["audit"]),
    ] as never);

    expect(merged.describeJobType("process")).toEqual({ typeName: "process", ...process });
    expect(merged.describeJobType("audit")).toBeUndefined();
  });

  it("is what the client describes, with the name only for a slice that does not describe", () => {
    const client = createClient({
      stateAdapter: createInProcessStateAdapter(),
      jobTypes: [sliceOf(["process"], () => process), sliceOf(["audit"])] as never,
    });

    expect(client.describeJobTypes()).toEqual([
      { typeName: "process", ...process },
      { typeName: "audit" },
    ]);
  });

  it("describes a job type whose description throws by its name and warns about them once, together", () => {
    const log = vi.fn();
    const unreadable = new Error("unreadable schema");
    const client = createClient({
      stateAdapter: createInProcessStateAdapter(),
      jobTypes: [
        sliceOf(["process", "ship", "audit"], (typeName) => {
          if (typeName !== "process") throw unreadable;
          return process;
        }),
      ] as never,
      log,
    });

    const described = [
      { typeName: "process", ...process },
      { typeName: "ship" },
      { typeName: "audit" },
    ];
    expect(client.describeJobTypes()).toEqual(described);
    expect(client.describeJobTypes()).toEqual(described);

    expect(log).toHaveBeenCalledOnce();
    const [entry] = log.mock.calls[0];
    expect(entry).toMatchObject({
      type: "job_type_description_error",
      level: "warn",
      data: { typeNames: ["ship", "audit"] },
    });
    expect(entry.error).toBeInstanceOf(AggregateError);
    expect(entry.error.errors).toEqual([unreadable, unreadable]);
  });
});

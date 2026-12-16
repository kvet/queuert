import { describe, expect, it } from "vitest";

import { JobTypeValidationError, UnknownJobTypeError } from "../errors.ts";
import { typed } from "../typed.ts";
import { defineJobTypes } from "./define-job-types.ts";

const jobTypes = defineJobTypes({
  fetch: {
    entry: true,
    input: typed<{ url: string }>(),
    output: typed<{ data: string }>(),
  },
  route: {
    entry: true,
    input: typed<{ path: string }>(),
    continueWith: typed<{ typeName: "ship" | "refund" }>(),
  },
  ship: {
    input: typed<{ id: string }>(),
    output: typed<{ done: boolean }>(),
  },
  refund: {
    input: typed<{ id: string }>(),
    output: typed<{ done: boolean }>(),
  },
  aggregate: {
    entry: true,
    input: typed<null>(),
    output: typed<{ all: string[] }>(),
    blockers: typed<[...{ typeName: "fetch" }[]]>(),
  },
});

const expectValidationError = (run: () => unknown, code: string, typeName: string) => {
  let caught: unknown;
  try {
    run();
  } catch (error) {
    caught = error;
  }
  expect(caught).toBeInstanceOf(JobTypeValidationError);
  expect(caught).toMatchObject({ code, typeName });
};

describe("defineJobTypes registry", () => {
  it("knows its type names", () => {
    expect(jobTypes.getTypeNames()).toEqual(["fetch", "route", "ship", "refund", "aggregate"]);
  });

  it("describes what it knows at runtime: entry, and which values a job type declares", () => {
    expect(jobTypes.describeJobType("fetch")).toEqual({
      typeName: "fetch",
      entry: true,
      input: true,
      output: true,
      continueWith: [],
      blockers: [],
    });
    expect(jobTypes.describeJobType("route")).toEqual({
      typeName: "route",
      entry: true,
      input: true,
      output: null,
      blockers: [],
    });
    expect(jobTypes.describeJobType("aggregate")).toEqual({
      typeName: "aggregate",
      entry: true,
      input: true,
      output: true,
      continueWith: [],
    });
    expect(jobTypes.describeJobType("ship")).toMatchObject({ entry: false });
    expect(jobTypes.describeJobType("unknown")).toBeUndefined();
  });

  describe("validateEntry", () => {
    it("passes for entry types", () => {
      expect(() => {
        jobTypes.validateEntry("fetch");
      }).not.toThrow();
    });

    it("rejects a continuation-only type", () => {
      expectValidationError(
        () => {
          jobTypes.validateEntry("ship");
        },
        "not_entry_point",
        "ship",
      );
    });

    it("rejects an unknown type with UnknownJobTypeError", () => {
      expect(() => {
        jobTypes.validateEntry("unknown");
      }).toThrow(UnknownJobTypeError);
    });
  });

  describe("encode and decode", () => {
    it("passes JSON values through", () => {
      const input = { url: "https://example.com" };

      expect(jobTypes.encodeInput("fetch", input)).toBe(input);
      expect(jobTypes.decodeInput("fetch", input)).toBe(input);
      expect(jobTypes.encodeOutput("fetch", { data: "x" })).toEqual({ data: "x" });
      expect(jobTypes.decodeOutput("fetch", { data: "x" })).toEqual({ data: "x" });
    });

    it("rejects a value that is not JSON-serializable", () => {
      expectValidationError(
        () => jobTypes.encodeInput("fetch", { url: new Date() }),
        "invalid_input",
        "fetch",
      );
    });

    it("names the unknown type and the slice's type names", () => {
      expect(() => jobTypes.encodeInput("unknown", {})).toThrow(
        expect.objectContaining({
          typeName: "unknown",
          registeredTypeNames: ["fetch", "route", "ship", "refund", "aggregate"],
        }),
      );
    });

    it("rejects an input or output for an unknown type with UnknownJobTypeError", () => {
      expect(() => jobTypes.encodeInput("unknown", {})).toThrow(UnknownJobTypeError);
      expect(() => jobTypes.encodeOutput("unknown", {})).toThrow(UnknownJobTypeError);
    });

    it("rejects an output for a type that declares none", () => {
      expectValidationError(() => jobTypes.encodeOutput("route", {}), "invalid_output", "route");
    });

    it("decodes values of unknown types unchanged", () => {
      const stored = { anything: true };

      expect(jobTypes.decodeInput("removed", stored)).toBe(stored);
      expect(jobTypes.decodeOutput("removed", stored)).toBe(stored);
    });
  });

  describe("validateContinueWith", () => {
    it("accepts a continuation to a job type of the slice", () => {
      expect(() => {
        jobTypes.validateContinueWith("route", { typeName: "refund", input: { id: "1" } });
      }).not.toThrow();
    });

    it("rejects a continuation to a job type the slice does not define", () => {
      expectValidationError(
        () => {
          jobTypes.validateContinueWith("route", { typeName: "unknown", input: {} });
        },
        "invalid_continuation",
        "route",
      );
    });

    it("rejects a continuation from an unknown type with UnknownJobTypeError", () => {
      expect(() => {
        jobTypes.validateContinueWith("unknown", { typeName: "refund", input: { id: "1" } });
      }).toThrow(UnknownJobTypeError);
    });

    it("rejects a continuation from a type that declares no continueWith", () => {
      expectValidationError(
        () => {
          jobTypes.validateContinueWith("ship", { typeName: "refund", input: { id: "1" } });
        },
        "invalid_continuation",
        "ship",
      );
    });
  });

  describe("validateBlockers", () => {
    it("accepts blockers for a type that declares them", () => {
      expect(() => {
        jobTypes.validateBlockers("aggregate", [
          { typeName: "fetch", input: { url: "a" } },
          { typeName: "fetch", input: { url: "b" } },
        ]);
      }).not.toThrow();
    });

    it("accepts no blockers for a type that declares none", () => {
      expect(() => {
        jobTypes.validateBlockers("fetch", []);
      }).not.toThrow();
    });

    it("rejects blockers of an unknown type with UnknownJobTypeError", () => {
      expect(() => {
        jobTypes.validateBlockers("unknown", []);
      }).toThrow(UnknownJobTypeError);
    });

    it("rejects blockers for a type that declares none", () => {
      expectValidationError(
        () => {
          jobTypes.validateBlockers("fetch", [{ typeName: "fetch", input: { url: "a" } }]);
        },
        "invalid_blockers",
        "fetch",
      );
    });
  });
});

describe("defineJobTypes definition checks", () => {
  const define = (definitions: unknown, options?: unknown) => () =>
    defineJobTypes(definitions as never, options as never);

  it("rejects a job type that is not an object", () => {
    expect(define({ a: null })).toThrow('Job type "a" is not an object');
  });

  it("rejects a missing input", () => {
    expect(define({ a: { entry: true, output: typed<null>() } })).toThrow(
      'Job type "a" has no input',
    );
  });

  it.each(["input", "output", "continueWith", "blockers"])(
    "rejects %s that is neither typed<T>() nor a Standard Schema",
    (property) => {
      expect(define({ a: { input: typed<null>(), [property]: { typeName: "a" } } })).toThrow(
        `Job type "a" has ${property} that is neither typed<T>() nor a Standard Schema`,
      );
    },
  );

  it("rejects an unknown property", () => {
    expect(define({ a: { input: typed<null>(), outptu: typed<null>() } })).toThrow(
      'Job type "a" has unknown property "outptu"',
    );
  });

  it("rejects an entry that is not a boolean", () => {
    expect(define({ a: { entry: "yes", input: typed<null>() } })).toThrow(
      'Job type "a" has an entry that is not a boolean',
    );
  });

  it("accepts typed<T>() values made by another copy of queuert", () => {
    const otherCopyTyped = Object.freeze({ [Symbol.for("queuert.typed")]: undefined });

    expect(
      define(
        {
          a: {
            entry: true,
            input: otherCopyTyped,
            output: otherCopyTyped,
          },
        },
        { external: otherCopyTyped },
      ),
    ).not.toThrow();
  });

  it("rejects definitions that are not an object", () => {
    expect(define([])).toThrow("Job type definitions must be an object");
  });

  it("rejects an external option that is not typed<T>()", () => {
    expect(define({}, { external: [] })).toThrow("external must be typed<T>()");
  });
});

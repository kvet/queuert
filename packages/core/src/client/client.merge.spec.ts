import { describe, expect, expectTypeOf, it, vi } from "vitest";

import {
  DuplicateJobTypeError,
  JobTypeValidationError,
  UnknownJobTypeError,
  UnknownJobTypesError,
} from "../errors.ts";
import { defineCustomJobTypes } from "../job-types/define-custom-job-types.ts";
import { defineJobTypes } from "../job-types/define-job-types.ts";
import type { BaseJobTypeDefinitions } from "../job-types/job-type.ts";
import type {
  JobTypeContinuation,
  JobTypeEntryNames,
  JobTypeProperty,
} from "../job-types/job-types.resolvers.ts";
import type { JobTypeDefinitions } from "../job-types/job-types.ts";
import { mergeJobTypes } from "../job-types/merge-job-types.ts";
import { createInProcessStateAdapter } from "../state-adapter.in-process/state-adapter.in-process.ts";
import { typed } from "../typed.ts";
import { createClient } from "./client.ts";

const createValidatedRegistry = <T extends BaseJobTypeDefinitions>(typeNames: string[]) => {
  const knownTypes = new Set(typeNames);
  const check = (typeName: string, value: unknown) => {
    if (!knownTypes.has(typeName)) throw new Error(`Unknown type: ${typeName}`);
    return value;
  };
  return defineCustomJobTypes<T>({
    getTypeNames: () => typeNames,
    validateEntry: (typeName) => {
      if (!knownTypes.has(typeName)) throw new Error(`Unknown type: ${typeName}`);
    },
    encodeInput: check,
    decodeInput: check,
    encodeOutput: check,
    decodeOutput: check,
    validateContinueWith: (typeName) => {
      if (!knownTypes.has(typeName)) throw new Error(`Unknown type: ${typeName}`);
    },
    validateBlockers: (typeName) => {
      if (!knownTypes.has(typeName)) throw new Error(`Unknown type: ${typeName}`);
    },
  });
};

describe("mergeJobTypes", () => {
  describe("defineJobTypes registries", () => {
    it("merges two registries", () => {
      const a = defineJobTypes({
        "job-a": {
          entry: true,
          input: typed<{ id: string }>(),
          output: typed<string>(),
        },
      });
      const b = defineJobTypes({
        "job-b": {
          entry: true,
          input: typed<{ count: number }>(),
          output: typed<number>(),
        },
      });

      const mergedJobTypes = mergeJobTypes([a, b]);

      mergedJobTypes.validateEntry("job-a");
      mergedJobTypes.validateEntry("job-b");
      expect(mergedJobTypes.encodeInput("job-a", { id: "test" })).toEqual({ id: "test" });
      expect(mergedJobTypes.encodeInput("job-b", { count: 42 })).toEqual({ count: 42 });
    });

    it("merges three registries", () => {
      const a = defineJobTypes({
        "job-a": {
          entry: true,
          input: typed<string>(),
          output: typed<string>(),
        },
      });
      const b = defineJobTypes({
        "job-b": {
          entry: true,
          input: typed<number>(),
          output: typed<number>(),
        },
      });
      const c = defineJobTypes({
        "job-c": {
          entry: true,
          input: typed<boolean>(),
          output: typed<boolean>(),
        },
      });

      const mergedJobTypes = mergeJobTypes([a, b, c]);

      mergedJobTypes.validateEntry("job-a");
      mergedJobTypes.validateEntry("job-b");
      mergedJobTypes.validateEntry("job-c");
    });

    it("routes each call to the slice that owns the type name", () => {
      const a = defineJobTypes({
        "job-a": {
          entry: true,
          input: typed<{ id: string }>(),
          output: typed<string>(),
        },
      });
      const b = defineJobTypes({
        "job-b": {
          entry: true,
          input: typed<{ count: number }>(),
          output: typed<number>(),
        },
      });

      const mergedJobTypes = mergeJobTypes([a, b]);
      const input = { id: "test" };

      expect(mergedJobTypes.encodeInput("job-a", input)).toEqual(input);
      expect(mergedJobTypes.encodeOutput("job-a", "result")).toEqual("result");
      expect(() => {
        mergedJobTypes.validateContinueWith("job-a", { typeName: "job-b", input: {} });
      }).toThrow(JobTypeValidationError);
      expect(() => {
        mergedJobTypes.validateBlockers("job-b", [{ typeName: "job-a", input: {} }]);
      }).toThrow(JobTypeValidationError);
    });

    it("detects duplicate type names at compile time and at runtime", () => {
      const a = defineJobTypes({
        "job-a": {
          entry: true,
          input: typed<string>(),
          output: typed<string>(),
        },
      });
      const b = defineJobTypes({
        "job-a": {
          entry: true,
          input: typed<number>(),
          output: typed<number>(),
        },
      });

      expect(() =>
        // @ts-expect-error — duplicate "job-a" detected at compile time
        mergeJobTypes([a, b]),
      ).toThrow(DuplicateJobTypeError);
    });

    it("detects duplicates across three registries at compile time and at runtime", () => {
      const a = defineJobTypes({
        "job-a": {
          entry: true,
          input: typed<string>(),
          output: typed<string>(),
        },
      });
      const b = defineJobTypes({
        "job-b": {
          entry: true,
          input: typed<number>(),
          output: typed<number>(),
        },
      });
      const c = defineJobTypes({
        "job-a": {
          entry: true,
          input: typed<boolean>(),
          output: typed<boolean>(),
        },
      });

      expect(() =>
        // @ts-expect-error — "job-a" duplicated between registries a and c
        mergeJobTypes([a, b, c]),
      ).toThrow(DuplicateJobTypeError);
    });

    it("merges a registry with no types alongside a typed registry", () => {
      const empty = defineJobTypes({});
      const typedJobTypes = defineJobTypes({
        "job-a": {
          entry: true,
          input: typed<string>(),
          output: typed<string>(),
        },
      });

      const mergedJobTypes = mergeJobTypes([empty, typedJobTypes]);

      mergedJobTypes.validateEntry("job-a");
      expect(mergedJobTypes.encodeInput("job-a", "hello")).toEqual("hello");
    });

    it("preserves phantom type information", () => {
      const a = defineJobTypes({
        "create-order": {
          entry: true,
          input: typed<{ userId: string }>(),
          output: typed<{ orderId: string }>(),
        },
      });
      const b = defineJobTypes({
        "send-email": {
          entry: true,
          input: typed<{ to: string }>(),
          output: typed<{ sent: boolean }>(),
        },
      });

      const mergedJobTypes = mergeJobTypes([a, b]);

      type MergedDefs = JobTypeDefinitions<typeof mergedJobTypes>;
      expectTypeOf<JobTypeProperty<MergedDefs, "create-order", "input">>().toEqualTypeOf<{
        userId: string;
      }>();
      expectTypeOf<JobTypeProperty<MergedDefs, "send-email", "input">>().toEqualTypeOf<{
        to: string;
      }>();
    });

    it("preserves type information from each slice", () => {
      const a = defineJobTypes({
        "create-order": {
          entry: true,
          input: typed<{ userId: string }>(),
          continueWith: typed<{ typeName: "fulfill-order" }>(),
        },
        "fulfill-order": {
          input: typed<{ orderId: string }>(),
          output: typed<{ shipped: boolean }>(),
        },
      });
      const b = defineJobTypes({
        "send-email": {
          entry: true,
          input: typed<{ to: string }>(),
          output: typed<{ sent: boolean }>(),
        },
      });

      const mergedJobTypes = mergeJobTypes([a, b]);

      type Defs = JobTypeDefinitions<typeof mergedJobTypes>;
      expectTypeOf<JobTypeProperty<Defs, "create-order", "input">>().toEqualTypeOf<{
        userId: string;
      }>();
      expectTypeOf<JobTypeEntryNames<Defs>>().toEqualTypeOf<"create-order" | "send-email">();
      expectTypeOf<JobTypeContinuation<Defs, "create-order">>().toEqualTypeOf<"fulfill-order">();
      expectTypeOf<JobTypeProperty<Defs, "fulfill-order", "input">>().toEqualTypeOf<{
        orderId: string;
      }>();
      expectTypeOf<JobTypeProperty<Defs, "fulfill-order", "output">>().toEqualTypeOf<{
        shipped: boolean;
      }>();
      expectTypeOf<JobTypeProperty<Defs, "send-email", "input">>().toEqualTypeOf<{
        to: string;
      }>();
    });
  });

  describe("validated registries", () => {
    it("delegates to the correct source registry", () => {
      type TypesA = { "job-a": { entry: true; input: string; output: string } };
      type TypesB = { "job-b": { entry: true; input: number; output: number } };

      const a = createValidatedRegistry<TypesA>(["job-a"]);
      const b = createValidatedRegistry<TypesB>(["job-b"]);

      const mergedJobTypes = mergeJobTypes([a, b]);

      mergedJobTypes.validateEntry("job-a");
      mergedJobTypes.validateEntry("job-b");
      expect(mergedJobTypes.encodeInput("job-a", "hello")).toEqual("hello");
      expect(mergedJobTypes.encodeInput("job-b", 42)).toEqual(42);
    });

    it("delegates encodeOutput to the correct source registry", () => {
      type TypesA = { "job-a": { entry: true; input: string; output: string } };
      type TypesB = { "job-b": { entry: true; input: number; output: number } };

      const a = createValidatedRegistry<TypesA>(["job-a"]);
      const b = createValidatedRegistry<TypesB>(["job-b"]);

      const mergedJobTypes = mergeJobTypes([a, b]);

      expect(mergedJobTypes.encodeOutput("job-a", "result")).toEqual("result");
      expect(mergedJobTypes.encodeOutput("job-b", 99)).toEqual(99);
    });

    it("decodes a value of a type no slice owns to its stored value", () => {
      type TypesA = { "job-a": { entry: true; input: string; output: string } };
      type TypesB = { "job-b": { entry: true; input: number; output: number } };

      const a = createValidatedRegistry<TypesA>(["job-a"]);
      const b = createValidatedRegistry<TypesB>(["job-b"]);

      const mergedJobTypes = mergeJobTypes([a, b]);

      expect(mergedJobTypes.decodeOutput("removed-job", { raw: 1 })).toEqual({ raw: 1 });
    });

    it("returns type names from all validated registries", () => {
      type TypesA = { "job-a": { entry: true; input: string; output: string } };
      type TypesB = { "job-b": { entry: true; input: number; output: number } };

      const a = createValidatedRegistry<TypesA>(["job-a"]);
      const b = createValidatedRegistry<TypesB>(["job-b"]);

      const mergedJobTypes = mergeJobTypes([a, b]);

      expect(mergedJobTypes.getTypeNames()).toEqual(expect.arrayContaining(["job-a", "job-b"]));
      expect(mergedJobTypes.getTypeNames()).toHaveLength(2);
    });

    it("merges a validated registry with no types alongside a typed registry", () => {
      type TypesA = Record<never, never>;
      type TypesB = { "job-b": { entry: true; input: number; output: number } };

      const a = createValidatedRegistry<TypesA>([]);
      const b = createValidatedRegistry<TypesB>(["job-b"]);

      const mergedJobTypes = mergeJobTypes([a, b]);

      expect(mergedJobTypes.getTypeNames()).toEqual(["job-b"]);
      mergedJobTypes.validateEntry("job-b");
    });

    it("throws UnknownJobTypeError for unknown type when all registries are validated", () => {
      type TypesA = { "job-a": { entry: true; input: string; output: string } };
      type TypesB = { "job-b": { entry: true; input: number; output: number } };

      const a = createValidatedRegistry<TypesA>(["job-a"]);
      const b = createValidatedRegistry<TypesB>(["job-b"]);

      const mergedJobTypes = mergeJobTypes([a, b]);

      expect(() => {
        mergedJobTypes.validateEntry("job-unknown");
      }).toThrow(UnknownJobTypeError);
    });

    it("UnknownJobTypeError carries the type name and registered names", () => {
      expect.assertions(3);
      type TypesA = { "job-a": { entry: true; input: string; output: string } };
      type TypesB = { "job-b": { entry: true; input: number; output: number } };

      const a = createValidatedRegistry<TypesA>(["job-a"]);
      const b = createValidatedRegistry<TypesB>(["job-b"]);

      const mergedJobTypes = mergeJobTypes([a, b]);

      try {
        mergedJobTypes.encodeInput("job-unknown", { x: 1 });
      } catch (error) {
        expect(error).toBeInstanceOf(UnknownJobTypeError);
        const unknownError = error as UnknownJobTypeError;
        expect(unknownError.typeName).toBe("job-unknown");
        expect([...unknownError.registeredTypeNames].sort()).toEqual(["job-a", "job-b"]);
      }
    });

    it("createChains reports every item whose type no slice owns", () => {
      type TypesA = { "job-a": { entry: true; input: string; output: string } };
      type TypesB = { "job-b": { entry: true; input: number; output: number } };
      using stateAdapter = createInProcessStateAdapter();
      const client = createClient({
        stateAdapter,
        jobTypes: mergeJobTypes([
          createValidatedRegistry<TypesA>(["job-a"]),
          createValidatedRegistry<TypesB>(["job-b"]),
        ]),
      });

      expect(() =>
        stateAdapter.withTransaction((txCtx) =>
          client.createChains({
            ...txCtx,
            items: [
              // @ts-expect-error testing runtime validation
              { typeName: "job-missing", input: "x" },
              { typeName: "job-a", input: "x" },
              // @ts-expect-error testing runtime validation
              { typeName: "job-other", input: 1 },
            ],
          }),
        ),
      ).toThrow(
        expect.objectContaining({
          constructor: UnknownJobTypesError,
          itemIndexes: [0, 2],
          errors: [
            expect.objectContaining({ typeName: "job-missing" }),
            expect.objectContaining({ typeName: "job-other" }),
          ],
        }),
      );
    });

    it("UnknownJobTypeError fires across every routed method", () => {
      type TypesA = { "job-a": { entry: true; input: string; output: string } };
      type TypesB = { "job-b": { entry: true; input: number; output: number } };
      const a = createValidatedRegistry<TypesA>(["job-a"]);
      const b = createValidatedRegistry<TypesB>(["job-b"]);

      const mergedJobTypes = mergeJobTypes([a, b]);

      const target = { typeName: "job-a", input: "x" };
      expect(() => {
        mergedJobTypes.validateEntry("missing");
      }).toThrow(UnknownJobTypeError);
      expect(() => mergedJobTypes.encodeInput("missing", {})).toThrow(UnknownJobTypeError);
      expect(() => {
        mergedJobTypes.validateContinueWith("missing", target);
      }).toThrow(UnknownJobTypeError);
      expect(() => {
        mergedJobTypes.validateBlockers("missing", [target]);
      }).toThrow(UnknownJobTypeError);
    });

    it("delegates validateContinueWith and validateBlockers", () => {
      type TypesA = { "job-a": { entry: true; input: string; output: string } };
      const configA: Parameters<typeof defineCustomJobTypes<TypesA>>[0] = {
        getTypeNames: () => ["job-a"],
        validateEntry: vi.fn(),
        encodeInput: vi.fn((_typeName: string, input: unknown) => input),
        decodeInput: vi.fn((_typeName: string, input: unknown) => input),
        encodeOutput: vi.fn((_typeName: string, output: unknown) => output),
        decodeOutput: vi.fn((_typeName: string, output: unknown) => output),
        validateContinueWith: vi.fn((typeName) => {
          if (typeName !== "job-a") throw new Error("unknown");
        }),
        validateBlockers: vi.fn((typeName) => {
          if (typeName !== "job-a") throw new Error("unknown");
        }),
      };
      type TypesB = { "job-b": { entry: true; input: number; output: number } };

      const a = defineCustomJobTypes<TypesA>(configA);
      const b = createValidatedRegistry<TypesB>(["job-b"]);

      const mergedJobTypes = mergeJobTypes([a, b]);
      const target = { typeName: "job-b", input: 42 };

      mergedJobTypes.validateContinueWith("job-a", target);
      expect(configA.validateContinueWith).toHaveBeenCalledWith("job-a", target);

      mergedJobTypes.validateBlockers("job-a", [target]);
      expect(configA.validateBlockers).toHaveBeenCalledWith("job-a", [target]);
    });

    it("throws DuplicateJobTypeError for overlapping type names at runtime", () => {
      type TypesA = { "shared-job": { entry: true; input: string; output: string } };
      type TypesB = { "shared-job": { entry: true; input: number; output: number } };

      const a = createValidatedRegistry<TypesA>(["shared-job"]);
      const b = createValidatedRegistry<TypesB>(["shared-job"]);

      expect(() => {
        // @ts-expect-error — also detected at compile time
        mergeJobTypes([a, b]);
      }).toThrow(DuplicateJobTypeError);
    });

    it("includes duplicate type names in the error", () => {
      expect.assertions(2);

      type TypesA = {
        "job-a": { entry: true; input: string; output: string };
        overlap: { entry: true; input: string; output: string };
      };
      type TypesB = {
        "job-b": { entry: true; input: number; output: number };
        overlap: { entry: true; input: number; output: number };
      };

      const a = createValidatedRegistry<TypesA>(["job-a", "overlap"]);
      const b = createValidatedRegistry<TypesB>(["job-b", "overlap"]);

      try {
        // @ts-expect-error — duplicate "overlap"
        mergeJobTypes([a, b]);
      } catch (error) {
        expect(error).toBeInstanceOf(DuplicateJobTypeError);
        expect((error as DuplicateJobTypeError).duplicateTypeNames).toEqual(["overlap"]);
      }
    });

    it("detects duplicates across three validated registries at runtime", () => {
      type TypesA = { "job-a": { entry: true; input: string; output: string } };
      type TypesB = { "job-b": { entry: true; input: number; output: number } };
      type TypesC = { "job-a": { entry: true; input: boolean; output: boolean } };

      const a = createValidatedRegistry<TypesA>(["job-a"]);
      const b = createValidatedRegistry<TypesB>(["job-b"]);
      const c = createValidatedRegistry<TypesC>(["job-a"]);

      expect(() => {
        // @ts-expect-error — "job-a" duplicated between registries a and c
        mergeJobTypes([a, b, c]);
      }).toThrow(DuplicateJobTypeError);
    });

    it("propagates validation errors without swallowing them", () => {
      type TypesA = { "job-a": { entry: true; input: { id: string }; output: string } };
      type TypesB = { "job-b": { entry: true; input: number; output: number } };

      const a = defineCustomJobTypes<TypesA>({
        getTypeNames: () => ["job-a"],
        validateEntry: () => {},
        encodeInput: (_typeName, input) => {
          if (typeof (input as { id: unknown }).id !== "string") {
            throw new Error("id must be a string");
          }
          return input;
        },
        decodeInput: (_typeName, input) => input,
        encodeOutput: (_typeName, output) => output,
        decodeOutput: (_typeName, output) => output,
        validateContinueWith: () => {},
        validateBlockers: () => {},
      });
      const b = createValidatedRegistry<TypesB>(["job-b"]);

      const mergedJobTypes = mergeJobTypes([a, b]);

      expect(() => mergedJobTypes.encodeInput("job-a", { id: 123 })).toThrow(
        JobTypeValidationError,
      );
    });
  });

  describe("cross-slice external references", () => {
    it("allows cross-slice blocker references after merging", () => {
      const notifications = defineJobTypes({
        "notifications.send": {
          entry: true,
          input: typed<{ userId: string; message: string }>(),
          output: typed<{ sentAt: string }>(),
        },
      });

      const orders = defineJobTypes(
        {
          "orders.create": {
            entry: true,
            input: typed<{ userId: string }>(),
            output: typed<{ orderId: string }>(),
            blockers: typed<[{ typeName: "notifications.send" }]>(),
          },
        },
        { external: typed<typeof notifications>() },
      );

      const mergedJobTypes = mergeJobTypes([notifications, orders]);

      type MergedDefs = JobTypeDefinitions<typeof mergedJobTypes>;
      expectTypeOf<JobTypeProperty<MergedDefs, "notifications.send", "input">>().toExtend<{
        userId: string;
      }>();
      expectTypeOf<JobTypeProperty<MergedDefs, "orders.create", "input">>().toExtend<{
        userId: string;
      }>();

      mergedJobTypes.validateEntry("notifications.send");
      mergedJobTypes.validateEntry("orders.create");
    });
  });

  describe("mixed defineJobTypes + defineCustomJobTypes registries", () => {
    it("routes each type name to its own registry", () => {
      const defined = defineJobTypes({
        "define-job": {
          entry: true,
          input: typed<{ id: string }>(),
          output: typed<string>(),
        },
      });

      let validateEntryCalled = false;
      const checkOnly = (typeName: string, value: unknown): unknown => {
        if (typeName !== "validated-job") throw new Error(`Unknown: ${typeName}`);
        return value;
      };
      const validated = defineCustomJobTypes<{
        "validated-job": { entry: true; input: { name: string }; output: number };
      }>({
        getTypeNames: () => ["validated-job"],
        validateEntry: (typeName) => {
          if (typeName !== "validated-job") throw new Error(`Unknown: ${typeName}`);
          validateEntryCalled = true;
        },
        encodeInput: checkOnly,
        decodeInput: checkOnly,
        encodeOutput: checkOnly,
        decodeOutput: checkOnly,
        validateContinueWith: (typeName) => {
          if (typeName !== "validated-job") throw new Error(`Unknown: ${typeName}`);
        },
        validateBlockers: (typeName) => {
          if (typeName !== "validated-job") throw new Error(`Unknown: ${typeName}`);
        },
      });

      const mergedJobTypes = mergeJobTypes([defined, validated]);

      mergedJobTypes.validateEntry("validated-job");
      expect(validateEntryCalled).toBe(true);

      mergedJobTypes.validateEntry("define-job");
      expect(mergedJobTypes.encodeInput("define-job", { id: "test" })).toEqual({ id: "test" });
    });

    it("returns the type names of every registry", () => {
      const defined = defineJobTypes({
        "define-job": {
          entry: true,
          input: typed<string>(),
          output: typed<string>(),
        },
      });
      const validated = createValidatedRegistry<{
        "validated-job": { entry: true; input: number; output: number };
      }>(["validated-job"]);

      const mergedJobTypes = mergeJobTypes([defined, validated]);

      expect(mergedJobTypes.getTypeNames()).toEqual(["define-job", "validated-job"]);
    });

    it("passes values of defineJobTypes types through unchanged", () => {
      const defined = defineJobTypes({
        "define-job": {
          entry: true,
          input: typed<{ id: string }>(),
          output: typed<string>(),
        },
      });
      const validated = createValidatedRegistry<{
        "validated-job": { entry: true; input: number; output: number };
      }>(["validated-job"]);

      const mergedJobTypes = mergeJobTypes([defined, validated]);
      const value = { id: "test" };

      expect(mergedJobTypes.encodeInput("define-job", value)).toBe(value);
      expect(mergedJobTypes.decodeInput("define-job", value)).toBe(value);
    });
  });

  describe("2-level merge (merge of merges)", () => {
    it("preserves type information through nested defineJobTypes merges", () => {
      const a = defineJobTypes({
        "slice-a": {
          entry: true,
          input: typed<{ a: string }>(),
          continueWith: typed<{ typeName: "slice-a2" }>(),
        },
        "slice-a2": {
          input: typed<{ x: number }>(),
          output: typed<{ doneA: boolean }>(),
        },
      });
      const b = defineJobTypes({
        "slice-b": {
          entry: true,
          input: typed<{ b: number }>(),
          output: typed<{ doneB: boolean }>(),
        },
      });
      const c = defineJobTypes({
        "slice-c": {
          entry: true,
          input: typed<{ c: boolean }>(),
          output: typed<{ doneC: string }>(),
        },
      });

      const ab = mergeJobTypes([a, b]);
      const mergedJobTypes = mergeJobTypes([ab, c]);

      type Defs = JobTypeDefinitions<typeof mergedJobTypes>;
      expectTypeOf<JobTypeEntryNames<Defs>>().toEqualTypeOf<"slice-a" | "slice-b" | "slice-c">();
      expectTypeOf<JobTypeContinuation<Defs, "slice-a">>().toEqualTypeOf<"slice-a2">();
      expectTypeOf<JobTypeProperty<Defs, "slice-a2", "input">>().toEqualTypeOf<{
        x: number;
      }>();
      expectTypeOf<JobTypeProperty<Defs, "slice-b", "input">>().toEqualTypeOf<{
        b: number;
      }>();
      expectTypeOf<JobTypeProperty<Defs, "slice-c", "input">>().toEqualTypeOf<{
        c: boolean;
      }>();

      mergedJobTypes.validateEntry("slice-a");
      mergedJobTypes.validateEntry("slice-b");
      mergedJobTypes.validateEntry("slice-c");
    });

    it("preserves type information through nested validated merges", () => {
      type TypesA = { "job-a": { entry: true; input: { a: string }; output: string } };
      type TypesB = { "job-b": { entry: true; input: { b: number }; output: number } };
      type TypesC = { "job-c": { entry: true; input: { c: boolean }; output: boolean } };

      const a = createValidatedRegistry<TypesA>(["job-a"]);
      const b = createValidatedRegistry<TypesB>(["job-b"]);
      const c = createValidatedRegistry<TypesC>(["job-c"]);

      const ab = mergeJobTypes([a, b]);
      const mergedJobTypes = mergeJobTypes([ab, c]);

      type Defs = JobTypeDefinitions<typeof mergedJobTypes>;
      expectTypeOf<JobTypeProperty<Defs, "job-a", "input">>().toEqualTypeOf<{
        a: string;
      }>();
      expectTypeOf<JobTypeProperty<Defs, "job-b", "input">>().toEqualTypeOf<{
        b: number;
      }>();
      expectTypeOf<JobTypeProperty<Defs, "job-c", "input">>().toEqualTypeOf<{
        c: boolean;
      }>();

      expect(mergedJobTypes.getTypeNames()).toEqual(
        expect.arrayContaining(["job-a", "job-b", "job-c"]),
      );
      expect(mergedJobTypes.getTypeNames()).toHaveLength(3);
      mergedJobTypes.validateEntry("job-a");
      mergedJobTypes.validateEntry("job-b");
      mergedJobTypes.validateEntry("job-c");
    });

    it("detects duplicates across nested merges at compile time and at runtime", () => {
      const a = defineJobTypes({
        shared: {
          entry: true,
          input: typed<string>(),
          output: typed<string>(),
        },
      });
      const b = defineJobTypes({
        other: {
          entry: true,
          input: typed<number>(),
          output: typed<number>(),
        },
      });
      const c = defineJobTypes({
        shared: {
          entry: true,
          input: typed<boolean>(),
          output: typed<boolean>(),
        },
      });

      const ab = mergeJobTypes([a, b]);

      expect(() =>
        // @ts-expect-error — "shared" duplicated between ab and c
        mergeJobTypes([ab, c]),
      ).toThrow(DuplicateJobTypeError);
    });
  });
});

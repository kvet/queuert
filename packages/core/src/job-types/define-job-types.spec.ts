import { describe, expect, expectTypeOf, it } from "vitest";

import { type Typed, typed } from "../typed.ts";
import { defineJobTypes } from "./define-job-types.ts";
import type {
  BlockerChains,
  CompletedBlockerChains,
  JobTypeBlockedNames,
  JobTypeChainNames,
  JobTypeContinuation,
  JobTypeEntryDefinitions,
  JobTypeReachingEntry,
  ResolvedChain,
  ResolvedJob,
} from "./job-types.resolvers.ts";
import type { JobTypeDefinitions, JobTypes } from "./job-types.ts";
import type { JobTypesDefinitions } from "./merge-job-types.ts";

describe("defineJobTypes", () => {
  describe("validation", () => {
    it("allows valid job type definitions", () => {
      // All valid JSON-like types should work
      const defs = defineJobTypes({
        nullInput: {
          input: typed<null>(),
          output: typed<{ done: true }>(),
        },
        booleanInput: {
          input: typed<boolean>(),
          output: typed<{ done: true }>(),
        },
        numberInput: {
          input: typed<number>(),
          output: typed<{ done: true }>(),
        },
        stringInput: {
          input: typed<string>(),
          output: typed<{ done: true }>(),
        },
        objectInput: {
          input: typed<{ foo: string; bar: number }>(),
          output: typed<{ done: true }>(),
        },
        arrayInput: {
          input: typed<string[]>(),
          output: typed<{ done: true }>(),
        },
        nestedInput: {
          input: typed<{ nested: { deeply: { value: number }[] } }>(),
          output: typed<{ done: true }>(),
        },
      });

      expectTypeOf<JobTypeDefinitions<typeof defs>>().toHaveProperty("nullInput");
      expectTypeOf<JobTypeDefinitions<typeof defs>>().toHaveProperty("booleanInput");
      expectTypeOf<JobTypeDefinitions<typeof defs>>().toHaveProperty("numberInput");
      expectTypeOf<JobTypeDefinitions<typeof defs>>().toHaveProperty("stringInput");
      expectTypeOf<JobTypeDefinitions<typeof defs>>().toHaveProperty("objectInput");
      expectTypeOf<JobTypeDefinitions<typeof defs>>().toHaveProperty("arrayInput");
      expectTypeOf<JobTypeDefinitions<typeof defs>>().toHaveProperty("nestedInput");
    });

    it("rejects void as input", () => {
      defineJobTypes({
        // @ts-expect-error void is not allowed as input
        invalid: {
          input: typed<void>(),
          output: typed<{ done: true }>(),
        },
      });
    });

    it("rejects undefined as input", () => {
      defineJobTypes({
        // @ts-expect-error undefined is not allowed as input
        invalid: {
          input: typed<undefined>(),
          output: typed<{ done: true }>(),
        },
      });
    });

    it("rejects void as terminal output", () => {
      defineJobTypes({
        // @ts-expect-error void is not allowed as terminal output
        invalid: {
          input: typed<null>(),
          output: typed<void>(),
        },
      });
    });

    it("rejects undefined as terminal output", () => {
      defineJobTypes({
        // @ts-expect-error undefined is not allowed as terminal output
        invalid: {
          input: typed<null>(),
          output: typed<undefined>(),
        },
      });
    });

    it("allows pure continuation outputs", () => {
      // Pure continuation output should be valid
      const defs = defineJobTypes({
        first: {
          entry: true,
          input: typed<null>(),
          continueWith: typed<{ typeName: "second" }>(),
        },
        second: {
          input: typed<null>(),
          output: typed<{ done: true }>(),
        },
      });

      expectTypeOf<JobTypeDefinitions<typeof defs>>().toHaveProperty("first");
      expectTypeOf<JobTypeDefinitions<typeof defs>>().toHaveProperty("second");
    });

    it("allows mixed continuation and terminal outputs", () => {
      // Can continue or complete (continueWith with non-null output)
      const defs = defineJobTypes({
        loop: {
          input: typed<{ counter: number }>(),
          output: typed<{ done: true }>(),
          continueWith: typed<{ typeName: "loop" }>(),
        },
      });

      expectTypeOf<JobTypeDefinitions<typeof defs>>().toHaveProperty("loop");
    });

    it("rejects continueWith referencing undefined job type", () => {
      defineJobTypes({
        // @ts-expect-error "nonexistent" is not a defined job type
        start: {
          input: typed<null>(),
          continueWith: typed<{ typeName: "nonexistent" }>(),
        },
      });
    });

    it("rejects blockers referencing undefined job type", () => {
      defineJobTypes({
        // @ts-expect-error "nonexistent" is not a defined job type
        main: {
          input: typed<null>(),
          output: typed<{ done: true }>(),
          blockers: typed<[{ typeName: "nonexistent" }]>(),
        },
      });
    });

    it("rejects blockers referencing continuation-only job type", () => {
      defineJobTypes({
        start: {
          entry: true,
          input: typed<null>(),
          continueWith: typed<{ typeName: "internal" }>(),
        },
        internal: {
          input: typed<null>(),
          output: typed<{ done: true }>(),
        },
        // @ts-expect-error "internal" is a continuation-only type, cannot be a blocker
        main: {
          entry: true,
          input: typed<{ id: string }>(),
          output: typed<{ result: number }>(),
          blockers: typed<[{ typeName: "internal" }]>(),
        },
      });
    });

    it("allows valid continueWith references", () => {
      const defs = defineJobTypes({
        first: {
          entry: true,
          input: typed<null>(),
          continueWith: typed<{ typeName: "second" }>(),
        },
        second: {
          input: typed<null>(),
          output: typed<{ done: true }>(),
        },
      });

      expectTypeOf<JobTypeDefinitions<typeof defs>>().toHaveProperty("first");
      expectTypeOf<JobTypeDefinitions<typeof defs>>().toHaveProperty("second");
    });

    it("allows valid blocker references", () => {
      const defs = defineJobTypes({
        blocker: {
          entry: true,
          input: typed<{ value: number }>(),
          output: typed<{ result: number }>(),
        },
        main: {
          entry: true,
          input: typed<null>(),
          output: typed<{ done: true }>(),
          blockers: typed<[{ typeName: "blocker" }]>(),
        },
      });

      expectTypeOf<JobTypeDefinitions<typeof defs>>().toHaveProperty("blocker");
      expectTypeOf<JobTypeDefinitions<typeof defs>>().toHaveProperty("main");
    });

    // Plain terminal / continuing definitions take a cheap validation fast path;
    // these cases sit on its boundary and must behave as the full validation does.
    describe("fast-path boundaries", () => {
      it("accepts many plain terminal and continuing definitions", () => {
        const defs = defineJobTypes({
          a: {
            entry: true,
            input: typed<{ a: number }>(),
            continueWith: typed<{ typeName: "b" | "c" }>(),
          },
          b: {
            input: typed<{ b: string }>(),
            continueWith: typed<{ typeName: "d" }>(),
          },
          c: {
            input: typed<null>(),
            output: typed<{ c: true }>(),
          },
          d: {
            input: typed<string[]>(),
            output: typed<0>(),
          },
        });

        expectTypeOf<keyof JobTypeDefinitions<typeof defs>>().toEqualTypeOf<
          "a" | "b" | "c" | "d"
        >();
      });

      it("accepts an explicitly undefined output on a continuing type", () => {
        const defs = defineJobTypes({
          first: {
            entry: true,
            input: typed<null>(),
            continueWith: typed<{ typeName: "second" }>(),
          },
          second: {
            input: typed<null>(),
            output: typed<{ done: true }>(),
          },
        });

        expectTypeOf<JobTypeDefinitions<typeof defs>>().toHaveProperty("first");
      });

      it("accepts an explicitly undefined continueWith on a terminal type", () => {
        const defs = defineJobTypes({
          only: {
            entry: true,
            input: typed<null>(),
            output: typed<{ done: true }>(),
          },
        });

        expectTypeOf<JobTypeDefinitions<typeof defs>>().toHaveProperty("only");
      });

      it("rejects a terminal type without output", () => {
        defineJobTypes({
          // @ts-expect-error a type without continueWith must declare an output
          invalid: {
            entry: true,
            input: typed<null>(),
          },
        });
      });

      it("rejects any as input", () => {
        defineJobTypes({
          // @ts-expect-error any collapses to never under the void/undefined check
          invalid: {
            entry: true,
            input: typed<any>(),
            output: typed<{ done: true }>(),
          },
        });
      });

      it("rejects a continueWith whose name union includes an unknown type", () => {
        defineJobTypes({
          // @ts-expect-error "nonexistent" is not a defined job type
          start: {
            entry: true,
            input: typed<null>(),
            continueWith: typed<{ typeName: "end" | "nonexistent" }>(),
          },
          end: {
            input: typed<null>(),
            output: typed<{ done: true }>(),
          },
        });
      });

      it("rejects a continueWith to never", () => {
        defineJobTypes({
          // @ts-expect-error a continuation must name at least one type
          start: {
            entry: true,
            input: typed<null>(),
            continueWith: typed<{ typeName: never }>(),
          },
        });
      });

      it("rejects a union of individually valid definitions", () => {
        const pick = <T>(value: T): T => value;
        defineJobTypes({
          // @ts-expect-error a definition must be a single shape, not a union of shapes
          mixed: pick<
            | { entry: true; input: Typed<{ a: 1 }>; output: Typed<{ done: true }> }
            | { entry: true; input: Typed<{ b: 1 }>; continueWith: Typed<{ typeName: "end" }> }
          >({ entry: true, input: typed<{ a: 1 }>(), output: typed<{ done: true }>() }),
          end: {
            input: typed<null>(),
            output: typed<{ done: true }>(),
          },
        });
      });
    });
  });
});

describe("value shape", () => {
  it("maps values to job type definitions", () => {
    const jobTypes = defineJobTypes({
      fetch: {
        entry: true,
        input: typed<{ url: string }>(),
        output: typed<{ data: string }>(),
      },
      route: {
        entry: true,
        input: typed<{ path: string }>(),
        continueWith: typed<{ typeName: "a" | "b" } | { input: { payload: string } }>(),
      },
      a: {
        input: typed<{ payload: string }>(),
        output: typed<{ ok: true }>(),
      },
      b: {
        input: typed<{ payload: string }>(),
        output: typed<null>(),
      },
      aggregate: {
        entry: true,
        input: typed<null>(),
        output: typed<{ all: string[] }>(),
        blockers: typed<[{ typeName: "fetch" }, ...{ input: { url: string } }[]]>(),
      },
    });

    expectTypeOf<JobTypeDefinitions<typeof jobTypes>>().toEqualTypeOf<{
      fetch: { entry: true; input: { url: string }; output: { data: string } };
      route: {
        entry: true;
        input: { path: string };
        continueWith: { typeName: "a" | "b" } | { input: { payload: string } };
      };
      a: { input: { payload: string }; output: { ok: true } };
      b: { input: { payload: string }; output: null };
      aggregate: {
        entry: true;
        input: null;
        output: { all: string[] };
        blockers: [{ typeName: "fetch" }, ...{ input: { url: string } }[]];
      };
    }>();
  });

  it("accepts definitions declared apart with `as const`", () => {
    const send = {
      entry: true,
      input: typed<{ to: string }>(),
      output: typed<{ sent: true }>(),
    } as const;

    const jobTypes = defineJobTypes({ send });

    expectTypeOf<JobTypeDefinitions<typeof jobTypes>["send"]["entry"]>().toEqualTypeOf<true>();
  });

  it("rejects an unknown property", () => {
    expect(() =>
      defineJobTypes({
        // @ts-expect-error "outptu" is not a job type property
        a: {
          entry: true,
          input: typed<null>(),
          output: typed<null>(),
          outptu: typed<null>(),
        },
      }),
    ).toThrow(Error);
  });

  it("rejects an entry widened to boolean", () => {
    const widened = { entry: true as boolean, input: typed<null>(), output: typed<null>() };

    defineJobTypes({
      // @ts-expect-error entry must be a literal so the type and the runtime agree
      a: widened,
    });
  });

  it("rejects a missing input", () => {
    expect(() =>
      defineJobTypes({
        // @ts-expect-error input is required
        a: {
          entry: true,
          output: typed<null>(),
        },
      }),
    ).toThrow(Error);
  });

  it("rejects an input that is not typed<T>()", () => {
    expect(() =>
      defineJobTypes({
        // @ts-expect-error input must be typed<T>()
        a: {
          entry: true,
          input: { id: "x" },
          output: typed<null>(),
        },
      }),
    ).toThrow(Error);
  });

  it("rejects a continueWith written as a value", () => {
    expect(() =>
      defineJobTypes({
        // @ts-expect-error continueWith must be typed<T>()
        a: {
          entry: true,
          input: typed<null>(),
          continueWith: { typeName: "b" },
        },
        b: {
          input: typed<null>(),
          output: typed<null>(),
        },
      }),
    ).toThrow(Error);
  });

  it("reports a shape error on its own job type only", () => {
    expect(() =>
      defineJobTypes({
        // @ts-expect-error blockers must be typed<T>()
        a: {
          entry: true,
          input: typed<null>(),
          output: typed<null>(),
          blockers: [],
        },
        b: {
          entry: true,
          input: typed<null>(),
          output: typed<null>(),
        },
      }),
    ).toThrow(Error);
  });
});

describe("external references (TExternal)", () => {
  it("rejects nominal continueWith referencing an external type", () => {
    const notificationJobTypes = defineJobTypes({
      "notifications.send": {
        entry: true,
        input: typed<{ userId: string; message: string }>(),
        output: typed<{ sentAt: string }>(),
      },
    });

    defineJobTypes(
      {
        // @ts-expect-error continueWith cannot reference external types
        "orders.create": {
          entry: true,
          input: typed<{ userId: string }>(),
          continueWith: typed<{ typeName: "notifications.send" }>(),
        },
      },
      { external: typed<typeof notificationJobTypes>() },
    );
  });

  it("rejects structural continueWith referencing an external type", () => {
    const notificationJobTypes = defineJobTypes({
      "notifications.send": {
        entry: true,
        input: typed<{ userId: string; message: string }>(),
        output: typed<{ sentAt: string }>(),
      },
    });

    defineJobTypes(
      {
        "orders.create": {
          entry: true,
          input: typed<{ userId: string }>(),
          continueWith: typed<{ input: { userId: string; message: string } }>(),
        },
      },
      { external: typed<typeof notificationJobTypes>() },
    );
  });

  it("allows continueWith referencing a local type when TExternal is present", () => {
    const notificationJobTypes = defineJobTypes({
      "notifications.send": {
        entry: true,
        input: typed<{ userId: string; message: string }>(),
        output: typed<{ sentAt: string }>(),
      },
    });

    const orderJobTypes = defineJobTypes(
      {
        "orders.create": {
          entry: true,
          input: typed<{ userId: string }>(),
          continueWith: typed<{ typeName: "orders.fulfill" }>(),
        },
        "orders.fulfill": {
          input: typed<{ userId: string; orderId: string }>(),
          output: typed<{ fulfilled: boolean }>(),
        },
      },
      { external: typed<typeof notificationJobTypes>() },
    );

    expectTypeOf<JobTypeDefinitions<typeof orderJobTypes>>().toHaveProperty("orders.create");
    expectTypeOf<JobTypeDefinitions<typeof orderJobTypes>>().toHaveProperty("orders.fulfill");
  });

  it("allows nominal blockers referencing an external entry type", () => {
    const notificationJobTypes = defineJobTypes({
      "notifications.send": {
        entry: true,
        input: typed<{ userId: string; message: string }>(),
        output: typed<{ sentAt: string }>(),
      },
    });

    const orderJobTypes = defineJobTypes(
      {
        "orders.create": {
          entry: true,
          input: typed<{ userId: string }>(),
          output: typed<{ orderId: string }>(),
          blockers: typed<[{ typeName: "notifications.send" }]>(),
        },
      },
      { external: typed<typeof notificationJobTypes>() },
    );

    expectTypeOf<JobTypeDefinitions<typeof orderJobTypes>>().toHaveProperty("orders.create");
  });

  it("allows structural blockers referencing an external type", () => {
    const notificationJobTypes = defineJobTypes({
      "notifications.send": {
        entry: true,
        input: typed<{ userId: string; message: string }>(),
        output: typed<{ sentAt: string }>(),
      },
    });

    const orderJobTypes = defineJobTypes(
      {
        "orders.create": {
          entry: true,
          input: typed<{ userId: string }>(),
          output: typed<{ orderId: string }>(),
          blockers: typed<[{ input: { userId: string; message: string } }]>(),
        },
      },
      { external: typed<typeof notificationJobTypes>() },
    );

    expectTypeOf<JobTypeDefinitions<typeof orderJobTypes>>().toHaveProperty("orders.create");
  });

  it("allows structural blockers when external defs are a union of slices (multi-slice external)", () => {
    const notificationJobTypes = defineJobTypes({
      "notifications.send": {
        entry: true,
        input: typed<{ userId: string; message: string }>(),
        output: typed<{ sentAt: string }>(),
      },
    });
    const paymentJobTypes = defineJobTypes({
      "payments.charge": {
        entry: true,
        input: typed<{ amount: number }>(),
        output: typed<{ receiptId: string }>(),
      },
    });
    type ExternalUnion = JobTypesDefinitions<
      readonly [typeof notificationJobTypes, typeof paymentJobTypes]
    >;

    const matchesFirst = defineJobTypes(
      {
        "orders.create": {
          entry: true,
          input: typed<{ userId: string }>(),
          output: typed<{ orderId: string }>(),
          blockers: typed<[{ input: { userId: string; message: string } }]>(),
        },
      },
      { external: typed<JobTypes<ExternalUnion>>() },
    );
    expectTypeOf<JobTypeDefinitions<typeof matchesFirst>>().toHaveProperty("orders.create");

    const matchesSecond = defineJobTypes(
      {
        "orders.create": {
          entry: true,
          input: typed<{ userId: string }>(),
          output: typed<{ orderId: string }>(),
          blockers: typed<[{ input: { amount: number } }]>(),
        },
      },
      { external: typed<JobTypes<ExternalUnion>>() },
    );
    expectTypeOf<JobTypeDefinitions<typeof matchesSecond>>().toHaveProperty("orders.create");

    const mixed = defineJobTypes(
      {
        "orders.create": {
          entry: true,
          input: typed<{ userId: string }>(),
          output: typed<{ orderId: string }>(),
          blockers:
            typed<
              [{ input: { userId: string; message: string } }, { typeName: "payments.charge" }]
            >(),
        },
      },
      { external: typed<JobTypes<ExternalUnion>>() },
    );
    expectTypeOf<JobTypeDefinitions<typeof mixed>>().toHaveProperty("orders.create");
  });

  it("rejects structural blocker that doesn't match any slice in a union external", () => {
    const notificationJobTypes = defineJobTypes({
      "notifications.send": {
        entry: true,
        input: typed<{ userId: string; message: string }>(),
        output: typed<{ sentAt: string }>(),
      },
    });
    const paymentJobTypes = defineJobTypes({
      "payments.charge": {
        entry: true,
        input: typed<{ amount: number }>(),
        output: typed<{ receiptId: string }>(),
      },
    });
    type ExternalUnion = JobTypesDefinitions<
      readonly [typeof notificationJobTypes, typeof paymentJobTypes]
    >;

    defineJobTypes(
      {
        // @ts-expect-error { token: string } matches no slice in the union
        "orders.create": {
          entry: true,
          input: typed<{ userId: string }>(),
          output: typed<{ orderId: string }>(),
          blockers: typed<[{ input: { token: string } }]>(),
        },
      },
      { external: typed<JobTypes<ExternalUnion>>() },
    );
  });

  it("rejects external reference that doesn't match any external type", () => {
    const notificationJobTypes = defineJobTypes({
      "notifications.send": {
        entry: true,
        input: typed<{ userId: string; message: string }>(),
        output: typed<{ sentAt: string }>(),
      },
    });

    defineJobTypes(
      {
        // @ts-expect-error "nonexistent" is not in T
        "orders.create": {
          entry: true,
          input: typed<{ userId: string }>(),
          continueWith: typed<{ typeName: "nonexistent" }>(),
        },
      },
      { external: typed<typeof notificationJobTypes>() },
    );
  });

  it("phantom type only includes T, not TExternal", () => {
    const externalTypes = defineJobTypes({
      "external.task": {
        entry: true,
        input: typed<{ data: string }>(),
        output: typed<{ result: string }>(),
      },
    });

    const localTypes = defineJobTypes(
      {
        "local.process": {
          entry: true,
          input: typed<{ id: string }>(),
          output: typed<{ done: boolean }>(),
          blockers: typed<[{ typeName: "external.task" }]>(),
        },
      },
      { external: typed<typeof externalTypes>() },
    );

    type Defs = JobTypeDefinitions<typeof localTypes>;
    expectTypeOf<keyof Defs>().toEqualTypeOf<"local.process">();
  });

  it("rejects overlapping keys between T and TExternal", () => {
    const externalTypes = defineJobTypes({
      "shared.task": {
        entry: true,
        input: typed<{ data: string }>(),
        output: typed<{ result: string }>(),
      },
    });

    defineJobTypes(
      // @ts-expect-error "shared.task" exists in both T and TExternal
      {
        "shared.task": {
          entry: true,
          input: typed<{ id: string }>(),
          output: typed<{ done: boolean }>(),
        },
      },
      { external: typed<typeof externalTypes>() },
    );
  });
});

describe("continuation-only jobs (default behavior)", () => {
  it("supports null as input type", () => {
    const defs = defineJobTypes({
      first: {
        entry: true,
        input: typed<{ start: true }>(),
        continueWith: typed<{ typeName: "second" }>(),
      },
      second: {
        input: typed<null>(),
        output: typed<{ done: true }>(),
      },
    });

    type SecondJob = ResolvedJob<string, string, JobTypeDefinitions<typeof defs>, "second">;
    expectTypeOf<SecondJob["input"]>().toEqualTypeOf<null>();
  });

  it("supports object types", () => {
    const defs = defineJobTypes({
      first: {
        entry: true,
        input: typed<null>(),
        continueWith: typed<{ typeName: "second" }>(),
      },
      second: {
        input: typed<{ value: number; name: string }>(),
        output: typed<{ done: true }>(),
      },
    });

    type SecondJob = ResolvedJob<string, string, JobTypeDefinitions<typeof defs>, "second">;
    expectTypeOf<SecondJob["input"]>().toEqualTypeOf<{
      value: number;
      name: string;
    }>();
  });

  it("supports primitive types", () => {
    const defs = defineJobTypes({
      first: {
        entry: true,
        input: typed<null>(),
        continueWith: typed<{ typeName: "second" }>(),
      },
      second: {
        input: typed<number>(),
        output: typed<{ done: true }>(),
      },
    });

    type SecondJob = ResolvedJob<string, string, JobTypeDefinitions<typeof defs>, "second">;
    expectTypeOf<SecondJob["input"]>().toEqualTypeOf<number>();
  });

  it("supports array types", () => {
    const defs = defineJobTypes({
      first: {
        entry: true,
        input: typed<null>(),
        continueWith: typed<{ typeName: "second" }>(),
      },
      second: {
        input: typed<string[]>(),
        output: typed<{ done: true }>(),
      },
    });

    type SecondJob = ResolvedJob<string, string, JobTypeDefinitions<typeof defs>, "second">;
    expectTypeOf<SecondJob["input"]>().toEqualTypeOf<string[]>();
  });

  it("rejects void as continuation input", () => {
    defineJobTypes({
      first: {
        entry: true,
        input: typed<null>(),
        continueWith: typed<{ typeName: "second" }>(),
      },
      // @ts-expect-error void is not allowed as input
      second: {
        input: typed<void>(),
        output: typed<{ done: true }>(),
      },
    });
  });

  it("rejects undefined as continuation input", () => {
    defineJobTypes({
      first: {
        entry: true,
        input: typed<null>(),
        continueWith: typed<{ typeName: "second" }>(),
      },
      // @ts-expect-error undefined is not allowed as input
      second: {
        input: typed<undefined>(),
        output: typed<{ done: true }>(),
      },
    });
  });
});

describe("JobTypeEntryDefinitions", () => {
  it("includes only job types with entry: true", () => {
    type Defs = {
      public: { entry: true; input: { id: string }; continueWith: { typeName: "internal" } };
      internal: { input: { data: number }; output: { done: true } };
      alsoPublic: { entry: true; input: null; output: { result: string } };
    };

    type EntryDefs = JobTypeEntryDefinitions<Defs>;

    expectTypeOf<keyof EntryDefs>().toEqualTypeOf<"public" | "alsoPublic">();
  });

  it("returns empty when no types have entry: true", () => {
    type Defs = {
      a: { input: null; output: { done: true } };
      b: { input: { x: number }; output: { done: true } };
    };

    type EntryDefs = JobTypeEntryDefinitions<Defs>;

    expectTypeOf<keyof EntryDefs>().toEqualTypeOf<never>();
  });
});

describe("ResolvedJob", () => {
  it("extracts input type correctly for continuation jobs", () => {
    const defs = defineJobTypes({
      first: {
        entry: true,
        input: typed<{ value: number }>(),
        continueWith: typed<{ typeName: "second" }>(),
      },
      second: {
        input: typed<{ continued: boolean }>(),
        output: typed<{ done: true }>(),
      },
    });

    type FirstJob = ResolvedJob<string, string, JobTypeDefinitions<typeof defs>, "first">;
    type SecondJob = ResolvedJob<string, string, JobTypeDefinitions<typeof defs>, "second">;

    expectTypeOf<FirstJob["input"]>().toEqualTypeOf<{ value: number }>();
    expectTypeOf<SecondJob["input"]>().toEqualTypeOf<{ continued: boolean }>();
  });

  it("preserves job metadata types", () => {
    const defs = defineJobTypes({
      test: {
        entry: true,
        input: typed<{ id: string }>(),
        output: typed<{ result: number }>(),
      },
    });

    type TestJob = ResolvedJob<string, string, JobTypeDefinitions<typeof defs>, "test">;

    expectTypeOf<TestJob["id"]>().toEqualTypeOf<string>();
    expectTypeOf<TestJob["chainId"]>().toEqualTypeOf<string>();
    expectTypeOf<TestJob["typeName"]>().toEqualTypeOf<"test">();
    expectTypeOf<TestJob["createdAt"]>().toEqualTypeOf<Date>();
    expectTypeOf<TestJob["attempt"]>().toEqualTypeOf<number>();
  });
});

describe("JobTypeContinuation", () => {
  it("resolves continuation types from continueWith", () => {
    const defs = defineJobTypes({
      first: {
        entry: true,
        input: typed<null>(),
        continueWith: typed<{ typeName: "second" }>(),
      },
      second: {
        input: typed<null>(),
        output: typed<{ done: true }>(),
      },
    });

    type NextFromFirst = JobTypeContinuation<JobTypeDefinitions<typeof defs>, "first">;

    expectTypeOf<NextFromFirst>().toEqualTypeOf<"second">();
  });

  it("resolves union of continuation types", () => {
    const defs = defineJobTypes({
      start: {
        entry: true,
        input: typed<null>(),
        continueWith: typed<{ typeName: "branchA" | "branchB" }>(),
      },
      branchA: {
        input: typed<null>(),
        output: typed<{ a: true }>(),
      },
      branchB: {
        input: typed<null>(),
        output: typed<{ b: true }>(),
      },
    });

    type NextFromStart = JobTypeContinuation<JobTypeDefinitions<typeof defs>, "start">;

    expectTypeOf<NextFromStart>().toEqualTypeOf<"branchA" | "branchB">();
  });

  it("returns never for terminal jobs", () => {
    const defs = defineJobTypes({
      terminal: {
        entry: true,
        input: typed<null>(),
        output: typed<{ done: true }>(),
      },
    });

    type NextFromTerminal = JobTypeContinuation<JobTypeDefinitions<typeof defs>, "terminal">;

    expectTypeOf<NextFromTerminal>().toEqualTypeOf<never>();
  });
});

describe("JobTypeChainNames", () => {
  it("collects all job types in a chain", () => {
    const defs = defineJobTypes({
      first: {
        entry: true,
        input: typed<null>(),
        continueWith: typed<{ typeName: "second" }>(),
      },
      second: {
        input: typed<null>(),
        continueWith: typed<{ typeName: "third" }>(),
      },
      third: {
        input: typed<null>(),
        output: typed<{ done: true }>(),
      },
      unrelated: {
        entry: true,
        input: typed<{ other: true }>(),
        output: typed<{ other: true }>(),
      },
    });

    type ChainTypes = JobTypeChainNames<JobTypeDefinitions<typeof defs>, "first">;

    expectTypeOf<ChainTypes>().toEqualTypeOf<"first" | "second" | "third">();
  });

  it("handles loops without infinite recursion", () => {
    const defs = defineJobTypes({
      loop: {
        entry: true,
        input: typed<{ counter: number }>(),
        output: typed<{ done: true }>(),
        continueWith: typed<{ typeName: "loop" }>(),
      },
    });

    type ChainTypes = JobTypeChainNames<JobTypeDefinitions<typeof defs>, "loop">;

    expectTypeOf<ChainTypes>().toEqualTypeOf<"loop">();
  });
});

describe("BlockerChains", () => {
  it("resolves blocker chain types", () => {
    const defs = defineJobTypes({
      blocker: {
        entry: true,
        input: typed<{ value: number }>(),
        output: typed<{ result: number }>(),
      },
      main: {
        entry: true,
        input: typed<{ start: boolean }>(),
        output: typed<{ finalResult: number }>(),
        blockers: typed<[{ typeName: "blocker" }]>(),
      },
    });

    type MainBlockers = BlockerChains<string, JobTypeDefinitions<typeof defs>, "main">;

    expectTypeOf<MainBlockers[0]["typeName"]>().toEqualTypeOf<"blocker">();
    expectTypeOf<MainBlockers[0]["input"]>().toEqualTypeOf<{ value: number }>();
  });

  it("returns empty tuple for jobs without blockers", () => {
    const defs = defineJobTypes({
      simple: {
        entry: true,
        input: typed<null>(),
        output: typed<{ done: true }>(),
      },
    });

    type SimpleBlockers = BlockerChains<string, JobTypeDefinitions<typeof defs>, "simple">;

    expectTypeOf<SimpleBlockers>().toEqualTypeOf<[]>();
  });

  it("resolves cross-slice blocker output via merged definitions (tuple)", () => {
    type NotifDefs = {
      "notif.send": {
        entry: true;
        input: { userId: string };
        output: { sentAt: string };
      };
    };

    type OrderDefs = {
      "orders.place": {
        entry: true;
        input: { userId: string };
        continueWith: { typeName: "orders.confirm" };
      };
      "orders.confirm": {
        input: { orderId: number };
        output: { confirmedAt: string };
        blockers: [{ typeName: "notif.send" }];
      };
    };

    type MergedDefs = OrderDefs | NotifDefs;

    type Blockers = CompletedBlockerChains<string, MergedDefs, "orders.confirm">;
    expectTypeOf<Blockers[0]["output"]>().toEqualTypeOf<{ sentAt: string }>();
  });

  it("resolves cross-slice blocker output via merged definitions (array)", () => {
    type NotifDefs = {
      "notif.send": {
        entry: true;
        input: { userId: string };
        output: { sentAt: string };
      };
    };

    type OrderDefs = {
      "orders.place": {
        entry: true;
        input: { userId: string };
        continueWith: { typeName: "orders.confirm" };
      };
      "orders.confirm": {
        input: { orderId: number };
        output: { confirmedAt: string };
        blockers: { typeName: "notif.send" }[];
      };
    };

    type MergedDefs = OrderDefs | NotifDefs;

    type Chains = BlockerChains<string, MergedDefs, "orders.confirm">;
    type Blockers = CompletedBlockerChains<string, MergedDefs, "orders.confirm">;

    expectTypeOf<JobTypeChainNames<MergedDefs, "notif.send">>().toEqualTypeOf<"notif.send">();

    type Chain = ResolvedChain<string, MergedDefs, "notif.send">;
    expectTypeOf<Chain["typeName"]>().toEqualTypeOf<"notif.send">();

    expectTypeOf<Chains[number]["typeName"]>().toEqualTypeOf<"notif.send">();
    expectTypeOf<Blockers[number]["output"]>().toEqualTypeOf<{ sentAt: string }>();
  });
});

describe("JobTypeBlockedNames", () => {
  it("resolves job types blocked by a given chain type", () => {
    type Defs = {
      dep: { entry: true; input: { v: number }; output: { ok: boolean } };
      main: {
        entry: true;
        input: { start: boolean };
        output: { result: string };
        blockers: [{ typeName: "dep" }];
      };
    };

    expectTypeOf<JobTypeBlockedNames<Defs, "dep">>().toEqualTypeOf<"main">();
  });

  it("returns never when no job types are blocked by the chain", () => {
    type Defs = {
      standalone: { entry: true; input: null; output: { done: true } };
      other: { entry: true; input: { x: number }; output: { y: number } };
    };

    expectTypeOf<JobTypeBlockedNames<Defs, "standalone">>().toEqualTypeOf<never>();
  });

  it("resolves multiple job types blocked by the same chain", () => {
    type Defs = {
      auth: { entry: true; input: { token: string }; output: { userId: string } };
      taskA: {
        entry: true;
        input: { a: true };
        output: { done: true };
        blockers: [{ typeName: "auth" }];
      };
      taskB: {
        entry: true;
        input: { b: true };
        output: { done: true };
        blockers: [{ typeName: "auth" }];
      };
    };

    expectTypeOf<JobTypeBlockedNames<Defs, "auth">>().toEqualTypeOf<"taskA" | "taskB">();
  });

  it("handles multiple blockers on a single job type", () => {
    type Defs = {
      depA: { entry: true; input: { a: true }; output: { ok: true } };
      depB: { entry: true; input: { b: true }; output: { ok: true } };
      main: {
        entry: true;
        input: null;
        output: { done: true };
        blockers: [{ typeName: "depA" }, { typeName: "depB" }];
      };
    };

    expectTypeOf<JobTypeBlockedNames<Defs, "depA">>().toEqualTypeOf<"main">();
    expectTypeOf<JobTypeBlockedNames<Defs, "depB">>().toEqualTypeOf<"main">();
  });
});

describe("ResolvedChain", () => {
  it("extracts input types correctly for chains", () => {
    const defs = defineJobTypes({
      first: {
        entry: true,
        input: typed<{ start: number }>(),
        continueWith: typed<{ typeName: "second" }>(),
      },
      second: {
        input: typed<{ continued: string }>(),
        output: typed<{ done: true }>(),
      },
    });

    type Chain = ResolvedChain<string, JobTypeDefinitions<typeof defs>, "first">;

    // A chain's input is the payload it was started with — its entry job's input
    expectTypeOf<Chain["input"]>().toEqualTypeOf<{ start: number }>();
    expectTypeOf<Extract<Chain, { status: "completed" }>["output"]>().toEqualTypeOf<{
      done: true;
    }>();
  });

  it("unions outputs reachable along a branching chain", () => {
    type Defs = {
      root: { entry: true; input: { r: 1 }; continueWith: { typeName: "a" | "b" } };
      a: { input: { a: 1 }; output: { fromA: true } };
      b: { input: { b: 1 }; output: { fromB: true } };
    };
    type Chain = ResolvedChain<string, Defs, "root">;

    expectTypeOf<Chain["input"]>().toEqualTypeOf<{ r: 1 }>();
    expectTypeOf<Extract<Chain, { status: "completed" }>["output"]>().toEqualTypeOf<
      { fromA: true } | { fromB: true }
    >();
  });

  it("distributes over a union of entry type names", () => {
    type Defs = {
      x: { entry: true; input: { x: 1 }; output: { outX: true } };
      y: { entry: true; input: { y: 1 }; output: { outY: true } };
    };
    type Chain = ResolvedChain<string, Defs, "x" | "y">;

    expectTypeOf<Extract<Chain, { typeName: "x" }>["input"]>().toEqualTypeOf<{ x: 1 }>();
    expectTypeOf<Extract<Chain, { typeName: "y"; status: "completed" }>["output"]>().toEqualTypeOf<{
      outY: true;
    }>();
  });
});

describe("JobTypeReachingEntry", () => {
  it("computes reaching chain types for complex job graphs", () => {
    // Complex graph with:
    // - 5 entry points
    // - Multiple shared internal jobs reachable from different chains
    // - Branching paths
    // - Deep chains (up to 6 levels)
    // - Diamond patterns (multiple paths converging)
    const defs = defineJobTypes({
      // Entry points
      entryA: {
        entry: true,
        input: typed<{ a: true }>(),
        continueWith: typed<{ typeName: "sharedStep1" }>(),
      },
      entryB: {
        entry: true,
        input: typed<{ b: true }>(),
        continueWith: typed<{ typeName: "sharedStep1" }>(),
      },
      entryC: {
        entry: true,
        input: typed<{ c: true }>(),
        continueWith: typed<{ typeName: "branchC1" }>(),
      },
      entryD: {
        entry: true,
        input: typed<{ d: true }>(),
        continueWith: typed<{ typeName: "deepChain1" }>(),
      },
      entryE: {
        entry: true,
        input: typed<{ e: true }>(),
        continueWith: typed<{ typeName: "branchE1" | "branchE2" }>(),
      },
      // Shared step reachable from A and B
      sharedStep1: {
        input: typed<{ step: 1 }>(),
        continueWith: typed<{ typeName: "sharedStep2" }>(),
      },
      sharedStep2: {
        input: typed<{ step: 2 }>(),
        continueWith: typed<{ typeName: "finalShared" }>(),
      },
      finalShared: {
        input: typed<{ final: true }>(),
        output: typed<{ done: "shared" }>(),
      },
      // Branch from C
      branchC1: {
        input: typed<{ c1: true }>(),
        continueWith: typed<{ typeName: "branchC2" }>(),
      },
      branchC2: {
        input: typed<{ c2: true }>(),
        continueWith: typed<{ typeName: "finalShared" }>(),
      },
      // Deep chain from D (6 levels)
      deepChain1: {
        input: typed<{ depth: 1 }>(),
        continueWith: typed<{ typeName: "deepChain2" }>(),
      },
      deepChain2: {
        input: typed<{ depth: 2 }>(),
        continueWith: typed<{ typeName: "deepChain3" }>(),
      },
      deepChain3: {
        input: typed<{ depth: 3 }>(),
        continueWith: typed<{ typeName: "deepChain4" }>(),
      },
      deepChain4: {
        input: typed<{ depth: 4 }>(),
        continueWith: typed<{ typeName: "deepChain5" }>(),
      },
      deepChain5: {
        input: typed<{ depth: 5 }>(),
        continueWith: typed<{ typeName: "deepChain6" }>(),
      },
      deepChain6: {
        input: typed<{ depth: 6 }>(),
        output: typed<{ done: "deep" }>(),
      },
      // Branches from E (both converge to same final)
      branchE1: {
        input: typed<{ e1: true }>(),
        continueWith: typed<{ typeName: "convergencePoint" }>(),
      },
      branchE2: {
        input: typed<{ e2: true }>(),
        continueWith: typed<{ typeName: "convergencePoint" }>(),
      },
      convergencePoint: {
        input: typed<{ converged: true }>(),
        output: typed<{ done: "converged" }>(),
      },
    });

    // Entry points reach only themselves
    expectTypeOf<
      JobTypeReachingEntry<JobTypeDefinitions<typeof defs>, "entryA">
    >().toEqualTypeOf<"entryA">();
    expectTypeOf<
      JobTypeReachingEntry<JobTypeDefinitions<typeof defs>, "entryB">
    >().toEqualTypeOf<"entryB">();
    expectTypeOf<
      JobTypeReachingEntry<JobTypeDefinitions<typeof defs>, "entryC">
    >().toEqualTypeOf<"entryC">();
    expectTypeOf<
      JobTypeReachingEntry<JobTypeDefinitions<typeof defs>, "entryD">
    >().toEqualTypeOf<"entryD">();
    expectTypeOf<
      JobTypeReachingEntry<JobTypeDefinitions<typeof defs>, "entryE">
    >().toEqualTypeOf<"entryE">();

    // Shared steps reachable from A and B
    expectTypeOf<
      JobTypeReachingEntry<JobTypeDefinitions<typeof defs>, "sharedStep1">
    >().toEqualTypeOf<"entryA" | "entryB">();
    expectTypeOf<
      JobTypeReachingEntry<JobTypeDefinitions<typeof defs>, "sharedStep2">
    >().toEqualTypeOf<"entryA" | "entryB">();

    // Final shared is reachable from A, B, and C (via diamond pattern)
    expectTypeOf<
      JobTypeReachingEntry<JobTypeDefinitions<typeof defs>, "finalShared">
    >().toEqualTypeOf<"entryA" | "entryB" | "entryC">();

    // C-only branches
    expectTypeOf<
      JobTypeReachingEntry<JobTypeDefinitions<typeof defs>, "branchC1">
    >().toEqualTypeOf<"entryC">();
    expectTypeOf<
      JobTypeReachingEntry<JobTypeDefinitions<typeof defs>, "branchC2">
    >().toEqualTypeOf<"entryC">();

    // Deep chain only from D
    expectTypeOf<
      JobTypeReachingEntry<JobTypeDefinitions<typeof defs>, "deepChain1">
    >().toEqualTypeOf<"entryD">();
    expectTypeOf<
      JobTypeReachingEntry<JobTypeDefinitions<typeof defs>, "deepChain6">
    >().toEqualTypeOf<"entryD">();

    // E branches and convergence point
    expectTypeOf<
      JobTypeReachingEntry<JobTypeDefinitions<typeof defs>, "branchE1">
    >().toEqualTypeOf<"entryE">();
    expectTypeOf<
      JobTypeReachingEntry<JobTypeDefinitions<typeof defs>, "branchE2">
    >().toEqualTypeOf<"entryE">();
    expectTypeOf<
      JobTypeReachingEntry<JobTypeDefinitions<typeof defs>, "convergencePoint">
    >().toEqualTypeOf<"entryE">();

    // ResolvedJob uses the computed chain type by default
    type SharedStep1Job = ResolvedJob<
      string,
      string,
      JobTypeDefinitions<typeof defs>,
      "sharedStep1"
    >;
    expectTypeOf<SharedStep1Job["chainTypeName"]>().toEqualTypeOf<"entryA" | "entryB">();

    type FinalSharedJob = ResolvedJob<
      string,
      string,
      JobTypeDefinitions<typeof defs>,
      "finalShared"
    >;
    expectTypeOf<FinalSharedJob["chainTypeName"]>().toEqualTypeOf<"entryA" | "entryB" | "entryC">();

    // Can narrow with explicit 4th param
    type FinalSharedFromA = ResolvedJob<
      string,
      string,
      JobTypeDefinitions<typeof defs>,
      "finalShared",
      "entryA"
    >;
    expectTypeOf<FinalSharedFromA["chainTypeName"]>().toEqualTypeOf<"entryA">();
  });
});

describe("structural references", () => {
  it("resolves structural reference to single matching type", () => {
    const defs = defineJobTypes({
      router: {
        entry: true,
        input: typed<{ path: string }>(),
        continueWith: typed<{ input: { payload: unknown } }>(),
      },
      handler: {
        input: typed<{ payload: unknown }>(),
        output: typed<{ result: string }>(),
      },
    });

    type NextFromRouter = JobTypeContinuation<JobTypeDefinitions<typeof defs>, "router">;

    expectTypeOf<NextFromRouter>().toEqualTypeOf<"handler">();
  });

  it("resolves structural reference to union of matching types", () => {
    const defs = defineJobTypes({
      router: {
        entry: true,
        input: typed<{ path: string }>(),
        continueWith: typed<{ input: { payload: unknown } }>(),
      },
      handlerA: {
        input: typed<{ payload: unknown }>(),
        output: typed<{ result: string }>(),
      },
      handlerB: {
        input: typed<{ payload: unknown }>(),
        output: typed<{ result: number }>(),
      },
    });

    type NextFromRouter = JobTypeContinuation<JobTypeDefinitions<typeof defs>, "router">;

    expectTypeOf<NextFromRouter>().toEqualTypeOf<"handlerA" | "handlerB">();
  });

  it("rejects structural reference with no matching types", () => {
    defineJobTypes({
      // @ts-expect-error no job type has input { nonexistent: boolean }
      router: {
        entry: true,
        input: typed<{ path: string }>(),
        continueWith: typed<{ input: { nonexistent: boolean } }>(),
      },
      handler: {
        input: typed<{ payload: unknown }>(),
        output: typed<{ result: string }>(),
      },
    });
  });

  it("allows combined nominal and structural references in continueWith", () => {
    const defs = defineJobTypes({
      router: {
        entry: true,
        input: typed<{ path: string }>(),
        continueWith: typed<{ typeName: "handlerA" } | { input: { payload: unknown } }>(),
      },
      handlerA: {
        input: typed<{ id: string }>(),
        output: typed<{ result: string }>(),
      },
      handlerB: {
        input: typed<{ payload: unknown }>(),
        output: typed<{ result: number }>(),
      },
    });

    type NextFromRouter = JobTypeContinuation<JobTypeDefinitions<typeof defs>, "router">;

    // handlerA from nominal, handlerB from structural
    expectTypeOf<NextFromRouter>().toEqualTypeOf<"handlerA" | "handlerB">();
  });
});

describe("structural references in blockers", () => {
  it("resolves structural blocker reference to matching type", () => {
    const defs = defineJobTypes({
      auth: {
        entry: true,
        input: typed<{ token: string }>(),
        output: typed<{ userId: string }>(),
      },
      main: {
        entry: true,
        input: typed<{ data: string }>(),
        output: typed<{ done: boolean }>(),
        blockers: typed<[{ input: { token: string } }]>(),
      },
    });

    type MainBlockers = BlockerChains<string, JobTypeDefinitions<typeof defs>, "main">;

    expectTypeOf<MainBlockers>().toBeArray();
    expectTypeOf<MainBlockers[0]["typeName"]>().toEqualTypeOf<"auth">();
    expectTypeOf<MainBlockers[0]["input"]>().toEqualTypeOf<{ token: string }>();
  });

  it("resolves structural blocker to union of matching types", () => {
    const defs = defineJobTypes({
      authA: {
        entry: true,
        input: typed<{ token: string }>(),
        output: typed<{ userId: string }>(),
      },
      authB: {
        entry: true,
        input: typed<{ token: string }>(),
        output: typed<{ userId: string; extra: boolean }>(),
      },
      main: {
        entry: true,
        input: typed<{ data: string }>(),
        output: typed<{ done: boolean }>(),
        blockers: typed<[{ input: { token: string } }]>(),
      },
    });

    type MainBlockers = BlockerChains<string, JobTypeDefinitions<typeof defs>, "main">;
    type Completed = CompletedBlockerChains<string, JobTypeDefinitions<typeof defs>, "main">;

    expectTypeOf<MainBlockers>().toBeArray();
    expectTypeOf<MainBlockers[0]["typeName"]>().toEqualTypeOf<"authA" | "authB">();
    expectTypeOf<Completed[0]["output"]>().toEqualTypeOf<
      { userId: string } | { userId: string; extra: boolean }
    >();
  });
});

describe("rest/variadic blocker slots", () => {
  it("allows rest blocker slots with spread syntax", () => {
    const defs = defineJobTypes({
      auth: {
        entry: true,
        input: typed<{ token: string }>(),
        output: typed<{ userId: string }>(),
      },
      validator: {
        entry: true,
        input: typed<{ data: unknown }>(),
        output: typed<{ valid: boolean }>(),
      },
      main: {
        entry: true,
        input: typed<{ data: string }>(),
        output: typed<{ done: boolean }>(),
        blockers: typed<[{ typeName: "auth" }, ...{ typeName: "validator" }[]]>(),
      },
    });

    expectTypeOf<JobTypeDefinitions<typeof defs>>().toHaveProperty("main");

    type MainBlockers = BlockerChains<string, JobTypeDefinitions<typeof defs>, "main">;
    expectTypeOf<MainBlockers>().toBeArray();
  });

  it("allows rest-only blocker slots", () => {
    const defs = defineJobTypes({
      processor: {
        entry: true,
        input: typed<{ item: unknown }>(),
        output: typed<{ processed: boolean }>(),
      },
      aggregator: {
        entry: true,
        input: typed<{ data: string }>(),
        output: typed<{ done: boolean }>(),
        blockers: typed<{ typeName: "processor" }[]>(),
      },
    });

    expectTypeOf<JobTypeDefinitions<typeof defs>>().toHaveProperty("aggregator");

    type AggregatorBlockers = BlockerChains<string, JobTypeDefinitions<typeof defs>, "aggregator">;
    expectTypeOf<AggregatorBlockers>().toBeArray();
  });

  it("allows mixed fixed and rest blocker slots", () => {
    const defs = defineJobTypes({
      auth: {
        entry: true,
        input: typed<{ token: string }>(),
        output: typed<{ userId: string }>(),
      },
      config: {
        entry: true,
        input: typed<{ key: string }>(),
        output: typed<{ value: string }>(),
      },
      processor: {
        entry: true,
        input: typed<{ item: unknown }>(),
        output: typed<{ processed: boolean }>(),
      },
      main: {
        entry: true,
        input: typed<{ data: string }>(),
        output: typed<{ done: boolean }>(),
        blockers:
          typed<[{ typeName: "auth" }, { typeName: "config" }, ...{ typeName: "processor" }[]]>(),
      },
    });

    expectTypeOf<JobTypeDefinitions<typeof defs>>().toHaveProperty("main");

    type MainBlockers = BlockerChains<string, JobTypeDefinitions<typeof defs>, "main">;
    expectTypeOf<MainBlockers>().toBeArray();
  });

  it("allows structural reference in rest blocker slots", () => {
    const defs = defineJobTypes({
      processorA: {
        entry: true,
        input: typed<{ item: unknown }>(),
        output: typed<{ processed: boolean }>(),
      },
      processorB: {
        entry: true,
        input: typed<{ item: unknown }>(),
        output: typed<{ processed: boolean }>(),
      },
      aggregator: {
        entry: true,
        input: typed<{ data: string }>(),
        output: typed<{ done: boolean }>(),
        blockers: typed<{ input: { item: unknown } }[]>(),
      },
    });

    expectTypeOf<JobTypeDefinitions<typeof defs>>().toHaveProperty("aggregator");

    type AggregatorBlockers = BlockerChains<string, JobTypeDefinitions<typeof defs>, "aggregator">;
    expectTypeOf<AggregatorBlockers>().toBeArray();
  });

  it("allows union of type names within a single blocker slot", () => {
    const defs = defineJobTypes({
      auth: {
        entry: true,
        input: typed<{ token: string }>(),
        output: typed<{ userId: string }>(),
      },
      authAlt: {
        entry: true,
        input: typed<{ token: string }>(),
        output: typed<{ userId: string }>(),
      },
      main: {
        entry: true,
        input: typed<{ data: string }>(),
        output: typed<{ done: boolean }>(),
        blockers: typed<[{ typeName: "auth" | "authAlt" }]>(),
      },
    });

    expectTypeOf<JobTypeDefinitions<typeof defs>>().toHaveProperty("main");

    type MainBlockers = BlockerChains<string, JobTypeDefinitions<typeof defs>, "main">;
    expectTypeOf<MainBlockers>().toBeArray();
  });

  it("allows union of nominal and structural references in a single blocker slot", () => {
    const defs = defineJobTypes({
      perform: {
        entry: true,
        input: typed<{ action: string }>(),
        output: typed<{ result: boolean }>(),
      },
      performAlt: {
        entry: true,
        input: typed<{ action: string }>(),
        output: typed<{ result: boolean }>(),
      },
      main: {
        entry: true,
        input: typed<{ data: string }>(),
        output: typed<{ done: boolean }>(),
        // Can be filled by 'perform' (nominal) OR any job with { action: string } input (structural)
        blockers: typed<[{ typeName: "perform" } | { input: { action: string } }]>(),
      },
    });

    expectTypeOf<JobTypeDefinitions<typeof defs>>().toHaveProperty("main");

    type MainBlockers = BlockerChains<string, JobTypeDefinitions<typeof defs>, "main">;
    expectTypeOf<MainBlockers>().toBeArray();
  });

  it("allows complex mixed references as shown in design doc", () => {
    const defs = defineJobTypes({
      auth: {
        entry: true,
        input: typed<{ token: string }>(),
        output: typed<{ userId: string }>(),
      },
      authAlt: {
        entry: true,
        input: typed<{ token: string }>(),
        output: typed<{ userId: string }>(),
      },
      perform: {
        entry: true,
        input: typed<{ action: string }>(),
        output: typed<{ result: boolean }>(),
      },
      main: {
        entry: true,
        input: typed<{ data: string }>(),
        output: typed<{ done: boolean }>(),
        blockers:
          typed<
            [
              { typeName: "auth" | "authAlt" },
              { typeName: "perform" } | { input: { action: string } },
            ]
          >(),
      },
    });

    expectTypeOf<JobTypeDefinitions<typeof defs>>().toHaveProperty("main");

    type MainBlockers = BlockerChains<string, JobTypeDefinitions<typeof defs>, "main">;
    expectTypeOf<MainBlockers>().toBeArray();
  });

  it("ResolvedChain output excludes undefined from intermediate steps", () => {
    type Defs = {
      entry: {
        entry: true;
        input: { url: string };
        output: undefined;
        continueWith: { typeName: "finish" };
      };
      finish: {
        input: { data: unknown };
        output: { result: number };
      };
    };

    type Chain = ResolvedChain<string, Defs, "entry">;
    type Completed = Extract<Chain, { status: "completed" }>;

    expectTypeOf<Completed["output"]>().toEqualTypeOf<{ result: number }>();
  });

  describe("ResolvedJob narrowing on continueWith presence", () => {
    type Defs = {
      // Has continueWith → can be terminal OR continued
      step: {
        entry: true;
        input: { n: number };
        output: { final: boolean };
        continueWith: { typeName: "step" };
      };
      // No continueWith → terminal-only
      terminal: {
        entry: true;
        input: { id: string };
        output: { processed: true };
      };
      // No output declared → continued-only (output: never eliminates terminal variant)
      relay: {
        entry: true;
        input: { url: string };
        continueWith: { typeName: "terminal" };
      };
    };

    it("a job type without continueWith narrows to terminal-only", () => {
      type J = ResolvedJob<string, string, Defs, "terminal">;
      type Completed = Extract<J, { status: "completed" }>;
      type ContinuedSibling = Extract<Completed, { continuedToId: string }>;

      expectTypeOf<Completed["output"]>().toEqualTypeOf<{ processed: true }>();
      expectTypeOf<Completed["continuedToId"]>().toEqualTypeOf<null>();
      expectTypeOf<ContinuedSibling>().toBeNever();
    });

    it("a job type with continueWith keeps both completed variants", () => {
      type J = ResolvedJob<string, string, Defs, "step">;
      type Completed = Extract<J, { status: "completed" }>;
      type Terminal = Extract<Completed, { continuedToId: null }>;
      type Continued = Exclude<Completed, { continuedToId: null }>;

      expectTypeOf<Terminal["output"]>().toEqualTypeOf<{ final: boolean }>();
      expectTypeOf<Terminal["continuedToId"]>().toEqualTypeOf<null>();
      expectTypeOf<Continued["continuedToId"]>().toEqualTypeOf<string>();
      expectTypeOf<Continued["output"]>().toEqualTypeOf<undefined>();
    });

    it("a job type without `output` declared makes the terminal output `never`", () => {
      type J = ResolvedJob<string, string, Defs, "relay">;
      type Completed = Extract<J, { status: "completed" }>;
      type Terminal = Extract<Completed, { continuedToId: null }>;
      type Continued = Exclude<Completed, { continuedToId: null }>;

      expectTypeOf<Terminal["output"]>().toBeNever();
      expectTypeOf<Continued["continuedToId"]>().toEqualTypeOf<string>();
    });

    it("non-completed states are unaffected by TCanContinue", () => {
      type Terminal = ResolvedJob<string, string, Defs, "terminal">;
      type Step = ResolvedJob<string, string, Defs, "step">;
      type TerminalPending = Extract<Terminal, { status: "pending" }>;
      type TerminalRunning = Extract<Terminal, { status: "running" }>;
      type StepPending = Extract<Step, { status: "pending" }>;
      type StepRunning = Extract<Step, { status: "running" }>;

      expectTypeOf<TerminalPending["status"]>().toEqualTypeOf<"pending">();
      expectTypeOf<TerminalRunning["status"]>().toEqualTypeOf<"running">();
      expectTypeOf<StepPending["status"]>().toEqualTypeOf<"pending">();
      expectTypeOf<StepRunning["status"]>().toEqualTypeOf<"running">();
    });
  });
});

describe("JSON-serializable constraint", () => {
  it("accepts JSON-safe inputs and outputs", () => {
    const defs = defineJobTypes({
      job: {
        entry: true,
        input: typed<{ id: string; count: number; tags: string[]; nested: { flag: boolean } }>(),
        output: typed<{ done: true; label?: string }>(),
      },
    });

    expectTypeOf<JobTypeDefinitions<typeof defs>>().toHaveProperty("job");
  });

  it("accepts `unknown` placeholders so structural references keep compiling", () => {
    const defs = defineJobTypes({
      router: {
        entry: true,
        input: typed<{ path: string }>(),
        continueWith: typed<{ input: { payload: unknown } }>(),
      },
      handler: {
        input: typed<{ payload: unknown }>(),
        output: typed<{ data: unknown }>(),
      },
    });

    expectTypeOf<JobTypeDefinitions<typeof defs>>().toHaveProperty("handler");
  });

  it("does not mistake an error-shaped payload for a real Error", () => {
    const defs = defineJobTypes({
      "report-failure": {
        entry: true,
        input: typed<{ name: string; message: string; context: unknown }>(),
        output: typed<{ logged: boolean }>(),
      },
    });

    expectTypeOf<JobTypeDefinitions<typeof defs>>().toHaveProperty("report-failure");
  });

  it("rejects a `Date` in input", () => {
    defineJobTypes({
      // @ts-expect-error Date is not JSON-serializable
      job: {
        entry: true,
        input: typed<{ sendAt: Date }>(),
        output: typed<null>(),
      },
    });
  });

  it("rejects a `Date` nested inside an array in input", () => {
    defineJobTypes({
      // @ts-expect-error Date is not JSON-serializable
      job: {
        entry: true,
        input: typed<{ slots: { at: Date }[] }>(),
        output: typed<null>(),
      },
    });
  });

  it("rejects a `Map` in output", () => {
    defineJobTypes({
      // @ts-expect-error Map is not JSON-serializable
      job: {
        entry: true,
        input: typed<null>(),
        output: typed<{ index: Map<string, number> }>(),
      },
    });
  });

  it("rejects a `bigint` in input", () => {
    defineJobTypes({
      // @ts-expect-error bigint is not JSON-serializable
      job: {
        entry: true,
        input: typed<{ amount: bigint }>(),
        output: typed<null>(),
      },
    });
  });

  it("accepts branded primitives", () => {
    type UserId = string & { readonly __brand: "UserId" };
    type Cents = number & { readonly __brand: "Cents" };
    const defs = defineJobTypes({
      charge: {
        entry: true,
        input: typed<{ userId: UserId; amount: Cents }>(),
        output: typed<{ ok: boolean }>(),
      },
    });

    expectTypeOf<JobTypeDefinitions<typeof defs>>().toHaveProperty("charge");
  });

  it("accepts a recursive JSON type", () => {
    type Tree = { name: string; children: Tree[] };
    const defs = defineJobTypes({
      walk: {
        entry: true,
        input: typed<{ root: Tree }>(),
        output: typed<{ visited: number }>(),
      },
    });

    expectTypeOf<JobTypeDefinitions<typeof defs>>().toHaveProperty("walk");
  });

  it("rejects a `Date` inside a recursive type", () => {
    type Tree = { at: Date; children: Tree[] };
    defineJobTypes({
      // @ts-expect-error Date is not JSON-serializable
      walk: {
        entry: true,
        input: typed<{ root: Tree }>(),
        output: typed<null>(),
      },
    });
  });
});

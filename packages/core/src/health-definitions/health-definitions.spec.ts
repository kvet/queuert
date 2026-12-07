import { describe, expect, it } from "vitest";

import { DuplicateJobTypeError } from "../errors.ts";
import { defineJobTypes } from "../job-types/define-job-types.ts";
import { typed } from "../typed.ts";
import { createHealthDefinitions, mergeHealthDefinitions } from "./health-definitions.ts";

const orderJobTypes = defineJobTypes({
  "orders.place-order": {
    entry: true,
    input: typed<null>(),
    continueWith: typed<{ typeName: "orders.confirm-order" }>(),
  },
  "orders.confirm-order": {
    input: typed<null>(),
    output: typed<null>(),
  },
});

const notificationJobTypes = defineJobTypes({
  "notifications.send": {
    entry: true,
    input: typed<null>(),
    output: typed<null>(),
  },
});

describe("createHealthDefinitions", () => {
  it("returns the definitions by job type name, dropping undefined entries", () => {
    expect(
      createHealthDefinitions({
        jobTypes: orderJobTypes,
        definitions: {
          "orders.place-order": { minConsecutiveFailures: 3, chainOverdueMs: 600_000 },
          "orders.confirm-order": undefined,
        },
      }),
    ).toEqual({ "orders.place-order": { minConsecutiveFailures: 3, chainOverdueMs: 600_000 } });
  });

  it("rejects every invalid threshold at once", () => {
    expect(() =>
      createHealthDefinitions({
        jobTypes: orderJobTypes,
        definitions: {
          "orders.place-order": { minConsecutiveFailures: 0, chainOverdueMs: Infinity },
          "orders.confirm-order": { minConsecutiveFailures: 1.5 },
        },
      }),
    ).toThrow(
      [
        "createHealthDefinitions: invalid configuration:",
        '  - definitions["orders.place-order"].minConsecutiveFailures must be a positive integer (got 0)',
        '  - definitions["orders.place-order"].chainOverdueMs must be a non-negative finite number (got Infinity)',
        '  - definitions["orders.confirm-order"].minConsecutiveFailures must be a positive integer (got 1.5)',
      ].join("\n"),
    );
  });

  it("validates the healthDefault like a definition", () => {
    expect(() =>
      createHealthDefinitions({
        jobTypes: orderJobTypes,
        healthDefault: { minConsecutiveFailures: 0 },
        definitions: {},
      }),
    ).toThrow("healthDefault.minConsecutiveFailures must be a positive integer (got 0)");
  });

  it("accepts chainOverdueMs only on entry types and only the slice's job types", () => {
    createHealthDefinitions({
      jobTypes: orderJobTypes,
      definitions: {
        // @ts-expect-error orders.confirm-order is not an entry type
        "orders.confirm-order": { chainOverdueMs: 1000 },
      },
    });
    createHealthDefinitions({
      jobTypes: orderJobTypes,
      definitions: {
        // @ts-expect-error notifications.send belongs to another slice
        "notifications.send": { minConsecutiveFailures: 1 },
      },
    });
  });
});

describe("mergeHealthDefinitions", () => {
  it("merges slices and passes a single slice through", () => {
    const orders = createHealthDefinitions({
      jobTypes: orderJobTypes,
      definitions: { "orders.confirm-order": { minConsecutiveFailures: 3 } },
    });
    const notifications = createHealthDefinitions({
      jobTypes: notificationJobTypes,
      definitions: { "notifications.send": { minConsecutiveFailures: 5 } },
    });

    expect(mergeHealthDefinitions([orders, notifications])).toEqual({
      "orders.confirm-order": { minConsecutiveFailures: 3 },
      "notifications.send": { minConsecutiveFailures: 5 },
    });
    expect(mergeHealthDefinitions(orders)).toBe(orders);
  });

  it("rejects a job type defined by two slices", () => {
    const first = createHealthDefinitions({
      jobTypes: notificationJobTypes,
      definitions: { "notifications.send": { minConsecutiveFailures: 5 } },
    });
    const second = createHealthDefinitions({
      jobTypes: notificationJobTypes,
      definitions: { "notifications.send": { chainOverdueMs: 1000 } },
    });

    expect(() =>
      // @ts-expect-error notifications.send is in both slices
      mergeHealthDefinitions([first, second]),
    ).toThrow(DuplicateJobTypeError);
  });

  it("keeps a healthDefault that the slices setting it agree on and rejects different ones", () => {
    const orders = createHealthDefinitions({
      jobTypes: orderJobTypes,
      healthDefault: { minConsecutiveFailures: 3 },
      definitions: {},
    });
    const notifications = createHealthDefinitions({
      jobTypes: notificationJobTypes,
      definitions: {},
    });
    const strictNotifications = createHealthDefinitions({
      jobTypes: notificationJobTypes,
      healthDefault: { minConsecutiveFailures: 1 },
      definitions: {},
    });

    expect(mergeHealthDefinitions([orders, notifications])["notifications.send"]).toEqual({
      minConsecutiveFailures: 3,
    });
    expect(() => mergeHealthDefinitions([orders, strictNotifications])).toThrow(
      'Slices set different healthDefaults: {"minConsecutiveFailures":3} and {"minConsecutiveFailures":1}',
    );
  });
});

describe("reading a job type's thresholds", () => {
  it("fills the thresholds a definition leaves out from the healthDefault", () => {
    const orders = createHealthDefinitions({
      jobTypes: orderJobTypes,
      healthDefault: { minConsecutiveFailures: 2, chainOverdueMs: 60_000 },
      definitions: { "orders.place-order": { minConsecutiveFailures: 5 } },
    });

    expect(orders["orders.place-order"]).toEqual({
      minConsecutiveFailures: 5,
      chainOverdueMs: 60_000,
    });
    expect(orders["orders.confirm-order"]).toEqual({
      minConsecutiveFailures: 2,
      chainOverdueMs: 60_000,
    });
  });

  it("measures failing from the first failure when the healthDefault leaves it out", () => {
    const orders = createHealthDefinitions({
      jobTypes: orderJobTypes,
      healthDefault: { chainOverdueMs: 60_000 },
      definitions: {},
    });

    expect(orders["orders.confirm-order"]).toEqual({
      minConsecutiveFailures: 1,
      chainOverdueMs: 60_000,
    });
  });

  it("measures failing from the first failure when no slice sets a healthDefault", () => {
    const orders = createHealthDefinitions({
      jobTypes: orderJobTypes,
      definitions: { "orders.place-order": { chainOverdueMs: 1000 } },
    });

    expect(orders["orders.place-order"]).toEqual({
      minConsecutiveFailures: 1,
      chainOverdueMs: 1000,
    });
    expect(orders["orders.confirm-order"]).toEqual({
      minConsecutiveFailures: 1,
    });
    const inheritedName: string = "toString";
    expect(orders[inheritedName as keyof typeof orders]).toEqual({ minConsecutiveFailures: 1 });
  });
});

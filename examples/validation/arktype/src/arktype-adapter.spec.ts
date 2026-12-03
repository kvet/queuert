import { type } from "arktype";
import { createValidationAdapterConformanceCases } from "queuert/conformance";
import { describe, test } from "vitest";

import { createArkTypeJobTypes } from "./arktype-adapter.ts";

describe("arktype adapter conformance", () => {
  const cases = createValidationAdapterConformanceCases({
    basic: {
      buildEntry: () =>
        createArkTypeJobTypes({
          main: {
            entry: true,
            input: type({ id: "string" }),
            output: type({ ok: "boolean" }),
          },
        }),
      buildNonEntry: () =>
        createArkTypeJobTypes({
          internal: {
            input: type({ id: "string" }),
            output: type({ ok: "boolean" }),
          },
        }),
      buildContinuationOnly: () =>
        createArkTypeJobTypes({
          main: {
            entry: true,
            input: type({ id: "string" }),
            continueWith: type({ typeName: "'next'" }),
          },
          next: {
            input: type({ data: "string" }),
            output: type({ done: "boolean" }),
          },
        }),
    },
    continuations: {
      buildNominal: () =>
        createArkTypeJobTypes({
          step1: {
            entry: true,
            input: type({ id: "string" }),
            continueWith: type({ typeName: "'step2'" }),
          },
          step2: {
            input: type({ data: "unknown" }),
            output: type({ done: "boolean" }),
          },
        }),
      buildStructural: () =>
        createArkTypeJobTypes({
          router: {
            entry: true,
            input: type({ route: "string" }),
            continueWith: type({ input: { payload: "string" } }),
          },
          handler: {
            input: type({ payload: "string" }),
            output: type({ handled: "boolean" }),
          },
        }),
      buildUnion: () =>
        createArkTypeJobTypes({
          route: {
            entry: true,
            input: type({ id: "string" }),
            continueWith: type({ typeName: "'ship'" }).or({ typeName: "'refund'" }),
          },
          ship: {
            input: type({ id: "string" }),
            output: type({ done: "boolean" }),
          },
          refund: {
            input: type({ id: "string" }),
            output: type({ done: "boolean" }),
          },
        }),
    },
    blockers: {
      buildNominal: () =>
        createArkTypeJobTypes({
          main: {
            entry: true,
            input: type({ id: "string" }),
            output: type({ done: "boolean" }),
            blockers: type({ typeName: "'auth'" }).array(),
          },
          auth: {
            entry: true,
            input: type({ token: "string" }),
            output: type({ userId: "string" }),
          },
        }),
      buildStructural: () =>
        createArkTypeJobTypes({
          main: {
            entry: true,
            input: type({ id: "string" }),
            output: type({ done: "boolean" }),
            blockers: type({ input: { token: "string" } }).array(),
          },
          auth: {
            entry: true,
            input: type({ token: "string" }),
            output: type({ userId: "string" }),
          },
        }),
      buildPrefixedRest: () =>
        createArkTypeJobTypes({
          main: {
            entry: true,
            input: type({ id: "string" }),
            output: type({ done: "boolean" }),
            blockers: type([
              { typeName: "'audit'" },
              { typeName: "'auth'" },
              "...",
              type({ typeName: "'auth'" }).array(),
            ]),
          },
          auth: {
            entry: true,
            input: type({ token: "string" }),
            output: type({ userId: "string" }),
          },
          audit: {
            entry: true,
            input: type({ token: "string" }),
            output: type({ userId: "string" }),
          },
        }),
    },
    external: {
      buildWithExternalSlice: () => {
        const notifications = createArkTypeJobTypes({
          "notifications.send-notification": {
            entry: true,
            input: type({ userId: "string", message: "string" }),
            output: type({ sentAt: "string" }),
          },
        });
        return createArkTypeJobTypes(
          {
            "orders.place-order": {
              entry: true,
              input: type({ userId: "string" }),
              continueWith: type({ typeName: "'orders.confirm-order'" }),
            },
            "orders.confirm-order": {
              input: type({ orderId: "number" }),
              output: type({ confirmedAt: "string" }),
              blockers: type([{ typeName: "'notifications.send-notification'" }]),
            },
          },
          notifications,
        );
      },
      buildWithExternalSlices: () => {
        const notifications = createArkTypeJobTypes({
          "notifications.send-notification": {
            entry: true,
            input: type({ userId: "string", message: "string" }),
            output: type({ sentAt: "string" }),
          },
        });
        const payments = createArkTypeJobTypes({
          "payments.charge": {
            entry: true,
            input: type({ amount: "number" }),
            output: type({ receiptId: "string" }),
          },
        });
        return createArkTypeJobTypes(
          {
            "orders.place-order": {
              entry: true,
              input: type({ userId: "string" }),
              continueWith: type({ typeName: "'orders.confirm-order'" }),
            },
            "orders.confirm-order": {
              input: type({ orderId: "number" }),
              output: type({ confirmedAt: "string" }),
              blockers: type([
                { typeName: "'notifications.send-notification'" },
                { typeName: "'payments.charge'" },
              ]),
            },
          },
          [notifications, payments] as const,
        );
      },
    },
  });

  for (const conformanceCase of cases) {
    test(conformanceCase.title, async () => {
      await conformanceCase.run();
    });
  }
});

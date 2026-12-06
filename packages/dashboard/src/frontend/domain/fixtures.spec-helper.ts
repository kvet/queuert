import type { JobTypeDescription, JobTypesDescription } from "queuert";

import type { UnknownChain, UnknownJob } from "../../shared/types.ts";

const base = {
  chainId: "chain-1",
  typeName: "work",
  chainTypeName: "flow",
  chainIndex: 0,
  chainPriority: 0 as const,
  input: null,
  createdAt: new Date(0),
  scheduledAt: new Date(0),
  attempt: 0,
  consecutiveFailures: 0,
  failing: false,
  lastAttemptAt: null,
  lastAttemptError: null,
  lastRescheduleReason: null,
};

export const blockedJob = (overrides: Partial<UnknownJob> = {}): UnknownJob =>
  ({ id: "job", ...base, status: "blocked", ...overrides }) as UnknownJob;

export const pendingJob = (overrides: Partial<UnknownJob> = {}): UnknownJob =>
  ({ id: "job", ...base, status: "pending", ...overrides }) as UnknownJob;

export const runningJob = (
  overrides: Partial<Extract<UnknownJob, { status: "running" }>> = {},
): UnknownJob => ({
  id: "job",
  ...base,
  status: "running",
  attempt: 1,
  attemptAt: new Date(1000),
  attemptBy: "worker-1",
  ...overrides,
});

export const continuedJob = (id: string, overrides: Partial<UnknownJob> = {}): UnknownJob =>
  ({
    id,
    ...base,
    status: "completed",
    attempt: 1,
    completedAt: new Date(5000),
    completedBy: "worker-1",
    continuedToId: `${id}-next`,
    ...overrides,
  }) as UnknownJob;

export const tailJob = (id: string, overrides: Partial<UnknownJob> = {}): UnknownJob =>
  ({
    id,
    ...base,
    status: "completed",
    attempt: 1,
    completedAt: new Date(5000),
    completedBy: "worker-1",
    continuedToId: null,
    output: { ok: true },
    ...overrides,
  }) as UnknownJob;

export const runningChain = (id: string): UnknownChain => ({
  id,
  typeName: "dep",
  input: null,
  priority: 0,
  createdAt: new Date(0),
  dueSince: new Date(0),
  overdueAt: null,
  status: "running",
});

const describedJobType = (
  typeName: string,
  options: {
    entry?: boolean;
    completes?: boolean;
    continueWith?: string[];
    blockers?: { chainTypeNames: string[]; rest: boolean }[];
  } = {},
): JobTypeDescription => ({
  typeName,
  entry: options.entry ?? false,
  input: {},
  output: options.completes === true ? {} : null,
  continueWith: (options.continueWith ?? []).map((name) =>
    name === "*by-input" ? { input: true } : { typeName: name },
  ),
  blockers: (options.blockers ?? []).map((position) => ({
    references: position.chainTypeNames.map((name) =>
      name === "*by-input" ? { input: true } : { typeName: name },
    ),
    rest: position.rest,
  })),
});

export const ordersRegistry: JobTypesDescription = {
  jobTypes: [
    describedJobType("orders.process", {
      entry: true,
      continueWith: ["orders.process.score-risk"],
    }),
    describedJobType("orders.process.score-risk", {
      continueWith: [
        "orders.process.manual-review",
        "orders.process.prepare-shipment",
        "orders.process.cancel",
      ],
    }),
    describedJobType("orders.process.manual-review", {
      continueWith: ["orders.process.prepare-shipment", "orders.process.cancel"],
    }),
    describedJobType("orders.process.prepare-shipment", {
      continueWith: ["orders.process.gift-wrap", "orders.process.ship"],
      blockers: [
        { chainTypeNames: ["payments.capture"], rest: false },
        { chainTypeNames: ["inventory.reserve"], rest: false },
      ],
    }),
    describedJobType("orders.process.gift-wrap", { continueWith: ["orders.process.ship"] }),
    describedJobType("orders.process.ship", { continueWith: ["orders.process.await-delivery"] }),
    describedJobType("orders.process.await-delivery", {
      continueWith: ["orders.process.await-delivery", "orders.process.notify-delivered"],
    }),
    describedJobType("orders.process.notify-delivered", { completes: true }),
    describedJobType("orders.process.cancel", { continueWith: ["notifications.send-email"] }),
    describedJobType("notifications.send-email", { completes: true }),
    describedJobType("payments.capture", {
      entry: true,
      continueWith: ["payments.capture.authorize"],
    }),
    describedJobType("payments.capture.authorize", {
      continueWith: ["payments.capture.confirm-3ds", "payments.capture.settle"],
    }),
    describedJobType("payments.capture.confirm-3ds", {
      continueWith: ["payments.capture.authorize"],
    }),
    describedJobType("payments.capture.settle", { completes: true }),
    describedJobType("inventory.reserve", {
      entry: true,
      continueWith: ["inventory.reserve.backorder", "inventory.reserve.commit"],
    }),
    describedJobType("inventory.reserve.backorder", {
      continueWith: ["inventory.reserve.backorder", "inventory.reserve.commit"],
    }),
    describedJobType("inventory.reserve.commit", { completes: true }),
    describedJobType("reports.nightly", { entry: true, continueWith: ["reports.nightly.build"] }),
    describedJobType("reports.nightly.build", {
      continueWith: ["notifications.send-email"],
      blockers: [
        { chainTypeNames: ["reports.fetch-region", "reports.fetch-region-archive"], rest: true },
      ],
    }),
    describedJobType("reports.fetch-region", { entry: true, completes: true }),
    describedJobType("webhooks.route", {
      entry: true,
      continueWith: ["*by-input"],
      blockers: [{ chainTypeNames: ["*by-input"], rest: true }],
    }),
    describedJobType("reports.fetch-region-archive", { entry: true, completes: true }),
  ],
  undescribedTypeNames: [],
  hasTypeScriptOnlySlices: false,
};

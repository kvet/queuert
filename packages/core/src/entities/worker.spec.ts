import { describe, expect, it } from "vitest";

import type { StateWorkerInfo } from "../state-adapter/state-adapter.ts";
import { mapStateWorkerToWorker } from "./worker.ts";

const stateWorker: StateWorkerInfo = {
  id: "worker-1",
  typeNames: ["send-welcome-email", "sync-to-crm"],
  concurrency: 4,
  startedAt: new Date("2026-01-01T00:00:00Z"),
  leaseUntil: new Date("2026-01-01T00:01:00Z"),
  token: "registration-token",
  expired: false,
};

describe("mapStateWorkerToWorker", () => {
  it("carries the worker's fields through and leaves out its registration token", () => {
    expect(mapStateWorkerToWorker(stateWorker)).toStrictEqual({
      id: "worker-1",
      typeNames: ["send-welcome-email", "sync-to-crm"],
      concurrency: 4,
      startedAt: new Date("2026-01-01T00:00:00Z"),
      leaseUntil: new Date("2026-01-01T00:01:00Z"),
      expired: false,
    });
  });

  it("carries an ended lease through as expired", () => {
    expect(mapStateWorkerToWorker({ ...stateWorker, expired: true }).expired).toBe(true);
  });
});

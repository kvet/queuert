import type { Chain, Job, Worker } from "queuert";

export type UnknownJob = Job<string, string, string, string, unknown, unknown, true> & {
  failing: boolean;
};
export type UnknownChain = Chain<string, string, unknown, unknown> & { overdueAt: Date | null };
export type UnknownWorker = Worker<string, string>;
export type WorkerWithRunningJobs = UnknownWorker & { runningJobCount: number };

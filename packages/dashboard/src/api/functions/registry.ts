import type { ServerFn } from "@queuert/rpc/server";
import type { JobTypeDescription } from "queuert";

import { createServerFn } from "../createServerFn.ts";

export const getRegistry: ServerFn<undefined, JobTypeDescription<string, string>[]> =
  createServerFn().handler(async ({ client }) => client.describeJobTypes());

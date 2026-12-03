import type { ServerFn } from "@queuert/rpc/server";
import type { JobTypesDescription } from "queuert";

import { createServerFn } from "../createServerFn.ts";

export const getRegistry: ServerFn<undefined, JobTypesDescription> = createServerFn().handler(
  async ({ client }) => client.describeJobTypes(),
);

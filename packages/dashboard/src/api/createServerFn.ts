import { type CreateServerFn, createServerFnFactory } from "@queuert/rpc/server";
import type { Client, HealthDefinitions } from "queuert";

type ServerContext = { client: Client<any, any>; healthDefinitions: HealthDefinitions | undefined };

export const createServerFn: CreateServerFn<ServerContext> = createServerFnFactory<ServerContext>();

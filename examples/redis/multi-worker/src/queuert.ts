import { createRedisNotifyAdapter, createRedisStateAdapter } from "@queuert/redis";
import { createNodeRedisNotifyProvider } from "example-postgresql-notify-redis-redis/provider";
import { createNodeRedisStateProvider } from "example-redis-state-redis/provider";
import { createClient, defineJobTypes, typed } from "queuert";
import type { RedisClientType } from "redis";

export const jobTypes = defineJobTypes({
  process_order: {
    entry: true,
    input: typed<{ orderId: string; items: string[]; total: number }>(),
    output: typed<{ processedAt: string; processName: string }>(),
  },
});

export const createQueuert = ({
  redis,
  redisSubscription,
  resources,
}: {
  redis: RedisClientType;
  redisSubscription: RedisClientType;
  resources: AsyncDisposableStack;
}) => {
  const stateAdapter = resources.use(
    createRedisStateAdapter({
      stateProvider: createNodeRedisStateProvider({ client: redis }),
      keyPrefix: "{queuert}:",
    }),
  );
  const notifyAdapter = resources.use(
    createRedisNotifyAdapter({
      notifyProvider: createNodeRedisNotifyProvider({
        client: redis,
        subscribeClient: redisSubscription,
      }),
    }),
  );
  return { stateAdapter, client: createClient({ stateAdapter, notifyAdapter, jobTypes }) };
};

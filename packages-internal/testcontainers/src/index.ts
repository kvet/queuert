export { acquirePostgres, type AcquiredPostgres } from "./postgres.ts";
export { acquireRedis, type AcquiredRedis } from "./redis.ts";
export { acquireRedisCluster, type AcquiredRedisCluster } from "./redis-cluster.ts";

// Resource types used by testcontainers connections that should be allowed in leak detection
export const TESTCONTAINERS_RESOURCE_TYPES: string[] = [
  "TCPSocketWrap", // TCP connections to containers
  "PipeWrap", // IPC pipes to containers
];

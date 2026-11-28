import type { HealthDefinition, HealthDefinitions } from "queuert";
import { resolveHealthDefinition } from "queuert/internal";

export const definitionOf = (
  healthDefinitions: HealthDefinitions | undefined,
  typeName: string,
): HealthDefinition | undefined =>
  healthDefinitions === undefined
    ? undefined
    : resolveHealthDefinition(healthDefinitions, typeName);

export const withJobHealth = <TJob extends { typeName: string; consecutiveFailures: number }>(
  healthDefinitions: HealthDefinitions | undefined,
  job: TJob,
): TJob & { failing: boolean } => {
  const minConsecutiveFailures = definitionOf(
    healthDefinitions,
    job.typeName,
  )?.minConsecutiveFailures;
  return {
    ...job,
    failing:
      minConsecutiveFailures !== undefined && job.consecutiveFailures >= minConsecutiveFailures,
  };
};

export const withChainHealth = <TChain extends { typeName: string; createdAt: Date }>(
  healthDefinitions: HealthDefinitions | undefined,
  chain: TChain,
): TChain & { overdueAt: Date | null } => {
  const chainOverdueMs = definitionOf(healthDefinitions, chain.typeName)?.chainOverdueMs;
  return {
    ...chain,
    overdueAt:
      chainOverdueMs === undefined ? null : new Date(chain.createdAt.getTime() + chainOverdueMs),
  };
};

/** Every chain priority, highest first: the integers from 5 to -5. */
export const chainPriorityLevels = [5, 4, 3, 2, 1, 0, -1, -2, -3, -4, -5] as const;

/** A chain priority: an integer from -5 to 5. */
export type ChainPriority = (typeof chainPriorityLevels)[number];

export const assertChainPriority: (priority: unknown) => asserts priority is ChainPriority = (
  priority,
) => {
  if (
    typeof priority !== "number" ||
    !Number.isInteger(priority) ||
    priority < -5 ||
    priority > 5
  ) {
    throw new RangeError(
      `Invalid priority ${JSON.stringify(priority)}: expected an integer from -5 to 5`,
    );
  }
};

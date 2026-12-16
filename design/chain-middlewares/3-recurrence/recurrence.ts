/*
 * The application's side of a recurrence: a rule and the next due time. A cron rule calls a
 * library such as croner with the same signature.
 */

export type Rule = { everyMs: number };

/** The first due time after `after`, on the grid of `everyMs` counted from the Unix epoch. */
export const nextDue = (rule: Rule, after: Date): Date =>
  new Date((Math.floor(after.getTime() / rule.everyMs) + 1) * rule.everyMs);

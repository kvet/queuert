import { matchTypeNames } from "./typeMatch.ts";

export const summarizeTypeNames = (
  typeNames: readonly string[],
  options: { query?: string; limit: number },
): { shown: string[]; matched: number; hidden: number } => {
  const query = options.query?.trim() ?? "";
  const matching =
    query === ""
      ? [...typeNames].sort((a, b) => a.localeCompare(b))
      : matchTypeNames([...typeNames], query);
  const shown = matching.slice(0, options.limit);
  return { shown, matched: matching.length, hidden: matching.length - shown.length };
};

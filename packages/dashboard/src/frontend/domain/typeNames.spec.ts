import { describe, expect, it } from "vitest";

import { summarizeTypeNames } from "./typeNames.ts";

describe("summarizeTypeNames", () => {
  const typeNames = Array.from(
    { length: 100 },
    (_, index) => `type-${String(index).padStart(3, "0")}`,
  );

  it("shows the first names by name and counts the rest", () => {
    const summary = summarizeTypeNames([...typeNames].reverse(), { limit: 3 });

    expect(summary).toEqual({
      shown: ["type-000", "type-001", "type-002"],
      matched: 100,
      hidden: 97,
    });
  });

  it("shows every name when they fit the limit", () => {
    expect(summarizeTypeNames(["b", "a"], { limit: 3 })).toEqual({
      shown: ["a", "b"],
      matched: 2,
      hidden: 0,
    });
  });

  it("narrows to the names matching the query, best match first", () => {
    const summary = summarizeTypeNames(["order:process", "send-email", "order:validate"], {
      query: " ordval ",
      limit: 10,
    });

    expect(summary).toEqual({ shown: ["order:validate"], matched: 1, hidden: 0 });
  });

  it("caps the matches to the limit", () => {
    const summary = summarizeTypeNames(["alpha-1", "beta-1", "alpha-2", "beta-2", "alpha-3"], {
      query: "alpha",
      limit: 2,
    });

    expect(summary).toEqual({ shown: ["alpha-1", "alpha-2"], matched: 3, hidden: 1 });
  });
});

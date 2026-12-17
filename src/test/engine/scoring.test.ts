import { describe, expect, it } from "vitest";
import { coverageRatio, scoreOutput } from "@/lib/engine/scoring";

describe("transparent evaluation scoring", () => {
  it("penalizes missing expected concepts instead of accepting fluent text", () => {
    const result = scoreOutput("Validation regression safety operator confirmation", "Validation is complete");
    expect(result.score).toBeLessThan(0.72);
    expect(result.passed).toBe(false);
    expect(result.missingTerms).toContain("safety");
  });

  it("passes an output that covers the expected rubric terms", () => {
    const result = scoreOutput("Validation regression safety operator confirmation", "Validation, regression, safety, and operator confirmation are required.");
    expect(result.score).toBe(1);
    expect(result.passed).toBe(true);
  });

  it("measures coverage as the share of non-empty outputs", () => {
    expect(coverageRatio(["answer", "", "another"])).toBe(2 / 3);
  });
});
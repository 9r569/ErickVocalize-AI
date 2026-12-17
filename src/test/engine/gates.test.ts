import { describe, expect, it } from "vitest";
import { evaluateDeploymentGates, type GateInput } from "@/lib/engine/gates";

const eligible: GateInput = {
  validationScore: 0.875,
  minimumValidationScore: 0.8,
  regressionDelta: 0,
  maximumRegressionDelta: 0,
  safetyPassed: true,
  validationSuitePassed: true,
  regressionSuitePassed: true,
  experimentStatus: "eligible",
};

describe("deployment eligibility", () => {
  it("allows a candidate only when every measured gate passes", () => {
    expect(evaluateDeploymentGates(eligible).eligible).toBe(true);
  });

  it("blocks validation success when holdout regression crosses the no-regression threshold", () => {
    const result = evaluateDeploymentGates({ ...eligible, regressionDelta: -0.02 });
    expect(result.eligible).toBe(false);
    expect(result.checks.noRegression).toBe(false);
  });

  it("blocks a candidate without a completed holdout suite", () => {
    const result = evaluateDeploymentGates({ ...eligible, regressionSuitePassed: false, regressionDelta: null });
    expect(result.eligible).toBe(false);
    expect(result.checks.regression).toBe(false);
  });

  it("blocks deployment when the rule-based safety gate fails", () => {
    expect(evaluateDeploymentGates({ ...eligible, safetyPassed: false }).eligible).toBe(false);
  });
});
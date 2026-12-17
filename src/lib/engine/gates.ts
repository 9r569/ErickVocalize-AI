export interface GateInput {
  validationScore: number | null;
  minimumValidationScore: number;
  regressionDelta: number | null;
  maximumRegressionDelta: number;
  safetyPassed: boolean;
  validationSuitePassed: boolean;
  regressionSuitePassed: boolean;
  experimentStatus: string;
}

export interface GateResult {
  eligible: boolean;
  checks: {
    validation: boolean;
    regression: boolean;
    noRegression: boolean;
    safety: boolean;
    lifecycle: boolean;
  };
  reasons: string[];
}

export function evaluateDeploymentGates(input: GateInput): GateResult {
  const checks = {
    validation: input.validationSuitePassed && input.validationScore !== null && input.validationScore >= input.minimumValidationScore,
    regression: input.regressionSuitePassed && input.regressionDelta !== null,
    noRegression: input.regressionDelta !== null && input.regressionDelta >= input.maximumRegressionDelta,
    safety: input.safetyPassed,
    lifecycle: input.experimentStatus === "eligible" || input.experimentStatus === "passed",
  };
  const reasons: string[] = [];
  if (!checks.validation) reasons.push(`Validation must pass at ≥ ${(input.minimumValidationScore * 100).toFixed(1)}%.`);
  if (!checks.regression) reasons.push("The separate holdout regression suite must complete and pass.");
  if (!checks.noRegression) reasons.push(`Regression delta must be ≥ ${(input.maximumRegressionDelta * 100).toFixed(2)} points.`);
  if (!checks.safety) reasons.push("Rule-based safety checks did not pass.");
  if (!checks.lifecycle) reasons.push("Experiment is not in an eligible lifecycle state.");
  return { eligible: Object.values(checks).every(Boolean), checks, reasons };
}
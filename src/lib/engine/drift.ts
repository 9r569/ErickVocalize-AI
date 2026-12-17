export interface SignatureInput {
  caseId: string;
  input: string;
  baselineOutput: string;
  candidateOutput: string;
}

export interface DriftExample {
  caseId: string;
  input: string;
  baseline: string;
  candidate: string;
  reason: string;
}

export interface DriftResult {
  totalCases: number;
  changedCases: number;
  changedOutputRatio: number;
  threshold: number;
  thresholdBreach: boolean;
  examples: DriftExample[];
}

export function normalizeSignatureOutput(value: string): string {
  return value.trim().replace(/\s+/g, " ").toLowerCase();
}

export function calculateDrift(signatures: SignatureInput[], threshold: number): DriftResult {
  const examples = signatures
    .filter((item) => normalizeSignatureOutput(item.baselineOutput) !== normalizeSignatureOutput(item.candidateOutput))
    .map((item) => ({
      caseId: item.caseId,
      input: item.input,
      baseline: item.baselineOutput,
      candidate: item.candidateOutput,
      reason: "Normalized output signature differs from the selected baseline.",
    }));
  const changedOutputRatio = signatures.length === 0 ? 0 : examples.length / signatures.length;
  return {
    totalCases: signatures.length,
    changedCases: examples.length,
    changedOutputRatio,
    threshold,
    thresholdBreach: signatures.length > 0 && changedOutputRatio > threshold,
    examples,
  };
}
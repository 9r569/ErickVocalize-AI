export interface ScoredOutput {
  score: number;
  passed: boolean;
  missingTerms: string[];
}

const STOP_WORDS = new Set([
  "a", "an", "and", "are", "as", "at", "be", "by", "for", "from", "in", "is", "it", "of", "on", "or", "that", "the", "their", "this", "to", "with",
]);

export function significantTerms(value: string): string[] {
  const terms = value
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, " ")
    .split(/\s+/)
    .map((term) => term.trim())
    .filter((term) => term.length > 2 && !STOP_WORDS.has(term));
  return [...new Set(terms)];
}

/**
 * Transparent lexical rubric for the prototype. It is not a semantic judge and
 * its pass threshold must not be presented as statistical confidence.
 */
export function scoreOutput(expected: string, actual: string, passThreshold = 0.72): ScoredOutput {
  const expectedTerms = significantTerms(expected);
  if (expectedTerms.length === 0) return { score: actual.trim() ? 1 : 0, passed: Boolean(actual.trim()), missingTerms: [] };
  const actualTerms = new Set(significantTerms(actual));
  const missingTerms = expectedTerms.filter((term) => !actualTerms.has(term));
  const score = (expectedTerms.length - missingTerms.length) / expectedTerms.length;
  return { score: Math.round(score * 100000) / 100000, passed: score >= passThreshold, missingTerms };
}

export function coverageRatio(outputs: string[]): number {
  if (outputs.length === 0) return 0;
  return outputs.filter((output) => output.trim().length > 0).length / outputs.length;
}
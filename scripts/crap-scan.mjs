import { functionComplexities } from "./function-complexity.mjs";
import { functionCoverage } from "./coverage-functions.mjs";
import { crapScore } from "./crap-score.mjs";

export function scoreSource(source, file, coverage) {
  const metrics = functionComplexities(source, file);
  if (metrics.length === 0) return [];
  return functionCoverage(source, metrics, coverage).map(
    ({ line, complexity, coverage: fraction }) => ({
      line,
      complexity,
      coverage: fraction,
      score: crapScore(complexity, fraction),
    }),
  );
}

import { Linter } from "eslint";
import parser from "@typescript-eslint/parser";
import { crapScore } from "./crap-score.mjs";

function covered(counts) {
  return counts.every((count) => count > 0);
}

export function requireCompleteCoverage(coverage, file) {
  if (!coverage) throw new Error(`Missing coverage for ${file}.`);
  const statements = Object.values(coverage.s);
  const functions = Object.values(coverage.f);
  const branches = Object.values(coverage.b).flat();
  if (!covered(statements) || !covered(functions) || !covered(branches)) {
    throw new Error(
      `Incomplete coverage for ${file}; CRAP scoring requires complete coverage.`,
    );
  }
}

export function scoreSource(source, file) {
  const linter = new Linter();
  const messages = linter.verify(
    source,
    [
      {
        files: ["**/*.{ts,mts,cts,tsx,mjs}"],
        languageOptions: { parser },
        rules: { complexity: ["error", 0] },
      },
    ],
    { filename: file },
  );
  return messages.map((message) => {
    const match = /has a complexity of (\d+)\./.exec(message.message);
    if (!match || message.ruleId !== "complexity") {
      throw new Error(`Cannot measure ${file}: ${message.message}`);
    }
    const complexity = Number(match[1]);
    return { line: message.line, complexity, score: crapScore(complexity, 1) };
  });
}

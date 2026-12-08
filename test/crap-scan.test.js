import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { functionComplexities } from "../scripts/function-complexity.mjs";
import { scoreSource } from "../scripts/crap-scan.mjs";

it("measures the real CRAP formula function at complexity one", () => {
  const source = readFileSync(
    new URL("../scripts/crap-score.mjs", import.meta.url),
    "utf8",
  );
  const metrics = functionComplexities(source, "scripts/crap-score.mjs");
  expect(metrics.map(({ line, complexity }) => ({ line, complexity }))).toEqual(
    [{ line: 1, complexity: 1 }],
  );
});

it("scores partially covered, nested and uncalled mission functions from a real coverage reading", () => {
  const source = readFileSync(
    new URL("fixtures/mission-sample.mjs", import.meta.url),
    "utf8",
  );
  const coverage = JSON.parse(
    readFileSync(
      new URL("fixtures/mission-coverage.json", import.meta.url),
      "utf8",
    ),
  );
  expect(createHash("sha256").update(source).digest("hex")).toBe(
    coverage.sourceHash,
  );
  expect(
    scoreSource(source, "test/fixtures/mission-sample.mjs", coverage),
  ).toEqual([
    { line: 1, complexity: 2, coverage: 0.75, score: 2.0625 },
    { line: 9, complexity: 1, coverage: 1, score: 1 },
    { line: 10, complexity: 1, coverage: 1, score: 1 },
    { line: 13, complexity: 1, coverage: 0, score: 2 },
  ]);
});

it("rejects missing coverage rather than skipping a source file", () => {
  const source = readFileSync(
    new URL("../scripts/crap-score.mjs", import.meta.url),
    "utf8",
  );
  expect(() => scoreSource(source, "scripts/crap-score.mjs")).toThrow(
    "File coverage is missing",
  );
});

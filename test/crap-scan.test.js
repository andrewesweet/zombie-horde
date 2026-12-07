import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { scoreSource } from "../scripts/crap-scan.mjs";

it("scores the real CRAP formula function at complexity one when fully covered", () => {
  const source = readFileSync(
    new URL("../scripts/crap-score.mjs", import.meta.url),
    "utf8",
  );
  expect(scoreSource(source, "scripts/crap-score.mjs")).toEqual([
    { line: 1, complexity: 1, score: 1 },
  ]);
});

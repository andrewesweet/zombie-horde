import { describe, expect, it } from "vitest";
import fc from "fast-check";
import { crapScore } from "../scripts/crap-score.mjs";

describe("approved CRAP score formula", () => {
  it("scores an uncovered function of complexity 3 as 12", () => {
    expect(crapScore(3, 0)).toBe(12);
  });

  it("reduces a fully covered function to its complexity", () => {
    expect(crapScore(7, 1)).toBe(7);
  });

  it("scores a half-covered function of complexity 4 as 6", () => {
    expect(crapScore(4, 0.5)).toBe(6);
  });

  it("classifies generated function scores with a fixed seed", () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 100 }),
        fc.integer({ min: 0, max: 1000 }),
        (complexity, covered) => {
          const isAboveLimit =
            complexity ** 2 * (1000 - covered) ** 3 >
            (7 - complexity) * 1_000_000_000;
          expect(crapScore(complexity, covered / 1000) > 7).toBe(isAboveLimit);
        },
      ),
      { seed: 42, numRuns: 1000 },
    );
  });

  it("classifies scores above 7 across integer complexities and coverage percentages", () => {
    for (let complexity = 1; complexity <= 20; complexity += 1) {
      for (let covered = 0; covered <= 100; covered += 1) {
        const isAboveLimit =
          complexity ** 2 * (100 - covered) ** 3 > (7 - complexity) * 1_000_000;
        expect(crapScore(complexity, covered / 100) > 7).toBe(isAboveLimit);
      }
    }
  });
});

import { expect, it } from "vitest";
import { sourceFiles } from "../scripts/source-files.mjs";

it("includes maintained root and script functions in the approved CRAP gate", () => {
  expect(sourceFiles()).toEqual(
    expect.arrayContaining([
      ".dependency-cruiser.cjs",
      "vite.config.ts",
      "scripts/crap-score.mjs",
      "src/main.ts",
    ]),
  );
  expect(sourceFiles()).not.toContain("test/source-files.test.js");
});

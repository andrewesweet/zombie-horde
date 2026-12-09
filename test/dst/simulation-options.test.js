import { expect, it } from "vitest";
import { simulationOptions } from "../../scripts/simulation-options.mjs";

// Intent: the nightly sweep's logged master seed can reproduce the same case count.
it("accepts a seed and count or uses the fixed CI defaults", () => {
  expect(simulationOptions([])).toEqual({ seed: 123_456_789, count: 100 });
  expect(simulationOptions(["42", "300"])).toEqual({ seed: 42, count: 300 });
  for (const input of [
    ["42"],
    ["abc", "300"],
    ["-1", "300"],
    ["4294967296", "300"],
    ["42", "1.5"],
    ["42", "0"],
  ]) {
    expect(() => {
      simulationOptions(input);
    }).toThrow("Usage: npm run dst -- <master-seed> <case-count>");
  }
});

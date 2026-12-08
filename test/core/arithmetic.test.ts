import { expect, it } from "vitest";
import {
  cosine,
  integerPower,
  positivePower,
  sine,
} from "../../src/core/arithmetic.js";

// Intent: the deterministic-runs plan replaces engine-dependent simulation maths.
it("keeps game angles and director values close to their mathematical values", () => {
  expect(sine(0)).toBe(0);
  expect(sine(1.5707963267948966)).toBeCloseTo(1, 12);
  expect(sine(-1.5707963267948966)).toBeCloseTo(-1, 12);
  expect(cosine(0)).toBeCloseTo(1, 12);
  expect(cosine(Math.PI)).toBeCloseTo(-1, 12);
  expect(integerPower(1.5, 3)).toBe(3.375);
  expect(positivePower(2, 0.3)).toBeCloseTo(1.2311444133449163, 12);
  expect(positivePower(0.4, 0.3)).toBeCloseTo(0.7596577929323739, 12);
  expect(positivePower(6, 0.3)).toBeCloseTo(1.711769859409705, 12);
});

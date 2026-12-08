import { expect, it } from "vitest";
import { gateValue, gateValues } from "./fixtures/mission-sample.mjs";

it("records a charged gate and the value of each displayed gate", () => {
  expect(gateValue(4, 2)).toBe(6);
  expect(gateValues([{ value: 4 }, { value: 6 }])).toEqual([4, 6]);
});

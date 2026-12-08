import { expect, it } from "vitest";
import { isConsoleLogAllowed } from "../scripts/test-console.ts";

it("rejects console warnings and errors as required by the approved CI plan", () => {
  expect(() =>
    isConsoleLogAllowed("Warning: missing asset", "stdout"),
  ).toThrow();
  expect(() => isConsoleLogAllowed("Unexpected error", "stderr")).toThrow();
  expect(isConsoleLogAllowed("Started mission", "stdout")).toBe(true);
});

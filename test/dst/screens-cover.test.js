import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { covering } from "../../scripts/screens-walks.mjs";

// Intent: the approved simulation plan requires every Screens model step.
const walks = JSON.parse(readFileSync("model/screens-walks.json", "utf8"));

it("retains coverage and rejects walks missing the new-road step", () => {
  expect(covering(walks)).toEqual(walks);
  const withoutNew = walks.map((walk) =>
    walk.filter((step) => step.action !== "new"),
  );
  expect(() => covering(withoutNew)).toThrow("new:end>play");
});

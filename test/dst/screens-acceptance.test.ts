import { expect, it } from "vitest";
import {
  missingSteps,
  pinned,
  runWitness,
  witnesses,
} from "./screens-acceptance.js";

// Intent: the simulation plan's coverage gate requires real runs to reach every Screens transition.
it("covers every pinned Screens transition and names a missing witness", () => {
  const results = witnesses.map((input) => runWitness(input));
  expect(Object.keys(pinned)).toHaveLength(16);
  expect(missingSteps(results)).toEqual([]);
  const pick = results.find(({ input }) => input.target === "pick");
  if (!pick) throw new Error("Missing pick witness");
  pick.steps.delete("release:pick>pick");
  expect(missingSteps(results)).toContain("release:pick>pick");
}, 30_000);

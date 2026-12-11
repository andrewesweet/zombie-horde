import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { screenSteps } from "../../scripts/screens-graph.mjs";

// Part of a graph that TLC wrote: an end screen with steering held, and every
// state that follows it. A new road may draw the same seed or the other one.
const graph = readFileSync("test/fixtures/screens-graph.dot", "utf8");

it("reads each different step once and says what it may change", () => {
  const ending = { screen: "end", held: true, toHeld: false };
  const fixed = { seeds: false, ticks: false };
  expect(screenSteps(graph)).toEqual([
    { ...ending, ...fixed, action: "again", toScreen: "play" },
    { ...ending, ...fixed, action: "new", toScreen: "play", seeds: true },
    { ...ending, ...fixed, action: "release", toScreen: "end" },
  ]);
});

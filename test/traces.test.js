import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import {
  coveringTraces,
  missingSteps,
  parseTrace,
} from "../scripts/traces.mjs";

// Intent: ZOH-7's plan, "TLC simulation with a fixed seed writes the traces
// that part 3 replays". The fixture is a trace file TLC wrote.
const walk = parseTrace(
  readFileSync("test/fixtures/core-loop-walk.txt", "utf8"),
);

it("reads each TLC state and names the action that led to it", () => {
  expect(
    walk.map((step) => `${step.action} ${step.phase} ${String(step.squad)}`),
  ).toEqual([
    "Init title 3",
    "Enter section 3",
    "Clear pick 4",
    "Perk road 4",
    "Enter section 4",
    "Fight section 5",
    "Clear pick 5",
    "Perk road 5",
    "Enter section 5",
    "Clear boss 5",
    "Fight boss 3",
    "Fight over 0",
  ]);
  expect(walk[2]).toMatchObject({ section: 1, score: 2 });
});

it("keeps only traces that add a step", () => {
  const start = walk.slice(0, 2);
  expect(coveringTraces([start, walk, start])).toEqual([walk]);
});

// Intent: the approved order, one section at a time with a boss after 3, 6 and
// 8 and a perk and road pick between sections, all replayed by the traces.
const committed = JSON.parse(readFileSync("model/traces.json", "utf8"));

it("finds no approved step missing from the committed traces", () => {
  expect(missingSteps(committed)).toEqual([]);
});

it("names the approved steps a suite without a win leaves out", () => {
  const wipes = committed.filter((trace) => trace.at(-1).phase !== "win");
  expect(missingSteps(wipes)).toContain("Clear boss>win 8");
});

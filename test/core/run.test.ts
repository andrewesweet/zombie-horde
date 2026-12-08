import { describe, expect, it } from "vitest";
import {
  Clear,
  Enter,
  Fight,
  Perk,
  type Phase,
  type Run,
} from "../../src/core/run.js";

// Intent: the guards of model/CoreLoop.tla; the core must refuse every input
// the model's action does not allow.
function at(phase: Phase, section = 2, squad = 3, score = 10): Run {
  return { phase, section, squad, score };
}

const phases: Phase[] = [
  "title",
  "section",
  "boss",
  "pick",
  "road",
  "over",
  "win",
];

describe.each(phases)("in phase %s", (phase) => {
  const run = at(phase);
  const checks: [string, () => unknown, Phase[]][] = [
    ["Enter", () => Enter(run), ["title", "road"]],
    ["Fight", () => Fight(run, 3, 10), ["section", "boss"]],
    ["Clear", () => Clear(run, 3, 10), ["section", "boss"]],
    ["Perk", () => Perk(run, 3), ["pick"]],
  ];
  it.each(checks)("allows %s only where the model does", (name, act, where) => {
    if (where.includes(phase)) expect(act).not.toThrow();
    else expect(act).toThrow(`The model does not allow ${name} here.`);
  });
});

it("never enters a ninth section", () => {
  expect(Enter(at("road", 7)).section).toBe(8);
  expect(() => Enter(at("road", 8))).toThrow("Enter");
});

it("keeps the squad and score inside the model's bounds in a fight", () => {
  const run = at("section");
  expect(Fight(run, 5, 10).squad).toBe(5);
  expect(Fight(run, 0, 11)).toEqual(at("over", 2, 0, 11));
  expect(() => Fight(run, 6, 10)).toThrow("Fight");
  expect(() => Fight(run, -1, 10)).toThrow("Fight");
  expect(() => Fight(run, 2.5, 10)).toThrow("Fight");
  expect(() => Fight(run, 3, 9)).toThrow("Fight");
});

it("never loses soldiers or score when clearing or taking a perk", () => {
  expect(Clear(at("section"), 4, 12)).toEqual(at("pick", 2, 4, 12));
  expect(() => Clear(at("section"), 2, 10)).toThrow("Clear");
  expect(() => Clear(at("section"), 6, 10)).toThrow("Clear");
  expect(() => Clear(at("section"), 3, 9)).toThrow("Clear");
  expect(Perk(at("pick"), 4)).toEqual(at("road", 2, 4, 10));
  expect(() => Perk(at("pick"), 2)).toThrow("Perk");
  expect(() => Perk(at("pick"), 6)).toThrow("Perk");
});

// Intent: bosses after sections 3, 6 and 8, never skipped.
it.each([
  [1, "pick"],
  [2, "pick"],
  [3, "boss"],
  [4, "pick"],
  [5, "pick"],
  [6, "boss"],
  [7, "pick"],
  [8, "boss"],
] as const)("clearing section %i leads to %s", (section, phase) => {
  expect(Clear(at("section", section), 3, 10).phase).toBe(phase);
});

it("goes from a boss to a pick, and from the last boss to a win", () => {
  expect(Clear(at("boss", 3), 3, 10).phase).toBe("pick");
  expect(Clear(at("boss", 6), 3, 10).phase).toBe("pick");
  expect(Clear(at("boss", 8), 3, 10).phase).toBe("win");
});

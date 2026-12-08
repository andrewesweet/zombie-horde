import { expect, it } from "vitest";
import {
  density,
  expectedPower,
  heat,
  toughness,
} from "../../src/core/director.js";
import {
  dealCost,
  gateEffect,
  makeGate,
  recruit,
  shootGate,
  type GateKind,
} from "../../src/core/gates.js";
import {
  level,
  medicReturns,
  offer,
  perkIds,
  synergies,
  take,
} from "../../src/core/perks.js";
import { pick, random, sample, stream } from "../../src/core/random.js";

// Intent: the user's change to the card: "the 35% deal costs whole soldiers
// (at least 1)".
it.each([
  [1, 1],
  [2, 1],
  [3, 1],
  [4, 1],
  [5, 1],
  [6, 2],
  [10, 3],
])("a deal with %i soldiers costs %i", (squad, cost) => {
  expect(dealCost(squad)).toBe(cost);
});

// Intent: "recruiting at the cap adds damage instead".
it("turns soldiers past the cap into damage", () => {
  expect(recruit(3, 2, 5)).toEqual({ joins: 2, damage: 0 });
  expect(recruit(4, 2, 5)).toEqual({ joins: 1, damage: 15 });
  expect(recruit(5, 2, 5)).toEqual({ joins: 0, damage: 30 });
});

const nothing = { recruits: 0, losses: 0, rate: 0, damage: 0, pierce: 0 };

function gate(kind: GateKind, roll = 0, isRaisable = true) {
  return makeGate(kind, 3, isRaisable, roll);
}

// Intent: the preview's gates: shootable numbers start low and rise to a
// ceiling; with gate raising off they start in the middle.
it("starts shootable gates low and others fixed", () => {
  expect(gate("men")).toEqual({
    kind: "men",
    value: -1,
    step: 1,
    most: 2,
    progress: 0,
  });
  expect(gate("men", 0, false).value).toBe(1);
  for (const kind of ["rate", "dmg"] as const) {
    expect(gate(kind)).toEqual({
      kind,
      value: 6,
      step: 2,
      most: 26,
      progress: 0,
    });
    expect(gate(kind, 0, false).value).toBe(16);
  }
  expect(gate("pierce", 0.9)).toEqual({
    kind: "pierce",
    value: 1,
    step: 0,
    most: 1,
    progress: 0,
  });
  expect(gate("deal", 0.49).value).toBe(1);
  expect(gate("deal", 0.5)).toMatchObject({ value: 2, step: 0, most: 2 });
});

// Intent: "shooting a gate raises it when gateRaise is on".
it("raises a gate one step for each full bar, up to its ceiling", () => {
  const men = gate("men");
  expect(shootGate(men, 9, 10)).toBe(0);
  expect(men).toMatchObject({ value: -1, progress: 9 });
  expect(shootGate(men, 1, 10)).toBe(1);
  expect(men).toMatchObject({ value: 0, progress: 0 });
  expect(shootGate(men, 25, 10)).toBe(2);
  expect(men).toMatchObject({ value: 2, progress: 0 });
  expect(shootGate(men, 25, 10)).toBe(0);
  expect(men).toMatchObject({ value: 2, progress: 0 });
  const rate = gate("rate");
  expect(shootGate(rate, 15, 10)).toBe(1);
  expect(rate).toMatchObject({ value: 8, progress: 5 });
  const pierce = gate("pierce");
  expect(shootGate(pierce, 100, 10)).toBe(0);
  expect(pierce.progress).toBe(0);
});

it("gives each gate its effect", () => {
  expect(gateEffect({ ...gate("men"), value: 2 }, 3)).toEqual({
    ...nothing,
    recruits: 2,
  });
  expect(gateEffect({ ...gate("men"), value: 0 }, 3)).toEqual(nothing);
  expect(gateEffect(gate("men"), 3)).toEqual({ ...nothing, losses: 1 });
  expect(gateEffect(gate("rate"), 3)).toEqual({ ...nothing, rate: 6 });
  expect(gateEffect(gate("dmg"), 3)).toEqual({ ...nothing, damage: 6 });
  expect(gateEffect(gate("pierce"), 3)).toEqual({ ...nothing, pierce: 1 });
  expect(gateEffect(gate("deal", 0), 5)).toEqual({
    ...nothing,
    losses: 1,
    pierce: 1,
    damage: 30,
  });
  expect(gateEffect(gate("deal", 1), 6)).toEqual({
    ...nothing,
    losses: 2,
    rate: 40,
  });
});

// Intent: the preview's director: threat follows the build, clamped, scaled
// by the "threat adapts" setting.
it("heats up with firepower, within bounds", () => {
  expect(heat(100, 100, 50)).toBe(1);
  expect(heat(200, 100, 50)).toBeCloseTo(2 ** 0.3, 12);
  expect(heat(200, 100, 100)).toBeCloseTo(2 ** 0.6, 12);
  expect(heat(200, 100, 0)).toBe(1);
  expect(heat(10_000, 100, 50)).toBeCloseTo(6 ** 0.3, 12);
  expect(heat(1, 100, 50)).toBeCloseTo(0.4 ** 0.3, 12);
  expect(expectedPower(40, 1.5, 0)).toBe(40);
  expect(expectedPower(40, 1.5, 1)).toBe(40);
  expect(expectedPower(40, 1.5, 3)).toBe(90);
  expect(toughness(1.5, 1, 1)).toBe(1);
  expect(toughness(1.5, 3, 2)).toBe(4.5);
  expect(density(2, 4, undefined)).toBe(4);
  expect(density(1, 1, "horde")).toBeCloseTo(1.4, 12);
  expect(density(1, 1, "supply")).toBeCloseTo(0.8, 12);
  expect(density(1, 1, "elite")).toBe(1);
});

// Intent: "12 perks to level 3 and 3 named synergies".
it("has twelve perks that stop at level three", () => {
  expect(new Set(perkIds).size).toBe(12);
  const once = take({}, "drum", 1);
  expect(level(once, "drum")).toBe(1);
  expect(level(once, "ap")).toBe(0);
  expect(take(take(once, "drum", 2), "drum", 1)).toEqual({ drum: 3 });
});

it("offers distinct perks that can still rise", () => {
  const full = Object.fromEntries(perkIds.slice(2).map((id) => [id, 3]));
  expect(offer(1, 1, full, 3).toSorted((a, b) => a.localeCompare(b))).toEqual([
    "drum",
    "hollow",
  ]);
  const three = offer(7, 2, {}, 3);
  expect(new Set(three).size).toBe(3);
  expect(offer(7, 2, {}, 4)).toHaveLength(4);
  expect(offer(7, 2, {}, 3)).toEqual(three);
  const sections = new Set(
    [1, 2, 3, 4].map((s) => offer(7, s, {}, 3).join(",")),
  );
  expect(sections.size).toBe(4);
  const seeds = new Set([1, 2, 3, 4].map((s) => offer(s, 2, {}, 3).join(",")));
  expect(seeds.size).toBe(4);
});

it("names a synergy once both of its perks are held", () => {
  expect(synergies({ fire: 1 })).toEqual([]);
  expect(synergies({ fire: 1, scatter: 1 })).toEqual(["dragon"]);
  expect(synergies({ ap: 1, hollow: 2 })).toEqual(["rail"]);
  expect(synergies({ gren: 1, scatter: 1 })).toEqual(["cluster"]);
  expect(synergies({ fire: 0, scatter: 1 })).toEqual([]);
});

it("has the medic return half the fallen for each level", () => {
  expect(medicReturns({}, 3)).toBe(0);
  expect(medicReturns({ medic: 1 }, 3)).toBe(2);
  expect(medicReturns({ medic: 2 }, 3)).toBe(3);
  expect(medicReturns({ medic: 3 }, 3)).toBe(3);
  expect(medicReturns({ medic: 1 }, 0)).toBe(0);
});

// Intent: every road, pick and bot run is reproducible from its seed.
it("draws the same numbers from the same seed", () => {
  const first = random(5);
  const again = random(5);
  const other = random(6);
  const drawn = Array.from({ length: 1000 }, () => first());
  expect(Array.from({ length: 1000 }, () => again())).toEqual(drawn);
  expect(other()).not.toBe(drawn[0]);
  expect(Math.min(...drawn)).toBeGreaterThanOrEqual(0);
  expect(Math.max(...drawn)).toBeLessThan(1);
  expect(new Set(drawn).size).toBe(1000);
  // Mulberry32 for seed 0, computed apart from this code in Python.
  const zero = random(0);
  expect(zero()).toBeCloseTo(0.26642920868471265, 15);
  expect(zero()).toBeCloseTo(0.0003297457005828619, 15);
});

function streamDraw(purpose: string, section: number, event: number): number[] {
  return Array.from({ length: 3 }, stream(123, purpose, section, event));
}

// Intent: the deterministic-runs plan separates chance by purpose, section and event.
it("derives distinct reproducible streams for each purpose and event", () => {
  const first = streamDraw("shield", 3, 7);
  expect(streamDraw("shield", 3, 7)).toEqual(first);
  expect(streamDraw("zombie", 3, 7)).not.toEqual(first);
  expect(streamDraw("shield", 4, 7)).not.toEqual(first);
  expect(streamDraw("shield", 3, 8)).not.toEqual(first);
  expect(first[0]).toBeCloseTo(0.8450118023902178, 15);
});

it("picks and samples without repeating", () => {
  expect(pick(() => 0, ["a", "b"])).toBe("a");
  expect(pick(() => 0.99, ["a", "b"])).toBe("b");
  expect(() => pick(() => 0, [])).toThrow("Nothing to pick from.");
  expect(sample(() => 0, ["a", "b", "c"], 2)).toEqual(["a", "b"]);
  expect(sample(() => 0.99, ["a", "b"], 5)).toEqual(["b", "a"]);
});

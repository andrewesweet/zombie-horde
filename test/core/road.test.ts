import fc from "fast-check";
import { expect, it } from "vitest";
import { forks, road, type Fork, type RoadEvent } from "../../src/core/road.js";

const settings = { sectionLength_s: 50, gateRaise: true };
const anyFork = fc.constantFrom<Fork | undefined>(
  undefined,
  "horde",
  "supply",
  "elite",
);

// Intent: ZOH-7's plan, "a property test checks that the same seed and
// settings give the same road".
it("gives the same road for the same seed and settings", () => {
  fc.assert(
    fc.property(
      fc.integer({ min: 0, max: 1_000_000 }),
      fc.integer({ min: 1, max: 8 }),
      anyFork,
      fc.boolean(),
      (seed, section, fork, gateRaise) => {
        const chosen = { sectionLength_s: 50, gateRaise };
        const first = road(seed, section, fork, chosen);
        expect(road(seed, section, fork, { ...chosen })).toEqual(first);
      },
    ),
    { seed: 20_261_207, numRuns: 200 },
  );
});

it("gives another road for another seed or section", () => {
  const first = road(1, 4, undefined, settings);
  expect(road(2, 4, undefined, settings)).not.toEqual(first);
  expect(road(1, 5, undefined, settings)).not.toEqual(first);
});

function all(section: number, fork?: Fork): RoadEvent[] {
  return Array.from({ length: 200 }, (_, seed) =>
    road(seed, section, fork, settings),
  ).flat();
}

function alphabetical(words: Iterable<string>): string[] {
  return [...new Set(words)].toSorted((a, b) => a.localeCompare(b));
}

function kinds(events: readonly RoadEvent[]): string[] {
  return alphabetical(events.map(({ kind }) => kind));
}

// Intent: the card's run timeline: S1 walkers, gates and crates; S2 adds
// runners, barrels and burning wrecks; S3 on adds brutes and spitters.
it("adds enemy kinds in steps over the first three sections", () => {
  const first = ["crate", "gates", "wave"];
  const second = alphabetical([...first, "barrels", "runners", "wreck"]);
  const third = alphabetical([...second, "brute", "spitters"]);
  expect(kinds(all(1))).toEqual(first);
  expect(kinds(all(2))).toEqual(second);
  expect(kinds(all(3))).toEqual(third);
  expect(kinds(all(8))).toEqual(third);
});

function share(events: readonly RoadEvent[], wanted: string[]): number {
  const spawns = events.filter(({ kind }) => kind !== "gates");
  return (
    spawns.filter(({ kind }) => wanted.includes(kind)).length / spawns.length
  );
}

function gateRows(events: readonly RoadEvent[]): number {
  return events.filter(({ kind }) => kind === "gates").length;
}

// Intent: the card's roads: elite brings brutes and spitters, supply brings
// more crates and an extra gate row.
it("changes what a road spawns", () => {
  const plain = all(4);
  expect(share(plain, ["brute", "spitters"])).toBeLessThan(0.3);
  expect(share(all(4, "elite"), ["brute", "spitters"])).toBeGreaterThan(0.45);
  expect(share(all(4, "supply"), ["crate"])).toBeGreaterThan(0.25);
  expect(share(plain, ["crate"])).toBeLessThan(0.2);
  expect(gateRows(all(4, "supply"))).toBeGreaterThan(gateRows(plain) * 1.15);
  expect(kinds(all(1, "elite"))).toContain("brute");
});

function rows(section: number) {
  return all(section).filter((event) => event.kind === "gates");
}

// Intent: "gate rows hold 2 or 3 gates on different axes, including deals".
it("puts two or three gates on different axes in every row", () => {
  for (const section of [1, 2, 3, 8]) {
    for (const { gates, lane } of rows(section)) {
      const axes = gates.map(({ kind }) => kind);
      expect(new Set(axes).size).toBe(axes.length);
      expect([2, 3]).toContain(axes.length);
      expect(lane).toBeGreaterThanOrEqual(0);
      expect(lane).toBeLessThan(axes.length);
    }
  }
});

function axes(section: number): string[] {
  return alphabetical(
    rows(section).flatMap(({ gates }) => gates.map(({ kind }) => kind)),
  );
}

function threats(section: number): string[] {
  return alphabetical(rows(section).map(({ threat }) => threat));
}

it("introduces gate kinds and lane threats in steps", () => {
  expect(axes(1)).toEqual(["dmg", "men", "rate"]);
  expect(rows(1).every(({ gates }) => gates.length === 2)).toBe(true);
  expect(
    rows(1).every(({ gates }) => gates.some((g) => g.kind === "men")),
  ).toBe(true);
  expect(axes(2)).toEqual(["dmg", "men", "pierce", "rate"]);
  expect(axes(3)).toEqual(["deal", "dmg", "men", "pierce", "rate"]);
  expect(threats(1)).toEqual(["pack"]);
  expect(threats(2)).toEqual(["pack", "runners", "wreck"]);
  expect(threats(3)).toEqual(["brute", "pack", "runners", "wreck"]);
  const three = rows(4).filter(({ gates }) => gates.length === 3);
  expect(three.length / rows(4).length).toBeCloseTo(0.35, 1);
});

// Intent: the strongest gate has a threat in its lane (the card, "×2, with a
// brute behind"). A soldier gate outweighs every other kind.
it("guards the lane of the most valuable gate", () => {
  for (const { gates, lane } of rows(5)) {
    const men = gates.findIndex(({ kind }) => kind === "men");
    if (men === -1) {
      expect(gates[lane]?.kind).toBeDefined();
    } else {
      expect(lane).toBe(men);
    }
  }
  const deals = rows(5).filter(({ gates }) =>
    gates.every(({ kind }) => !(kind === "men" || kind === "pierce")),
  );
  for (const { gates, lane } of deals) {
    if (gates.some(({ kind }) => kind === "deal")) {
      expect(gates[lane]?.kind).toBe("deal");
    }
  }
});

// Intent: sections of sectionLength_s seconds; the road is laid out in order.
it("fills the section's length and no more", () => {
  for (let seed = 0; seed < 50; seed += 1) {
    const events = road(seed, 6, undefined, settings);
    const times = events.map(({ at }) => at);
    expect(times).toEqual(times.toSorted((a, b) => a - b));
    expect(times[0]).toBe(1.5);
    expect(times.at(-1)).toBeLessThan(46);
    expect(times.at(-1)).toBeGreaterThan(39);
    expect(events[0]?.kind).toBe("gates");
    expect(events[1]?.at).toBe(7.5);
    expect(events[3]?.kind).toBe("gates");
  }
});

// Intent: the preview's spacing, a pause that fits what was spawned.
it("spaces events by what they spawn", () => {
  const pause: Record<string, number> = {
    gates: 6,
    wave: 4,
    runners: 3.2,
    brute: 4.5,
    spitters: 5,
    crate: 3.5,
    barrels: 4,
    wreck: 3.2,
  };
  const events = road(3, 7, undefined, settings);
  for (const [index, event] of events.slice(1).entries()) {
    const before = events[index];
    const wait = pause[before?.kind ?? ""];
    expect(event.at - (before?.at ?? 0)).toBeCloseTo(wait ?? 0, 9);
  }
});

it("places spawns across the road", () => {
  const spots = all(4)
    .filter((event) => event.kind !== "gates")
    .map((event) => event.x);
  expect(Math.min(...spots)).toBeGreaterThanOrEqual(62);
  expect(Math.min(...spots)).toBeLessThan(75);
  expect(Math.max(...spots)).toBeLessThanOrEqual(298);
  expect(Math.max(...spots)).toBeGreaterThan(285);
});

// Intent: "pick 1 of 2 roads (horde, supply, elite)".
it("offers two different roads, each of the three over many seeds", () => {
  const offers = Array.from({ length: 100 }, (_, seed) => forks(seed, 2));
  for (const pair of offers) expect(new Set(pair).size).toBe(2);
  expect(new Set(offers.flat())).toEqual(new Set(["horde", "supply", "elite"]));
  expect(forks(9, 2)).toEqual(forks(9, 2));
  const bySection = new Set(
    [1, 2, 3, 4, 5, 6].map((section) => forks(9, section).join(",")),
  );
  expect(bySection.size).toBeGreaterThan(1);
});

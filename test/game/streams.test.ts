import fc from "fast-check";
import { expect, it } from "vitest";
import { road } from "../../src/core/road.js";
import { chooseFork, step } from "../../src/game/sim.js";
import { spawnDue } from "../../src/game/spawn.js";
import { started } from "./support.js";

// Intent: corresponding zombies of each event stay fixed when threat changes.
it("keeps each event's shared zombies fixed across different heat", () => {
  const kinds = new Set<string>();
  fc.assert(
    fc.property(fc.integer({ min: 0, max: 4_294_967_295 }), (seed) => {
      const first = started(seed);
      const second = started(seed);
      first.run = { ...first.run, section: 4 };
      second.run = { ...second.run, section: 4 };
      first.events = road(seed, 4, undefined, first.settings);
      second.events = first.events;
      first.heat = 0.4;
      second.heat = 6;
      for (const event of first.events) {
        kinds.add(event.kind);
        first.zombies = [];
        second.zombies = [];
        first.clock = event.at;
        second.clock = event.at;
        second.spawnRandom();
        spawnDue(first);
        spawnDue(second);
        const attributes = (game: typeof first) =>
          game.zombies.map(({ x, speed, wait, stopY }) => ({
            x,
            speed,
            wait,
            stopY,
          }));
        expect(attributes(second).slice(0, first.zombies.length)).toEqual(
          attributes(first),
        );
      }
    }),
    { seed: 20_261_208, numRuns: 100 },
  );
  expect(kinds.has("wave")).toBe(true);
  expect(kinds.has("barrels")).toBe(true);
});

// Intent: shield chance starts a separate stream for each section.
it("resets the shield stream on entering a section", () => {
  const first = started(12);
  const second = started(12);
  second.shieldRandom();
  for (const game of [first, second]) {
    game.run = { ...game.run, phase: "road" };
    game.forks = ["horde"];
    chooseFork(game, "horde");
  }
  expect(second.shieldRandom()).toBe(first.shieldRandom());
});

// Intent: boss summons use a stream independent of prior events.
it("resets the zombie stream on entering a boss", () => {
  const first = started(12);
  const second = started(12);
  second.spawnRandom();
  for (const game of [first, second]) {
    game.run = { ...game.run, section: 3 };
    game.clock = game.settings.sectionLength_s + 1;
    game.next = game.events.length;
    game.zombies = [];
    game.rows = [];
    step(game, 1 / 60);
    expect(game.run.phase).toBe("boss");
  }
  expect(second.spawnRandom()).toBe(first.spawnRandom());
});

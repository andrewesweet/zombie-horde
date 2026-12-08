import { beforeAll, expect, it } from "vitest";
import { playBot } from "../../src/game/bot.js";
import { settings } from "../../src/game/settings.js";
import type { Game } from "../../src/game/state.js";

// Intent: ZOH-7's plan, "never steering finishes 0 of 20 seeded runs;
// steering with gate picks finishes at least 12" and "a full run takes 9 to 11
// minutes".
const seeds = Array.from({ length: 20 }, (_, index) => index + 1);
let idle: Game[] = [];
let steered: Game[] = [];

beforeAll(() => {
  idle = seeds.map((seed) => playBot(seed, settings, { steers: false }));
  steered = seeds.map((seed) => playBot(seed, settings, { steers: true }));
}, 600_000);

function wins(games: readonly Game[]): Game[] {
  return games.filter((game) => game.run.phase === "win");
}

it("never lets a squad that does not steer finish", () => {
  expect(idle.map((game) => game.run.phase)).toEqual(seeds.map(() => "over"));
});

it("lets a steering squad finish at least 12 of 20", () => {
  expect(wins(steered).length).toBeGreaterThanOrEqual(12);
});

// The bot picks at once; a person is allowed 9 seconds for the perk and the
// road after each of the first seven sections.
it("takes 9 to 11 minutes for a full run, picks included", () => {
  const minutes = wins(steered)
    .map((game) => (game.time + 7 * 9) / 60)
    .toSorted((a, b) => a - b);
  const median = minutes[Math.floor(minutes.length / 2)];
  expect(median).toBeGreaterThanOrEqual(9);
  expect(median).toBeLessThanOrEqual(11);
  expect(minutes[0]).toBeGreaterThan(8.5);
  expect(minutes.at(-1)).toBeLessThan(11.5);
});

// Intent: "the game changes squad and score only through core actions, and
// appends each action's resulting state to a log".
it("keeps the named squad equal to the run's count", () => {
  for (const game of [...idle, ...steered]) {
    expect(game.log.at(-1)).toMatchObject(game.run);
    expect(game.squad).toHaveLength(game.run.squad);
    expect(new Set(game.squad.map(({ name }) => name)).size).toBe(
      game.run.squad,
    );
  }
});

it("plays the same run again from the same seed", () => {
  expect(playBot(3, settings, { steers: true }).log).toEqual(steered[2]?.log);
}, 60_000);

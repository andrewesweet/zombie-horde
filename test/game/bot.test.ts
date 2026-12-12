import { expect, it } from "vitest";
import { controlBot, playBot } from "../../src/game/bot.js";
import { newDriver } from "../../src/game/driver.js";
import { settings } from "../../src/game/settings.js";

// Intent: ZOH-7's plan, "never steering finishes 0 of 20 seeded runs" and "a
// full run takes 9 to 11 minutes"; the owner later set the win target.
const seeds = Array.from({ length: 20 }, (_, index) => index + 1);
const idle = seeds.map((seed) => playBot(seed, settings, { steers: false }));
// A hundred steered runs: twenty alone swing about four wins either way.
const steered = Array.from({ length: 100 }, (_, index) =>
  playBot(index + 1, settings, { steers: true }),
);

const won = steered.filter((game) => game.run.phase === "win");

it("never lets a squad that does not steer finish", () => {
  expect(idle.map((game) => game.run.phase)).toEqual(seeds.map(() => "over"));
});

// The owner's target is a 35 to 50 per cent win rate for a good player.
it("lets a steering squad finish 35 to 50 of 100", () => {
  expect(won.length).toBeGreaterThanOrEqual(35);
  expect(won.length).toBeLessThanOrEqual(50);
});

// The bot picks at once; a person is allowed 9 seconds for the perk and the
// road after each of the first seven sections.
it("takes 9 to 11 minutes for a full run, picks included", () => {
  const minutes = won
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

// Intent: one choice never answers a question that has not been drawn. The bot
// plays on every frame, also on those that the battery saver does not draw.
it("still takes the road it wants when the road screen is drawn late", () => {
  const driver = newDriver(settings, () => 1, {
    traceable: false,
    muted: true,
    battery: true,
  });
  const { game } = driver.app;
  let frame = 0;
  for (; game.run.section < 2 && frame < 6000; frame += 1) {
    if (game.run.phase === "road") game.forks = ["elite", "supply"];
    controlBot(driver, { steers: true }, frame);
    driver.frame(1000 + frame * (1000 / 60));
  }
  expect(game.run.section).toBe(2);
  expect(game.fork).toBe("supply");
});

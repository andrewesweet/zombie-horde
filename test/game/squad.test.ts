import { expect, it } from "vitest";
import { roster } from "../../src/game/catalog.js";
import { choosePerk, grenade, step } from "../../src/game/sim.js";
import { dismiss, hurt, join, steerSpeed } from "../../src/game/squad.js";
import { moveWorld } from "../../src/game/world.js";
import { names, started } from "./support.js";

// Intent: the user's change: "three to five NAMED soldiers, each with a
// distinct gun and a skill. Start 3, cap 5".
it("starts three named soldiers out of five with their own gun and skill", () => {
  expect(names(started())).toEqual(["Mara", "Dex", "Ivy"]);
  expect(roster).toHaveLength(5);
  expect(new Set(roster.map(({ gun }) => gun)).size).toBe(5);
  expect(new Set(roster.map(({ skill }) => skill)).size).toBe(5);
});

it("recruits named soldiers up to five, then adds damage instead", () => {
  const game = started();
  join(game, 2);
  expect(names(game)).toEqual(["Mara", "Dex", "Ivy", "Boone", "Kit"]);
  expect(game.boost.damage).toBe(0);
  join(game, 1);
  expect(game.squad).toHaveLength(5);
  expect(game.boost.damage).toBe(15);
});

it("loses whole soldiers and ends the run with the last", () => {
  const game = started();
  const [first] = game.squad;
  if (!first) throw new Error("No squad.");
  hurt(game, first, 13);
  expect(game.squad).toHaveLength(3);
  hurt(game, first, 1);
  expect(names(game)).toEqual(["Dex", "Ivy"]);
  dismiss(game, 1);
  expect(names(game)).toEqual(["Dex"]);
  dismiss(game, 1);
  step(game, 1 / 60);
  expect(game.run).toMatchObject({ phase: "over", squad: 0 });
  expect(game.log.at(-1)).toMatchObject({ action: "Fight", phase: "over" });
});

// Intent: "the 35% deal costs whole soldiers (at least 1)", in play.
it("charges a deal gate a whole soldier", () => {
  const game = started();
  game.rows = [
    {
      y: 506,
      used: false,
      gates: [{ kind: "deal", value: 2, step: 0, most: 2, progress: 0 }],
    },
  ];
  moveWorld(game, 1 / 60);
  expect(game.squad).toHaveLength(2);
  expect(game.boost.rate).toBe(40);
});

// Intent: "big squads steer slower" is on.
it("steers a squad of five slower than a squad of three", () => {
  const game = started();
  const three = steerSpeed(game);
  join(game, 2);
  expect(steerSpeed(game)).toBeCloseTo(three * 0.84, 6);
});

// Intent: "grenade every 8 s".
it("throws a grenade and then waits eight seconds", () => {
  const game = started();
  grenade(game);
  expect(game.blasts).toHaveLength(1);
  expect(game.grenadeWait).toBe(8);
  grenade(game);
  expect(game.blasts).toHaveLength(1);
});

// Intent: "gates and perks that add soldiers recruit a named one".
it("recruits a named soldier when Rally is picked", () => {
  const game = started();
  game.run = { ...game.run, phase: "pick" };
  game.perks = ["rally"];
  choosePerk(game, "rally");
  expect(names(game)).toEqual(["Mara", "Dex", "Ivy", "Boone"]);
  expect(game.log.at(-1)).toMatchObject({ action: "Perk", squad: 4 });
});

// Intent: two soldiers joining at once showed their messages on top of each
// other.
it("keeps messages made together on separate lines", () => {
  const game = started();
  join(game, 2);
  const [first, second] = game.notes;
  expect(second?.y).toBe(Number(first?.y) - 14);
});

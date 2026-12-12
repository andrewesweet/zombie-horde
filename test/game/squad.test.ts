import { expect, it } from "vitest";
import { makeGate } from "../../src/core/gates.js";
import { balance } from "../../src/game/balance.js";
import { roster } from "../../src/game/catalog.js";
import { reheat } from "../../src/game/director.js";
import { chooseFork, choosePerk, grenade, step } from "../../src/game/sim.js";
import { dismiss, fire, hurt, join, steerSpeed } from "../../src/game/squad.js";
import { field } from "../../src/game/state.js";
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

it("recruits named soldiers up to five, then adds firepower instead", () => {
  const game = started();
  join(game, 2);
  expect(names(game)).toEqual(["Mara", "Dex", "Ivy", "Boone", "Kit"]);
  expect(game.boost).toBe(0);
  join(game, 1);
  expect(game.squad).toHaveLength(5);
  expect(game.boost).toBe(15);
});

it("loses whole soldiers and ends the run with the last", () => {
  const game = started();
  const [first] = game.squad;
  if (!first) throw new Error("No squad.");
  hurt(game, first, balance.soldierHealth - 1);
  expect(game.squad).toHaveLength(3);
  hurt(game, first, 1);
  expect(names(game)).toEqual(["Dex", "Ivy"]);
  dismiss(game, 1);
  expect(names(game)).toEqual(["Dex"]);
  dismiss(game, 1);
  step(game, 1 / 60, 0);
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
      gates: [makeGate("power", 3, false), makeGate("deal", 3, false)],
    },
  ];
  moveWorld(game, 1 / 60);
  expect(game.squad).toHaveLength(2);
  expect(game.boost).toBe(60);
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

// Intent: Medic returns a named soldier when the player takes the perk.
it("returns a named soldier when Medic is picked", () => {
  const game = started();
  dismiss(game, 1);
  game.run = { ...game.run, phase: "pick", squad: 2 };
  game.perks = ["medic"];
  choosePerk(game, "medic");
  expect(names(game)).toEqual(["Mara", "Dex", "Ivy"]);
  expect(game.log.at(-1)).toMatchObject({ action: "Perk", squad: 3 });
});

// Intent: Medic returns soldiers and nothing else, so replacing a casualty before
// the pick leaves it nothing to give.
it("gives a full squad nothing for Medic", () => {
  const game = started();
  dismiss(game, 1);
  join(game, 3);
  game.run = { ...game.run, phase: "pick", squad: 5 };
  game.perks = ["medic"];
  choosePerk(game, "medic");
  expect(game.squad).toHaveLength(5);
  expect(game.boost).toBe(0);
});

// Intent: a boss and its road share one loss count, spent only at the perk pick.
it("caps a Medic return at the section's losses, once after its boss", () => {
  const game = started();
  game.run = { ...game.run, section: 3 };
  game.levels = { medic: 3 };
  game.clock = game.settings.sectionLength_s;
  game.next = game.events.length;
  dismiss(game, 1);
  step(game, 1 / 60, 0);
  expect(game.run).toMatchObject({ phase: "boss", squad: 2 });
  if (!game.boss) throw new Error("Missing mini-boss");
  dismiss(game, 1);
  game.boss.health = 0;
  step(game, 1 / 60, 0);
  expect(game.run).toMatchObject({ phase: "pick", squad: 1 });
  const [perk] = game.perks;
  if (!perk) throw new Error("Missing perk offer");
  choosePerk(game, perk);
  expect(game.run).toMatchObject({ phase: "road", squad: 3 });
  choosePerk(game, perk);
  expect(game.squad).toHaveLength(3);
  const [fork] = game.forks;
  if (!fork) throw new Error("Missing road offer");
  chooseFork(game, fork);
  expect(game.lost).toBe(0);
});

// Intent: driving through a power gate increases damage and fire rate together.
it("raises shot damage and shortens the firing wait with a power gate", () => {
  const plain = started();
  const boosted = started();
  const power = makeGate("power", 1, false);
  boosted.x = field.left + 1;
  boosted.rows = [
    { y: field.squadY, used: false, gates: [power, makeGate("men", 1, false)] },
  ];
  moveWorld(boosted, 0);
  expect(boosted.boost).toBe(power.value);
  fire(plain, 0);
  fire(boosted, 0);
  const factor = 1 + power.value / 200;
  expect(boosted.bullets[0]?.damage).toBeCloseTo(
    Number(plain.bullets[0]?.damage) * factor,
    10,
  );
  expect(boosted.squad[0]?.wait).toBeCloseTo(
    Number(plain.squad[0]?.wait) / factor,
    10,
  );
});

// Intent: the threat rises with firepower collected on the road. No perk raises
// it, and Scavenger lowers it, or the threat would cancel what that perk collects.
it("does not price perks into the threat", () => {
  const game = started();
  game.boost = makeGate("deal", 3, false).value;
  reheat(game);
  const boosted = game.heat;
  expect(boosted).toBeGreaterThan(1);
  game.levels = { fire: 3, scatter: 3, gren: 3, lone: 3, medic: 3 };
  reheat(game);
  expect(game.heat).toBe(boosted);
  for (const scav of [1, 2, 3]) {
    const visible = started();
    visible.boost = game.boost / (1 + balance.scavengeHidden * scav);
    reheat(visible);
    game.levels = { scav };
    reheat(game);
    expect(game.heat).toBeCloseTo(visible.heat, 10);
    expect(game.heat).toBeLessThan(boosted);
  }
});

// Intent: two soldiers joining at once showed their messages on top of each
// other.
it("keeps messages made together on separate lines", () => {
  const game = started();
  join(game, 2);
  const [first, second] = game.notes;
  expect(second?.y).toBe(Number(first?.y) - 14);
});

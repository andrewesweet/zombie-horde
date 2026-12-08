import { expect, it } from "vitest";
import { road } from "../../src/core/road.js";
import { summonBoss } from "../../src/game/boss.js";
import { addZombie, spawnDue } from "../../src/game/spawn.js";
import { app } from "../game/support.js";
import { checkGame, monitor } from "./invariants.js";

// Intent: the approved simulation plan checks squad, cooldown and position.
it("rejects a duplicate soldier, a negative cooldown and a non-finite position", () => {
  const game = app();
  expect(() => {
    checkGame(game);
  }).not.toThrow();
  const first = game.game.squad[0];
  if (!first) throw new Error("The starting squad is empty");
  game.game.squad[1] = first;
  expect(() => {
    checkGame(game);
  }).toThrow("Squad names and count disagree");
  game.game.squad = game.game.squad.slice(0, 1);
  game.game.run = { ...game.game.run, squad: 1 };
  game.game.grenadeWait = -1;
  expect(() => {
    checkGame(game);
  }).toThrow("Grenade cooldown is negative");
  game.game.grenadeWait = 0;
  game.game.x = NaN;
  expect(() => {
    checkGame(game);
  }).toThrow("Player position is not finite");
});

// Intent: the approved simulation plan requires every cooldown to be non-negative.
it("rejects negative cooldowns for soldiers, enemies and the boss", () => {
  const state = app();
  summonBoss(state.game, true);
  addZombie(state.game, "spitter", 180, -20);
  state.game.events = road(1, 2, undefined, state.game.settings);
  state.game.clock = state.game.settings.sectionLength_s;
  spawnDue(state.game);
  const soldier = state.game.squad[0];
  const zombie = state.game.zombies[0];
  const boss = state.game.boss;
  const wreck = state.game.wrecks[0];
  if (!soldier || !zombie || !boss || !wreck)
    throw new Error("Missing combatants or wreck");
  for (const object of [soldier, zombie, wreck]) {
    const previous = object.wait;
    object.wait = -1;
    expect(() => {
      checkGame(state);
    }).toThrow("Cooldown is negative or not finite");
    object.wait = previous;
  }
  for (const key of ["slamWait", "callWait"] as const) {
    const previous = boss[key];
    boss[key] = -1;
    expect(() => {
      checkGame(state);
    }).toThrow("Cooldown is negative or not finite");
    boss[key] = previous;
  }
  state.game.lobWait = -1;
  expect(() => {
    checkGame(state);
  }).toThrow("Cooldown is negative or not finite");
  state.game.lobWait = NaN;
  expect(() => {
    checkGame(state);
  }).toThrow("Cooldown is negative or not finite");
});

// Intent: the approved simulation plan requires score never to fall in a run.
it("rejects a score decrease in the same run", () => {
  const game = app();
  const check = monitor();
  game.game.run = { ...game.game.run, score: 10 };
  check(game);
  game.game.run = { ...game.game.run, score: 9 };
  expect(() => {
    check(game);
  }).toThrow("Score fell during a run");
});

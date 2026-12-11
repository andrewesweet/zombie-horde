import { expect, it } from "vitest";
import { makeGate } from "../../src/core/gates.js";
import { road } from "../../src/core/road.js";
import { moveBoss, summonBoss } from "../../src/game/boss.js";
import { blast } from "../../src/game/combat.js";
import { newDriver } from "../../src/game/driver.js";
import { settings } from "../../src/game/settings.js";
import { fire } from "../../src/game/squad.js";
import { note } from "../../src/game/notes.js";
import { field } from "../../src/game/state.js";
import { moveWorld } from "../../src/game/world.js";
import { addZombie, spawnDue } from "../../src/game/spawn.js";
import { app } from "../game/support.js";
import { checkGame, monitor, watchStill } from "./invariants.js";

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
  state.game.grenadeWait = NaN;
  expect(() => {
    checkGame(state);
  }).toThrow("Cooldown is negative or not finite");
});

function positionedGame() {
  const state = app();
  const { game } = state;
  game.events = [
    { at: 0, kind: "wreck", x: 100, a: 0, b: 0 },
    { at: 0, kind: "crate", x: 180, a: 0, b: 0 },
    { at: 0, kind: "barrels", x: 250, a: 0, b: 0 },
    { at: 0, kind: "wave", x: 180, a: 0, b: 0 },
    {
      at: 0,
      kind: "gates",
      lane: 0,
      threat: "pack",
      gates: [makeGate("men", 2, true), makeGate("power", 2, true)],
    },
  ];
  spawnDue(game);
  summonBoss(game, true);
  if (!game.boss || !game.crates[0]) throw new Error("Missing boss or crate");
  game.boss.slamWait = 0;
  moveBoss(game, game.boss, 1 / 60);
  game.crates[0].health = 0;
  moveWorld(game, 1 / 60);
  game.next = 0;
  spawnDue(game);
  fire(game, 1 / 60);
  blast(game, { x: 100, y: 100 }, 1, 0);
  note(game, { x: 100, y: 100 }, "test", "white");
  return { state, boss: game.boss };
}

// Intent: the approved position decision preserves off-field spawns but checks finite positions and player bounds.
it("rejects non-finite entity coordinates and an out-of-field player", () => {
  const { state, boss } = positionedGame();
  const { game } = state;
  for (const group of [
    game.zombies,
    game.bullets,
    game.wrecks,
    game.crates,
    game.barrels,
    game.drops,
    game.marks,
    game.blasts,
    game.notes,
  ])
    expect(group.length).toBeGreaterThan(0);
  const objects = [
    ...game.zombies,
    ...game.bullets,
    ...game.wrecks,
    ...game.crates,
    ...game.barrels,
    ...game.drops,
    ...game.marks,
    ...game.blasts,
    ...game.notes,
    boss,
  ];
  expect(objects.length).toBeGreaterThan(0);
  for (const object of objects) {
    for (const axis of ["x", "y"] as const) {
      const previous = object[axis];
      object[axis] = NaN;
      expect(() => {
        checkGame(state);
      }).toThrow("Entity position is not finite");
      object[axis] = previous;
    }
  }
  const row = game.rows[0];
  if (!row) throw new Error("Missing gate row");
  row.y = Infinity;
  expect(() => {
    checkGame(state);
  }).toThrow("Entity position is not finite");
  row.y = -34;
  for (const x of [field.left - 1, field.right + 1]) {
    game.x = x;
    expect(() => {
      checkGame(state);
    }).toThrow("Player is outside the field");
  }
});

// Intent: the approved simulation plan requires no movement on a still screen.
it("detects movement on title and pause screens", () => {
  const driver = newDriver(settings, () => 1, {
    traceable: false,
    muted: true,
    battery: false,
  });
  expect(() => {
    watchStill(driver.app, () => {
      driver.app.game.x += 1;
    });
  }).toThrow("Game moved on a still screen");
  driver.send({ type: "keydown", key: "Enter" });
  driver.frame(1000);
  driver.send({ type: "hide" });
  expect(driver.app.paused).toBe(true);
  addZombie(driver.app.game, "spitter", 180, -20);
  const zombie = driver.app.game.zombies[0];
  if (!zombie) throw new Error("Missing zombie");
  expect(() => {
    watchStill(driver.app, () => {
      zombie.y += 1;
    });
  }).toThrow("Game moved on a still screen");
  expect(() => {
    watchStill(driver.app, () => {
      driver.frame(1100);
    });
  }).not.toThrow();
  expect(() => {
    watchStill(driver.app, () => {
      driver.app.game.x += 1;
    });
  }).toThrow("Game moved on a still screen");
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

// Intent: what moves the squad and what counts as held must agree. A restart
// once kept a key as held while the squad stood still.
it("rejects a squad that does not follow the held key", () => {
  const game = app();
  game.held.add("arrowleft");
  const check = monitor();
  check(game);
  game.game.time += 1;
  expect(() => {
    check(game);
  }).toThrow("The squad does not follow the held key");
  const followed = monitor();
  followed(game);
  game.game.time += 1;
  game.game.x -= 1;
  expect(() => {
    followed(game);
  }).not.toThrow();
});

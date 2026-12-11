import type { App } from "../../src/game/app.js";
import { isFighting } from "../../src/game/sim.js";
import { onRoad } from "../../src/game/squad.js";
import { field, type Game } from "../../src/game/state.js";

function checkCooldown(value: number): void {
  if (!Number.isFinite(value) || value < 0)
    throw new Error("Cooldown is negative or not finite");
}

function checkCooldowns(game: Game): void {
  for (const object of [...game.squad, ...game.zombies, ...game.wrecks])
    checkCooldown(object.wait);
  if (!game.boss) return;
  checkCooldown(game.boss.slamWait);
  checkCooldown(game.boss.callWait);
}

function checkPoint(object: { x: number; y: number }): void {
  if (!Number.isFinite(object.x) || !Number.isFinite(object.y))
    throw new TypeError("Entity position is not finite");
}

function checkPositions(game: Game): void {
  const objects = [
    ...game.zombies,
    ...game.bullets,
    ...game.crates,
    ...game.barrels,
    ...game.wrecks,
    ...game.drops,
    ...game.marks,
    ...game.blasts,
    ...game.notes,
    ...(game.boss ? [game.boss] : []),
  ];
  for (const object of objects) checkPoint(object);
  for (const row of game.rows) {
    if (!Number.isFinite(row.y))
      throw new TypeError("Entity position is not finite");
  }
}

function checkPlayer(game: Game): void {
  if (!Number.isFinite(game.x) || !Number.isFinite(game.target))
    throw new TypeError("Player position is not finite");
  if (game.x < field.left || game.x > field.right)
    throw new Error("Player is outside the field");
}

export function checkGame(app: App): void {
  const { game } = app;
  const names = game.squad.map((member) => member.name);
  if (names.length !== game.run.squad || new Set(names).size !== names.length)
    throw new Error("Squad names and count disagree");
  if (game.grenadeWait < 0) throw new Error("Grenade cooldown is negative");
  checkCooldown(game.grenadeWait);
  checkCooldowns(game);
  checkPlayer(game);
  checkPositions(game);
}

function positions(game: Game): string {
  const points = [
    game.zombies,
    game.bullets,
    game.crates,
    game.barrels,
    game.wrecks,
    game.drops,
    game.marks,
    game.blasts,
    game.notes,
  ];
  return JSON.stringify({
    x: game.x,
    points: points.map((group) => group.map(({ x, y }) => [x, y])),
    rows: game.rows.map(({ y }) => y),
    boss: game.boss && [game.boss.x, game.boss.y],
  });
}

function isStill(app: App): boolean {
  return app.paused || !isFighting(app.game);
}

export function watchStill(app: App, action: () => void): void {
  if (!isStill(app)) {
    action();
    return;
  }
  const { game } = app;
  const phase = game.run.phase;
  const before = positions(game);
  action();
  if (
    app.game === game &&
    game.run.phase === phase &&
    isStill(app) &&
    positions(game) !== before
  )
    throw new Error("Game moved on a still screen");
}

function heldWay({ held }: App): number {
  return Number(held.right) - Number(held.left);
}

// What moves the squad must agree with the keys that count as held.
function checkSteering(app: App, from: number): void {
  const way = heldWay(app);
  const isAtEdge = onRoad(from + way) === from;
  if (way !== 0 && !isAtEdge && Math.sign(app.game.x - from) !== way)
    throw new Error("The squad does not follow the held key");
}

// Frames alone must not send the squad anywhere new.
export function watchSteering(app: App, frame: () => void): void {
  const { game } = app;
  const target = onRoad(game.target);
  const isHeld = heldWay(app) !== 0;
  frame();
  if (!isHeld && onRoad(game.target) !== target)
    throw new Error("The squad steers with no key held");
}

export function monitor() {
  let previous: Game | undefined;
  let score = 0;
  let time = 0;
  let x = 0;
  return (app: App) => {
    const { game } = app;
    checkGame(app);
    if (previous !== game) score = 0;
    else if (game.time > time) checkSteering(app, x);
    if (game.run.score < score) throw new Error("Score fell during a run");
    previous = game;
    ({ time, x } = game);
    score = game.run.score;
  };
}

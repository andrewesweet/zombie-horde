import type { PerkId } from "../core/perks.js";
import type { Fork } from "../core/road.js";
import { gateEffect, type Gate } from "../core/gates.js";
import { enemies } from "./catalog.js";
import { isWithin } from "./combat.js";
import { grenadeRadius, grenadeReach } from "./sim.js";
import { newDriver } from "./driver.js";
import type { Settings } from "./settings.js";
import { field, type Game, type Wreck } from "./state.js";

const half = 28;

function isOverlapping(x: number, left: number, right: number): boolean {
  return x + half > left && x - half < right;
}

// What a soldier line at x would run into soon.
function markDanger(game: Game, x: number): number {
  const near = game.marks.filter(
    (mark) => Math.abs(mark.x - x) < mark.radius + half,
  );
  return 40 * near.length;
}

function isAhead(wreck: Wreck, x: number): boolean {
  const isNear = wreck.y > 300 && wreck.y < field.squadY + 20;
  return isNear && isOverlapping(x, wreck.x, wreck.x + wreck.width);
}

function roadDanger(game: Game, x: number): number {
  const wrecks = game.wrecks.filter((wreck) => isAhead(wreck, x));
  const barrels = game.barrels.filter(
    (barrel) => barrel.y > 380 && Math.abs(barrel.x - x) < 60,
  );
  return 60 * wrecks.length + 30 * barrels.length;
}

function zombieDanger(game: Game, x: number): number {
  let total = 0;
  for (const zombie of game.zombies) {
    if (zombie.y > 420 && Math.abs(zombie.x - x) < half + 8) {
      total += enemies[zombie.kind].bite;
    }
  }
  return total;
}

function danger(game: Game, x: number): number {
  return markDanger(game, x) + roadDanger(game, x) + zombieDanger(game, x);
}

function gateValue(gate: Gate, squad: number): number {
  const effect = gateEffect(gate, squad);
  const recruits = squad < 5 ? 40 : 10;
  return effect.recruits * recruits - effect.losses * 45 + effect.power;
}

function pull(game: Game, x: number): number {
  const row = game.rows.find((item) => !item.used && item.y > 60);
  if (!row) return 0;
  const width = (field.right - field.left) / row.gates.length;
  const gate = row.gates[Math.floor((x - field.left) / width)];
  return gate ? gateValue(gate, game.squad.length) : 0;
}

function bonus(game: Game, x: number): number {
  const prizes = [...game.drops, ...game.crates];
  const near = prizes.filter((item) => Math.abs(item.x - x) < 24);
  const targets = game.zombies.filter(
    (zombie) => zombie.y > 0 && Math.abs(zombie.x - x) < 30,
  );
  const boss = game.boss && Math.abs(game.boss.x - x) < 40 ? 20 : 0;
  return 12 * near.length + Math.min(8, targets.length) + boss;
}

function bestX(game: Game): number {
  let best = game.x;
  let top = -Infinity;
  for (let x = field.left + half; x <= field.right - half; x += 13) {
    const score =
      pull(game, x) +
      bonus(game, x) -
      3 * danger(game, x) -
      Math.abs(x - game.x) / 40;
    if (score <= top) {
      continue;
    }

    top = score;
    best = x;
  }
  return best;
}

// Enough zombies where a grenade would land.
function isCrowded(game: Game): boolean {
  const at = { x: game.x, y: field.squadY - grenadeReach };
  return (
    game.zombies.filter((zombie) => isWithin(zombie, at, grenadeRadius))
      .length >= 2
  );
}

const wanted: readonly PerkId[] = [
  "scatter",
  "lone",
  "medic",
  "fire",
  "scav",
  "gren",
];

interface Pilot {
  readonly steers: boolean;
}

function drive(driver: ReturnType<typeof newDriver>, pilot: Pilot): void {
  const { game } = driver.app;
  if (
    !pilot.steers ||
    (game.run.phase !== "section" && game.run.phase !== "boss")
  )
    return;
  driver.send({ type: "down", x: game.x, y: 300 });
  driver.send({
    type: "move",
    x: game.x + (bestX(game) - game.x) / 1.4,
    y: 300,
  });
  driver.send({ type: "up" });
  if (isCrowded(game)) driver.send({ type: "keydown", key: " " });
}

function preferred<T>(
  offered: readonly T[],
  order: readonly T[],
): T | undefined {
  return order.find((item) => offered.includes(item));
}

const forkOrder: readonly Fork[] = ["supply", "horde", "elite"];

function choice<T>(
  pilot: Pilot,
  offered: readonly T[],
  order: readonly T[],
): T | undefined {
  return pilot.steers ? preferred(offered, order) : offered[0];
}

function select<T>(
  driver: ReturnType<typeof newDriver>,
  offered: readonly T[],
  picked: T | undefined,
): void {
  const index = offered.findIndex((item) => item === picked);
  if (index === -1) return;
  for (let move = 0; move < index; move += 1)
    driver.send({ type: "keydown", key: "ArrowRight" });
  driver.send({ type: "keydown", key: "Enter" });
}

function decide(driver: ReturnType<typeof newDriver>, pilot: Pilot): void {
  const { game } = driver.app;
  switch (game.run.phase) {
    case "title": {
      driver.send({ type: "keydown", key: "Enter" });
      break;
    }
    case "pick": {
      select(driver, game.perks, choice(pilot, game.perks, wanted));
      break;
    }
    case "road": {
      select(driver, game.forks, choice(pilot, game.forks, forkOrder));
      break;
    }
    default: {
      break;
    }
  }
}

export function controlBot(
  driver: ReturnType<typeof newDriver>,
  pilot: Pilot,
  frame: number,
): void {
  decide(driver, pilot);
  if (frame % 6 === 0) drive(driver, pilot);
}

function isEnded(game: Game): boolean {
  return game.run.phase === "over" || game.run.phase === "win";
}

// A whole headless run at 60 steps a second.
export function playBot(seed: number, settings: Settings, pilot: Pilot): Game {
  const driver = newDriver(settings, () => seed, {
    traceable: false,
    muted: true,
    battery: false,
  });
  const { game } = driver.app;
  // Thirty minutes of frames: a run that lasts longer is stuck.
  for (let tick = 0; tick < 108_000 && !isEnded(game); tick += 1) {
    controlBot(driver, pilot, tick);
    driver.frame(1000 + tick * (1000 / 60));
  }
  return game;
}

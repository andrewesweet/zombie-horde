import { gateEffect } from "../core/gates.js";
import { level, synergies } from "../core/perks.js";
import { balance } from "./balance.js";
import { enemies } from "./catalog.js";
import { blast, tough, isWithin } from "./combat.js";
import {
  dismiss,
  hurt,
  hurtWhere,
  join,
  position,
  soldierRadius,
} from "./squad.js";
import {
  field,
  type Barrel,
  type Drop,
  type Game,
  type GateRow,
  type Mark,
  type Point,
  type Reward,
  type Zombie,
} from "./state.js";
import { note } from "./notes.js";

function touching(game: Game, at: Point, radius: number): number {
  return game.squad.findIndex((_, index) =>
    isWithin(position(game, index), at, radius + soldierRadius),
  );
}

const rewards: Record<Reward, (game: Game) => string> = {
  men: (game) => {
    join(game, 1);
    return "Recruit";
  },
  rate: (game) => {
    game.boost.rate += 10;
    return "+10% fire rate";
  },
  dmg: (game) => {
    game.boost.damage += 10;
    return "+10% damage";
  },
};

function isCollected(game: Game, drop: Drop): boolean {
  if (touching(game, drop, 14) < 0) return false;
  note(game, drop, rewards[drop.reward](game), "#ffd166");
  game.cues.add("gate");
  return true;
}

function moveCrates(game: Game, move: number): void {
  for (const crate of game.crates) {
    crate.y += move;
    if (crate.health <= 0) {
      game.drops.push({ x: crate.x, y: crate.y, reward: crate.reward });
    }
  }
  game.crates = game.crates.filter(
    (crate) => crate.health > 0 && crate.y < field.height,
  );
  for (const drop of game.drops) drop.y += move;
  game.drops = game.drops.filter(
    (drop) => !isCollected(game, drop) && drop.y < field.height,
  );
}

function isBurst(game: Game, barrel: Barrel): boolean {
  const isTouching = touching(game, barrel, 11) >= 0;
  if (!isTouching && barrel.health > 0) return false;
  blast(game, barrel, 64, 30 * tough(game));
  hurtWhere(game, (at) => isWithin(at, barrel, 56), balance.barrelDamage);
  return true;
}

function moveBarrels(game: Game, move: number): void {
  for (const barrel of game.barrels) barrel.y += move;
  game.barrels = game.barrels.filter(
    (barrel) => !isBurst(game, barrel) && barrel.y < field.height,
  );
}

function moveWrecks(game: Game, move: number, dt: number): void {
  for (const wreck of game.wrecks) {
    wreck.y += move;
    wreck.wait -= dt;
    if (wreck.wait > 0) continue;
    wreck.wait = 0.4;
    hurtWhere(
      game,
      (at) =>
        at.x > wreck.x &&
        at.x < wreck.x + wreck.width &&
        at.y > wreck.y &&
        at.y < wreck.y + 42,
      balance.wreckDamage,
    );
  }
  game.wrecks = game.wrecks.filter((wreck) => wreck.y < field.height);
}

function enterGate(game: Game, row: GateRow): void {
  const width = (field.right - field.left) / row.gates.length;
  const gate = row.gates[Math.floor((game.x - field.left) / width)];
  if (!gate) return;
  const effect = gateEffect(gate, game.squad.length);
  game.boost.rate += effect.rate;
  game.boost.damage += effect.damage;
  game.boost.pierce += effect.pierce;
  dismiss(game, effect.losses);
  join(game, effect.recruits);
  game.cues.add("gate");
}

function moveRows(game: Game, move: number): void {
  for (const row of game.rows) {
    row.y += move;
    if (row.used || row.y + 34 < field.squadY) continue;
    row.used = true;
    enterGate(game, row);
  }
  game.rows = game.rows.filter((row) => row.y < field.squadY + 40);
}

function burn(game: Game, zombie: Zombie, dt: number): void {
  if (zombie.burn <= 0) return;
  const spent = Math.min(zombie.burn, zombie.burn * dt * 1.2 + 2 * dt);
  zombie.health -= spent;
  zombie.burn -= spent;
  if (!synergies(game.levels).includes("dragon")) return;
  for (const other of game.zombies) {
    if (other !== zombie && isWithin(other, zombie, 30)) other.burn += spent;
  }
}

function spit(game: Game, zombie: Zombie, dt: number): void {
  zombie.y += 12 * dt;
  zombie.wait -= dt;
  if (zombie.wait > 0) return;
  zombie.wait = 2.6;
  game.marks.push({
    x: game.x + 0.3 * (game.target - game.x),
    y: field.squadY,
    radius: 22,
    damage: enemies.spitter.bite,
    after: 1.1,
    age: 0,
  });
}

function walk(game: Game, zombie: Zombie, move: number, dt: number): void {
  if (zombie.kind === "spitter" && zombie.y >= zombie.stopY) {
    spit(game, zombie, dt);
    return;
  }
  zombie.y += move + zombie.speed * dt;
  const most = enemies[zombie.kind].homing * dt;
  if (zombie.y > 260) {
    zombie.x += Math.min(most, Math.max(-most, game.x - zombie.x));
  }
}

function isShielded(game: Game, zombie: Zombie): boolean {
  const isSmall = zombie.kind === "walker" || zombie.kind === "runner";
  const odds = Math.min(0.8, 0.35 * level(game.levels, "shield"));
  return isSmall && game.shieldRandom() < odds;
}

function hasBitten(game: Game, zombie: Zombie): boolean {
  const index = touching(game, zombie, enemies[zombie.kind].radius);
  const member = game.squad[index];
  if (!member) return false;
  if (!isShielded(game, zombie)) {
    hurt(game, member, enemies[zombie.kind].bite);
  }
  return true;
}

function isDead(game: Game, zombie: Zombie): boolean {
  if (zombie.health > 0) return false;
  game.kills += 1;
  game.points += enemies[zombie.kind].score;
  game.cues.add("kill");
  return true;
}

function moveZombies(game: Game, move: number, dt: number): void {
  for (const zombie of game.zombies) burn(game, zombie, dt);
  game.zombies = game.zombies.filter((zombie) => {
    if (isDead(game, zombie)) return false;
    walk(game, zombie, move, dt);
    return !hasBitten(game, zombie) && zombie.y < field.height;
  });
}

function hasLanded(game: Game, mark: Mark): boolean {
  if (mark.age < mark.after) return false;
  game.blasts.push({ x: mark.x, y: mark.y, radius: mark.radius, age: 0 });
  hurtWhere(game, (at) => isWithin(at, mark, mark.radius), mark.damage);
  return true;
}

function fade(game: Game, dt: number): void {
  for (const item of [...game.blasts, ...game.notes]) item.age += dt;
  for (const item of game.notes) item.y -= 30 * dt;
  game.blasts = game.blasts.filter((item) => item.age < 0.45);
  game.notes = game.notes.filter((item) => item.age < 1);
  if (!game.banner) return;
  game.banner.age += dt;
  if (game.banner.age > 2.6) game.banner = undefined;
}

export function moveWorld(game: Game, dt: number): void {
  const speed = game.settings.roadSpeed_pxps * (game.boss ? 0.35 : 1);
  const move = speed * dt;
  game.distance += move;
  moveCrates(game, move);
  moveBarrels(game, move);
  moveWrecks(game, move, dt);
  moveRows(game, move);
  moveZombies(game, move, dt);
  for (const mark of game.marks) mark.age += dt;
  game.marks = game.marks.filter((mark) => !hasLanded(game, mark));
  fade(game, dt);
}

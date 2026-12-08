import { shootGate, type Gate } from "../core/gates.js";
import { level, synergies } from "../core/perks.js";
import { toughness } from "../core/director.js";
import { balance } from "./balance.js";
import { enemies } from "./catalog.js";
import { field, type Bullet, type Game, type Point } from "./state.js";

export const bossRadius = 34;

export function isWithin(a: Point, b: Point, distance: number): boolean {
  const x = a.x - b.x;
  const y = a.y - b.y;
  return x * x + y * y < distance * distance;
}

export function tough(game: Game): number {
  return toughness(balance.toughnessGrowth, game.run.section, game.heat);
}

function burnFor(game: Game, damage: number): number {
  return 0.4 * damage * level(game.levels, "fire");
}

export function blast(
  game: Game,
  at: Point,
  radius: number,
  damage: number,
): void {
  game.blasts.push({ x: at.x, y: at.y, radius, age: 0 });
  game.cues.add("blast");
  for (const zombie of game.zombies) {
    if (!isWithin(zombie, at, radius + enemies[zombie.kind].radius)) continue;
    zombie.health -= damage;
    zombie.burn += burnFor(game, damage);
  }
  if (game.boss && isWithin(game.boss, at, radius + bossRadius)) {
    game.boss.health -= damage;
  }
}

function gateAt(gates: readonly Gate[], x: number): Gate | undefined {
  const width = (field.right - field.left) / gates.length;
  return gates[Math.floor((x - field.left) / width)];
}

// Bullets that hit a gate row are spent on it, whether it rises or not.
function isStoppedByGate(game: Game, bullet: Bullet): boolean {
  if (!game.settings.gateRaise) return false;
  const row = game.rows.find(
    (item) => !item.used && bullet.y > item.y && bullet.y < item.y + 34,
  );
  const gate = row && gateAt(row.gates, bullet.x);
  if (!gate || gate.step === 0) return false;
  const speed = bullet.breach * (1 + level(game.levels, "scav"));
  const cost = balance.gateCost * tough(game);
  if (shootGate(gate, bullet.damage * speed, cost) > 0) game.cues.add("gate");
  return true;
}

function isStoppedByCrate(game: Game, bullet: Bullet): boolean {
  const crate = game.crates.find(
    (item) =>
      Math.abs(bullet.x - item.x) < 17 && Math.abs(bullet.y - item.y) < 15,
  );
  if (!crate) return false;
  crate.health -=
    bullet.damage * bullet.breach * (1 + level(game.levels, "scav"));
  return true;
}

function isStoppedByBarrel(game: Game, bullet: Bullet): boolean {
  const barrel = game.barrels.find((item) => isWithin(bullet, item, 12));
  if (!barrel) return false;
  barrel.health -= bullet.damage;
  return true;
}

function isStoppedByZombie(game: Game, bullet: Bullet): boolean {
  const zombie = game.zombies.find(
    (item) =>
      item !== bullet.hit &&
      item.health > 0 &&
      isWithin(bullet, item, enemies[item.kind].radius + 2),
  );
  if (!zombie) return false;
  zombie.health -= bullet.damage;
  zombie.burn += burnFor(game, bullet.damage);
  bullet.hit = zombie;
  if (bullet.burst > 0) blast(game, bullet, bullet.burst, bullet.damage / 2);
  if (bullet.pierce <= 0) return true;
  bullet.pierce -= 1;
  bullet.damage *= synergies(game.levels).includes("rail") ? 1 : 0.6;
  return false;
}

function isStoppedByBoss(game: Game, bullet: Bullet): boolean {
  if (!game.boss || !isWithin(bullet, game.boss, bossRadius)) return false;
  game.boss.health -= bullet.damage;
  return true;
}

const targets = [
  isStoppedByGate,
  isStoppedByCrate,
  isStoppedByBarrel,
  isStoppedByZombie,
  isStoppedByBoss,
];

function isGone(bullet: Bullet): boolean {
  return bullet.y < -10 || bullet.x < 2 || bullet.x > field.width - 2;
}

export function moveBullets(game: Game, dt: number): void {
  for (const bullet of game.bullets) {
    bullet.x += bullet.vx * dt;
    bullet.y += bullet.vy * dt;
    bullet.spent =
      isGone(bullet) || targets.some((target) => target(game, bullet));
  }
  game.bullets = game.bullets.filter((bullet) => !bullet.spent);
}

// The thickest crowd on screen, for grenades.
export function crowd(game: Game): Point | undefined {
  let best: Point | undefined = game.boss;
  let most = 0;
  for (const zombie of game.zombies) {
    if (zombie.y < 40 || zombie.y > 500) continue;
    const near = game.zombies.filter((other) => isWithin(zombie, other, 50));
    if (near.length <= most) {
      continue;
    }

    most = near.length;
    best = zombie;
  }
  return best;
}

export function lob(game: Game, at: Point, damage: number): void {
  if (!synergies(game.levels).includes("cluster")) {
    blast(game, at, 52, damage);
    return;
  }
  blast(game, at, 40, damage);
  blast(game, { x: at.x - 40, y: at.y - 20 }, 34, 0.6 * damage);
  blast(game, { x: at.x + 40, y: at.y - 20 }, 34, 0.6 * damage);
}

export function autoGrenade(game: Game, dt: number): void {
  const rank = level(game.levels, "gren");
  if (rank === 0) return;
  game.lobWait -= dt;
  if (game.lobWait > 0) return;
  game.lobWait = 4 / (1 + 0.3 * (rank - 1));
  const at = crowd(game);
  if (at) lob(game, at, 14 * tough(game));
}

import { shootGate, type Gate } from "../core/gates.js";
import { level } from "../core/perks.js";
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
  return balance.burnShare * damage * level(game.levels, "fire");
}

export function countKill(game: Game): void {
  game.kills += 1;
  const recharge = balance.grenadeRecharge_s * level(game.levels, "gren");
  game.grenadeWait = Math.max(0, game.grenadeWait - recharge);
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
  bullet.damage *= 0.6;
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

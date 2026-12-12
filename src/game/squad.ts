import { cosine, sine } from "../core/arithmetic.js";
import { recruit } from "../core/gates.js";
import { level } from "../core/perks.js";
import { squadCap } from "../core/run.js";
import { balance } from "./balance.js";
import { roster, type Character, type SoldierName } from "./catalog.js";
import {
  field,
  soldier,
  type Game,
  type Point,
  type Soldier,
} from "./state.js";
import { note } from "./notes.js";

export const soldierRadius = 8;

const formation: readonly Point[] = [
  { x: 0, y: -12 },
  { x: -18, y: 2 },
  { x: 18, y: 2 },
  { x: -9, y: 19 },
  { x: 9, y: 19 },
];

export function position(game: Game, index: number): Point {
  const offset = formation[index] ?? { x: 0, y: 0 };
  return { x: game.x + offset.x, y: field.squadY + offset.y };
}

export function character(name: SoldierName): Character {
  const found = roster.find((entry) => entry.name === name);
  if (!found) throw new Error(`No soldier called ${name}.`);
  return found;
}

export function hasSoldier(game: Game, name: SoldierName): boolean {
  return game.squad.some((member) => member.name === name);
}

// New soldiers are the first on the roster who are not in the squad.
export function join(game: Game, wanted: number): void {
  const { joins, power } = recruit(game.squad.length, wanted, squadCap);
  for (let count = 0; count < joins; count += 1) {
    const next = roster.find(({ name }) => !hasSoldier(game, name));
    if (!next) return;
    game.squad.push(soldier(next.name));
    note(game, position(game, 0), `${next.name} joins`, next.color);
  }
  if (power <= 0) {
    return;
  }

  game.boost += power;
  note(
    game,
    position(game, 0),
    `Squad full: +${String(power)}% firepower`,
    "#ffd166",
  );
}

function fall(game: Game): void {
  const fallen = game.squad.filter((member) => member.health <= 0);
  if (fallen.length === 0) return;
  for (const member of fallen) {
    note(game, position(game, 0), `${member.name} is down`, "#ff6b6b");
  }
  game.squad = game.squad.filter((member) => member.health > 0);
  game.lost += fallen.length;
  game.cues.add("hurt");
}

export function hurt(game: Game, member: Soldier, damage: number): void {
  member.health -= damage;
  game.cues.add("hurt");
  fall(game);
}

// Deals and minus gates take the newest soldiers.
export function dismiss(game: Game, count: number): void {
  const staying = Math.max(0, game.squad.length - count);
  for (const member of game.squad.slice(staying)) member.health = 0;
  fall(game);
}

export function hurtWhere(
  game: Game,
  isInside: (at: Point) => boolean,
  damage: number,
): void {
  const inside = game.squad.filter((_, index) =>
    isInside(position(game, index)),
  );
  for (const member of inside) member.health -= damage;
  if (inside.length > 0) game.cues.add("hurt");
  fall(game);
}

// Half of the boost goes to damage and half to fire rate.
function boostFactor(boost: number): number {
  return 1 + boost / 200;
}

export function damageFactor(game: Game): number {
  const empty = squadCap - game.squad.length;
  const lone = balance.loneShare * empty * level(game.levels, "lone");
  return boostFactor(game.boost) * (1 + lone);
}

// Damage a second from soldiers and boosts. Perks are left out, so the threat
// does not rise to cancel the perk that a player picks. For the same reason, part
// of what a squad with Scavenger collects is left out.
export function power(game: Game): number {
  let guns = 0;
  for (const { name } of game.squad) {
    const { damage, shots_ps, pellets } = character(name);
    guns += damage * shots_ps * pellets;
  }
  const hidden = balance.scavengeHidden * level(game.levels, "scav");
  const factor = boostFactor(game.boost / (1 + hidden));
  return guns * factor * factor;
}

export function steerSpeed(game: Game): number {
  const crowd = game.settings.bigSquadSlower
    ? 1 - 0.08 * Math.max(0, game.squad.length - 3)
    : 1;
  const scout = hasSoldier(game, "Ivy") ? 1.2 : 1;
  return 230 * crowd * scout;
}

// The nearest place to x that the squad can reach.
export function onRoad(x: number): number {
  const margin = 26;
  return Math.min(field.right - margin, Math.max(field.left + margin, x));
}

// way is heldWay of the app.
export function steer(game: Game, dt: number, way: number): void {
  if (way !== 0) game.target = game.x + 60 * way;
  game.target = onRoad(game.target);
  const most = steerSpeed(game) * dt;
  game.x += Math.min(most, Math.max(-most, game.target - game.x));
}

function volley(game: Game, member: Soldier, from: Point): void {
  const gun = character(member.name);
  const base = {
    damage: gun.damage * damageFactor(game),
    pierce: member.name === "Mara" ? 1 : 0,
    burst: member.name === "Kit" ? 30 : 0,
    breach: member.name === "Dex" ? 2 : 1,
    hit: undefined,
    spent: false,
  };
  for (let pellet = 0; pellet < gun.pellets; pellet += 1) {
    const angle = (pellet - (gun.pellets - 1) / 2) * 0.09;
    shoot(game, base, from, angle);
  }
}

function shoot(
  game: Game,
  base: Omit<Game["bullets"][number], "x" | "y" | "vx" | "vy">,
  from: Point,
  angle: number,
): void {
  game.bullets.push({
    ...base,
    x: from.x,
    y: from.y - soldierRadius,
    vx: 620 * sine(angle),
    vy: -620 * cosine(angle),
  });
}

function scatter(game: Game): void {
  const count = 2 * level(game.levels, "scatter");
  const damage = balance.scatterDamage * damageFactor(game);
  const base = {
    damage,
    pierce: 0,
    burst: 0,
    breach: 1,
    hit: undefined,
    spent: false,
  };
  for (let index = 0; index < count; index += 1) {
    const side = index % 2 === 0 ? -1 : 1;
    const angle = side * (0.16 + 0.07 * Math.floor(index / 2));
    shoot(game, base, position(game, 0), angle);
  }
}

export function fire(game: Game, dt: number): void {
  for (const [index, member] of game.squad.entries()) {
    member.wait -= dt;
    if (member.wait > 0) continue;
    member.wait = Math.max(
      0,
      member.wait +
        1 / (character(member.name).shots_ps * boostFactor(game.boost)),
    );
    volley(game, member, position(game, index));
    if (index === 0) scatter(game);
    game.cues.add("shot");
  }
}

export function heal(game: Game): void {
  for (const member of game.squad) member.health = balance.soldierHealth;
}

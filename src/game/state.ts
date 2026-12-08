import type { Gate } from "../core/gates.js";
import type { PerkId, Levels } from "../core/perks.js";
import { stream, type Random } from "../core/random.js";
import type { Fork, RoadEvent } from "../core/road.js";
import { Init, type Run } from "../core/run.js";
import { balance } from "./balance.js";
import { roster, type EnemyKind, type SoldierName } from "./catalog.js";
import type { Settings } from "./settings.js";

export const field = {
  width: 360,
  height: 640,
  left: 22,
  right: 338,
  squadY: 540,
} as const;

export type Action = "Init" | "Enter" | "Fight" | "Clear" | "Perk";
export type LogEntry = Run & { readonly action: Action };

export interface Soldier {
  readonly name: SoldierName;
  health: number;
  wait: number;
}

export interface Point {
  x: number;
  y: number;
}

export interface Zombie extends Point {
  readonly kind: EnemyKind;
  health: number;
  readonly full: number;
  readonly speed: number;
  burn: number;
  wait: number;
  readonly stopY: number;
}

export interface Bullet extends Point {
  readonly vx: number;
  readonly vy: number;
  damage: number;
  pierce: number;
  readonly burst: number;
  readonly breach: number;
  hit: Zombie | undefined;
  spent: boolean;
}

export interface GateRow {
  y: number;
  readonly gates: readonly Gate[];
  used: boolean;
}

export type Reward = "men" | "rate" | "dmg";

export interface Crate extends Point {
  health: number;
  readonly reward: Reward;
}

export interface Barrel extends Point {
  health: number;
}

export interface Wreck extends Point {
  readonly width: number;
  wait: number;
}

export type Drop = Point & { readonly reward: Reward };

export interface Mark extends Point {
  readonly radius: number;
  readonly damage: number;
  readonly after: number;
  age: number;
}

export interface Blast extends Point {
  readonly radius: number;
  age: number;
}

export interface Note extends Point {
  readonly text: string;
  readonly color: string;
  age: number;
}

export interface Boss extends Point {
  health: number;
  readonly full: number;
  readonly mini: boolean;
  age: number;
  slamWait: number;
  callWait: number;
}

export type Cue =
  "shot" | "kill" | "gate" | "hurt" | "blast" | "boss" | "clear" | "end";

export interface Game {
  readonly seed: number;
  readonly settings: Settings;
  readonly stressRandom: Random;
  spawnRandom: Random;
  shieldRandom: Random;
  run: Run;
  readonly log: LogEntry[];
  squad: Soldier[];
  x: number;
  target: number;
  // -1, 0 or 1 while a steering key is held.
  steer: number;
  levels: Levels;
  // Gate and crate boosts add up, in percent.
  boost: { rate: number; damage: number; pierce: number };
  fork: Fork | undefined;
  events: RoadEvent[];
  next: number;
  clock: number;
  time: number;
  distance: number;
  heat: number;
  zombies: Zombie[];
  bullets: Bullet[];
  rows: GateRow[];
  crates: Crate[];
  barrels: Barrel[];
  wrecks: Wreck[];
  drops: Drop[];
  marks: Mark[];
  blasts: Blast[];
  notes: Note[];
  banner: { text: string; age: number } | undefined;
  boss: Boss | undefined;
  grenadeWait: number;
  lobWait: number;
  lost: number;
  points: number;
  kills: number;
  clean: number;
  perks: PerkId[];
  forks: Fork[];
  cues: Set<Cue>;
}

export function soldier(name: SoldierName): Soldier {
  return { name, health: balance.soldierHealth, wait: 0 };
}

function emptyRoad() {
  return {
    events: [],
    zombies: [],
    bullets: [],
    rows: [],
    crates: [],
    barrels: [],
    wrecks: [],
    drops: [],
    marks: [],
    blasts: [],
    notes: [],
  };
}

export function newGame(seed: number, settings: Settings): Game {
  return {
    ...emptyRoad(),
    seed,
    settings,
    stressRandom: stream(seed, "stress", 0, 0),
    spawnRandom: stream(seed, "zombie", 0, 0),
    shieldRandom: stream(seed, "shield", 0, 0),
    run: Init,
    log: [{ action: "Init", ...Init }],
    squad: roster.slice(0, Init.squad).map(({ name }) => soldier(name)),
    x: field.width / 2,
    target: field.width / 2,
    steer: 0,
    levels: {},
    boost: { rate: 0, damage: 0, pierce: 0 },
    fork: undefined,
    next: 0,
    clock: 0,
    time: 0,
    distance: 0,
    heat: 1,
    banner: undefined,
    boss: undefined,
    grenadeWait: 0,
    lobWait: 4,
    lost: 0,
    points: 0,
    kills: 0,
    clean: 0,
    perks: [],
    forks: [],
    cues: new Set(),
  };
}

export function note(game: Game, at: Point, text: string, color: string): void {
  // Notes made together stack upwards, and stay clear of the road's edges.
  const stacked = game.notes.filter((other) => other.age < 0.5).length;
  const x = Math.min(field.width - 80, Math.max(80, at.x));
  game.notes.push({ x, y: at.y - 14 * stacked, text, color, age: 0 });
}

export function banner(game: Game, text: string): void {
  game.banner = { text, age: 0 };
}

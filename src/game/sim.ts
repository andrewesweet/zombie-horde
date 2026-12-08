import { medicReturns, offer, synergies, take } from "../core/perks.js";
import { stream } from "../core/random.js";
import type { PerkId } from "../core/perks.js";
import { forks, road, type Fork } from "../core/road.js";
import { Clear, Enter, Fight, lastSection, Perk } from "../core/run.js";
import { forkCards, synergyCards } from "./catalog.js";
import { autoGrenade, lob, moveBullets, tough } from "./combat.js";
import { isBeaten, moveBoss, summonBoss } from "./boss.js";
import { reheat } from "./director.js";
import { spawnDue } from "./spawn.js";
import { damageFactor, fire, hasSoldier, heal, join, steer } from "./squad.js";
import { banner, field, type Action, type Game } from "./state.js";
import { moveWorld } from "./world.js";

// The only place the run changes: every change is a core action and is logged.
function record(game: Game, action: Action, run: Game["run"]): void {
  game.run = run;
  game.log.push({ action, ...run });
}

export function isFighting(game: Game): boolean {
  return game.run.phase === "section" || game.run.phase === "boss";
}

function startSection(game: Game): void {
  record(game, "Enter", Enter(game.run));
  const { section } = game.run;
  game.shieldRandom = stream(game.seed, "shield", section, 0);
  game.events = road(game.seed, section, game.fork, game.settings);
  game.next = 0;
  game.clock = 0;
  game.lost = 0;
  reheat(game);
  const name = game.fork ? forkCards[game.fork][0] : "steer: drag or A D";
  banner(game, `Section ${String(section)}: ${name}`);
}

export function begin(game: Game): void {
  if (game.run.phase === "title") startSection(game);
}

export function chooseFork(game: Game, fork: Fork): void {
  if (game.run.phase !== "road" || !game.forks.includes(fork)) return;
  game.fork = fork;
  startSection(game);
}

export function perkGain(game: Game): number {
  return game.fork === "elite" ? 2 : 1;
}

export function choosePerk(game: Game, id: PerkId): void {
  if (game.run.phase !== "pick" || !game.perks.includes(id)) return;
  const gain = perkGain(game);
  const before = synergies(game.levels);
  game.levels = take(game.levels, id, gain);
  if (id === "rally") join(game, gain);
  for (const synergy of synergies(game.levels)) {
    if (before.includes(synergy)) continue;
    const [name, effect] = synergyCards[synergy];
    banner(game, `${name}: ${effect}`);
  }
  record(game, "Perk", Perk(game.run, game.squad.length));
  game.forks = forks(game.seed, game.run.section);
}

export function grenade(game: Game): void {
  if (!isFighting(game) || game.grenadeWait > 0) return;
  const sooner = hasSoldier(game, "Boone") ? 0.75 : 1;
  game.grenadeWait = game.settings.grenadeCooldown_s * sooner;
  lob(
    game,
    { x: game.x, y: field.squadY - 230 },
    40 * tough(game) * damageFactor(game),
  );
}

function commit(game: Game): void {
  const { run, squad, points } = game;
  if (points === 0 && squad.length === run.squad) return;
  game.points = 0;
  record(game, "Fight", Fight(run, squad.length, run.score + points));
  if (game.run.phase === "over") game.cues.add("end");
}

function offerPerks(game: Game): void {
  const count = game.fork === "horde" ? 4 : 3;
  game.perks = offer(game.seed, game.run.section, game.levels, count);
}

function sweep(game: Game): void {
  game.bullets = [];
  game.marks = [];
  game.wrecks = [];
  game.barrels = [];
  game.crates = [];
  game.drops = [];
  game.zombies = [];
  game.rows = [];
}

// Survivors patch up whenever a section or boss is cleared.
function clear(game: Game): void {
  join(game, medicReturns(game.levels, game.lost));
  heal(game);
  const bonus = 100 * game.run.section;
  const next = Clear(game.run, game.squad.length, game.run.score + bonus);
  const final = next.phase === "win" ? 100 * next.squad : 0;
  record(game, "Clear", { ...next, score: next.score + final });
  game.cues.add("clear");
  if (next.phase === "boss") {
    game.spawnRandom = stream(game.seed, "boss", next.section, 0);
    summonBoss(game, next.section < lastSection);
    return;
  }
  if (game.lost === 0) game.clean += 1;
  sweep(game);
  if (next.phase === "pick") offerPerks(game);
}

function isDriven(game: Game): boolean {
  return (
    game.clock > game.settings.sectionLength_s &&
    game.next >= game.events.length &&
    game.zombies.every((zombie) => zombie.y <= -200) &&
    game.rows.every((row) => row.used)
  );
}

function isCleared(game: Game): boolean {
  return game.run.phase === "boss" ? isBeaten(game) : isDriven(game);
}

function advance(game: Game, dt: number): void {
  game.time += dt;
  game.clock += dt;
  game.grenadeWait = Math.max(0, game.grenadeWait - dt);
  if (Math.floor(game.clock / 5) !== Math.floor((game.clock - dt) / 5)) {
    reheat(game);
  }
  if (game.run.phase === "section") spawnDue(game);
  else if (game.boss) moveBoss(game, game.boss, dt);
}

export function step(game: Game, dt: number): void {
  if (!isFighting(game)) return;
  advance(game, dt);
  steer(game, dt);
  fire(game, dt);
  autoGrenade(game, dt);
  moveBullets(game, dt);
  moveWorld(game, dt);
  const isDone = game.squad.length > 0 && isCleared(game);
  // A boss's points are committed as a Fight before the Clear.
  commit(game);
  if (isDone) clear(game);
}

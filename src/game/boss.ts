import { sine } from "../core/arithmetic.js";
import { balance } from "./balance.js";
import { countKill, tough } from "./combat.js";
import { expected } from "./director.js";
import { addZombie } from "./spawn.js";
import { banner, field, type Boss, type Game } from "./state.js";

export function summonBoss(game: Game, isMini: boolean): void {
  const seconds = isMini ? balance.miniBossSeconds : balance.bossSeconds;
  // Sized from the firepower expected here, so the fight lasts about as long
  // for a weak build as for a strong one.
  const health = seconds * expected(game) * Math.sqrt(game.heat);
  game.boss = {
    x: field.width / 2,
    y: -60,
    health,
    full: health,
    mini: isMini,
    age: 0,
    slamWait: 3,
    callWait: 3,
  };
  banner(game, `${isMini ? "Mini-boss" : "Boss"}: dodge the red circle`);
  game.cues.add("boss");
}

function slam(game: Game, boss: Boss, haste: number): void {
  boss.slamWait = 3.2 * haste;
  game.marks.push({
    x: game.x,
    y: field.squadY,
    radius: boss.mini ? 40 : 52,
    damage: balance.slamDamage * (boss.mini ? 1 : 1.2),
    after: 1.2,
    age: 0,
  });
}

function call(game: Game, boss: Boss, haste: number): void {
  boss.callWait = 4.5 * haste;
  for (let index = 0; index < 2 + game.run.section / 2; index += 1) {
    addZombie(game, "walker", boss.x + 18 * (index - 2), boss.y + 30);
  }
}

export function moveBoss(game: Game, boss: Boss, dt: number): void {
  boss.age += dt;
  if (boss.y < 130) boss.y += 60 * dt;
  boss.x = field.width / 2 + 70 * sine(0.6 * boss.age);
  const haste = boss.age > 60 ? 0.6 : 1;
  boss.slamWait -= dt;
  boss.callWait -= dt;
  if (boss.slamWait <= 0) slam(game, boss, haste);
  if (boss.callWait <= 0) call(game, boss, haste);
}

export function isBeaten(game: Game): boolean {
  const { boss } = game;
  if (!boss || boss.health > 0) return false;
  game.points += boss.mini ? 500 : 1500;
  countKill(game);
  game.blasts.push({ x: boss.x, y: boss.y, radius: 90, age: 0 });
  game.boss = undefined;
  game.zombies = [];
  game.marks = [];
  game.points += Math.round(tough(game));
  return true;
}

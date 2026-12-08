import type { App } from "../../src/game/app.js";
import type { Game } from "../../src/game/state.js";

function checkCooldown(value: number): void {
  if (!Number.isFinite(value) || value < 0)
    throw new Error("Cooldown is negative or not finite");
}

function checkCooldowns(game: Game): void {
  checkCooldown(game.lobWait);
  for (const object of [...game.squad, ...game.zombies, ...game.wrecks])
    checkCooldown(object.wait);
  if (!game.boss) return;
  checkCooldown(game.boss.slamWait);
  checkCooldown(game.boss.callWait);
}

export function checkGame(app: App): void {
  const { game } = app;
  const names = game.squad.map((member) => member.name);
  if (names.length !== game.run.squad || new Set(names).size !== names.length)
    throw new Error("Squad names and count disagree");
  if (game.grenadeWait < 0) throw new Error("Grenade cooldown is negative");
  checkCooldown(game.grenadeWait);
  checkCooldowns(game);
  if (!Number.isFinite(game.x) || !Number.isFinite(game.target))
    throw new TypeError("Player position is not finite");
}

export function monitor() {
  let previous: Game | undefined;
  let score = 0;
  return (app: App) => {
    checkGame(app);
    if (previous !== app.game) score = 0;
    if (app.game.run.score < score) throw new Error("Score fell during a run");
    previous = app.game;
    score = app.game.run.score;
  };
}

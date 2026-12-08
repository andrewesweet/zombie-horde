import type { App } from "../../src/game/app.js";
import type { Game } from "../../src/game/state.js";

export function checkGame(app: App): void {
  const { game } = app;
  const names = game.squad.map((member) => member.name);
  if (names.length !== game.run.squad || new Set(names).size !== names.length)
    throw new Error("Squad names and count disagree");
  if (game.grenadeWait < 0) throw new Error("Grenade cooldown is negative");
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

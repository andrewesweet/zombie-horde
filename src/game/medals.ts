import type { Game } from "./state.js";

const awards: readonly [string, (game: Game) => boolean][] = [
  ["Road cleared", (game) => game.run.phase === "win"],
  ["Untouched", (game) => game.clean >= 3],
  ["Exterminator", (game) => game.kills >= 500],
  ["Full house", (game) => game.squad.length === 5],
];

export function medals(game: Game): string[] {
  return awards.filter(([, isEarned]) => isEarned(game)).map(([name]) => name);
}

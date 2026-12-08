import { newApp, type App } from "../../src/game/app.js";
import { settings } from "../../src/game/settings.js";
import { begin } from "../../src/game/sim.js";
import { newGame, type Game } from "../../src/game/state.js";

export function started(seed = 1): Game {
  const game = newGame(seed, settings);
  begin(game);
  return game;
}

export function app(): App {
  let seed = 100;
  return newApp(settings, () => (seed += 1), {
    traceable: false,
    muted: false,
    battery: false,
  });
}

export function names(game: Game): string[] {
  return game.squad.map(({ name }) => name);
}

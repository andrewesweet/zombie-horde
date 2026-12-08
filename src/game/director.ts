import { expectedPower, heat } from "../core/director.js";
import { balance } from "./balance.js";
import { roster } from "./catalog.js";
import { power } from "./squad.js";
import type { Game } from "./state.js";

const startPower = roster
  .slice(0, 3)
  .reduce(
    (total, { damage, shots_ps, pellets }) =>
      total + damage * shots_ps * pellets,
    0,
  );

export function expected(game: Game): number {
  return expectedPower(startPower, balance.expectedGrowth, game.run.section);
}

export function reheat(game: Game): void {
  game.heat = heat(power(game), expected(game), game.settings.threatAdapts_pct);
}

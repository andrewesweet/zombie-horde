import { heldWay, type App } from "./app.js";
import { addZombie } from "./spawn.js";
import { begin, isFighting, step } from "./sim.js";
import { heal } from "./squad.js";
import type { Game } from "./state.js";

const stepSeconds = 1 / 60;

interface Pace {
  due: number;
  last: number;
  owed: number;
  drawn: number;
  steps: number;
}

export function newPace(): Pace {
  return { due: 0, last: 0, owed: 0, drawn: -1, steps: 0 };
}

export function frameCap(app: App): number {
  return app.battery
    ? app.settings.batterySaver_fps
    : app.settings.frameCap_fps;
}

// At most the capped frames a second, on a screen of any refresh rate.
function isDue(pace: Pace, now: number, fps: number): boolean {
  if (now < pace.due - 1) return false;
  const interval = 1000 / fps;
  const next = pace.due + interval;
  pace.due = next < now ? now + interval : next;
  return true;
}

function isMoving(app: App): boolean {
  return isFighting(app.game) && !app.paused;
}

// Fixed steps, so play runs at the same speed at 30 frames a second.
function simulate(
  app: App,
  pace: Pace,
  seconds: number,
  beforeStep?: (tick: number) => void,
  afterStep?: (tick: number) => void,
): void {
  pace.owed += Math.min(0.1, seconds);
  while (pace.owed >= stepSeconds - 1e-6) {
    beforeStep?.(pace.steps);
    if (!isMoving(app)) {
      pace.owed = 0;
      break;
    }
    step(app.game, stepSeconds, heldWay(app));
    pace.steps += 1;
    afterStep?.(pace.steps);
    pace.owed -= stepSeconds;
  }
}

// Runs one display refresh; true when the screen must be drawn again.
export function shouldDraw(
  app: App,
  pace: Pace,
  now: number,
  beforeStep?: (tick: number) => void,
  afterStep?: (tick: number) => void,
): boolean {
  if (!isDue(pace, now, frameCap(app))) return false;
  const seconds = pace.last === 0 ? 0 : (now - pace.last) / 1000;
  pace.last = now;
  const wasMoving = isMoving(app);
  if (wasMoving) simulate(app, pace, seconds, beforeStep, afterStep);
  // A still title, pick, pause or end screen is drawn once.
  const isNeedsDraw = wasMoving || pace.drawn !== app.revision;
  if (wasMoving && !isMoving(app)) app.revision += 1;
  else pace.drawn = app.revision;
  return isNeedsDraw;
}

// For the speed check: keep the road full of zombies and the squad alive.
export function stress(game: Game, zombies: number): void {
  begin(game);
  // Gone before they can bite, so the run never ends.
  game.zombies = game.zombies.filter((zombie) => zombie.y < 460);
  while (game.zombies.length < zombies) {
    const x = 30 + 300 * game.stressRandom();
    addZombie(game, "walker", x, -20 + 440 * game.stressRandom());
  }
  heal(game);
}

import { newApp, type App } from "../src/game/app.js";
import type { Run } from "../src/core/run.js";
import { settings } from "../src/game/settings.js";
import { view } from "../src/game/view.js";

const phases: readonly Run["phase"][] = [
  "title",
  "section",
  "boss",
  "pick",
  "road",
  "over",
  "win",
];

function appOn(phase: Run["phase"], isPaused: boolean): App {
  const app = newApp(settings, () => 1, {
    traceable: true,
    muted: false,
    battery: false,
  });
  app.paused = isPaused;
  app.game.run = { ...app.game.run, phase, section: 1 };
  app.game.perks = ["hollow", "drum", "ap", "scatter"];
  app.game.forks = ["horde", "supply"];
  return app;
}

// Where each screen puts its buttons, which decides what a tap does. The view
// files also draw, and a change to the drawing alone must not count.
export function screenButtons(): string {
  return JSON.stringify([
    view(appOn("section", true)).buttons,
    ...phases.map((phase) => view(appOn(phase, false)).buttons),
  ]);
}

import { newApp } from "./app.js";
import { handle, type Input } from "./input.js";
import { newPace, shouldDraw } from "./loop.js";
import type { Settings } from "./settings.js";
import { view } from "./view.js";

export function newDriver(
  settings: Settings,
  newSeed: () => number,
  options: { traceable: boolean; muted: boolean; battery: boolean },
) {
  const app = newApp(settings, newSeed, options);
  const pace = newPace();
  let scene = view(app);
  return {
    app,
    scene: () => scene,
    send: (input: Input) => {
      handle(app, input, scene);
    },
    frame: (now: number) => {
      if (!shouldDraw(app, pace, now)) return false;
      scene = view(app);
      return true;
    },
  };
}

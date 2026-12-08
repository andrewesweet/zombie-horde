import { random } from "../../src/core/random.js";
import { newDriver } from "../../src/game/driver.js";
import { digest } from "../../src/game/record.js";
import type { App } from "../../src/game/app.js";
import { settings } from "../../src/game/settings.js";
import type { LogEntry } from "../../src/game/state.js";
import { monitor, watchStill } from "./invariants.js";
import { newPilot, type Pilot } from "./pilot.js";

interface Case {
  readonly seed: number;
  readonly pilot: Pilot;
  readonly fps: 30 | 60 | 144;
  readonly restart: "same" | "new" | "none";
}

function isEnded(app: App): boolean {
  return app.game.run.phase === "over" || app.game.run.phase === "win";
}

function isFinished(isRestarted: boolean, restart: Case["restart"]): boolean {
  return isRestarted || restart === "none";
}

function endFrame(driver: ReturnType<typeof newDriver>, now: number): void {
  watchStill(driver.app, () => {
    driver.send({ type: "resize" });
  });
  watchStill(driver.app, () => {
    driver.frame(now);
  });
}

function holdEnd(
  driver: ReturnType<typeof newDriver>,
  next: () => number,
  now: number,
  frame: number,
  fps: Case["fps"],
) {
  const frames = 2 + Math.floor(5 * next());
  for (let index = 0; index < frames; index += 1) {
    endFrame(driver, now);
    now += (frame + index) % 997 === 0 ? 125 : 1000 / fps;
  }
  return { frames, now };
}

function run(input: Case, isSavingEvents: boolean) {
  const next = random(input.seed);
  const check = monitor();
  const play = newPilot(input.pilot, next);
  let nextSeed = input.seed;
  const driver = newDriver(
    settings,
    () => {
      const seed = nextSeed;
      nextSeed = Math.floor(next() * 4_294_967_296);
      return seed;
    },
    { traceable: true, muted: true, battery: false },
    check,
    isSavingEvents,
  );
  const logs: LogEntry[][] = [];
  let isRestarted = false;
  let frame = 0;
  let now = 1000;
  while (frame < 300_000) {
    if (isEnded(driver.app)) {
      const held = holdEnd(driver, next, now, frame, input.fps);
      frame += held.frames;
      now = held.now;
      logs.push([...driver.app.game.log]);
      if (isFinished(isRestarted, input.restart)) break;
      isRestarted = true;
      watchStill(driver.app, () => {
        driver.send({
          type: "keydown",
          key: input.restart === "same" ? "r" : "n",
        });
      });
    }
    watchStill(driver.app, () => {
      play(driver, frame);
    });
    watchStill(driver.app, () => {
      driver.frame(now);
    });
    check(driver.app);
    now += frame % 997 === 0 ? 125 : 1000 / input.fps;
    frame += 1;
  }
  if (!isEnded(driver.app)) throw new Error("Game did not end");
  return { driver, logs, frames: frame };
}

export function runCase(input: Case) {
  const { driver, logs, frames } = run(input, true);
  return { replay: driver.record("dst"), logs, frames };
}

export function repeatCase(input: Case) {
  const { driver, logs, frames } = run(input, false);
  return { finalDigest: digest(driver.app), logs, frames };
}

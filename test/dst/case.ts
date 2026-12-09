import { random } from "../../src/core/random.js";
import {
  newDriver,
  type ScreenChange,
  type ScreenObservation,
} from "../../src/game/driver.js";
import { digest, type ReplayAction } from "../../src/game/record.js";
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

const options = { traceable: true, muted: true, battery: false };

function run(
  input: Case,
  isSavingEvents: boolean,
  actions: ReplayAction[] | undefined,
  screens: ScreenChange[],
  observations: ScreenObservation[],
) {
  const next = random(input.seed);
  const check = monitor();
  const play = newPilot(input.pilot, next);
  let nextSeed = input.seed;
  const seeds: number[] = [];
  const driver = newDriver(
    settings,
    () => {
      const seed = nextSeed;
      seeds.push(seed);
      nextSeed = Math.floor(next() * 4_294_967_296);
      return seed;
    },
    options,
    {
      afterStep: check,
      isSavingEvents,
      ...(actions && {
        captureAction: (action: ReplayAction) => {
          actions.push(action);
        },
      }),
      onScreen: (change) => {
        screens.push(change);
      },
      onObservation: (event) => {
        observations.push(event);
      },
    },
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
  return { driver, logs, frames: frame, seeds };
}

export function runCase(input: Case) {
  const { driver, logs, frames } = run(input, true, undefined, [], []);
  return { replay: driver.record("dst"), logs, frames };
}

export function captureCase(input: Case) {
  const actions: ReplayAction[] = [];
  const screens: ScreenChange[] = [];
  const observations: ScreenObservation[] = [];
  const { driver, logs, frames, seeds } = run(
    input,
    false,
    actions,
    screens,
    observations,
  );
  return {
    actions,
    screens,
    observations,
    seeds,
    settings,
    options,
    finalDigest: digest(driver.app),
    logs,
    frames,
  };
}

export function repeatCase(input: Case) {
  const { driver, logs, frames } = run(input, false, undefined, [], []);
  return { finalDigest: digest(driver.app), logs, frames };
}

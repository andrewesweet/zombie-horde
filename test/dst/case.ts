import { pick, random } from "../../src/core/random.js";
import { controlBot } from "../../src/game/bot.js";
import { newDriver } from "../../src/game/driver.js";
import type { App } from "../../src/game/app.js";
import { settings } from "../../src/game/settings.js";
import type { LogEntry } from "../../src/game/state.js";

type Pilot = "bot" | "idle" | "random" | "masher" | "pauser";

interface Case {
  readonly seed: number;
  readonly pilot: Pilot;
  readonly fps: 30 | 60 | 144;
  readonly restart: "same" | "new" | "none";
}

function checkSquad(app: App): void {
  const { game } = app;
  const names = game.squad.map((member) => member.name);
  if (names.length !== game.run.squad || new Set(names).size !== names.length)
    throw new Error("Squad names and count disagree");
  if (game.grenadeWait < 0) throw new Error("Grenade cooldown is negative");
}

function isEnded(app: App): boolean {
  return app.game.run.phase === "over" || app.game.run.phase === "win";
}

function interruptions(
  driver: ReturnType<typeof newDriver>,
  frame: number,
): void {
  if (frame % 1201 === 600) driver.send({ type: "hide" });
  if (frame % 1703 === 700) driver.send({ type: "resize" });
  if (driver.app.paused) driver.send({ type: "keydown", key: "Enter" });
}

function play(
  driver: ReturnType<typeof newDriver>,
  pilot: Pilot,
  frame: number,
  next: () => number,
): void {
  controlBot(driver, { steers: pilot === "bot" }, frame);
  if (pilot === "random" && frame % 53 === 0) {
    const key = pick(next, ["ArrowLeft", "ArrowRight", " "]);
    driver.send({ type: "keydown", key });
    driver.send({ type: "keyup", key });
  }
  if (pilot === "masher" && frame % 29 === 0)
    driver.send({ type: "keydown", key: "Enter" });
  if (pilot === "pauser" && frame % 311 === 0) driver.send({ type: "hide" });
}

function isFinished(isRestarted: boolean, restart: Case["restart"]): boolean {
  return isRestarted || restart === "none";
}

export function runCase(input: Case) {
  const next = random(input.seed);
  let nextSeed = input.seed;
  const driver = newDriver(
    settings,
    () => {
      const seed = nextSeed;
      nextSeed = Math.floor(next() * 4_294_967_296);
      return seed;
    },
    { traceable: true, muted: true, battery: false },
    checkSquad,
  );
  const logs: LogEntry[][] = [];
  let isRestarted = false;
  let frame = 0;
  let now = 1000;
  while (frame < 300_000) {
    if (isEnded(driver.app)) {
      logs.push([...driver.app.game.log]);
      if (isFinished(isRestarted, input.restart)) break;
      isRestarted = true;
      driver.send({
        type: "keydown",
        key: input.restart === "same" ? "r" : "n",
      });
    }
    interruptions(driver, frame);
    play(driver, input.pilot, frame, next);
    driver.frame(now);
    checkSquad(driver.app);
    now += frame % 997 === 0 ? 125 : 1000 / input.fps;
    frame += 1;
  }
  if (!isEnded(driver.app)) throw new Error("Game did not end");
  return { replay: driver.record("dst"), logs, frames: frame };
}

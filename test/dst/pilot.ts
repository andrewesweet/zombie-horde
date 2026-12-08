import { pick } from "../../src/core/random.js";
import { controlBot } from "../../src/game/bot.js";
import type { newDriver } from "../../src/game/driver.js";

export type Pilot = "bot" | "idle" | "random" | "masher" | "pauser";
type Driver = ReturnType<typeof newDriver>;

function isFighting(driver: Driver): boolean {
  const phase = driver.app.game.run.phase;
  return phase === "section" || phase === "boss";
}

function menu(driver: Driver, frame: number): void {
  const phase = driver.app.game.run.phase;
  if (phase === "title") driver.send({ type: "keydown", key: "Enter" });
  if (phase !== "pick" && phase !== "road") return;
  if (frame % 3 === 0) driver.send({ type: "keydown", key: "ArrowRight" });
  if (frame % 7 === 0) driver.send({ type: "keydown", key: "Enter" });
}

function randomInput(driver: Driver, frame: number, next: () => number): void {
  if (!isFighting(driver)) return;
  if (frame % 53 === 0) {
    const key = pick(next, ["ArrowLeft", "ArrowRight"]);
    driver.send({ type: "keydown", key });
  }
  if (frame % 53 === 12) {
    driver.send({ type: "keyup", key: "ArrowLeft" });
    driver.send({ type: "keyup", key: "ArrowRight" });
  }
  if (frame % 113 !== 0) return;
  driver.send({ type: "down", x: 40 + 280 * next(), y: 300 });
  driver.send({ type: "up" });
}

function isHideFrame(pilot: Pilot, frame: number): boolean {
  return frame % 1201 === 600 || (pilot === "pauser" && frame % 311 === 0);
}

function active(
  driver: Driver,
  pilot: Pilot,
  frame: number,
  next: () => number,
): void {
  if (pilot === "random" || pilot === "masher") menu(driver, frame);
  else controlBot(driver, { steers: pilot === "bot" }, frame);
  if (pilot === "random") randomInput(driver, frame, next);
}

function pauseCounter(next: () => number) {
  let remaining = 0;
  return (driver: Driver) => {
    if (remaining === 0) remaining = 2 + Math.floor(5 * next());
    remaining -= 1;
    if (remaining === 0) driver.send({ type: "keydown", key: "Enter" });
  };
}

export function newPilot(pilot: Pilot, next: () => number) {
  const pause = pauseCounter(next);
  return (driver: Driver, frame: number) => {
    if (frame % 1703 === 700) driver.send({ type: "resize" });
    if (driver.app.paused) {
      pause(driver);
      return;
    }
    if (isHideFrame(pilot, frame) && isFighting(driver)) {
      driver.send({ type: "keydown", key: "ArrowLeft" });
      driver.send({ type: "hide" });
      return;
    }
    active(driver, pilot, frame, next);
  };
}

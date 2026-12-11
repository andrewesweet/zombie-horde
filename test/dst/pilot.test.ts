import { expect, it } from "vitest";
import { random } from "../../src/core/random.js";
import { newDriver } from "../../src/game/driver.js";
import { settings } from "../../src/game/settings.js";
import { newPilot } from "./pilot.js";

function game() {
  return newDriver(settings, () => 1, {
    traceable: true,
    muted: true,
    battery: false,
  });
}

// Intent: the simulation plan varies steering, pauses and interruptions.
it("holds random steering and keeps a hide paused across frames", () => {
  const driver = game();
  const play = newPilot("random", random(1));
  driver.send({ type: "keydown", key: "Enter" });
  driver.frame(1000);
  play(driver, 0);
  expect(driver.app.held.left || driver.app.held.right).toBe(true);
  driver.frame(1020);
  play(driver, 1);
  expect(driver.app.game.target).toBeGreaterThan(driver.app.game.x);
  play(driver, 12);
  expect(driver.app.held).toEqual({ left: false, right: false });
  play(driver, 599);
  expect(driver.app.held.left).toBe(true);
  expect(driver.app.drag).toBeDefined();
  driver.frame(1040);
  play(driver, 600);
  expect(driver.app.paused).toBe(true);
  expect(driver.app.held).toEqual({ left: false, right: false });
  expect(driver.app.drag).toBeUndefined();
  const stopped = driver.ticks();
  for (let frame = 601; frame <= 602; frame += 1) {
    driver.frame(1040 + (frame - 600) * 20);
    expect(driver.ticks()).toBe(stopped);
    play(driver, frame);
  }
  const events = driver.record("test").events;
  expect(
    events.some(
      (event) => event.kind === "input" && event.input.type === "down",
    ),
  ).toBe(true);
  const hidden = events.findIndex(
    (event) => event.kind === "input" && event.input.type === "hide",
  );
  expect(hidden).toBeGreaterThan(-1);
  const pausedInputs = events
    .slice(hidden + 1)
    .filter((event) => event.kind === "input");
  expect(pausedInputs.some((event) => event.input.type === "resize")).toBe(
    true,
  );
  expect(pausedInputs.some((event) => event.input.type === "move")).toBe(true);
  expect(pausedInputs.every((event) => event.tick === stopped)).toBe(true);
});

// Intent: the simulation plan includes a pilot that exercises menus.
it("uses menu controls before selecting a perk", () => {
  const driver = game();
  driver.send({ type: "keydown", key: "Enter" });
  driver.app.game.run = { ...driver.app.game.run, phase: "pick" };
  driver.app.game.perks = ["scatter", "fire", "gren"];
  driver.frame(1000);
  const play = newPilot("masher", random(2));
  play(driver, 3);
  expect(driver.app.selected).toBe(1);
  play(driver, 7);
  expect(driver.app.game.run.phase).toBe("road");
});

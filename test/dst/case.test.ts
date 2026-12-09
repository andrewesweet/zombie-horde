import { expect, it } from "vitest";
import { apply, playReplay, replayDriver } from "../../src/game/replay.js";
import { repeatCase, runCase } from "./case.js";

// Intent: the approved simulation plan runs the whole game and replays it.
it("replays an input-driven seeded idle game", () => {
  const input = { seed: 1, pilot: "idle", fps: 30, restart: "none" } as const;
  const run = runCase(input);
  const repeat = repeatCase(input);
  expect(repeat.finalDigest).toBe(run.replay.events.at(-1)?.digest);
  expect(repeat.logs).toEqual(run.logs);
  expect(repeat.frames).toBe(run.frames);
  expect(run.logs).toHaveLength(1);
  expect(run.logs[0]?.at(-1)?.phase).toBe("over");
  expect(run.replay.seeds).toEqual([1]);
  const endEvents = run.replay.events.slice(-6);
  expect(endEvents.map((event) => event.kind)).toEqual([
    "input",
    "frame",
    "input",
    "frame",
    "input",
    "input",
  ]);
  expect(new Set(endEvents.map((event) => event.tick)).size).toBe(1);
  const { driver } = replayDriver(run.replay, { isSavingEvents: false });
  for (const event of run.replay.events) apply(driver, event);
  expect(driver.app.copyRequested).toBe(true);
  expect(driver.app.saveRequested).toBe(true);
  expect(() => {
    playReplay(run.replay);
  }).not.toThrow();
}, 30_000);

// Intent: the review requires watching the end screen before restarting as well as before finishing.
it("holds the end screen before restarting the same road", () => {
  const run = runCase({ seed: 1, pilot: "idle", fps: 30, restart: "same" });
  expect(run.logs).toHaveLength(2);
  const restart = run.replay.events.findIndex(
    (event) =>
      event.kind === "input" &&
      event.input.type === "keydown" &&
      event.input.key === "r",
  );
  expect(restart).toBeGreaterThan(3);
  const before = run.replay.events.slice(restart - 6, restart);
  expect(before.map((event) => event.kind)).toEqual([
    "input",
    "frame",
    "input",
    "frame",
    "input",
    "input",
  ]);
  expect(new Set(before.map((event) => event.tick)).size).toBe(1);
}, 30_000);

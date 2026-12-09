import { expect, it } from "vitest";
import { newDriver } from "../../src/game/driver.js";
import { digest } from "../../src/game/record.js";
import { settings } from "../../src/game/settings.js";

// Intent: the simulation-testing plan checks invariants after every game step.
it("observes every simulated tick, including multiple ticks in one frame", () => {
  const ticks: number[] = [];
  const game = newDriver(
    settings,
    () => 123,
    { traceable: false, muted: false, battery: false },
    {
      afterStep: (_app, tick) => {
        ticks.push(tick);
      },
    },
  );
  game.send({ type: "keydown", key: "Enter" });
  game.frame(100);
  game.frame(200);
  expect(ticks).toEqual([1, 2, 3, 4, 5, 6]);
  game.send({ type: "hide" });
  game.frame(300);
  expect(ticks).toHaveLength(6);
});

// Intent: the simulation plan repeats cases without changing the app state.
it("can run without saving events while preserving the traceable app", () => {
  const options = { traceable: true, muted: false, battery: false };
  const recorded = newDriver(settings, () => 123, options);
  const unrecorded = newDriver(settings, () => 123, options, {
    isSavingEvents: false,
  });
  for (const driver of [recorded, unrecorded]) {
    driver.send({ type: "keydown", key: "Enter" });
    driver.frame(100);
    driver.frame(200);
  }
  expect(digest(unrecorded.app)).toBe(digest(recorded.app));
  expect(recorded.record("test").events).toHaveLength(3);
  expect(() => {
    unrecorded.record("test");
  }).toThrow("Event recording is disabled");
});

// Intent: the deterministic-runs plan drives input, frames and views together.
it("starts, advances, pauses on hide and resumes through the shared driver", () => {
  const game = newDriver(settings, () => 123, {
    traceable: true,
    muted: false,
    battery: false,
  });
  expect(
    game.scene().buttons.some((button) => button.command.type === "start"),
  ).toBe(true);
  game.send({ type: "keydown", key: "Enter" });
  expect(game.app.game.run.phase).toBe("section");
  game.frame(100);
  game.frame(200);
  expect(game.app.game.time).toBeGreaterThan(0);
  game.send({ type: "hide" });
  game.frame(300);
  expect(game.app.paused).toBe(true);
  expect(
    game.scene().buttons.some((button) => button.command.type === "resume"),
  ).toBe(true);
  const pausedTime = game.app.game.time;
  game.frame(400);
  expect(game.app.game.time).toBe(pausedTime);
  game.send({ type: "keydown", key: "Enter" });
  game.frame(500);
  expect(game.app.game.time).toBeGreaterThan(pausedTime);
});

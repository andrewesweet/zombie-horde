import { expect, it } from "vitest";
import { newDriver } from "../../src/game/driver.js";
import { settings } from "../../src/game/settings.js";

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

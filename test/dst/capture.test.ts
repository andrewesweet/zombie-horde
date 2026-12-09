import { expect, it } from "vitest";
import { newDriver } from "../../src/game/driver.js";
import type { ReplayAction } from "../../src/game/record.js";
import { settings } from "../../src/game/settings.js";

// Intent: deterministic simulation replays the outside actions that drove a game.
it("captures inputs, scheduled inputs, frames and stress without recording digests", () => {
  const actions: ReplayAction[] = [];
  const driver = newDriver(
    settings,
    () => 123,
    { traceable: true, muted: false, battery: false },
    {
      isSavingEvents: false,
      captureAction: (action) => {
        actions.push(action);
      },
    },
  );
  driver.send({ type: "keydown", key: "Enter" });
  driver.schedule(1, { type: "keydown", key: "ArrowLeft" });
  driver.frame(100);
  driver.frame(200);
  driver.stress(2);
  expect(actions).toEqual([
    { kind: "input", input: { type: "keydown", key: "Enter" } },
    { kind: "scheduled", at: 1, input: { type: "keydown", key: "ArrowLeft" } },
    { kind: "frame", now: 100 },
    { kind: "frame", now: 200 },
    { kind: "stress", count: 2 },
  ]);
});

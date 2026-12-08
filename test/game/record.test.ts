import { expect, it } from "vitest";
import { newDriver } from "../../src/game/driver.js";
import { playReplay, rerecord } from "../../src/game/replay.js";
import { settings } from "../../src/game/settings.js";

// Intent: the deterministic-runs plan records each outside input and detects divergence.
it("replays frames and inputs and stops at the first changed digest", () => {
  const driver = newDriver(settings, () => 123, {
    traceable: true,
    muted: false,
    battery: false,
  });
  driver.send({ type: "keydown", key: "Enter" });
  driver.frame(100);
  driver.frame(200);
  driver.cues().clear();
  driver.stress(2);
  driver.send({ type: "hide" });
  driver.frame(300);
  driver.send({ type: "keydown", key: "Enter" });
  driver.frame(400);
  const saved = structuredClone(driver.record("test-build"));
  expect(saved.seeds).toEqual([123]);
  expect(saved.events).toHaveLength(8);
  expect(() => {
    playReplay(saved);
  }).not.toThrow();
  const events = saved.events.map((event, index) =>
    index === 2 ? { ...event, digest: "wrong" } : event,
  );
  expect(() => {
    playReplay({ ...saved, events });
  }).toThrow("Replay differs at step 3");
  expect(rerecord({ ...saved, events })).toEqual(saved);
});

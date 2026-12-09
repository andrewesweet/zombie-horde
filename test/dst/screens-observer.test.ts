import { expect, it } from "vitest";
import { newDriver } from "../../src/game/driver.js";
import { settings } from "../../src/game/settings.js";
import { captureCase } from "./case.js";

// Intent: stopped-screen transitions retain the tick at which play stopped.
it("observes immediate and scheduled screen changes at their actual ticks", () => {
  const changes: unknown[] = [];
  const driver = newDriver(
    settings,
    () => 123,
    { traceable: true, muted: true, battery: false },
    {
      isSavingEvents: false,
      onObservation: (change) => {
        if (change.kind === "screen") changes.push(change);
      },
    },
  );
  driver.send({ type: "keydown", key: "Enter" });
  driver.schedule(1, { type: "hide" });
  driver.frame(100);
  driver.frame(200);
  driver.send({ type: "keydown", key: "Escape" });
  expect(changes).toMatchObject([
    { kind: "screen", from: "title", to: "play", tick: 0, cause: "input" },
    { kind: "screen", from: "play", to: "pause", tick: 1, cause: "scheduled" },
    { kind: "screen", from: "pause", to: "play", tick: 1, cause: "input" },
  ]);
});

it("records steering changes and a restart request before the seed changes", () => {
  const result = captureCase({
    seed: 1,
    pilot: "pauser",
    fps: 60,
    restart: "new",
  });
  const events = result.observations;
  expect(events.some((event) => event.kind === "held" && event.held)).toBe(
    true,
  );
  expect(events.some((event) => event.kind === "held" && !event.held)).toBe(
    true,
  );
  const at = events.findIndex((event) => event.kind === "restart");
  expect(events[at]).toMatchObject({ kind: "restart", same: false, seed: 1 });
  expect(events[at + 1]).toMatchObject({
    kind: "screen",
    from: "end",
    to: "play",
    seed: result.seeds[1],
  });
  expect(result.seeds[1]).not.toBe(1);
});

it("observes a fight ending on the tick that ends play", () => {
  const result = captureCase({
    seed: 1,
    pilot: "idle",
    fps: 60,
    restart: "none",
  });
  const end = result.observations.find(
    (change) =>
      change.kind === "screen" && change.from === "play" && change.to === "end",
  );
  expect(end).toMatchObject({ cause: "tick" });
  expect(end?.tick).toBeGreaterThan(0);
});

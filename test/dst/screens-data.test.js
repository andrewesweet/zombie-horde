import { expect, it } from "vitest";
import { eventData } from "../../scripts/screens-check.mjs";
import { captureCase } from "./case.js";

// Intent: only valid observed transitions reach the Screens model.
it("serializes actual transitions and rejects invalid fields", () => {
  const { observations: screens } = captureCase({
    seed: 1,
    pilot: "pauser",
    fps: 60,
    restart: "new",
  });
  const event = screens[0];
  expect(event).toEqual({
    kind: "screen",
    from: "title",
    fromHeld: false,
    to: "play",
    tick: 0,
    cause: "keydown",
    held: false,
    seed: 1,
  });
  expect(eventData(event)).toBe(
    '[kind |-> "screen", tick |-> 0, seed |-> "1", cause |-> "keydown", held |-> FALSE, from |-> "title", fromHeld |-> FALSE, to |-> "play"]',
  );
  for (const invalid of [
    { ...event, from: "invalid" },
    { ...event, to: "invalid" },
    { ...event, cause: "invalid" },
    { ...event, tick: -1 },
    { ...event, tick: 0.5 },
    { ...event, seed: -1 },
    { ...event, seed: 1.5 },
    { ...event, held: "yes" },
    { ...event, fromHeld: "yes" },
    { ...event, kind: "unknown" },
    { kind: "held", held: "yes", cause: "up", tick: 0, seed: 1 },
    { kind: "held", held: false, tick: 0, seed: 1 },
    { kind: "restart", same: "yes", tick: 0, seed: 1 },
  ])
    expect(() => eventData(invalid)).toThrow(
      `Invalid screen transition: ${JSON.stringify(invalid)}`,
    );
  const held = screens.find((step) => step.kind === "held" && step.held);
  const restart = screens.find((step) => step.kind === "restart");
  expect(eventData(held)).toContain('kind |-> "held"');
  expect(eventData(restart)).toContain("same |-> FALSE");
});

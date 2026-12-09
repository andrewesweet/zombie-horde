import { expect, it } from "vitest";
import { eventData } from "../../scripts/screens-check.mjs";
import { captureCase } from "./case.js";

// Intent: only valid observed transitions reach the Screens model.
it("serializes actual transitions and rejects invalid fields", () => {
  const { screens } = captureCase({
    seed: 1,
    pilot: "idle",
    fps: 60,
    restart: "none",
  });
  const event = screens[0];
  expect(event).toEqual({ from: "title", to: "play", tick: 0, cause: "input" });
  expect(eventData(event)).toBe(
    '[from |-> "title", to |-> "play", tick |-> 0, cause |-> "input"]',
  );
  for (const invalid of [
    { ...event, from: "invalid" },
    { ...event, to: "invalid" },
    { ...event, cause: "invalid" },
    { ...event, tick: -1 },
    { ...event, tick: 0.5 },
  ])
    expect(() => eventData(invalid)).toThrow(
      `Invalid screen transition: ${JSON.stringify(invalid)}`,
    );
});

import { mkdtempSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterAll, expect, it, vi } from "vitest";
import {
  journeys,
  selected,
} from "../.claude/skills/verify-zombie-horde/scripts/journeys.mjs";
import { newSession } from "../.claude/skills/verify-zombie-horde/scripts/session.mjs";

const folder = mkdtempSync(path.join(os.tmpdir(), "verify-journeys-"));

afterAll(() => {
  rmSync(folder, { recursive: true, force: true });
});

function open(query, saved) {
  return newSession({ folder, query, build: "this-build", saved });
}

// Intent: the verification skill drives the game as it is now. The journeys
// that need the bot to win a section are left out, so that a balance change
// does not fail here.
it.each(["start", "steering", "grenade", "pause", "switches", "seed-links"])(
  "still drives %s without a page",
  async (name) => {
    vi.spyOn(console, "log").mockReturnValue();
    await journeys[name]({ open, build: "this-build" });
  },
  60_000,
);

it("stops a journey whose claim is not true", () => {
  const session = open("?seed=8");
  expect(() => session.sees("Run complete")).toThrow("Run complete");
});

it("accepts only the names of journeys", () => {
  const known = { start: 1, pause: 1 };
  expect(selected(["pause"], known)).toEqual(["pause"]);
  expect(selected(["all"], known)).toEqual(["start", "pause"]);
  expect(() => selected([], known)).toThrow("all | start | pause");
  expect(() => selected(["toString"], known)).toThrow("Usage");
});

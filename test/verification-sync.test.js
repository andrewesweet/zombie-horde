import {
  appendFileSync,
  cpSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, expect, it } from "vitest";
import { screenButtons } from "../scripts/screen-buttons.js";
import { check, confirm } from "../scripts/verification-sync.mjs";

// Intent: docs/handoff/verification-skills-spec.md, "fails when the covered
// files no longer match the digest that the skills record" and "Drawing and
// sound changes are not major changes".
const page = "verify-zombie-horde";
const models = "verify-zombie-horde-models";
const commit = "a".repeat(40);
const root = mkdtempSync(path.join(os.tmpdir(), "verification-sync-"));

beforeEach(() => {
  for (const folder of ["model", "src", "test/dst"])
    cpSync(folder, path.join(root, folder), { recursive: true });
  for (const skill of [page, models]) {
    mkdirSync(path.join(root, ".claude/skills", skill), { recursive: true });
    confirm(skill, commit, "buttons", root);
  }
});

afterEach(() => {
  rmSync(root, { recursive: true, force: true });
});

function edit(file) {
  appendFileSync(path.join(root, file), "\n");
}

it("passes while nothing covered has changed", () => {
  expect(() => check("buttons", root)).not.toThrow();
});

it.each([
  ["src/core/run.ts", [page, models]],
  ["src/game/input.ts", [page, models]],
  ["src/browser/start.ts", [page]],
  ["model/CoreLoop.tla", [models]],
  ["model/Screens.cfg", [models]],
  ["test/dst/pilot.ts", [models]],
])("names %s and the upkeep to run when it changes", (file, stale) => {
  edit(file);
  let message = "";
  try {
    check("buttons", root);
  } catch (error) {
    message = error.message;
  }
  expect(message).toContain(file);
  expect(
    [page, models].filter((skill) => message.includes(`${skill} was`)),
  ).toEqual(stale);
  expect(message.includes("/maintain-verification-skill")).toBe(
    stale.includes(page),
  );
  expect(message.includes("/maintain-formal-verification-skill")).toBe(
    stale.includes(models),
  );
});

it("fails when a covered file is added or removed", () => {
  const added = path.join(root, "src/core/added.ts");
  writeFileSync(added, "");
  expect(() => check("buttons", root)).toThrow("src/core/added.ts");
  rmSync(added);
  rmSync(path.join(root, "src/core/perks.ts"));
  expect(() => check("buttons", root)).toThrow("src/core/perks.ts");
});

it("ignores drawing, sound, balance numbers, colours and notes", () => {
  for (const file of [
    "src/drawing/renderer.ts",
    "src/sound/synth.ts",
    "src/game/sounds.ts",
    "src/game/view.ts",
    "src/game/view-road.ts",
    "src/game/view-screens.ts",
    "src/game/balance.ts",
    "model/README.md",
  ])
    edit(file);
  const catalog = path.join(root, "src/game/catalog.ts");
  const text = readFileSync(catalog, "utf8");
  expect(text).toContain("#4f8ef7");
  writeFileSync(catalog, text.replace("#4f8ef7", "#000000"));
  expect(() => check("buttons", root)).not.toThrow();
});

it("needs a whole commit hash to confirm a skill", () => {
  expect(() => {
    confirm(page, "main", "buttons", root);
  }).toThrow("full hash");
});

it("fails when a button moves, because that changes what a tap does", () => {
  expect(() => check("moved", root)).toThrow("buttons on each screen");
});

// The positions are the ones the specification lists.
it.each([
  ["grenade", { x: 328, y: 611 }],
  ["pause", { x: 336, y: 18 }],
  ["resume", { x: 180, y: 200 }],
  ["mute", { x: 95, y: 540 }],
  ["copy", { x: 180, y: 550 }],
  ["save", { x: 180, y: 490 }],
])("covers the %s button", (type, position) => {
  const buttons = JSON.parse(screenButtons()).flat();
  expect(buttons).toContainEqual(
    expect.objectContaining({
      ...position,
      command: expect.objectContaining({ type }),
    }),
  );
});

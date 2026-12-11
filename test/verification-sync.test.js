import { execFileSync } from "node:child_process";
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
import { afterAll, afterEach, beforeAll, beforeEach, expect, it } from "vitest";
import { screenButtons } from "../scripts/screen-buttons.js";
import { check, confirm } from "../scripts/verification-sync.mjs";

// Intent: docs/handoff/verification-skills-spec.md, "fails when the covered
// files no longer match the digest that the skills record" and "Drawing and
// sound changes are not major changes".
const page = "verify-zombie-horde";
const models = "verify-zombie-horde-models";
const folder = mkdtempSync(path.join(os.tmpdir(), "verification-sync-"));
const confirmed = path.join(folder, "confirmed");
const root = path.join(folder, "root");
const breaking = path.join(folder, "break.patch");
const harmless = path.join(folder, "harmless.patch");
const confirmedAt = { commit: "" };

function gitIn(cwd, ...options) {
  const author = ["-c", "user.name=Test", "-c", "user.email=test@example.com"];
  return execFileSync("/usr/bin/git", [...author, ...options], {
    cwd,
    encoding: "utf8",
  });
}

function savePatch(file, line) {
  appendFileSync(path.join(confirmed, "src/core/run.ts"), `${line}\n`);
  writeFileSync(file, gitIn(confirmed, "diff"));
  gitIn(confirmed, "checkout", "-q", ".");
}

// Stands in for the checks of both skills, and fails while the rules are broken.
const evidence = {
  [page]: {
    patch: breaking,
    command: ["node", "drive.mjs", "--headless", "start"],
  },
  [models]: { patch: breaking, command: ["npm", "run", "model"] },
};

beforeAll(() => {
  for (const name of ["model", "src", "test/dst"])
    cpSync(name, path.join(confirmed, name), { recursive: true });
  for (const skill of [page, models])
    mkdirSync(path.join(confirmed, ".claude/skills", skill), {
      recursive: true,
    });
  writeFileSync(
    path.join(confirmed, "package.json"),
    JSON.stringify({ scripts: { model: "node drive.mjs" } }),
  );
  writeFileSync(
    path.join(confirmed, "drive.mjs"),
    `import { readFileSync } from "node:fs";
process.exitCode = readFileSync("src/core/run.ts", "utf8").includes("BROKEN") ? 1 : 0;
`,
  );
  gitIn(confirmed, "init", "-q");
  gitIn(confirmed, "add", "-A");
  gitIn(confirmed, "commit", "-q", "-m", "test");
  confirmedAt.commit = gitIn(confirmed, "rev-parse", "HEAD").trim();
  savePatch(breaking, "// BROKEN");
  savePatch(harmless, "// fine");
  for (const skill of [page, models])
    confirm(skill, confirmedAt.commit, evidence[skill], "buttons", confirmed);
}, 60_000);

beforeEach(() => {
  cpSync(confirmed, root, { recursive: true });
});

afterEach(() => {
  rmSync(root, { recursive: true, force: true });
});

afterAll(() => {
  rmSync(folder, { recursive: true, force: true });
});

// What a reviewer does after a change: commit it, then check that commit.
function confirmNow(skill) {
  gitIn(root, "commit", "--allow-empty", "-qam", "change");
  const head = gitIn(root, "rev-parse", "HEAD").trim();
  confirm(skill, head, evidence[skill], "buttons", root);
}

function edit(file) {
  appendFileSync(path.join(root, file), "\n");
}

it("passes while nothing covered has changed", () => {
  expect(() => check("buttons", root)).not.toThrow();
});

it.each([
  ["src/core/run.ts", [page, models]],
  ["src/game/input.ts", [page, models]],
  ["src/browser/start.ts", [page, models]],
  ["model/CoreLoop.tla", [page, models]],
  ["model/Screens.cfg", [page, models]],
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

// Intent: the specification, "a major change runs ... both".
it("still fails when only one of the two skills was brought up to date", () => {
  edit("src/browser/start.ts");
  confirmNow(page);
  expect(() => check("buttons", root)).toThrow(`${models} was`);
  confirmNow(models);
  expect(() => check("buttons", root)).not.toThrow();
});

it("fails when a covered file is added or removed", () => {
  const added = path.join(root, "src/core/added.ts");
  writeFileSync(added, "");
  expect(() => check("buttons", root)).toThrow("src/core/added.ts");
  rmSync(added);
  rmSync(path.join(root, "src/core/perks.ts"));
  expect(() => check("buttons", root)).toThrow("src/core/perks.ts");
});

it("ignores drawing, sound, balance numbers, colours and cues", () => {
  for (const file of [
    "src/drawing/renderer.ts",
    "src/sound/synth.ts",
    "src/game/sounds.ts",
    "src/game/view.ts",
    "src/game/view-road.ts",
    "src/game/view-screens.ts",
    "src/game/balance.ts",
    "src/game/notes.ts",
    "model/README.md",
  ])
    edit(file);
  const catalog = path.join(root, "src/game/catalog.ts");
  const text = readFileSync(catalog, "utf8");
  expect(text).toContain("#4f8ef7");
  writeFileSync(catalog, text.replace("#4f8ef7", "#000000"));
  for (const [file, cue] of [
    ["combat", '  game.cues.add("blast");\n'],
    ["squad", 'game.cues.add("hurt");'],
  ]) {
    const rules = path.join(root, `src/game/${file}.ts`);
    const before = readFileSync(rules, "utf8");
    expect(before).toContain(cue);
    writeFileSync(
      rules,
      before.split(cue).join(cue.replace(/blast|hurt/, "end")),
    );
  }
  expect(() => check("buttons", root)).not.toThrow();
});

it("ignores a new sound cue, unless it takes the place of a rule", () => {
  const bot = path.join(root, "src/game/bot.ts");
  const rules = readFileSync(bot, "utf8");
  const cue = '  game.cues.add("hurt");\n';
  writeFileSync(
    bot,
    rules.replace(/(?<=;\n)(?= {2}const )/, () => cue),
  );
  expect(readFileSync(bot, "utf8")).toContain(cue);
  expect(() => check("buttons", root)).not.toThrow();
  writeFileSync(
    bot,
    rules.replace(/(?<=\)\n)(?= +return)/, () => cue),
  );
  expect(readFileSync(bot, "utf8")).toContain(cue);
  expect(() => check("buttons", root)).toThrow("src/game/bot.ts");
});

it("needs a whole commit hash to confirm a skill", () => {
  expect(() => {
    confirm(page, "main", evidence[page], "buttons", root);
  }).toThrow("full hash");
});

// Intent: a fix made after a review once brought in a fault that nobody read.
it("needs a new check and review when a covered file changed after the commit", () => {
  edit("src/game/input.ts");
  expect(() => {
    confirm(page, confirmedAt.commit, evidence[page], "buttons", root);
  }).toThrow("src/game/input.ts");
  gitIn(root, "checkout", "-q", ".");
  writeFileSync(path.join(root, "src/game/added.ts"), "");
  expect(() => {
    confirm(page, confirmedAt.commit, evidence[page], "buttons", root);
  }).toThrow("src/game/added.ts");
  rmSync(path.join(root, "src/game/added.ts"));
  // The digest holds the buttons that this file draws.
  edit("src/game/view-screens.ts");
  expect(() => {
    confirm(page, confirmedAt.commit, evidence[page], "buttons", root);
  }).toThrow("src/game/view-screens.ts");
});

// Intent: a digest was once refreshed on the claim that a model needed no change.
it("needs a break that the skill's own check catches", () => {
  const { command } = evidence[page];
  expect(() => {
    confirm(
      page,
      confirmedAt.commit,
      { patch: harmless, command },
      "buttons",
      root,
    );
  }).toThrow("did not catch the break");
  expect(() => {
    const other = { patch: breaking, command: ["npm", "test"] };
    confirm(models, confirmedAt.commit, other, "buttons", root);
  }).toThrow("a check that verify-zombie-horde-models describes");
  expect(() => {
    const onPage = { patch: harmless, command: ["node", "drive.mjs", "start"] };
    confirm(page, confirmedAt.commit, onPage, "buttons", root);
  }).toThrow("a check that verify-zombie-horde describes");
  expect(readFileSync(path.join(root, "src/core/run.ts"), "utf8")).toBe(
    readFileSync("src/core/run.ts", "utf8"),
  );
});

it("does not count a break of a test, or a check that already fails", () => {
  const patch = path.join(folder, "other.patch");
  appendFileSync(path.join(root, "drive.mjs"), "process.exitCode = 1;\n");
  writeFileSync(patch, gitIn(root, "diff"));
  const { command } = evidence[page];
  expect(() => {
    confirm(page, confirmedAt.commit, { patch, command }, "buttons", root);
  }).toThrow("only src and model: drive.mjs");
  expect(() => {
    confirm(page, confirmedAt.commit, evidence[page], "buttons", root);
  }).toThrow("must pass before the break");
});

it("fails when a record names no break", () => {
  const file = path.join(root, `.claude/skills/${page}/sync.json`);
  const record = JSON.parse(readFileSync(file, "utf8"));
  expect(record.break.caughtBy).toBe("node drive.mjs --headless start");
  expect(record.break.patch).toContain("+// BROKEN");
  delete record.break;
  writeFileSync(file, JSON.stringify(record));
  expect(() => check("buttons", root)).toThrow("names no break");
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

it("offers the run log only on a traced end screen", () => {
  const screens = JSON.parse(screenButtons());
  const saves = screens.filter((buttons) =>
    buttons.some(({ command }) => command.type === "save"),
  );
  // Lost and won, with ?trace only.
  expect(saves).toHaveLength(2);
});

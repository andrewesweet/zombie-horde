// Finds covered files that changed after someone last confirmed that the
// verification skills describe them.
import { createHash } from "node:crypto";
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { changedSince, proveBreak } from "./prove-break.mjs";

const upkeep = {
  "verify-zombie-horde": "/maintain-verification-skill",
  "verify-zombie-horde-models":
    "/statechart for each model you changed, then /maintain-formal-verification-skill",
};
// A major change needs the upkeep of both skills, so both cover all of it.
const major = ["model", "src/browser", "src/core", "src/game"];
const covered = {
  "verify-zombie-horde": major,
  "verify-zombie-horde-models": [...major, "test/dst"],
};
// Drawing, sound and the numbers in balance.ts are not major changes.
const exempt = new Set([
  "model/README.md",
  "src/game/balance.ts",
  "src/game/notes.ts",
  "src/game/scene.ts",
  "src/game/sounds.ts",
  "src/game/view-road.ts",
  "src/game/view-screens.ts",
  "src/game/view.ts",
]);
// The checks of each skill. A unit test that catches a break says nothing about
// whether the skill still describes the code. A drive on the page would fail on any
// change, because the page is not built again.
const ownChecks = {
  "verify-zombie-horde": /drive\.mjs --headless /,
  "verify-zombie-horde-models":
    /^npm run (?:model|dst)\b|^npx vitest run test\/(?:core|dst)\b/,
};
const buttonsKey = "buttons on each screen";

const skills = Object.keys(covered);

function hash(text) {
  return createHash("sha256").update(text).digest("hex");
}

function filesUnder(root, folder) {
  return readdirSync(path.join(root, folder), {
    recursive: true,
    withFileTypes: true,
  })
    .filter((entry) => entry.isFile())
    .map((entry) =>
      path
        .relative(root, path.join(entry.parentPath, entry.name))
        .replaceAll(path.sep, "/"),
    );
}

// Colours and sound cues do not count, even in a file that also holds rules. A
// cue under an if without braces stays, because removing it changes the rules.
function contents(root, file) {
  return readFileSync(path.join(root, file), "utf8")
    .replaceAll(/"#[\da-f]{6}"/g, '"#"')
    .replaceAll(/(?<=[;{}]\n) *game\.cues\.add\("[a-z]+"\);\n/g, "")
    .replaceAll(/game\.cues\.add\("[a-z]+"\)/g, "game.cues.add()");
}

function fingerprint(skill, buttons, root = ".") {
  const files = covered[skill]
    .flatMap((folder) => filesUnder(root, folder))
    .filter((file) => !exempt.has(file))
    .toSorted((left, right) => left.localeCompare(right, "en"));
  return Object.fromEntries([
    ...files.map((file) => [file, hash(contents(root, file))]),
    [buttonsKey, hash(buttons)],
  ]);
}

function changes(recorded, current) {
  return [...new Set([...Object.keys(recorded), ...Object.keys(current)])]
    .filter((name) => recorded[name] !== current[name])
    .toSorted((left, right) => left.localeCompare(right, "en"));
}

function recordFile(skill) {
  return `.claude/skills/${skill}/sync.json`;
}

export function check(buttons, root = ".") {
  const problems = skills.flatMap((skill) => {
    const file = path.join(root, recordFile(skill));
    const record = JSON.parse(readFileSync(file, "utf8"));
    const changed = changes(record.files, fingerprint(skill, buttons, root));
    if (changed.length === 0)
      return record.break ? [] : `${file} names no break that a check caught.`;
    const names = changed.map((name) => `  ${name}`).join("\n");
    return `${skill} was last confirmed before these changed:\n${names}\nRun ${upkeep[skill]}.`;
  });
  if (problems.length > 0) throw new Error(problems.join("\n\n"));
}

function checkCommit(skill, commit, root) {
  if (!/^[\da-f]{40}$/.test(commit))
    throw new Error("Give the full hash of the commit you checked.");
  const changed = changedSince(commit, covered[skill], root);
  if (changed.length > 0)
    throw new Error(
      `Check and review again. These changed after ${commit}:\n${changed.join("\n")}`,
    );
}

// Only the last step of a skill's upkeep calls this, with the commit that was
// checked and reviewed, and a break that the skill's own checks catch.
export function confirm(skill, commit, evidence, buttons, root = ".") {
  checkCommit(skill, commit, root);
  const { patch, command } = evidence;
  if (!ownChecks[skill].test(command.join(" ")))
    throw new Error(`Catch the break with a check that ${skill} describes.`);
  const record = {
    commit,
    break: proveBreak(patch, command, root),
    files: fingerprint(skill, buttons, root),
  };
  writeFileSync(
    path.join(root, recordFile(skill)),
    `${JSON.stringify(record, undefined, 2)}\n`,
  );
}

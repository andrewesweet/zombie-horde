// Finds covered files that changed after someone last confirmed that the
// verification skills describe them.
import { createHash } from "node:crypto";
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

const upkeep = {
  "verify-zombie-horde": "/maintain-verification-skill",
  "verify-zombie-horde-models":
    "/statechart for each model you changed, then /maintain-formal-verification-skill",
};
const covered = {
  "verify-zombie-horde": ["src/browser", "src/core", "src/game"],
  "verify-zombie-horde-models": ["model", "src/core", "src/game", "test/dst"],
};
// Drawing, sound and balance numbers are not major changes.
const exempt = new Set([
  "model/README.md",
  "src/game/balance.ts",
  "src/game/scene.ts",
  "src/game/sounds.ts",
  "src/game/view-road.ts",
  "src/game/view-screens.ts",
  "src/game/view.ts",
]);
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

// Colours are drawing, even in a file that also holds rules.
function contents(root, file) {
  return readFileSync(path.join(root, file), "utf8").replaceAll(
    /"#[\da-f]{6}"/g,
    '"#"',
  );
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
    const { files } = JSON.parse(readFileSync(file, "utf8"));
    const changed = changes(files, fingerprint(skill, buttons, root));
    if (changed.length === 0) return [];
    const names = changed.map((name) => `  ${name}`).join("\n");
    return `${skill} was last confirmed before these changed:\n${names}\nRun ${upkeep[skill]}.`;
  });
  if (problems.length > 0) throw new Error(problems.join("\n\n"));
}

// Only the last step of a skill's upkeep calls this, with the commit it checked.
export function confirm(skill, commit, buttons, root = ".") {
  if (!/^[\da-f]{40}$/.test(commit))
    throw new Error("Give the full hash of the commit you checked.");
  const record = { commit, files: fingerprint(skill, buttons, root) };
  writeFileSync(
    path.join(root, recordFile(skill)),
    `${JSON.stringify(record, undefined, 2)}\n`,
  );
}

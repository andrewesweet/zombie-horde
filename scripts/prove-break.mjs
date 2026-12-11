import { execFileSync, spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";

function git(root, ...options) {
  return execFileSync("/usr/bin/git", options, { cwd: root, encoding: "utf8" });
}

function lines(text) {
  return text.split("\n").filter((line) => line !== "");
}

// What differs now from the commit that was checked and reviewed.
export function changedSince(commit, folders, root = ".") {
  return [
    ...lines(git(root, "diff", "--name-only", commit, "--", ...folders)),
    ...lines(
      git(root, "ls-files", "-o", "--exclude-standard", "--", ...folders),
    ),
  ];
}

function isPassing([program, ...options], root) {
  const { error, signal, status } = spawnSync(program, options, {
    cwd: root,
    stdio: "inherit",
  });
  if (error) throw error;
  // Programs also report Ctrl-C as 130, and a timeout as 143.
  if (signal || [130, 143].includes(status))
    throw new Error(`${program} was stopped.`);
  return status === 0;
}

// A test that the patch edits would fail without showing anything.
function checkTarget(patch, root) {
  const files = lines(git(root, "apply", "--numstat", patch)).map((line) =>
    line.split("\t").at(-1),
  );
  const other = files.filter((file) => !/^(?:src|model)\//.test(file));
  if (files.length === 0 || other.length > 0)
    throw new Error(
      `A break must change only src and model: ${other.join(", ")}`,
    );
}

const stops = ["SIGINT", "SIGTERM"];

function stay() {
  // Only the command stops, so that the break is still taken out.
}

// Passing shows little until the same command fails on a deliberate break.
export function proveBreak(patch, command, root = ".") {
  checkTarget(patch, root);
  if (!isPassing(command, root))
    throw new Error("The check must pass before the break.");
  for (const stop of stops) process.on(stop, stay);
  git(root, "apply", patch);
  try {
    if (isPassing(command, root))
      throw new Error(
        `The check did not catch the break: ${command.join(" ")}`,
      );
  } finally {
    git(root, "apply", "-R", patch);
    for (const stop of stops) process.off(stop, stay);
  }
  return { patch: readFileSync(patch, "utf8"), caughtBy: command.join(" ") };
}

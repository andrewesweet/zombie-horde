import { spawnSync } from "node:child_process";
import { coreFiles } from "./core-files.mjs";

const files = coreFiles();

if (files.length === 0) {
  console.log(
    "No core source files exist yet; mutation testing will start when they are added.",
  );
} else {
  if (files.some((file) => file.includes(","))) {
    throw new Error("Core source filenames cannot contain commas.");
  }
  const arguments_ = [
    "node_modules/@stryker-mutator/core/bin/stryker.js",
    "run",
    "--mutate",
    files.join(","),
  ];
  if (process.env.GITHUB_EVENT_NAME !== "pull_request") {
    arguments_.push("--force");
  }
  const result = spawnSync(process.execPath, arguments_, {
    encoding: "utf8",
    maxBuffer: 16 * 1024 * 1024,
  });
  process.stdout.write(result.stdout ?? "");
  process.stderr.write(result.stderr ?? "");
  if (result.error) throw result.error;
  if (
    result.status !== 0 ||
    /\bWARN\b/.test((result.stdout ?? "") + (result.stderr ?? ""))
  ) {
    process.exitCode = 1;
  }
}

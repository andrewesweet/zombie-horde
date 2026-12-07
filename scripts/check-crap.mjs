import { existsSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { coreFiles } from "./core-files.mjs";
import { requireCompleteCoverage, scoreSource } from "./crap-scan.mjs";

const files = coreFiles().map((file) => path.resolve(file));

if (files.length === 0) {
  console.log(
    "No core source files exist yet; CRAP scoring will start when they are added.",
  );
} else {
  const report = "coverage/coverage-final.json";
  if (!existsSync(report))
    throw new Error("Run coverage before checking CRAP scores.");
  const coverage = JSON.parse(readFileSync(report, "utf8"));
  const reportTime = statSync(report).mtimeMs;
  for (const file of files) {
    if (statSync(file).mtimeMs > reportTime)
      throw new Error(`Coverage is older than ${file}.`);
    requireCompleteCoverage(coverage[file], file);
    const results = scoreSource(readFileSync(file, "utf8"), file);
    for (const result of results) {
      console.log(`${file}:${result.line}: CRAP ${result.score}`);
      if (result.score > 7)
        throw new Error(`CRAP score above 7 in ${file}:${result.line}.`);
    }
  }
}

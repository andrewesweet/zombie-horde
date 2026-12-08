import { readFileSync, statSync } from "node:fs";
import path from "node:path";
import { coreFiles } from "./core-files.mjs";
import { sourceFiles } from "./source-files.mjs";
import { scoreSource } from "./crap-scan.mjs";

coreFiles();
const files = sourceFiles().map((file) => path.resolve(file));
const report = "coverage/coverage-final.json";
const coverage = JSON.parse(readFileSync(report, "utf8"));
const reportTime = statSync(report).mtimeMs;
for (const file of files) {
  if (statSync(file).mtimeMs > reportTime)
    throw new Error(`Coverage is older than ${file}.`);
  const results = scoreSource(readFileSync(file, "utf8"), file, coverage[file]);
  for (const result of results) {
    console.log(`${file}:${result.line}: CRAP ${result.score}`);
    if (result.score > 7)
      throw new Error(`CRAP score above 7 in ${file}:${result.line}.`);
  }
}

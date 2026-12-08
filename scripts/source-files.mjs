import { readdirSync } from "node:fs";
import path from "node:path";

const ignored = new Set([
  "node_modules",
  "dist",
  "coverage",
  "reports",
  ".git",
  ".stryker-tmp",
  "test",
]);

function filesInEntry(entry, directory) {
  const file = path.join(directory, entry.name);
  if (entry.isDirectory())
    return ignored.has(entry.name) ? [] : sourceFiles(file);
  if (
    !entry.isFile() ||
    !/\.(?:[cm]?[jt]s|[jt]sx)$/.test(file) ||
    /\.(?:test|spec)\.(?:[cm]?[jt]s|[jt]sx)$/.test(file) ||
    /\.d\.(?:[cm]?ts)$/.test(file)
  )
    return [];
  return [file];
}

export function sourceFiles(directory = ".") {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) =>
    filesInEntry(entry, directory),
  );
}

import { existsSync, readdirSync } from "node:fs";
import path from "node:path";

export function coreFiles(root = "src/core") {
  const entries = existsSync(root)
    ? readdirSync(root, { recursive: true, withFileTypes: true })
    : [];
  const files = entries
    .filter((entry) => entry.isFile())
    .map((entry) => path.join(entry.parentPath, entry.name));
  const unsupported = files.find((file) => /\.(?:[cm]?js|jsx)$/.test(file));
  if (unsupported)
    throw new Error(`Core source must use TypeScript: ${unsupported}`);
  return files.filter(
    (file) =>
      /\.(?:[cm]?ts|tsx)$/.test(file) &&
      !/\.(?:test|spec)\.(?:[cm]?ts|tsx)$/.test(file) &&
      !/\.d\.(?:[cm]?ts)$/.test(file),
  );
}

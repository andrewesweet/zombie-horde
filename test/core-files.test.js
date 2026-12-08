import { copyFileSync, mkdtempSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { expect, it } from "vitest";
import { coreFiles } from "../scripts/core-files.mjs";

it("includes supported core sources and excludes tests and declaration files", () => {
  const root = mkdtempSync(path.join(os.tmpdir(), "core-files-"));
  try {
    for (const name of [
      "mission.ts",
      "mission.mts",
      "mission.cts",
      "mission.tsx",
      "mission.test.ts",
      "mission.spec.mts",
      "mission.d.ts",
    ]) {
      copyFileSync("src/main.ts", path.join(root, name));
    }
    expect(
      coreFiles(root)
        .map((file) => path.basename(file))
        .toSorted((left, right) => left.localeCompare(right)),
    ).toEqual(["mission.cts", "mission.mts", "mission.ts", "mission.tsx"]);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

it("rejects JavaScript in the TypeScript core rather than silently skipping it", () => {
  const root = mkdtempSync(path.join(os.tmpdir(), "core-files-"));
  try {
    copyFileSync("src/main.ts", path.join(root, "mission.js"));
    expect(() => coreFiles(root)).toThrow("Core source must use TypeScript");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

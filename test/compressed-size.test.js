import {
  copyFileSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
} from "node:fs";
import os from "node:os";
import path from "node:path";
import { gzipSync } from "node:zlib";
import { expect, it } from "vitest";
import { compressedSize, isWithinLimit } from "../scripts/compressed-size.mjs";

it("enforces the approved 400 KB compressed limit at its boundary", () => {
  expect(isWithinLimit(399_999)).toBe(true);
  expect(isWithinLimit(400_000)).toBe(false);
  expect(isWithinLimit(400_001)).toBe(false);
});

function expectedSize(sizes, mask) {
  let total = 0;
  for (const [index, size] of sizes.entries()) {
    if (mask & (1 << index)) total += size;
  }
  return total;
}

it("adds compressed sizes for every subset of two real inputs in two layouts", async () => {
  const inputs = ["index.html", "src/main.ts"];
  const sizes = inputs.map((file) => gzipSync(readFileSync(file)).byteLength);
  for (let mask = 0; mask < 4; mask += 1) {
    for (const nested of [false, true]) {
      const root = mkdtempSync(path.join(os.tmpdir(), "build-size-"));
      try {
        const destination = nested ? path.join(root, "assets") : root;
        mkdirSync(destination, { recursive: true });
        for (const [index, file] of inputs.entries()) {
          if (mask & (1 << index))
            copyFileSync(file, path.join(destination, path.basename(file)));
        }
        expect(await compressedSize(root)).toBe(expectedSize(sizes, mask));
      } finally {
        rmSync(root, { recursive: true, force: true });
      }
    }
  }
});

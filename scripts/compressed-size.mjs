import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { gzipSync } from "node:zlib";

export const sizeLimit = 400_000;

export function isWithinLimit(bytes) {
  return bytes < sizeLimit;
}

export async function compressedSize(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const sizes = await Promise.all(
    entries.map(async (entry) => {
      const file = path.join(directory, entry.name);
      return entry.isDirectory()
        ? compressedSize(file)
        : gzipSync(await readFile(file)).byteLength;
    }),
  );
  return sizes.reduce((total, size) => total + size, 0);
}

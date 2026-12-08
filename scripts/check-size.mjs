import {
  compressedSize,
  isWithinLimit,
  sizeLimit,
} from "./compressed-size.mjs";

const total = await compressedSize("dist");
if (!isWithinLimit(total)) {
  throw new Error(
    `Compressed build is ${total} bytes; it must be below ${sizeLimit}.`,
  );
}
console.log(`Compressed build: ${total} bytes (limit ${sizeLimit}).`);

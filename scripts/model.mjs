import {
  cpSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import os from "node:os";
import path from "node:path";
import { tlc } from "./tlc.mjs";
import { coveringTraces, parseTrace } from "./traces.mjs";

const committed = "model/traces.json";
const work = mkdtempSync(path.join(os.tmpdir(), "core-loop-"));
try {
  cpSync("model", work, { recursive: true });
  await tlc(work, ["-metadir", "check", "CoreLoop"]);
  const simulate = ["-simulate", "file=walk,num=2000", "-depth", "100"];
  const seeded = ["-seed", "1", "-aril", "0", "-metadir", "walks"];
  const config = ["-config", "Traces.cfg", "CoreLoop"];
  await tlc(work, [...simulate, ...seeded, ...config]);
  const walks = readdirSync(work)
    .filter((name) => name.startsWith("walk_"))
    .toSorted((left, right) =>
      left.localeCompare(right, "en", { numeric: true }),
    )
    .map((name) => parseTrace(readFileSync(path.join(work, name), "utf8")));
  const traces = `${JSON.stringify(coveringTraces(walks))}\n`;
  if (process.argv.includes("--write")) writeFileSync(committed, traces);
  else if (readFileSync(committed, "utf8") !== traces)
    throw new Error(`${committed} is stale: run npm run model -- --write`);
} finally {
  rmSync(work, { recursive: true, force: true });
}

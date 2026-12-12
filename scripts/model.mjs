import {
  copyFileSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import os from "node:os";
import path from "node:path";
import { checkScreensGraph } from "./screens-graph.mjs";
import { checkScreensWalks } from "./screens-walks.mjs";
import { tlc } from "./tlc.mjs";
import { coveringTraces, missingSteps, parseTrace } from "./traces.mjs";

const committed = "model/traces.json";
const work = mkdtempSync(path.join(os.tmpdir(), "core-loop-"));
try {
  for (const name of [
    "CoreLoop.tla",
    "CoreLoop.cfg",
    "Traces.cfg",
    "Screens.tla",
    "Screens.cfg",
  ])
    copyFileSync(path.join("model", name), path.join(work, name));
  await tlc(work, ["-metadir", "check", "CoreLoop"]);
  const dump = ["-dump", "dot,actionlabels", "screens"];
  await tlc(work, [...dump, "-metadir", "screens-check", "Screens"]);
  checkScreensGraph(work, process.argv.includes("--write"));
  await checkScreensWalks(work, process.argv.includes("--write"));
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
  const covering = coveringTraces(walks);
  const missing = missingSteps(covering);
  if (missing.length > 0)
    throw new Error(`The traces miss approved steps: ${missing.join(", ")}`);
  const traces = `${JSON.stringify(covering)}\n`;
  if (process.argv.includes("--write")) writeFileSync(committed, traces);
  else if (readFileSync(committed, "utf8") !== traces)
    throw new Error(
      `${committed} is stale: run node scripts/model.mjs --write`,
    );
} finally {
  rmSync(work, { recursive: true, force: true });
}

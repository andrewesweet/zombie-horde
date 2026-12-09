import { copyFileSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { tlc } from "./tlc.mjs";

export function eventData(event) {
  const screens = new Set(["title", "play", "pause", "pick", "road", "end"]);
  const causes = ["input", "scheduled", "tick", "stress"];
  if (
    !screens.has(event.from) ||
    !screens.has(event.to) ||
    !causes.includes(event.cause) ||
    !Number.isSafeInteger(event.tick) ||
    event.tick < 0
  )
    throw new Error(`Invalid screen transition: ${JSON.stringify(event)}`);
  return `[from |-> "${event.from}", to |-> "${event.to}", tick |-> ${String(event.tick)}, cause |-> "${event.cause}"]`;
}

export function screenTraceData(trace) {
  return `<<${trace.map((event) => eventData(event)).join(",\n")}>>`;
}

export async function checkScreens(traces, stdio) {
  const work = mkdtempSync(path.join(os.tmpdir(), "screens-check-"));
  try {
    for (const name of ["Screens.tla", "ScreensTrace.tla", "ScreensTrace.cfg"])
      copyFileSync(path.join("model", name), path.join(work, name));
    const sequences = traces.map((trace) => screenTraceData(trace));
    writeFileSync(
      path.join(work, "ScreensTraceData.tla"),
      `---- MODULE ScreensTraceData ----\nTraces == <<${sequences.join(",\n")}>>\n====\n`,
    );
    await tlc(work, ["-metadir", "states", "ScreensTrace"], stdio);
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
}

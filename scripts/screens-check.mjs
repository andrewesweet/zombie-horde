import { copyFileSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { tlc } from "./tlc.mjs";

function validScreen(event) {
  const screens = new Set(["title", "play", "pause", "pick", "road", "end"]);
  const causes = ["input", "scheduled", "tick", "stress"];
  return (
    screens.has(event.from) &&
    screens.has(event.to) &&
    causes.includes(event.cause) &&
    typeof event.held === "boolean"
  );
}

function isValidNumber(value) {
  return Number.isSafeInteger(value) && value >= 0;
}

function validEvent(event) {
  if (!isValidNumber(event.tick) || !isValidNumber(event.seed)) return false;
  if (event.kind === "screen") return validScreen(event);
  if (event.kind === "held") return typeof event.held === "boolean";
  if (event.kind === "restart") return typeof event.same === "boolean";
  return false;
}

export function eventData(event) {
  if (!validEvent(event))
    throw new Error(`Invalid screen transition: ${JSON.stringify(event)}`);
  const common = `kind |-> "${event.kind}", tick |-> ${String(event.tick)}, seed |-> "${String(event.seed)}"`;
  if (event.kind === "held")
    return `[${common}, held |-> ${String(event.held).toUpperCase()}]`;
  if (event.kind === "restart")
    return `[${common}, same |-> ${String(event.same).toUpperCase()}]`;
  return `[${common}, from |-> "${event.from}", to |-> "${event.to}", cause |-> "${event.cause}", held |-> ${String(event.held).toUpperCase()}]`;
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

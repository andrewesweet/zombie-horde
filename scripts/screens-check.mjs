import { copyFileSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { tlc } from "./tlc.mjs";

const screens = new Set(["title", "play", "pause", "pick", "road", "end"]);
const causes = new Set([
  "down",
  "move",
  "up",
  "hide",
  "resize",
  "keydown",
  "keyup",
  "tick",
  "stress",
]);

function isHeld(event) {
  return causes.has(event.cause) && typeof event.held === "boolean";
}

function isScreen(event) {
  return (
    screens.has(event.from) &&
    screens.has(event.to) &&
    typeof event.fromHeld === "boolean" &&
    isHeld(event)
  );
}

function isValidNumber(value) {
  return Number.isSafeInteger(value) && value >= 0;
}

function isEvent(event) {
  if (!isValidNumber(event.tick) || !isValidNumber(event.seed)) return false;
  if (event.kind === "screen") return isScreen(event);
  if (event.kind === "held") return isHeld(event);
  if (event.kind === "restart") return typeof event.same === "boolean";
  return false;
}

export function eventData(event) {
  if (!isEvent(event))
    throw new Error(`Invalid screen transition: ${JSON.stringify(event)}`);
  const common = `kind |-> "${event.kind}", tick |-> ${String(event.tick)}, seed |-> "${String(event.seed)}"`;
  if (event.kind === "restart")
    return `[${common}, same |-> ${String(event.same).toUpperCase()}]`;
  const held = `${common}, cause |-> "${event.cause}", held |-> ${String(event.held).toUpperCase()}`;
  return event.kind === "held"
    ? `[${held}]`
    : `[${held}, from |-> "${event.from}", fromHeld |-> ${String(event.fromHeld).toUpperCase()}, to |-> "${event.to}"]`;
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

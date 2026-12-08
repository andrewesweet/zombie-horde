import { copyFileSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { tlc } from "./tlc.mjs";
import { traceData } from "./trace-tla.mjs";

export async function checkLogs(logs, stdio) {
  const work = mkdtempSync(path.join(os.tmpdir(), "trace-check-"));
  try {
    for (const name of ["CoreLoop.tla", "TraceCheck.tla", "TraceCheck.cfg"])
      copyFileSync(path.join("model", name), path.join(work, name));
    writeFileSync(path.join(work, "TraceData.tla"), traceData(logs));
    await tlc(work, ["-metadir", "states", "TraceCheck"], stdio);
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
}

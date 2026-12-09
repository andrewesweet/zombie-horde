import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { runnerImport } from "vite";
import { checkLogs } from "./trace-check.mjs";
import { checkScreens } from "./screens-check.mjs";

const {
  module: { failureReplay },
} = await runnerImport("/test/dst/failure.ts", { configFile: false });

export function saveFailure(label, capture, logIndex = -1) {
  const directory = "reports/dst-failures";
  mkdirSync(directory, { recursive: true });
  const file = path.join(directory, `${label}.json`);
  writeFileSync(file, `${JSON.stringify(failureReplay(capture, logIndex))}\n`);
  return file;
}

function captureFrom(error) {
  return error?.capture;
}

function saveCapturedError(label, error) {
  const capture = captureFrom(error);
  return capture ? saveFailure(label, capture) : "unavailable";
}

export function runWitness(label, input, run) {
  try {
    return run(input);
  } catch (error) {
    const file = saveCapturedError(label, error);
    throw new Error(
      `${label} ${JSON.stringify(input)} failed; replay: ${file}`,
      { cause: error },
    );
  }
}

async function checkCoreRecord({ label, capture, input, index, log }) {
  try {
    await checkLogs([log], "pipe");
    return [];
  } catch {
    const file = saveFailure(
      `${label}-run-${String(index + 1)}`,
      capture,
      index,
    );
    return [`${label} ${JSON.stringify(input)}: ${file}`];
  }
}

export async function identifyCore(records) {
  const entries = records.flatMap((record) =>
    record.capture.logs.map((log, index) => ({ ...record, log, index })),
  );
  const failures = [];
  for (const entry of entries) failures.push(...(await checkCoreRecord(entry)));
  return failures;
}

async function checkScreenRecord({ label, capture }) {
  try {
    await checkScreens([capture.observations], "pipe");
    return [];
  } catch {
    return [saveFailure(label, capture)];
  }
}

export async function identifyScreens(records) {
  const failures = [];
  for (const record of records)
    failures.push(...(await checkScreenRecord(record)));
  return failures;
}

import { runnerImport } from "vite";
import { checkLogs } from "./trace-check.mjs";
import { simulationOptions } from "./simulation-options.mjs";
import { verifyCases } from "./simulation-pool.mjs";
import { missingSteps } from "./traces.mjs";
import { checkScreens, screenTraceData } from "./screens-check.mjs";
import {
  identifyCore,
  identifyScreens,
  runWitness,
  saveFailure,
} from "./simulation-failures.mjs";

const { module: matrix } = await runnerImport("/test/dst/matrix.ts", {
  configFile: false,
});
const { module: acceptance } = await runnerImport(
  "/test/dst/screens-acceptance.ts",
  {
    configFile: false,
  },
);
const { module: coreAcceptance } = await runnerImport(
  "/test/dst/core-acceptance.ts",
  {
    configFile: false,
  },
);
const { seed, count } = simulationOptions(process.argv.slice(2));
const generated = matrix.cases(seed, count);
const cases =
  process.argv.length > 2 ? [...matrix.cases(), ...generated] : generated;
console.log(
  `Simulation master seed ${String(seed)}; generated cases ${String(count)}; total cases ${String(cases.length)}.`,
);
const logs = [];
const screens = [];
const records = [];
const outcomes = await verifyCases(cases);
for (const [index, input] of cases.entries()) {
  let result;
  try {
    const outcome = outcomes[index];
    if (outcome.failure) {
      const error = new Error(outcome.failure.message);
      error.capture = outcome.failure.capture;
      error.unfinished = outcome.failure.unfinished;
      throw error;
    }
    result = outcome.result;
    screenTraceData(result.observations);
    logs.push(...result.logs);
    screens.push(result.observations);
    records.push({
      label: `case-${String(index + 1)}`,
      input,
      capture: result,
    });
  } catch (error) {
    const capture = error?.capture ?? result;
    const file = capture
      ? saveFailure(`case-${String(index + 1)}`, capture, {
          isUnfinished: error?.unfinished,
        })
      : "unavailable";
    throw new Error(
      `Case ${String(index + 1)} ${JSON.stringify(input)} failed; replay: ${file}`,
      { cause: error },
    );
  }
}
const coreWitnesses = coreAcceptance.sectionWitnesses.map((input, index) =>
  runWitness(
    `core-witness-${String(index + 1)}`,
    input,
    coreAcceptance.sectionLoss,
  ),
);
const bossInput = { target: "section-6-boss" };
coreWitnesses.push(
  runWitness("core-witness-boss", bossInput, coreAcceptance.bossLoss),
);
records.push(
  ...coreWitnesses.map((capture, index) => ({
    label: `core-witness-${String(index + 1)}`,
    input: coreAcceptance.sectionWitnesses[index] ?? bossInput,
    capture,
  })),
);
for (const witness of coreWitnesses) logs.push(...witness.logs);
const missingCore = missingSteps(logs);
if (missingCore.length > 0)
  throw new Error(
    `Simulation runs miss CoreLoop steps: ${missingCore.join(", ")}`,
  );
try {
  await checkLogs(logs);
} catch (error) {
  const files = await identifyCore(records);
  throw new Error(
    `CoreLoop trace rejection; replays: ${files.join(", ") || "no individual trace rejected"}`,
    { cause: error },
  );
}
for (const [index, witness] of coreWitnesses.entries()) {
  try {
    await checkScreens([witness.observations]);
  } catch (error) {
    const file = saveFailure(`core-witness-${String(index + 1)}`, witness);
    throw new Error(
      `CoreLoop witness ${JSON.stringify(records[cases.length + index].input)} Screens trace rejected; replay: ${file}`,
      { cause: error },
    );
  }
}
// Parsing all screen traces together ran out of memory under TLC.
for (let index = 0; index < screens.length; index += 5) {
  try {
    await checkScreens(screens.slice(index, index + 5));
  } catch (error) {
    const files = await identifyScreens(records.slice(index, index + 5));
    throw new Error(
      `Screens cases ${String(index + 1)}-${String(Math.min(index + 5, cases.length))}: ${JSON.stringify(cases.slice(index, index + 5))}; replays: ${files.join(", ") || "no individual trace rejected"}`,
      { cause: error },
    );
  }
}
const accepted = acceptance.witnesses.map((input, index) =>
  runWitness(
    `screens-witness-${String(index + 1)}`,
    input,
    acceptance.runWitness,
  ),
);
const missing = acceptance.missingSteps(accepted);
if (missing.length > 0)
  throw new Error(`Pinned Screens witnesses miss: ${missing.join(", ")}`);
for (const [index, result] of accepted.entries()) {
  try {
    await checkScreens([result.observations]);
  } catch (error) {
    const file = saveFailure(`screens-witness-${String(index + 1)}`, result);
    throw new Error(
      `Screens witness ${JSON.stringify(result.input)} trace rejected; replay: ${file}`,
      {
        cause: error,
      },
    );
  }
}
console.log(
  `Verified ${String(cases.length)} deterministic game cases, ${String(logs.length)} CoreLoop traces, ${String(screens.length)} Screens traces and ${String(accepted.length)} pinned Screens witnesses and ${String(coreWitnesses.length)} CoreLoop witnesses.`,
);

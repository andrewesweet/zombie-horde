import { runnerImport } from "vite";
import { checkLogs } from "./trace-check.mjs";
import { missingSteps } from "./traces.mjs";
import { checkScreens, screenTraceData } from "./screens-check.mjs";

const { module: matrix } = await runnerImport("/test/dst/matrix.ts", {
  configFile: false,
});
const { module: verifier } = await runnerImport("/test/dst/verified-case.ts", {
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
const cases = matrix.cases();
const logs = [];
const screens = [];
for (const [index, input] of cases.entries()) {
  try {
    const result = verifier.verifyCase(input);
    screenTraceData(result.observations);
    logs.push(...result.logs);
    screens.push(result.observations);
  } catch (error) {
    throw new Error(
      `Case ${String(index + 1)} ${JSON.stringify(input)} failed`,
      {
        cause: error,
      },
    );
  }
}
const coreWitnesses = coreAcceptance.sectionWitnesses.map((input) =>
  coreAcceptance.sectionLoss(input),
);
coreWitnesses.push(coreAcceptance.bossLoss());
for (const witness of coreWitnesses) logs.push(...witness.logs);
const missingCore = missingSteps(logs);
if (missingCore.length > 0)
  throw new Error(
    `Simulation runs miss CoreLoop steps: ${missingCore.join(", ")}`,
  );
await checkLogs(logs);
for (const witness of coreWitnesses) await checkScreens([witness.observations]);
// Parsing all screen traces together exceeds TLC's heap.
for (let index = 0; index < screens.length; index += 5) {
  try {
    await checkScreens(screens.slice(index, index + 5));
  } catch (error) {
    throw new Error(
      `Screens cases ${String(index + 1)}-${String(Math.min(index + 5, cases.length))}: ${JSON.stringify(cases.slice(index, index + 5))}`,
      { cause: error },
    );
  }
}
const accepted = acceptance.witnesses.map((input) =>
  acceptance.runWitness(input),
);
const missing = acceptance.missingSteps(accepted);
if (missing.length > 0)
  throw new Error(`Pinned Screens witnesses miss: ${missing.join(", ")}`);
for (const result of accepted) await checkScreens([result.observations]);
console.log(
  `Verified ${String(cases.length)} deterministic game cases, ${String(logs.length)} CoreLoop traces, ${String(screens.length)} Screens traces and ${String(accepted.length)} pinned Screens witnesses and ${String(coreWitnesses.length)} CoreLoop witnesses.`,
);

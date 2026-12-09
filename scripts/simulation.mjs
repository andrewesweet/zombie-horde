import { runnerImport } from "vite";
import { checkLogs } from "./trace-check.mjs";
import { checkScreens, screenTraceData } from "./screens-check.mjs";

const { module: matrix } = await runnerImport("/test/dst/matrix.ts", {
  configFile: false,
});
const { module: verifier } = await runnerImport("/test/dst/verified-case.ts", {
  configFile: false,
});
const cases = matrix.cases();
const logs = [];
const screens = [];
for (const [index, input] of cases.entries()) {
  try {
    const result = verifier.verifyCase(input);
    screenTraceData(result.screens);
    logs.push(...result.logs);
    screens.push(result.screens);
  } catch (error) {
    throw new Error(
      `Case ${String(index + 1)} ${JSON.stringify(input)} failed`,
      {
        cause: error,
      },
    );
  }
}
await checkLogs(logs);
await checkScreens(screens);
console.log(
  `Verified ${String(cases.length)} deterministic game cases, ${String(logs.length)} CoreLoop traces and ${String(screens.length)} Screens traces.`,
);

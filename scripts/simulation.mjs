import { runnerImport } from "vite";
import { checkLogs } from "./trace-check.mjs";

const { module: matrix } = await runnerImport("/test/dst/matrix.ts", {
  configFile: false,
});
const { module: verifier } = await runnerImport("/test/dst/verified-case.ts", {
  configFile: false,
});
const cases = matrix.cases();
const logs = [];
for (const [index, input] of cases.entries()) {
  try {
    logs.push(...verifier.verifyCase(input).logs);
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
console.log(
  `Verified ${String(cases.length)} deterministic game cases and ${String(logs.length)} CoreLoop traces.`,
);

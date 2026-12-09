import { runnerImport } from "vite";

const { module: matrix } = await runnerImport("/test/dst/matrix.ts", {
  configFile: false,
});
const { module: verifier } = await runnerImport("/test/dst/verified-case.ts", {
  configFile: false,
});
const cases = matrix.cases();
for (const input of cases) verifier.verifyCase(input);
console.log(`Verified ${String(cases.length)} deterministic game cases.`);

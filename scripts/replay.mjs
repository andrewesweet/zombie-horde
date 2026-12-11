import { readFileSync } from "node:fs";
import { runnerImport } from "vite";
import { checkLogs } from "./trace-check.mjs";
import { checkScreens } from "./screens-check.mjs";

const file = process.argv[2];
if (!file) throw new Error("Usage: npm run replay -- run.json");
const replay = JSON.parse(readFileSync(file, "utf8"));
if (
  replay.version !== 1 ||
  !Array.isArray(replay.events) ||
  !Array.isArray(replay.seeds) ||
  !Array.isArray(replay.log)
) {
  throw new Error("Invalid replay file");
}
const { module } = await runnerImport("/src/game/replay.ts", {
  configFile: false,
});
module.playReplay(replay);
if (["dst-failure", "dst-failure-unfinished"].includes(replay.build)) {
  const { module: failure } = await runnerImport("/test/dst/failure.ts", {
    configFile: false,
  });
  await checkScreens([failure.replayFailure(replay).observations]);
}
await checkLogs([replay.log]);
console.log(
  `${file}: ${String(replay.events.length)} steps match and the run log is allowed.`,
);

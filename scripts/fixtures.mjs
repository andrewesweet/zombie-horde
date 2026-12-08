import { readFileSync, writeFileSync } from "node:fs";
import { format } from "prettier";
import { runnerImport } from "vite";

const path = "fixtures/replays.json";
const fixtures = JSON.parse(readFileSync(path, "utf8"));
const { module } = await runnerImport("/src/game/replay.ts", {
  configFile: false,
});
const updated = fixtures.map((fixture) => module.rerecord(fixture));
writeFileSync(path, await format(JSON.stringify(updated), { parser: "json" }));
console.log(`Re-recorded ${String(updated.length)} fixed replays.`);

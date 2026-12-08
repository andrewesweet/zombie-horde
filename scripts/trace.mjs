import { readFileSync } from "node:fs";
import { runnerImport } from "vite";
import { checkLogs } from "./trace-check.mjs";
import { skipSection } from "./trace-tla.mjs";

// TLC's exit code for a deadlock: a logged step the model does not allow.
const deadlock = 11;

async function load(file) {
  const { module } = await runnerImport(file, { configFile: false });
  return module;
}

const saved = process.argv[2];
if (saved) {
  const value = JSON.parse(readFileSync(saved, "utf8"));
  await checkLogs([Array.isArray(value) ? value : value.log]);
  console.log(`${saved} is a run the model allows.`);
} else {
  const { playBot } = await load("/src/game/bot.ts");
  const { settings } = await load("/src/game/settings.ts");
  const logs = Array.from(
    { length: 20 },
    (_, index) => playBot(index + 1, settings, { steers: index % 4 > 0 }).log,
  );
  await checkLogs(logs);
  const states = logs.reduce((total, log) => total + log.length, 0);
  console.log(`20 bot games, ${states} states: all allowed by the model.`);

  // The check must also be able to fail.
  let status = 0;
  try {
    await checkLogs([skipSection(logs[1])], "pipe");
  } catch (error) {
    status = error.status;
  }
  if (status !== deadlock)
    throw new Error(`A skipped section was not rejected (TLC ${status}).`);
  console.log("A log with a skipped section is rejected, as it must be.");
}

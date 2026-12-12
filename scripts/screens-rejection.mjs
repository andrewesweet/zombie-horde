import { runnerImport } from "vite";
import { checkScreens } from "./screens-check.mjs";

const { module } = await runnerImport("/test/dst/case.ts", {
  configFile: false,
});
const { observations: screens } = module.captureCase({
  seed: 1,
  pilot: "idle",
  fps: 60,
  restart: "none",
});
await checkScreens([screens]);
const start = screens.findIndex((event) => event.from === "title");
const finish = screens.findIndex(
  (event) => event.from === "play" && event.to === "end",
);
if (start === -1 || finish === -1)
  throw new Error("Screen trace lacks expected steps");
const stoppedTick = screens.map((event, index) =>
  index === start ? { ...event, tick: event.tick + 1 } : event,
);
const inputFinish = screens.map((event, index) =>
  index === finish ? { ...event, cause: "keydown" } : event,
);
const steered = module.captureCase({
  seed: 1,
  pilot: "pauser",
  fps: 60,
  restart: "new",
}).observations;
await checkScreens([steered]);
const restart = steered.findIndex((event) => event.same === false);
const hold = steered.findIndex((event) => event.kind === "held");
if (restart === -1 || hold === -1)
  throw new Error("Screen trace lacks steering or restart");
const wrongRestart = steered.map((event, index) =>
  index === restart ? { ...event, same: true } : event,
);
const tickRestart = steered.with(restart + 1, {
  ...steered[restart + 1],
  cause: "tick",
});
const missingHold = steered.filter((_event, index) => index !== hold);
const pause = steered.findIndex(
  (event) => event.to === "pause" && event.fromHeld,
);
if (pause === -1) throw new Error("Screen trace lacks a pause while steering");
const heldPause = steered.with(pause, { ...steered[pause], held: true });
const letGoByPress = steered.toSpliced(
  pause,
  1,
  { ...steered[pause], kind: "held", cause: "keydown" },
  { ...steered[pause], fromHeld: false },
);
for (const [name, trace] of [
  ["stopped-screen tick", stoppedTick],
  ["input-driven finish", inputFinish],
  ["incorrect restart request", wrongRestart],
  ["restart answered by a tick", tickRestart],
  ["restart with no new run", steered.slice(0, restart + 1)],
  ["missing held change", missingHold],
  ["held steering through pause", heldPause],
  ["steering let go by a key press", letGoByPress],
]) {
  let status = 0;
  try {
    await checkScreens([trace], "pipe");
  } catch (error) {
    status = error.status;
  }
  if (status !== 11)
    throw new Error(`${name} was not rejected (TLC ${status})`);
  console.log(`${name} is rejected by the Screens trace check.`);
}

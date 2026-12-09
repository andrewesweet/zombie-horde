import { runnerImport } from "vite";
import { checkScreens } from "./screens-check.mjs";

const { module } = await runnerImport("/test/dst/case.ts", {
  configFile: false,
});
const { screens } = module.captureCase({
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
  index === finish ? { ...event, cause: "input" } : event,
);
for (const [name, trace] of [
  ["stopped-screen tick", stoppedTick],
  ["input-driven finish", inputFinish],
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

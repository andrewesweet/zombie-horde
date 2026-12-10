import { parentPort } from "node:worker_threads";
import { runnerImport } from "vite";

const { module: play } = await runnerImport("./play.mjs", {
  root: import.meta.dirname,
  configFile: false,
});

parentPort.on("message", ({ input }) => {
  const { command, ...parameters } = input;
  const measure = command === "run" ? play.measureRun : play.measureChoices;
  parentPort.postMessage(measure(parameters));
});

import { parentPort } from "node:worker_threads";
import { runnerImport } from "vite";

const { module: verifier } = await runnerImport("/test/dst/verified-case.ts", {
  configFile: false,
});

parentPort.on("message", ({ index, input }) => {
  try {
    parentPort.postMessage({ index, result: verifier.verifyCase(input) });
  } catch (error) {
    const details = new Object(error);
    const reason = Reflect.get(details, "cause");
    parentPort.postMessage({
      index,
      failure: {
        message: `${String(error)}: ${String(reason)}`,
        capture: Reflect.get(details, "capture"),
        unfinished: Reflect.get(details, "unfinished"),
      },
    });
  }
});

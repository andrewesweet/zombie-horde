import os from "node:os";
import { Worker } from "node:worker_threads";

function execute(worker, index, input) {
  return new Promise((resolve, reject) => {
    const cleanup = () => {
      worker.off("message", onMessage);
      worker.off("error", onError);
      worker.off("exit", onExit);
    };
    const onMessage = (message) => {
      cleanup();
      resolve(message);
    };
    const onError = (error) => {
      cleanup();
      reject(error);
    };
    const onExit = (code) => {
      onError(new Error(`Simulation worker exited: ${String(code)}`));
    };
    worker.once("message", onMessage);
    worker.once("error", onError);
    worker.once("exit", onExit);
    worker.postMessage({ index, input });
  });
}

export async function runCases(cases, workerUrl, limit, workerData) {
  const results = Array.from({ length: cases.length });
  let next = 0;
  async function run() {
    const worker = new Worker(workerUrl, { workerData });
    try {
      while (next < cases.length) {
        const index = next;
        next += 1;
        results[index] = await execute(worker, index, cases[index]);
      }
    } finally {
      await worker.terminate();
    }
  }
  const count = Math.min(limit, os.availableParallelism(), cases.length);
  await Promise.all(Array.from({ length: count }, run));
  return results;
}

export function verifyCases(cases) {
  return runCases(cases, new URL("simulation-worker.mjs", import.meta.url), 4);
}

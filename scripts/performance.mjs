// A timing probe, kept out of npm run ci: the built game in headless Chromium
// at a quarter of the processor speed, with the road held at 200 zombies.
/* global document, WebGL2RenderingContext -- the callbacks below run in the page */
import { chromium } from "playwright";
import { preview } from "vite";

const server = await preview({ preview: { port: 4179 } });
const browser = await chromium.launch({
  // Uses the graphics chip where there is one, and reports which it used.
  args: [
    "--use-angle=gl-egl",
    "--enable-gpu",
    "--ignore-gpu-blocklist",
    "--enable-unsafe-swiftshader",
  ],
});
try {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 3,
  });
  // Counts the WebGL draw calls made inside each animation frame, and leaves
  // the counts on the document for the end of the run.
  await page.addInitScript(() => {
    let calls = 0;
    const draws = [];
    const count = {
      apply(target, self, values) {
        calls += 1;
        return Reflect.apply(target, self, values);
      },
    };
    const prototype = WebGL2RenderingContext.prototype;
    for (const name of [
      "drawArrays",
      "drawElements",
      "drawArraysInstanced",
      "drawElementsInstanced",
      "drawRangeElements",
    ]) {
      prototype[name] = new Proxy(prototype[name], count);
    }
    const request = new Proxy(globalThis.requestAnimationFrame, {
      apply: (target, self, [run]) =>
        Reflect.apply(target, self, [
          (now) => {
            calls = 0;
            run(now);
            if (calls === 0) return;
            draws.push(calls);
            document.documentElement.dataset.draws = JSON.stringify(draws);
          },
        ]),
    });
    Reflect.set(globalThis, "requestAnimationFrame", request);
  });
  const session = await page.context().newCDPSession(page);
  await session.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  await page.goto(`${server.resolvedUrls.local[0]}?perf=200`);
  // Twenty seconds of frames at 60 a second.
  await page.waitForFunction(
    () =>
      JSON.parse(document.documentElement.dataset.draws ?? "[]").length >= 1200,
    undefined,
    { timeout: 120_000 },
  );
  const result = await page.evaluate(() => {
    const times = JSON.parse(document.querySelector("#perf").dataset.frames);
    const draws = JSON.parse(document.documentElement.dataset.draws);
    const gl = document.createElement("canvas").getContext("webgl2");
    const info = gl.getExtension("WEBGL_debug_renderer_info");
    return {
      times: times.toSorted((a, b) => a - b),
      draws: Math.max(...draws),
      frames: draws.length,
      renderer: gl.getParameter(info.UNMASKED_RENDERER_WEBGL),
    };
  });
  const at = (share) =>
    result.times[Math.floor(share * (result.times.length - 1))].toFixed(2);
  console.log(`WebGL renderer: ${result.renderer}`);
  console.log(`Frames drawn: ${result.frames}`);
  console.log(
    `Main-thread time a frame (game, scene, draw submission), last ${result.times.length}: median ${at(0.5)} ms, busiest 1% ${at(0.99)} ms`,
  );
  console.log(`Most draw calls in a frame: ${result.draws}`);
  if (Number(at(0.99)) >= 8 || result.draws > 20) process.exitCode = 1;
} finally {
  await browser.close();
  await server.close();
}

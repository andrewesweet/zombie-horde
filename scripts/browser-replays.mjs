import { chromium, firefox, webkit } from "playwright";
import { preview } from "vite";

const engines = { chromium, firefox, webkit };
const name = process.argv[2];
const engine = engines[name];
if (!engine)
  throw new Error(
    "Usage: node scripts/browser-replays.mjs chromium|firefox|webkit",
  );
const server = await preview({
  preview: { host: "127.0.0.1", port: 0, strictPort: true },
});
try {
  const browser = await engine.launch();
  try {
    const page = await browser.newPage();
    const address = server.httpServer.address();
    if (!address || typeof address === "string")
      throw new Error("Preview server has no port");
    await page.goto(`http://127.0.0.1:${address.port}/?selfcheck`);
    const result = page.locator("[data-status]");
    await result.waitFor();
    const status = await result.getAttribute("data-status");
    const text = await result.textContent();
    console.log(`${name}: ${text}`);
    if (status !== "pass") throw new Error(`${name} replay check failed`);
  } finally {
    await browser.close();
  }
} finally {
  await server.close();
}

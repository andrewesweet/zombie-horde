#!/usr/bin/env node
// Drives the game as a player does. See ../SKILL.md.
import { mkdirSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { chromium } from "playwright";
import { loadConfigFromFile, preview } from "vite";
import {
  headlessJourneys,
  journeys,
  pageJourneys,
  selected,
} from "./journeys.mjs";
import { control, newSession } from "./session.mjs";

const { config } = await loadConfigFromFile(
  { command: "build", mode: "production" },
  "vite.config.ts",
);
const build = JSON.parse(config.define.__BUILD_ID__);
const viewport = { width: 360, height: 640 };
const errors = [];

function checkBuild() {
  const assets = path.join("dist", "assets");
  const isCurrent = readdirSync(assets).some((name) =>
    readFileSync(path.join(assets, name), "utf8").includes(build),
  );
  if (!isCurrent) throw new Error("dist is out of date: run npm run build");
}

async function launch() {
  checkBuild();
  const server = await preview({
    preview: { host: "127.0.0.1", port: 0, strictPort: true },
  });
  const engine = await chromium.launch();
  const { port } = server.httpServer.address();
  return {
    engine,
    address: `http://127.0.0.1:${port}/`,
    async close() {
      await engine.close();
      await server.close();
    },
  };
}

// An empty profile, so that no journey sees settings saved by another.
async function reset(browser) {
  await browser.context?.close();
  browser.context = await browser.engine.newContext({
    viewport,
    hasTouch: true,
    permissions: ["clipboard-read", "clipboard-write"],
  });
}

async function newPage(browser, query, firstSeed) {
  const page = await browser.context.newPage();
  page.on("pageerror", (error) => {
    errors.push(error);
  });
  if (firstSeed !== undefined) await page.addInitScript(control, firstSeed);
  await page.goto(`${browser.address}${query}`);
  browser.page = page;
  const protocol = await browser.context.newCDPSession(page);
  browser.touches = (type, touchPoints) =>
    protocol.send("Input.dispatchTouchEvent", { type, touchPoints });
  browser.fingers = new Map();
  return page;
}

async function checkPage(browser) {
  await reset(browser);
  const page = await newPage(browser, "?seed=8", 9);
  await page.locator("canvas[style*=width]").waitFor();
  await page.close();
  console.log(`Ready: build ${build.slice(0, 12)} at ${browser.address}`);
}

function toolsFor(browser, folder) {
  let opened = 0;
  const nextFolder = () => {
    opened += 1;
    return path.join(folder, String(opened));
  };
  return {
    browser,
    build,
    folder,
    async open(query, saved) {
      const at = { browser, folder: nextFolder(), query, build, saved };
      const session = newSession(at);
      if (browser) {
        const page = await newPage(browser, query, session.pinned);
        await page.locator("canvas[style*=width]").waitFor();
      }
      return session;
    },
    show: (query) => newPage(browser, query),
  };
}

function checkErrors() {
  if (errors.length > 0) throw errors[0];
}

async function drive(name, browser, folder) {
  mkdirSync(folder, { recursive: true });
  console.log(name);
  if (browser) await reset(browser);
  await known[name](toolsFor(browser, folder));
  checkErrors();
  console.log(`  evidence: ${folder}`);
}

const names = process.argv.slice(2).filter((name) => name !== "--headless");
const isHeadless = process.argv.includes("--headless");
const known = {
  ...journeys,
  ...(isHeadless ? headlessJourneys : pageJourneys),
};
const wanted = names[0] === "doctor" ? [] : selected(names, known);
const browser = isHeadless ? undefined : await launch();
try {
  if (browser) await checkPage(browser);
  const run = new Date().toISOString().replaceAll(/[:.]/g, "-");
  for (const name of wanted)
    await drive(name, browser, path.join("reports", "verify", run, name));
} finally {
  await browser?.close();
}

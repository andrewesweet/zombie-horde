// Plays the headless driver and the real page side by side, so that a journey
// can read the game's state, which the page's canvas does not show.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { isDeepStrictEqual } from "node:util";
import { runnerImport } from "vite";

async function load(file) {
  const { module } = await runnerImport(file, { configFile: false });
  return module;
}

const { newDriver } = await load("/src/game/driver.ts");
const { controlBot } = await load("/src/game/bot.ts");
const { seedFromLink, seedLink } = await load("/src/game/page.ts");
const { settings } = await load("/src/game/settings.ts");

export { seedLink };

const mouse = {
  move: ({ page }, { x, y }) => page.mouse.move(x, y),
  down: async ({ page }, { x, y }) => {
    await page.mouse.move(x, y);
    await page.mouse.down();
  },
  up: ({ page }) => page.mouse.up(),
};

// An input that names its pointer is a finger. Chromium wants every finger that
// is down, except in touchEnd, where it wants the one that lifts.
const touch = {
  async down({ fingers, touches }, { x, y, pointer }) {
    fingers.set(pointer, { x, y, id: pointer });
    await touches("touchStart", fingers.values().toArray());
  },
  async move({ page, fingers, touches }, { x, y, pointer }) {
    fingers.set(pointer, { x, y, id: pointer });
    await touches("touchMove", fingers.values().toArray());
    // Chromium may hold a touch move back for 200 ms.
    await page.waitForFunction((at) => globalThis.verifyMoved === at, x, {
      polling: 20,
    });
  },
  async up({ fingers, touches }, { pointer }) {
    const lifted = fingers.get(pointer);
    fingers.delete(pointer);
    await touches("touchEnd", [lifted]);
  },
};

function point(browser, input) {
  const device = "pointer" in input ? touch : mouse;
  return device[input.type](browser, input);
}

// What a person does for each input of the game.
const actions = {
  move: point,
  down: point,
  up: point,
  frames: ({ page }, { times }) =>
    page.evaluate((values) => globalThis.verifyFrames(values), times),
  keydown: ({ page }, { key }) => page.keyboard.down(key),
  keyup: ({ page }, { key }) => page.keyboard.up(key),
  // Headless Chromium keeps every tab visible, so leaving the page is the one
  // input that has to be an event.
  hide: ({ page }) =>
    page.evaluate(() => globalThis.dispatchEvent(new Event("blur"))),
};

// Runs in the page before the game: frames come only when asked for, and new
// roads take the seeds that the headless driver takes.
export function control(firstSeed) {
  const waiting = [];
  let seed = firstSeed;
  Reflect.set(globalThis, "requestAnimationFrame", (run) => {
    waiting.push(run);
  });
  const draw = (now) => {
    for (const run of waiting.splice(0)) run(now);
  };
  Reflect.set(globalThis, "verifyFrames", (times) => {
    for (const now of times) draw(now);
  });
  globalThis.addEventListener("pointermove", ({ clientX }) => {
    Reflect.set(globalThis, "verifyMoved", clientX);
  });
  crypto.getRandomValues = (values) => {
    values[0] = seed;
    seed += 1;
    return values;
  };
}

function wholePixels(input) {
  return "x" in input
    ? { ...input, x: Math.round(input.x), y: Math.round(input.y) }
    : input;
}

function frameStates(replay) {
  return replay.events.filter(({ kind }) => kind === "frame");
}

// The page also records pointer moves and resizes that change nothing.
function comparable({ seeds, options, settings: used, log, ...rest }) {
  return { seeds, options, used, log, frames: frameStates(rest) };
}

// browser is undefined for a headless session.
export function newSession({ browser, folder, query, build, saved = {} }) {
  const linked = seedFromLink(query, build);
  const firstSeed = linked.seed ?? 8;
  let nextSeed = firstSeed;
  const driver = newDriver(
    settings,
    () => {
      nextSeed += 1;
      return nextSeed - 1;
    },
    {
      traceable: new URLSearchParams(query).has("trace"),
      muted: false,
      battery: false,
      ...saved,
    },
  );
  driver.app.linkNotice = linked.notice;
  mkdirSync(folder, { recursive: true });
  const todo = [];
  let frame = 0;

  const session = {
    game: () => driver.app.game,
    app: driver.app,
    seed: firstSeed,
    // Where the page's own random seeds start.
    pinned: linked.seed === undefined ? firstSeed : firstSeed + 1,
    send(input) {
      const whole = wholePixels(input);
      driver.send(whole);
      todo.push(whole);
    },
    frames(count) {
      const times = Array.from(
        { length: count },
        (_, index) => 1000 + ((frame + index) * 1000) / 60,
      );
      for (const now of times) driver.frame(now);
      frame += count;
      todo.push({ type: "frames", times });
    },
    texts() {
      const { road, over } = driver.scene();
      return [...road.labels, ...over.labels].map(({ text }) => text);
    },
    check(isTrue, claim) {
      if (!isTrue) throw new Error(`Not true: ${claim}`);
      console.log(`  ok: ${claim}`);
    },
    sees(text) {
      const isShown = session.texts().some((value) => value.includes(text));
      session.check(isShown, `the screen says "${text}"`);
    },
    key(key) {
      session.send({ type: "keydown", key });
      session.send({ type: "keyup", key });
      session.frames(1);
    },
    tap(x, y, finger = {}) {
      session.send({ type: "down", x, y, ...finger });
      session.send({ type: "up", ...finger });
      session.frames(1);
    },
    // Taps a button where the game drew it. Commands are in src/game/scene.ts.
    press(wanted, finger) {
      const { x, y } = driver
        .scene()
        .buttons.find(({ command }) =>
          isDeepStrictEqual(command, { ...command, ...wanted }),
        );
      session.tap(x, y, finger);
    },
    // Plays with the bot until the condition holds.
    play(isDone, isSteering = true) {
      const send = (input) => {
        session.send(input);
        // The page ignores a key that is already down.
        if (input.type === "keydown") session.send({ ...input, type: "keyup" });
      };
      const last = frame + 60_000;
      while (frame < last && !isDone(session.game())) {
        controlBot({ ...driver, send }, { steers: isSteering }, frame);
        session.frames(1);
      }
      session.check(isDone(session.game()), "the bot reached the next stage");
    },
    lose() {
      session.play(({ run }) => run.phase === "over", false);
    },
    // Repeats on the page everything the headless game has done so far.
    async flush() {
      for (const item of todo.splice(0))
        if (browser) await actions[item.type](browser, item);
    },
    async shot(name) {
      await session.flush();
      const file = path.join(folder, name);
      writeFileSync(`${file}.txt`, `${session.texts().join("\n")}\n`);
      await browser?.page.screenshot({ path: `${file}.png` });
    },
    // Saves the run from the end screen. The page's copy must match the
    // headless game after every frame.
    async save() {
      const file = path.join(folder, "run.json");
      const expected = driver.record(build);
      await session.flush();
      const download = browser?.page.waitForEvent("download");
      session.press({ type: "save" });
      await session.flush();
      if (!download) {
        writeFileSync(file, JSON.stringify(expected));
        return file;
      }
      const copy = await download;
      await copy.saveAs(file);
      const actual = JSON.parse(readFileSync(file, "utf8"));
      session.check(
        isDeepStrictEqual(comparable(actual), comparable(expected)),
        `the page matched the headless game on ${frameStates(expected).length} frames`,
      );
      return file;
    },
  };
  return session;
}

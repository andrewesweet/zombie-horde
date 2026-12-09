import { createRenderer } from "../drawing/renderer.js";
import type { App } from "../game/app.js";
import { newDriver } from "../game/driver.js";
import type { Input } from "../game/input.js";
import type { Replay } from "../game/record.js";
import {
  fit,
  options,
  seedFromLink,
  seedLink,
  slowest,
  toField,
} from "../game/page.js";
import { settings } from "../game/settings.js";
import { synth } from "../sound/synth.js";

function isRemembered(key: string): boolean {
  try {
    return localStorage.getItem(key) === "yes";
  } catch {
    return false;
  }
}

function remember(app: App): void {
  try {
    localStorage.setItem("muted", app.muted ? "yes" : "no");
    localStorage.setItem("battery", app.battery ? "yes" : "no");
  } catch {
    // Private windows may refuse storage; the switches still work.
  }
}

function newSeed(): number {
  return crypto.getRandomValues(new Uint32Array(1))[0] ?? 0;
}

function save(app: App, replay: Replay): void {
  app.saveRequested = false;
  const link = document.createElement("a");
  const blob = new Blob([JSON.stringify(replay)]);
  link.href = URL.createObjectURL(blob);
  link.download = `run-${String(app.game.seed)}.json`;
  link.click();
  URL.revokeObjectURL(link.href);
}

async function copySeedLink(app: App, build: string): Promise<void> {
  const game = app.game;
  let status: string;
  try {
    await navigator.clipboard.writeText(
      seedLink(location.href, game.seed, build),
    );
    status = "Seed link copied";
  } catch {
    status = "Could not copy seed link";
  }
  if (app.game !== game) return;
  app.copyStatus = status;
  app.revision += 1;
}

function finishCopy(
  app: App,
  input: Input,
  isCancelled: boolean,
  build: string,
): void {
  if (input.type !== "up" || !app.copyRequested) return;
  app.copyRequested = false;
  if (!isCancelled) void copySeedLink(app, build);
}

function listen(
  canvas: HTMLCanvasElement,
  send: (input: Input, isCancelled?: boolean) => void,
): void {
  const point = (type: "down" | "move", event: PointerEvent) => {
    const at = { x: event.clientX, y: event.clientY };
    send({
      type,
      ...toField(at, canvas.getBoundingClientRect()),
      pointer: event.pointerId,
    });
  };
  canvas.addEventListener("pointerdown", (event) => {
    canvas.setPointerCapture(event.pointerId);
    point("down", event);
  });
  canvas.addEventListener("pointermove", (event) => {
    point("move", event);
  });
  for (const name of ["pointerup", "pointercancel"] as const) {
    canvas.addEventListener(name, (event) => {
      send({ type: "up", pointer: event.pointerId }, name === "pointercancel");
    });
  }
  for (const type of ["keydown", "keyup"] as const) {
    addEventListener(type, (event) => {
      // A held key must not skip through menus.
      if (!event.repeat) send({ type, key: event.key });
    });
  }
  for (const name of ["blur", "visibilitychange"] as const) {
    addEventListener(name, () => {
      send({ type: "hide" });
    });
  }
}

function overlay(parent: HTMLElement) {
  const box = document.createElement("pre");
  parent.append(box);
  box.id = "perf";
  const times: number[] = [];
  return (milliseconds: number, zombies: number) => {
    times.push(milliseconds);
    if (times.length > 600) times.shift();
    box.textContent = `busiest 1%: ${slowest(times).toFixed(1)} ms`;
    box.dataset["frames"] = JSON.stringify(times);
    box.dataset["zombies"] = String(zombies);
  };
}

export async function start(root: HTMLElement): Promise<void> {
  if (new URLSearchParams(location.search).has("selfcheck")) {
    const { selfcheck } = await import("./selfcheck.js");
    selfcheck(root);
    return;
  }
  const query = options(location.search);
  const build = typeof __BUILD_ID__ === "string" ? __BUILD_ID__ : "development";
  const linked = seedFromLink(location.search, build);
  let firstSeed = linked.seed;
  const nextSeed = () => {
    const seed = firstSeed ?? newSeed();
    firstSeed = undefined;
    return seed;
  };
  const driver = newDriver(settings, nextSeed, {
    traceable: query.trace,
    muted: isRemembered("muted"),
    battery: isRemembered("battery"),
  });
  const { app } = driver;
  app.linkNotice = linked.notice;
  const canvas = document.createElement("canvas");
  root.append(canvas);
  const renderer = await createRenderer(canvas);
  const audio = synth();
  const report = query.perf ? overlay(root) : undefined;
  const send = (input: Input, isCancelled = false) => {
    if (input.type === "down" || input.type === "keydown") audio.unlock();
    driver.send(input);
    remember(app);
    finishCopy(app, input, isCancelled, build);
    if (app.saveRequested) save(app, driver.record(build));
  };
  const resize = () => {
    const size = fit(innerWidth, innerHeight, devicePixelRatio);
    canvas.style.width = `${String(size.width)}px`;
    canvas.style.height = `${String(size.height)}px`;
    renderer.resize(size.scale);
    send({ type: "resize" });
  };
  const draw = (now: number) => {
    const begun = performance.now();
    if (query.stress > 0) driver.stress(query.stress);
    if (!driver.frame(now)) return;
    renderer.draw(driver.scene());
    audio.sound(driver.cues(), app.muted);
    report?.(performance.now() - begun, app.game.zombies.length);
  };
  const tick = (now: number) => {
    draw(now);
    requestAnimationFrame(tick);
  };

  listen(canvas, send);
  // Also called once as soon as it starts observing.
  new ResizeObserver(resize).observe(root);
  requestAnimationFrame(tick);
}

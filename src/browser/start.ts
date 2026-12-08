import { createRenderer } from "../drawing/renderer.js";
import { newApp, type App } from "../game/app.js";
import { handle, type Input } from "../game/input.js";
import { shouldDraw, newPace, stress } from "../game/loop.js";
import { fit, options, slowest, toField } from "../game/page.js";
import type { Scene } from "../game/scene.js";
import { settings } from "../game/settings.js";
import { view } from "../game/view.js";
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
  return (crypto.getRandomValues(new Uint32Array(1))[0] ?? 0) % 1_000_000;
}

function save(app: App): void {
  app.saveRequested = false;
  const link = document.createElement("a");
  const blob = new Blob([JSON.stringify(app.game.log)]);
  link.href = URL.createObjectURL(blob);
  link.download = `run-${String(app.game.seed)}.json`;
  link.click();
  URL.revokeObjectURL(link.href);
}

function listen(canvas: HTMLCanvasElement, send: (input: Input) => void): void {
  const point = (type: "down" | "move", event: PointerEvent) => {
    const at = { x: event.clientX, y: event.clientY };
    send({ type, ...toField(at, canvas.getBoundingClientRect()) });
  };
  canvas.addEventListener("pointerdown", (event) => {
    canvas.setPointerCapture(event.pointerId);
    point("down", event);
  });
  canvas.addEventListener("pointermove", (event) => {
    point("move", event);
  });
  for (const name of ["pointerup", "pointercancel"] as const) {
    canvas.addEventListener(name, () => {
      send({ type: "up" });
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
  return (milliseconds: number) => {
    times.push(milliseconds);
    if (times.length > 600) times.shift();
    box.textContent = `busiest 1%: ${slowest(times).toFixed(1)} ms`;
    box.dataset["frames"] = JSON.stringify(times);
  };
}

export async function start(root: HTMLElement): Promise<void> {
  const query = options(location.search);
  const app = newApp(settings, newSeed, {
    traceable: query.trace,
    muted: isRemembered("muted"),
    battery: isRemembered("battery"),
  });
  const canvas = document.createElement("canvas");
  root.append(canvas);
  const renderer = await createRenderer(canvas);
  const audio = synth();
  const report = query.perf ? overlay(root) : undefined;
  const pace = newPace();
  let scene: Scene = view(app);

  const send = (input: Input) => {
    if (input.type === "down" || input.type === "keydown") audio.unlock();
    handle(app, input, scene);
    remember(app);
    if (app.saveRequested) save(app);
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
    if (query.stress > 0) stress(app.game, query.stress);
    if (!shouldDraw(app, pace, now)) return;
    scene = view(app);
    renderer.draw(scene);
    audio.sound(app.game.cues, app.muted);
    report?.(performance.now() - begun);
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

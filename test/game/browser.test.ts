import type { Replay } from "../../src/game/record.js";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

// Intent: the thin adapters: a tap starts and draws, mute is remembered,
// hiding pauses, sprites are pooled, sounds are synthesized.
const made: {
  sprites: number;
  texts: number;
  renders: number;
  tones: number;
  labels: { text: string; visible: boolean }[];
} = { sprites: 0, texts: 0, renders: 0, tones: 0, labels: [] };

vi.mock("pixi.js", () => {
  class Node {
    visible = true;
    alpha = 1;
    tint = "";
    text = "";
    texture: unknown;
    style: Record<string, unknown> = {};
    position = { set: vi.fn() };
    scale = { set: vi.fn() };
    anchor = { set: vi.fn() };
    setSize = vi.fn();
    addChild<T>(child: T): T {
      return child;
    }
  }
  class Sprite extends Node {
    constructor() {
      super();
      made.sprites += 1;
    }
  }
  class Text extends Node {
    constructor() {
      super();
      made.texts += 1;
      made.labels.push(this);
    }
  }
  class Graphics {
    circle = () => this;
    fill = () => this;
    stroke = () => this;
  }
  class WebGLRenderer {
    init = () => Promise.resolve();
    resize = vi.fn();
    generateTexture = () => ({});
    render = () => {
      made.renders += 1;
    };
  }
  return {
    Container: Node,
    Graphics,
    Sprite,
    BitmapText: Text,
    Texture: { WHITE: {} },
    WebGLRenderer,
  };
});

function fakePage() {
  type Listener = (event: object) => void;
  const listeners = new Map<string, Listener>();
  const listen = (name: string, listener: Listener) => {
    listeners.set(name, listener);
  };
  const stored = new Map([["muted", "no"]]);
  const frames: ((now: number) => void)[] = [];
  const downloads: string[] = [];
  const element = () => ({
    style: {} as Record<string, string>,
    dataset: {} as Record<string, string>,
    textContent: "",
    href: "",
    download: "",
    append: vi.fn(),
    addEventListener: listen,
    setPointerCapture: vi.fn(),
    getBoundingClientRect: () => ({
      left: 0,
      top: 0,
      width: 360,
      height: 640,
    }),
    click(this: { download: string }) {
      downloads.push(this.download);
    },
  });
  const parameter = {
    setValueAtTime: vi.fn(),
    exponentialRampToValueAtTime: vi.fn(),
  };
  class AudioContext {
    currentTime = 0;
    destination = {};
    createGain = () => ({ gain: parameter, connect: vi.fn() });
    createOscillator = () => ({
      frequency: parameter,
      connect: (to: object) => ({ ...to, connect: vi.fn() }),
      start: () => {
        made.tones += 1;
      },
      stop: vi.fn(),
    });
  }
  // A fixed road, so that every run of the test covers the same code.
  vi.stubGlobal("crypto", {
    getRandomValues: (values: Uint32Array) => values.fill(7),
  });
  vi.stubGlobal("AudioContext", AudioContext);
  vi.stubGlobal("document", { createElement: element });
  vi.stubGlobal("addEventListener", listen);
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => stored.get(key),
    setItem: (key: string, value: string) => stored.set(key, value),
  });
  vi.stubGlobal("location", { search: "?trace&perf" });
  vi.stubGlobal("innerWidth", 360);
  vi.stubGlobal("innerHeight", 640);
  vi.stubGlobal("devicePixelRatio", 3);
  vi.stubGlobal("requestAnimationFrame", (run: (now: number) => void) => {
    frames.push(run);
  });
  vi.stubGlobal(
    "ResizeObserver",
    class {
      readonly observe: () => void;
      constructor(resized: () => void) {
        this.observe = resized;
      }
    },
  );
  let now = 1000;
  return {
    root: element() as unknown as HTMLElement,
    stored,
    downloads,
    emit: (name: string, event: object = {}) => {
      listeners.get(name)?.(event);
    },
    refresh: () => {
      now += 17;
      frames.shift()?.(now);
    },
  };
}

beforeEach(() => {
  Object.assign(made, {
    sprites: 0,
    texts: 0,
    renders: 0,
    tones: 0,
    labels: [],
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

function words(): string[] {
  return made.labels
    .filter((label) => label.visible)
    .map((label) => label.text);
}

function tap(page: ReturnType<typeof fakePage>, x: number, y: number) {
  page.emit("pointerdown", { clientX: x, clientY: y, pointerId: 1 });
  page.emit("pointerup", { pointerId: 1 });
}

it("boots, draws a still title once, then plays on a tap", async () => {
  const page = fakePage();
  const { start } = await import("../../src/browser/start.js");
  await start(page.root);
  page.refresh();
  page.refresh();
  expect(made.renders).toBe(1);
  tap(page, 95, 540);
  expect(page.stored.get("muted")).toBe("yes");
  tap(page, 95, 540);
  expect(page.stored.get("muted")).toBe("no");
  tap(page, 180, 460);
  page.emit("pointermove", { clientX: 200, clientY: 460 });
  page.emit("keydown", { key: "a", repeat: false });
  page.emit("keyup", { key: "a", repeat: true });
  for (let count = 0; count < 60; count += 1) page.refresh();
  expect(made.renders).toBeGreaterThan(50);
  expect(made.tones).toBeGreaterThan(0);
  const pooled = made.sprites + made.texts;
  for (let count = 0; count < 5; count += 1) page.refresh();
  expect(made.sprites + made.texts).toBeLessThan(pooled + 30);
  page.emit("visibilitychange");
  page.refresh();
  const paused = made.renders;
  page.refresh();
  expect(made.renders).toBe(paused);
});

it("saves the run's log from the end screen and remembers mute", async () => {
  const page = fakePage();
  page.stored.set("muted", "yes");
  const { start } = await import("../../src/browser/start.js");
  await start(page.root);
  const saved = vi.spyOn(URL, "createObjectURL");
  tap(page, 180, 460);
  page.emit("pointerdown", { clientX: 180, clientY: 300, pointerId: 7 });
  page.emit("pointermove", { clientX: 180, clientY: 300, pointerId: 8 });
  page.emit("pointerup", { pointerId: 7 });
  // Never steering loses within five minutes of play.
  for (
    let count = 0;
    count < 20_000 && page.downloads.length === 0;
    count += 1
  ) {
    page.refresh();
    if (count % 500 !== 499) {
      continue;
    }

    page.emit("keydown", { key: "Enter", repeat: false });
    tap(page, 180, 490);
  }
  expect(page.downloads[0]).toMatch(/^run-\d+\.json$/);
  expect(made.tones).toBe(0);
  const log = await (saved.mock.calls[0]?.[0] as Blob).text();
  const { events } = JSON.parse(log) as Replay;
  const fingers = events.flatMap((event) =>
    event.kind === "input" && "pointer" in event.input
      ? [[event.input.type, event.input.pointer]]
      : [],
  );
  expect(fingers.slice(2, 5)).toEqual([
    ["down", 7],
    ["move", 8],
    ["up", 7],
  ]);
}, 60_000);

// Intent: approved seed links open once, warn for old builds, and copy on touch release.
it("opens a linked seed, copies it, and uses a fresh seed for a new road", async () => {
  const page = fakePage();
  vi.stubGlobal("location", {
    search: "?seed=42&build=old",
    href: "https://example.com/game/?seed=42&build=old",
  });
  const writeText = vi.fn().mockResolvedValue(undefined);
  vi.stubGlobal("navigator", { clipboard: { writeText } });
  const { start } = await import("../../src/browser/start.js");
  await start(page.root);
  page.refresh();

  expect(words()).toContain("Different build: this run may differ");
  expect(words().some((text) => text.includes("seed 42"))).toBe(true);
  tap(page, 180, 460);
  const reachEnd = () => {
    for (let count = 0; count < 20_000; count += 1) {
      page.refresh();
      if (words().includes("Copy seed link")) return;
      if (count % 500 === 499)
        page.emit("keydown", { key: "Enter", repeat: false });
    }
    throw new Error("Run did not reach the end screen");
  };
  reachEnd();
  expect(words()[words().indexOf("Seed") + 1]).toBe("42");
  page.emit("pointerdown", { clientX: 180, clientY: 550, pointerId: 1 });
  expect(writeText).not.toHaveBeenCalled();
  page.emit("pointercancel");
  expect(writeText).not.toHaveBeenCalled();
  page.emit("pointerdown", { clientX: 180, clientY: 550, pointerId: 2 });
  page.emit("pointerup");
  await Promise.resolve();
  page.refresh();
  expect(writeText).toHaveBeenCalledWith(
    "https://example.com/game/?seed=42&build=development",
  );
  expect(words()).toContain("Seed link copied");
  writeText.mockRejectedValueOnce(new Error("Clipboard refused"));
  tap(page, 180, 550);
  await Promise.resolve();
  page.refresh();
  expect(words()).toContain("Could not copy seed link");
  vi.stubGlobal("crypto", {
    getRandomValues: (values: Uint32Array) => values.fill(3_141_592_653),
  });
  page.emit("keydown", { key: "n", repeat: false });
  reachEnd();
  expect(words()[words().indexOf("Seed") + 1]).toBe("3141592653");
}, 60_000);

import { expect, it } from "vitest";
import { heldWay, type App } from "../../src/game/app.js";
import { handle, type Input } from "../../src/game/input.js";
import { frameCap, newPace, shouldDraw, stress } from "../../src/game/loop.js";
import { medals } from "../../src/game/medals.js";
import { fit, options, slowest, toField } from "../../src/game/page.js";
import { step } from "../../src/game/sim.js";
import { due, tones } from "../../src/game/sounds.js";
import type { Cue } from "../../src/game/state.js";
import { view } from "../../src/game/view.js";
import { clockText } from "../../src/game/view-screens.js";
import { app } from "./support.js";

function send(game: App, input: Input): void {
  handle(game, input, view(game));
}

function words(game: App): string[] {
  const scene = view(game);
  return [...scene.road.labels, ...scene.over.labels].map(({ text }) => text);
}

function key(game: App, name: string): void {
  send(game, { type: "keydown", key: name });
}

// Intent: "one tap, click or key starts".
it.each<Input>([
  { type: "down", x: 10, y: 300 },
  { type: "keydown", key: "x" },
])("starts on one $type", (input) => {
  const game = app();
  send(game, input);
  expect(game.game.run).toMatchObject({ phase: "section", section: 1 });
});

// Intent: "drag, arrows or A and D steer".
it.each([
  ["ArrowLeft", -1],
  ["a", -1],
  ["ArrowRight", 1],
  ["D", 1],
])("steers with %s while it is held", (name, side) => {
  const game = app();
  key(game, "x");
  key(game, name);
  expect(heldWay(game)).toBe(side);
  send(game, { type: "keyup", key: name });
  expect(heldWay(game)).toBe(0);
});

// Intent: each side has two keys, and either one steers for as long as it is down.
it.each([
  ["ArrowLeft", "a", -1],
  ["a", "ArrowLeft", -1],
  ["ArrowRight", "d", 1],
  ["d", "ArrowRight", 1],
])("keeps steering with %s after %s is let go", (kept, tapped, side) => {
  const game = app();
  key(game, "x");
  key(game, kept);
  key(game, tapped);
  send(game, { type: "keyup", key: tapped });
  expect(heldWay(game)).toBe(side);
  send(game, { type: "keyup", key: kept });
  expect(heldWay(game)).toBe(0);
});

// Shift or Caps Lock can change the letter while the key is down.
it("stops when a letter key comes up in the other case", () => {
  const game = app();
  key(game, "x");
  key(game, "a");
  send(game, { type: "keyup", key: "A" });
  expect(heldWay(game)).toBe(0);
});

it("steers by dragging and stops when the finger lifts", () => {
  const game = app();
  key(game, "x");
  send(game, { type: "down", x: 100, y: 400 });
  send(game, { type: "move", x: 150, y: 400 });
  expect(game.game.target).toBe(250);
  send(game, { type: "up" });
  send(game, { type: "move", x: 300, y: 400 });
  expect(game.game.target).toBe(250);
});

// Intent: a player steers with one thumb and throws with the other.
it("keeps steering with the first finger while another taps", () => {
  const game = app();
  key(game, "x");
  send(game, { type: "down", x: 100, y: 400, pointer: 1 });
  send(game, { type: "move", x: 150, y: 400, pointer: 1 });
  send(game, { type: "down", x: 328, y: 611, pointer: 2 });
  expect(game.game.grenadeWait).toBeGreaterThan(0);
  send(game, { type: "move", x: 330, y: 611, pointer: 2 });
  expect(game.game.target).toBe(250);
  send(game, { type: "up", pointer: 2 });
  send(game, { type: "down", x: 300, y: 400, pointer: 3 });
  send(game, { type: "move", x: 100, y: 400, pointer: 1 });
  expect(game.game.target).toBe(180);
  send(game, { type: "up", pointer: 1 });
  expect(game.drag).toBeUndefined();
});

// Intent: iOS can lose the lift of a finger that touched the edge of the screen,
// and that finger must not stop steering for the rest of the run.
it("lets a new finger steer when the steering finger has not moved", () => {
  const game = app();
  key(game, "x");
  send(game, { type: "down", x: 31, y: 400, pointer: 1 });
  send(game, { type: "move", x: 31, y: 410, pointer: 1 });
  send(game, { type: "down", x: 100, y: 400, pointer: 2 });
  send(game, { type: "move", x: 150, y: 400, pointer: 2 });
  expect(game.game.target).toBe(250);
  send(game, { type: "move", x: 300, y: 400, pointer: 1 });
  expect(game.game.target).toBe(250);
  send(game, { type: "up", pointer: 1 });
  send(game, { type: "move", x: 160, y: 400, pointer: 2 });
  expect(game.game.target).toBe(264);
});

// The finger may lift where the page cannot see it, so nothing may wait for it.
it("lets a new finger steer after the page was hidden on any screen", () => {
  const game = app();
  key(game, "x");
  send(game, { type: "down", x: 100, y: 400, pointer: 1 });
  game.game.run = { ...game.game.run, phase: "over" };
  send(game, { type: "hide" });
  expect(game.drag).toBeUndefined();
});

it.each(["r", "n"])(
  "starts a run with %s from the middle of the road",
  (name) => {
    const game = app();
    key(game, "x");
    send(game, { type: "down", x: 180, y: 400, pointer: 1 });
    send(game, { type: "move", x: 110, y: 400, pointer: 1 });
    game.game.run = { ...game.game.run, phase: "over" };
    key(game, name);
    send(game, { type: "move", x: 111, y: 400, pointer: 1 });
    expect(game.game.target).toBe(180);
  },
);

// A key held through a restart once counted as held while the squad stood still,
// and the opposite key then did nothing.
it.each(["r", "n"])("steers again after a key is held through %s", (name) => {
  const game = app();
  key(game, "x");
  key(game, "ArrowLeft");
  game.game.run = { ...game.game.run, phase: "over" };
  key(game, name);
  expect(game.held.size).toBe(0);
  key(game, "ArrowRight");
  expect(heldWay(game)).toBe(1);
});

// Intent: "pause when hidden".
it("pauses when hidden and resumes on a tap or key", () => {
  const game = app();
  send(game, { type: "hide" });
  expect(game.paused).toBe(false);
  key(game, "x");
  send(game, { type: "hide" });
  expect(game.paused).toBe(true);
  expect(words(game)).toContain("Paused");
  key(game, "x");
  expect(game.paused).toBe(false);
  key(game, "Escape");
  send(game, { type: "down", x: 180, y: 200 });
  expect(game.paused).toBe(false);
});

it("pauses, throws and switches from buttons on screen", () => {
  const game = app();
  send(game, { type: "down", x: 95, y: 540 });
  expect(game.muted).toBe(true);
  send(game, { type: "down", x: 265, y: 540 });
  expect(game.battery).toBe(true);
  expect(game.game.run.phase).toBe("title");
  key(game, "x");
  send(game, { type: "down", x: 328, y: 611 });
  expect(game.game.grenadeWait).toBeGreaterThan(0);
  send(game, { type: "down", x: 336, y: 18 });
  expect(game.paused).toBe(true);
});

it("throws a grenade with Space", () => {
  const game = app();
  key(game, "x");
  key(game, " ");
  expect(game.game.grenadeWait).toBe(8);
});

// Intent: "after each section pick 1 of 3 perks then 1 of 2 roads", and "show
// who is in the squad and what each does".
it("picks a perk and then a road by keys or taps", () => {
  const game = app();
  key(game, "x");
  game.game.run = { ...game.game.run, phase: "pick" };
  game.game.perks = ["scatter", "fire", "gren"];
  expect(words(game)).toEqual(
    expect.arrayContaining([
      "Scatter",
      "Incendiary",
      "Grenadier",
      "Mara, Rifle",
      "Shots pierce one zombie",
    ]),
  );
  key(game, "ArrowRight");
  key(game, "ArrowLeft");
  key(game, "ArrowDown");
  key(game, "Enter");
  expect(game.game.levels).toEqual({ fire: 1 });
  expect(game.game.run.phase).toBe("road");
  expect(game.game.forks).toHaveLength(2);
  const chosen = game.game.forks[1];
  send(game, { type: "down", x: 180, y: 194 });
  expect(game.game.fork).toBe(chosen);
  expect(game.game.run).toMatchObject({ phase: "section", section: 2 });
});

// Intent: "end screen: score, kills, clean sections, time, seed; restart same
// road or new road", and ?trace offers the log.
it("shows the result and restarts on the same or a new road", () => {
  const game = app();
  key(game, "x");
  const { seed } = game.game;
  game.game.run = { ...game.game.run, phase: "over", squad: 0 };
  expect(words(game)).toEqual(
    expect.arrayContaining([
      "Squad lost",
      "Score",
      "Kills",
      "Clean sections",
      "Time",
      "Seed",
      String(seed),
    ]),
  );
  expect(words(game)).not.toContain("Save run log");
  key(game, "r");
  expect(game.game.seed).toBe(seed);
  expect(game.game.run).toMatchObject({ phase: "section", score: 0 });
  game.game.run = { ...game.game.run, phase: "win" };
  expect(words(game)).toContain("Run complete");
  key(game, "n");
  expect(game.game.seed).not.toBe(seed);
});

it("offers the run's log when asked for", () => {
  const game = { ...app(), traceable: true };
  game.game.run = { ...game.game.run, phase: "over" };
  expect(words(game)).toContain("Save run log");
  send(game, { type: "down", x: 180, y: 490 });
  expect(game.saveRequested).toBe(true);
});

it("awards medals for what the run did", () => {
  const { game } = app();
  expect(medals(game)).toEqual([]);
  game.run = { ...game.run, phase: "win" };
  game.clean = 3;
  game.kills = 500;
  expect(medals(game)).toEqual(["Road cleared", "Untouched", "Exterminator"]);
  expect(clockText(605.9)).toBe("10:05");
});

function drawnIn(game: App, hertz: number, seconds: number): number {
  const pace = newPace();
  let drawn = 0;
  for (let tick = 0; tick < hertz * seconds; tick += 1) {
    if (shouldDraw(game, pace, 1000 + (tick * 1000) / hertz)) drawn += 1;
  }
  return drawn;
}

// Intent: "at most frameCap_fps frames a second (also on 120 Hz screens), a
// Battery saver switch (30)".
it.each([60, 90, 120, 144])("draws at most the cap on %i Hz", (hertz) => {
  const game = app();
  key(game, "x");
  expect(drawnIn(game, hertz, 2)).toBeLessThanOrEqual(121);
  expect(drawnIn(game, hertz, 2)).toBeGreaterThanOrEqual(89);
  game.battery = true;
  expect(frameCap(game)).toBe(30);
  expect(drawnIn(game, hertz, 2)).toBeLessThanOrEqual(61);
});

// Intent: "nothing drawn on unchanged title/pick/end/pause screens".
it("draws a still screen once, and again only after input", () => {
  const game = app();
  const pace = newPace();
  expect(shouldDraw(game, pace, 1000)).toBe(true);
  expect(shouldDraw(game, pace, 1017)).toBe(false);
  send(game, { type: "resize" });
  expect(shouldDraw(game, pace, 1034)).toBe(true);
  expect(shouldDraw(game, pace, 1051)).toBe(false);
});

it("draws the screen that follows the end of a fight", () => {
  const game = app();
  key(game, "x");
  const pace = newPace();
  shouldDraw(game, pace, 1000);
  game.game.squad = [];
  expect(shouldDraw(game, pace, 1017)).toBe(true);
  expect(game.game.run.phase).toBe("over");
  expect(shouldDraw(game, pace, 1034)).toBe(true);
  expect(shouldDraw(game, pace, 1051)).toBe(false);
});

// Intent: "same play speed at 30 fps".
it("plays as fast at 30 frames a second as at 60", () => {
  const times = [false, true].map((battery) => {
    const game = app();
    key(game, "x");
    game.battery = battery;
    drawnIn(game, 60, 3);
    return game.game.time;
  });
  for (const time of times) expect(time).toBeCloseTo(3, 1);
});

// Intent: "at most 2 device pixels per point"; readable at 360 px wide.
it("fits the field and caps the pixel density", () => {
  expect(fit(360, 800, 3)).toEqual({ width: 360, height: 640, scale: 2 });
  expect(fit(720, 640, 1)).toEqual({ width: 360, height: 640, scale: 1 });
  const box = { left: 10, top: 20, width: 720, height: 1280 };
  expect(toField({ x: 370, y: 660 }, box)).toEqual({ x: 180, y: 320 });
});

it("reads ?trace and ?perf, and holds the road full for the speed check", () => {
  expect(options("")).toEqual({ trace: false, perf: false, stress: 0 });
  expect(options("?trace&perf")).toEqual({
    trace: true,
    perf: true,
    stress: 0,
  });
  expect(options("?perf=200").stress).toBe(200);
  const { game } = app();
  for (let tick = 0; tick < 600; tick += 1) {
    stress(game, 200);
    step(game, 1 / 60, 0);
  }
  expect(game.run.phase).toBe("section");
  expect(game.zombies.length).toBeGreaterThan(190);
  expect(slowest([])).toBe(0);
  expect(slowest(Array.from({ length: 101 }, (_, index) => 100 - index))).toBe(
    99,
  );
});

// Intent: synthesized sounds with a mute; volleys must not pile up.
it("sounds each cue no faster than its gap, and none when muted", () => {
  const last = new Map<Cue, number>();
  const cues = () => new Set<Cue>(["shot"]);
  expect(due(cues(), last, 0, false)).toEqual([tones.shot]);
  expect(due(cues(), last, 0.05, false)).toEqual([]);
  expect(due(cues(), last, 0.2, false)).toEqual([tones.shot]);
  const muted = cues();
  expect(due(muted, last, 9, true)).toEqual([]);
  expect(muted.size).toBe(0);
});

// Intent: the card's gate rows: the number and what it is, readable before the
// squad reaches it; the deal names its price in whole soldiers.
it.each([
  ["men", -1, "−1", "soldier"],
  ["men", 2, "+2", "soldiers"],
  ["power", 12, "+12%", "firepower"],
  ["power", -4, "−4%", "firepower"],
  ["deal", 60, "−1 soldier", "+60% firepower"],
] as const)("labels a %s gate of %i", (kind, value, big, small) => {
  const game = app();
  key(game, "x");
  const gate = { kind, value, step: 0, most: value, progress: 0 };
  game.game.rows = [{ y: 100, used: false, gates: [gate] }];
  expect(words(game)).toEqual(expect.arrayContaining([big, small]));
});

// Intent: ZOH-7's plan: crates, barrels and burning wrecks are on the road,
// and the player sees what a crate or a dropped reward gives.
it("draws crates, barrels, wrecks and drops with what they give", () => {
  const game = app();
  key(game, "x");
  const bare = view(game).road.shapes.length;
  game.game.wrecks.push({ x: 40, y: 100, width: 80, wait: 0 });
  game.game.crates.push({ x: 180, y: 200, health: 21.4, reward: "power" });
  game.game.barrels.push({ x: 250, y: 200, health: 5 });
  game.game.drops.push({ x: 90, y: 300, reward: "men" });
  expect(view(game).road.shapes).toHaveLength(bare + 6);
  expect(words(game)).toEqual(
    expect.arrayContaining(["22", "+10% power", "+1 soldier"]),
  );
});

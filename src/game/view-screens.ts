import { level, synergyPairs, type PerkId } from "../core/perks.js";
import { lastSection } from "../core/run.js";
import type { App } from "./app.js";
import { forkCards, perkCards, synergyCards } from "./catalog.js";
import { medals } from "./medals.js";
import { box, disc, text, type Command, type Scene } from "./scene.js";
import { perkGain } from "./sim.js";
import { character } from "./squad.js";
import { field, type Game } from "./state.js";

const middle = field.width / 2;

function button(
  scene: Scene,
  command: Command,
  rect: { x: number; y: number; w: number; h: number },
  isSelected = false,
): void {
  const { x, y, w, h } = rect;
  box(scene.over, x, y, w, h, isSelected ? "#7fb2ff" : "#454b55");
  box(scene.over, x, y, w - 4, h - 4, isSelected ? "#2d3a52" : "#20242b");
  scene.buttons.push({ ...rect, command });
}

function labelled(
  scene: Scene,
  command: Command,
  value: string,
  rect: { x: number; y: number; w: number; h: number },
  isSelected = false,
): void {
  button(scene, command, rect, isSelected);
  text(scene.over, value, rect.x, rect.y, 14);
}

function dim(scene: Scene, alpha: number): void {
  const { width, height } = field;
  box(scene.over, width / 2, height / 2, width, height, "#060806", alpha);
}

// Who is in the squad and what each does.
function squadList(scene: Scene, game: Game, top: number): void {
  text(scene.over, "Your squad", 20, top, 12, "#9aa3ad", 0);
  for (const [index, { name }] of game.squad.entries()) {
    const { gun, skill, color } = character(name);
    const y = top + 22 + 24 * index;
    disc(scene.over, 26, y, 7, color);
    text(scene.over, `${name}, ${gun}`, 40, y, 12, "#ffffff", 0);
    text(scene.over, skill, 340, y, 10, "#cfd6de", 1);
  }
}

function toggles(scene: Scene, app: App, y: number): void {
  const sound = app.muted ? "Sound: off" : "Sound: on";
  const saver = app.battery ? "Battery saver: on" : "Battery saver: off";
  labelled(scene, { type: "mute" }, sound, { x: 95, y, w: 150, h: 40 });
  labelled(scene, { type: "battery" }, saver, { x: 265, y, w: 150, h: 40 });
}

const help = [
  "Your squad fires on its own.",
  "Drag, or hold ← → / A D, to steer.",
  "Shoot a gate to raise its number,",
  "then drive through the one you want.",
  "Space or the round button throws a grenade.",
];

function title(scene: Scene, app: App): void {
  dim(scene, 1);
  text(scene.over, "ZOMBIE HORDE", middle, 80, 30);
  for (const [index, line] of help.entries()) {
    text(scene.over, line, middle, 130 + 20 * index, 13, "#d5dbe2");
  }
  if (app.linkNotice)
    text(scene.over, app.linkNotice, middle, 245, 11, "#ffd166");
  squadList(scene, app.game, 260);
  labelled(
    scene,
    { type: "start" },
    "Tap or press a key to start",
    { x: middle, y: 460, w: 260, h: 52 },
    true,
  );
  toggles(scene, app, 540);
  const about = `${String(lastSection)} sections, bosses after 3, 6 and ${String(lastSection)} · seed ${String(app.game.seed)}`;
  text(scene.over, about, middle, 600, 11, "#9aa3ad");
}

function completes(game: Game, id: PerkId): string {
  const found = Object.entries(synergyPairs).find(([, pair]) => {
    const other = pair.find((perk) => perk !== id);
    const isPart = pair.some((perk) => perk === id);
    return isPart && other !== undefined && level(game.levels, other) > 0;
  });
  return !found || level(game.levels, id) > 0
    ? ""
    : `★ ${synergyCards[found[0] as keyof typeof synergyCards][0]}`;
}

function rank(game: Game, id: PerkId): string {
  const now = level(game.levels, id);
  const then = Math.min(3, now + perkGain(game));
  return now === 0 ? "new" : `level ${String(now)} → ${String(then)}`;
}

function card(
  scene: Scene,
  app: App,
  index: number,
  lines: readonly [string, string, string, string],
): void {
  const y = 112 + 82 * index;
  const rect = { x: middle, y, w: 320, h: 74 };
  button(scene, { type: "choose", index }, rect, index === app.selected);
  const [name, body, tag, extra] = lines;
  text(scene.over, name, 32, y - 18, 16, "#ffffff", 0);
  text(scene.over, body, 32, y + 5, 12, "#d5dbe2", 0);
  text(scene.over, tag, 328, y - 18, 11, "#9aa3ad", 1);
  text(scene.over, extra, 32, y + 24, 11, "#ffd166", 0);
}

function pick(scene: Scene, app: App): void {
  const { game } = app;
  dim(scene, 1);
  const done = `Section ${String(game.run.section)} cleared: pick a perk`;
  text(scene.over, done, middle, 44, 16);
  for (const [index, id] of game.perks.entries()) {
    const [name, body] = perkCards[id];
    card(scene, app, index, [name, body, rank(game, id), completes(game, id)]);
  }
  squadList(scene, game, 460);
}

function fork(scene: Scene, app: App): void {
  const { game } = app;
  dim(scene, 1);
  const next = `Pick the road for section ${String(game.run.section + 1)}`;
  text(scene.over, next, middle, 44, 16);
  for (const [index, id] of game.forks.entries()) {
    const [name, body, reward] = forkCards[id];
    card(scene, app, index, [name, body, "", `Reward: ${reward}`]);
  }
  squadList(scene, game, 460);
}

export function clockText(seconds: number): string {
  const whole = Math.floor(seconds);
  const rest = String(whole % 60).padStart(2, "0");
  return `${String(Math.floor(whole / 60))}:${rest}`;
}

function stats(game: Game): [string, string][] {
  return [
    ["Score", String(game.run.score)],
    ["Kills", String(game.kills)],
    ["Clean sections", String(game.clean)],
    ["Time", clockText(game.time)],
    ["Seed", String(game.seed)],
    ["Medals", medals(game).join(", ") || "none"],
  ];
}

function end(scene: Scene, app: App): void {
  const { game } = app;
  const isWon = game.run.phase === "win";
  dim(scene, 1);
  const head = isWon ? "Run complete" : "Squad lost";
  text(scene.over, head, middle, 90, 28, isWon ? "#5fd08a" : "#ff6b6b");
  const where = `Section ${String(game.run.section)} of ${String(lastSection)}`;
  text(scene.over, where, middle, 124, 13, "#cfd6de");
  for (const [index, [name, value]] of stats(game).entries()) {
    const y = 180 + 30 * index;
    text(scene.over, name, 40, y, 14, "#9aa3ad", 0);
    text(scene.over, value, 320, y, index === 5 ? 11 : 14, "#ffffff", 1);
  }
  const same = { type: "again", isSameRoad: true } as const;
  const other = { type: "again", isSameRoad: false } as const;
  const left = { x: 95, y: 420, w: 150, h: 48 };
  const right = { x: 265, y: 420, w: 150, h: 48 };
  labelled(scene, same, "Same road (R)", left);
  labelled(scene, other, "New road (N)", right, true);
  labelled(scene, { type: "copy" }, "Copy seed link", {
    x: middle,
    y: 550,
    w: 200,
    h: 44,
  });
  if (app.copyStatus)
    text(scene.over, app.copyStatus, middle, 585, 11, "#ffd166");
  if (!app.traceable) return;
  const save = { x: middle, y: 490, w: 200, h: 44 };
  labelled(scene, { type: "save" }, "Save run log", save);
}

function pause(scene: Scene, app: App): void {
  dim(scene, 0.8);
  text(scene.over, "Paused", middle, 120, 28);
  const resume = { x: middle, y: 200, w: 220, h: 52 };
  labelled(scene, { type: "resume" }, "Resume", resume, true);
  squadList(scene, app.game, 270);
  toggles(scene, app, 470);
}

export function drawScreen(scene: Scene, app: App): void {
  const { phase } = app.game.run;
  if (app.paused) pause(scene, app);
  else
    switch (phase) {
      case "title": {
        title(scene, app);
        break;
      }
      case "pick": {
        pick(scene, app);
        break;
      }
      case "road": {
        fork(scene, app);
        break;
      }
      case "over":
      case "win": {
        end(scene, app);
        break;
      }
      // No default
    }
}

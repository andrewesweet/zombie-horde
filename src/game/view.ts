import { level, perkIds } from "../core/perks.js";
import { lastSection } from "../core/run.js";
import type { App } from "./app.js";
import { balance } from "./balance.js";
import { perkCards } from "./catalog.js";
import { box, disc, emptyScene, ring, text, type Scene } from "./scene.js";
import { isFighting } from "./sim.js";
import { character } from "./squad.js";
import { field, type Game } from "./state.js";
import { drawBossBar, drawRoad } from "./view-road.js";
import { drawScreen } from "./view-screens.js";

export const grenadeButton = { x: 328, y: 582, radius: 27 } as const;

function topBar(scene: Scene, game: Game): void {
  const { over } = scene;
  box(over, 180, 18, 360, 36, "#0a0c0a", 0.8);
  const section = `Section ${String(game.run.section)}/${String(lastSection)}`;
  text(over, section, 8, 18, 13, "#ffffff", 0);
  const share =
    game.run.phase === "boss"
      ? 1
      : Math.min(1, game.clock / game.settings.sectionLength_s);
  box(over, 150, 18, 90, 6, "#3a3d42");
  box(over, 105 + 45 * share, 18, 90 * share, 6, "#7fb2ff");
  text(over, String(game.run.score), 300, 18, 13, "#ffd166", 1);
  text(over, "II", 336, 18, 16);
  scene.buttons.push({
    x: 336,
    y: 18,
    w: 44,
    h: 36,
    command: { type: "pause" },
  });
}

function perkList(scene: Scene, game: Game): void {
  const owned = perkIds.filter((id) => level(game.levels, id) > 0);
  for (const [index, id] of owned.entries()) {
    const x = 20 + 34 * (index % 10);
    const y = 46 + 18 * Math.floor(index / 10);
    const short = `${perkCards[id][0].slice(0, 3)}${String(level(game.levels, id))}`;
    box(scene.over, x, y, 31, 15, "#e8a33d", 0.9);
    text(scene.over, short, x, y, 9, "#111111");
  }
}

// Names, guns and health of the living, along the bottom.
function squadBar(scene: Scene, game: Game): void {
  for (const [index, member] of game.squad.entries()) {
    const { color, gun, name } = character(member.name);
    const x = 31 + 59 * index;
    box(scene.over, x, 618, 56, 36, "#0a0c0a", 0.85);
    text(scene.over, name, x, 609, 11, color);
    text(scene.over, gun.replace("Machine gun", "MG"), x, 622, 9, "#cfd6de");
    const share = Math.max(0, member.health / balance.soldierHealth);
    box(scene.over, x, 632, 48 * share, 3, "#5fd08a");
  }
}

function skill(scene: Scene, game: Game): void {
  const { x, y, radius } = grenadeButton;
  const wait = game.grenadeWait / game.settings.grenadeCooldown_s;
  disc(scene.over, x, y, radius, "#0a0c0a", 0.75);
  disc(scene.over, x, y, radius * (1 - wait), "#ffd166", 0.35);
  ring(scene.over, x, y, radius, wait > 0 ? "#555555" : "#ffd166");
  text(scene.over, "Grenade", x, y, 10);
  scene.buttons.push({
    x,
    y,
    w: 2 * radius,
    h: 2 * radius,
    command: { type: "grenade" },
  });
}

function banner(scene: Scene, game: Game): void {
  if (!game.banner) return;
  box(scene.over, field.width / 2, 250, field.width, 32, "#0a0c0a", 0.8);
  text(scene.over, game.banner.text, field.width / 2, 250, 13);
}

function hud(scene: Scene, game: Game): void {
  topBar(scene, game);
  drawBossBar(scene.over, game);
  perkList(scene, game);
  squadBar(scene, game);
  skill(scene, game);
  banner(scene, game);
}

export function view(app: App): Scene {
  const scene = emptyScene();
  drawRoad(scene.road, app.game);
  if (isFighting(app.game) && !app.paused) hud(scene, app.game);
  else drawScreen(scene, app);
  return scene;
}

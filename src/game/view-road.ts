import { dealCost, type Gate } from "../core/gates.js";
import { balance } from "./balance.js";
import { enemies, type EnemyKind } from "./catalog.js";
import { bossRadius, tough } from "./combat.js";
import { box, disc, ring, text, type Layer } from "./scene.js";
import { character, position, soldierRadius } from "./squad.js";
import {
  field,
  type Game,
  type GateRow,
  type Reward,
  type Zombie,
} from "./state.js";

const middle = field.width / 2;
const roadWidth = field.right - field.left;

function ground(layer: Layer, game: Game): void {
  const tall = field.height;
  box(layer, middle, tall / 2, field.width, tall, "#1c211b");
  box(layer, middle, tall / 2, roadWidth, tall, "#2a2c30");
  for (let y = (game.distance % 48) - 48; y < tall; y += 48) {
    box(layer, field.left + roadWidth / 3, y + 11, 2, 22, "#4a4d52");
    box(layer, field.left + (2 * roadWidth) / 3, y + 11, 2, 22, "#4a4d52");
  }
}

function signed(value: number): string {
  return value < 0 ? `−${String(-value)}` : `+${String(value)}`;
}

export function gateText(gate: Gate, squad: number): [string, string] {
  const { kind, value } = gate;
  if (kind === "men") {
    return [signed(value), Math.abs(value) === 1 ? "soldier" : "soldiers"];
  }
  if (kind === "rate") return [`${signed(value)}%`, "fire rate"];
  if (kind === "dmg") return [`${signed(value)}%`, "damage"];
  if (kind === "pierce") return ["+1", "pierce"];
  const gain = value === 1 ? "pierce +30% dmg" : "+40% fire rate";
  return [`−${String(dealCost(squad))} soldier`, gain];
}

function gateColor(gate: Gate): string {
  if (gate.kind === "deal") return "#b05cff";
  return gate.value <= 0 ? "#ff4d4d" : "#3d8bff";
}

function gateRow(layer: Layer, game: Game, row: GateRow): void {
  const width = roadWidth / row.gates.length;
  for (const [index, gate] of row.gates.entries()) {
    const x = field.left + width * (index + 0.5);
    const [big, small] = gateText(gate, game.squad.length);
    box(layer, x, row.y + 17, width - 6, 34, gateColor(gate), 0.55);
    text(layer, big, x, row.y + 11, 15);
    text(layer, small, x, row.y + 26, 10);
    if (gate.step === 0 || gate.value >= gate.most) continue;
    const share = gate.progress / (balance.gateCost * tough(game));
    box(layer, x, row.y + 33, (width - 12) * share, 2, "#ffffff");
  }
}

const rewardText: Record<Reward, string> = {
  men: "+1 soldier",
  rate: "+10% rate",
  dmg: "+10% dmg",
};

function things(layer: Layer, game: Game): void {
  for (const wreck of game.wrecks) {
    const x = wreck.x + wreck.width / 2;
    box(layer, x, wreck.y + 21, wreck.width, 42, "#5a3d2e");
    box(layer, x, wreck.y + 8, wreck.width - 16, 9, "#ff9a3d");
  }
  for (const crate of game.crates) {
    box(layer, crate.x, crate.y, 34, 30, "#6b4a2b");
    text(layer, String(Math.ceil(crate.health)), crate.x, crate.y, 12);
    text(layer, rewardText[crate.reward], crate.x, crate.y - 22, 9, "#ffd9a0");
  }
  for (const barrel of game.barrels) {
    disc(layer, barrel.x, barrel.y, 11, "#b8322c");
    box(layer, barrel.x, barrel.y, 18, 4, "#ffcf5a");
  }
  for (const drop of game.drops) {
    disc(layer, drop.x, drop.y, 8, "#ffd166");
    text(layer, rewardText[drop.reward], drop.x, drop.y - 15, 9, "#ffd166");
  }
}

const marked = new Set<EnemyKind>(["brute", "spitter"]);

function zombie(layer: Layer, item: Zombie): void {
  const { radius, color } = enemies[item.kind];
  disc(layer, item.x, item.y, radius, item.burn > 0.5 ? "#d9893a" : color);
  disc(layer, item.x, item.y + radius / 4, radius / 2, "#000000", 0.35);
  if (!marked.has(item.kind)) return;
  const share = Math.max(0, item.health / item.full);
  box(layer, item.x, item.y - radius - 5, 2 * radius * share, 3, "#ff6b6b");
}

function boss(layer: Layer, game: Game): void {
  const item = game.boss;
  if (!item) return;
  disc(layer, item.x, item.y, bossRadius, item.mini ? "#4f6a3a" : "#3f5530");
  disc(layer, item.x - 11, item.y - 6, 5, "#9fbf3a");
  disc(layer, item.x + 11, item.y - 6, 5, "#9fbf3a");
}

function squad(layer: Layer, game: Game): void {
  for (const [index, member] of game.squad.entries()) {
    const at = position(game, index);
    const { color, name } = character(member.name);
    box(layer, at.x, at.y - soldierRadius, 3, 8, "#cfd6de");
    disc(layer, at.x, at.y, soldierRadius, color);
    text(layer, name.slice(0, 1), at.x, at.y, 10, "#111111");
    const share = Math.max(0, member.health / balance.soldierHealth);
    box(layer, at.x, at.y + soldierRadius + 2, 14 * share, 2, "#5fd08a");
  }
}

function effects(layer: Layer, game: Game): void {
  for (const bullet of game.bullets) {
    box(layer, bullet.x, bullet.y, 2, 8, "#ffe27a");
  }
  for (const blast of game.blasts) {
    const grown = 0.4 + (blast.age / 0.45) * 0.6;
    ring(layer, blast.x, blast.y, blast.radius * grown, "#ffaa3c");
  }
  for (const item of game.notes) {
    text(
      layer,
      item.text,
      item.x,
      item.y - 36,
      12,
      item.color,
      0.5,
      1 - item.age,
    );
  }
}

export function drawRoad(layer: Layer, game: Game): void {
  ground(layer, game);
  for (const mark of game.marks) {
    ring(layer, mark.x, mark.y, mark.radius, "#ff4d4d");
    const filled = mark.radius * (mark.age / mark.after);
    disc(layer, mark.x, mark.y, filled, "#ff4d4d", 0.3);
  }
  things(layer, game);
  for (const row of game.rows) if (!row.used) gateRow(layer, game, row);
  for (const item of game.zombies) zombie(layer, item);
  boss(layer, game);
  effects(layer, game);
  squad(layer, game);
}

// Above the road and its bullets.
export function drawBossBar(layer: Layer, game: Game): void {
  const item = game.boss;
  if (!item) return;
  const share = Math.max(0, item.health / item.full);
  box(layer, middle, 82, 240, 12, "#000000");
  box(layer, 60 + 120 * share, 82, 240 * share, 12, "#ff4d4d");
  text(layer, item.mini ? "Mini-boss" : "Boss", middle, 68, 12, "#ffb3b3");
}

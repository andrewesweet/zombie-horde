import { density } from "../core/director.js";
import { stream } from "../core/random.js";
import type {
  GateEvent,
  Hazard,
  RoadEvent,
  SpawnEvent,
  Threat,
} from "../core/road.js";
import { balance } from "./balance.js";
import { enemies, type EnemyKind } from "./catalog.js";
import { tough } from "./combat.js";
import { field, type Game, type Reward } from "./state.js";

export function addZombie(
  game: Game,
  kind: EnemyKind,
  x: number,
  y: number,
): void {
  const health = enemies[kind].health * tough(game);
  game.zombies.push({
    kind,
    x: Math.min(field.right - 8, Math.max(field.left + 8, x)),
    y,
    health,
    full: health,
    speed: enemies[kind].speed * (0.85 + 0.3 * game.spawnRandom()),
    burn: 0,
    wait: 1 + 2 * game.spawnRandom(),
    stopY: 120 + 80 * game.spawnRandom(),
  });
}

function count(game: Game, base: number): number {
  return Math.round(
    base * density(game.settings.hordeDensity_x, game.heat, game.fork),
  );
}

function wreck(game: Game, x: number, y: number, width: number): void {
  const left = Math.min(
    field.right - width,
    Math.max(field.left, x - width / 2),
  );
  game.wrecks.push({ x: left, y, width, wait: 0 });
}

function wave(game: Game, event: SpawnEvent): void {
  const size = count(game, 6 + 2 * game.run.section);
  for (let index = 0; index < size; index += 1) {
    const x = 34 + ((event.a + 0.618 * index) % 1) * 292;
    const y = -20 - 14 * index * (((7 * index) % 5) / 4 + 0.4);
    addZombie(game, "walker", x, y);
  }
}

function runners(game: Game, event: SpawnEvent): void {
  const size = count(game, 3 + game.run.section / 2);
  for (let index = 0; index < size; index += 1) {
    addZombie(
      game,
      "runner",
      event.x + 16 * ((index % 3) - 1),
      -20 - 12 * index,
    );
  }
}

function brute(game: Game, event: SpawnEvent): void {
  addZombie(game, "brute", event.x, -30);
  if (game.run.section > 4) {
    addZombie(game, "brute", field.width - event.x, -80);
  }
}

function spitters(game: Game, event: SpawnEvent): void {
  addZombie(game, "spitter", 72 + 90 * event.a, -20);
  addZombie(game, "spitter", 288 - 90 * event.b, -60);
}

function reward(roll: number): Reward {
  return roll < 0.4 ? "men" : "power";
}

function crate(game: Game, event: SpawnEvent): void {
  game.crates.push({
    x: event.x,
    y: -30,
    health: balance.crateHealth * tough(game),
    reward: reward(event.a),
  });
}

function barrels(game: Game, event: SpawnEvent): void {
  for (let index = 0; index < 3; index += 1) {
    game.barrels.push({
      x: event.x + 26 * (index - 1),
      y: -20 - 8 * index,
      health: 5 * tough(game),
    });
  }
  const size = count(game, 4 + game.run.section);
  for (let index = 0; index < size; index += 1) {
    const x = event.x + 90 * (game.spawnRandom() - 0.5);
    addZombie(game, "walker", x, -40 - 10 * index);
  }
}

const spawners: Record<Hazard, (game: Game, event: SpawnEvent) => void> = {
  wave,
  runners,
  brute,
  spitters,
  crate,
  barrels,
  wreck: (game, event) => {
    wreck(game, event.x, -50, 70 + 50 * event.a);
  },
};

const threatY = -224;

const guards: Record<Threat, (game: Game, x: number) => void> = {
  runners: (game, x) => {
    for (let index = 0; index < 4 + game.run.section / 2; index += 1) {
      const offset = 14 * ((index % 3) - 1);
      addZombie(game, "runner", x + offset, threatY - 10 * index);
    }
  },
  pack: (game, x) => {
    for (let index = 0; index < 2 + game.run.section; index += 1) {
      const offset = ((37 * index) % 60) - 30;
      addZombie(game, "walker", x + offset, threatY - (index % 4) * 14);
    }
  },
  brute: (game, x) => {
    addZombie(game, "brute", x, threatY);
  },
  wreck: (game, x) => {
    wreck(game, x, threatY, 90);
  },
};

// The strongest gate has a threat in its lane, on screen before the choice.
function gateRow(game: Game, event: GateEvent): void {
  game.rows.push({
    y: -34,
    gates: event.gates.map((gate) => ({ ...gate })),
    used: false,
  });
  const width = (field.right - field.left) / event.gates.length;
  guards[event.threat](game, field.left + width * (event.lane + 0.5));
}

function spawn(game: Game, event: RoadEvent): void {
  if (event.kind === "gates") gateRow(game, event);
  else spawners[event.kind](game, event);
}

export function spawnDue(game: Game): void {
  let event = game.events[game.next];
  while (event && event.at <= game.clock) {
    game.spawnRandom = stream(game.seed, "zombie", game.run.section, game.next);
    spawn(game, event);
    game.next += 1;
    event = game.events[game.next];
  }
}

// Zombies keep coming between the road's events, so the road is never empty for
// long. Each one has its own random stream.
export function spawnStream(game: Game, dt: number): void {
  if (game.clock > game.settings.sectionLength_s - 4) return;
  const { section } = game.run;
  const rate = balance.streamBase_ps + balance.streamGrowth_ps * (section - 1);
  const due = Math.floor(game.clock * rate);
  if (due === Math.floor((game.clock - dt) * rate)) return;
  game.spawnRandom = stream(game.seed, "horde", section, due);
  const x = field.left + (field.right - field.left) * game.spawnRandom();
  addZombie(game, "walker", x, -20);
}

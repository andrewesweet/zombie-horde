import { sides, type App } from "./app.js";
import type { Button, Command, Scene } from "./scene.js";
import { begin, chooseFork, choosePerk, grenade, isFighting } from "./sim.js";
import { newGame } from "./state.js";

// Tells fingers apart. Replays from before it was recorded leave it out.
interface Pointed {
  readonly pointer?: number;
}

interface At extends Pointed {
  readonly x: number;
  readonly y: number;
}

export type Input =
  | ({ readonly type: "down" } & At)
  | ({ readonly type: "move" } & At)
  | ({ readonly type: "up" } & Pointed)
  | { readonly type: "hide" }
  | { readonly type: "resize" }
  | { readonly type: "keydown"; readonly key: string }
  | { readonly type: "keyup"; readonly key: string };

function choose(app: App, index: number, scene: Scene): void {
  // Also for an answer that does not count, so that the next starts at the top.
  app.selected = 0;
  const { phase } = app.game.run;
  // A quick second tap or key can come before the next question is drawn.
  if (phase !== scene.phase) return;
  const perk = app.game.perks[index];
  const fork = app.game.forks[index];
  if (phase === "pick" && perk) choosePerk(app.game, perk);
  else if (phase === "road" && fork) chooseFork(app.game, fork);
}

type RestartObserver = (isSameRoad: boolean) => void;

function again(
  app: App,
  isSameRoad: boolean,
  onRestart?: RestartObserver,
): void {
  // A quick second tap can land on the button before the new run is drawn.
  if (isFighting(app.game)) return;
  release(app);
  onRestart?.(isSameRoad);
  const seed = isSameRoad ? app.game.seed : app.newSeed();
  app.game = newGame(seed, app.settings);
  app.copyStatus = "";
  app.copyRequested = false;
  begin(app.game);
}

// Letting go of everything, so that nothing stays held across screens. The squad
// also stops short of where it was heading.
function release(app: App): void {
  app.drag = undefined;
  app.held.clear();
  app.game.target = app.game.x;
}

function pause(app: App): void {
  if (!isFighting(app.game)) return;
  app.paused = true;
  release(app);
}

const commands: {
  [Type in Command["type"]]: (
    app: App,
    command: Extract<Command, { type: Type }>,
    scene: Scene,
    onRestart?: RestartObserver,
  ) => void;
} = {
  start: (app) => {
    begin(app.game);
  },
  grenade: (app) => {
    grenade(app.game);
  },
  pause,
  resume: (app) => {
    app.paused = false;
  },
  save: (app) => {
    app.saveRequested = true;
  },
  copy: (app) => {
    app.copyRequested = true;
  },
  mute: (app) => {
    app.muted = !app.muted;
  },
  battery: (app) => {
    app.battery = !app.battery;
  },
  choose: (app, { index }, scene) => {
    choose(app, index, scene);
  },
  again: (app, { isSameRoad }, _scene, onRestart) => {
    again(app, isSameRoad, onRestart);
  },
};

function run(
  app: App,
  command: Command,
  scene: Scene,
  onRestart?: RestartObserver,
): void {
  const handle = commands[command.type] as (
    app: App,
    value: Command,
    shown: Scene,
    onRestart?: RestartObserver,
  ) => void;
  handle(app, command, scene, onRestart);
}

function isInside(button: Button, x: number, y: number): boolean {
  return (
    Math.abs(x - button.x) <= button.w / 2 &&
    Math.abs(y - button.y) <= button.h / 2
  );
}

function isSteering(app: App, pointer: number | undefined): boolean {
  return app.drag !== undefined && app.drag.pointer === pointer;
}

// A finger that has moved steers until it lifts. One that has not moved may be
// one whose lift iOS lost at the edge of the screen, so a new finger takes over.
function canSteer(app: App, pointer: number | undefined): boolean {
  return !app.drag?.hasMoved || isSteering(app, pointer);
}

function down(
  app: App,
  scene: Scene,
  { x, y, pointer }: At,
  onRestart?: RestartObserver,
): void {
  const button = scene.buttons.find((item) => isInside(item, x, y));
  if (button) run(app, button.command, scene, onRestart);
  else if (app.game.run.phase === "title") begin(app.game);
  else if (isFighting(app.game) && !app.paused) {
    if (!canSteer(app, pointer)) return;
    app.drag = { from: x, x: app.game.x, pointer, hasMoved: false };
  }
}

function move(app: App, { x, pointer }: At): void {
  if (!app.drag || !isSteering(app, pointer) || app.paused) return;
  // Pressure alone also sends a move, and a finger iOS lost may send one.
  app.drag.hasMoved ||= x !== app.drag.from;
  app.game.target = app.drag.x + 1.4 * (x - app.drag.from);
}

function hold(app: App, key: string, isDown: boolean): void {
  if (!sides.has(key)) return;
  if (isDown) app.held.add(key);
  else app.held.delete(key);
}

function choices(app: App): number {
  return app.game.run.phase === "pick"
    ? app.game.perks.length
    : app.game.forks.length;
}

const menuMoves: Record<string, number> = {
  arrowleft: -1,
  arrowup: -1,
  a: -1,
  arrowright: 1,
  arrowdown: 1,
  d: 1,
};

function menuKey(app: App, key: string, scene: Scene): void {
  const count = choices(app);
  const move = menuMoves[key];
  if (move !== undefined) app.selected = (app.selected + count + move) % count;
  else if (key === "enter" || key === " ") choose(app, app.selected, scene);
}

function endKey(app: App, key: string, onRestart?: RestartObserver): void {
  if (key === "r") again(app, true, onRestart);
  else if (key === "n") again(app, false, onRestart);
}

function fightKey(app: App, key: string): void {
  if (key === " ") grenade(app.game);
  else if (key === "escape" || key === "p") pause(app);
  else hold(app, key, true);
}

function keydown(
  app: App,
  key: string,
  scene: Scene,
  onRestart?: RestartObserver,
): void {
  const { phase } = app.game.run;
  if (app.paused) app.paused = false;
  else if (phase === "title") begin(app.game);
  else if (phase === "pick" || phase === "road") menuKey(app, key, scene);
  else if (isFighting(app.game)) fightKey(app, key);
  else endKey(app, key, onRestart);
}

const handlers: {
  [Type in Input["type"]]: (
    app: App,
    input: Extract<Input, { type: Type }>,
    scene: Scene,
    onRestart?: RestartObserver,
  ) => void;
} = {
  down: (app, input, scene, onRestart) => {
    down(app, scene, input, onRestart);
  },
  move: (app, input) => {
    move(app, input);
  },
  up: (app, { pointer }) => {
    if (isSteering(app, pointer)) app.drag = undefined;
  },
  hide: (app) => {
    pause(app);
    // Keys and fingers may lift while the page cannot see them.
    release(app);
  },
  resize: () => {
    // Only the redraw below.
  },
  keydown: (app, { key }, scene, onRestart) => {
    keydown(app, key.toLowerCase(), scene, onRestart);
  },
  keyup: (app, { key }) => {
    hold(app, key.toLowerCase(), false);
  },
};

// scene is what is on the screen: where its buttons are and what it asks.
export function handle(
  app: App,
  input: Input,
  scene: Scene,
  onRestart?: RestartObserver,
): void {
  const apply = handlers[input.type] as (
    app: App,
    value: Input,
    shown: Scene,
    onRestart?: RestartObserver,
  ) => void;
  apply(app, input, scene, onRestart);
  app.revision += 1;
}

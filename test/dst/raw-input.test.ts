import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { heldWay } from "../../src/game/app.js";
import { isStep, Player, type Seen, type Step } from "./player.js";

// Intent: whatever a player presses, on whatever screen, the game takes a step
// that the Screens model allows, steers with what the player holds and with
// nothing else, and takes no answer to a question before the page shows it.
const steps = JSON.parse(
  readFileSync("model/screens-graph.json", "utf8"),
) as Step[];

class Hands {
  readonly game = new Player();
  // What the player touches, which the page cannot always see.
  readonly down = new Set<string>();
  // What should steer: pressed in play, and neither lifted nor let go since.
  readonly steering = new Set<string>();
  // The fingers that moved since they touched down.
  readonly moved = new Set<string>();

  toggle(name: string): boolean {
    const isDown = !this.down.delete(name);
    this.moved.delete(name);
    if (isDown) this.down.add(name);
    if (!isDown) this.steering.delete(name);
    else if (this.game.see().screen === "play") this.steering.add(name);
    return isDown;
  }

  // Only one finger steers. One that has moved keeps it, and one that has not
  // gives it to the new finger.
  touch(name: string): void {
    const other = [...this.steering].find(
      (held) => held.startsWith("finger") && held !== name,
    );
    if (other === undefined || !this.steering.has(name)) return;
    this.steering.delete(this.moved.has(other) ? name : other);
  }
}

type Act = (hands: Hands) => void;
type Choice = readonly [string, Act];

function press(key: string): Act {
  return ({ game }) => {
    game.send({ type: "keydown", key });
  };
}

function hold(key: string): Act {
  return (hands) => {
    const type = hands.toggle(key) ? "keydown" : "keyup";
    hands.game.send({ type, key });
  };
}

// No screen has a button here, also not one that is about to be drawn over.
function steer(pointer: number): Act {
  return (hands) => {
    const name = `finger ${String(pointer)}`;
    const isDown = hands.toggle(name);
    if (isDown) hands.touch(name);
    hands.game.send(
      isDown
        ? { type: "down", x: 10, y: 450, pointer }
        : { type: "up", pointer },
    );
  };
}

function slide(pointer: number): Act {
  return ({ game, moved }) => {
    moved.add(`finger ${String(pointer)}`);
    game.send({ type: "move", x: 200, y: 300, pointer });
  };
}

function tap({ x, y }: { x: number; y: number }): Act {
  return ({ game, down }) => {
    down.add("finger 2");
    game.send({ type: "down", x, y, pointer: 2 });
  };
}

const lift: Act = (hands) => {
  hands.toggle("finger 2");
  hands.game.send({ type: "up", pointer: 2 });
};

const always: readonly Choice[] = [
  ["Enter", press("Enter")],
  ["Space", press(" ")],
  ["Escape", press("Escape")],
  ["p", press("p")],
  ["r", press("r")],
  ["n", press("n")],
  ["ArrowLeft", hold("ArrowLeft")],
  ["ArrowRight", hold("ArrowRight")],
  [
    "resize",
    ({ game }) => {
      game.send({ type: "resize" });
    },
  ],
  [
    "wait",
    ({ game }) => {
      game.frame();
    },
  ],
  [
    "leave the page",
    ({ game, down }) => {
      // The browser does not report what is let go while the page is away.
      down.clear();
      game.send({ type: "hide" });
    },
  ],
];
const drag: readonly Choice[] = [
  ["finger 1 on the road", steer(1)],
  ["move finger 1", slide(1)],
];
const letters: readonly Choice[] = [
  ["a", hold("a")],
  ["d", hold("d")],
];
const endings: readonly Choice[] = [
  [
    "lose",
    ({ game }) => {
      game.finish(false);
    },
  ],
  [
    "clear",
    ({ game }) => {
      game.finish(true);
    },
  ],
];

// One finger steers and the other taps whatever button the page shows, or the
// road.
function fingers({ game, down }: Hands): readonly Choice[] {
  const { buttons } = game.driver.scene();
  const taps: readonly Choice[] = down.has("finger 2")
    ? [
        ["lift finger 2", lift],
        ["move finger 2", slide(2)],
      ]
    : [
        ["finger 2 on the road", steer(2)],
        ...buttons.map(
          (button) =>
            [`finger 2 on ${button.command.type}`, tap(button)] as const,
        ),
      ];
  return [...drag, ...taps];
}

type Extra = (hands: Hands) => readonly Choice[];

function choices(hands: Hands, extra: Extra): Choice[] {
  const isPlaying = hands.game.see().screen === "play";
  return [...always, ...(isPlaying ? endings : []), ...extra(hands)];
}

function stateKey({ game, down }: Hands): string {
  const { app } = game.driver;
  return JSON.stringify([
    game.see().screen,
    [...app.held].toSorted((left, right) => left.localeCompare(right)),
    app.drag?.pointer,
    app.drag?.hasMoved,
    Math.sign(app.game.target - app.game.x),
    [...down].toSorted((left, right) => left.localeCompare(right)),
    game.driver.scene().buttons.map(({ command }) => command.type),
  ]);
}

function taken(before: Seen, after: Seen): Step[] {
  return steps.filter((step) => isStep(step, before, after));
}

function isAllowed(before: Seen, after: Seen): boolean {
  const isSame = JSON.stringify(before) === JSON.stringify(after);
  return isSame || taken(before, after).length > 0;
}

function isLettingGo(name: string, before: Seen, after: Seen): boolean {
  const isPaused = before.screen === "play" && after.screen === "pause";
  const isRestarted = before.screen === "end" && after.screen === "play";
  return name === "leave the page" || isPaused || isRestarted;
}

function found({ game }: Hands): string[] {
  const { drag, held } = game.driver.app;
  return [...held, ...(drag ? [`finger ${String(drag.pointer)}`] : [])];
}

function expectedWay({ steering }: Hands): number {
  const isLeft = steering.has("ArrowLeft") || steering.has("a");
  const isRight = steering.has("ArrowRight") || steering.has("d");
  return Number(isRight) - Number(isLeft);
}

function isHeldSteering(hands: Hands): boolean {
  const steers = found(hands);
  const names = [...hands.steering].map((name) => name.toLowerCase());
  return (
    heldWay(hands.game.driver.app) === expectedWay(hands) &&
    steers.length === names.length &&
    steers.every((name) => names.includes(name))
  );
}

const questions: Partial<Record<Seen["screen"], string>> = {
  pick: "pick a perk",
  road: "Pick the road",
};

// Whether the game waits for an answer to a question it has not drawn yet.
function isUnasked({ game }: Hands): boolean {
  const question = questions[game.see().screen];
  if (question === undefined) return false;
  const { labels } = game.driver.scene().over;
  return labels.every(({ text }) => !text.includes(question));
}

// Does one thing and gives what was wrong with the outcome.
function take(hands: Hands, [name, act]: Choice) {
  const { game, steering } = hands;
  const before = game.see();
  const wasUnasked = isUnasked(hands);
  act(hands);
  const after = game.see();
  const isBlind = wasUnasked && before.screen !== after.screen;
  const isLetGo = isLettingGo(name, before, after);
  if (isLetGo) steering.clear();
  const faults = [
    ...(isAllowed(before, after) ? [] : ["not a step of Screens"]),
    ...(isHeldSteering(hands) ? [] : ["does not steer with what is held"]),
    ...(isBlind ? ["answers a question that is not drawn yet"] : []),
  ];
  return { faults, isLetGo, steps: taken(before, after) };
}

// Any direction that outlived the letting go would move the squad here.
function isStillMoving({ game }: Hands): boolean {
  const { x, target } = game.driver.app.game;
  // Only play moves the squad, so go back to it from the pause, perk or road screen.
  for (let press = 0; press < 2 && game.see().screen !== "play"; press += 1) {
    game.frame();
    game.send({ type: "keydown", key: "Enter" });
  }
  game.frame();
  return target !== x || game.driver.app.game.x !== x;
}

function play(path: readonly Choice[]): Hands {
  const hands = new Hands();
  for (const choice of path) take(hands, choice);
  return hands;
}

function tryAfter(path: readonly Choice[], choice: Choice) {
  const hands = play(path);
  const { faults, isLetGo, steps: done } = take(hands, choice);
  const key = stateKey(hands);
  if (isLetGo && isStillMoving(hands))
    faults.push("keeps moving after letting go");
  return { faults, steps: done, key };
}

// Shortest path first, so the first path to a fault is the shortest.
function explore(extra: Extra) {
  const wrong: string[] = [];
  const missed = new Set(steps);
  const seen = new Set([stateKey(play([]))]);
  const paths: (readonly Choice[])[] = [[]];
  for (let path = paths.shift(); path; path = paths.shift()) {
    const offered = choices(play(path), extra);
    for (const choice of offered) {
      const result = tryAfter(path, choice);
      const whole = [...path, choice];
      const names = whole.map(([name]) => name).join(", ");
      for (const step of result.steps) missed.delete(step);
      wrong.push(...result.faults.map((fault) => `${names}: ${fault}`));
      if (!seen.has(result.key)) paths.push(whole);
      seen.add(result.key);
    }
  }
  return { wrong: wrong.slice(0, 5), missed: [...missed] };
}

// One search with the fingers and the letters takes longer than the limit.
it.each<[string, Extra]>([
  ["two fingers", fingers],
  ["A and D", () => letters],
])(
  "stays on the model and steers only with what is held, with the arrow keys and %s",
  (_name, extra) => {
    expect(explore(extra)).toEqual({ wrong: [], missed: [] });
  },
  60_000,
);

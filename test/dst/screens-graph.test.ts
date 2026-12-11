import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { isSteeringHeld, newDriver, screen } from "../../src/game/driver.js";
import { settings } from "../../src/game/settings.js";

// Intent: the game takes every step of the Screens model, and no other step, from
// every screen it can reach. Steering counts as a different state for a finger
// and a key, because the game keeps them apart.
interface Step {
  screen: string;
  held: boolean;
  action: string;
  toScreen: string;
  toHeld: boolean;
  seeds: boolean;
  ticks: boolean;
}
interface Move {
  name: string;
  step: Step;
  send: (game: Game) => void;
}

const steps = JSON.parse(
  readFileSync("model/screens-graph.json", "utf8"),
) as Step[];

class Game {
  private seed = 0;
  private now = 1;
  readonly driver = newDriver(
    settings,
    () => {
      this.seed += 1;
      return this.seed;
    },
    { traceable: false, muted: true, battery: false },
  );

  constructor() {
    this.driver.frame(this.now);
  }

  frame(): void {
    this.now += 17;
    this.driver.frame(this.now);
  }

  key(key: string): void {
    this.driver.send({ type: "keydown", key });
  }

  // Ends the fight on the next tick, through the same code as a real ending.
  finish(isCleared: boolean): void {
    const { game } = this.driver.app;
    if (isCleared) {
      game.clock = settings.sectionLength_s;
      game.events = [];
      game.zombies = [];
    } else game.squad = [];
    this.frame();
  }

  see() {
    const { app } = this.driver;
    return {
      screen: screen(app),
      held: isSteeringHeld(app),
      seed: app.game.seed,
      tick: this.driver.ticks(),
    };
  }
}

const holds: Record<string, (game: Game) => void> = {
  finger: ({ driver }) => {
    driver.send({ type: "down", x: 180, y: 300, pointer: 1 });
  },
  key: (game) => {
    game.key("ArrowLeft");
  },
};
const sends: Record<string, (game: Game, step: Step) => void> = {
  start: (game) => {
    game.key("Enter");
  },
  release: ({ driver }) => {
    driver.send({ type: "up", pointer: 1 });
    driver.send({ type: "keyup", key: "ArrowLeft" });
  },
  tick: (game) => {
    game.frame();
  },
  pause: (game) => {
    game.key("p");
  },
  hide: ({ driver }) => {
    driver.send({ type: "hide" });
  },
  resume: (game) => {
    game.key("Enter");
  },
  finish: (game, step) => {
    game.finish(step.toScreen === "pick");
  },
  choose: (game) => {
    game.key("Enter");
  },
  again: (game) => {
    game.key("r");
  },
  new: (game) => {
    game.key("n");
  },
};

function moves(step: Step): Move[] {
  if (step.action === "hold")
    return Object.entries(holds).map(([name, send]) => ({
      name: `hold with a ${name}`,
      step,
      send,
    }));
  const send = sends[step.action];
  if (!send) throw new Error(`Unknown model action ${step.action}`);
  return [
    {
      name:
        step.action === "finish" ? `finish to ${step.toScreen}` : step.action,
      step,
      send: (game) => {
        send(game, step);
      },
    },
  ];
}

function play(path: Move[]): Game {
  const game = new Game();
  for (const { send } of path) send(game);
  return game;
}

function isAllowed({ step, send }: Move, game: Game): boolean {
  const before = game.see();
  send(game);
  const after = game.see();
  return (
    after.screen === step.toScreen &&
    after.held === step.toHeld &&
    (step.seeds || after.seed === before.seed) &&
    (step.ticks || after.tick === before.tick)
  );
}

function stateKey({ driver }: Game): string {
  const { app } = driver;
  return JSON.stringify([screen(app), app.held, app.drag !== undefined]);
}

// Shortest path first, so a rejected path is the shortest way to show the fault.
function explore() {
  const rejected: string[] = [];
  const taken = new Set<Step>();
  const paths: Move[][] = [[]];
  const seen = new Set([stateKey(play([]))]);
  for (let path = paths.shift(); path; path = paths.shift()) {
    const at = play(path).see();
    const next = steps
      .filter((step) => step.screen === at.screen && step.held === at.held)
      .flatMap((step) => moves(step));
    for (const move of next) {
      const game = play(path);
      const whole = [...path, move];
      if (isAllowed(move, game)) taken.add(move.step);
      else rejected.push(whole.map(({ name }) => name).join(", "));
      if (seen.has(stateKey(game))) continue;
      seen.add(stateKey(game));
      paths.push(whole);
    }
  }
  return { rejected, missed: steps.filter((step) => !taken.has(step)) };
}

it("takes every step of the Screens model from every state it can reach", () => {
  expect(explore()).toEqual({ rejected: [], missed: [] });
});

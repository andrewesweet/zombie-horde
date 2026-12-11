import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { screen } from "../../src/game/driver.js";
import { isStep, Player, type Step } from "./player.js";

// Intent: the game takes every step of the Screens model, and no other step, from
// every screen it can reach. Steering counts as a different state for a finger
// and a key, because the game keeps them apart.
interface Move {
  name: string;
  step: Step;
  send: (game: Player) => void;
}

const steps = JSON.parse(
  readFileSync("model/screens-graph.json", "utf8"),
) as Step[];

const holds: Record<string, (game: Player) => void> = {
  finger: ({ driver }) => {
    driver.send({ type: "down", x: 180, y: 300, pointer: 1 });
  },
  key: (game) => {
    game.send({ type: "keydown", key: "ArrowLeft" });
  },
};
const sends: Record<string, (game: Player, step: Step) => void> = {
  start: (game) => {
    game.send({ type: "keydown", key: "Enter" });
  },
  release: ({ driver }) => {
    driver.send({ type: "up", pointer: 1 });
    driver.send({ type: "keyup", key: "ArrowLeft" });
  },
  tick: (game) => {
    game.frame();
  },
  pause: (game) => {
    game.send({ type: "keydown", key: "p" });
  },
  hide: ({ driver }) => {
    driver.send({ type: "hide" });
  },
  resume: (game) => {
    game.send({ type: "keydown", key: "Enter" });
  },
  finish: (game, step) => {
    game.finish(step.toScreen === "pick");
  },
  choose: (game) => {
    // The game takes an answer only once the question is drawn.
    game.frame();
    game.send({ type: "keydown", key: "Enter" });
  },
  again: (game) => {
    game.send({ type: "keydown", key: "r" });
  },
  new: (game) => {
    game.send({ type: "keydown", key: "n" });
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

function play(path: Move[]): Player {
  const game = new Player();
  for (const { send } of path) send(game);
  return game;
}

function isAllowed({ step, send }: Move, game: Player): boolean {
  const before = game.see();
  send(game);
  return isStep(step, before, game.see());
}

function stateKey({ driver }: Player): string {
  const { app } = driver;
  return JSON.stringify([screen(app), [...app.held], app.drag !== undefined]);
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

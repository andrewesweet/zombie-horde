import { expect, it } from "vitest";
import { app } from "../game/support.js";
import { checkGame, monitor } from "./invariants.js";

// Intent: the approved simulation plan checks squad, cooldown and position.
it("rejects a duplicate soldier, a negative cooldown and a non-finite position", () => {
  const game = app();
  expect(() => {
    checkGame(game);
  }).not.toThrow();
  const first = game.game.squad[0];
  if (!first) throw new Error("The starting squad is empty");
  game.game.squad[1] = first;
  expect(() => {
    checkGame(game);
  }).toThrow("Squad names and count disagree");
  game.game.squad = game.game.squad.slice(0, 1);
  game.game.run = { ...game.game.run, squad: 1 };
  game.game.grenadeWait = -1;
  expect(() => {
    checkGame(game);
  }).toThrow("Grenade cooldown is negative");
  game.game.grenadeWait = 0;
  game.game.x = NaN;
  expect(() => {
    checkGame(game);
  }).toThrow("Player position is not finite");
});

// Intent: the approved simulation plan requires score never to fall in a run.
it("rejects a score decrease in the same run", () => {
  const game = app();
  const check = monitor();
  game.game.run = { ...game.game.run, score: 10 };
  check(game);
  game.game.run = { ...game.game.run, score: 9 };
  expect(() => {
    check(game);
  }).toThrow("Score fell during a run");
});

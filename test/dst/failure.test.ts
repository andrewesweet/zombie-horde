import { expect, it } from "vitest";
import { playReplay } from "../../src/game/replay.js";
import { captureCase } from "./case.js";
import { failureReplay, replayObservations } from "./failure.js";

// Intent: simulation failures keep the actions captured before a run stops.
it("makes a standard replay from a captured partial game", () => {
  const capture = captureCase({
    seed: 1,
    pilot: "idle",
    fps: 30,
    restart: "none",
  });
  const partial = { ...capture, actions: capture.actions.slice(0, 100) };
  const replay = failureReplay(partial);
  expect(replay.events).toHaveLength(100);
  const observations = replayObservations(replay);
  expect(observations.length).toBeGreaterThan(0);
  expect(observations).toEqual(
    capture.observations.slice(0, observations.length),
  );
  expect(() => {
    playReplay(replay);
  }).not.toThrow();
  const unfinished = failureReplay(partial, -1, true);
  expect(() => {
    replayObservations(unfinished);
  }).toThrow("Game did not end");
}, 30_000);

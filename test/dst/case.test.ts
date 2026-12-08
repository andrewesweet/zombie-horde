import { expect, it } from "vitest";
import { playReplay } from "../../src/game/replay.js";
import { repeatCase, runCase } from "./case.js";

// Intent: the approved simulation plan runs the whole game and replays it.
it("replays an input-driven seeded idle game", () => {
  const input = { seed: 1, pilot: "idle", fps: 30, restart: "none" } as const;
  const run = runCase(input);
  const repeat = repeatCase(input);
  expect(repeat.finalDigest).toBe(run.replay.events.at(-1)?.digest);
  expect(repeat.logs).toEqual(run.logs);
  expect(repeat.frames).toBe(run.frames);
  expect(run.logs).toHaveLength(1);
  expect(run.logs[0]?.at(-1)?.phase).toBe("over");
  expect(run.replay.seeds).toEqual([1]);
  expect(() => {
    playReplay(run.replay);
  }).not.toThrow();
});

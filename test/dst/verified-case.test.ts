import { expect, it } from "vitest";
import { repeatCase } from "./case.js";
import { verifyCase, verifyRuns } from "./verified-case.js";

// Intent: the approved simulation plan runs each whole game twice and checks its replay.
it("verifies two runs and a replay of an input-driven game", () => {
  const result = verifyCase({
    seed: 1,
    pilot: "idle",
    fps: 30,
    restart: "none",
  });
  expect(result.logs).toHaveLength(1);
  expect(result.logs[0]?.at(-1)?.phase).toBe("over");
  expect(result.replay.seeds).toEqual([1]);
  const second = repeatCase({
    seed: 1,
    pilot: "idle",
    fps: 30,
    restart: "none",
  });
  for (const changed of [
    { ...second, finalDigest: "wrong" },
    { ...second, frames: second.frames + 1 },
    { ...second, logs: [] },
  ]) {
    expect(() => {
      verifyRuns(result, changed);
    }).toThrow("Repeated case differs from its recorded run");
  }
  const events = result.replay.events.map((event, index) =>
    index === 0 ? { ...event, digest: "wrong" } : event,
  );
  expect(() => {
    verifyRuns({ ...result, replay: { ...result.replay, events } }, second);
  }).toThrow("Replay differs at step 1");
});

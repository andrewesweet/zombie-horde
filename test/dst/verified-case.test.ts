import { expect, it } from "vitest";
import { repeatCase } from "./case.js";
import { verifyCase, verifyRuns } from "./verified-case.js";

// Intent: the approved simulation plan runs each whole game twice and checks its replay.
it("verifies two runs and a replay of an input-driven game", () => {
  const input = { seed: 1, pilot: "idle", fps: 30, restart: "none" } as const;
  const result = verifyCase(input);
  expect(result.logs).toHaveLength(1);
  expect(result.logs[0]?.at(-1)?.phase).toBe("over");
  expect(result.seeds).toEqual([1]);
  const second = repeatCase(input);
  const changes: [typeof second, string][] = [
    [{ ...second, finalDigest: "wrong" }, "final digest differs"],
    [{ ...second, frames: second.frames + 1 }, "frame counts differ"],
    [{ ...second, logs: [] }, "run logs differ"],
  ];
  for (const [changed, message] of changes) {
    expect(() => {
      verifyRuns(result, changed);
    }).toThrow(message);
  }
});

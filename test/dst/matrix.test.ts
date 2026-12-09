import { expect, it } from "vitest";
import { cases } from "./matrix.js";

// Intent: the approved simulation plan varies pilots, frame rates and interruptions across about 100 reproducible cases.
it("generates 100 reproducible cases spanning each pilot, frame rate and restart", () => {
  const first = cases();
  expect(first).toHaveLength(100);
  expect(cases()).toEqual(first);
  expect(new Set(first.map((item) => item.seed)).size).toBe(100);
  expect(new Set(first.map((item) => item.pilot))).toEqual(
    new Set(["bot", "idle", "random", "masher", "pauser"]),
  );
  expect(new Set(first.map((item) => item.fps))).toEqual(
    new Set([30, 60, 144]),
  );
  expect(new Set(first.map((item) => item.restart))).toEqual(
    new Set(["none", "same", "new"]),
  );
});

// Intent: the approved nightly sweep uses a fresh master seed and more cases.
it("reproduces a larger sweep from its recorded master seed", () => {
  const sweep = cases(42, 300);
  expect(sweep).toHaveLength(300);
  expect(cases(42, 300)).toEqual(sweep);
  expect(cases(43, 300)).not.toEqual(sweep);
});

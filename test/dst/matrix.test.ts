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

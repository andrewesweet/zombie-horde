import { expect, test } from "vitest";
import { captureCase, repeatCase } from "./case.js";
import { replayActions } from "./action-replay.js";

// Intent: each seeded run is reproducible from its captured inputs.
test("replays a whole game and its restart", () => {
  const input = { seed: 1, pilot: "idle", fps: 60, restart: "new" } as const;
  const captured = captureCase(input);
  expect(captured).toMatchObject(repeatCase(input));
  expect(replayActions(captured.actions, captured.seeds)).toEqual({
    finalDigest: captured.finalDigest,
    frames: captured.frames,
    logs: captured.logs,
  });
}, 60_000);

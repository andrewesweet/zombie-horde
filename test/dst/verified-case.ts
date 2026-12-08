import { playReplay } from "../../src/game/replay.js";
import { repeatCase, runCase } from "./case.js";

export function verifyRuns(
  first: ReturnType<typeof runCase>,
  second: ReturnType<typeof repeatCase>,
): void {
  const final = first.replay.events.at(-1)?.digest;
  if (
    final !== second.finalDigest ||
    first.frames !== second.frames ||
    JSON.stringify(first.logs) !== JSON.stringify(second.logs)
  )
    throw new Error("Repeated case differs from its recorded run");
  playReplay(first.replay);
}

export function verifyCase(input: Parameters<typeof runCase>[0]) {
  const first = runCase(input);
  const second = repeatCase(input);
  verifyRuns(first, second);
  return first;
}

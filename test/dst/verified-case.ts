import { replayActions } from "./action-replay.js";
import { captureCase, CaseFailure, repeatCase } from "./case.js";

type Result = ReturnType<typeof repeatCase>;

export function verifyRuns(first: Result, second: Result): void {
  if (first.finalDigest !== second.finalDigest)
    throw new Error("Case final digest differs");
  if (first.frames !== second.frames)
    throw new Error(
      `Case frame counts differ: ${String(first.frames)} and ${String(second.frames)}`,
    );
  if (JSON.stringify(first.logs) !== JSON.stringify(second.logs))
    throw new Error("Case run logs differ");
}

export function verifyCase(input: Parameters<typeof captureCase>[0]) {
  const first = captureCase(input);
  try {
    verifyRuns(first, repeatCase(input));
    verifyRuns(first, replayActions(first.actions, first));
    return first;
  } catch (error) {
    throw new CaseFailure(first, error);
  }
}

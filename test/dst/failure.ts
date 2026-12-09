import { apply, replayDriver } from "../../src/game/replay.js";
import type { Replay, ReplayAction } from "../../src/game/record.js";
import type { ScreenObservation } from "../../src/game/driver.js";
import { monitor } from "./invariants.js";

export function failureReplay(
  capture: {
    actions: ReplayAction[];
    settings: Replay["settings"];
    options: Replay["options"];
    seeds: number[];
  },
  logIndex = -1,
) {
  const { driver } = replayDriver(capture);
  const restart = capture.actions.findIndex(
    (action) =>
      action.kind === "input" &&
      action.input.type === "keydown" &&
      ["r", "n"].includes(action.input.key),
  );
  const actions =
    logIndex === 0 && restart !== -1
      ? capture.actions.slice(0, restart)
      : capture.actions;
  for (const action of actions) {
    try {
      apply(driver, action);
    } catch {
      const replay = driver.record("dst-failure");
      return {
        ...replay,
        events: [
          ...replay.events,
          { ...action, tick: driver.ticks(), digest: "" },
        ],
      };
    }
  }
  return driver.record("dst-failure");
}

export function replayObservations(replay: Replay) {
  const observations: ScreenObservation[] = [];
  const { driver } = replayDriver(replay, {
    isSavingEvents: false,
    afterStep: monitor(),
    onObservation: (observation) => {
      observations.push(observation);
    },
  });
  for (const event of replay.events) apply(driver, event);
  return observations;
}

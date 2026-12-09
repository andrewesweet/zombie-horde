import { apply, replayDriver } from "../../src/game/replay.js";
import type { Replay, ReplayAction } from "../../src/game/record.js";
import type { ScreenObservation } from "../../src/game/driver.js";
import { monitor, watchStill } from "./invariants.js";

function isRestart(action: ReplayAction): boolean {
  return (
    action.kind === "input" &&
    action.input.type === "keydown" &&
    ["r", "n"].includes(action.input.key)
  );
}

function actionsForLog(
  actions: ReplayAction[],
  logIndex: number,
): ReplayAction[] {
  const restart = actions.findIndex((action) => isRestart(action));
  return logIndex === 0 && restart !== -1 ? actions.slice(0, restart) : actions;
}

export function failureReplay(
  capture: {
    actions: ReplayAction[];
    settings: Replay["settings"];
    options: Replay["options"];
    seeds: number[];
  },
  logIndex = -1,
  isUnfinished = false,
) {
  const build = isUnfinished ? "dst-failure-unfinished" : "dst-failure";
  const { driver } = replayDriver(capture);
  const actions = actionsForLog(capture.actions, logIndex);
  for (const action of actions) {
    try {
      apply(driver, action);
    } catch {
      const replay = driver.record(build);
      return {
        ...replay,
        events: [
          ...replay.events,
          { ...action, tick: driver.ticks(), digest: "" },
        ],
      };
    }
  }
  return driver.record(build);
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
  for (const event of replay.events) {
    watchStill(driver.app, () => {
      apply(driver, event);
    });
  }
  if (
    replay.build === "dst-failure-unfinished" &&
    !["over", "win"].includes(driver.app.game.run.phase)
  )
    throw new Error("Game did not end");
  return observations;
}

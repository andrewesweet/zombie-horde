import {
  digest,
  type Replay,
  type ReplayAction,
} from "../../src/game/record.js";
import { apply, replayDriver } from "../../src/game/replay.js";
import type { LogEntry } from "../../src/game/state.js";

export function replayActions(
  actions: ReplayAction[],
  replay: Pick<Replay, "settings" | "options" | "seeds">,
) {
  const { driver, checkSeeds } = replayDriver(replay, {
    isSavingEvents: false,
  });
  const logs: LogEntry[][] = [];
  let frames = 0;
  for (const action of actions) {
    const game = driver.app.game;
    apply(driver, action);
    if (game !== driver.app.game) logs.push([...game.log]);
    if (action.kind === "frame") frames += 1;
  }
  checkSeeds();
  logs.push([...driver.app.game.log]);
  return { finalDigest: digest(driver.app), frames, logs };
}

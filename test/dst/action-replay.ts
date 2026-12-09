import { newDriver } from "../../src/game/driver.js";
import { digest, type ReplayAction } from "../../src/game/record.js";
import { apply } from "../../src/game/replay.js";
import { settings } from "../../src/game/settings.js";
import type { LogEntry } from "../../src/game/state.js";

export function replayActions(actions: ReplayAction[], seeds: number[]) {
  let index = 0;
  const driver = newDriver(
    settings,
    () => {
      const seed = seeds[index];
      index += 1;
      if (seed === undefined) throw new Error("Replay is missing a seed");
      return seed;
    },
    { traceable: true, muted: true, battery: false },
    undefined,
    false,
  );
  const logs: LogEntry[][] = [];
  let frames = 0;
  for (const action of actions) {
    const game = driver.app.game;
    apply(driver, action);
    if (game !== driver.app.game) logs.push([...game.log]);
    if (action.kind === "frame") frames += 1;
  }
  if (index !== seeds.length) throw new Error("Replay has unused seeds");
  logs.push([...driver.app.game.log]);
  return { finalDigest: digest(driver.app), frames, logs };
}

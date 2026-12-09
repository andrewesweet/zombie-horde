import { newDriver } from "./driver.js";
import { digest, type Replay, type ReplayAction } from "./record.js";

function checkLog(actual: unknown, expected: unknown): void {
  if (JSON.stringify(actual) !== JSON.stringify(expected)) {
    throw new Error("Replay run log differs");
  }
}

export function apply(
  driver: ReturnType<typeof newDriver>,
  event: ReplayAction,
): void {
  switch (event.kind) {
    case "frame": {
      driver.frame(event.now);
      break;
    }
    case "stress": {
      driver.stress(event.count);
      break;
    }
    case "scheduled": {
      driver.schedule(event.at, event.input);
      break;
    }
    case "input": {
      driver.send(event.input);
      break;
    }
    default: {
      throw new Error("Unknown replay event");
    }
  }
}

export function replayDriver(
  replay: Pick<Replay, "settings" | "options" | "seeds">,
  hooks: Parameters<typeof newDriver>[3] = {},
) {
  let index = 0;
  const driver = newDriver(
    replay.settings,
    () => {
      const seed = replay.seeds[index];
      index += 1;
      if (seed === undefined) throw new Error("Replay is missing a seed");
      return seed;
    },
    replay.options,
    hooks,
  );
  return {
    driver,
    checkSeeds: () => {
      if (index !== replay.seeds.length)
        throw new Error("Replay has unused seeds");
    },
  };
}

export function rerecord(replay: Replay): Replay {
  const { driver, checkSeeds } = replayDriver(replay);
  for (const event of replay.events) apply(driver, event);
  checkSeeds();
  return driver.record(replay.build);
}

export function playReplay(replay: Replay): void {
  const { driver, checkSeeds } = replayDriver(replay, {
    isSavingEvents: false,
  });
  if (digest(driver.app) !== replay.initial)
    throw new Error("Replay differs at initial state");
  for (const [step, event] of replay.events.entries()) {
    apply(driver, event);
    if (driver.ticks() !== event.tick || digest(driver.app) !== event.digest) {
      throw new Error(`Replay differs at step ${String(step + 1)}`);
    }
  }
  checkSeeds();
  checkLog(driver.app.game.log, replay.log);
}

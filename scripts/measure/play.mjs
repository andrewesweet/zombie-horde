import { configured } from "./config.mjs";
import { stream } from "../../src/core/random.js";
import { controlBot } from "../../src/game/bot.js";
import { newDriver } from "../../src/game/driver.js";
import { apply, playReplay, replayDriver } from "../../src/game/replay.js";
import { settings } from "../../src/game/settings.js";
import { newObserver } from "./observer.mjs";
import { choiceVariance } from "./stats.mjs";

const options = { traceable: false, muted: true, battery: false };

function observed(create) {
  const games = [];
  let current;
  let observer;
  const hooks = {
    isSavingEvents: false,
    afterStep: ({ game }, tick) => observer.step(game, tick),
    onObservation(event) {
      if (event.kind !== "screen" || event.cause === "tick") return;
      const { game } = driver.app;
      if (game !== current) {
        games.push(observer.result(current));
        current = game;
        observer = newObserver(game);
        return;
      }
      observer.sync(game, event.tick);
    },
  };
  const driver = create(hooks);
  current = driver.app.game;
  observer = newObserver(current);
  return { driver, results: () => [...games, observer.result(current)] };
}

export function measureLog(replay) {
  if (replay.version !== 1) throw new Error("Expected a version 1 replay");
  playReplay(replay);
  const { driver, results } = observed(
    (hooks) => replayDriver(replay, hooks).driver,
  );
  for (const event of replay.events) apply(driver, event);
  return results().map((metrics, index) => ({ game: index + 1, ...metrics }));
}

function isEnded({ run }) {
  return run.phase === "win" || run.phase === "over";
}

function botFrame(driver, frame) {
  if (frame >= 108_000)
    throw new Error(
      `Seed ${driver.app.game.seed} did not reach the requested state in 30 minutes`,
    );
  controlBot(driver, { steers: true }, frame);
  driver.frame(1000 + frame * (1000 / 60));
}

function play(driver, frame, stop) {
  for (let at = frame; !stop(driver.app.game, at); at += 1)
    botFrame(driver, at);
}

export function measureRun({ seed }) {
  const { driver, results } = observed((hooks) =>
    newDriver(configured, () => seed, options, hooks),
  );
  play(driver, 0, isEnded);
  return results()[0];
}

function samplePick(seed) {
  const driver = newDriver(settings, () => seed, options);
  const random = stream(seed, "measure-pick", 0, 0);
  let count = 0;
  let pick;
  function remember(game, frame) {
    count += 1;
    if (random() * count < 1) pick = { frame, offered: [...game.perks] };
  }

  play(driver, 0, (game, frame) => {
    if (game.run.phase === "pick") remember(game, frame);
    return isEnded(game);
  });
  return pick;
}

function outcome(seed, future, { frame, offered }, index) {
  const { driver, results } = observed((hooks) =>
    newDriver(settings, () => seed, options, hooks),
  );
  play(driver, 0, (_game, at) => at === frame);
  const { app } = driver;
  const replayed = [app.game.run.phase, app.game.perks];
  if (JSON.stringify(replayed) !== JSON.stringify(["pick", offered]))
    throw new Error(`Seed ${seed} did not replay to its sampled perk pick`);
  app.selected = index;
  driver.send({ type: "keydown", key: "Enter" });
  app.game.seed = future;
  play(driver, frame, isEnded);
  const { sectionsCleared, win } = results()[0];
  return sectionsCleared + win;
}

export function measureChoices({ seed, futures }) {
  const pick = samplePick(seed);
  if (!pick) return;
  const random = stream(seed, "measure-futures", 0, 0);
  const outcomes = Array.from({ length: futures }, () => {
    const future = Math.floor(random() * 2 ** 32);
    return pick.offered.map((_, index) => outcome(seed, future, pick, index));
  });
  return choiceVariance(outcomes);
}

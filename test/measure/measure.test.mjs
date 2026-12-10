import { expect, test } from "vitest";
import { newDriver } from "../../src/game/driver.js";
import { settings } from "../../src/game/settings.js";
import { field, newGame, soldier } from "../../src/game/state.js";
import { overrides } from "../../scripts/measure/config.mjs";
import { newObserver } from "../../scripts/measure/observer.mjs";
import { measureLog } from "../../scripts/measure/play.mjs";
import { compare } from "../../scripts/measure/report.mjs";
import { choiceVariance } from "../../scripts/measure/stats.mjs";

test("counts combat and gate losses, pressure, and recovery on fighting ticks", () => {
  const game = newGame(0, settings);
  game.run = { ...game.run, phase: "section", section: 1 };
  const zombie = { x: game.x, y: field.squadY - 40, health: 1 };
  game.zombies = [zombie];
  const observer = newObserver(game);
  zombie.health = 0;
  game.zombies = [];
  game.kills += 1;
  game.squad.pop();
  game.lost += 1;
  observer.step(game, 1);
  game.squad.push(soldier("Boone"), soldier("Ivy"), soldier("Kit"));
  for (let tick = 2; tick <= 300; tick += 1) observer.step(game, tick);
  const row = { used: false, gates: [{ kind: "deal", value: 60 }] };
  game.rows = [row];
  game.notes = [{ age: 0, text: "Squad full: +30% firepower" }];
  observer.step(game, 301);
  game.notes = [];
  row.used = true;
  game.squad.pop();
  game.lost += 1;
  game.run = { ...game.run, phase: "pick" };
  observer.step(game, 302);

  expect(observer.result(game)).toMatchObject({
    sectionsCleared: 1,
    pressurePeaks: { 1: 0 },
    medianLossToGainSeconds: 1 / 60,
    falls: 1,
    comebackShare: 1,
    section: {
      nearMissesPerMinute: 3600 / 302,
      fullShare: 300 / 302,
      quietShare: 1,
      fightersLost: 1,
      gateLosses: 1,
      recruitsWasted: 2,
      soldiersGained: 3,
    },
    firepowerLost: [{ tick: 1, soldiers: 1, share: expect.any(Number) }],
  });
});

const record = (seed, win) => ({ seed, metrics: { win, picks: {} } });

test("pairs by seed and uses a Student interval on paired differences", () => {
  const a = [record(1, 0), record(2, 1), record(3, 0)];
  const b = [record(4, 0), record(2, 1), record(3, 1)];
  const [row] = compare(a, b);
  expect(row).toMatchObject({
    pairs: 2,
    A: 0.5,
    B: 1,
    "B minus A": 0.5,
    result: "can't tell",
  });
  expect(row["95% CI"][0]).toBeCloseTo(-5.8531);
  expect(row["95% CI"][1]).toBeCloseTo(6.8531);
  expect(() => compare(a, [record(4, 1)])).toThrow(/no seeds/);
});

test("identical choices score zero even with large changes between futures", () => {
  expect(
    choiceVariance([
      [1, 1, 1],
      [9, 9, 9],
      [5, 5, 5],
    ]),
  ).toBe(0);
  expect(
    choiceVariance([
      [0, 2],
      [6, 8],
    ]),
  ).toBe(1);
  expect(
    choiceVariance([
      [0, 2],
      [8, 6],
    ]),
  ).toBe(-1);
});

test("accepts an unfinished replay and rejects a changed tick or digest", () => {
  const driver = newDriver(settings, () => 42, {
    traceable: true,
    muted: true,
    battery: false,
  });
  driver.send({ type: "keydown", key: "Enter" });
  driver.frame(1000);
  driver.frame(1020);
  const replay = driver.record("measure-test");
  expect(measureLog(replay)).toMatchObject([{ game: 1, finished: false }]);
  const [first, ...rest] = replay.events;
  for (const changed of [{ tick: 99 }, { digest: "wrong" }]) {
    expect(() =>
      measureLog({ ...replay, events: [{ ...first, ...changed }, ...rest] }),
    ).toThrow(/Replay differs at step 1/);
  }
});

test("reports an offer left open when a replay ends at a choice", () => {
  const game = newGame(0, settings);
  const observer = newObserver(game);
  game.run = { ...game.run, phase: "road", section: 1 };
  game.forks = ["supply", "elite"];
  const metrics = observer.result(game);
  expect(metrics.picks.road).toEqual([
    { section: 2, offered: ["supply", "elite"] },
  ]);
  const offer = compare([{ seed: 0, metrics }], [{ seed: 0, metrics }]).find(
    ({ metric }) => metric.startsWith("road."),
  );
  expect(offer).toMatchObject({ A: 1, B: 1 });
});

test("records a second game when a replay restarts on the same seed", () => {
  const driver = newDriver(
    { ...settings, frameCap_fps: 10, roadSpeed_pxps: 250 },
    () => 42,
    {
      traceable: true,
      muted: true,
      battery: false,
    },
  );
  driver.send({ type: "keydown", key: "Enter" });
  for (
    let frame = 0;
    frame < 1600 && driver.app.game.run.phase !== "over";
    frame += 1
  ) {
    const { phase } = driver.app.game.run;
    if (phase === "pick" || phase === "road")
      driver.send({ type: "keydown", key: "Enter" });
    driver.frame(1000 + frame * 100);
  }
  expect(driver.app.game.run.phase).toBe("over");
  driver.send({ type: "keydown", key: "r" });
  expect(measureLog(driver.record("measure-test"))).toMatchObject([
    { game: 1, finished: true },
    { game: 2, finished: false },
  ]);
}, 20_000);

test("accepts numeric overrides and rejects malformed values", () => {
  expect(
    overrides(["sectionLength_s=42", "grenadeRadius=50", "gateRaise=0"]),
  ).toEqual({
    sectionLength_s: 42,
    grenadeRadius: 50,
    gateRaise: 0,
  });
  expect(() => overrides(["mistyped=4"])).toThrow(/Unknown setting/);
  expect(() => overrides(["grenadeRadius=NaN"])).toThrow(/finite number/);
  expect(() => overrides(["grenadeRadius=2=4"])).toThrow(/finite number/);
  expect(() => overrides(["grenadeRadius= "])).toThrow(/finite number/);
});

test("reports offers and taken options as paired counts", () => {
  const game = newGame(0, settings);
  game.run = { ...game.run, phase: "pick", section: 1 };
  game.perks = ["scav", "scatter"];
  const observer = newObserver(game);
  game.run = { ...game.run, phase: "road" };
  game.forks = ["supply", "elite"];
  game.levels = { scav: 1 };
  observer.sync(game, 60);
  game.run = { ...game.run, section: 2, phase: "section" };
  game.fork = "supply";
  observer.sync(game, 60);
  const metrics = observer.result(game);
  expect(metrics.picks).toEqual({
    perk: [{ section: 1, offered: ["scav", "scatter"], taken: "scav" }],
    road: [{ section: 2, offered: ["supply", "elite"], taken: "supply" }],
  });
  const empty = record(0, 0);
  const rows = compare([empty], [{ seed: 0, metrics }]);
  expect(rows.find(({ metric }) => metric === "perk.scav.taken")).toMatchObject(
    { A: 0, B: 1 },
  );
});

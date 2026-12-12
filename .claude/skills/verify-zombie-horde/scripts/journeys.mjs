// One journey for each file in ../features. `open` starts a session at an
// address, and `browser` is undefined in a headless run.
import { execFileSync } from "node:child_process";
import path from "node:path";
import { seedLink } from "./session.mjs";

function inPhase(phase) {
  return ({ run }) => run.phase === phase;
}

async function prove(session) {
  session.lose();
  return session.save();
}

async function start({ open }) {
  let game;
  for (const begin of [
    () => game.key("Enter"),
    () => game.press({ type: "start" }),
    () => game.tap(180, 300),
  ]) {
    game = await open("?seed=8&trace");
    game.frames(1);
    game.sees("Tap or press a key to start");
    await game.shot("title");
    begin();
    game.sees("Section 1/8");
    await game.shot("started");
    await prove(game);
  }
  await walkersBetweenEvents(open);
}

// A frame that adds a zombie but no road event shows the stream.
async function walkersBetweenEvents(open) {
  const game = await open("?seed=8&trace");
  game.key("Enter");
  let isBetween = false;
  for (let frame = 0; frame < 60 * 10 && !isBetween; frame += 1) {
    const { next, zombies } = game.game();
    const before = zombies.length;
    game.frames(1);
    const after = game.game();
    isBetween = after.next === next && after.zombies.length > before;
  }
  game.check(isBetween, "a walker comes on between two road events");
  await game.shot("stream");
  await prove(game);
}

async function steering({ open }) {
  const game = await open("?seed=8&trace");
  game.key("Enter");
  const x = () => game.game().x;
  const hold = (key) => {
    game.send({ type: "keydown", key });
    game.frames(20);
    game.send({ type: "keyup", key });
    game.frames(30);
  };
  for (const [key, side] of [
    ["ArrowLeft", -1],
    ["ArrowRight", 1],
    ["a", -1],
    ["d", 1],
  ]) {
    const before = x();
    hold(key);
    game.check(side * (x() - before) > 30, `${key} steers`);
  }
  for (const [kept, tapped, side] of [
    ["ArrowLeft", "a", -1],
    ["d", "ArrowRight", 1],
  ]) {
    game.send({ type: "keydown", key: kept });
    game.key(tapped);
    const before = x();
    game.frames(25);
    // The squad goes at most 60 units further once nothing is held.
    const isMoving = side * (x() - before) > 70;
    game.check(isMoving, `${kept} still steers after ${tapped} is let go`);
    game.send({ type: "keyup", key: kept });
    game.frames(30);
  }
  const before = x();
  game.send({ type: "down", x: 180, y: 400 });
  game.send({ type: "move", x: 120, y: 400 });
  game.frames(60);
  game.check(x() < before - 60, "a drag steers");
  await game.shot("dragged");
  game.send({ type: "up" });
  await prove(game);
  await twoFingers(open);
}

async function twoFingers(open) {
  const game = await open("?seed=8&trace");
  game.key("Enter");
  const thumb = { pointer: 1 };
  game.send({ type: "down", x: 180, y: 400, ...thumb });
  game.send({ type: "move", x: 120, y: 400, ...thumb });
  game.frames(60);
  const { x } = game.game();
  game.press({ type: "grenade" }, { pointer: 2 });
  game.frames(30);
  game.check(game.game().grenadeWait > 0, "a second finger throws a grenade");
  game.check(game.game().x === x, "the squad stays where the first put it");
  await game.shot("thrown-while-dragging");
  game.send({ type: "move", x: 180, y: 400, ...thumb });
  game.frames(60);
  game.check(game.game().x > x + 60, "the first finger still steers");
  game.send({ type: "up", ...thumb });
  // A finger at the edge whose lift never comes, as iOS sometimes does.
  game.send({ type: "down", x: 31, y: 400, pointer: 3 });
  game.frames(30);
  const still = game.game().x;
  const next = { pointer: 4 };
  game.send({ type: "down", x: 180, y: 400, ...next });
  game.send({ type: "move", x: 120, y: 400, ...next });
  game.frames(60);
  game.check(
    game.game().x < still - 60,
    "a still finger cannot block steering",
  );
  await game.shot("steered-past-still-finger");
  game.send({ type: "up", ...next });
  await prove(game);
}

async function grenade({ open }) {
  const game = await open("?seed=8&trace");
  game.key("Enter");
  const isWaiting = () => game.game().grenadeWait > 0;
  for (const [name, launch] of [
    ["Space", () => game.key(" ")],
    ["the button", () => game.press({ type: "grenade" })],
  ]) {
    game.check(!isWaiting(), "the grenade is ready");
    launch();
    game.check(isWaiting(), `${name} throws a grenade`);
    game.check(game.game().blasts.length > 0, "it explodes");
    await game.shot(`thrown-with-${name.replace(" ", "-")}`);
    const wait = game.game().grenadeWait;
    launch();
    game.check(game.game().grenadeWait < wait, "a second throw has to wait");
    game.frames(60 * 8);
  }
  await prove(game);
}

async function gatesAndCrates({ open }) {
  const game = await open("?seed=1&trace");
  game.key("Enter");
  game.play(({ rows }) => rows.some(({ y }) => y >= 40));
  const total = () =>
    game.game().rows[0].gates.reduce((sum, { value }) => sum + value, 0);
  const before = total();
  await game.shot("gates");
  game.frames(120);
  game.check(total() > before, "shots raise a gate");
  await game.shot("raised");
  const gains = () => {
    const { squad, boost } = game.game();
    return [squad.length, boost];
  };
  const had = gains();
  game.play(({ rows }) => rows.every(({ used }) => used));
  const [soldiers, power] = gains();
  game.check(
    soldiers !== had[0] || power !== had[1],
    "driving through a gate changes squad size or firepower",
  );
  const rewards = new Set(["Recruit", "+10% firepower"]);
  game.play(({ crates }) => crates.some(({ y }) => y >= 65));
  await game.shot("crate");
  game.play(({ notes }) => notes.some(({ text }) => rewards.has(text)));
  await game.shot("reward");
  await prove(game);
}

async function perks({ open }) {
  const game = await open("?seed=8&trace");
  game.play(inPhase("pick"));
  game.sees("Section 1 cleared: pick a perk");
  await game.shot("offer");
  const [, second] = game.game().perks;
  game.key("ArrowDown");
  game.check(game.app.selected === 1, "the arrow keys move the choice");
  game.key("Enter");
  game.check(game.game().levels[second] === 1, "Enter takes the second perk");
  game.play(inPhase("pick"));
  const [first] = game.game().perks;
  const level = game.game().levels[first] ?? 0;
  game.press({ type: "choose", index: 0 });
  game.check(game.game().levels[first] > level, "a tap takes the first perk");
  await prove(game);
  await leftOnPerks(open);
}

async function leftOnPerks(open) {
  const game = await open("?seed=8&trace");
  game.play(({ clock }) => clock > 49);
  game.send({ type: "keydown", key: "ArrowLeft" });
  game.play(inPhase("pick"));
  game.send({ type: "hide" });
  game.key("Enter");
  game.key("Enter");
  // The key took the squad to the left edge, where it would stand still anyway.
  const { x } = game.game();
  game.send({ type: "down", x: 180, y: 400 });
  game.send({ type: "move", x: 240, y: 400 });
  game.frames(60);
  game.check(game.game().x > x + 60, "leaving the page lets go of a held key");
  await game.shot("dragged-after-leaving");
  game.send({ type: "up" });
  game.send({ type: "keyup", key: "ArrowLeft" });
  await prove(game);
}

async function roads({ open }) {
  const game = await open("?seed=8&trace");
  game.play(inPhase("road"));
  game.sees("Pick the road for section 2");
  await game.shot("roads");
  const [, second] = game.game().forks;
  game.press({ type: "choose", index: 1 });
  game.check(game.game().fork === second, "a tap takes the second road");
  game.sees("Section 2/8");
  await game.shot("section-2");
  game.play(inPhase("road"));
  const [, other] = game.game().forks;
  game.key("ArrowDown");
  game.key("Enter");
  game.check(game.game().fork === other, "the arrow keys move the choice");
  await prove(game);
  await twiceBeforeTheRoads(open);
}

async function twiceBeforeTheRoads(open) {
  const game = await open("?seed=8&trace");
  const card = { x: 180, y: 112 };
  for (const [name, down, up, input] of [
    ["tap", "down", "up", card],
    ["Enter", "keydown", "keyup", { key: "Enter" }],
    ["Space", "keydown", "keyup", { key: " " }],
  ]) {
    const choose = () => {
      game.send({ type: down, ...input });
      game.send({ type: up, ...input });
    };
    game.play(inPhase("pick"));
    choose();
    choose();
    game.check(inPhase("road")(game.game()), `a second ${name} picks no road`);
    game.frames(1);
    game.sees("Pick the road for section");
    await game.shot(`roads-after-two-${name}`);
    const [first] = game.game().forks;
    choose();
    game.frames(1);
    game.check(game.game().fork === first, `a later ${name} picks the first`);
  }
  await prove(game);
}

async function bosses({ open }) {
  const game = await open("?seed=8&trace");
  game.play(inPhase("boss"));
  game.check(game.game().run.section === 3, "the first boss ends section 3");
  game.frames(120);
  game.sees("Mini-boss");
  await game.shot("boss");
  game.play(inPhase("pick"));
  game.check(game.game().boss === undefined, "the boss is beaten");
  await game.shot("beaten");
  await prove(game);
}

async function pause({ open }) {
  const game = await open("?seed=8&trace");
  game.key("Enter");
  const resumes = [
    () => game.key("Enter"),
    () => game.press({ type: "resume" }),
  ];
  for (const [index, [name, stop]] of [
    ["P", () => game.key("p")],
    ["Escape", () => game.key("Escape")],
    ["the button", () => game.press({ type: "pause" })],
    ["leaving the page", () => game.send({ type: "hide" })],
  ].entries()) {
    game.send({ type: "keydown", key: "ArrowLeft" });
    game.frames(5);
    stop();
    const { time, x } = game.game();
    game.frames(60);
    game.sees("Paused");
    game.check(game.game().time === time, `${name} stops the game`);
    game.check(game.app.held.size === 0, "pausing lets go of steering");
    await game.shot(`paused-${index + 1}`);
    game.send({ type: "keyup", key: "ArrowLeft" });
    resumes[index % 2]();
    game.frames(60);
    game.check(game.game().time > time, "it resumes");
    game.check(game.game().x === x, "the squad stays where it was");
  }
  await prove(game);
}

async function endScreen({ open }) {
  const game = await open("?seed=8&trace");
  for (const [again, name] of [
    [() => game.press({ type: "again", isSameRoad: true }), "same-tap"],
    [() => game.key("r"), "same-key"],
    [() => game.press({ type: "again", isSameRoad: false }), "new-tap"],
    [() => game.key("n"), "new-key"],
  ]) {
    game.lose();
    game.sees("Squad lost");
    await game.shot(name);
    const { seed } = game.game();
    again();
    game.sees("Section 1/8");
    const isSame = game.game().seed === seed;
    game.check(isSame === name.startsWith("same"), `${name} picks the road`);
  }
  await prove(game);
  await heldThroughRestart(open);
}

async function heldThroughRestart(open) {
  const game = await open("?seed=8&trace");
  game.key("Enter");
  for (const again of ["r", "n"]) {
    game.send({ type: "keydown", key: "ArrowLeft" });
    game.lose();
    game.key(again);
    const { x } = game.game();
    game.frames(20);
    game.check(game.game().x === x, `${again} lets go of a held key`);
    game.send({ type: "keydown", key: "ArrowRight" });
    game.frames(20);
    game.check(game.game().x > x + 30, "the other key then steers");
    await game.shot(`steers-after-${again}`);
    game.send({ type: "keyup", key: "ArrowRight" });
    game.send({ type: "keyup", key: "ArrowLeft" });
  }
  await prove(game);
}

async function win({ open }) {
  // The bot wins seed 1 but loses seed 8, which the other journeys use.
  const game = await open("?seed=1&trace");
  game.play(inPhase("win"));
  game.sees("Run complete");
  await game.shot("won");
}

async function switches({ open }) {
  const game = await open("?seed=8&trace");
  game.frames(1);
  game.sees("Sound: on");
  game.sees("Battery saver: off");
  game.press({ type: "mute" });
  game.press({ type: "battery" });
  game.sees("Sound: off");
  game.sees("Battery saver: on");
  await game.shot("switched");
  const reopened = await open("?seed=8&trace", { muted: true, battery: true });
  reopened.frames(2);
  await reopened.shot("reopened");
  reopened.key("Enter");
  reopened.frames(60);
  reopened.key("p");
  reopened.frames(2);
  reopened.sees("Battery saver: on");
  reopened.key("Enter");
  await prove(reopened);
}

async function seedLinks({ open, browser, build }) {
  const old = await open("?seed=8&build=old&trace");
  old.frames(1);
  old.sees("Different build: this run may differ");
  old.sees("seed 8");
  await old.shot("old-build");
  old.lose();
  old.press({ type: "copy" });
  await old.shot("copied");
  const link = seedLink(
    browser?.page.url() ?? "https://headless.invalid/",
    8,
    build,
  );
  const copied = await browser?.page.evaluate(() =>
    navigator.clipboard.readText(),
  );
  old.check((copied ?? link) === link, `the link is ${link}`);
  await old.save();
  const current = await open(new URL(link).search);
  current.frames(1);
  current.sees("seed 8");
  current.check(current.app.linkNotice === "", "no warning on this build");
  await current.shot("opened-link");
  const invalid = await open("?seed=abc");
  invalid.frames(1);
  invalid.sees("Invalid seed ignored");
  await invalid.shot("invalid");
}

async function replays({ open }) {
  const plain = await open("?seed=8");
  plain.lose();
  const isOffered = plain.texts().includes("Save run log");
  plain.check(!isOffered, "only ?trace offers the run log");
  await plain.shot("without-trace");
  const game = await open("?seed=8&trace");
  game.lose();
  game.sees("Save run log");
  await game.shot("with-trace");
  const file = await game.save();
  execFileSync(process.execPath, ["scripts/replay.mjs", file], {
    stdio: "inherit",
  });
}

async function frameTimes({ show, folder }) {
  const page = await show("?perf=200");
  await page.locator("#perf[data-frames]").waitFor();
  await page.waitForFunction(() => {
    const { frames, zombies } =
      globalThis.document.querySelector("#perf").dataset;
    return JSON.parse(frames).length >= 300 && Number(zombies) >= 150;
  });
  const zombies = await page.locator("#perf").getAttribute("data-zombies");
  console.log(`  ok: ${zombies} zombies on the road`);
  console.log(`  ok: ${await page.locator("#perf").textContent()}`);
  await page.screenshot({ path: path.join(folder, "perf.png") });
}

async function selfcheck({ show, folder }) {
  const page = await show("?selfcheck");
  await page.locator('[data-status="pass"]').waitFor();
  console.log(`  ok: ${await page.locator("[data-status] p").textContent()}`);
  await page.screenshot({ path: path.join(folder, "selfcheck.png") });
}

export const journeys = {
  start,
  steering,
  grenade,
  "gates-and-crates": gatesAndCrates,
  perks,
  roads,
  bosses,
  pause,
  "end-screen": endScreen,
  switches,
  "seed-links": seedLinks,
  replays,
};

// A win is ten minutes of frames, too many to draw on the page.
export const headlessJourneys = { win };

// These need a real page and its real clock.
export const pageJourneys = { perf: frameTimes, selfcheck };

export function selected(names, known) {
  const wanted = names.includes("all") ? Object.keys(known) : names;
  if (wanted.length > 0 && wanted.every((name) => Object.hasOwn(known, name)))
    return wanted;
  const choices = ["all", ...Object.keys(known)].join(" | ");
  throw new Error(`Usage: drive.mjs doctor | [--headless] ${choices}`);
}

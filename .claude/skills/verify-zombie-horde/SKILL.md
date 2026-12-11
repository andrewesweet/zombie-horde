---
name: verify-zombie-horde
description: Drive Zombie Horde as a player does, on the real page in Chromium or through the headless driver, and keep screenshots and a replay as proof. Use it to prove that a change to play, input, screens, seed links or replays works, or to reproduce a bug a player would see.
---

# Verify Zombie Horde

The game is one canvas with no elements to select, so a screenshot alone does not
show what state it is in. `scripts/drive.mjs` solves this. It plays the headless
driver and the built page side by side with the same inputs and frame times. A
journey reads state from the headless game. At the end it saves the page's own
replay and checks that the two games matched after every frame.

[The feature map](features/README.md) has one file for each feature. Read the file
for the feature you changed before you drive it.

## Launch

You need Node 22 or later. The `replays` journey also needs Java, from `JAVA_HOME`
or `PATH`. Run these once, and the build again after each change to `src/`:

```sh
npm ci
npx playwright install chromium
npm run build
```

Each drive starts its own server on a free port and its own browser, and closes
both. Two drives can run side by side. There is nothing to leave running.

## Doctor

```sh
.claude/skills/verify-zombie-horde/scripts/drive.mjs doctor
```

It prints `Ready:` with the build and the address when `dist` matches the source,
the server answers and the game has started in Chromium. It changes nothing. Every
drive on the page runs it first.

| Message                                  | What to do                                          |
| ---------------------------------------- | --------------------------------------------------- |
| `dist is out of date: run npm run build` | Build again. The page would show older code.        |
| `ENOENT` for `dist/assets`               | Build. Nothing has been built yet.                  |
| `Executable doesn't exist`               | Run `npx playwright install chromium`.              |
| A timeout waiting for `canvas`           | The game did not start. Look for an error in `src`. |

## Drive

Run these from the root of the repository:

```sh
.claude/skills/verify-zombie-horde/scripts/drive.mjs pause perks    # on the page
.claude/skills/verify-zombie-horde/scripts/drive.mjs --headless all # no browser
```

For gate or perk pool changes, run `gates-and-crates perks grenade roads` to
check gate and crate rewards, perk picks, grenade controls and both road inputs.

A name is the name of a feature file, except `win`. Use `--headless` while you
work: all 13 of its journeys take about 20 seconds. On the page a journey takes one
to four minutes, and `all` took 20 minutes on 9 December 2026. Finish on the
page, because the headless run does not touch `src/browser/` or the drawing. `perf`
and `selfcheck` run only on the page, and `win` runs only without it.

The journeys are short functions in [`scripts/journeys.mjs`](scripts/journeys.mjs).
To prove something new, add to the journey for that feature. A session gives you:

| Call                                 | Effect                                                        |
| ------------------------------------ | ------------------------------------------------------------- |
| `open("?seed=8&trace")`              | Opens the page at that address                                |
| `key`, `tap`, `send`                 | A key press, a tap in field units, or one raw input           |
| `press({ type: "grenade" })`         | Taps a button where the game drew it                          |
| `frames(60)`                         | Advances one second                                           |
| `play(isDone)`                       | Lets the bot play until the condition holds                   |
| `lose()`                             | Stops steering until the squad is lost                        |
| `game()`, `app`, `sees("…")`         | Reads the state, or checks a label on the screen              |
| `check(isTrue, "claim")`             | Prints the claim, or fails with it                            |
| `await shot("name")`, `await save()` | Writes a screenshot and its labels, or saves and checks a run |

These use the mouse. For touch, add `pointer: 1` to a raw input, or pass
`{ pointer: 2 }` as the last argument of `press` or `tap`. Each number is a finger.

Calls reach the page at the next `shot` or `save`, so end each session with one of
them. The field is 360 by 640 units and the viewport is the same size, so one unit
is one pixel.

## Evidence

Each drive writes to `reports/verify/<time>/<feature>/<session>/`, which git
ignores:

- `<name>.png` is the page, and `<name>.txt` lists the labels the headless game
  expected on it. Open the image and compare them. Nothing else checks the drawing.
- `run.json` is the replay that the page saved. `npm run replay -- <file>` plays it
  again and checks its log against `CoreLoop`.

A proof has the action and the state after it, both from the page. The line
`the page matched the headless game on N frames` covers the state. Quote it with
the path of the evidence.

Three things are controlled, so do not claim them as proved: the clock that calls
each frame, the random seeds after the first, and the `blur` event that stands for
leaving the page. The `perf` and `selfcheck` journeys use the real clock. No
journey can hear sound.

## Cleanup

A drive closes its own browser and server, also when it fails. If you interrupt
one and it leaves a process, stop that process by the ID you started. Never stop
processes by name. Keep the evidence until the change has merged.

## Keep this skill true

A major change must bring this skill up to date with
`/maintain-verification-skill`. `npm run verification-sync` fails until it does.
[`sync.json`](sync.json) records the commit that the skill was last confirmed
against and a digest of each covered file.

Confirm the skill only as the last step of that upkeep, after `drive.mjs all` and
`drive.mjs --headless win` have passed and the change has been reviewed, both at the
same commit. Commit all your work first, because the next step takes out every
uncommitted change in `src`. Make a break there, save it and take it out, then confirm:

```sh
git diff -- src > break.patch && git restore src
npm run verification-sync -- --confirm verify-zombie-horde "$(git rev-parse HEAD)" \
  break.patch .claude/skills/verify-zombie-horde/scripts/drive.mjs --headless end-screen
```

The check must be a `--headless` drive. The command applies the break, checks that the
same drive then fails, and takes the break out again. `sync.json` keeps the break for
the reviewer. Break the part that you changed: if no check in this skill notices, the
skill does not cover your change yet.

Give the time that the upkeep took in the pull request. Never run the command only
to make CI pass. If `git show` cannot find the recorded commit, it came from a
squashed pull request. Run `git fetch origin <commit>`.

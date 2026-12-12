---
name: verify-zombie-horde-models
description: Check Zombie Horde's rules and screen flow against its two TLA+ models, CoreLoop and Screens, and check that the models still describe the code. Use it when a change touches src/core, src/game, model or test/dst, or when npm run model, npm run dst or a trace check fails.
---

# Verify the models of Zombie Horde

Two small models say what a correct run is. everystate checks every state of each model
inside its bounds. Further checks tie the models to the code.

| Model      | The promise                                                                                                            | What breaks for a player                                     |
| ---------- | ---------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------ |
| `CoreLoop` | A run visits eight sections in order, meets each boss, ends exactly when the squad is lost or the last boss falls.     | A run skips a boss, never ends, or is lost with a live squad |
| `Screens`  | Only play advances the run. Pausing, leaving the page or restarting lets go of steering. The same road keeps its seed. | The squad dies behind the pause screen, or drifts after it   |

[`model/README.md`](../../../model/README.md) explains each rule and says what the
models leave out. Read it before you change a model.

## Does your change touch verified code?

| Check                                                                                                          | Code it covers                                   | Bounds                                                                                                                                                                                                                                                                                               | Command                        |
| -------------------------------------------------------------------------------------------------------------- | ------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------ |
| `CoreLoop` rules                                                                                               | The model only                                   | 8 sections, at most 5 soldiers, scores up to 20                                                                                                                                                                                                                                                      | `npm run model`                |
| `CoreLoop` walks replayed through the core                                                                     | `src/core/run.ts`                                | The walks in `model/traces.json`                                                                                                                                                                                                                                                                     | `npm test`                     |
| Each core action allowed only where the model is                                                               | `src/core/run.ts`                                | Sampled states of each phase, in `test/core/run.test.ts`                                                                                                                                                                                                                                             | `npm test`                     |
| Game logs accepted by `TraceCheck`                                                                             | `src/core/run.ts` and its callers in `src/game/` | 20 bot runs, then every simulated run                                                                                                                                                                                                                                                                | `npm run model`, `npm run dst` |
| `Screens` rules                                                                                                | The model only                                   | 2 seeds and 3 tick values                                                                                                                                                                                                                                                                            | `npm run model`                |
| Every `Screens` step taken through the driver                                                                  | `src/game/input.ts`, `src/game/driver.ts`        | Every step in `model/screens-graph.json`, from every state reached, with one key and one finger. The test ends each fight itself                                                                                                                                                                     | `npm test`                     |
| Any input leads to a `Screens` step, only held input steers, and no choice counts before its question is drawn | `src/game/input.ts`, `src/game/driver.ts`        | Arrow keys, six other keys, a resize and leaving the page, from every state reached, once with one finger on the road and another on the road or every button, and once with A and D. A and D together with a finger, scheduled inputs and boss fights are left out. The test ends each fight itself | `npm test`                     |
| `Screens` walks replayed through the driver                                                                    | `src/game/input.ts`, `src/game/driver.ts`        | The part of each walk in `model/screens-walks.json` before a fight ends                                                                                                                                                                                                                              | `npm test`                     |
| Screen logs accepted by `ScreensTrace`                                                                         | `src/game/input.ts`, `src/game/driver.ts`        | Every simulated run, and three pinned runs for the 16 transitions                                                                                                                                                                                                                                    | `npm run dst`                  |
| Invariants after each step                                                                                     | `src/game/`                                      | The simulated runs                                                                                                                                                                                                                                                                                   | `npm run dst`                  |

The two rows of rules, the `Screens` step row and the input row are complete within
their bounds. The others are samples. The step row sends only inputs that the model
names. The input row sends its inputs on every screen. No verifier runs on this
TypeScript, so none of this proves the code. The models track the perk pick and its
resulting squad count. They leave out when a screen is drawn, perk identities and
levels, gate effects, positions, time, damage and balance.

## Run the checks

The checks run everystate, which `npm ci` installs. It takes TLC's command line and
exit codes, and it needs no Java.

```sh
npm test && npm run model && npm run dst
```

Run all three. `npm run model` alone misses a guard removed from `src/core/run.ts`,
because the bot never asks for a step that the guard refuses. `npm test` catches it.

While you work on one part, use the shortest check that covers it:

```sh
npx vitest run test/core                          # the core against CoreLoop
npx vitest run test/dst/screens-graph.test.ts test/dst/raw-input.test.ts # input against Screens
```

A trace event describes everything that one input did. Do not split an event in
`src/game/driver.ts` to make a trace pass: everystate would then accept a restart that lets
go of steering as a finger that the player lifted.

## Read a failure

Read every model-check result with pstack's `/statechart`. It gives a broken rule as its
shortest path in plain words, and draws the model when the rules hold. For the
charts in `model/README.md`, label a `CoreLoop` state by `phase` and a `Screens`
state by `screen`. `CoreLoop` has 2,899 states, too many to draw. In a scratch
copy of its configuration, set `MaxScore` to 0, which leaves 139.

| Message                                                | Meaning                                                                                                                                                                                       |
| ------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Invariant … is violated`                              | The model itself allows a bad state. Read the path.                                                                                                                                           |
| `Deadlock reached` in `TraceCheck`                     | The game took a step that `CoreLoop` does not allow. The last state is the one before that step.                                                                                              |
| `Deadlock reached` in `ScreensTrace`                   | One input changed the screen or held steering in a way that `Screens` does not allow. `Answers` lists what each input may do.                                                                 |
| `model/traces.json is stale`                           | The model changed. After an intended change, run `node scripts/model.mjs --write`.                                                                                                            |
| `model/screens-graph.json is stale`                    | The steps of `Screens` changed. Do the same.                                                                                                                                                  |
| `rejected` or `missed` in `screens-graph.test.ts`      | `rejected` lists the shortest inputs that end where the model does not allow. `missed` lists steps the game never took.                                                                       |
| `wrong` in `raw-input.test.ts`                         | The shortest inputs that end off the model, that steer with something other than what is held, that leave the squad moving after it was let go, or that answer a question before it is drawn. |
| `Simulation runs miss CoreLoop steps`                  | No simulated run reached a step of the model. Balance moved, or a step became impossible.                                                                                                     |
| A failure that names a file in `reports/dst-failures/` | Run `npm run replay -- <file>` to reproduce it.                                                                                                                                               |

`npm run model` also breaks some logs itself and checks that everystate rejects them. Each
prints only a line that says the log is rejected, so a printed `Deadlock reached` is
always a real failure.

To tell a bug from a wrong model, take the failing path and follow it in the code,
one step for each action. `CoreLoop` actions have the same names as the functions in
`src/core/run.ts`. For `Screens`, follow `src/game/input.ts`. If each step can
happen, the code is wrong. If one cannot, the model is. Never weaken a rule, reduce
a bound or rewrite the walks to make a failure pass.

## Change a model

1. Change the code and the model together, one function for each `CoreLoop` action.
2. Break the new rule in the code on purpose. Confirm that a check fails, and
   restore the code.
3. Run `node scripts/model.mjs --write` and review the new walks and steps.
4. If a screen transition is new, add it to `model/screens-steps.json` with a run
   that reaches it.
5. Draw the changed model with `/statechart` and update `model/README.md`.

Ask the owner before you remove a rule or a test.

## Breaks these checks have caught

Use one of these to show that the checks can still fail. Restore the code after it.

| Break                                                                                                       | Caught by                                       | Missed by                        |
| ----------------------------------------------------------------------------------------------------------- | ----------------------------------------------- | -------------------------------- |
| Remove both `allow` lines from `Enter` in `src/core/run.ts`                                                 | `npx vitest run test/core`                      | `npm run model`                  |
| Remove `release(app)` from `pause` in `src/game/input.ts`                                                   | `npx vitest run test/dst/screens-walks.test.ts` | `npm run model`                  |
| Remove `release(app)` from `again` in `src/game/input.ts`                                                   | `npx vitest run test/dst/screens-graph.test.ts` | `test/dst/screens-walks.test.ts` |
| Put `app.drag = undefined` in place of `release(app)` in the `hide` handler in `src/game/input.ts`          | `npx vitest run test/dst/raw-input.test.ts`     | `npm run model`                  |
| Remove the line that sets `target` from `release` in `src/game/input.ts`                                    | `npx vitest run test/dst/raw-input.test.ts`     | `test/dst/screens-graph.test.ts` |
| Let go of both keys of a side in `hold` in `src/game/input.ts` when either one lifts                        | `npx vitest run test/dst/raw-input.test.ts`     | `test/dst/screens-graph.test.ts` |
| Remove the line that compares `phase` with `scene.phase` from `choose` in `src/game/input.ts`               | `npx vitest run test/dst/raw-input.test.ts`     | `test/dst/screens-graph.test.ts` |
| Remove the line that sets `hasMoved` from `move` in `src/game/input.ts`                                     | `npx vitest run test/dst/raw-input.test.ts`     | `test/dst/screens-graph.test.ts` |
| Draw the walker stream from `Math.random` in place of `stream(...)` in `spawnStream` in `src/game/spawn.ts` | `npm run dst`                                   | `npm run model`                  |

## Keep this skill true

A major change must bring this skill up to date with
`/maintain-formal-verification-skill`. `npm run verification-sync` fails until it
does. [`sync.json`](sync.json) records the commit at which the models were last
confirmed to describe the code, and a digest of each covered file.

Confirm the skill only as the last step of that upkeep, after you have read every
change to the covered files, all three commands have passed and the change has been
reviewed, all at the same commit. Commit all your work first, because the next step
takes out every uncommitted change in `src` and `model`. Make a break there, save it
and take it out, then confirm:

```sh
git diff -- src model > break.patch && git restore src model
npm run verification-sync -- --confirm verify-zombie-horde-models "$(git rev-parse HEAD)" \
  break.patch npx vitest run test/dst/raw-input.test.ts
```

The command applies the break, checks that the same command then fails, and takes the
break out again. `sync.json` keeps the break for the reviewer. Break the part that you
changed: if no check in this skill notices, the skill does not cover your change yet.

Give the time that the upkeep took in the pull request. Never run the command only
to make CI pass. If `git show` cannot find the recorded commit, it came from a
squashed pull request. Run `git fetch origin <commit>`.

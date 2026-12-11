# Handoff

Work on Zombie Horde is paused. This document lets another agent or developer
continue from the repository alone. It describes `main` at
[`a743d7d`](https://github.com/andrewesweet/zombie-horde/commit/a743d7d559ded830bb120335c367ef285f6189d9)
on 9 December 2026.

The game is playable and published. Runs are reproducible from a seed, and a
simulation plays whole games and checks them against two formal models. The last
approved piece of work, the
[verification skills and the major-change rule](handoff/verification-skills-spec.md),
was built after this page was written. The sections on it below say so.

## Read in this order

1. This page.
2. The two verification skills:
   [the game](../.claude/skills/verify-zombie-horde/SKILL.md) and
   [the models](../.claude/skills/verify-zombie-horde-models/SKILL.md).
3. The [README](../README.md), the [model notes](../model/README.md) and
   [CLAUDE.md](../CLAUDE.md).
4. The background pages below, when you need the reason for something.

| Page                                                                   | What it keeps                                                                |
| ---------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| [Verification skills](handoff/verification-skills-spec.md)             | The specification the two verification skills were built from                |
| [Reproducibility and simulation plan](handoff/reproducibility-plan.md) | The approved plan for seeds, replays and simulation, with what each PR did   |
| [Prototype plan](handoff/prototype-plan.md)                            | The approved plan for the checks, the core model, the game and the play page |
| [Genre research](handoff/genre-research.md)                            | Why the game is designed this way, with sources                              |
| [Simulation timing](handoff/simulation-timing.md)                      | Where `npm run dst` spends its time, and what could make it faster           |

## What the owner wants

The owner is the copyright holder,
[@andrewesweet](https://github.com/andrewesweet). These are the goals they set.

- Build a browser game whose core is the scrolling horde mission that games such
  as Z Route: Redemption show in their adverts. The mission is the whole game.
  There is no base building, and nothing is bought outside a run.
- Make the choices inside a run decide the result. Gates have real costs, threats
  can be dodged, and the squad is a build.
- Keep the code public under a strong copyleft licence, with room to sell
  commercial licences. Outside contributions therefore need a contributor
  agreement.
- Make the project able to test and improve itself. The latest direction, in the
  owner's words: "let's focus on maximising our ability to self test and improve
  the game. I want game seeds to be precisely reproducible for players and the
  whole game to be testable using deterministic simulation testing, which should
  tie-in with our trace validation from our formal models."

## Standing project rules

The owner set two rules for all work here. Both are quoted in full. The first is
about checks and models:

> In zombie-horde, keep a highly strict and opinionated CI: maximally fussy
> linting, formatting and type checking, warnings as errors, static analysis, and
> "CRAP score <= 7". Tests include property and mutation testing where useful.
> Formally model the core game loop, check it thoroughly for defects and simplify
> it as far as possible. Use the model both to generate an implementation
> acceptance test suite and for trace verification, in a dual-pronged model-based
> testing strategy. Use pstack extensively: every (sub)agent root prompt must
> start with /poteto-mode or /poteto-agent, and pstack defaults to its lowest
> effort level.

The second is about reproducible play:

> In zombie-horde, keep game seeds precisely reproducible for players, and keep
> the whole game testable by deterministic simulation testing tied to the formal
> models' trace validation. In every "major change", use pstack's /statechart,
> /maintain-verification-skill and /maintain-formal-verification-skill to keep
> these mechanisms comprehensive and up to date.

The owner defined a major change as any change to the game's rules, flow, input
handling or models. Drawing and sound changes are exempt.

[CLAUDE.md](../CLAUDE.md) gives the steps for the second rule, and
`npm run verification-sync` fails when a major change skips them.

Two more decisions apply to all work:

- Ask the owner before you delete a test that was already there.
- Do not change `LICENSE`, the licensing text in `CONTRIBUTING.md`, or the
  README's licence, commercial licence and contributing sections without the
  owner's approval.

### pstack

pstack is a set of agent skills. It is not copied into this repository. Install it
in Claude Code from its public marketplace:

```text
/plugin marketplace add cursor/plugins
/plugin install pstack@cursor-plugins
```

The work so far used version 0.15.36. Claude Code adds the plugin name to the
commands, so `/poteto-mode` is `/pstack:poteto-mode`.
[`.claude/rules/pstack-models.md`](../.claude/rules/pstack-models.md) sets the
small budget, which is pstack's lowest and means medium reasoning effort.

`CLAUDE.md` mentions sessions run by an orchestration app called Infinitary. If
you do not use it, only that paragraph's point about reading the pstack
instructions applies to you.

## Current state

### What is merged

| Pull request                                              | Result                                                                                     |
| --------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| [#1](https://github.com/andrewesweet/zombie-horde/pull/1) | pstack settings and the strict CI                                                          |
| [#2](https://github.com/andrewesweet/zombie-horde/pull/2) | The `CoreLoop` TLA+ model, checked by TLC, and the traces the game core must replay        |
| [#3](https://github.com/andrewesweet/zombie-horde/pull/3) | Model rules for the order of sections and phases, and a check that traces cover every step |
| [#4](https://github.com/andrewesweet/zombie-horde/pull/4) | The playable game                                                                          |
| [#5](https://github.com/andrewesweet/zombie-horde/pull/5) | The [play page](https://andrewesweet.github.io/zombie-horde/), published after each merge  |
| [#6](https://github.com/andrewesweet/zombie-horde/pull/6) | Separate random streams, engine-independent arithmetic, replays, three-browser checks      |
| [#7](https://github.com/andrewesweet/zombie-horde/pull/7) | Seed links                                                                                 |
| [#8](https://github.com/andrewesweet/zombie-horde/pull/8) | Whole-game simulation, the `Screens` model, failure replays and the nightly sweep          |

### What was checked for this handoff

These facts describe the merged game as of 9 December 2026, before the pool was reduced.

- `main` is at `a743d7d`. Pull requests 1 to 8 are merged. No other pull request
  and no issue was open.
- The [latest CI run on `main`](https://github.com/andrewesweet/zombie-horde/actions/runs/48277504983)
  passed: the full check, the fixed replays in Chromium, Firefox and WebKit,
  CodeQL and the deployment. The title and dependency checks run only on pull
  requests.
- The play page answered with HTTP status 200.
- The nightly simulation workflow is enabled but has never run on its schedule.
  Its first scheduled run is due on 10 December 2026.
- The only [nightly run so far](https://github.com/andrewesweet/zombie-horde/actions/runs/48258072605)
  was a manual proof on a temporary branch. Its 400-case sweep passed in about
  9 minutes. GitHub shows the run as failed because a second job failed on
  purpose, to prove that a failing replay is uploaded. Neither that job nor the
  manual trigger is on `main`.
- The `main` ruleset requires a pull request that is up to date with `main`, a
  squash merge, linear history, and these checks: Checks, CodeQL, Dependency
  review and Conventional title. It requires no approving review. The three
  browser replay jobs are not required for a merge, but the play page does not
  deploy unless they pass.
- One code scanning alert is open: `js/http-to-file-access`, a warning about
  `scripts/tlc.mjs`. It was accepted because the script writes the downloaded TLC
  file only when its SHA-256 hash matches the pinned one.
- `npm run ci` passed on a Linux computer with Node 26 and Java 25 for this
  documentation change. GitHub's runner uses Node 22.
- The mutation score of the core is 95.41%. The gate is 90%. The compressed build is
  187 KB, against a limit of 400 KB.
- A bot that never steers won 0 of 20 runs. A bot that steers won 19 of 20, with a
  median winning time of 9.5 minutes and a longest of 10.3 minutes.

These results come from the records of the merged work. They were not measured
again for this handoff:

- The simulation took 125 seconds on GitHub's runner. Its budget is 180 seconds.
- `?selfcheck` passed in Safari on an iPhone. The owner checked this.

Nobody played the published game by hand for this handoff.

### Smaller pool branch

Each row has two gates. Soldier and power gates appear from the first section.
Deals join the pool in section 3. The six perks are Scatter, Incendiary, Grenadier,
Medic, Lone wolves and Scavenger. The threat leaves perks out, because it used to
rise and cancel the perk that a player picked.

The bot played 300 seeds for each row below. With a perk fixed at level 3 and no
other perks, against 4.3% with none:

| Perk        | Runs won | Gain in points |
| ----------- | -------- | -------------- |
| Scavenger   | 25.7%    | 21             |
| Incendiary  | 25.7%    | 21             |
| Lone wolves | 22.0%    | 18             |
| Scatter     | 15.7%    | 11             |
| Grenadier   | 14.0%    | 10             |
| Medic       | 12.0%    | 8              |

The bot weighs each deal against the gate beside it and wins 70.3%. It wins 54.7%
when it never takes a deal and 8.3% when it always does. Which perk to take matters
less than intended: random picks win 74.0%, and a bot that picks for the size of
its squad wins 73.3%. The aim was for the second to win by 10 points or more.

### Known gaps

- No playtest by a person is recorded. The bot checks stand in for one, and they
  say nothing about whether the game is fun.
- Nobody has recorded listening to the sound.
- Touch control, clipboard copying and speed have not been checked on a real
  phone.
- `npm run perf` is not part of CI. Its last recorded result was 6.5 ms for the
  busiest 1% of frames at a quarter of the processor speed, against a limit of
  8 ms. It was measured on the prototype, before pull requests 6 to 8.
- The two fixed replays in `fixtures/replays.json` end in section 1. The
  three-browser check therefore does not reach bosses, picks or the end screen.
  The Node simulation does.
- Property tests and simulations are samples, not proofs. TLC checks the models
  completely only within their bounds.
- `SectionsOneAtATime` and `PhasesInOrder` largely repeat four older rules in
  `CoreLoop`. The older rules were kept because removing a check needs the
  owner's approval.
- The plan mentioned a "x2 soldiers" gate, a dash skill and pooled simulation
  objects. The game has none of them. The owner has not asked for them since.
- Without WebGL the game shows a message and does not start.

## Find your way around the code

| Path                                       | What it does                                                                                            |
| ------------------------------------------ | ------------------------------------------------------------------------------------------------------- |
| `src/core/`                                | Pure rules. `run.ts` has one function per `CoreLoop` action. Also random streams, road, gates and perks |
| `src/game/`                                | The simulation, screens, input, bot, replays and the headless driver                                    |
| `src/game/driver.ts`                       | `newDriver`, the one way to play the game. The browser, bot, replays and simulation all use it          |
| `src/browser/`                             | A thin shell that passes browser events to the driver, and the `?selfcheck` page                        |
| `src/drawing/renderer.ts`                  | Draws a scene with PixiJS on WebGL                                                                      |
| `src/sound/synth.ts`                       | Synthesized sounds                                                                                      |
| `model/`                                   | `CoreLoop` and `Screens`, their trace checks, and the generated walks                                   |
| `test/core/`, `test/game/`                 | Unit, property, acceptance and screen tests                                                             |
| `test/dst/`                                | The simulation's cases, pilots, invariants, pinned witness runs and failure replays                     |
| `scripts/simulation.mjs`                   | Runs `npm run dst`                                                                                      |
| `scripts/model.mjs`, `scripts/tlc.mjs`     | Run `npm run model`, and download and verify TLC 1.7.4                                                  |
| `fixtures/replays.json`                    | The replays that every browser engine must reproduce                                                    |
| `.github/workflows/ci.yml`                 | The checks, the browser replays and the deployment                                                      |
| `.github/workflows/nightly-simulation.yml` | The nightly sweep                                                                                       |

A run flows in one direction. An input or a frame time enters the driver. The
driver advances the simulation in fixed steps of 1/60 second. The simulation
changes the squad and score only through the `src/core/run.ts` functions and logs
each call. The driver then builds a scene, which the browser draws.

## Run the checks

For phone playtests and blind pairs, see [Run a playtest](playtesting.md).

Install Node 22 or later, Java, [actionlint](https://github.com/rhysd/actionlint)
and [uv](https://docs.astral.sh/uv/). Set `JAVA_HOME` if `java` is not on your
`PATH`. The first model check downloads TLC. Then run:

```sh
npm ci
npm run ci
```

| Command                              | Use it to                                                              |
| ------------------------------------ | ---------------------------------------------------------------------- |
| `npm run ci`                         | Run every check that the `Checks` job runs                             |
| `npm test`                           | Run the tests with coverage                                            |
| `npm run model`                      | Check both models, the generated walks and 20 bot runs with TLC        |
| `npm run dst`                        | Play and check the 100 fixed cases                                     |
| `npm run dst -- <master-seed> 300`   | Add 300 cases from another master seed, such as one from a nightly log |
| [`npm run measure`](measuring.md)    | Measure balance across bot seeds, replay logs and perk choices         |
| `npm run replay -- run.json`         | Replay a saved run and stop at the first difference                    |
| `npm run trace -- run.json`          | Check only a saved run's log against `CoreLoop`                        |
| `npm run browser-replays -- firefox` | Check the fixed replays in one browser, after `npm run build`          |
| `npm run fixtures`                   | Record the fixed replays again after an intended rule change           |
| `node scripts/model.mjs --write`     | Generate the model walks again after an intended model change          |
| `npm run perf`                       | Measure frame time in Chromium                                         |
| `npm run verification-sync`          | Check that the verification skills match the code they cover           |

Do not use `npm run fixtures` or `--write` to make an unexplained failure pass.

### If the nightly sweep fails

The sweep only reports. It never blocks a merge. It opens an issue, "Nightly
simulation is failing", or adds a comment while that issue is open. The report
describes up to five replays and lists the inputs that each failure needs. Shortening
stops after 8 minutes, and what is left may not be the shortest path.

1. Open the failed run that the issue links to. Note the master seed that its log
   prints.
2. Download the `simulation-failures` artifact.
3. Run `npm run replay -- <file>` on a file whose name starts with `short-`. Its
   events give the same failure as the whole replay.
4. If there is no replay, run `npm run dst -- <master-seed> 300`.
5. Find the cause in the game, the model or the test before you change any of
   them.

## Decisions to keep

The owner or an approved plan settled these. Do not reopen them without asking.

### The game

- A run is eight random road sections of 50 seconds, with bosses after sections 3,
  6 and 8, and takes about 10 minutes.
- The squad is three to five named soldiers, each with a gun and a skill. This
  replaced an earlier plan for a crowd of up to 150.
- Nothing carries over between runs except what the player remembers: the score,
  seed and medals on the end screen.
- Threat adapts to half of the strength that comes from soldiers and firepower, and
  not to perks. Scavenger hides part of the firepower as well. The same seed
  therefore fixes which zombies appear, but a stronger squad still meets more and
  tougher ones.
- Gate boosts add up. They do not multiply.

### Seeds and replays

- The same seed, settings and inputs give the same run in every browser. The
  simulation therefore uses only basic arithmetic, and ESLint enforces this.
- Each use of chance has its own random stream, so play in one place does not
  shift chance in another.
- A seed link from an older build plays the current game and shows a notice. Old
  builds are not kept online.
- Players choose a seed only by opening a link. The game has no seed box.
- Replay files stay behind `?trace`.

### The simulation and the models

- `CoreLoop` stays as small as possible. Screen flow has its own model, `Screens`.
- Zombies and other objects may appear outside the visible field. The simulation
  checks that their positions are finite. It checks field bounds only for the
  squad.
- A soldier's firing timer stops at zero. Before this fix, a soldier above
  60 shots a second built up a debt and later fired a burst. The owner chose to
  stop the timer rather than to relax the check.
  `test/game/soldier-cooldown.test.ts` covers it.
- Simulation ticks advance only during play. An input on a still screen is
  recorded at the tick where play stopped.
- The digest leaves out the redraw counter, copy and save requests, and notices,
  because they do not affect play.
- The simulation compares the passes of a case by their final digest, frame count
  and logs, for speed. Saved replays compare a digest after every event.
- The nightly sweep always includes the 100 fixed cases. Fresh seeds alone can
  miss a step that the coverage check needs.
- Seven pinned runs reach losses in sections 1 and 4 to 8 and at the section 6
  boss. The one in section 1 plays to lose, because ordinary play almost never
  loses there. Three
  more pinned runs cover the 16 screen transitions.
- TLC checks screen traces in groups of five, because 100 at once ran out of
  memory.
- If a change breaks a bot target, report it. Do not retune the balance to make
  the check pass.

### Tools

- The models use TLA+ and TLC, not Quint.
- The CRAP score comes from a small script in this repository.
- Mutation testing covers `src/core/` only.
- The game uses PixiJS for drawing and no game engine.
- `model/Traces.cfg` is a separate configuration because TLC's simulation mode
  reported a violation that looked false when it also checked temporal rules. The
  cause was not found.

## Next steps

1. Run `npm run ci` on `main` to confirm your setup.
2. Read the result of the first scheduled nightly run. It is the first proof that
   the schedule works.
3. Ask the owner what comes after that.

These ideas came up during the work. The owner has approved none of them:

- Have people play the game, on phones too, and listen to the sound.
- Add a fixed replay that reaches a boss, the picks and the end screen, so the
  browser check covers more of the game.
- Make the simulation faster. [Simulation timing](handoff/simulation-timing.md)
  names the two best places to look.
- Make the browser replay jobs required for a merge.
- Remove the older `CoreLoop` rules that the newer ones repeat.

## What this handoff leaves out

All merged work is on `main`. The branches behind the eight pull requests are
still on GitHub and hold their original commits, but they have nothing that `main`
lacks.

The pages under `docs/handoff/` replace planning and research notes that were kept
outside the repository. Screenshots, logs of temporary broken builds, throwaway
measurement scripts and an early preview of the game were left out. The game and
its tests have replaced them.

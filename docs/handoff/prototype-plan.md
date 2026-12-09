# Prototype plan

The owner approved this plan for the checks, the core model, the game and the play
page. All four parts are merged as pull requests
[1](https://github.com/andrewesweet/zombie-horde/pull/1) to
[5](https://github.com/andrewesweet/zombie-horde/pull/5). Six comments in the tests
cite "ZOH-7's plan". They mean this plan.

## What the owner chose

| Question                | Answer                                                                      |
| ----------------------- | --------------------------------------------------------------------------- |
| Shape of a run          | A roguelite run of random road sections, about 10 minutes                   |
| Squad                   | Three to five named soldiers, each with a gun and a skill                   |
| What carries over       | Nothing. Every run starts equal, with a score, a seed and medals at the end |
| Where it is delivered   | Pull requests, and a public play page on GitHub Pages                       |
| What it is built with   | TypeScript, drawing with WebGL through PixiJS                               |
| Where agents get pstack | From their own installation, not from a copy in the repository              |

The plan first proposed a crowd that starts at 10 and grows to 150. The choice of
named soldiers replaced it. Ignore any figure that assumes a crowd.

## Part 1: strict checks

- Prettier on every file. ESLint with the strict and stylistic type-checked rules of
  typescript-eslint, plus sonarjs and unicorn. A complexity of at most 7, no
  warnings, and a reason for every disable comment.
- `tsc` with `@tsconfig/strictest`. Vite fails on any warning. The game ships under
  400 KB compressed.
- CodeQL, knip, dependency-cruiser, jscpd, actionlint, zizmor, markdownlint and
  dependency review. The core must not import browser, drawing or sound code, and no
  import cycle may exist.
- Vitest fails on console warnings. The core has 100% line and branch coverage.
  Property tests use fixed seeds.
- A script scores every function as complexity² × (1 − coverage)³ + complexity and
  fails above 7. That is the CRAP score.
- Stryker mutates the core and fails below 90%. Pull requests run it incrementally,
  and `main` runs it in full.
- Titles follow Conventional Commits. Actions are pinned to commits and have the
  least permissions they need.

## Part 2: the core model

- `model/CoreLoop.tla` models one run as phases and events, with no positions.
- Its rules: the squad stays between 0 and the cap. A run is over exactly when the
  squad reaches 0. Bosses follow only sections 3, 6 and the last. Picks come only
  between sections. A win comes only after the last boss. The score never falls.
  Every run ends.
- The model has the fewest variables and actions that the rules need.
  [`model/README.md`](../../model/README.md) lists what was cut.
- TLC writes walks from a fixed seed, and the game core must replay each one. This is
  the first prong of the model-based testing.
- The core logs real runs, and TLC confirms that the model allows them. This is the
  second prong.

## Part 3: the game

- The core is a pure reducer with one function for each model action, under the
  model's names.
- One tap, click or key starts a run. Dragging, the arrow keys or A and D steer. The
  squad fires on its own.
- Sections 1 to 3 add kinds of enemy in steps. Section 1 teaches steering with
  walkers, gates and crates. Section 2 adds runners, barrels and wrecks. Section 3
  adds brutes and spitters.
- Gate rows hold two or three gates on different axes. Deals cost a share of the
  squad. Shooting a gate raises its number, but those shots hit no zombies. The
  strongest gate has a threat in its lane, visible before the choice.
- After each section the player picks one of three perks, then one of two roads.
  There are 12 perks with three levels, and three named synergies.
- Small bosses close sections 3 and 6, and a boss closes section 8.
- The end screen shows the score, kills, clean sections, time and seed, and restarts
  on the same road or a new one.
- For speed and battery: at most 60 frames a second, a battery saver at 30, nothing
  drawn again on still screens, a pause when hidden, and at most 2 pixels per point.
- The timing probe, `npm run perf`, slows the processor to a quarter. The busiest 1%
  of frames must stay under 8 ms, with at most 20 draw calls in a frame.

`src/game/settings.ts` holds the approved settings, and `src/game/balance.ts` holds
the numbers tuned with the bot.

## Part 4: the play page

A workflow publishes `main` to GitHub Pages after each merge once its checks pass.

## Why these tools

- TLA+ with TLC, rather than Quint, because pstack's formal skills use TLA+ by
  default and TLC can check traces.
- The repository has its own CRAP script because the packages for it were new and
  little used.
- Mutation testing covers only the core, where a missed defect costs most.
- TypeScript rather than Rust compiled to WebAssembly, because drawing took about 59
  times as long as the game's logic in the early preview. Faster logic would not have
  helped. Those figures came from a drawing method the game no longer uses.
- PixiJS rather than a game engine, so the game controls its own loop.

## Left out on purpose

Base building, progress between runs, accounts, leaderboards, adverts, payments, art
files, music, story, more maps, saving during a run, gamepads, other languages,
native apps, WebGPU and WebAssembly threads. Ask the owner before you add any of
them.

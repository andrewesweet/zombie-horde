# Reproducibility and simulation plan

The owner approved this plan in four parts. Parts 1 to 3 are merged. Part 4 has its
own page, [Verification skills](verification-skills-spec.md). This page keeps what
each merged part had to do, so you can tell an intended behaviour from an accident.

## The problem the plan solved

Before this work a seed fixed the road, the gates and the offers, but not the
zombies. Two ways of playing the same seed met different zombies on 19 of 20 seeds
after 30 seconds. A person's inputs were not recorded, so their run could not be
repeated. The bot called the simulation directly, so no test covered input,
screens, pausing and frame timing together.

"Precisely reproducible for players" was taken to mean two things:

- The same seed and the same play give the same run in every browser.
- Two players on one seed meet the same road, offers and chance.

## Part 1: every run follows from its seed and inputs

Merged as [#6](https://github.com/andrewesweet/zombie-horde/pull/6). The
requirements were:

- Chance comes from separate seeded streams. Each is a hash of the seed, a purpose,
  the section and the road event.
- A zombie's speed, pause and stop point depend only on the seed and its place in
  its event.
- Shield rolls and other chance rolls have their own stream in each section.
- Threat still adapts by 50%, so the number and toughness of zombies follow the
  squad.
- The simulation in `src/core/` and `src/game/` uses only add, subtract, multiply,
  divide, square root, floor, round, min, max and abs. Functions in the repository
  replace sine, cosine and powers, because the language standard lets each browser
  engine compute those differently. ESLint bans the rest, with `Math.random`,
  `Date` and `performance.now`.
- A headless driver runs the whole game as the browser does. The browser shell is a
  thin adapter over it. Drawing and sound stay outside it.
- Every outside source of change is a recorded input: frame times, pointer, keys,
  hiding, resizing, and each seed drawn for a new road.
- A replay file holds the build id, seed, settings, inputs with their step numbers,
  the run log and state digests.
- `npm run replay` stops at the first step whose digest differs, then checks the log
  with TLC.
- With `?trace`, the end screen saves a replay file.
- The bot plays through the inputs a person uses. A bot that never steers wins 0 of
  20 runs. A bot that steers wins at least 12. A full run takes 9 to 11 minutes.
- A CI job replays a fixed set of replays in Chromium, Firefox and WebKit. Each
  digest must equal the one from Node.
- `?selfcheck` replays the same set in the visitor's browser. WebKit on Linux is not
  Safari on an iPhone, so only a real device can confirm that case. The owner did.

One bot win took 11.506 minutes during the build, against a limit of 11.5. The
builder changed the label of one random stream, which gave other chance draws, and
left the balance alone.

## Part 2: seed links

Merged as [#7](https://github.com/andrewesweet/zombie-horde/pull/7). The
requirements were:

- `?seed=N` starts that seed, for a whole number from 0 to 4,294,967,295. Any other
  value is ignored with a short notice.
- **Copy seed link** on the end screen copies the play page's address with the seed
  and the build id.
- The title screen shows the seed when the game opens from a link.
- A link from another build plays the current game and says that the run may differ.

The owner chose the last point over keeping every old build online, and chose links
over a box for typing a seed.

## Part 3: deterministic simulation testing

Merged as [#8](https://github.com/andrewesweet/zombie-horde/pull/8). The
requirements were:

- `npm run dst` plays about 100 cases from one fixed master seed inside
  `npm run ci`, within 3 minutes on GitHub's runner.
- Each case picks a seed, a pilot, frame timings and interruptions. The pilots are
  the bot, an idle player, random taps and keys, a menu masher and a pauser.
- Frame timings include 30, 60 and 144 frames a second and long frames.
  Interruptions include hiding, resizing, and restarting on the same or a new road.
- After every step the simulation checks that the named squad equals the run's count
  with unique names, that positions are finite and that cooldowns are not negative.
- It also checks that the score never falls, and that nothing moves while the game
  is paused or on a menu.
- Each case runs twice, and once more from its recorded inputs. All three must end
  the same.
- TLC checks every run log against `CoreLoop`.
- A small model, `Screens`, covers the title, play, pause, pick, road and end
  screens. Its walks replay through the game as acceptance tests, and every
  simulated screen log passes its trace check.
- The `Screens` rules are: pause only during a fight, nothing advances on a still
  screen, the same road keeps its seed, and pausing releases held steering.
- The simulation fails when its runs miss any approved step of either model.
- A failure prints its case and writes a replay file that `npm run replay`
  reproduces.
- A nightly workflow runs a larger sweep from a fresh master seed and uploads any
  failing replay. It never blocks a merge.

Two details changed during the build:

- The plan asked for every position to stay on the field. Zombies enter from outside
  it, so the check covers only the squad's field bounds. The owner kept those
  off-screen spawns.
- The cooldown check found that a soldier's firing timer could fall below zero. The
  owner chose to stop it at zero. See
  [Decisions to keep](../HANDOFF.md#decisions-to-keep).

## Rules that must hold in every case

| Rule                                                                                 | How it is checked                          |
| ------------------------------------------------------------------------------------ | ------------------------------------------ |
| The same seed, settings and inputs give the same run, step for step                  | Repeated simulation cases and replays      |
| Two ways of playing one seed meet the same road, offers and nth zombie of each event | Property test in `streams.test.ts`         |
| Frame timing never changes a run whose inputs carry step numbers                     | Property test in `timing.test.ts`          |
| `CoreLoop` allows every simulated run                                                | TLC trace check in `npm run dst`           |
| The screen rules hold in every state                                                 | TLC on `Screens`, at small bounds          |
| The fixed replays give the same digest in every engine                               | `npm run browser-replays` in three engines |

No verifier runs on this TypeScript, so the rules about the code use sampled cases.
They are not proofs.

## Left out on purpose

The plan excluded watching replays in the game, daily seeds, leaderboards, accounts,
saving during a run, gamepads, balance changes, keeping old builds online and a typed
seed. Ask the owner before you add any of them.

The plan also left these alone: the variables, actions and rules of `CoreLoop`, the
existing gates, the renderer, the sound, and the licensing text.

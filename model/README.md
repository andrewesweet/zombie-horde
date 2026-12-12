# The core loop model

`CoreLoop.tla` is one run as phases and events. It is the source of truth for
what a correct run is. `npm run model` checks its rules with everystate and checks that
`traces.json` is what the model writes.

```mermaid
stateDiagram-v2
  s0: Title screen
  s1: Driving a section
  s2: Squad lost
  s3: Picking a perk
  s4: Picking a road
  s5: Fighting a boss
  s6: Run won
  [*] --> s0
  s0 --> s1: you start
  s1 --> s2: the last soldier falls
  s1 --> s3: section cleared [other]
  s3 --> s4: you pick a perk
  s4 --> s1: you pick a road
  s1 --> s5: section cleared [3, 6 or 8]
  s5 --> s2: the last soldier falls
  s5 --> s3: boss falls [3 or 6]
  s5 --> s6: last boss falls
```

Fights that leave the phase unchanged are not drawn.

## Variables and actions

Four variables: `phase`, `section`, `squad` (living soldiers) and `score`.

| Action  | When it happens                                      |
| ------- | ---------------------------------------------------- |
| `Enter` | The run starts, or the player picks a road.          |
| `Fight` | Anything in a section or boss fight short of ending. |
| `Clear` | The squad survives a section, or a boss falls.       |
| `Perk`  | The player takes a perk.                             |

## Rules

| Rule                                      | Name in the model                                        |
| ----------------------------------------- | -------------------------------------------------------- |
| The squad stays between 0 and the cap.    | `SquadWithinCap`                                         |
| A run is over exactly when none are left. | `OverExactlyWhenWiped`                                   |
| Bosses follow sections 3, 6 and the last. | `BossOnlyAfterBossSections`, `BossAfterEveryBossSection` |
| Picks come only between sections.         | `PicksOnlyBetweenSections`                               |
| A win comes only after the last boss.     | `WinOnlyAfterLastBoss`                                   |
| The score never falls.                    | `ScoreNeverFalls`                                        |
| Sections are visited one at a time.       | `SectionsOneAtATime`                                     |
| Screens and fights follow in order.       | `PhasesInOrder`                                          |
| Every run ends.                           | `EveryRunEnds`                                           |

everystate checks every state with scores up to 20, the largest the traces replay.

"Every run ends" assumes that a section or boss fight does not last forever and
that the player does not wait on a menu forever.

## What was cut

- Positions, steering, time and frame rate: no rule depends on them.
- Which soldier, their guns and skills: the rules only count soldiers.
- Gates, hits, deals, grenades, barrels and enemy kinds: all are `Fight`.
- Perk and road identities: `Perk` records the squad count after the pick, and
  `Enter` starts the chosen road.
- A separate action for beating a boss: it is `Clear`.
- A separate action for picking a road: it is `Enter`, as is starting.
- A fairness assumption on `Fight`: runs end without it.
- Pause, restart and the seed: a restart is a new run.

The `title` and `road` phases stay because the game shows those screens, although
the rules alone would not need them.

## Traces

`traces.json` is a list of runs. Each run is a list of states, and each state
names the action that led to it. everystate walks the model 2,000 times with a
fixed seed, and the script keeps the walks that add a new step, so that every
kind of step in every section is replayed. everystate leaves a step that changes
nothing out of the walks it writes, so `test/core/run.test.ts` checks a fight
that changes nothing. The scores and squad sizes in them are
arbitrary values the model allows, not game balance: the game core must accept
them as given.
The script also fails if the kept walks miss a step of the approved run.

In a replay, each state's `action` is an input to the game core. So are the
`score` of a `Fight` or `Clear` and the `squad` of a `Fight` or `Perk`. The core
must produce the rest of the state. That checks only the paths in the file. Logs of real game runs get their own everystate check.

## Checking game logs

The game changes its squad and score only through the core's four functions and
logs the state after each one. `TraceCheck.tla` reads such logs as data, apart
from `traces.json`. At each step it first sets `phase`, `section`, `squad` and
`score` from the log and then requires the logged action, so every part of the
action becomes a check. A step the model does not allow has no successor, and
everystate reports a deadlock.

`npm run model` plays 20 seeded bot games, checks their logs, and checks that a
copy with its second section skipped is rejected.

`npm run trace -- file.json` checks a saved log or the log in a replay. In the
browser, open the game with `?trace` and use "Save run log" on the end screen.
`npm run replay -- file.json` also replays the recorded inputs before checking
the log.

## The screen flow model

`Screens.tla` describes the title, play, pause, perk, road and end screens.
`npm run model` checks the screen rules with everystate. The bounds are two seeds and
three tick values. The model does not describe combat or individual positions.
The chart hides ticks that stay on the same screen. "Steering" means that a key or
a finger is held.

```mermaid
stateDiagram-v2
  s0: Title
  s1: Playing
  s2: Run ended
  s3: Paused
  s4: Pick a perk
  s5: Playing, steering
  s6: Run ended, steering
  s7: Pick a perk, steering
  s8: Pick a road
  s9: Pick a road, steering
  [*] --> s0
  s0 --> s1: start
  s1 --> s2: fight ends
  s1 --> s3: leave the page or pause
  s1 --> s4: fight ends
  s1 --> s5: press a key or finger
  s2 --> s1: same road or new road
  s3 --> s1: resume
  s4 --> s8: choose
  s5 --> s6: fight ends
  s5 --> s3: leave the page or pause
  s5 --> s7: fight ends
  s5 --> s1: let go
  s6 --> s2: let go or leave the page
  s6 --> s1: same road or new road
  s7 --> s4: let go or leave the page
  s7 --> s9: choose
  s8 --> s1: choose
  s9 --> s5: choose
  s9 --> s8: let go or leave the page
```

The model checks that pausing starts only during play, leaving the page pauses only
play, stopped screens do not advance ticks, the same road retains its seed, and
pausing, leaving the page on any screen or starting a new run releases held
steering. everystate also checks that no screen leaves the player stuck.
These model checks do not by themselves check the implementation.

Three tests take the model through the driver. `model/screens-graph.json` holds the 33
different steps in the state graph that everystate writes. `test/dst/screens-graph.test.ts` takes each of
them from every screen and steering state that the driver can reach, with a key and
with a finger. It ends a fight by emptying the squad or the road, and it does not
check when a fight should end. `test/dst/raw-input.test.ts` goes the other way. It
sends the arrow keys, other keys, a resize and leaving the page on every screen it can
reach, and requires each result to be a step of `Screens`. It searches once with a
steering finger and a second finger that taps every button or the road, and once with
the A and D keys. It also keeps its own account of what the player holds, and fails
when the game counts anything else as held or moves the squad after letting go. In
that account one finger steers. A finger that has moved keeps steering until it
lifts, and a finger that has not moved gives steering to the next finger on the road. The model cannot say either, because it
knows only whether something is held. The model also does not say when a screen is
drawn, so `Choose` allows a road pick that follows the perk pick at once. The game
ignores a tap or key press that answers a question before it is drawn, and this test
fails on one that counts sooner. Scheduled inputs use the state of the game at their
tick, whatever was drawn last, because their result must not depend on the frame rate.
Tests use them, and replay files can contain them. This test leaves out A and D together
with a finger, scheduled inputs and boss fights. `model/screens-walks.json` holds
fixed-seed walks. The driver replays the part of each walk before a fight ends.
Run `node scripts/model.mjs --write` to regenerate both files.

`npm run dst` also checks each simulation's observed screen changes with
`ScreensTrace.tla`. Three pinned real-game runs cover the 16 screen transitions;
the check names any transition its assigned run misses and checks every pinned
trace with everystate. `screens-steps.json` lists the transitions and their assigned
witness targets for both checks.

The trace holds one event for each input or tick that changes the screen or held
steering, with both as they were before and after and the input that caused it. A
restart adds an event before the game selects a seed, which says whether the player
asked for the same road. The check requires the model to allow the whole change as
one step that such an input can take. Only lifting a key or finger, leaving the page,
pausing or starting a new run may let go of steering. Stopped-screen transitions must
keep the stopped tick, and fight endings must come from a tick.

`npm run model` checks captured screen traces and requires everystate to reject a
stopped-screen tick advance, an input-driven fight ending, a swapped restart request,
a restart answered by a tick or by no new run, a missing held-steering change, held
steering through pause and steering let go by a key press.

# Simulation timing

This page keeps the measurements behind the simulation's speed. They were taken
during [pull request 8](https://github.com/andrewesweet/zombie-horde/pull/8),
before it ran cases in parallel. Use them to choose what to improve, not as
current totals.

## Totals

| Run                                                      | Seconds         |
| -------------------------------------------------------- | --------------- |
| 100 cases in one process, two runs                       | 143.4 and 141.3 |
| The same with timing probes                              | 146.3           |
| After cases ran in up to 4 workers, on the same computer | 82.7            |
| The merged version on GitHub's runner                    | 125.1           |

The budget is 180 seconds on GitHub's runner. The first four measurements used
Node 26 and Java 21 on a 12-core computer, with the default master seed 123456789.

## Where the time went

The run with timing probes spent its time as follows.

| Part                                      | Seconds |
| ----------------------------------------- | ------- |
| Game passes and pinned witness runs       | 94.4    |
| Writing traces and checking them with TLC | 51.3    |
| Starting Node and loading modules         | 0.6     |

Each case plays three times: once to record it, once to repeat it, and once from
its recorded inputs. The 100 cases took 32.7, 31.9 and 25.9 seconds for the three
passes.

Inside the game passes, these parts were measured separately:

| Part                                  | Calls     | Seconds |
| ------------------------------------- | --------- | ------- |
| Simulation steps                      | 5,960,598 | 51.0    |
| Building scenes                       | 4,931,643 | 28.2    |
| Invariants and still-screen snapshots | 8,960,949 | 9.2     |
| Digests                               | 609       | 0.06    |

A scene is the list of shapes, labels and buttons for one frame. The simulation
builds it because the buttons decide what a tap does. It draws no pixels.

TLC started 30 times and took 50.0 seconds: 6.9 to start, 16.5 to parse, 16.1 to
check and 10.5 to finish and exit. The generated screen traces alone took
38.0 seconds in 20 groups of five. All 100 in one group ran out of memory.

A single short case, with its three passes and without TLC, took a median of
0.73 seconds.

## What could make it faster

Nobody has tried these.

1. Separate the buttons from the decorative shapes, and build only the buttons in
   the simulation. Scene building was the largest cost apart from the game itself.
   The buttons must keep the same positions and timing.
2. Start TLC fewer times, or run a few groups at once. Check the peak memory on
   GitHub's runner first.

Do not shorten the run by dropping the repeat pass, the replay pass or the TLC
checks. They are the point of the simulation. `npm run dst -- <seed> <count>` does
not give a smaller run either, because it adds cases to the 100 fixed ones.

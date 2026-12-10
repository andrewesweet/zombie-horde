# Measuring how the game plays

Run these commands from the repository root after `npm ci`.

| Command                                      | What it measures                                                                                        |
| -------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| `npm run measure -- run --out a.jsonl`       | Plays 100 seeds starting at 0 with the steering bot, using a pool of workers.                           |
| `npm run measure -- compare a.jsonl b.jsonl` | Compares the two files by seed, even when they came from different checkouts.                           |
| `npm run measure -- log run.json`            | Checks the saved replay against this checkout and reports each game, including an unfinished last game. |
| `npm run measure -- choices`                 | Samples 60 reached perk picks, at most one per seed, and plays eight shared futures per option.         |

Use `run --seeds 300 --from 0` to choose a seed range. Repeat
`--set name=value` to override a game setting or balance value for that command.
Use a number for every override. For on/off settings, zero means off and any
other number means on. JSONL has one record per seed in seed order, with the checked
out commit and all overrides. Commit your game changes before measuring if you
want the recorded commit to identify those changes. Omit `--out` to send JSONL to
standard output and the table to standard error.

The comparison uses the mean difference B minus A and a paired 95% Student
interval. Each row uses only pairs with values for that metric. It says
“can't tell” if the interval covers zero or there are fewer than two pairs.

## Reading the metrics

The observer samples the state after each 1/60-second fighting tick and credits
the tick to the phase it started in. Time on menus and pause screens is excluded.
Tables average each run's numbers. Undefined rates and peaks are left blank.

| Metric                         | Definition and what it can show                                                                                                                                                                                                                                                         |
| ------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Win, sections cleared          | A win is 1. Count each cleared road section even if the run then ends at its boss. Shows how far the bot gets.                                                                                                                                                                          |
| Zombies, quiet share           | Mean count with `y > 0`, separately for sections and bosses. Quiet share counts section ticks with at most three visible zombies. Shows crowding and breathing room.                                                                                                                    |
| Pressure peaks and slope       | Highest full five-second rolling mean in each reached section. Fit a line to the peaks against section number to see whether the busiest spells grow.                                                                                                                                   |
| Near misses per minute         | Dead zombies within 60 pixels of the squad centre at the end of the tick, identified through the previous state's zombie list. Shows close calls. Boss kills are excluded.                                                                                                              |
| Soldiers lost and gained       | Use changes in the game's loss counter and squad size. Estimate gate payments from rows that became used, the squad's lane and its size at tick start. If combat or a recruit changes the squad before a gate on the same tick, that split can be off. Perk recruits appear separately. |
| Loss to gain                   | Median fighting seconds from each loss to the next gain, including a gain on the same tick. Losses with no later gain are excluded. Shows how quickly the squad rebuilds.                                                                                                               |
| Firepower lost                 | For each fight-loss tick, record its soldier count and `1 - powerAfter / powerBefore`. All fight losses on that tick share the ratio. A simultaneous recruit, gate or boost can change it. Shows the size of the setback.                                                               |
| Full squad and wasted recruits | Share of ticks at the squad cap and recruits converted to firepower, counted from the game's overflow messages. Shows how often more recruits would matter.                                                                                                                             |
| Comebacks                      | An episode begins when the squad falls to two or fewer. It ends when the squad returns to four or more. Report episodes and the share that recovered.                                                                                                                                   |
| Perk and road picks            | JSON records offers and selections in order. Tables count offers and selections per run. Shows which choices players encounter and which the bot takes.                                                                                                                                 |

`choices --moments 60 --futures 8` accepts at least two futures. It replays each
sampled game to the exact pick. Each option faces the same set of future seeds.
The original offer and immediately following road menu stay fixed. The new seed
drives later road events, zombie traits, bosses and offers. The score is sections
cleared plus one for a win.

Within each future, subtract the mean outcome across options. Multiply the
centred outcomes for each option across distinct pairs of futures, then average
these products across options, pairs and moments. This estimates how much the
expected outcome varies with the perk, in sections squared, while removing the
effect of shared luck. Identical options score zero even when the futures differ.
A finite sample can give a negative estimate. The interval uses the variation
across moments.

## Baseline

Game code from `origin/main` at
`4d582b0a53b68268bcf6549cca9ddf210c1a9ad0`.

```sh
npm run measure -- run --seeds 300 --out baseline.jsonl
npm run measure -- choices
```

| Fighting metric                 | Sections | Bosses |
| ------------------------------- | -------: | -----: |
| Mean zombies                    |     3.88 |   1.30 |
| Quiet share                     |    64.8% |        |
| Near misses per minute          |     0.35 |   0.26 |
| Fight losses                    |     3.25 |   1.33 |
| Gate losses                     |     6.44 |      0 |
| Soldiers gained                 |     8.91 |   0.01 |
| Full squad share                |    69.4% |  45.3% |
| Recruits converted to firepower |    24.65 |   0.02 |

| Run metric                           |                                               Mean |
| ------------------------------------ | -------------------------------------------------: |
| Win rate                             |                                 70.3% (211 of 300) |
| Sections cleared                     |                                               7.82 |
| Five-second peaks in sections 1 to 8 | 8.73, 8.27, 8.61, 9.92, 11.35, 13.08, 16.43, 19.89 |
| Peak slope per section               |                                      +1.58 zombies |
| Perk recruits                        |                                               1.51 |
| Median loss to gain                  |                                            15.46 s |
| Firepower lost per fight loss        |                                              35.0% |
| Falls to two or fewer                |                                               0.97 |
| Comeback share                       |                                              41.6% |

| Choice      | Offered per run | Taken per run |
| ----------- | --------------: | ------------: |
| Incendiary  |            4.14 |          0.35 |
| Grenadier   |            4.09 |             0 |
| Lone wolves |            3.57 |          2.41 |
| Medic       |            3.96 |          1.31 |
| Scatter     |            2.84 |          2.84 |
| Scavenger   |            4.15 |             0 |
| Elite road  |            4.69 |             0 |
| Horde road  |            4.61 |          2.39 |
| Supply road |            4.52 |          4.52 |

| Perk experiment              |                      Result |
| ---------------------------- | --------------------------: |
| Picks and futures per option |         60 picks, 8 futures |
| Choice variance              |            0.0015 sections² |
| 95% confidence interval      | −0.0058 to 0.0087 sections² |

These are bot runs. They say nothing directly about whether the game is fun.

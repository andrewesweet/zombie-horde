# Verification skills and the major-change rule

This is the specification that
[`verify-zombie-horde`](../../.claude/skills/verify-zombie-horde/SKILL.md),
[`verify-zombie-horde-models`](../../.claude/skills/verify-zombie-horde-models/SKILL.md)
and `npm run verification-sync` were built from. The sections "Goal", "Done when"
and "Limits" are what the owner approved. "Starting points" was advice, and the
skills replace it.

## Goal

Put the output of pstack's `/create-verification-skill` and
`/create-formal-verification-skill` in `.claude/skills/`, and prove both end to
end. Make `CLAUDE.md` and `npm run verification-sync` ensure that every major
change runs `/statechart`, `/maintain-verification-skill` and
`/maintain-formal-verification-skill`.

The owner asked for this in these words: "If not already done so, pstack's
/create-verification-skill and /create-formal-verification-skill should be used to
ensure we can drive all aspects of the game end-to-end, and that in every "major
change" we use /statechart, /maintain-verification-skill, and
/maintain-formal-verification-skill to keep these mechanisms comprehensive and up
to date."

## Done when

1. `/create-verification-skill` has written `.claude/skills/verify-zombie-horde/`
   with launch, doctor, drive, evidence and cleanup sections.
2. That skill drives the real page through Playwright, and the game through the
   headless driver.
3. Its feature map has one file for each feature: start, steering, grenade, gates
   and crates, perks, roads, bosses, pause, end screen, switches, seed links,
   replays, `?perf` and `?selfcheck`.
4. The builder has followed the skill once, end to end, on one mapped feature. The
   evidence still exists after cleanup.
5. `/create-formal-verification-skill` has written
   `.claude/skills/verify-zombie-horde-models/`.
6. That skill records what each model and check covers, its bounds, its commands,
   how to read TLC results with `/statechart`, and a sync record.
7. The builder has followed it once on a scratch change that breaks a rule in the
   real code. The skill caught the break, and the builder restored the code.
8. `CLAUDE.md` defines a major change as any change to the game's rules, flow,
   input handling or models.
9. `CLAUDE.md` says that a major change runs `/statechart` for each model it
   touches, `/maintain-verification-skill` and
   `/maintain-formal-verification-skill` before it merges.
10. `npm run verification-sync` runs in `npm run ci`. It fails when the covered
    files no longer match the digest that the skills record. Only an upkeep pass
    refreshes the digest.

Show each new check failing once on a deliberate break, and then passing on the
restored code.

## Limits

- Drawing and sound changes are not major changes. They must not make
  `verification-sync` fail.
- Change no game rules, balance or `CoreLoop` actions. If a skill finds a defect in
  the game, report it separately.
- Keep every existing gate: 100% line and branch coverage of the core, a CRAP
  score of at most 7, a mutation score of at least 90%, and a build under 400 KB
  compressed.
- Do not copy pstack into the repository. The generated skills belong to this
  project.
- Leave `LICENSE`, `CONTRIBUTING.md` and the README's licence, commercial licence
  and contributing sections as they are.

The owner asked for a careful review. Have someone who did not write the change
review the exact commit before it merges. Then prove the skills and the new check
on that commit.

The plan assumed that an upkeep pass takes an agent 30 to 60 minutes. Nobody
measured it. Record the real time of the first pass.

The runs in the first pass took 22 minutes on 9 December 2026: 20 for every journey
on the page, and 2 for the tests, the models and the simulation. Reading the changes
was not timed, and the first pass had only small ones to read.

## Starting points

### pstack's own requirements

Version 0.15.36 of the two create skills also asks for the following:

- pstack writes `.cursor/skills/` in its examples. In this project the folder is
  `.claude/skills/`.
- Each `SKILL.md` starts with YAML frontmatter that has a name and a description.
  Without it the skill does not register.
- Each feature file has four second-level headings: `Sub-features`,
  `How to get to it (user POV)`, `Driving it with <harness>` and `Gotchas`. A
  `features/README.md` is the index.
- Scripts that a skill includes are executable, and the skill shows how to call
  them.
- Cleanup stops only what the run started. It never stops processes by name and
  never deletes evidence.
- The formal skill names `/statechart` but does not copy its commands, because
  they change between releases.
- The formal skill records the commit at which someone last confirmed that each
  model describes the code. That commit moves only after another confirmation.

### Drive the page

The game draws everything on one canvas, so there are no page elements to select
for its buttons. Its field is 360 by 640 units, scaled to fit the window and
centred. A viewport of 360 by 640 pixels makes one unit one pixel, so a test can
click field positions directly.

| Control                      | Position or input                                               |
| ---------------------------- | --------------------------------------------------------------- |
| Start                        | Tap anywhere but a switch, or press a key                       |
| Steer                        | Drag, or hold the arrow keys or A and D                         |
| Grenade                      | (328, 611), or Space                                            |
| Pause                        | (336, 18), P or Escape. Hiding or blurring the page also pauses |
| Resume                       | (180, 200), or any key                                          |
| Sound and battery switches   | (95, 540) and (265, 540) on the title, at y 470 when paused     |
| Perk or road card `n` from 0 | (180, 112 + 82 × n), or the arrow keys and Enter                |
| Same road and new road       | (95, 420) and (265, 420), or R and N                            |
| Save run log, with `?trace`  | (180, 490)                                                      |
| Copy seed link               | (180, 550)                                                      |

The positions come from `src/game/view.ts` and `src/game/view-screens.ts`. The
headless driver gives the same buttons in `driver.scene().buttons`, so a helper
can read positions instead of repeating them.

The page has two results that a script can read. `?selfcheck` sets `data-status`
to `pass` or `fail`. `?perf` puts frame times in `data-frames` on `#perf`.
Everything else needs a screenshot or a saved replay. Use `?seed=N` so that a run
is repeatable, and `?trace` so that its replay is evidence.

A squad that does not steer loses early, so that is the quickest way to reach the
end screen. On seeds 1 to 20 the idle bot lost in section 2 or 3, after 65 to 164
seconds of play. Seed 8 was the fastest. A full run takes about 10 minutes of real
time in a browser. Use the headless driver for later bosses and the win.

`scripts/browser-replays.mjs` already starts a preview server on a free port,
opens a Playwright browser and closes both. `scripts/performance.mjs` reads values
from the page. `test/game/browser.test.ts` tests the browser shell with stand-ins,
so it is not proof of the real page.

### Drive the game without a page

`newDriver` in `src/game/driver.ts` takes the settings, a seed source and options.
Send inputs with `send` or `schedule`, advance time with `frame`, and read
`scene()`, `ticks()` and `app`. With `traceable` on, `record` returns a replay that
`npm run replay` accepts. `playBot` in `src/game/bot.ts` plays a whole run.
`test/dst/pilot.ts` has pilots that idle, press random inputs, mash menus and
pause.

### What the formal skill covers

| Check                                       | Covered code                                     | Bounds                                                                 | Command                        |
| ------------------------------------------- | ------------------------------------------------ | ---------------------------------------------------------------------- | ------------------------------ |
| `CoreLoop` rules                            | The model only                                   | 8 sections, a squad of 3 to 5 at most, scores up to 20                 | `npm run model`                |
| `CoreLoop` walks replayed through the core  | `src/core/run.ts`                                | The walks kept in `model/traces.json`                                  | `npm test`                     |
| Game logs accepted by `TraceCheck`          | `src/core/run.ts` and its callers in `src/game/` | 20 bot runs, then every simulation log                                 | `npm run model`, `npm run dst` |
| `Screens` rules                             | The model only                                   | 2 seeds and 3 tick values                                              | `npm run model`                |
| `Screens` walks replayed through the driver | `src/game/input.ts`, `src/game/driver.ts`        | The parts of the walks before a fight ends                             | `npm test`                     |
| Screen logs accepted by `ScreensTrace`      | `src/game/input.ts`, `src/game/driver.ts`        | Every simulation case, and three pinned runs that cover 16 transitions | `npm run dst`                  |
| Invariants after each step                  | `src/game/`                                      | The simulation's cases                                                 | `npm run dst`                  |

[`model/README.md`](../../model/README.md) says what each rule means and what the
models leave out. Read it before you write the skill.

A good scratch break for step 7 is the guard in `Enter` in `src/core/run.ts`, or
the line in `src/game/input.ts` that releases held steering on pause. Both break a
named rule. Confirm which command catches the break rather than assuming it.

### The sync check

The specification does not say which files the digest covers. The major-change rule
points to these: `src/core/`, `src/game/`, `src/browser/`, the `model/` sources and
configurations, and `test/dst/`. `src/drawing/` and `src/sound/` must stay out.

Two cases need a decision, because the folders do not follow the rule exactly:

- `src/game/view*.ts`, `scene.ts` and `sounds.ts` describe drawing and sound, but
  the view files also place the buttons that input handling uses.
- `src/game/balance.ts` holds numbers. The owner chose "rules, flow, input handling
  or models" over a wider option that named balance numbers. Ask the owner if you
  want to include them.

`scripts/build-settings.ts` already hashes a sorted list of files with SHA-256 for
the build id. The same approach works here. Make the failure message name the
changed files and the skills to run, and keep the refresh command out of
`npm run ci`.

The new script must pass the repository's own gates, such as the CRAP score and
the duplication check. Add a test that changes a covered file, adds one and
removes one, and expects a failure each time.

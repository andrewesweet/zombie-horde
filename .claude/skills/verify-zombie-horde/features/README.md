# Feature map

One file for each feature a player can reach. Each file has a journey of the same
name in [`../scripts/journeys.mjs`](../scripts/journeys.mjs).

## Baseline

- `drive.mjs doctor` prints `Ready:`.
- Each journey starts with an empty browser profile. Its sessions share that profile.
- Runs use seed 8. An idle squad loses on it after about 65 seconds of play, which
  makes it the quickest way to the end screen.

## What counts as proof

- Report a feature as proved only from a drive on the page, with the path of its
  evidence. A headless drive proves the rules and not the page.
- A feature with several entry points needs all of them.
- If a journey cannot reach a state, report the failure and write the reason under
  **Gotchas**. Do not weaken the journey.

## Features

- [start](start.md) starts a run from the title screen.
- [steering](steering.md) moves the squad with keys and drags.
- [grenade](grenade.md) throws a grenade and waits for the next.
- [gates-and-crates](gates-and-crates.md) raises gates, drives through them and breaks crates.
- [perks](perks.md) picks a perk after a section.
- [roads](roads.md) picks the next road.
- [bosses](bosses.md) fights and beats a boss.
- [pause](pause.md) pauses and resumes in every way.
- [end-screen](end-screen.md) ends a run and starts another.
- [switches](switches.md) turns sound and the battery saver on and off.
- [seed-links](seed-links.md) opens and copies seed links.
- [replays](replays.md) saves a run and plays it again.
- [perf](perf.md) shows frame times.
- [selfcheck](selfcheck.md) checks the fixed replays in the browser.

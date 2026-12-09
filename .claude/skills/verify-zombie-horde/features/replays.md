# Replays

With `?trace`, the end screen saves the run as a file that can be played again.

## Sub-features

- `replay-save` saves a file from the end screen.
- `replay-play` plays the file again and checks its log.

## How to get to it (user POV)

- Open the page with `?trace`, finish a run and tap **Save run log**.
- Run `npm run replay -- run.json`.

## Driving it with drive.mjs

Preconditions: `drive.mjs doctor` prints `Ready:`. Run `.claude/skills/verify-zombie-horde/scripts/drive.mjs replays`. Add `--headless` for a run without the page.

- **Without trace.** Loses a run without `?trace`. The button is not there in `without-trace.png`.
- **Save.** Loses a run with `?trace` and saves `run.json`.
- **Replay.** Runs the replay command on it. The output ends with `steps match and the run log is allowed`.

## Gotchas

- The replay command needs Java.
- A replay holds every frame, so a long run makes a file of several megabytes.

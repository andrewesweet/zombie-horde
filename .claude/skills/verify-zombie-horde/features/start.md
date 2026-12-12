# Start a run

The title screen explains the controls, lists the squad and shows the seed. One action starts section 1.

## Sub-features

- `start-key` starts with any key.
- `start-button` starts with the button.
- `start-anywhere` starts with a tap anywhere but a switch.
- `start-stream` keeps walkers coming between the road's events once the section starts.

## How to get to it (user POV)

- Press a key on the title screen.
- Tap **Tap or press a key to start**.
- Tap an empty part of the title screen.

## Driving it with drive.mjs

Preconditions: `drive.mjs doctor` prints `Ready:`. Run `.claude/skills/verify-zombie-horde/scripts/drive.mjs start`. Add `--headless` for a run without the page.

- **Title.** Opens `?seed=8`. `title.png` shows the help, three soldiers, both switches and `seed 8`.
- **Start.** Uses each entry point in its own session. The top bar reads `Section 1/8` in `started.png`.
- **Stream.** In one more session, plays without steering until a frame adds a zombie but no road event, within 10 seconds. `stream.png` shows that frame.
- **Proof.** Loses each run and matches its replay.

## Gotchas

- A held key does not repeat. The page ignores `keydown` events with `repeat` set.
- A tap on a switch changes the switch and does not start the run.
- The stream stops 4 seconds before the section clock runs out, and grows by section. The section ends later, once the road is clear. Its walkers enter at the top edge, anywhere across the road.

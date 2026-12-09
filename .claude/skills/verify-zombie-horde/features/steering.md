# Steering

The squad slides left and right along the bottom of the road. It fires on its own.

## Sub-features

- `steer-arrows` moves with the left and right arrow keys.
- `steer-letters` moves with A and D.
- `steer-drag` moves with a drag, at 1.4 times the distance dragged.

## How to get to it (user POV)

- Hold the left or right arrow key.
- Hold A or D.
- Drag anywhere on the road.

## Driving it with drive.mjs

Preconditions: `drive.mjs doctor` prints `Ready:`. Run `.claude/skills/verify-zombie-horde/scripts/drive.mjs steering`. Add `--headless` for a run without the page.

- **Keys.** Holds each of the four keys for 20 frames. The squad moves more than 30 units to that side.
- **Drag.** Drags 60 units left. The squad moves more than 60 units left. See `dragged.png`.
- **Proof.** Loses the run and matches its replay.

## Gotchas

- The squad stops 26 units from the edge of the road, so a long hold moves less than you expect.
- A squad of four or five steers more slowly.
- Known defect on 9 December 2026: a second finger on the screen takes over steering, so a tap on **Grenade** while dragging throws the squad to the right. `src/browser/start.ts` does not tell fingers apart. No journey uses two fingers yet.

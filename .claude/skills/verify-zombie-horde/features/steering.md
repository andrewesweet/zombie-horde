# Steering

The squad slides left and right along the bottom of the road. It fires on its own.

## Sub-features

- `steer-arrows` moves with the left and right arrow keys.
- `steer-letters` moves with A and D.
- `steer-drag` moves with a drag, at 1.4 times the distance dragged.
- `steer-two-fingers` keeps steering with a finger that has moved while another taps. A finger that has not moved sideways since it touched down gives way to a new finger on the road.

## How to get to it (user POV)

- Hold the left or right arrow key.
- Hold A or D.
- Drag anywhere on the road.

## Driving it with drive.mjs

Preconditions: `drive.mjs doctor` prints `Ready:`. Run `.claude/skills/verify-zombie-horde/scripts/drive.mjs steering`. Add `--headless` for a run without the page.

- **Keys.** Holds each of the four keys for 20 frames. The squad moves more than 30 units to that side.
- **Two keys for one side.** Holds the left arrow, presses and lets go of A, then does the same with D and the right arrow. The squad keeps moving.
- **Drag.** Drags 60 units left. The squad moves more than 60 units left. See `dragged.png`.
- **Two fingers.** In a second run, drags with one finger and taps **Grenade** with another. The grenade flies and the squad stays in place, then follows the first finger again. See `thrown-while-dragging.png`.
- **Still finger.** In the same run, a third finger touches down at the left edge and never moves or lifts. A fourth finger then drags 60 units left, and the squad follows it. See `steered-past-still-finger.png`.
- **Proof.** Loses each run and matches its replay.

## Gotchas

- The squad stops 26 units from the edge of the road, so a long hold moves less than you expect.
- A squad of four or five steers more slowly.
- The squad moves to a side until both keys for that side are up. With a key down for each side, neither steers and the squad only finishes its slide.
- A finger that has moved steers until it lifts. Another finger can press a button, but cannot steer. A finger that has not moved sideways since it touched down does not hold steering: the next finger on the road takes over, and the still finger then steers nothing. iOS Safari can lose the lift of a finger at the edge of the screen, and such a finger never moves.
- Pausing, leaving the page on any screen or starting a new run lets go of a held key and of a drag. Press again to steer.

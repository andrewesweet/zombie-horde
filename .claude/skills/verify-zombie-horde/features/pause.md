# Pause

Pausing stops the run, lets go of steering and shows the squad.

## Sub-features

- `pause-key` pauses with P or Escape.
- `pause-button` pauses with the **II** button.
- `pause-hide` pauses when the player leaves the page.
- `pause-resume` resumes with any key or the button.

## How to get to it (user POV)

- Press P or Escape during a section or a boss.
- Tap **II** at the top right.
- Switch to another tab or window.
- Press a key or tap **Resume** to go on.

## Driving it with drive.mjs

Preconditions: `drive.mjs doctor` prints `Ready:`. Run `.claude/skills/verify-zombie-horde/scripts/drive.mjs pause`. Add `--headless` for a run without the page.

- **Pause.** Holds the left arrow and pauses in each of the four ways. `paused-1.png` to `paused-4.png` read `Paused`.
- **Still.** Waits 60 frames. The run's clock has not moved and the squad is not steering.
- **Resume.** Resumes by key and by button in turn. The clock moves again and the squad stays where it was.
- **Proof.** Loses the run and matches its replay.

## Gotchas

- Headless Chromium keeps every tab visible, so the journey sends the `blur` event itself.
- Steering stays off after a resume until the player presses the key again.

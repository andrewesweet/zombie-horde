# Frame times

`?perf` shows the time of the busiest 1% of frames. `?perf=200` also keeps at least 200 zombies on the road; the walker stream can add a few more.

## Sub-features

- `perf-show` shows the time over the game.
- `perf-stress` keeps the road full.

## How to get to it (user POV)

- Open the page with `?perf` or `?perf=200`.

## Driving it with drive.mjs

Preconditions: `drive.mjs doctor` prints `Ready:`. Run `.claude/skills/verify-zombie-horde/scripts/drive.mjs perf`. It has no headless form.

- **Measure.** Opens `?perf=200` on the real clock and waits for 300 frames. It fails with fewer than 150 zombies on the road, and prints the same text as the page.

## Gotchas

- The number has no meaning here, because this browser draws without a graphics chip. Use `npm run perf` for a measurement.
- Frame times stay on the page in `#perf`, in its `data-frames` attribute. `data-zombies` is the number on the road in the last frame.

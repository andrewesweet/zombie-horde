# Seed links

A link with a seed starts that road. The end screen copies a link to the road just played.

## Sub-features

- `seed-open` starts the seed in the link.
- `seed-copy` copies a link with the seed and the build.
- `seed-old` warns when the link is from another build.
- `seed-invalid` ignores a seed that is not valid.

## How to get to it (user POV)

- Open the page with `?seed=8`.
- Tap **Copy seed link** on the end screen.

## Driving it with drive.mjs

Preconditions: `drive.mjs doctor` prints `Ready:`. Run `.claude/skills/verify-zombie-horde/scripts/drive.mjs seed-links`. Add `--headless` for a run without the page.

- **Old link.** Opens `?seed=8&build=old`. `old-build.png` reads `Different build: this run may differ`.
- **Copy.** Loses the run and taps **Copy seed link**. The clipboard holds the seed and this build.
- **Open the copy.** Opens the copied link. `opened-link.png` shows `seed 8` and no warning.
- **Invalid.** Opens `?seed=abc`. `invalid.png` reads `Invalid seed ignored`.

## Gotchas

- With `--headless` there is no clipboard, so the copy step proves nothing.
- `Seed link copied` is drawn by the page alone and is not in `copied.txt`. Look at `copied.png`.

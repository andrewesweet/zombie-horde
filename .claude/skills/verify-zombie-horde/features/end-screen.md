# End screen

A finished run shows its score, kills, clean sections, time, seed and medals, and offers another run.

## Sub-features

- `end-lost` shows `Squad lost`.
- `end-won` shows `Run complete`.
- `end-same` restarts on the same road.
- `end-new` starts a new road.

## How to get to it (user POV)

- Lose every soldier, or beat the last boss.
- Tap **Same road** or press R.
- Tap **New road** or press N.

## Driving it with drive.mjs

Preconditions: `drive.mjs doctor` prints `Ready:`. Run `.claude/skills/verify-zombie-horde/scripts/drive.mjs end-screen`. Add `--headless` for a run without the page.

- **Lose.** Loses four runs. Each screenshot reads `Squad lost`.
- **Same road.** Restarts by tap and by key. The seed stays the same.
- **New road.** Starts again by tap and by key. The seed changes.
- **Win.** Run `drive.mjs --headless win`. The bot wins a whole run, and `won.txt` includes `Run complete`.
- **Proof.** Loses a fifth run and matches a replay of all five.

## Gotchas

- The page has not been driven to a win. A win is about 36,000 frames.
- After a balance change the bot may lose on seed 8. Then choose another seed and say so here.

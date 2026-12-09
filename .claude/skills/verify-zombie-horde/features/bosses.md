# Bosses

Small bosses follow sections 3 and 6. A larger boss follows section 8 and ends the run.

## Sub-features

- `boss-mini` fights the boss after section 3.
- `boss-final` fights the boss after section 8.

## How to get to it (user POV)

- Survive section 3, 6 or 8.

## Driving it with drive.mjs

Preconditions: `drive.mjs doctor` prints `Ready:`. Run `.claude/skills/verify-zombie-horde/scripts/drive.mjs bosses`. Add `--headless` for a run without the page.

- **Arrive.** Plays to the first boss. `boss.png` reads `Mini-boss` over a health bar.
- **Beat.** Plays until the boss falls. `beaten.png` shows the perk choice.
- **Proof.** Loses the run and matches its replay.
- **Final boss.** Run `drive.mjs --headless win`. The bot beats it and wins the run.

## Gotchas

- This is the longest journey on the page, at several minutes. The page draws every frame without a graphics chip.
- The bot beats the first boss on seed 8. After a balance change it may lose. Then choose another seed and say so here.

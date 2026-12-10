# Bosses

Small bosses follow sections 3 and 6. A larger boss follows section 8 and ends the run. If you have Medic, the perk pick after a small boss counts losses from its fight and the preceding road together.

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
- This journey uses seed 8 to reach the first boss. A balance change may require a new seed.

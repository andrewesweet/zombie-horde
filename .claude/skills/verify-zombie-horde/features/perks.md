# Perks

After each section but the last, the player picks one of three perks. The Horde road offers four. The six perks are Scatter, Incendiary, Grenadier, Medic, Lone wolves and Scavenger.

## Sub-features

- `perk-key` picks with the arrow keys and Enter.
- `perk-tap` picks with a tap on a card.
- `perk-level` raises a perk the squad already has, up to level 3.

## How to get to it (user POV)

- Clear a section, or beat the boss that follows it.

## Driving it with drive.mjs

Preconditions: `drive.mjs doctor` prints `Ready:`. Run `.claude/skills/verify-zombie-horde/scripts/drive.mjs perks`. Add `--headless` for a run without the page.

- **Offer.** Clears section 1 with the bot. `offer.png` reads `Section 1 cleared: pick a perk`.
- **Keys.** Presses the down arrow and Enter. The second perk is at level 1.
- **Tap.** Clears section 2 and taps the first card. Its level rises.
- **Leave.** In a second run, holds left until the section ends, leaves the page on the perk screen and picks a perk and a road. A drag then moves the squad right. See `dragged-after-leaving.png`.
- **Proof.** Loses each run and matches its replay.

## Gotchas

- Leaving the page here lets go of steering, so a key held since the fight must be pressed again.
- The offer follows from the seed, the section and the perks already taken.
- The Elite road gives two levels for one pick.
- The threat does not rise with perks. With Scavenger it counts only part of the squad's firepower.
- Medic returns up to one soldier per level when you pick a perk, capped by the losses in that section and the empty places. For a section with a boss, the pick follows the boss fight.

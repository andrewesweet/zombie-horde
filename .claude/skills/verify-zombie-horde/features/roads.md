# Roads

After each perk the player picks one of two roads for the next section.

## Sub-features

- `road-tap` picks with a tap on a card.
- `road-key` picks with the arrow keys and Enter.

## How to get to it (user POV)

- Pick a perk. The road choice follows at once.

## Driving it with drive.mjs

Preconditions: `drive.mjs doctor` prints `Ready:`. Run `.claude/skills/verify-zombie-horde/scripts/drive.mjs roads`. Add `--headless` for a run without the page.

- **Offer.** Plays to the first choice. `roads.png` reads `Pick the road for section 2`.
- **Tap.** Taps the second card. Section 2 starts on that road.
- **Keys.** Plays to the next choice and presses the down arrow, then Enter. The second road is taken.
- **Proof.** Loses the run and matches its replay.

## Gotchas

- Each choice shows two of the three roads. Horde offers four perks at the next pick, Supply has more crates and gate rows, and Elite grants two levels for the next perk pick.

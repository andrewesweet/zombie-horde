# Gates and crates

Each row has two gates. Soldier gates change squad size. Power gates raise shot damage and firing rate. Shots can raise the numbers on either gate before you drive through it. Crates drop a recruit or a firepower boost.

## Sub-features

- `gate-raise` raises a gate with shots.
- `gate-enter` applies the gate in the squad's lane.
- `crate-break` breaks a crate and collects its reward.

## How to get to it (user POV)

- Keep the squad in line with a gate, then drive through it.
- Shoot a crate until it breaks, then drive over the drop.

## Driving it with drive.mjs

Preconditions: `drive.mjs doctor` prints `Ready:`. Run `.claude/skills/verify-zombie-horde/scripts/drive.mjs gates-and-crates`. Add `--headless` for a run without the page.

- **Raise.** Waits for the first row in `gates.png`, then 2 seconds. A number is higher in `raised.png`.
- **Enter.** Drives through the row. The squad size or firepower changes.
- **Crate.** Plays until a reward is collected. `reward.png` shows its note, such as `Recruit` or `+10% firepower`.
- **Proof.** Loses the run and matches its replay.

## Gotchas

- A soldier gate starts at −1 and takes a soldier if you do not raise it.
- From section 3, a row can include a purple deal gate. It trades soldiers for firepower and has a fixed value. This journey uses seed 1 to show a gate row and collect a crate reward in section 1.
- With five soldiers, a recruit becomes a 15-point firepower boost.

# Gates and crates

Gates change the squad when it drives through them, and shots raise their numbers first. Crates break open and drop a reward.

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
- **Enter.** Drives through the row. The squad, the fire rate or the damage changes.
- **Crate.** Plays until a reward is collected. `reward.png` shows its note, such as `Recruit`.
- **Proof.** Loses the run and matches its replay.

## Gotchas

- A soldier gate starts at −1 and takes a soldier if you do not raise it.
- A purple deal gate appears from section 3 and cannot be raised. This journey does not reach one.
- With five soldiers, a recruit becomes 15% damage instead.

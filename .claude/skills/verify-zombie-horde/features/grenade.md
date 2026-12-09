# Grenade

The player throws a grenade ahead of the squad, then waits for the next one.

## Sub-features

- `grenade-key` throws with Space.
- `grenade-button` throws with the round button.
- `grenade-wait` refuses a second throw until the button has filled again.

## How to get to it (user POV)

- Press Space during a section or a boss.
- Tap **Grenade** at the bottom right.

## Driving it with drive.mjs

Preconditions: `drive.mjs doctor` prints `Ready:`. Run `.claude/skills/verify-zombie-horde/scripts/drive.mjs grenade`. Add `--headless` for a run without the page.

- **Throw.** Throws with Space, then with the button 8 seconds later. A ring appears ahead of the squad in `thrown-with-*.png`.
- **Wait.** Throws again at once. The wait keeps falling and does not start again.
- **Proof.** Loses the run and matches its replay.

## Gotchas

- The wait is 8 seconds, or 6 with Boone in the squad.
- The grenade lands 230 units ahead, not where you tap.
- With Grenadier, each zombie or boss killed shortens the wait for the next throw.
- The `steering` journey covers a throw while another finger steers.

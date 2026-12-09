# Switches

Sound and the 30-frames-a-second battery saver are switches that the browser remembers.

## Sub-features

- `switch-sound` turns sound off and on.
- `switch-battery` turns the battery saver on and off.
- `switch-remember` keeps both after the page is opened again.

## How to get to it (user POV)

- Tap **Sound** or **Battery saver** on the title screen or the pause screen.

## Driving it with drive.mjs

Preconditions: `drive.mjs doctor` prints `Ready:`. Run `.claude/skills/verify-zombie-horde/scripts/drive.mjs switches`. Add `--headless` for a run without the page.

- **Switch.** Taps both on the title screen. `switched.png` reads `Sound: off` and `Battery saver: on`.
- **Reopen.** Opens the page again in the same browser profile. `reopened.png` shows the same values.
- **Proof.** Loses that run. The page's replay holds `muted` and `battery` as true.

## Gotchas

- No journey can hear sound. Muting is proved only as a setting.
- Each journey starts with an empty profile, so nothing is remembered from an earlier one.

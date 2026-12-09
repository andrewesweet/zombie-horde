# Self-check

`?selfcheck` plays the fixed replays in the visitor's own browser and says whether they match.

## Sub-features

- `selfcheck-pass` reports that every fixed replay matches.

## How to get to it (user POV)

- Open the page with `?selfcheck`.

## Driving it with drive.mjs

Preconditions: `drive.mjs doctor` prints `Ready:`. Run `.claude/skills/verify-zombie-horde/scripts/drive.mjs selfcheck`. It has no headless form.

- **Check.** Opens the page and waits for `data-status="pass"`. It prints `Passed: 2 fixed replays match.`

## Gotchas

- The fixed replays end in section 1. A pass says nothing about bosses or picks.
- Use `npm run browser-replays -- firefox` or `webkit` for the other engines.

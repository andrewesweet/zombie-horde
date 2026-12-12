# zombie-horde

## Play

A roguelite road run in the browser: eight road sections, a boss after
sections 3, 6 and 8, and a perk and road pick between sections. A full run takes
about 10 minutes. Nothing carries over between runs.

Play it at <https://andrewesweet.github.io/zombie-horde/>. The page updates
after each merge to `main` once the checks pass. To run it locally:

```sh
npm install
npx vite          # then open the address it prints
```

Tap, click or press a key to start. Drag, or hold the arrow keys or A and D, to
steer; the squad fires on its own. Space or the round button throws a grenade.
P, Escape or the pause button pauses.

At the end of a run, select **Copy seed link** to share its seed. Open that
link to play the same seed. You can also add `?seed=42` to the play page,
using a whole number from 0 to 4294967295. A link from a different build
opens the current game with a warning because the run may differ.

You start with three named soldiers and can recruit up to five from gates or
crates. Recruits above the cap become extra firepower, which increases shot
damage and firing rate. Each gate row offers two lanes. Soldier gates change how
many soldiers you have, and power gates raise firepower. From section 3, a row
can include a deal gate that trades soldiers for a larger firepower boost.

The six perks are Scatter, Incendiary, Grenadier, Medic, Lone wolves and
Scavenger. Incendiary spreads fire between nearby zombies, and Grenadier makes
zombie kills recharge your grenade. Medic returns up to one soldier per level
when you pick a perk, capped by that section's losses and the empty places.

| Soldier | Gun         | Skill                             |
| ------- | ----------- | --------------------------------- |
| Mara    | Rifle       | Shots pierce one zombie           |
| Dex     | Shotgun     | Breaks crates and raises gates 2x |
| Ivy     | SMG         | Squad steers 20% faster           |
| Boone   | Machine gun | Grenade ready 25% sooner          |
| Kit     | Launcher    | Shells burst on impact            |

Sound and a 30-frames-a-second battery saver are switches on the title and pause
screens. Add `?perf` to the address for frame times, or `?trace` to save a
replay from the end screen. Run `npm run replay -- run.json` to replay it and
check its log against the model. Use `npm run trace -- run.json` to check the
log without replaying it. Add `?selfcheck` to check the fixed replays in your
browser.

`npm run ci` runs the local checks, including `npm run dst` for 100 seeded
whole-game simulations, their repeats and action replays. The simulation check
also validates game logs against CoreLoop and screen transitions against Screens
with everystate. Extra seeded games cover late losses; the check fails if any approved
CoreLoop step is missing. A failed case writes `reports/dst-failures/<name>.json`;
run `npm run replay -- reports/dst-failures/<name>.json` to reproduce the failure,
including still-screen movement and unfinished-run checks. A nightly workflow
runs 300 cases from a fresh master seed alongside the fixed 100-case matrix and
uploads failing replays. Repeat its logged seed with
`npm run dst -- <master-seed> 300`. To run a fixed replay check in a browser,
install the browsers with `npx playwright install chromium firefox webkit`, build
the game with `npm run build`, and run `npm run browser-replays -- chromium`
(or `firefox` or `webkit`). `npm run perf` is a separate Chromium timing probe.
After an intentional game rule change, run `npm run fixtures` to re-record the
fixed replays; do not refresh them to hide an unexpected mismatch.

To continue the work, start with the [handoff document](docs/HANDOFF.md).

Licensed under the GNU Affero General Public License v3.0 or later (AGPL-3.0-or-later). See [LICENSE](LICENSE).

## Commercial licences

The copyright holder, Andrew Sweet, offers commercial licences for this software for use cases that the AGPL does not suit, such as proprietary products or hosted services that do not want to release their source. To ask about one, contact the copyright holder.

## Contributing

Outside contributions need a Contributor Licence Agreement (CLA) or a copyright assignment before they can be merged, so that the copyright holder can keep offering commercial licences. See [CONTRIBUTING.md](CONTRIBUTING.md).

# Run a playtest

Use Node 22 or later. From the repository root, build the game into a folder
under `builds`. If you already have a Vite build, copy its output into that
folder, with `index.html` at the top. The game uses relative asset paths.

```sh
npm ci
npm run build -- --outDir builds/baseline
node scripts/playtest-server.mjs
```

Open `http://127.0.0.1:8080/` on the server machine. For a phone on the same
trusted network, set `PLAYTEST_HOST=0.0.0.0` and open the server's network address
on the phone. The server has no sign-in. Set `PLAYTEST_PORT`,
`PLAYTEST_BUILDS` and `PLAYTEST_RESULTS` to change the port and folders.
Keep the results folder outside the builds folder.

## Compare two builds

Put the second build in its own folder, such as `builds/variant`, and start
the server with both builds present. The server chooses the order at random
for each pair. The player rates both runs and chooses which was better.
At each end screen, tap **Save run log** to rate the run. Use the playtest
page's next button to load the next game.

The playtest is for one player. Both runs in a pair use the same seed, so the
player learns part of the second run from the first. Random order balances
that effect over many pairs.

## Read results

In `results/<session-id>/`, `session.json` gives the seed and build order.
Each finished run has a numbered folder with `rating.json` and `run.json`.
The second rating in a pair also holds the comparison. Ignore hidden
`.pending-*` folders left by an interrupted write.

From the matching build's source checkout, replay the saved log with
`npm run replay -- /path/to/run.json`. If an upload fails, the page offers
a retry and downloads for the raw log and the full submission.

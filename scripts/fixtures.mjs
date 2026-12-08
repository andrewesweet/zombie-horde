import { readFileSync, writeFileSync } from "node:fs";
import { runnerImport } from "vite";
import { format } from "prettier";

const path = "fixtures/replays.json";
const fixtures = JSON.parse(readFileSync(path, "utf8"));
const { module } = await runnerImport("/src/game/driver.ts", {
  configFile: false,
});
function apply(driver, event) {
  switch (event.kind) {
    case "input": {
      driver.send(event.input);
      break;
    }
    case "frame": {
      driver.frame(event.now);
      break;
    }
    case "stress": {
      driver.stress(event.count);
      break;
    }
    case "scheduled": {
      driver.schedule(event.at, event.input);
      break;
    }
    default: {
      throw new Error(`Unknown recorded event: ${String(event.kind)}`);
    }
  }
}

const updated = fixtures.map((fixture) => {
  let seed = 0;
  const driver = module.newDriver(
    fixture.settings,
    () => fixture.seeds[seed++],
    fixture.options,
  );
  for (const event of fixture.events) apply(driver, event);
  return driver.record(fixture.build);
});
writeFileSync(path, await format(JSON.stringify(updated), { parser: "json" }));
console.log(`Re-recorded ${String(updated.length)} fixed replays.`);

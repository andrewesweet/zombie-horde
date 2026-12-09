import { controlBot } from "../../src/game/bot.js";
import { newDriver, type ScreenObservation } from "../../src/game/driver.js";
import { settings } from "../../src/game/settings.js";
import { captureCase } from "./case.js";
import { monitor } from "./invariants.js";

export const sectionWitnesses = [
  { seed: 1_571_532_467, section: 4 },
  { seed: 1_107_202_814, section: 5 },
  { seed: 1_107_202_814, section: 6 },
  { seed: 3_208_624_240, section: 7 },
  { seed: 1_571_532_467, section: 8 },
] as const;

export function sectionLoss(input: (typeof sectionWitnesses)[number]) {
  const observations: ScreenObservation[] = [];
  const check = monitor();
  const driver = newDriver(
    settings,
    () => input.seed,
    { traceable: false, muted: true, battery: false },
    {
      afterStep: check,
      onObservation: (event) => {
        observations.push(event);
      },
    },
  );
  let now = 1000;
  for (let frame = 0; frame < 60_000; frame += 1) {
    const run = driver.app.game.run;
    if (run.phase === "over" || run.phase === "win")
      return { logs: [[...driver.app.game.log]], observations };
    controlBot(driver, { steers: run.section < input.section }, frame);
    now += 17;
    driver.frame(now);
    check(driver.app);
  }
  throw new Error(`CoreLoop witness did not end: ${JSON.stringify(input)}`);
}

export function bossLoss() {
  return captureCase({
    seed: 4_086_404_990,
    pilot: "bot",
    fps: 60,
    restart: "none",
  });
}

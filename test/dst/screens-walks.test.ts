import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { isSteeringHeld, newDriver, screen } from "../../src/game/driver.js";
import { settings } from "../../src/game/settings.js";

// Intent: the simulation-testing plan replays Screens model walks through the app.
interface Step {
  action: string;
  screen: string;
  seed: number;
  tick: number;
  held: boolean;
}
type Driver = ReturnType<typeof newDriver>;
const walks = JSON.parse(
  readFileSync("model/screens-walks.json", "utf8"),
) as Step[][];
const actions: Record<string, (driver: Driver, step: Step) => void> = {
  init: (driver) => {
    expect(driver.ticks()).toBe(0);
  },
  start: (driver) => {
    driver.send({ type: "keydown", key: "Enter" });
  },
  hold: (driver) => {
    driver.send({ type: "down", x: 180, y: 300 });
  },
  release: (driver) => {
    driver.send({ type: "up" });
  },
  pause: (driver) => {
    driver.send({ type: "keydown", key: "Escape" });
  },
  hide: (driver) => {
    driver.send({ type: "hide" });
  },
  resume: (driver) => {
    driver.send({ type: "keydown", key: "Escape" });
  },
  tick: (driver, step) => {
    driver.frame(1 + step.tick * 17);
  },
};

it.each(walks.map((walk, index) => [index, walk] as const))(
  "replays Screens walk %i through the driver",
  (_index, walk) => {
    const seed = walk[0]?.seed;
    if (seed === undefined) throw new Error("Walk has no initial seed");
    const driver = newDriver(settings, () => seed, {
      traceable: false,
      muted: true,
      battery: false,
    });
    driver.frame(1);
    for (const step of walk) {
      if (step.action === "finish") break;
      const act = actions[step.action];
      if (!act) throw new Error(`Unknown walk action ${step.action}`);
      act(driver, step);
      const app = driver.app;
      expect({
        screen: screen(app),
        seed: app.game.seed,
        tick: driver.ticks(),
        held: isSteeringHeld(app),
      }).toEqual({
        screen: step.screen,
        seed: step.seed,
        tick: step.tick,
        held: step.held,
      });
    }
  },
);

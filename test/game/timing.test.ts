import fc from "fast-check";
import { expect, it } from "vitest";
import { heldWay } from "../../src/game/app.js";
import { newDriver } from "../../src/game/driver.js";
import { digest } from "../../src/game/record.js";
import { playReplay } from "../../src/game/replay.js";
import { settings } from "../../src/game/settings.js";

// Intent: the approved deterministic-runs plan makes tick-stamped inputs independent of frame timing.
it("keeps the same state for tick-stamped inputs across frame-time sequences", () => {
  const interval = fc.integer({ min: 1, max: 3 });
  fc.assert(
    fc.property(
      fc.integer({ min: 0, max: 4_294_967_295 }),
      fc.array(interval, {
        minLength: 1,
        maxLength: 120,
      }),
      (seed, groups) => {
        const run = (intervals: number[]) => {
          const driver = newDriver(settings, () => seed, {
            traceable: true,
            muted: true,
            battery: false,
          });
          driver.schedule(0, { type: "keydown", key: "Enter" });
          driver.schedule(10, { type: "down", x: 190, y: 300 });
          driver.schedule(14, { type: "move", x: 230, y: 300 });
          driver.schedule(35, { type: "up" });
          driver.schedule(50, { type: "keydown", key: " " });
          driver.frame(1000);
          let elapsed = 0;
          let index = 0;
          while (elapsed < 120) {
            elapsed += Math.min(
              intervals[index % intervals.length] ?? 1,
              120 - elapsed,
            );
            index += 1;
            driver.frame(1000 + elapsed * (1000 / 60));
          }
          expect(driver.ticks()).toBe(120);
          playReplay(driver.record("test"));
          return digest(driver.app);
        };
        expect(run(groups)).toBe(run([1]));
      },
    ),
    { seed: 20_261_208, numRuns: 25 },
  );
}, 30_000);

function scheduledGame() {
  const driver = newDriver(settings, () => 123, {
    traceable: false,
    muted: true,
    battery: false,
  });
  driver.schedule(0, { type: "keydown", key: "Enter" });
  return driver;
}

// Intent: the frame-timing rule also covers inputs that stop simulation.
it("keeps the same paused state when a tick lands within a frame", () => {
  const run = (interval: number): string => {
    const driver = scheduledGame();
    driver.schedule(11, { type: "keydown", key: "Escape" });
    driver.frame(1000);
    for (
      let elapsed = interval;
      elapsed <= 30 && !driver.app.paused;
      elapsed += interval
    )
      driver.frame(1000 + elapsed * (1000 / 60));
    expect(driver.app.paused).toBe(true);
    expect(driver.ticks()).toBe(11);
    return digest(driver.app);
  };
  expect(run(2)).toBe(run(1));
});

// Intent: a scheduled input takes effect before its named simulation step, not earlier.
it("applies an input at its scheduled tick within a multi-step frame", () => {
  const driver = scheduledGame();
  driver.schedule(10, { type: "keydown", key: "ArrowLeft" });
  expect(() => {
    driver.schedule(9, { type: "up" });
  }).toThrow("Scheduled inputs must be in tick order and not in the past");
  expect(() => {
    driver.schedule(10.5, { type: "up" });
  }).toThrow("Scheduled inputs must be in tick order and not in the past");
  driver.frame(1000);
  driver.frame(1100);
  driver.frame(1000 + 9 * (1000 / 60));
  driver.frame(1000 + 10 * (1000 / 60));
  expect(driver.ticks()).toBe(10);
  expect(heldWay(driver.app)).toBe(0);
  driver.frame(1000 + 12 * (1000 / 60));
  expect(driver.ticks()).toBe(12);
  expect(heldWay(driver.app)).toBe(-1);
  expect(() => {
    driver.schedule(11, { type: "up" });
  }).toThrow("Scheduled inputs must be in tick order and not in the past");
});

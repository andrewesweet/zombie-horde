import fc from "fast-check";
import { expect, it } from "vitest";
import { spawnDue } from "../../src/game/spawn.js";
import { started } from "./support.js";

// Intent: the approved deterministic-runs plan fixes each event's zombies
// despite unrelated chance draws.
it("keeps corresponding event zombies fixed across unrelated draws", () => {
  fc.assert(
    fc.property(fc.integer({ min: 0, max: 4_294_967_295 }), (seed) => {
      const first = started(seed);
      const second = started(seed);
      const event = first.events.findIndex((item) => item.kind === "gates");
      expect(event).toBeGreaterThanOrEqual(0);
      first.next = event;
      second.next = event;
      const at = first.events[event]?.at;
      if (at === undefined) throw new Error("Missing gate");
      first.clock = at;
      second.clock = at;
      for (let index = 0; index < 30; index += 1) {
        second.spawnRandom();
        second.shieldRandom();
      }
      spawnDue(first);
      spawnDue(second);
      expect(
        second.zombies.map(({ speed, wait, stopY }) => ({
          speed,
          wait,
          stopY,
        })),
      ).toEqual(
        first.zombies.map(({ speed, wait, stopY }) => ({ speed, wait, stopY })),
      );
    }),
    { seed: 20_261_208, numRuns: 100 },
  );
});

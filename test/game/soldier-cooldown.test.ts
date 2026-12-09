import fc from "fast-check";
import { expect, it } from "vitest";
import { fire } from "../../src/game/squad.js";
import { started } from "./support.js";

// Intent: the approved simulation plan and cooldown decision require non-negative soldier timers.
it("does not carry a negative timer from a high firing rate", () => {
  const game = started();
  game.boost.rate = 758;
  fire(game, 1 / 60);
  for (const member of game.squad)
    expect(member.wait).toBeGreaterThanOrEqual(0);
});

// Intent: the same cooldown rule applies across changes in firing rate.
it("keeps soldier timers non-negative as firing rates vary", () => {
  const rates = fc.array(fc.integer({ min: 0, max: 10_000 }), {
    minLength: 1,
    maxLength: 40,
  });
  fc.assert(
    fc.property(rates, (rates) => {
      const game = started();
      for (const rate of rates) {
        game.boost.rate = rate;
        fire(game, 1 / 60);
        for (const member of game.squad)
          expect(member.wait).toBeGreaterThanOrEqual(0);
      }
    }),
    { seed: 123_456_789, numRuns: 200 },
  );
});

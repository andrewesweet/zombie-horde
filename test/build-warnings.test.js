import fc from "fast-check";
import { expect, it } from "vitest";
import config from "../vite.config.ts";

it("rejects Vite and bundler warnings as required by the approved CI plan", () => {
  fc.assert(
    fc.property(fc.string({ minLength: 1, maxLength: 80 }), (message) => {
      expect(() => config.customLogger.warn(message)).toThrow();
      expect(() => config.customLogger.warnOnce(message)).toThrow();
      expect(() =>
        config.build.rolldownOptions.onLog("warn", { message }, () => true),
      ).toThrow();
    }),
    { seed: 42, numRuns: 1000 },
  );
});

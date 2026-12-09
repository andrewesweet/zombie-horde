import { expect, it } from "vitest";
import { fingerprintText } from "../../src/game/record.js";

// Intent: stored replay fingerprints stay the same for non-BMP text.
it("keeps the fingerprint for Unicode replay text", () => {
  expect(fingerprintText('"Élite 🧟"')).toBe("617f379fb109224e");
});

import { expect, it } from "vitest";
import { newDriver } from "../../src/game/driver.js";
import { digest } from "../../src/game/record.js";
import { settings } from "../../src/game/settings.js";
import { note } from "../../src/game/state.js";

// Intent: stored replay fingerprints remain compatible after digest optimization.
it("keeps fingerprints across title, play, Unicode and pause states", () => {
  const driver = newDriver(
    settings,
    () => 123,
    {
      traceable: true,
      muted: true,
      battery: false,
    },
    undefined,
    false,
  );
  expect(digest(driver.app)).toBe("89e09d27cdb4562e");
  driver.send({ type: "keydown", key: "Enter" });
  driver.frame(100);
  driver.frame(300);
  expect(digest(driver.app)).toBe("791b66c509729222");
  note(driver.app.game, { x: 100, y: 100 }, "Élite 🧟", "white");
  expect(digest(driver.app)).toBe("77c3037626b2c165");
  driver.send({ type: "hide" });
  expect(digest(driver.app)).toBe("2f0053ab78e4ad9c");
});

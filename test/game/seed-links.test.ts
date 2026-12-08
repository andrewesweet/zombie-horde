import fc from "fast-check";
import { expect, it } from "vitest";
import { newDriver } from "../../src/game/driver.js";
import { seedFromLink, seedLink } from "../../src/game/page.js";
import { settings } from "../../src/game/settings.js";
import { view } from "../../src/game/view.js";

// Intent: approved seed links reopen the seed that a player copied.
it("round-trips unsigned seeds through a shareable build-labelled link", () => {
  fc.assert(
    fc.property(fc.integer({ min: 0, max: 4_294_967_295 }), (seed) => {
      const url = new URL(
        seedLink("https://example.com/game/?trace#old", seed, "build-123"),
      );
      expect(url.pathname).toBe("/game/");
      expect(url.searchParams.get("build")).toBe("build-123");
      expect(url.searchParams.has("trace")).toBe(false);
      expect(url.hash).toBe("");
      expect(seedFromLink(url.search, "build-123")).toEqual({
        seed,
        notice: "",
      });
    }),
    { seed: 20_261_208, numRuns: 1000 },
  );
});

it.each(["", "-1", "4294967296", "1.5", "1e2", "abc", "1&seed=2"])(
  "ignores invalid seed %s with a notice",
  (seed) => {
    expect(seedFromLink(`?seed=${seed}`, "current")).toEqual({
      seed: undefined,
      notice: "Invalid seed ignored",
    });
  },
);

it("warns about another build but still opens its seed", () => {
  expect(seedFromLink("?seed=42&build=old", "current")).toEqual({
    seed: 42,
    notice: "Different build: this run may differ",
  });
  expect(seedFromLink("?seed=0", "current")).toEqual({ seed: 0, notice: "" });
  expect(seedFromLink("", "current")).toEqual({ seed: undefined, notice: "" });
});

it("shows the linked seed, starts it and handles the end-screen copy button", () => {
  const linked = seedFromLink("?seed=4294967295&build=current", "current");
  const driver = newDriver(settings, () => linked.seed ?? 1, {
    traceable: false,
    muted: false,
    battery: false,
  });
  expect(
    driver
      .scene()
      .over.labels.some(({ text }) => text.includes("seed 4294967295")),
  ).toBe(true);
  driver.send({ type: "keydown", key: "Enter" });
  expect(driver.app.game.seed).toBe(4_294_967_295);
  driver.app.game.run = { ...driver.app.game.run, phase: "over", squad: 0 };
  const scene = view(driver.app);
  expect(scene.over.labels.map(({ text }) => text)).toContain("Copy seed link");
  driver.frame(100);
  driver.send({ type: "down", x: 180, y: 550 });
  expect(driver.app.copyRequested).toBe(true);
  driver.app.copyStatus = "Seed link copied";
  driver.send({ type: "keydown", key: "r" });
  expect(driver.app.copyStatus).toBe("");
});

it.each([
  ["?seed=42&build=old", "Different build: this run may differ", 42],
  ["?seed=bad", "Invalid seed ignored", 123],
])("shows a link notice before starting with %s", (query, notice, seed) => {
  const linked = seedFromLink(query, "current");
  const driver = newDriver(settings, () => linked.seed ?? 123, {
    traceable: false,
    muted: false,
    battery: false,
  });
  driver.app.linkNotice = linked.notice;
  expect(view(driver.app).over.labels.map(({ text }) => text)).toContain(
    notice,
  );
  driver.send({ type: "keydown", key: "Enter" });
  expect(driver.app.game.seed).toBe(seed);
});

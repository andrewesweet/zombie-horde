import fc from "fast-check";
import { expect, it } from "vitest";
import { newApp } from "../../src/game/app.js";
import { handle } from "../../src/game/input.js";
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

it("draws a seed notice and handles the end-screen copy command", () => {
  const app = newApp(settings, () => 42, {
    traceable: false,
    muted: false,
    battery: false,
  });
  app.linkNotice = "Different build: this run may differ";
  expect(view(app).over.labels.map(({ text }) => text)).toContain(
    app.linkNotice,
  );
  app.game.run = { ...app.game.run, phase: "over", squad: 0 };
  const scene = view(app);
  expect(scene.over.labels.map(({ text }) => text)).toContain("Copy seed link");
  handle(app, { type: "down", x: 180, y: 550 }, scene);
  expect(app.copyRequested).toBe(true);
  app.copyStatus = "Seed link copied";
  handle(app, { type: "keydown", key: "r" }, scene);
  expect(app.copyStatus).toBe("");
  expect(app.copyRequested).toBe(false);
});

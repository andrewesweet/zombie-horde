import { expect, it } from "vitest";
import { firstShown, reportLines, shrink } from "../scripts/shrink.mjs";

function press(key) {
  return { kind: "input", input: { type: "keydown", key } };
}

function steps(events) {
  return reportLines("a.json", { seeds: [], events }, "Wrong", events)
    .filter((line) => line.startsWith("1. "))
    .map((line) => line.slice(3));
}

function frame(now) {
  return { kind: "frame", now };
}

// Intent: a nightly failure of 12,336 events names the few inputs that matter.
it("keeps only the inputs that a failure needs, and stops when it fails", async () => {
  const events = Array.from({ length: 1000 }, (_, index) =>
    index % 10 === 0 ? press(String(index)) : frame(index),
  );
  let tries = 0;
  const isFailing = (kept) => {
    tries += 1;
    const keys = kept.map((event) => event.input?.key);
    const held = keys.indexOf("120");
    return Promise.resolve(held !== -1 && keys.indexOf("640") > held);
  };
  const found = await shrink(events, isFailing);
  expect(steps(found)).toEqual([
    "108 frames",
    "keydown 120",
    "468 frames",
    "keydown 640",
  ]);
  expect(tries).toBeLessThan(100);
});

it("says what each input was", () => {
  expect(
    steps([
      press(" "),
      { kind: "input", input: { type: "down", x: 179.6, y: 300 } },
      { kind: "input", input: { type: "hide" } },
      { kind: "stress", count: 3 },
      frame(1),
    ]),
  ).toEqual([
    "keydown Space",
    "down at 180, 300",
    "hide",
    '{"kind":"stress","count":3}',
    "1 frame",
  ]);
});

it("reports the fault, the seeds and how much is left, and cuts a long list", () => {
  const events = Array.from({ length: 70 }, () => press("r"));
  const replay = { seeds: [7, 8], events: [...events, ...events] };
  const lines = reportLines("case-1.json", replay, "Wrong", events);
  expect(lines.slice(0, 5)).toEqual([
    "## case-1.json",
    "",
    "Wrong. Seeds 7, 8.",
    "70 of 140 events are left in `short-case-1.json`:",
    "",
  ]);
  expect(lines).toContain("10 more steps are in the file.");
});

it("stops taking inputs out when time is up", async () => {
  const events = Array.from({ length: 64 }, (_, index) => press(String(index)));
  let tries = 0;
  const isFailing = (kept) => {
    tries += 1;
    return Promise.resolve(kept.includes(events[63]));
  };
  const found = await shrink(events, isFailing, () => tries >= 8);
  expect(tries).toBe(8);
  expect(found).toContain(events[63]);
  expect(found.length).toBeLessThan(64);
  expect(await shrink(events, isFailing, () => true)).toBe(events);
  expect(tries).toBe(8);
});

it("names the first fault that a replay shows, if any", async () => {
  const other = { name: "Other", isShown: () => Promise.resolve(false) };
  const fault = await firstShown([other], {});
  expect(fault.name).toContain("shows no fault");
  const events = [press("r")];
  expect(await shrink(events, fault.isShown)).toBe(events);
  const shown = { name: "Shown", isShown: () => Promise.resolve(true) };
  expect(await firstShown([other, shown], {})).toBe(shown);
});

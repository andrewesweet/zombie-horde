import { expect, it } from "vitest";
import { skipSection, traceData } from "../scripts/trace-tla.mjs";

// Intent: ZOH-7's plan, "TLC confirms 20 seeded bot runs are runs the model
// allows"; a saved log is outside input.
const init = {
  action: "Init",
  phase: "title",
  section: 0,
  squad: 3,
  score: 0,
};
const enter = { ...init, action: "Enter", phase: "section", section: 1 };

it("writes each log as TLA+ records", () => {
  expect(traceData([[init, enter], [init]]).split("\n")).toEqual([
    "---- MODULE TraceData ----",
    "Log1 == <<",
    '[action |-> "Init", phase |-> "title", section |-> 0, squad |-> 3, score |-> 0],',
    '[action |-> "Enter", phase |-> "section", section |-> 1, squad |-> 3, score |-> 0]',
    ">>",
    "Log2 == <<",
    '[action |-> "Init", phase |-> "title", section |-> 0, squad |-> 3, score |-> 0]',
    ">>",
    "Logs == <<Log1, Log2>>",
    "====",
    "",
  ]);
});

it.each([
  ["phase", 'title"]>>'],
  ["action", undefined],
  ["squad", "3"],
  ["score", -1],
  ["section", 1.5],
])("rejects a log with a bad %s", (name, value) => {
  expect(() => traceData([[{ ...init, [name]: value }]])).toThrow(
    `Bad ${name}`,
  );
});

it("skips the second section of a log, for the check that must fail", () => {
  const second = { ...enter, section: 2 };
  expect(skipSection([init, enter, second]).map((s) => s.section)).toEqual([
    0, 1, 3,
  ]);
  expect(() => skipSection([init, enter])).toThrow("never reached section 2");
});

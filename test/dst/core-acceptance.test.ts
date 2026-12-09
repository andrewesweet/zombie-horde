import { expect, it } from "vitest";
import { bossLoss, sectionLoss, sectionWitnesses } from "./core-acceptance.js";

// Intent: the approved simulation plan gates coverage of CoreLoop outcomes.
it("reaches each late-section loss through real input-driven games", () => {
  for (const input of sectionWitnesses) {
    const log = sectionLoss(input).logs[0];
    expect(log?.at(-1)).toMatchObject({
      action: "Fight",
      phase: "over",
      section: input.section,
    });
    expect(log?.at(-2)).toMatchObject({ phase: "section" });
  }
  const boss = bossLoss();
  expect(boss.stoppedAt).toEqual({ section: 6, phase: "boss" });
  const log = boss.logs[0];
  expect(log?.at(-1)).toMatchObject({
    action: "Fight",
    phase: "over",
    section: 6,
  });
  expect(log?.at(-2)).toMatchObject({ phase: "boss" });
}, 30_000);

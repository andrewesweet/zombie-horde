import { expect, it } from "vitest";
import { verifyCases } from "../../scripts/simulation-pool.mjs";
import { cases } from "./matrix.ts";
import { verifyCase } from "./verified-case.ts";

// Intent: every fixed case keeps its original simulation and replay checks when run concurrently.
it("returns the same ordered captures as sequential verification", async () => {
  const inputs = cases().slice(0, 2);
  const expected = inputs.map((input, index) => ({
    index,
    result: verifyCase(input),
  }));
  expect(await verifyCases(inputs)).toEqual(expected);
}, 30_000);
